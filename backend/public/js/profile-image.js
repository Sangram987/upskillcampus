/* ==========================================================================
   MultiClient Client-Side Image Validation, Cropping & WebP Compression
   Accepts JPEG, JPG, PNG, WebP only (rejects SVG & executables).
   Max original upload size: 5 MB.
   Resizes & crops on Canvas into WebP base64 targeting < 200 KB (avatar/logo).
   ========================================================================== */
(function () {
  "use strict";

  const ALLOWED_MIMES = new Set(["image/jpeg", "image/jpg", "image/png", "image/webp"]);
  const ALLOWED_EXTS = new Set(["jpg", "jpeg", "png", "webp"]);
  const MAX_ORIGINAL_BYTES = 5 * 1024 * 1024; // 5 MB

  function formatBytes(bytes) {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  }

  function dataUrlByteSize(dataUrl) {
    const base64 = (dataUrl.split(",")[1] || "");
    const padding = base64.endsWith("==") ? 2 : base64.endsWith("=") ? 1 : 0;
    return Math.max(0, Math.floor((base64.length * 3) / 4) - padding);
  }

  function validateFile(file, maxBytes = MAX_ORIGINAL_BYTES) {
    if (!file) return { valid: false, error: "Please select an image file." };

    const ext = (file.name || "").split(".").pop().toLowerCase();
    const mime = (file.type || "").toLowerCase();

    // Explicitly block SVG and non-allowed extensions/MIME types
    if (mime === "image/svg+xml" || ext === "svg") {
      return { valid: false, error: "SVG files are not allowed for security reasons. Please upload a JPEG, PNG, or WebP image." };
    }
    if (!ALLOWED_MIMES.has(mime) || !ALLOWED_EXTS.has(ext)) {
      return { valid: false, error: "Unsupported file type. Please select a JPEG, JPG, PNG, or WebP image." };
    }
    if (file.size === 0) {
      return { valid: false, error: "The selected file appears to be empty." };
    }
    if (file.size > maxBytes) {
      return {
        valid: false,
        error: `Image is too large (${formatBytes(file.size)}). Maximum allowed size is ${formatBytes(maxBytes)}.`
      };
    }
    return { valid: true };
  }

  function readAsDataURL(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = () => reject(new Error("Could not read the selected file. Please try another image."));
      reader.readAsDataURL(file);
    });
  }

  function loadImage(src) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => {
        if (!img.naturalWidth || !img.naturalHeight) {
          reject(new Error("Invalid image dimensions."));
          return;
        }
        resolve(img);
      };
      img.onerror = () => reject(new Error("The selected file could not be decoded as a valid image."));
      img.src = src;
    });
  }

  function cropAndCompress(img, targetW, targetH, maxTargetBytes) {
    const canvas = document.createElement("canvas");
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas image processing is unavailable in this browser.");

    // Centered cover crop preserving aspect ratio
    const srcW = img.naturalWidth;
    const srcH = img.naturalHeight;
    const targetRatio = targetW / targetH;
    const srcRatio = srcW / srcH;

    let sx = 0, sy = 0, sw = srcW, sh = srcH;
    if (srcRatio > targetRatio) {
      sw = Math.round(srcH * targetRatio);
      sx = Math.round((srcW - sw) / 2);
    } else {
      sh = Math.round(srcW / targetRatio);
      sy = Math.round((srcH - sh) / 2);
    }

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.clearRect(0, 0, targetW, targetH);
    ctx.drawImage(img, sx, sy, sw, sh, 0, 0, targetW, targetH);

    // Iteratively compress into WebP targeting <= maxTargetBytes
    const qualities = [0.85, 0.74, 0.62, 0.5, 0.38];
    let bestUrl = "";
    let usedMime = "image/webp";

    for (const q of qualities) {
      let url = "";
      try {
        url = canvas.toDataURL("image/webp", q);
      } catch {
        throw new Error("Failed to encode image on canvas.");
      }
      if (!url || !url.startsWith("data:image/webp")) {
        // Fallback if browser doesn't support WebP canvas encoding
        usedMime = "image/jpeg";
        url = canvas.toDataURL("image/jpeg", q);
      }
      bestUrl = url;
      if (dataUrlByteSize(url) <= maxTargetBytes) break;
    }

    if (!bestUrl || !bestUrl.startsWith("data:image/")) {
      throw new Error("Canvas failed to generate a valid compressed image.");
    }

    return {
      dataUrl: bestUrl,
      mime: usedMime,
      width: targetW,
      height: targetH,
      sizeBytes: dataUrlByteSize(bestUrl)
    };
  }

  /**
   * Validate, read, crop, and compress an image file.
   * Reports progress callbacks (0..100) for UX indicator.
   */
  async function processImageFile(file, options = {}) {
    const {
      width = 256,
      height = 256,
      maxOriginalBytes = MAX_ORIGINAL_BYTES,
      maxTargetBytes = 200 * 1024,
      onProgress = () => {}
    } = options;

    onProgress(10, "Validating file…");
    const validation = validateFile(file, maxOriginalBytes);
    if (!validation.valid) throw new Error(validation.error);

    onProgress(35, "Reading image…");
    const rawDataUrl = await readAsDataURL(file);

    onProgress(60, "Decoding image…");
    const img = await loadImage(rawDataUrl);

    onProgress(85, "Cropping & compressing to WebP…");
    const result = cropAndCompress(img, width, height, maxTargetBytes);

    onProgress(100, "Ready to save");
    return {
      ...result,
      originalSizeBytes: file.size,
      originalName: file.name
    };
  }

  window.ProfileImage = {
    ALLOWED_MIMES,
    ALLOWED_EXTS,
    MAX_ORIGINAL_BYTES,
    formatBytes,
    validateFile,
    processImageFile
  };
})();
