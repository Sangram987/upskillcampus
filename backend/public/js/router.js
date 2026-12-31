/* ==========================================================================
   MultiClient Soft Navigation Router
   Transitions smoothly between public pages (especially Explore services)
   WITHOUT full browser page reloads, preserving theme, scroll & history.
   ========================================================================== */
(function () {
  "use strict";

  // Public pages that share the same header/footer shell
  const SPA_PAGES = new Set([
    "",
    "index.html",
    "services.html",
    "booking.html",
    "login.html",
    "register.html",
    "design-system.html"
  ]);

  const pageCache = new Map();
  let navToken = 0;

  function pageName(pathname) {
    const clean = (pathname || "/").split("/").pop();
    return clean === "" ? "index.html" : clean.toLowerCase();
  }

  function isSameOrigin(url) {
    return url.origin === window.location.origin;
  }

  function isSpaTarget(url) {
    if (!isSameOrigin(url)) return false;
    if (document.body.classList.contains("is-dashboard")) return false;
    return SPA_PAGES.has(pageName(url.pathname));
  }

  async function fetchDocument(url) {
    const cacheKey = url.origin + url.pathname;
    if (pageCache.has(cacheKey)) {
      return pageCache.get(cacheKey);
    }
    const res = await fetch(url.pathname, {
      credentials: "same-origin",
      headers: { "X-Requested-With": "MultiClient-SPA" }
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const html = await res.text();
    pageCache.set(cacheKey, html);
    return html;
  }

  function updateActiveNav(targetUrl) {
    const targetFile = pageName(targetUrl.pathname);
    const header = document.querySelector(".site-header");
    if (!header) return;

    header.querySelectorAll(".nav-links a").forEach((a) => {
      const hrefUrl = new URL(a.getAttribute("href") || "", window.location.href);
      const isHashLink = a.getAttribute("href")?.includes("#");
      const matches = !isHashLink && pageName(hrefUrl.pathname) === targetFile;
      a.classList.toggle("active", matches);
    });

    // Close mobile menu drawer if open
    header.classList.remove("menu-open");
    const menuBtn = header.querySelector(".mobile-menu");
    if (menuBtn) {
      menuBtn.setAttribute("aria-expanded", "false");
      if (window.Icons) menuBtn.innerHTML = window.Icons.svg("menu", { size: 20 });
    }
  }

  function runPageInit(targetFile) {
    const init = window.PageInit || {};
    if (targetFile === "index.html" && typeof init.home === "function") init.home();
    else if (targetFile === "services.html" && typeof init.services === "function") init.services();
    else if (targetFile === "booking.html" && typeof init.booking === "function") init.booking();
    else if ((targetFile === "login.html" || targetFile === "register.html") && typeof init.auth === "function") init.auth();
  }

  function scrollToHashOrTop(hash) {
    if (hash) {
      const target = document.getElementById(hash.replace(/^#/, ""));
      if (target) {
        target.scrollIntoView({ behavior: "smooth" });
        return;
      }
    }
    window.scrollTo({ top: 0, behavior: "auto" });
  }

  function animateMainIn(mainEl) {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced || !mainEl || typeof mainEl.animate !== "function") return;
    mainEl.animate(
      [
        { opacity: 0.35, transform: "translateY(8px)" },
        { opacity: 1, transform: "translateY(0)" }
      ],
      { duration: 200, easing: "cubic-bezier(0.22, 1, 0.36, 1)" }
    );
  }

  async function navigate(href, options = {}) {
    const url = new URL(href, window.location.href);
    if (!isSpaTarget(url)) {
      window.location.href = url.href;
      return;
    }

    const currentUrl = new URL(window.location.href);
    const sameFile = pageName(url.pathname) === pageName(currentUrl.pathname);
    const sameSearch = url.search === currentUrl.search;

    // Exact same page & query: no reload or swap needed
    if (sameFile && sameSearch && !options.force) {
      if (url.hash !== currentUrl.hash && !options.fromPopState) {
        history.pushState({ spa: true }, "", url.href);
      }
      updateActiveNav(url);
      scrollToHashOrTop(url.hash);
      return;
    }

    const token = ++navToken;

    try {
      const html = await fetchDocument(url);
      if (token !== navToken) return; // superseded by newer navigation

      const doc = new DOMParser().parseFromString(html, "text/html");
      const incomingMain = doc.querySelector("main");
      const currentMain = document.querySelector("main");
      if (!incomingMain || !currentMain) {
        window.location.href = url.href;
        return;
      }

      // Close any open modal dialogs before swapping
      document.querySelectorAll("dialog[open]").forEach((d) => d.close());

      // Swap <main> in place without reloading the browser
      const adopted = document.importNode(incomingMain, true);
      currentMain.replaceWith(adopted);

      // Keep <title> and meta description synced
      if (doc.title) document.title = doc.title;
      const newDesc = doc.querySelector('meta[name="description"]')?.getAttribute("content");
      const curDesc = document.querySelector('meta[name="description"]');
      if (newDesc && curDesc) curDesc.setAttribute("content", newDesc);

      // Update URL bar BEFORE running page init so URLSearchParams reads new query!
      if (!options.fromPopState) {
        history.pushState({ spa: true }, "", url.href);
      }

      updateActiveNav(url);
      if (window.Icons) window.Icons.hydrate(adopted);
      runPageInit(pageName(url.pathname));
      if (typeof window.initScrollReveal === "function") window.initScrollReveal(adopted);
      animateMainIn(adopted);
      scrollToHashOrTop(url.hash);

      document.dispatchEvent(new CustomEvent("multiclient:navigate", { detail: { url: url.href } }));
    } catch (err) {
      // Graceful fallback to standard navigation if fetch fails
      console.warn("Soft navigation failed, falling back:", err);
      window.location.href = url.href;
    }
  }

  // Intercept clicks on same-origin SPA links
  document.addEventListener("click", (event) => {
    if (event.defaultPrevented) return;
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const link = event.target.closest("a[href]");
    if (!link) return;
    if (link.hasAttribute("download") || link.hasAttribute("data-no-spa")) return;
    const target = link.getAttribute("target");
    if (target && target !== "_self") return;
    const rawHref = link.getAttribute("href");
    if (!rawHref || rawHref.startsWith("#") || rawHref.startsWith("mailto:") || rawHref.startsWith("tel:") || rawHref.startsWith("javascript:")) return;

    let url;
    try {
      url = new URL(link.href, window.location.href);
    } catch {
      return;
    }
    if (!isSpaTarget(url)) return;

    event.preventDefault();
    navigate(url.href);
  });

  // Prefetch on hover/pointerover so first click is instant
  document.addEventListener("pointerover", (event) => {
    const link = event.target.closest("a[href]");
    if (!link || link.hasAttribute("data-no-spa")) return;
    let url;
    try { url = new URL(link.href, window.location.href); } catch { return; }
    if (!isSpaTarget(url)) return;
    fetchDocument(url).catch(() => {});
  }, { passive: true });

  // Handle browser Back / Forward buttons cleanly
  window.addEventListener("popstate", () => {
    if (document.body.classList.contains("is-dashboard")) return;
    navigate(window.location.href, { fromPopState: true, force: true });
  });

  // Warm cache for services.html quietly once idle on public pages
  document.addEventListener("DOMContentLoaded", () => {
    if (document.body.classList.contains("is-dashboard")) return;
    const warm = () => {
      ["services.html", "index.html"].forEach((p) => {
        fetchDocument(new URL(p, window.location.href)).catch(() => {});
      });
    };
    if ("requestIdleCallback" in window) window.requestIdleCallback(warm, { timeout: 1500 });
    else window.setTimeout(warm, 400);
  });

  window.Router = { navigate, prefetch: (href) => fetchDocument(new URL(href, window.location.href)).catch(() => {}) };
})();
