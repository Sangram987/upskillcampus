/* ==========================================================================
   MultiClient Services Marketplace Controller
   Reusable initializer supports both direct load and no-reload SPA navigation.
   ========================================================================== */
(function () {
  "use strict";

  function initServicesPage() {
    const results = document.getElementById("serviceResults");
    if (!results) return;

    const $ = (id) => document.getElementById(id);
    const PAGE_SIZE = 6;
    const services = Marketplace.getServices();
    let visible = PAGE_SIZE;

    const icon = (name, opts) => (window.Icons ? window.Icons.svg(name, opts) : "");

    const make = (tag, className, text) => {
      const node = document.createElement(tag);
      if (className) node.className = className;
      if (text !== undefined) node.textContent = text;
      return node;
    };

    function showDetails(s) {
      const modalPhoto = $("detailPhoto");
      if (modalPhoto) {
        modalPhoto.src = Marketplace.categoryImage(s.category);
        modalPhoto.alt = `${s.title} — ${s.category}`;
        modalPhoto.onerror = () => { modalPhoto.src = "assets/images/fallback-service.webp"; };
      }
      $("detailTitle").textContent = s.title;
      $("detailText").textContent = s.description || "No additional description provided.";
      $("detailMeta").textContent = `${s.provider} · ${s.location || "Online"} · ${Number(s.rating || 0).toFixed(1)} rating (${Number(s.reviews || 0)} sample) · ${s.duration || "Flexible duration"} · From ${Marketplace.money(s.price)}`;
      $("detailBook").href = `booking.html?service=${encodeURIComponent(s.id)}`;
      $("detailBook").hidden = s.available === false;
      $("detailModal").showModal();
    }

    function card(s) {
      const article = make("article", "service-card");

      const art = make("div", "service-art");
      const img = document.createElement("img");
      img.src = Marketplace.categoryImage(s.category);
      img.alt = `${s.title} — ${s.category}`;
      img.loading = "lazy";
      img.decoding = "async";
      img.addEventListener("error", () => { img.src = "assets/images/fallback-service.webp"; }, { once: true });

      const badge = make("span", "art-label", s.category);
      const status = make("span", "art-status");
      const dot = make("span", `dot${s.available === false ? " dot-muted" : ""}`);
      status.append(dot, document.createTextNode(s.available === false ? "Unavailable" : "Available"));
      art.append(img, badge, status);

      const info = make("div", "service-info");
      const meta = make("div", "service-meta");
      const loc = make("span", "service-meta-loc");
      loc.innerHTML = icon("map-pin", { size: 14 });
      loc.append(document.createTextNode(s.location || "Online"));

      const rating = make("span", "rating");
      rating.innerHTML = icon("star", { size: 13, fill: "currentColor" });
      rating.append(document.createTextNode(`${Number(s.rating || 0).toFixed(1)} `));
      rating.append(make("span", "muted", `(${Number(s.reviews || 0)})`));
      meta.append(loc, rating);

      const provider = make("div", "provider-line");
      provider.innerHTML = icon("shield-check", { size: 14 });
      provider.append(make("span", "", s.provider));

      const bottom = make("div", "service-bottom");
      const price = make("div", "price");
      price.append(document.createTextNode(`${Marketplace.money(s.price)} `), make("small", "", "/ starting"));

      const actions = make("div", "service-actions");
      const fav = make("button", "btn btn-outline btn-sm");
      fav.type = "button";
      const paintFav = () => {
        const saved = Marketplace.getFavourites().includes(s.id);
        fav.innerHTML = icon("heart", { size: 14, fill: saved ? "currentColor" : "none" });
        fav.append(document.createTextNode(saved ? " Saved" : " Save"));
        fav.style.color = saved ? "var(--red-text)" : "";
        fav.setAttribute("aria-pressed", String(saved));
      };
      paintFav();
      fav.addEventListener("click", () => {
        const isNowSaved = Marketplace.toggleFavourite(s.id);
        Marketplace.toast(isNowSaved ? "Saved to favourites." : "Removed from favourites.");
        if ($("favouriteFilter").checked) render();
        else paintFav();
      });

      const view = make("button", "btn btn-primary btn-sm", "View details");
      view.type = "button";
      view.addEventListener("click", () => showDetails(s));

      actions.append(fav, view);
      bottom.append(price, actions);
      info.append(meta, make("h3", "", s.title), make("p", "", s.description || ""), provider, bottom);
      article.append(art, info);
      return article;
    }

    function render() {
      const query = $("serviceSearch").value.trim().toLowerCase();
      const category = $("categoryFilter").value;
      const maxPrice = Number($("priceFilter").value) || Infinity;
      const minRating = Number($("ratingFilter").value) || 0;
      const location = $("locationFilter").value;
      const favSet = new Set(Marketplace.getFavourites());

      const list = services.filter((s) =>
        (!query || `${s.title} ${s.provider} ${s.category} ${s.description || ""}`.toLowerCase().includes(query)) &&
        (!category || s.category === category) &&
        Number(s.price) <= maxPrice &&
        Number(s.rating || 0) >= minRating &&
        (!location || (s.location || "Online") === location) &&
        (!$("availableFilter").checked || s.available !== false) &&
        (!$("favouriteFilter").checked || favSet.has(s.id))
      );

      const sorters = {
        popular: (a, b) => (b.reviews || 0) - (a.reviews || 0),
        "price-low": (a, b) => a.price - b.price,
        "price-high": (a, b) => b.price - a.price,
        rating: (a, b) => (b.rating || 0) - (a.rating || 0)
      };
      if (sorters[$("sortFilter").value]) list.sort(sorters[$("sortFilter").value]);

      $("resultCount").textContent = `Showing ${Math.min(visible, list.length)} of ${list.length} service${list.length === 1 ? "" : "s"}`;
      results.replaceChildren(...list.slice(0, visible).map(card));
      if (!list.length) {
        const empty = make("div", "empty-state");
        empty.innerHTML = `<span class="empty-state-icon">${icon("search", { size: 20 })}</span>`;
        empty.append(make("strong", "", "No matching services"), document.createTextNode("Try clearing a filter or searching another keyword."));
        results.append(empty);
      }
      $("loadMore").hidden = visible >= list.length;
    }

    // Populate unique locations cleanly (avoid duplicate options if re-initialized)
    const locSelect = $("locationFilter");
    while (locSelect.options.length > 1) locSelect.remove(1);
    new Set(services.map((s) => s.location || "Online")).forEach((place) => {
      locSelect.add(new Option(place, place));
    });

    const params = new URLSearchParams(window.location.search);
    $("serviceSearch").value = params.get("q") || "";
    $("categoryFilter").value = params.get("category") || "";
    if (params.get("sort")) $("sortFilter").value = params.get("sort");

    const filterBox = document.querySelector(".market-filters");
    if (filterBox && !filterBox.dataset.bound) {
      filterBox.dataset.bound = "1";
      filterBox.addEventListener("input", () => {
        visible = PAGE_SIZE;
        render();
      });
    }

    const resetBtn = $("resetFilters");
    if (resetBtn && !resetBtn.dataset.bound) {
      resetBtn.dataset.bound = "1";
      resetBtn.addEventListener("click", () => {
        $("serviceSearch").value = "";
        $("categoryFilter").value = "";
        $("priceFilter").value = "";
        $("ratingFilter").value = "";
        $("locationFilter").value = "";
        $("sortFilter").value = "recommended";
        $("availableFilter").checked = false;
        $("favouriteFilter").checked = false;
        visible = PAGE_SIZE;
        render();
      });
    }

    const loadMoreBtn = $("loadMore");
    if (loadMoreBtn && !loadMoreBtn.dataset.bound) {
      loadMoreBtn.dataset.bound = "1";
      loadMoreBtn.addEventListener("click", () => {
        visible += PAGE_SIZE;
        render();
      });
    }

    const viewToggle = $("viewToggle");
    if (viewToggle && !viewToggle.dataset.bound) {
      viewToggle.dataset.bound = "1";
      viewToggle.addEventListener("click", () => {
        const isList = results.classList.toggle("list-view");
        viewToggle.innerHTML = `${icon(isList ? "layout-grid" : "list", { size: 15 })} ${isList ? "Grid view" : "List view"}`;
        viewToggle.setAttribute("aria-pressed", String(isList));
      });
    }

    render();
  }

  window.PageInit = window.PageInit || {};
  window.PageInit.services = initServicesPage;

  document.addEventListener("DOMContentLoaded", initServicesPage);
})();
