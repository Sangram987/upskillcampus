/* ==========================================================================
   MultiClient Account Settings & Profile Management Controller
   Renders the full SaaS settings experience for merchant & customer dashboards:
   My Profile (Avatar + Personal Info), Business Info (merchants only),
   Appearance, Notifications, Security (demo only), Language & Preferences.
   ========================================================================== */
(function () {
  "use strict";

  const esc = (v) => (window.Marketplace ? window.Marketplace.escapeHTML(v) : String(v ?? ""));
  const icon = (name, size = 17) => (window.Icons ? window.Icons.svg(name, { size }) : "");

  const CATEGORIES = [
    "Technology", "Home Services", "Beauty & Wellness", "Repairs",
    "Education", "Events", "Business", "Automotive", "Other"
  ];

  function initials(name) {
    return String(name || "MC")
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase() || "")
      .join("") || "MC";
  }

  function formatRole(role) {
    return role === "merchant" ? "Merchant Account" : "Customer Account";
  }

  function detectBrowserLabel() {
    const ua = navigator.userAgent || "";
    let browser = "Browser";
    if (ua.includes("Edg/")) browser = "Microsoft Edge";
    else if (ua.includes("Chrome/")) browser = "Google Chrome";
    else if (ua.includes("Firefox/")) browser = "Mozilla Firefox";
    else if (ua.includes("Safari/")) browser = "Safari";

    let os = "Device";
    if (ua.includes("Windows")) os = "Windows";
    else if (ua.includes("Mac OS")) os = "macOS";
    else if (ua.includes("Linux")) os = "Linux";
    else if (ua.includes("Android")) os = "Android";
    else if (ua.includes("iPhone") || ua.includes("iPad")) os = "iOS";

    return `${browser} on ${os}`;
  }

  function scorePassword(pw) {
    if (!pw) return { level: 0, label: "Enter a new password", checks: [false, false, false, false] };
    const checks = [
      pw.length >= 8,
      /[A-Z]/.test(pw) && /[a-z]/.test(pw),
      /\d/.test(pw),
      /[^A-Za-z0-9]/.test(pw)
    ];
    const level = Math.max(1, checks.filter(Boolean).length);
    const labels = ["", "Weak", "Fair", "Good", "Strong"];
    return { level, label: labels[level], checks };
  }

  function renderAvatarMarkup(avatarDataUrl, name, isCustomer) {
    if (avatarDataUrl) {
      return `<img src="${esc(avatarDataUrl)}" alt="Profile photo of ${esc(name)}">`;
    }
    return `<span class="avatar-fallback-initials${isCustomer ? " green" : ""}">${esc(initials(name))}</span>`;
  }

  /**
   * Sync avatar across all visible dashboard chrome (sidebar, topbar, overview).
   */
  function syncGlobalAvatars(user, avatarUrl) {
    const isCustomer = user?.role === "customer";
    document.querySelectorAll("[data-global-avatar]").forEach((el) => {
      if (avatarUrl) {
        el.classList.add("has-photo");
        el.innerHTML = `<img src="${esc(avatarUrl)}" alt="${esc(user?.name || "User")}">`;
      } else {
        el.classList.remove("has-photo");
        el.classList.toggle("green", isCustomer);
        el.textContent = initials(user?.name || "MC");
      }
    });
  }

  function mount(options = {}) {
    const root = document.querySelector("[data-settings-root]");
    if (!root) return null;

    let user = options.user || Marketplace.currentUser();
    if (!user) return null;

    const isMerchant = user.role === "merchant";
    const isCustomer = !isMerchant;
    let profile = ProfileStorage.loadProfile(user);

    // Dirty tracking per section
    const dirty = new Set();
    let pendingAvatar = null; // { dataUrl, sizeBytes, originalSizeBytes, width, height }
    let pendingLogo = null;
    let pendingCover = null;
    let activeTab = options.initialTab || "my-profile";

    const tabs = [
      { id: "my-profile", label: "My Profile", icon: "user" },
      ...(isMerchant ? [{ id: "business", label: "Business Info", icon: "store" }] : []),
      { id: "appearance", label: "Appearance", icon: "palette" },
      { id: "notifications", label: "Notifications", icon: "bell" },
      { id: "security", label: "Security", icon: "shield" },
      { id: "preferences", label: "Language & Prefs", icon: "globe" }
    ];

    function buildHtml() {
      const p = profile.personal;
      const b = profile.business;
      const n = profile.notifications;
      const pref = profile.preferences;
      const themePref = window.Theme ? window.Theme.savedPreference() : "system";

      return `
        <div class="settings-shell">
          <nav class="settings-nav" aria-label="Settings sections">
            ${tabs.map((t) => `
              <button type="button" class="settings-nav-item${t.id === activeTab ? " active" : ""}" data-settings-tab="${t.id}">
                ${icon(t.icon, 17)}
                <span>${esc(t.label)}</span>
                <span class="settings-dirty-dot" data-dirty-dot="${t.id}" hidden></span>
              </button>`).join("")}
          </nav>

          <div class="settings-panels">
            <!-- A. MY PROFILE -->
            <section class="settings-section" data-settings-panel="my-profile"${activeTab !== "my-profile" ? " hidden" : ""}>
              <article class="settings-card">
                <div class="settings-card-head">
                  <div>
                    <h2>Profile photo</h2>
                    <p>Upload a square JPEG, PNG, or WebP image (max 5 MB). Compressed locally to 256×256 WebP.</p>
                  </div>
                  <span class="demo-badge">${esc(formatRole(user.role))}</span>
                </div>

                <div class="avatar-uploader">
                  <div class="avatar-preview-wrap" id="avatarPreviewWrap">
                    ${renderAvatarMarkup(profile.avatar, p.fullName || user.name, isCustomer)}
                  </div>
                  <div class="avatar-meta">
                    <div class="avatar-identity">
                      <h3 id="avatarDisplayName">${esc(p.fullName || user.name)}</h3>
                    </div>
                    <div class="avatar-email">${esc(user.email)}</div>
                    <div class="avatar-actions">
                      <input type="file" id="avatarFileInput" accept="image/jpeg,image/jpg,image/png,image/webp" hidden>
                      <button type="button" class="btn btn-primary btn-sm" id="avatarUploadBtn">
                        ${icon("upload", 15)}
                        <span id="avatarUploadLabel">${profile.avatar ? "Change photo" : "Upload photo"}</span>
                      </button>
                      <button type="button" class="btn btn-danger-ghost btn-sm" id="avatarRemoveBtn"${profile.avatar ? "" : " hidden"}>
                        ${icon("trash-2", 15)} Remove photo
                      </button>
                    </div>
                    <div class="avatar-hint">Allowed: JPG, PNG, WebP (up to 5 MB). SVG and executables are blocked.</div>
                    <div class="upload-progress" id="avatarProgress" hidden>
                      <div class="upload-progress-track"><div class="upload-progress-bar" id="avatarProgressBar"></div></div>
                      <span class="upload-progress-label" id="avatarProgressLabel">Processing…</span>
                    </div>
                  </div>
                </div>

                <div id="avatarFeedback" style="margin-top:14px" hidden></div>

                <div class="avatar-pending-bar" id="avatarPendingBar" hidden>
                  <span class="avatar-pending-info" id="avatarPendingInfo">Preview ready — click Save photo to apply across MultiClient.</span>
                  <div class="listing-actions">
                    <button type="button" class="btn btn-outline btn-sm" id="avatarCancelPreviewBtn">Cancel</button>
                    <button type="button" class="btn btn-green btn-sm" id="avatarSaveBtn">${icon("save", 14)} Save photo</button>
                  </div>
                </div>
              </article>

              <article class="settings-card">
                <div class="settings-card-head">
                  <div>
                    <h2>Personal information</h2>
                    <p>Update how your profile appears across your dashboard and booking requests.</p>
                  </div>
                </div>

                <form id="personalInfoForm" novalidate>
                  <div class="form-grid">
                    <div class="form-group">
                      <label for="piFullName">Full name <span class="text-red">*</span></label>
                      <input class="field" id="piFullName" type="text" required minlength="2" maxlength="60" value="${esc(p.fullName)}" placeholder="Your full name">
                      <span class="field-error" id="errFullName" hidden></span>
                    </div>
                    <div class="form-group">
                      <label for="piEmail">Email address</label>
                      <input class="field" id="piEmail" type="email" value="${esc(user.email)}" disabled>
                      <span class="form-help">Demo account emails are read-only locally.</span>
                    </div>
                  </div>

                  <div class="form-grid">
                    <div class="form-group">
                      <label for="piPhone">Phone number</label>
                      <input class="field" id="piPhone" type="tel" maxlength="20" value="${esc(p.phone)}" placeholder="e.g. +91 98765 43210">
                      <span class="field-error" id="errPhone" hidden></span>
                    </div>
                    <div class="form-group">
                      <label for="piLocation">Location</label>
                      <input class="field" id="piLocation" type="text" maxlength="80" value="${esc(p.location)}" placeholder="e.g. Balasore, Odisha">
                    </div>
                  </div>

                  <div class="form-group">
                    <label for="piBio">Short bio</label>
                    <textarea class="field" id="piBio" maxlength="240" placeholder="Share a brief summary about yourself…">${esc(p.bio)}</textarea>
                    <span class="char-counter" id="piBioCount">${(p.bio || "").length}/240</span>
                  </div>

                  <div class="settings-actions">
                    <span class="unsaved-label" id="personalUnsaved" hidden>${icon("alert-circle", 15)} Unsaved changes</span>
                    <div class="settings-actions-btns">
                      <button type="button" class="btn btn-outline" id="personalCancelBtn">Cancel</button>
                      <button type="submit" class="btn btn-primary">${icon("save", 15)} Save changes</button>
                    </div>
                  </div>
                </form>
              </article>
            </section>

            ${isMerchant ? `
            <!-- B. BUSINESS INFORMATION (MERCHANT ONLY) -->
            <section class="settings-section" data-settings-panel="business"${activeTab !== "business" ? " hidden" : ""}>
              <article class="settings-card">
                <div class="settings-card-head">
                  <div>
                    <h2>Business branding</h2>
                    <p>Upload a studio logo and wide cover banner for your merchant profile.</p>
                  </div>
                  <span class="status status-active">Merchant only</span>
                </div>

                <div class="form-group">
                  <label>Cover photo (recommended 3:1 wide banner)</label>
                  <div class="cover-uploader" id="bizCoverPreview">
                    ${b.cover
                      ? `<img src="${esc(b.cover)}" alt="Business cover photo">`
                      : `<div class="cover-placeholder">${icon("image", 24)}<span>No cover photo uploaded yet</span><small>Compressed locally to 960×320 WebP</small></div>`}
                  </div>
                  <input type="file" id="bizCoverInput" accept="image/jpeg,image/jpg,image/png,image/webp" hidden>
                  <div class="cover-overlay-actions">
                    <button type="button" class="btn btn-outline btn-sm" id="bizCoverUploadBtn">${icon("upload", 14)} ${b.cover ? "Change cover" : "Upload cover"}</button>
                    <button type="button" class="btn btn-danger-ghost btn-sm" id="bizCoverRemoveBtn"${b.cover ? "" : " hidden"}>${icon("trash-2", 14)} Remove cover</button>
                  </div>
                  <div id="bizCoverFeedback" style="margin-top:8px" hidden></div>
                </div>

                <div class="form-group" style="margin-bottom:0">
                  <label>Business logo (square 256×256 WebP)</label>
                  <div class="logo-uploader-row">
                    <div class="logo-preview-box" id="bizLogoPreview">
                      ${b.logo ? `<img src="${esc(b.logo)}" alt="Business logo">` : icon("store", 26)}
                    </div>
                    <div style="display:flex;flex-direction:column;gap:8px">
                      <input type="file" id="bizLogoInput" accept="image/jpeg,image/jpg,image/png,image/webp" hidden>
                      <div style="display:flex;flex-wrap:wrap;gap:8px">
                        <button type="button" class="btn btn-outline btn-sm" id="bizLogoUploadBtn">${icon("upload", 14)} ${b.logo ? "Change logo" : "Upload logo"}</button>
                        <button type="button" class="btn btn-danger-ghost btn-sm" id="bizLogoRemoveBtn"${b.logo ? "" : " hidden"}>${icon("trash-2", 14)} Remove logo</button>
                      </div>
                      <span class="avatar-hint">JPG, PNG, or WebP up to 5 MB.</span>
                    </div>
                  </div>
                  <div id="bizLogoFeedback" style="margin-top:8px" hidden></div>
                </div>
              </article>

              <article class="settings-card">
                <div class="settings-card-head">
                  <div>
                    <h2>Business details</h2>
                    <p>Kept separate from your personal account details.</p>
                  </div>
                </div>

                <form id="businessInfoForm" novalidate>
                  <div class="form-grid">
                    <div class="form-group">
                      <label for="bizName">Business name <span class="text-red">*</span></label>
                      <input class="field" id="bizName" type="text" required minlength="2" maxlength="80" value="${esc(b.name || user.businessName)}" placeholder="Your studio or shop name">
                      <span class="field-error" id="errBizName" hidden></span>
                    </div>
                    <div class="form-group">
                      <label for="bizCategory">Business category</label>
                      <select class="filter-control" id="bizCategory">
                        ${CATEGORIES.map((c) => `<option${c === b.category ? " selected" : ""}>${esc(c)}</option>`).join("")}
                      </select>
                    </div>
                  </div>

                  <div class="form-group">
                    <label for="bizDescription">Business description</label>
                    <textarea class="field" id="bizDescription" maxlength="320" placeholder="Describe your services, specialties and service area…">${esc(b.description)}</textarea>
                    <span class="char-counter" id="bizDescCount">${(b.description || "").length}/320</span>
                  </div>

                  <div class="form-grid">
                    <div class="form-group">
                      <label for="bizEmail">Business email</label>
                      <input class="field" id="bizEmail" type="email" maxlength="100" value="${esc(b.email)}" placeholder="hello@yourbusiness.com">
                      <span class="field-error" id="errBizEmail" hidden></span>
                    </div>
                    <div class="form-group">
                      <label for="bizPhone">Contact number</label>
                      <input class="field" id="bizPhone" type="tel" maxlength="20" value="${esc(b.phone)}" placeholder="e.g. +91 98765 00000">
                    </div>
                  </div>

                  <div class="form-grid">
                    <div class="form-group">
                      <label for="bizAddress">Business address</label>
                      <input class="field" id="bizAddress" type="text" maxlength="160" value="${esc(b.address)}" placeholder="Street, city, state">
                    </div>
                    <div class="form-group">
                      <label for="bizWebsite">Website URL</label>
                      <input class="field" id="bizWebsite" type="url" maxlength="160" value="${esc(b.website)}" placeholder="https://yourbusiness.com">
                      <span class="field-error" id="errBizWebsite" hidden></span>
                    </div>
                  </div>

                  <div class="settings-actions">
                    <span class="unsaved-label" id="businessUnsaved" hidden>${icon("alert-circle", 15)} Unsaved changes</span>
                    <div class="settings-actions-btns">
                      <button type="button" class="btn btn-outline" id="businessCancelBtn">Cancel</button>
                      <button type="submit" class="btn btn-primary">${icon("save", 15)} Save business info</button>
                    </div>
                  </div>
                </form>
              </article>
            </section>` : ""}

            <!-- C. APPEARANCE -->
            <section class="settings-section" data-settings-panel="appearance"${activeTab !== "appearance" ? " hidden" : ""}>
              <article class="settings-card">
                <div class="settings-card-head">
                  <div>
                    <h2>Theme &amp; appearance</h2>
                    <p>Choose how MultiClient looks across pages, dashboards, tables and charts.</p>
                  </div>
                </div>

                <div class="theme-cards-grid" role="radiogroup" aria-label="Color theme">
                  <button type="button" class="theme-choice-card${themePref === "light" ? " active" : ""}" data-theme-choice="light" role="radio" aria-checked="${themePref === "light"}">
                    <div class="theme-mini-preview light-prev" aria-hidden="true">
                      <div class="mini-side"><span class="mini-bar accent"></span><span class="mini-bar"></span><span class="mini-bar"></span></div>
                      <div class="mini-body"><div class="mini-dot-row"><span style="background:#E63946"></span><span style="background:#25C46A"></span></div><div class="mini-card"></div></div>
                    </div>
                    <div class="theme-choice-foot">
                      <strong>${icon("sun", 16)} Light</strong>
                      <span class="theme-choice-check">${icon("check", 12)}</span>
                    </div>
                    <small class="muted" style="font-size:.77rem">Warm light surface (#F6F7F4)</small>
                  </button>

                  <button type="button" class="theme-choice-card${themePref === "dark" ? " active" : ""}" data-theme-choice="dark" role="radio" aria-checked="${themePref === "dark"}">
                    <div class="theme-mini-preview dark-prev" aria-hidden="true">
                      <div class="mini-side"><span class="mini-bar accent"></span><span class="mini-bar"></span><span class="mini-bar"></span></div>
                      <div class="mini-body"><div class="mini-dot-row"><span style="background:#E63946"></span><span style="background:#25C46A"></span></div><div class="mini-card"></div></div>
                    </div>
                    <div class="theme-choice-foot">
                      <strong>${icon("moon", 16)} Dark</strong>
                      <span class="theme-choice-check">${icon("check", 12)}</span>
                    </div>
                    <small class="muted" style="font-size:.77rem">Signature dark surface (#0B0F14)</small>
                  </button>

                  <button type="button" class="theme-choice-card${themePref === "system" ? " active" : ""}" data-theme-choice="system" role="radio" aria-checked="${themePref === "system"}">
                    <div class="theme-mini-preview system-prev" aria-hidden="true">
                      <div class="mini-side"><span class="mini-bar accent"></span><span class="mini-bar"></span></div>
                      <div class="mini-body"><div class="mini-dot-row"><span style="background:#E63946"></span><span style="background:#25C46A"></span></div><div class="mini-card"></div></div>
                    </div>
                    <div class="theme-choice-foot">
                      <strong>${icon("monitor", 16)} System default</strong>
                      <span class="theme-choice-check">${icon("check", 12)}</span>
                    </div>
                    <small class="muted" style="font-size:.77rem">Matches your OS setting automatically</small>
                  </button>
                </div>
              </article>
            </section>

            <!-- D. NOTIFICATIONS -->
            <section class="settings-section" data-settings-panel="notifications"${activeTab !== "notifications" ? " hidden" : ""}>
              <article class="settings-card">
                <div class="settings-card-head">
                  <div>
                    <h2>Notification preferences</h2>
                    <p>Control which activity alerts you would like to receive.</p>
                  </div>
                </div>

                <div class="inline-feedback info" style="margin-bottom:18px">
                  ${icon("info", 16)}
                  <span>UI preferences are saved locally in your browser. Actual email and push notification delivery requires backend integration.</span>
                </div>

                <form id="notificationsForm">
                  <div class="toggle-list">
                    ${[
                      ["newBooking", "New booking notifications", "Alert when a new booking request is submitted."],
                      ["bookingStatus", "Booking status updates", "Notify when a booking is confirmed, completed or cancelled."],
                      ["customerMessages", "Customer messages", "Receive alerts for new direct inquiries or notes."],
                      ["newReviews", "New reviews", "Notify when feedback is posted on a completed service."],
                      ["promotionalEmails", "Promotional emails", "Occasional tips, seasonal campaigns and marketplace highlights."],
                      ["productAnnouncements", "Product announcements", "Updates about new MultiClient features and dashboard improvements."]
                    ].map(([key, title, desc]) => `
                      <div class="toggle-row">
                        <div class="toggle-row-text">
                          <strong>${esc(title)}</strong>
                          <small>${esc(desc)}</small>
                        </div>
                        <label class="switch" aria-label="${esc(title)}">
                          <input type="checkbox" data-notif-key="${key}"${n[key] ? " checked" : ""}>
                          <span class="switch-slider"></span>
                        </label>
                      </div>`).join("")}
                  </div>

                  <div class="settings-actions">
                    <span class="muted" style="font-size:.8rem" id="notifStatusText">Preferences synced locally</span>
                    <div class="settings-actions-btns">
                      <button type="submit" class="btn btn-primary">${icon("save", 15)} Save preferences</button>
                    </div>
                  </div>
                </form>
              </article>
            </section>

            <!-- E. SECURITY (DEMO ONLY) -->
            <section class="settings-section" data-settings-panel="security"${activeTab !== "security" ? " hidden" : ""}>
              <article class="settings-card">
                <div class="settings-card-head">
                  <div>
                    <h2>Change password</h2>
                    <p>Preview the password update flow for your account.</p>
                  </div>
                  <span class="demo-badge">Frontend demo only</span>
                </div>

                <div class="inline-feedback info" style="margin-bottom:18px">
                  ${icon("shield", 16)}
                  <span>No authentication backend is connected yet. Passwords are <strong>never</strong> stored in localStorage and changes are simulated for UI demonstration only.</span>
                </div>

                <form id="securityPasswordForm" novalidate style="max-width:520px">
                  <div class="form-group">
                    <label for="secCurrentPw">Current password</label>
                    <div class="password-wrap">
                      <input class="field" id="secCurrentPw" type="password" autocomplete="current-password" placeholder="Enter current password">
                      <button type="button" class="password-eye" data-toggle-pw="secCurrentPw" aria-label="Show password">${icon("eye", 16)}</button>
                    </div>
                  </div>

                  <div class="form-group">
                    <label for="secNewPw">New password</label>
                    <div class="password-wrap">
                      <input class="field" id="secNewPw" type="password" autocomplete="new-password" placeholder="Minimum 8 characters">
                      <button type="button" class="password-eye" data-toggle-pw="secNewPw" aria-label="Show password">${icon("eye", 16)}</button>
                    </div>
                    <div class="strength-meter">
                      <div class="strength-bars" id="pwStrengthBars" data-level="0"><span></span><span></span><span></span><span></span></div>
                      <span class="strength-label" id="pwStrengthLabel">Enter a new password</span>
                    </div>
                  </div>

                  <div class="form-group">
                    <label for="secConfirmPw">Confirm new password</label>
                    <div class="password-wrap">
                      <input class="field" id="secConfirmPw" type="password" autocomplete="new-password" placeholder="Re-enter new password">
                      <button type="button" class="password-eye" data-toggle-pw="secConfirmPw" aria-label="Show password">${icon("eye", 16)}</button>
                    </div>
                    <span class="field-error" id="errPwConfirm" hidden></span>
                  </div>

                  <button type="submit" class="btn btn-primary">${icon("lock", 15)} Simulate password update</button>
                </form>
              </article>

              <article class="settings-card">
                <div class="settings-card-head">
                  <div>
                    <h2>Active session</h2>
                    <p>Current browser session holding your demo sign-in state.</p>
                  </div>
                </div>
                <div class="session-card">
                  <div class="session-main">
                    <span class="session-icon">${icon("monitor", 19)}</span>
                    <div>
                      <strong>${esc(detectBrowserLabel())}</strong>
                      <small>Signed in as ${esc(user.email)} &middot; Local browser session</small>
                    </div>
                  </div>
                  <span class="status status-active"><span class="dot"></span> Current session</span>
                </div>
              </article>
            </section>

            <!-- F. LANGUAGE & PREFERENCES -->
            <section class="settings-section" data-settings-panel="preferences"${activeTab !== "preferences" ? " hidden" : ""}>
              <article class="settings-card">
                <div class="settings-card-head">
                  <div>
                    <h2>Language &amp; regional preferences</h2>
                    <p>Customize display formatting and visibility options saved locally.</p>
                  </div>
                </div>

                <form id="preferencesForm">
                  <div class="form-grid">
                    <div class="form-group">
                      <label for="prefLanguage">Language</label>
                      <select class="filter-control" id="prefLanguage">
                        <option value="en-IN"${pref.language === "en-IN" ? " selected" : ""}>English (India)</option>
                        <option value="en-US"${pref.language === "en-US" ? " selected" : ""}>English (US)</option>
                        <option value="hi-IN"${pref.language === "hi-IN" ? " selected" : ""}>Hindi (हिन्दी — UI demo)</option>
                      </select>
                    </div>
                    <div class="form-group">
                      <label for="prefTimezone">Time zone</label>
                      <select class="filter-control" id="prefTimezone">
                        <option value="Asia/Kolkata"${pref.timezone === "Asia/Kolkata" ? " selected" : ""}>Asia/Kolkata (IST, UTC+5:30)</option>
                        <option value="UTC"${pref.timezone === "UTC" ? " selected" : ""}>UTC (Coordinated Universal Time)</option>
                        <option value="America/New_York"${pref.timezone === "America/New_York" ? " selected" : ""}>America/New_York (EST/EDT)</option>
                        <option value="Europe/London"${pref.timezone === "Europe/London" ? " selected" : ""}>Europe/London (GMT/BST)</option>
                      </select>
                    </div>
                  </div>

                  <div class="form-grid">
                    <div class="form-group">
                      <label for="prefDateFormat">Date format</label>
                      <select class="filter-control" id="prefDateFormat">
                        <option value="DD/MM/YYYY"${pref.dateFormat === "DD/MM/YYYY" ? " selected" : ""}>DD/MM/YYYY (30/12/2026)</option>
                        <option value="MM/DD/YYYY"${pref.dateFormat === "MM/DD/YYYY" ? " selected" : ""}>MM/DD/YYYY (12/30/2026)</option>
                        <option value="YYYY-MM-DD"${pref.dateFormat === "YYYY-MM-DD" ? " selected" : ""}>YYYY-MM-DD (2026-12-30)</option>
                      </select>
                    </div>
                    <div class="form-group">
                      <label for="prefVisibility">Profile visibility</label>
                      <select class="filter-control" id="prefVisibility">
                        <option value="public"${pref.profileVisibility === "public" ? " selected" : ""}>Public — visible in marketplace</option>
                        <option value="clients"${pref.profileVisibility === "clients" ? " selected" : ""}>Clients only — booked customers</option>
                        <option value="private"${pref.profileVisibility === "private" ? " selected" : ""}>Private — hidden from search</option>
                      </select>
                    </div>
                  </div>

                  <div class="settings-actions">
                    <span class="unsaved-label" id="prefsUnsaved" hidden>${icon("alert-circle", 15)} Unsaved changes</span>
                    <div class="settings-actions-btns">
                      <button type="button" class="btn btn-outline" id="prefsCancelBtn">${icon("rotate-ccw", 14)} Reset</button>
                      <button type="submit" class="btn btn-primary">${icon("save", 15)} Save preferences</button>
                    </div>
                  </div>
                </form>
              </article>
            </section>
          </div>
        </div>`;
    }

    root.innerHTML = buildHtml();

    function markDirty(section, isDirty) {
      if (isDirty) dirty.add(section);
      else dirty.delete(section);
      const dot = root.querySelector(`[data-dirty-dot="${section}"]`);
      if (dot) dot.hidden = !isDirty;
      const unsavedEl = document.getElementById(
        section === "my-profile" ? "personalUnsaved"
          : section === "business" ? "businessUnsaved"
            : section === "preferences" ? "prefsUnsaved" : ""
      );
      if (unsavedEl) unsavedEl.hidden = !isDirty;
    }

    function showFeedback(targetId, type, msg) {
      const el = document.getElementById(targetId);
      if (!el) return;
      if (!msg) {
        el.hidden = true;
        el.innerHTML = "";
        return;
      }
      el.hidden = false;
      el.className = `inline-feedback ${type}`;
      el.innerHTML = `${icon(type === "error" ? "alert-circle" : "check-circle-2", 16)}<span>${esc(msg)}</span>`;
    }

    function setFieldError(errId, inputEl, msg) {
      const err = document.getElementById(errId);
      if (err) {
        err.hidden = !msg;
        err.innerHTML = msg ? `${icon("alert-circle", 13)} ${esc(msg)}` : "";
      }
      if (inputEl) inputEl.classList.toggle("is-invalid", Boolean(msg));
    }

    async function switchTab(nextId) {
      if (nextId === activeTab) return;
      if (dirty.has(activeTab)) {
        const leave = await window.askConfirm("Unsaved changes", "You have unsaved changes in this section. Leave without saving?", "Discard & continue");
        if (!leave) return;
        dirty.delete(activeTab);
        const dot = root.querySelector(`[data-dirty-dot="${activeTab}"]`);
        if (dot) dot.hidden = true;
      }
      activeTab = nextId;
      root.querySelectorAll("[data-settings-tab]").forEach((btn) => {
        const active = btn.dataset.settingsTab === nextId;
        btn.classList.toggle("active", active);
        btn.setAttribute("aria-selected", String(active));
      });
      root.querySelectorAll("[data-settings-panel]").forEach((panel) => {
        panel.hidden = panel.dataset.settingsPanel !== nextId;
      });
    }

    root.querySelectorAll("[data-settings-tab]").forEach((btn) => {
      btn.addEventListener("click", () => switchTab(btn.dataset.settingsTab));
    });

    // Warn on tab close/refresh when unsaved changes exist
    window.addEventListener("beforeunload", (event) => {
      if (dirty.size > 0) {
        event.preventDefault();
        event.returnValue = "";
      }
    });

    // ------------------------------------------------------------------
    // A. Avatar Upload, Preview, Save & Remove
    // ------------------------------------------------------------------
    const avatarInput = document.getElementById("avatarFileInput");
    const avatarUploadBtn = document.getElementById("avatarUploadBtn");
    const avatarRemoveBtn = document.getElementById("avatarRemoveBtn");
    const avatarPreviewWrap = document.getElementById("avatarPreviewWrap");
    const avatarPendingBar = document.getElementById("avatarPendingBar");
    const avatarPendingInfo = document.getElementById("avatarPendingInfo");
    const avatarSaveBtn = document.getElementById("avatarSaveBtn");
    const avatarCancelPreviewBtn = document.getElementById("avatarCancelPreviewBtn");
    const avatarProgress = document.getElementById("avatarProgress");
    const avatarProgressBar = document.getElementById("avatarProgressBar");
    const avatarProgressLabel = document.getElementById("avatarProgressLabel");
    const avatarUploadLabel = document.getElementById("avatarUploadLabel");

    avatarUploadBtn?.addEventListener("click", () => {
      avatarInput.value = "";
      avatarInput.click();
    });

    avatarInput?.addEventListener("change", async () => {
      const file = avatarInput.files?.[0];
      if (!file) return;
      showFeedback("avatarFeedback", "", "");
      avatarProgress.hidden = false;
      avatarProgressBar.style.width = "10%";
      avatarProgressLabel.textContent = "Validating file…";

      try {
        const result = await ProfileImage.processImageFile(file, {
          width: 256,
          height: 256,
          maxTargetBytes: 200 * 1024,
          onProgress(pct, msg) {
            avatarProgressBar.style.width = `${pct}%`;
            avatarProgressLabel.textContent = msg;
          }
        });
        pendingAvatar = result;
        avatarPreviewWrap.classList.add("is-pending");
        avatarPreviewWrap.innerHTML = renderAvatarMarkup(result.dataUrl, profile.personal.fullName || user.name, isCustomer);
        avatarPendingInfo.innerHTML = `<strong>Preview ready</strong> (${result.width}×${result.height} WebP &middot; ${ProfileImage.formatBytes(result.sizeBytes)}, down from ${ProfileImage.formatBytes(result.originalSizeBytes)}).`;
        avatarPendingBar.hidden = false;
        window.setTimeout(() => { avatarProgress.hidden = true; }, 350);
      } catch (err) {
        avatarProgress.hidden = true;
        pendingAvatar = null;
        showFeedback("avatarFeedback", "error", err.message);
        Marketplace.toast(err.message, "error");
      }
    });

    avatarCancelPreviewBtn?.addEventListener("click", () => {
      pendingAvatar = null;
      avatarPreviewWrap.classList.remove("is-pending");
      avatarPreviewWrap.innerHTML = renderAvatarMarkup(profile.avatar, profile.personal.fullName || user.name, isCustomer);
      avatarPendingBar.hidden = true;
      showFeedback("avatarFeedback", "", "");
    });

    avatarSaveBtn?.addEventListener("click", () => {
      if (!pendingAvatar) return;
      try {
        profile = ProfileStorage.updateSection(user, "avatar", pendingAvatar.dataUrl);
        pendingAvatar = null;
        avatarPreviewWrap.classList.remove("is-pending");
        avatarPendingBar.hidden = true;
        avatarRemoveBtn.hidden = false;
        avatarUploadLabel.textContent = "Change photo";
        syncGlobalAvatars(user, profile.avatar);
        showFeedback("avatarFeedback", "success", "Profile photo saved and updated across your dashboard.");
        Marketplace.toast("Profile photo saved.");
      } catch (err) {
        // Keep previous saved avatar intact if storage fails / QuotaExceededError
        showFeedback("avatarFeedback", "error", err.message);
        Marketplace.toast(err.message, "error");
      }
    });

    avatarRemoveBtn?.addEventListener("click", async () => {
      const ok = await window.askConfirm("Remove profile photo?", "Your avatar will revert to your initials across MultiClient.", "Remove photo");
      if (!ok) return;
      try {
        profile = ProfileStorage.updateSection(user, "avatar", null);
        pendingAvatar = null;
        avatarPreviewWrap.classList.remove("is-pending");
        avatarPreviewWrap.innerHTML = renderAvatarMarkup(null, profile.personal.fullName || user.name, isCustomer);
        avatarPendingBar.hidden = true;
        avatarRemoveBtn.hidden = true;
        avatarUploadLabel.textContent = "Upload photo";
        syncGlobalAvatars(user, null);
        showFeedback("avatarFeedback", "success", "Profile photo removed.");
        Marketplace.toast("Profile photo removed.");
      } catch (err) {
        showFeedback("avatarFeedback", "error", err.message);
      }
    });

    // ------------------------------------------------------------------
    // B. Personal Information Form
    // ------------------------------------------------------------------
    const piForm = document.getElementById("personalInfoForm");
    const piName = document.getElementById("piFullName");
    const piPhone = document.getElementById("piPhone");
    const piLocation = document.getElementById("piLocation");
    const piBio = document.getElementById("piBio");
    const piBioCount = document.getElementById("piBioCount");

    function resetPersonalForm() {
      piName.value = profile.personal.fullName || user.name;
      piPhone.value = profile.personal.phone || "";
      piLocation.value = profile.personal.location || "";
      piBio.value = profile.personal.bio || "";
      piBioCount.textContent = `${piBio.value.length}/240`;
      setFieldError("errFullName", piName, "");
      setFieldError("errPhone", piPhone, "");
      markDirty("my-profile", false);
    }

    piForm?.addEventListener("input", () => {
      piBioCount.textContent = `${piBio.value.length}/240`;
      markDirty("my-profile", true);
    });

    document.getElementById("personalCancelBtn")?.addEventListener("click", () => {
      resetPersonalForm();
      Marketplace.toast("Reverted unsaved personal info changes.");
    });

    piForm?.addEventListener("submit", (event) => {
      event.preventDefault();
      const fullName = piName.value.trim();
      const phone = piPhone.value.trim();
      const location = piLocation.value.trim();
      const bio = piBio.value.trim();

      let valid = true;
      if (fullName.length < 2) {
        setFieldError("errFullName", piName, "Please enter at least 2 characters.");
        valid = false;
      } else setFieldError("errFullName", piName, "");

      if (phone && !/^[+\d\s\-()]{7,20}$/.test(phone)) {
        setFieldError("errPhone", piPhone, "Enter a valid phone number (7–20 digits/symbols).");
        valid = false;
      } else setFieldError("errPhone", piPhone, "");

      if (!valid) return;

      try {
        profile = ProfileStorage.updateSection(user, "personal", { fullName, email: user.email, phone, location, bio });
        user = Marketplace.updateCurrentUser({ name: fullName });
        document.getElementById("avatarDisplayName").textContent = fullName;
        const greeting = document.getElementById(isMerchant ? "merchantGreeting" : "customerGreeting");
        if (greeting) greeting.textContent = fullName.split(" ")[0];
        if (!profile.avatar && !pendingAvatar) {
          avatarPreviewWrap.innerHTML = renderAvatarMarkup(null, fullName, isCustomer);
        }
        syncGlobalAvatars(user, profile.avatar);
        markDirty("my-profile", false);
        Marketplace.toast("Personal information saved.");
      } catch (err) {
        Marketplace.toast(err.message, "error");
      }
    });

    // ------------------------------------------------------------------
    // C. Business Information (Merchant only)
    // ------------------------------------------------------------------
    if (isMerchant) {
      const bindBizImage = (inputId, uploadBtnId, removeBtnId, previewId, feedbackId, field, dims, maxBytes) => {
        const inp = document.getElementById(inputId);
        const upBtn = document.getElementById(uploadBtnId);
        const rmBtn = document.getElementById(removeBtnId);
        const prev = document.getElementById(previewId);

        upBtn?.addEventListener("click", () => { inp.value = ""; inp.click(); });
        inp?.addEventListener("change", async () => {
          const file = inp.files?.[0];
          if (!file) return;
          showFeedback(feedbackId, "", "");
          try {
            const res = await ProfileImage.processImageFile(file, {
              width: dims.w,
              height: dims.h,
              maxTargetBytes: maxBytes
            });
            if (field === "logo") pendingLogo = res.dataUrl;
            else pendingCover = res.dataUrl;
            prev.innerHTML = `<img src="${esc(res.dataUrl)}" alt="Business ${field} preview">`;
            rmBtn.hidden = false;
            markDirty("business", true);
            showFeedback(feedbackId, "info", `Preview ready (${res.width}×${res.height} WebP · ${ProfileImage.formatBytes(res.sizeBytes)}). Click Save business info to keep.`);
          } catch (err) {
            showFeedback(feedbackId, "error", err.message);
            Marketplace.toast(err.message, "error");
          }
        });

        rmBtn?.addEventListener("click", () => {
          if (field === "logo") {
            pendingLogo = "";
            prev.innerHTML = icon("store", 26);
          } else {
            pendingCover = "";
            prev.innerHTML = `<div class="cover-placeholder">${icon("image", 24)}<span>No cover photo uploaded yet</span><small>Compressed locally to 960×320 WebP</small></div>`;
          }
          rmBtn.hidden = true;
          markDirty("business", true);
          showFeedback(feedbackId, "info", `Click Save business info to remove ${field}.`);
        });
      };

      bindBizImage("bizLogoInput", "bizLogoUploadBtn", "bizLogoRemoveBtn", "bizLogoPreview", "bizLogoFeedback", "logo", { w: 256, h: 256 }, 200 * 1024);
      bindBizImage("bizCoverInput", "bizCoverUploadBtn", "bizCoverRemoveBtn", "bizCoverPreview", "bizCoverFeedback", "cover", { w: 960, h: 320 }, 240 * 1024);

      const bizForm = document.getElementById("businessInfoForm");
      const bizName = document.getElementById("bizName");
      const bizCategory = document.getElementById("bizCategory");
      const bizDesc = document.getElementById("bizDescription");
      const bizDescCount = document.getElementById("bizDescCount");
      const bizEmail = document.getElementById("bizEmail");
      const bizPhone = document.getElementById("bizPhone");
      const bizAddress = document.getElementById("bizAddress");
      const bizWebsite = document.getElementById("bizWebsite");

      bizForm?.addEventListener("input", () => {
        bizDescCount.textContent = `${bizDesc.value.length}/320`;
        markDirty("business", true);
      });

      document.getElementById("businessCancelBtn")?.addEventListener("click", () => {
        const b = profile.business;
        bizName.value = b.name || user.businessName || "";
        bizCategory.value = b.category || "Technology";
        bizDesc.value = b.description || "";
        bizDescCount.textContent = `${bizDesc.value.length}/320`;
        bizEmail.value = b.email || "";
        bizPhone.value = b.phone || "";
        bizAddress.value = b.address || "";
        bizWebsite.value = b.website || "";
        pendingLogo = null;
        pendingCover = null;
        document.getElementById("bizLogoPreview").innerHTML = b.logo ? `<img src="${esc(b.logo)}" alt="Business logo">` : icon("store", 26);
        document.getElementById("bizLogoRemoveBtn").hidden = !b.logo;
        document.getElementById("bizCoverPreview").innerHTML = b.cover ? `<img src="${esc(b.cover)}" alt="Business cover photo">` : `<div class="cover-placeholder">${icon("image", 24)}<span>No cover photo uploaded yet</span><small>Compressed locally to 960×320 WebP</small></div>`;
        document.getElementById("bizCoverRemoveBtn").hidden = !b.cover;
        showFeedback("bizLogoFeedback", "", "");
        showFeedback("bizCoverFeedback", "", "");
        setFieldError("errBizName", bizName, "");
        setFieldError("errBizEmail", bizEmail, "");
        setFieldError("errBizWebsite", bizWebsite, "");
        markDirty("business", false);
        Marketplace.toast("Reverted unsaved business changes.");
      });

      bizForm?.addEventListener("submit", (event) => {
        event.preventDefault();
        const name = bizName.value.trim();
        const email = bizEmail.value.trim();
        const website = bizWebsite.value.trim();
        let valid = true;

        if (name.length < 2) {
          setFieldError("errBizName", bizName, "Business name must be at least 2 characters.");
          valid = false;
        } else setFieldError("errBizName", bizName, "");

        if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
          setFieldError("errBizEmail", bizEmail, "Enter a valid email address.");
          valid = false;
        } else setFieldError("errBizEmail", bizEmail, "");

        if (website && !/^https?:\/\/.+/i.test(website)) {
          setFieldError("errBizWebsite", bizWebsite, "Website URL must start with http:// or https://");
          valid = false;
        } else setFieldError("errBizWebsite", bizWebsite, "");

        if (!valid) return;

        const nextLogo = pendingLogo === "" ? null : (pendingLogo || profile.business.logo);
        const nextCover = pendingCover === "" ? null : (pendingCover || profile.business.cover);

        try {
          profile = ProfileStorage.updateSection(user, "business", {
            name,
            category: bizCategory.value,
            description: bizDesc.value.trim(),
            email,
            phone: bizPhone.value.trim(),
            address: bizAddress.value.trim(),
            website,
            logo: nextLogo,
            cover: nextCover
          });
          user = Marketplace.updateCurrentUser({ businessName: name });
          pendingLogo = null;
          pendingCover = null;
          showFeedback("bizLogoFeedback", "", "");
          showFeedback("bizCoverFeedback", "", "");
          markDirty("business", false);
          Marketplace.toast("Business information saved.");
        } catch (err) {
          Marketplace.toast(err.message, "error");
        }
      });
    }

    // ------------------------------------------------------------------
    // D. Appearance Theme Cards
    // ------------------------------------------------------------------
    function paintThemeCards(pref) {
      root.querySelectorAll("[data-theme-choice]").forEach((card) => {
        const active = card.dataset.themeChoice === pref;
        card.classList.toggle("active", active);
        card.setAttribute("aria-checked", String(active));
      });
    }

    root.querySelectorAll("[data-theme-choice]").forEach((card) => {
      card.addEventListener("click", () => {
        const pref = card.dataset.themeChoice;
        window.Theme?.setPreference(pref, { animate: true });
        paintThemeCards(pref);
        Marketplace.toast(`Theme set to ${pref === "system" ? "system default" : pref}.`);
      });
    });

    document.addEventListener("multiclient:theme-change", () => {
      paintThemeCards(window.Theme ? window.Theme.savedPreference() : "system");
    });

    // ------------------------------------------------------------------
    // E. Notification Switches
    // ------------------------------------------------------------------
    const notifForm = document.getElementById("notificationsForm");
    notifForm?.addEventListener("change", () => {
      const statusEl = document.getElementById("notifStatusText");
      if (statusEl) statusEl.textContent = "Unsaved notification changes";
    });
    notifForm?.addEventListener("submit", (event) => {
      event.preventDefault();
      const updated = {};
      notifForm.querySelectorAll("[data-notif-key]").forEach((chk) => {
        updated[chk.dataset.notifKey] = chk.checked;
      });
      try {
        profile = ProfileStorage.updateSection(user, "notifications", updated);
        const statusEl = document.getElementById("notifStatusText");
        if (statusEl) statusEl.textContent = "Preferences saved locally";
        Marketplace.toast("Notification preferences saved.");
      } catch (err) {
        Marketplace.toast(err.message, "error");
      }
    });

    // ------------------------------------------------------------------
    // F. Security (Frontend Demo Only — never stores passwords)
    // ------------------------------------------------------------------
    root.querySelectorAll("[data-toggle-pw]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const target = document.getElementById(btn.dataset.togglePw);
        if (!target) return;
        const show = target.type === "password";
        target.type = show ? "text" : "password";
        btn.innerHTML = icon(show ? "eye-off" : "eye", 16);
        btn.setAttribute("aria-label", show ? "Hide password" : "Show password");
      });
    });

    const newPw = document.getElementById("secNewPw");
    const confirmPw = document.getElementById("secConfirmPw");
    const bars = document.getElementById("pwStrengthBars");
    const label = document.getElementById("pwStrengthLabel");

    newPw?.addEventListener("input", () => {
      const s = scorePassword(newPw.value);
      bars.dataset.level = String(s.level);
      label.textContent = s.label;
    });

    document.getElementById("securityPasswordForm")?.addEventListener("submit", (event) => {
      event.preventDefault();
      const cur = document.getElementById("secCurrentPw").value;
      const nw = newPw.value;
      const cf = confirmPw.value;
      if (!cur || nw.length < 8) {
        setFieldError("errPwConfirm", confirmPw, "Enter your current password and a new password (8+ chars).");
        return;
      }
      if (nw !== cf) {
        setFieldError("errPwConfirm", confirmPw, "New passwords do not match.");
        return;
      }
      setFieldError("errPwConfirm", confirmPw, "");
      // Intentionally clear & DO NOT store any password
      event.target.reset();
      bars.dataset.level = "0";
      label.textContent = "Enter a new password";
      Marketplace.toast("Demo only: password change simulated (nothing stored).");
    });

    // ------------------------------------------------------------------
    // G. Language & Preferences
    // ------------------------------------------------------------------
    const prefsForm = document.getElementById("preferencesForm");
    prefsForm?.addEventListener("input", () => markDirty("preferences", true));

    document.getElementById("prefsCancelBtn")?.addEventListener("click", () => {
      const pr = profile.preferences;
      document.getElementById("prefLanguage").value = pr.language;
      document.getElementById("prefTimezone").value = pr.timezone;
      document.getElementById("prefDateFormat").value = pr.dateFormat;
      document.getElementById("prefVisibility").value = pr.profileVisibility;
      markDirty("preferences", false);
      Marketplace.toast("Preferences reset to saved values.");
    });

    prefsForm?.addEventListener("submit", (event) => {
      event.preventDefault();
      try {
        profile = ProfileStorage.updateSection(user, "preferences", {
          language: document.getElementById("prefLanguage").value,
          timezone: document.getElementById("prefTimezone").value,
          dateFormat: document.getElementById("prefDateFormat").value,
          profileVisibility: document.getElementById("prefVisibility").value
        });
        markDirty("preferences", false);
        Marketplace.toast("Language & regional preferences saved.");
      } catch (err) {
        Marketplace.toast(err.message, "error");
      }
    });

    // Initial sync across sidebar/topbar
    syncGlobalAvatars(user, profile.avatar);

    return {
      switchTab,
      hasUnsaved: () => dirty.size > 0,
      getProfile: () => profile
    };
  }

  window.SettingsUI = { mount, syncGlobalAvatars };
})();
