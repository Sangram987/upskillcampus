/* ==========================================================================
   MultiClient Profile Storage Manager (Per-Account localStorage)
   Namespace: multiclient_user_profile_v1:<userId>
   Stores ONLY non-sensitive demo profile, business, avatar & UI preferences.
   NEVER stores passwords, tokens or payment information.
   ========================================================================== */
(function () {
  "use strict";

  const PREFIX = "multiclient_user_profile_v1:";

  const DEFAULT_NOTIFICATIONS = {
    newBooking: true,
    bookingStatus: true,
    customerMessages: true,
    newReviews: true,
    promotionalEmails: false,
    productAnnouncements: true
  };

  const DEFAULT_PREFERENCES = {
    language: "en-IN",
    timezone: "Asia/Kolkata",
    dateFormat: "DD/MM/YYYY",
    profileVisibility: "public"
  };

  function safeUserId(userId) {
    return String(userId || "guest").replace(/[^a-zA-Z0-9_-]/g, "_");
  }

  function storageKey(userId) {
    return `${PREFIX}${safeUserId(userId)}`;
  }

  function defaultProfile(user) {
    return {
      userId: user?.id || "guest",
      avatar: null, // Compressed WebP data URL (<= 200 KB) or null
      personal: {
        fullName: user?.name || "",
        email: user?.email || "",
        phone: "",
        location: "",
        bio: ""
      },
      business: {
        name: user?.businessName || "",
        category: "Technology",
        description: "",
        email: "",
        phone: "",
        address: "",
        website: "",
        logo: null,
        cover: null
      },
      notifications: { ...DEFAULT_NOTIFICATIONS },
      preferences: { ...DEFAULT_PREFERENCES },
      updatedAt: null
    };
  }

  function loadProfile(user) {
    const base = defaultProfile(user);
    if (!user?.id) return base;
    try {
      const raw = localStorage.getItem(storageKey(user.id));
      if (!raw) return base;
      const parsed = JSON.parse(raw);
      return {
        ...base,
        ...parsed,
        userId: user.id,
        avatar: typeof parsed.avatar === "string" && parsed.avatar.startsWith("data:image/") ? parsed.avatar : null,
        personal: {
          ...base.personal,
          ...(parsed.personal || {}),
          fullName: (parsed.personal?.fullName ?? user.name) || "",
          email: user.email || base.personal.email
        },
        business: {
          ...base.business,
          ...(parsed.business || {}),
          logo: typeof parsed.business?.logo === "string" && parsed.business.logo.startsWith("data:image/") ? parsed.business.logo : null,
          cover: typeof parsed.business?.cover === "string" && parsed.business.cover.startsWith("data:image/") ? parsed.business.cover : null
        },
        notifications: { ...DEFAULT_NOTIFICATIONS, ...(parsed.notifications || {}) },
        preferences: { ...DEFAULT_PREFERENCES, ...(parsed.preferences || {}) }
      };
    } catch (err) {
      console.error("Failed to read profile storage:", err);
      return base;
    }
  }

  function isQuotaError(err) {
    if (!err) return false;
    return (
      err.name === "QuotaExceededError" ||
      err.name === "NS_ERROR_DOM_QUOTA_REACHED" ||
      err.code === 22 ||
      err.code === 1014
    );
  }

  function saveProfile(user, nextProfile) {
    if (!user?.id) throw new Error("No active user session found.");
    const payload = {
      ...nextProfile,
      userId: user.id,
      updatedAt: new Date().toISOString()
    };
    const serialized = JSON.stringify(payload);
    try {
      localStorage.setItem(storageKey(user.id), serialized);
    } catch (err) {
      if (isQuotaError(err)) {
        throw new Error("Browser storage quota exceeded. Please try a smaller image or remove unused media. Your previous saved data was kept.");
      }
      throw new Error("Could not save profile to browser storage.");
    }
    document.dispatchEvent(new CustomEvent("multiclient:profile-change", { detail: { userId: user.id, profile: payload } }));
    return payload;
  }

  function updateSection(user, section, partial) {
    const current = loadProfile(user);
    if (section === "avatar") {
      current.avatar = partial;
    } else if (current[section] && typeof current[section] === "object") {
      current[section] = { ...current[section], ...partial };
    } else {
      current[section] = partial;
    }
    return saveProfile(user, current);
  }

  function getAvatar(userId) {
    if (!userId) return null;
    try {
      const raw = localStorage.getItem(storageKey(userId));
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      return typeof parsed.avatar === "string" && parsed.avatar.startsWith("data:image/") ? parsed.avatar : null;
    } catch {
      return null;
    }
  }

  function estimateStorageBytes(userId) {
    try {
      const raw = localStorage.getItem(storageKey(userId));
      return raw ? new Blob([raw]).size : 0;
    } catch {
      return 0;
    }
  }

  window.ProfileStorage = {
    PREFIX,
    DEFAULT_NOTIFICATIONS,
    DEFAULT_PREFERENCES,
    storageKey,
    loadProfile,
    saveProfile,
    updateSection,
    getAvatar,
    estimateStorageBytes,
    isQuotaError
  };
})();
