/* ==========================================================================
   MultiClient Role-Aware Collapsible Sidebar & Dashboard Shell
   Supports customer, merchant, and admin navigation groups with tooltips,
   mobile drawer, notifications dropdown, profile menu, and breadcrumbs.
   ========================================================================== */
(function () {
  "use strict";

  const COLLAPSE_KEY = "multiclient_sidebar_collapsed";

  const NAV_CONFIG = {
    merchant: {
      roleLabel: "Merchant",
      homeLabel: "Merchant",
      groups: [
        {
          label: "Overview",
          items: [
            { id: "overview", label: "Dashboard", icon: "layout-dashboard" },
            { id: "analytics", label: "Analytics", icon: "bar-chart-3" }
          ]
        },
        {
          label: "Management",
          items: [
            { id: "services", label: "My Services", icon: "briefcase" },
            { id: "add-service", label: "Add Service", icon: "plus-circle" },
            { id: "bookings", label: "Bookings", icon: "calendar-check", badgeKey: "bookings" },
            { id: "customers", label: "Customers", icon: "users" },
            { id: "reviews", label: "Reviews", icon: "star" }
          ]
        },
        {
          label: "Business",
          items: [
            { id: "earnings", label: "Earnings", icon: "wallet" },
            { id: "reports", label: "Reports", icon: "file-text" }
          ]
        },
        {
          label: "Preferences",
          items: [
            { id: "profile", label: "Profile", icon: "user" },
            { id: "settings", label: "Settings", icon: "settings" },
            { id: "help", label: "Help & Support", icon: "help-circle" }
          ]
        }
      ],
      notifications: [
        { title: "Demo workspace ready", detail: "Charts show clearly labelled sample metrics.", time: "Just now", dot: "dot-amber" },
        { title: "Marketplace active", detail: "Edit or publish listings under My Services.", time: "Today", dot: "" }
      ]
    },
    customer: {
      roleLabel: "Customer",
      homeLabel: "Customer",
      groups: [
        {
          label: "Overview",
          items: [
            { id: "overview", label: "Dashboard", icon: "layout-dashboard" }
          ]
        },
        {
          label: "Activity",
          items: [
            { id: "bookings", label: "My Bookings", icon: "calendar-check", badgeKey: "bookings" },
            { id: "favourites", label: "Favourite Services", icon: "heart", badgeKey: "favourites" },
            { id: "reviews", label: "Reviews", icon: "star" }
          ]
        },
        {
          label: "Account",
          items: [
            { id: "profile", label: "Profile", icon: "user" },
            { id: "settings", label: "Settings", icon: "settings" },
            { id: "help", label: "Help & Support", icon: "help-circle" }
          ]
        },
        {
          label: "Discover",
          items: [
            { href: "services.html", label: "Explore Services", icon: "compass" }
          ]
        }
      ],
      notifications: [
        { title: "Welcome to MultiClient", detail: "Browse services and request your preferred time slot.", time: "Just now", dot: "" },
        { title: "No payment collected", detail: "All bookings in this prototype are request-only.", time: "Demo note", dot: "dot-amber" }
      ]
    },
    admin: {
      roleLabel: "Admin Demo",
      homeLabel: "Admin",
      groups: [
        {
          label: "Overview",
          items: [
            { id: "overview", label: "Dashboard", icon: "layout-dashboard" },
            { id: "analytics", label: "Analytics", icon: "bar-chart-3" }
          ]
        },
        {
          label: "Platform Management",
          items: [
            { id: "users", label: "Users", icon: "users" },
            { id: "merchants", label: "Merchants", icon: "store" },
            { id: "services", label: "Services", icon: "briefcase" },
            { id: "categories", label: "Categories", icon: "tags" },
            { id: "bookings", label: "Bookings", icon: "calendar-check", badgeKey: "bookings" },
            { id: "reviews", label: "Reviews", icon: "star" }
          ]
        },
        {
          label: "System",
          items: [
            { id: "reports", label: "Reports", icon: "file-text" },
            { id: "settings", label: "Settings", icon: "settings" }
          ]
        }
      ],
      notifications: [
        { title: "Admin preview mode", detail: "Server-side authentication will protect this panel later.", time: "Demo", dot: "dot-red" },
        { title: "Moderation enabled", detail: "Hide or restore service listings from the Services tab.", time: "Today", dot: "" }
      ]
    }
  };

  function initials(name) {
    return String(name || "MC")
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() || "")
      .join("") || "MC";
  }

  function svg(name, size = 18) {
    return window.Icons ? window.Icons.svg(name, { size }) : "";
  }

  function esc(val) {
    return window.Marketplace ? window.Marketplace.escapeHTML(val) : String(val ?? "");
  }

  function isCollapsedSaved() {
    try { return localStorage.getItem(COLLAPSE_KEY) === "1"; } catch { return false; }
  }

  function setCollapsedSaved(val) {
    try { localStorage.setItem(COLLAPSE_KEY, val ? "1" : "0"); } catch { /* ignore */ }
  }

  function closeAllDropdowns() {
    document.querySelectorAll(".dropdown-menu.open").forEach((m) => m.classList.remove("open"));
    document.querySelectorAll("[data-dropdown-trigger][aria-expanded='true']").forEach((t) => t.setAttribute("aria-expanded", "false"));
  }

  function mount(options) {
    const role = options.role || "customer";
    const config = NAV_CONFIG[role] || NAV_CONFIG.customer;
    const user = options.user || { name: role === "admin" ? "Admin Preview" : "Demo User", email: role === "admin" ? "admin-demo@multiclient.local" : "demo@multiclient.local" };
    const shell = document.getElementById("dashShell");
    const sidebar = document.getElementById("dashSidebar");
    const topbar = document.getElementById("dashTopbar");
    const backdrop = document.getElementById("dashBackdrop");
    if (!shell || !sidebar || !topbar) return null;

    if (isCollapsedSaved()) shell.classList.add("sidebar-collapsed");

    const avatarClass = role === "customer" ? "dash-avatar green" : "dash-avatar";

    // Build sidebar markup
    const navGroupsHtml = config.groups.map((group) => `
      <div class="dash-nav-group">
        <div class="dash-nav-label">${esc(group.label)}</div>
        ${group.items.map((item) => {
          const inner = `
            ${svg(item.icon, 18)}
            <span class="dash-nav-text">${esc(item.label)}</span>
            ${item.badgeKey ? `<span class="dash-nav-badge subtle" data-badge="${esc(item.badgeKey)}" hidden>0</span>` : ""}`;
          if (item.href) {
            return `<a class="dash-nav-item" href="${esc(item.href)}" data-tooltip="${esc(item.label)}">${inner}</a>`;
          }
          return `<button type="button" class="dash-nav-item" data-view-target="${esc(item.id)}" data-tooltip="${esc(item.label)}">${inner}</button>`;
        }).join("")}
      </div>`).join("");

    sidebar.innerHTML = `
      <div class="dash-sidebar-head">
        <a class="brand" href="index.html" aria-label="MultiClient home">
          <span class="brand-mark">M</span>
          <span class="brand-text">Multi<em>Client</em></span>
        </a>
        <button type="button" class="dash-collapse-btn" id="sidebarCollapseBtn" aria-label="Collapse sidebar" title="Collapse sidebar">
          ${svg(shell.classList.contains("sidebar-collapsed") ? "panel-left-open" : "panel-left-close", 18)}
        </button>
      </div>
      <div class="dash-role-pill">
        <span class="dot ${role === "admin" ? "dot-red" : role === "merchant" ? "dot-amber" : ""}"></span>
        <span class="dash-role-text">${esc(config.roleLabel)}</span>
      </div>
      <nav class="dash-nav" aria-label="${esc(config.roleLabel)} navigation">
        ${navGroupsHtml}
      </nav>
      <div class="dash-sidebar-foot">
        <button type="button" class="dash-user-btn" data-dropdown-trigger="sidebarProfileMenu" aria-expanded="false" aria-label="Account menu">
          <span class="${avatarClass}" data-global-avatar>${esc(initials(user.name))}</span>
          <span class="dash-user-meta">
            <strong>${esc(user.name)}</strong>
            <small>${esc(user.email)}</small>
          </span>
          <span class="dash-user-chevron">${svg("chevron-down", 15)}</span>
        </button>
        <div class="dropdown-menu profile-menu drop-up" id="sidebarProfileMenu" role="menu">
          <div class="dropdown-head">
            <div><strong>${esc(user.name)}</strong><small>${esc(config.roleLabel)}</small></div>
          </div>
          <a class="dropdown-item" href="index.html" role="menuitem">${svg("home", 16)} Back to homepage</a>
          <a class="dropdown-item" href="services.html" role="menuitem">${svg("compass", 16)} Explore services</a>
          ${role !== "admin" ? `<button type="button" class="dropdown-item" data-view-target="profile" role="menuitem">${svg("user", 16)} Profile</button>` : ""}
          <button type="button" class="dropdown-item" data-view-target="settings" role="menuitem">${svg("settings", 16)} Settings</button>
          <div class="dropdown-sep"></div>
          ${role === "admin"
            ? `<a class="dropdown-item danger" href="index.html" role="menuitem">${svg("log-out", 16)} Exit admin demo</a>`
            : `<button type="button" class="dropdown-item danger" data-dash-logout role="menuitem">${svg("log-out", 16)} Log out</button>`}
        </div>
      </div>`;

    // Build topbar markup
    const notifItemsHtml = config.notifications.map((n) => `
      <div class="notif-item">
        <span class="dot ${n.dot}" style="margin-top:6px"></span>
        <div><strong>${esc(n.title)}</strong><small>${esc(n.detail)}</small><small>${esc(n.time)}</small></div>
      </div>`).join("");

    topbar.innerHTML = `
      <div class="dash-topbar-left">
        <button type="button" class="dash-mobile-trigger" id="dashMobileTrigger" aria-label="Open navigation menu" aria-expanded="false">
          ${svg("menu", 20)}
        </button>
        <nav class="breadcrumbs" aria-label="Breadcrumb">
          <a href="index.html">MultiClient</a>
          ${svg("chevron-right", 14)}
          <span>${esc(config.homeLabel)}</span>
          ${svg("chevron-right", 14)}
          <strong id="dashBreadcrumbCurrent">Dashboard</strong>
        </nav>
      </div>
      <div class="dash-topbar-right">
        <div class="dropdown-anchor">
          <button type="button" class="topbar-icon-btn" data-dropdown-trigger="notifMenu" aria-expanded="false" aria-label="Notifications">
            ${svg("bell", 18)}
            <span class="notif-dot" aria-hidden="true"></span>
          </button>
          <div class="dropdown-menu" id="notifMenu" role="menu">
            <div class="dropdown-head"><strong>Notifications</strong><small>Demo alerts</small></div>
            ${notifItemsHtml}
          </div>
        </div>
        <button class="theme-toggle" type="button" data-theme-toggle aria-label="Switch theme"></button>
        <div class="dropdown-anchor">
          <button type="button" class="btn btn-outline btn-sm" data-dropdown-trigger="topbarProfileMenu" aria-expanded="false" style="gap:8px;padding-inline:8px 12px">
            <span class="${avatarClass}" data-global-avatar style="width:26px;height:26px;font-size:.72rem;border-radius:7px">${esc(initials(user.name))}</span>
            <span class="topbar-user-name">${esc(user.name.split(" ")[0])}</span>
            ${svg("chevron-down", 14)}
          </button>
          <div class="dropdown-menu profile-menu" id="topbarProfileMenu" role="menu">
            <div class="dropdown-head"><div><strong>${esc(user.name)}</strong><small>${esc(user.email)}</small></div></div>
            <a class="dropdown-item" href="index.html" role="menuitem">${svg("home", 16)} Homepage</a>
            <a class="dropdown-item" href="services.html" role="menuitem">${svg("compass", 16)} Marketplace</a>
            <button type="button" class="dropdown-item" data-view-target="settings" role="menuitem">${svg("settings", 16)} Settings</button>
            <div class="dropdown-sep"></div>
            ${role === "admin"
              ? `<a class="dropdown-item danger" href="index.html" role="menuitem">${svg("log-out", 16)} Exit demo</a>`
              : `<button type="button" class="dropdown-item danger" data-dash-logout role="menuitem">${svg("log-out", 16)} Log out</button>`}
          </div>
        </div>
      </div>`;

    if (window.Theme) window.Theme.updateButtons(window.Theme.currentTheme());

    // Immediately hydrate saved user avatar across sidebar & topbar
    if (user?.id && window.ProfileStorage && window.SettingsUI) {
      window.SettingsUI.syncGlobalAvatars(user, window.ProfileStorage.getAvatar(user.id));
    }

    // View switching logic
    function activateView(viewId, updateHash = true) {
      const requestedViewId = viewId;
      const views = document.querySelectorAll("[data-dash-view]");
      let targetView = document.querySelector(`[data-dash-view="${viewId}"]`);
      // Allow both "profile" and "settings" sidebar items to route into the unified Settings workspace
      if (!targetView && viewId === "profile") {
        viewId = "settings";
        targetView = document.querySelector(`[data-dash-view="settings"]`);
      }
      if (!targetView) {
        viewId = "overview";
        targetView = document.querySelector(`[data-dash-view="overview"]`);
      }
      views.forEach((v) => { v.hidden = v !== targetView; });

      let activeLabel = "Dashboard";
      const matchId = requestedViewId === "profile" && document.querySelector(`[data-dash-view="settings"]`) ? "profile" : viewId;
      sidebar.querySelectorAll("[data-view-target]").forEach((btn) => {
        const match = btn.dataset.viewTarget === matchId;
        btn.classList.toggle("active", match);
        btn.setAttribute("aria-current", match ? "page" : "false");
        if (match) activeLabel = btn.dataset.tooltip || btn.textContent.trim();
      });

      const crumb = document.getElementById("dashBreadcrumbCurrent");
      if (crumb) crumb.textContent = activeLabel;

      closeDrawer();
      closeAllDropdowns();

      if (updateHash && window.location.hash !== `#${matchId}`) {
        history.replaceState(null, "", `#${matchId}`);
      }
      if (typeof options.onViewChange === "function") options.onViewChange(viewId, requestedViewId);
      window.scrollTo({ top: 0, behavior: "auto" });
    }

    // Drawer helpers
    const mobileTrigger = document.getElementById("dashMobileTrigger");
    function openDrawer() {
      shell.classList.add("drawer-open");
      backdrop?.classList.add("open");
      mobileTrigger?.setAttribute("aria-expanded", "true");
    }
    function closeDrawer() {
      shell.classList.remove("drawer-open");
      backdrop?.classList.remove("open");
      mobileTrigger?.setAttribute("aria-expanded", "false");
    }

    mobileTrigger?.addEventListener("click", () => {
      if (shell.classList.contains("drawer-open")) closeDrawer();
      else openDrawer();
    });
    backdrop?.addEventListener("click", closeDrawer);

    // Collapse toggle
    const collapseBtn = document.getElementById("sidebarCollapseBtn");
    collapseBtn?.addEventListener("click", () => {
      const collapsed = shell.classList.toggle("sidebar-collapsed");
      setCollapsedSaved(collapsed);
      collapseBtn.innerHTML = svg(collapsed ? "panel-left-open" : "panel-left-close", 18);
      collapseBtn.setAttribute("aria-label", collapsed ? "Expand sidebar" : "Collapse sidebar");
      collapseBtn.setAttribute("title", collapsed ? "Expand sidebar" : "Collapse sidebar");
      // Re-measure charts after sidebar grid animation finishes
      window.setTimeout(() => { window.dispatchEvent(new Event("resize")); }, 260);
    });

    // Delegate navigation, dropdowns, and logout
    document.addEventListener("click", (event) => {
      const viewBtn = event.target.closest("[data-view-target]");
      if (viewBtn) {
        event.preventDefault();
        activateView(viewBtn.dataset.viewTarget);
        return;
      }

      if (event.target.closest("[data-dash-logout]")) {
        window.Marketplace?.logout();
        return;
      }

      const ddTrigger = event.target.closest("[data-dropdown-trigger]");
      if (ddTrigger) {
        event.stopPropagation();
        const menu = document.getElementById(ddTrigger.dataset.dropdownTrigger);
        const willOpen = menu && !menu.classList.contains("open");
        closeAllDropdowns();
        if (willOpen) {
          menu.classList.add("open");
          ddTrigger.setAttribute("aria-expanded", "true");
        }
        return;
      }

      if (!event.target.closest(".dropdown-menu")) closeAllDropdowns();
    });

    // Keyboard accessibility (Escape closes drawer/dropdowns)
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape") {
        closeAllDropdowns();
        closeDrawer();
      }
    });

    // Floating tooltip for collapsed desktop sidebar (no horizontal overflow/scrollbar)
    const tip = document.createElement("div");
    tip.className = "dash-floating-tooltip";
    tip.setAttribute("role", "tooltip");
    document.body.appendChild(tip);

    function showTip(el) {
      if (!shell.classList.contains("sidebar-collapsed") || window.innerWidth <= 960) return;
      const text = el.getAttribute("data-tooltip");
      if (!text) return;
      const rect = el.getBoundingClientRect();
      tip.textContent = text;
      tip.style.left = `${rect.right + 12}px`;
      tip.style.top = `${rect.top + rect.height / 2}px`;
      tip.classList.add("visible");
    }
    function hideTip() {
      tip.classList.remove("visible");
    }
    sidebar.addEventListener("mouseover", (e) => {
      const item = e.target.closest(".dash-nav-item[data-tooltip]");
      if (item) showTip(item);
    });
    sidebar.addEventListener("mouseout", (e) => {
      if (e.target.closest(".dash-nav-item[data-tooltip]")) hideTip();
    });
    sidebar.addEventListener("focusin", (e) => {
      const item = e.target.closest(".dash-nav-item[data-tooltip]");
      if (item) showTip(item);
    });
    sidebar.addEventListener("focusout", hideTip);
    sidebar.querySelector(".dash-nav")?.addEventListener("scroll", hideTip);

    // Keep sidebar/topbar name synced when profile updates
    document.addEventListener("multiclient:profile-change", (event) => {
      const nextName = event.detail?.profile?.personal?.fullName;
      if (!nextName) return;
      const sideStrong = sidebar.querySelector(".dash-user-meta strong");
      if (sideStrong) sideStrong.textContent = nextName;
      const topName = topbar.querySelector(".topbar-user-name");
      if (topName) topName.textContent = nextName.split(" ")[0];
    });

    // Handle hash deep-link
    const initialHash = window.location.hash.replace(/^#/, "") || options.initialView || "overview";
    activateView(initialHash, false);

    return {
      activateView,
      setBadge(key, value) {
        sidebar.querySelectorAll(`[data-badge="${key}"]`).forEach((el) => {
          const count = Number(value) || 0;
          el.textContent = count > 99 ? "99+" : String(count);
          el.hidden = count <= 0;
        });
      }
    };
  }

  window.DashboardShell = { mount };
})();
