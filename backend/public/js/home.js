/* ==========================================================================
   MultiClient Homepage Controller
   Full-width photographic hero interactions (live search suggestions,
   keyboard navigation, clear button, subtle scroll parallax) + page sections.
   Supports both direct load and no-reload SPA navigation.
   ========================================================================== */
(function () {
  "use strict";

  let parallaxBound = false;
  let outsideClickBound = false;

  function bindParallax() {
    if (parallaxBound) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    parallaxBound = true;
    let ticking = false;

    window.addEventListener("scroll", () => {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(() => {
        const img = document.getElementById("heroBgImg");
        const hero = document.getElementById("hero");
        if (img && hero) {
          const rect = hero.getBoundingClientRect();
          if (rect.bottom > 0 && rect.top < window.innerHeight) {
            const offset = Math.min(48, Math.max(0, window.scrollY * 0.14));
            img.style.transform = `translate3d(0, ${offset.toFixed(1)}px, 0) scale(1.04)`;
          }
        }
        ticking = false;
      });
    }, { passive: true });
  }

  function initHeroSearch(categories) {
    const form = document.getElementById("heroSearch");
    const input = document.getElementById("heroSearchInput");
    const clearBtn = document.getElementById("heroSearchClear");
    const box = document.getElementById("heroSearchSuggestions");
    if (!form || !input || !box || form.dataset.bound) return;
    form.dataset.bound = "1";

    const esc = Marketplace.escapeHTML;
    const icon = (name, size = 16) => (window.Icons ? window.Icons.svg(name, { size }) : "");
    let activeIdx = -1;
    let currentItems = [];

    function go(dest) {
      closeBox();
      if (window.Router) window.Router.navigate(dest);
      else window.location.href = dest;
    }

    function closeBox() {
      box.hidden = true;
      input.setAttribute("aria-expanded", "false");
      activeIdx = -1;
    }

    function setActive(index) {
      const nodes = box.querySelectorAll(".hero-sug-item");
      if (!nodes.length) { activeIdx = -1; return; }
      activeIdx = (index + nodes.length) % nodes.length;
      nodes.forEach((n, i) => {
        const active = i === activeIdx;
        n.classList.toggle("is-active", active);
        n.setAttribute("aria-selected", String(active));
        if (active) n.scrollIntoView({ block: "nearest" });
      });
    }

    function renderSuggestions() {
      const q = input.value.trim().toLowerCase();
      clearBtn.hidden = input.value.length === 0;

      const services = Marketplace.getServices().filter((s) => s.available !== false);
      let matchedServices = [];
      let matchedCategories = [];

      if (!q) {
        matchedServices = services.slice(0, 4);
        matchedCategories = categories.slice(0, 3);
      } else {
        matchedServices = services.filter((s) =>
          `${s.title} ${s.category} ${s.provider} ${s.location || ""}`.toLowerCase().includes(q)
        ).slice(0, 5);
        matchedCategories = categories.filter((c) =>
          `${c.name} ${c.subtitle}`.toLowerCase().includes(q)
        ).slice(0, 3);
      }

      currentItems = [];
      let html = "";

      if (matchedServices.length) {
        html += `<div class="hero-sug-group-label">${q ? "Matching services" : "Popular services"}</div>`;
        matchedServices.forEach((s) => {
          const dest = `services.html?q=${encodeURIComponent(s.title)}`;
          const idx = currentItems.push({ dest }) - 1;
          html += `
            <button type="button" class="hero-sug-item" role="option" data-sug-idx="${idx}" aria-selected="false">
              <span class="hero-sug-main">
                <span class="hero-sug-icon">${Marketplace.categoryIcon(s.category)}</span>
                <span>
                  <strong>${esc(s.title)}</strong>
                  <small>${esc(s.provider)} &middot; ${esc(s.location || "Online")}</small>
                </span>
              </span>
              <span class="hero-sug-meta">${Marketplace.money(s.price)}</span>
            </button>`;
        });
      }

      if (matchedCategories.length) {
        html += `<div class="hero-sug-group-label">Categories</div>`;
        matchedCategories.forEach((c) => {
          const dest = `services.html?category=${encodeURIComponent(c.name)}`;
          const idx = currentItems.push({ dest }) - 1;
          html += `
            <button type="button" class="hero-sug-item" role="option" data-sug-idx="${idx}" aria-selected="false">
              <span class="hero-sug-main">
                <span class="hero-sug-icon">${icon(c.icon, 16)}</span>
                <span>
                  <strong>${esc(c.name)}</strong>
                  <small>${esc(c.subtitle)}</small>
                </span>
              </span>
              <span class="muted">${icon("arrow-right", 14)}</span>
            </button>`;
        });
      }

      if (!currentItems.length) {
        html = `
          <div class="hero-sug-empty">
            ${icon("search", 20)}
            <span>No services found for &ldquo;<strong>${esc(input.value.trim())}</strong>&rdquo;</span>
            <button type="button" class="btn btn-outline btn-sm" data-browse-all>Browse all services</button>
          </div>`;
      }

      box.innerHTML = html;
      box.hidden = false;
      input.setAttribute("aria-expanded", "true");
      activeIdx = -1;
    }

    input.addEventListener("focus", renderSuggestions);
    input.addEventListener("input", renderSuggestions);

    input.addEventListener("keydown", (event) => {
      if (event.key === "ArrowDown") {
        event.preventDefault();
        if (box.hidden) renderSuggestions();
        setActive(activeIdx + 1);
      } else if (event.key === "ArrowUp") {
        event.preventDefault();
        if (box.hidden) renderSuggestions();
        setActive(activeIdx - 1);
      } else if (event.key === "Enter" && activeIdx >= 0 && currentItems[activeIdx]) {
        event.preventDefault();
        go(currentItems[activeIdx].dest);
      } else if (event.key === "Escape") {
        closeBox();
      }
    });

    clearBtn?.addEventListener("click", () => {
      input.value = "";
      clearBtn.hidden = true;
      input.focus();
      renderSuggestions();
    });

    box.addEventListener("click", (event) => {
      const btn = event.target.closest("[data-sug-idx]");
      if (btn) {
        const item = currentItems[Number(btn.dataset.sugIdx)];
        if (item) go(item.dest);
        return;
      }
      if (event.target.closest("[data-browse-all]")) go("services.html");
    });

    form.addEventListener("submit", (event) => {
      event.preventDefault();
      const query = input.value.trim();
      go(query ? `services.html?q=${encodeURIComponent(query)}` : "services.html");
    });

    if (!outsideClickBound) {
      outsideClickBound = true;
      document.addEventListener("click", (event) => {
        if (event.target.closest(".hero-search-wrap")) return;
        const activeBox = document.getElementById("heroSearchSuggestions");
        const activeInput = document.getElementById("heroSearchInput");
        if (activeBox) activeBox.hidden = true;
        if (activeInput) activeInput.setAttribute("aria-expanded", "false");
      });
    }
  }

  function initHomePage() {
    const categoryGrid = document.getElementById("categoryGrid");
    if (!categoryGrid) return;

    const esc = Marketplace.escapeHTML;
    const icon = (name, opts) => (window.Icons ? window.Icons.svg(name, opts) : "");

    const CATEGORIES = [
      { name: "Technology", subtitle: "Websites, apps & IT", img: "assets/images/cat-technology.webp", icon: "laptop" },
      { name: "Home Services", subtitle: "Deep cleaning & care", img: "assets/images/cat-home-services.webp", icon: "home" },
      { name: "Beauty & Wellness", subtitle: "Salon & grooming", img: "assets/images/cat-beauty-wellness.webp", icon: "scissors" },
      { name: "Repairs", subtitle: "AC, wiring & appliances", img: "assets/images/cat-repairs.webp", icon: "wrench" },
      { name: "Education", subtitle: "1-to-1 tutoring", img: "assets/images/cat-education.webp", icon: "graduation-cap" },
      { name: "Events", subtitle: "Photo & coverage", img: "assets/images/cat-events.webp", icon: "camera" },
      { name: "Business", subtitle: "Networks & ops", img: "assets/images/cat-business.webp", icon: "briefcase" },
      { name: "Automotive", subtitle: "Diagnostics & service", img: "assets/images/cat-automotive.webp", icon: "car" }
    ];

    const DEMO_PROVIDERS = [
      { name: "PixelCraft Studio", initials: "PC", category: "Technology & IT", location: "Online / Bhubaneswar", rating: "4.9", accent: "accent-red" },
      { name: "FreshNest Services", initials: "FN", category: "Home Cleaning", location: "Balasore", rating: "4.8", accent: "accent-green" },
      { name: "QuickFix Experts", initials: "QF", category: "Repairs & AC", location: "Balasore", rating: "4.8", accent: "" },
      { name: "GlowUp Studio", initials: "GU", category: "Beauty & Salon", location: "Balasore", rating: "4.7", accent: "accent-green" }
    ];

    const DEMO_TESTIMONIALS = [
      {
        quote: "Comparing starting prices and requesting an evening slot took under two minutes. I could track confirmation status right from my dashboard.",
        author: "Aarav S.",
        role: "Sample customer review",
        service: "Home Deep Cleaning"
      },
      {
        quote: "Listing my packages and responding to booking requests from one clean workspace keeps my week far more organized than scattered messages.",
        author: "Neha P.",
        role: "Sample provider review",
        service: "Salon & Grooming"
      },
      {
        quote: "Having clear service scopes before booking saves back-and-forth calls. Great prototype for discovering dependable local technicians.",
        author: "Rohan K.",
        role: "Sample customer review",
        service: "AC & Appliance Repair"
      }
    ];

    categoryGrid.innerHTML = CATEGORIES.map((cat) => `
      <a class="category-card" href="services.html?category=${encodeURIComponent(cat.name)}">
        <div class="category-thumb">
          <img src="${esc(cat.img)}" alt="${esc(cat.name)} services" loading="lazy" decoding="async" onerror="this.onerror=null;this.src='assets/images/fallback-service.webp'">
        </div>
        <div class="category-body">
          <div class="category-body-main">
            <span class="category-icon-box">${icon(cat.icon, { size: 17 })}</span>
            <div>
              <strong>${esc(cat.name)}</strong>
              <small>${esc(cat.subtitle)}</small>
            </div>
          </div>
          <span class="category-arrow">${icon("chevron-right", { size: 16 })}</span>
        </div>
      </a>`).join("");

    const available = Marketplace.getServices().filter((s) => s.available !== false);

    const trendingTarget = document.getElementById("trendingServices");
    if (trendingTarget) {
      const trending = available.slice().sort((a, b) => (b.reviews || 0) - (a.reviews || 0)).slice(0, 3);
      Marketplace.renderServiceCards(trendingTarget, trending);
    }

    const topRatedTarget = document.getElementById("topRatedServices");
    if (topRatedTarget) {
      const topRated = available.slice().sort((a, b) => (b.rating || 0) - (a.rating || 0)).slice(0, 3);
      Marketplace.renderServiceCards(topRatedTarget, topRated);
    }

    const providerGrid = document.getElementById("featuredProviders");
    if (providerGrid) {
      providerGrid.innerHTML = DEMO_PROVIDERS.map((p) => `
        <article class="provider-card">
          <div class="provider-card-head">
            <span class="provider-avatar ${p.accent}">${esc(p.initials)}</span>
            <div>
              <strong>${esc(p.name)}</strong>
              <small>${esc(p.category)}</small>
            </div>
          </div>
          <div class="service-meta">
            <span class="service-meta-loc">${icon("map-pin", { size: 14 })}${esc(p.location)}</span>
            <span class="rating">${icon("star", { size: 13, fill: "currentColor" })}${esc(p.rating)}</span>
          </div>
          <div class="provider-stats">
            <span>Demo listing</span>
            <a href="services.html?q=${encodeURIComponent(p.name)}" class="text-red" style="font-weight:700;display:inline-flex;align-items:center;gap:4px">View ${icon("arrow-right", { size: 13 })}</a>
          </div>
        </article>`).join("");
    }

    const testimonialGrid = document.getElementById("testimonialGrid");
    if (testimonialGrid) {
      const stars = Array.from({ length: 5 }, () => icon("star", { size: 14, fill: "currentColor" })).join("");
      testimonialGrid.innerHTML = DEMO_TESTIMONIALS.map((t) => `
        <article class="testimonial-card">
          <div class="testimonial-stars" aria-label="5 out of 5 sample stars">${stars}</div>
          <blockquote>&ldquo;${esc(t.quote)}&rdquo;</blockquote>
          <div class="testimonial-author">
            <div>
              <strong>${esc(t.author)}</strong>
              <small>${esc(t.role)} &middot; ${esc(t.service)}</small>
            </div>
            <span class="demo-badge">Demo</span>
          </div>
        </article>`).join("");
    }

    initHeroSearch(CATEGORIES);
    bindParallax();
  }

  window.PageInit = window.PageInit || {};
  window.PageInit.home = initHomePage;

  document.addEventListener("DOMContentLoaded", initHomePage);
})();
