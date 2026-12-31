/* ==========================================================================
   MultiClient Merchant & Customer Dashboards
   Integrates role-aware collapsible sidebar, Chart.js analytics,
   structured booking tables, service CRUD, favourites, reviews & profile.
   ========================================================================== */
document.addEventListener("DOMContentLoaded", () => {
  const esc = Marketplace.escapeHTML;
  const icon = (name, opts) => (window.Icons ? window.Icons.svg(name, opts) : "");

  let settingsApi = null;

  if (document.body.dataset.dashboard === "merchant") initMerchantDashboard();
  if (document.body.dataset.dashboard === "customer") initCustomerDashboard();

  function statusBadge(status) {
    return `<span class="status ${Marketplace.statusClass(status)}">${esc(status)}</span>`;
  }

  function mountSettings(user, initialTab) {
    if (window.SettingsUI) {
      settingsApi = window.SettingsUI.mount({ user, initialTab: initialTab || "my-profile" });
    }
  }

  /* ------------------------------------------------------------------------
     MERCHANT DASHBOARD
     ------------------------------------------------------------------------ */
  function initMerchantDashboard() {
    const user = Marketplace.requireRole("merchant");
    if (!user) return;

    let currentPeriod = "30d";
    const chartMounts = [
      { id: "mRevenueChart", type: "revenue" },
      { id: "mBookingsChart", type: "bookings" },
      { id: "mStatusChart", type: "status" },
      { id: "mCategoryChart", type: "categories" },
      { id: "mPerformanceChart", type: "merchantPerformance" },
      { id: "mPopularityChart", type: "popularity" }
    ];

    function mountCharts() {
      if (!window.MultiCharts) return;
      const activeIds = chartMounts.filter((m) => document.getElementById(m.id));
      window.MultiCharts.mountGroup(activeIds, "merchant", currentPeriod);
    }

    const shell = window.DashboardShell.mount({
      role: "merchant",
      user,
      onViewChange(viewId, rawViewId) {
        if (viewId === "overview" || viewId === "analytics" || viewId === "earnings") {
          window.requestAnimationFrame(mountCharts);
        }
        if (viewId === "settings" && settingsApi) {
          settingsApi.switchTab(rawViewId === "profile" ? "my-profile" : "appearance");
        }
      }
    });

    const greeting = document.getElementById("merchantGreeting");
    if (greeting) greeting.textContent = user.name.split(" ")[0];

    const form = document.getElementById("addServiceForm");
    const serviceList = document.getElementById("merchantServiceList");
    const bookingTableBody = document.getElementById("merchantBookingTableBody");
    const overviewBookingBody = document.getElementById("merchantOverviewBookings");
    const customerTableBody = document.getElementById("merchantCustomersBody");
    const reviewList = document.getElementById("merchantReviewsList");
    const bookingFilter = document.getElementById("merchantBookingFilter");

    function ownedServices() {
      return Marketplace.getServices().filter((s) => s.merchantId === user.id);
    }

    function renderBookingsTable(target, bookings, emptyColspan) {
      if (!target) return;
      if (!bookings.length) {
        target.innerHTML = `<tr><td colspan="${emptyColspan}" style="text-align:center;padding:32px;color:var(--muted)">No booking requests match this view yet. When customers request your services, they appear here.</td></tr>`;
        return;
      }
      target.innerHTML = bookings.map((b) => `
        <tr>
          <td><span class="table-primary">${esc(b.serviceTitle)}</span><span class="table-sub">Ref: ${esc(b.id)}</span></td>
          <td>${esc(b.customerName || "Demo Customer")}</td>
          <td><span class="table-primary">${esc(b.date)}</span><span class="table-sub">${esc(b.time)}</span></td>
          <td class="tabular"><strong>${Marketplace.money(b.price)}</strong></td>
          <td>${statusBadge(b.status)}</td>
          <td>
            <div class="listing-actions">
              ${b.status === "Pending" ? `
                <button class="btn btn-green btn-sm" type="button" data-booking-action="${esc(b.id)}" data-status="Confirmed">Accept</button>
                <button class="btn btn-outline btn-sm" type="button" data-booking-action="${esc(b.id)}" data-status="Rejected">Reject</button>` : ""}
              ${b.status === "Confirmed" ? `
                <button class="btn btn-outline btn-sm" type="button" data-booking-action="${esc(b.id)}" data-status="Completed">Complete</button>` : ""}
              ${!["Pending", "Confirmed"].includes(b.status) ? `<span class="muted" style="font-size:.8rem">—</span>` : ""}
            </div>
          </td>
        </tr>`).join("");
    }

    function render() {
      const services = ownedServices();
      const bookings = Marketplace.getMyBookings();
      const pendingCount = bookings.filter((b) => b.status === "Pending").length;
      const completedCount = bookings.filter((b) => b.status === "Completed").length;
      const activeCount = services.filter((s) => s.available !== false).length;

      document.getElementById("merchantTotalServices").textContent = services.length;
      document.getElementById("merchantActiveServices").textContent = activeCount;
      document.getElementById("merchantBookingCount").textContent = bookings.length;
      document.getElementById("merchantPendingCount").textContent = pendingCount;
      const listingCount = document.getElementById("merchantListingCount");
      if (listingCount) listingCount.textContent = `${services.length} listing${services.length === 1 ? "" : "s"}`;

      const earningsLive = bookings.filter((b) => b.status === "Completed").reduce((sum, b) => sum + Number(b.price || 0), 0);
      const earnEl = document.getElementById("merchantCompletedValue");
      if (earnEl) earnEl.textContent = Marketplace.money(earningsLive);
      const compEl = document.getElementById("merchantCompletedCount");
      if (compEl) compEl.textContent = completedCount;

      shell?.setBadge("bookings", pendingCount);

      // Services list
      if (serviceList) {
        if (!services.length) {
          serviceList.innerHTML = `<div class="empty-state"><span class="empty-state-icon">${icon("briefcase", { size: 20 })}</span><strong>No services listed yet</strong>Use Add Service to publish your first listing.</div>`;
        } else {
          serviceList.innerHTML = services.map((s) => `
            <div class="listing-row">
              <div class="listing-main">
                <span class="service-icon">${Marketplace.categoryIcon(s.category)}</span>
                <div>
                  <strong>${esc(s.title)}</strong>
                  <small>${esc(s.category)} &middot; ${Marketplace.money(s.price)} &middot; ${esc(s.location || "Online")}</small>
                  <small>${esc(s.description)}</small>
                </div>
              </div>
              <div class="listing-actions">
                ${statusBadge(s.available === false ? "Hidden" : "Live")}
                <button class="btn btn-outline btn-sm" type="button" data-edit-service="${esc(s.id)}">${icon("edit-3", { size: 14 })} Edit</button>
                <button class="btn btn-outline btn-sm" type="button" data-toggle-service="${esc(s.id)}">${icon(s.available === false ? "eye" : "eye-off", { size: 14 })} ${s.available === false ? "Show" : "Hide"}</button>
                <button class="btn btn-danger-ghost btn-sm" type="button" data-delete-service="${esc(s.id)}">${icon("trash-2", { size: 14 })} Delete</button>
              </div>
            </div>`).join("");
        }
      }

      // Overview recent bookings (top 5)
      renderBookingsTable(overviewBookingBody, bookings.slice(0, 5), 6);

      // Filtered bookings table
      const filterVal = bookingFilter?.value || "all";
      const filteredBookings = filterVal === "all" ? bookings : bookings.filter((b) => b.status === filterVal);
      renderBookingsTable(bookingTableBody, filteredBookings, 6);

      // Customers derived from actual booking history
      if (customerTableBody) {
        const map = new Map();
        bookings.forEach((b) => {
          const key = b.customerId || b.customerName || "guest";
          const entry = map.get(key) || { name: b.customerName || "Demo Customer", count: 0, spent: 0, lastDate: b.date };
          entry.count += 1;
          entry.spent += Number(b.price || 0);
          if (b.date > entry.lastDate) entry.lastDate = b.date;
          map.set(key, entry);
        });
        const customers = [...map.values()];
        if (!customers.length) {
          customerTableBody.innerHTML = `<tr><td colspan="4" style="text-align:center;padding:30px;color:var(--muted)">No customer records yet. Customers appear automatically after booking requests.</td></tr>`;
        } else {
          customerTableBody.innerHTML = customers.map((c) => `
            <tr>
              <td><span class="table-primary">${esc(c.name)}</span></td>
              <td class="tabular">${c.count}</td>
              <td class="tabular">${Marketplace.money(c.spent)}</td>
              <td>${esc(c.lastDate)}</td>
            </tr>`).join("");
        }
      }

      // Reviews derived from completed bookings
      if (reviewList) {
        const reviews = bookings.filter((b) => b.review);
        if (!reviews.length) {
          reviewList.innerHTML = `<div class="empty-state"><span class="empty-state-icon">${icon("star", { size: 20 })}</span><strong>No customer reviews yet</strong>Completed bookings with customer feedback will appear here.</div>`;
        } else {
          reviewList.innerHTML = reviews.map((b) => `
            <div class="listing-row">
              <div class="listing-main">
                <span class="service-icon">${icon("message-square", { size: 18 })}</span>
                <div>
                  <strong>${esc(b.serviceTitle)}</strong>
                  <small>${esc(b.customerName || "Customer")} &middot; ${esc(b.date)}</small>
                  <small style="color:var(--text-secondary);margin-top:4px">&ldquo;${esc(b.review.text)}&rdquo;</small>
                </div>
              </div>
              <span class="rating">${icon("star", { size: 14, fill: "currentColor" })}${Number(b.review.rating)}/5</span>
            </div>`).join("");
        }
      }
    }

    // Period filter dropdowns (synced across overview & analytics)
    document.querySelectorAll("[data-period-select]").forEach((sel) => {
      sel.value = currentPeriod;
      sel.addEventListener("change", () => {
        currentPeriod = sel.value;
        document.querySelectorAll("[data-period-select]").forEach((other) => { other.value = currentPeriod; });
        const label = window.AnalyticsData ? window.AnalyticsData.getPeriodLabel(currentPeriod) : currentPeriod;
        document.querySelectorAll("[data-period-badge]").forEach((b) => { b.textContent = `Demo data · ${label}`; });
        mountCharts();
      });
    });

    // Empty-state toggle demo helper for testing chart states
    const emptyDemoBtn = document.getElementById("toggleEmptyChartDemo");
    let showingEmpty = false;
    emptyDemoBtn?.addEventListener("click", () => {
      showingEmpty = !showingEmpty;
      emptyDemoBtn.textContent = showingEmpty ? "Show sample data" : "Preview empty state";
      const ds = window.AnalyticsData?.getDataset("merchant", currentPeriod);
      const ids = chartMounts.filter((m) => document.getElementById(m.id));
      ids.forEach((m) => {
        window.MultiCharts?.renderChart(m.id, m.type, ds, { empty: showingEmpty, emptyMessage: "No records for this period (empty-state preview)." });
      });
    });

    bookingFilter?.addEventListener("change", render);

    // Add / edit service form
    let editingId = null;
    const fields = {
      title: "serviceTitle",
      category: "serviceCategory",
      price: "servicePrice",
      duration: "serviceDuration",
      location: "serviceLocation",
      description: "serviceDescription"
    };
    const submitBtn = form?.querySelector('[type="submit"]');
    const defaultSubmitHtml = submitBtn ? submitBtn.innerHTML : "Publish service listing";

    form?.addEventListener("submit", (event) => {
      event.preventDefault();
      try {
        if (editingId) {
          const changes = Object.fromEntries(Object.entries(fields).map(([k, id]) => [k, document.getElementById(id).value.trim()]));
          changes.price = Number(changes.price);
          Marketplace.updateService(editingId, changes);
          editingId = null;
          if (submitBtn) submitBtn.innerHTML = defaultSubmitHtml;
          form.reset();
          Marketplace.toast("Service changes saved.");
          render();
          shell?.activateView("services");
          return;
        }
        Marketplace.addService({
          title: document.getElementById("serviceTitle").value,
          category: document.getElementById("serviceCategory").value,
          price: document.getElementById("servicePrice").value,
          duration: document.getElementById("serviceDuration").value,
          location: document.getElementById("serviceLocation").value,
          description: document.getElementById("serviceDescription").value
        });
        form.reset();
        Marketplace.toast("Service published in demo marketplace.");
        render();
        shell?.activateView("services");
      } catch (error) {
        Marketplace.toast(error.message, "error");
      }
    });

    // Service list actions
    serviceList?.addEventListener("click", async (event) => {
      const editBtn = event.target.closest("[data-edit-service]");
      const toggleBtn = event.target.closest("[data-toggle-service]");
      const deleteBtn = event.target.closest("[data-delete-service]");

      if (editBtn) {
        const service = Marketplace.getService(editBtn.dataset.editService);
        if (!service) return Marketplace.toast("Service listing not found.", "error");
        editingId = service.id;
        Object.entries(fields).forEach(([k, id]) => {
          const el = document.getElementById(id);
          if (el) el.value = service[k] ?? "";
        });
        if (submitBtn) submitBtn.textContent = "Save changes";
        shell?.activateView("add-service");
        return;
      }

      try {
        if (toggleBtn) {
          const service = Marketplace.getService(toggleBtn.dataset.toggleService);
          if (!service) return Marketplace.toast("Service listing not found.", "error");
          Marketplace.updateService(service.id, { available: service.available === false });
          Marketplace.toast(service.available === false ? "Service is now visible." : "Service is now hidden.");
          render();
        }
        if (deleteBtn) {
          const ok = await window.askConfirm("Delete this listing?", "It will be removed from this browser demo.", "Delete listing");
          if (!ok) return;
          Marketplace.deleteService(deleteBtn.dataset.deleteService);
          Marketplace.toast("Service listing deleted.");
          render();
        }
      } catch (error) {
        Marketplace.toast(error.message, "error");
      }
    });

    // Booking status actions (both overview & bookings tables)
    document.addEventListener("click", (event) => {
      const btn = event.target.closest("[data-booking-action]");
      if (!btn) return;
      try {
        Marketplace.updateBookingStatus(btn.dataset.bookingAction, btn.dataset.status);
        Marketplace.toast(`Booking marked ${btn.dataset.status.toLowerCase()}.`);
        render();
      } catch (error) {
        Marketplace.toast(error.message, "error");
      }
    });

    mountSettings(user, window.location.hash === "#settings" ? "appearance" : "my-profile");
    render();
    window.requestAnimationFrame(mountCharts);
  }

  /* ------------------------------------------------------------------------
     CUSTOMER DASHBOARD
     ------------------------------------------------------------------------ */
  function initCustomerDashboard() {
    const user = Marketplace.requireRole("customer");
    if (!user) return;

    const shell = window.DashboardShell.mount({
      role: "customer",
      user,
      onViewChange(viewId, rawViewId) {
        if (viewId === "settings" && settingsApi) {
          settingsApi.switchTab(rawViewId === "profile" ? "my-profile" : "appearance");
        }
      }
    });
    const greeting = document.getElementById("customerGreeting");
    if (greeting) greeting.textContent = user.name.split(" ")[0];

    function renderBookings(target, bookings, showAllActions) {
      if (!target) return;
      if (!bookings.length) {
        target.innerHTML = `<div class="empty-state"><span class="empty-state-icon">${icon("calendar", { size: 20 })}</span><strong>No bookings yet</strong>Explore the marketplace to request your first service.<a class="btn btn-primary btn-sm" style="margin-top:8px" href="services.html">Explore services</a></div>`;
        return;
      }
      target.innerHTML = bookings.map((b) => `
        <div class="listing-row">
          <div class="listing-main">
            <span class="service-icon">${Marketplace.categoryIcon(b.category)}</span>
            <div>
              <strong>${esc(b.serviceTitle)}</strong>
              <small>${esc(b.provider)} &middot; ${esc(b.date)} at ${esc(b.time)}</small>
              <small>Ref: ${esc(b.id)} &middot; ${Marketplace.money(b.price)}</small>
            </div>
          </div>
          <div class="listing-actions">
            ${statusBadge(b.status)}
            ${showAllActions && ["Pending", "Confirmed"].includes(b.status)
              ? `<button class="btn btn-outline btn-sm" type="button" data-cancel="${esc(b.id)}">Cancel</button>`
              : ""}
          </div>
          ${showAllActions && b.review
            ? `<div style="width:100%;padding-left:52px;font-size:.82rem;color:var(--muted)">Your review: <span class="rating">${icon("star", { size: 12, fill: "currentColor" })}${Number(b.review.rating)}/5</span> &ldquo;${esc(b.review.text)}&rdquo;</div>`
            : showAllActions && b.status === "Completed"
              ? `<form class="review-form" data-review="${esc(b.id)}">
                  <select class="filter-control" name="rating" aria-label="Rating">
                    <option value="5">5 stars</option><option value="4">4 stars</option><option value="3">3 stars</option><option value="2">2 stars</option><option value="1">1 star</option>
                  </select>
                  <input class="field" name="text" aria-label="Write a review" placeholder="Share how the service went…" required maxlength="200">
                  <button class="btn btn-primary btn-sm" type="submit">Post review</button>
                </form>`
              : ""}
        </div>`).join("");
    }

    function render() {
      const bookings = Marketplace.getMyBookings();
      const pending = bookings.filter((b) => b.status === "Pending").length;
      const completed = bookings.filter((b) => b.status === "Completed").length;
      const favIds = Marketplace.getFavourites();
      const favServices = Marketplace.getServices().filter((s) => favIds.includes(s.id));

      document.getElementById("customerBookingCount").textContent = bookings.length;
      document.getElementById("customerPendingCount").textContent = pending;
      document.getElementById("customerCompletedCount").textContent = completed;
      const favCountEl = document.getElementById("customerFavCount");
      if (favCountEl) favCountEl.textContent = favServices.length;

      shell?.setBadge("bookings", pending);
      shell?.setBadge("favourites", favServices.length);

      renderBookings(document.getElementById("customerOverviewBookings"), bookings.slice(0, 4), false);
      renderBookings(document.getElementById("customerBookingList"), bookings, true);

      // Favourites grid
      const favGrid = document.getElementById("customerFavouritesGrid");
      if (favGrid) {
        if (!favServices.length) {
          favGrid.innerHTML = `<div class="empty-state"><span class="empty-state-icon">${icon("heart", { size: 20 })}</span><strong>No saved services yet</strong>Tap Save on any listing in the marketplace to bookmark it here.<a class="btn btn-outline btn-sm" style="margin-top:8px" href="services.html">Browse marketplace</a></div>`;
        } else {
          Marketplace.renderServiceCards(favGrid, favServices);
        }
      }

      // Reviews tab
      const reviewsList = document.getElementById("customerReviewsList");
      if (reviewsList) {
        const reviewed = bookings.filter((b) => b.review);
        if (!reviewed.length) {
          reviewsList.innerHTML = `<div class="empty-state"><span class="empty-state-icon">${icon("star", { size: 20 })}</span><strong>No reviews submitted yet</strong>Once a booking is marked Completed by the provider, you can rate it in My Bookings.</div>`;
        } else {
          reviewsList.innerHTML = reviewed.map((b) => `
            <div class="listing-row">
              <div class="listing-main">
                <span class="service-icon">${icon("message-square", { size: 18 })}</span>
                <div>
                  <strong>${esc(b.serviceTitle)}</strong>
                  <small>${esc(b.provider)} &middot; ${esc(b.date)}</small>
                  <small style="color:var(--text-secondary);margin-top:4px">&ldquo;${esc(b.review.text)}&rdquo;</small>
                </div>
              </div>
              <span class="rating">${icon("star", { size: 14, fill: "currentColor" })}${Number(b.review.rating)}/5</span>
            </div>`).join("");
        }
      }
    }

    function changeBooking(id, allowed, changes, message) {
      try {
        Marketplace.changeOwnBooking(id, allowed, changes);
        Marketplace.toast(message);
        render();
      } catch (err) {
        Marketplace.toast(err.message, "error");
      }
    }

    document.addEventListener("click", async (event) => {
      const cancelBtn = event.target.closest("[data-cancel]");
      if (!cancelBtn) return;
      const ok = await window.askConfirm("Cancel this booking?", "The provider will see it as cancelled.", "Cancel booking");
      if (ok) changeBooking(cancelBtn.dataset.cancel, ["Pending", "Confirmed"], { status: "Cancelled" }, "Booking cancelled.");
    });

    document.addEventListener("submit", (event) => {
      const reviewForm = event.target.closest("[data-review]");
      if (!reviewForm) return;
      event.preventDefault();
      const data = new FormData(reviewForm);
      changeBooking(
        reviewForm.dataset.review,
        ["Completed"],
        { review: { rating: Number(data.get("rating")), text: String(data.get("text") || "").trim() } },
        "Review posted."
      );
    });

    mountSettings(user, window.location.hash === "#settings" ? "appearance" : "my-profile");
    render();
  }
});
