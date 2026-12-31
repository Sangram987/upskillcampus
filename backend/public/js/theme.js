/* ==========================================================================
   MultiClient Theme Controller
   Persists light/dark choice in localStorage, respects OS preference,
   updates aria-label dynamically, and notifies Chart.js via CustomEvent.
   ========================================================================== */
(function () {
  "use strict";

  const KEY = "multiclient_theme";
  const root = document.documentElement;

  function savedTheme() {
    try {
      const val = localStorage.getItem(KEY);
      return val === "light" || val === "dark" ? val : null;
    } catch {
      return null;
    }
  }

  function preferredTheme() {
    return window.matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark";
  }

  function currentTheme() {
    return root.dataset.theme === "light" ? "light" : "dark";
  }

  function iconMarkup(theme) {
    // Show sun when dark (click switches to light), moon when light (click switches to dark)
    const iconName = theme === "dark" ? "sun" : "moon";
    return window.Icons ? window.Icons.svg(iconName, { size: 18 }) : (theme === "dark" ? "Light" : "Dark");
  }

  function updateButtons(theme) {
    const nextLabel = theme === "dark" ? "Switch to light theme" : "Switch to dark theme";
    document.querySelectorAll("[data-theme-toggle]").forEach((btn) => {
      btn.innerHTML = iconMarkup(theme);
      btn.setAttribute("aria-label", nextLabel);
      btn.setAttribute("title", nextLabel);
      btn.setAttribute("aria-pressed", String(theme === "dark"));
    });
  }

  function applyTheme(theme, options = {}) {
    const next = theme === "light" ? "light" : "dark";
    if (options.animate) {
      root.classList.add("theme-changing");
      window.setTimeout(() => root.classList.remove("theme-changing"), 260);
    }
    root.dataset.theme = next;
    updateButtons(next);
    if (options.persist) {
      try { localStorage.setItem(KEY, next); } catch { /* ignore storage errors */ }
    }
    document.dispatchEvent(new CustomEvent("multiclient:theme-change", { detail: { theme: next } }));
  }

  function toggleTheme() {
    const next = currentTheme() === "dark" ? "light" : "dark";
    applyTheme(next, { persist: true, animate: true });
  }

  function createButton() {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "theme-toggle";
    btn.setAttribute("data-theme-toggle", "");
    return btn;
  }

  function mountToggle() {
    // Bind any existing toggles rendered in HTML/JS
    let found = document.querySelectorAll("[data-theme-toggle]").length > 0;
    if (!found) {
      const target = document.querySelector(".dash-topbar-right") || document.querySelector(".nav-right") || document.querySelector(".nav-wrap");
      if (target) {
        const btn = createButton();
        const menuBtn = target.querySelector(".mobile-menu");
        if (menuBtn) target.insertBefore(btn, menuBtn);
        else target.appendChild(btn);
      }
    }
    updateButtons(currentTheme());
  }

  // Event delegation handles dynamically mounted toggles too
  document.addEventListener("click", (event) => {
    if (event.target.closest("[data-theme-toggle]")) toggleTheme();
  });

  // Follow OS theme changes until the user explicitly picks one
  window.matchMedia("(prefers-color-scheme: light)").addEventListener("change", (event) => {
    if (!savedTheme()) applyTheme(event.matches ? "light" : "dark", { animate: true });
  });

  function savedPreference() {
    try {
      const val = localStorage.getItem(KEY);
      return val === "light" || val === "dark" ? val : "system";
    } catch {
      return "system";
    }
  }

  function setPreference(pref, options = { animate: true }) {
    if (pref === "system") {
      try { localStorage.removeItem(KEY); } catch { /* ignore */ }
      applyTheme(preferredTheme(), { persist: false, animate: options.animate });
      document.dispatchEvent(new CustomEvent("multiclient:theme-pref-change", { detail: { preference: "system" } }));
      return;
    }
    applyTheme(pref, { persist: true, animate: options.animate });
    document.dispatchEvent(new CustomEvent("multiclient:theme-pref-change", { detail: { preference: pref } }));
  }

  // Initialize immediately
  const initial = root.dataset.theme === "light" || root.dataset.theme === "dark"
    ? root.dataset.theme
    : (savedTheme() || preferredTheme());
  root.dataset.theme = initial;

  document.addEventListener("DOMContentLoaded", () => {
    mountToggle();
  });

  window.Theme = { currentTheme, savedPreference, setPreference, applyTheme, toggleTheme, updateButtons };
})();
