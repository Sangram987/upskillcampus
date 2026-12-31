/* ==========================================================================
   MultiClient Admin Dashboard (Demo Preview — No Server Auth Yet)
   Integrates collapsible sidebar, all 5 Chart.js charts, moderation tables,
   users/merchants/categories views, reports & settings.
   ========================================================================== */
document.addEventListener("DOMContentLoaded", () => {
  const esc = Marketplace.escapeHTML;
  const icon = (name, opts) => (window.Icons ? window.Icons.svg(name, opts) : "");
  const $ = (id) => document.getElementById(id);

  let currentPeriod = "30d";
  const chartMounts = [
    { id: "aRevenueChart", type: "revenue" },
    { id: "aBookingsChart", type: "bookings" },
    { id: "aStatusChart", type: "status" },
    { id: "aCategoryChart", type: "categories" },
    { id: "aPerformanceChart", type: "merchantPerformance" },
    { id: "aPopularityChart", type: "popularity" }
  ];

  function mountCharts() {
    if (!window.MultiCharts) return;
    const active = chartMounts.filter((m) => $(m.id));
    window.MultiCharts.mountGroup(active, "admin", currentPeriod);
  }

  const shell = window.DashboardShell.mount({
    role: "admin",
    user: { name: "Admin Preview", email: "admin-demo@multiclient.local" },
    onViewChange(viewId) {
      if (viewId === "overview" || viewId === "analytics" || viewId === "reports") {
        window.requestAnimationFrame(mountCharts);
      }
    }
  });

  function statusBadge(status) {
    return `<span class="status ${Marketplace.statusClass(status)}">${esc(status)}</span>`;
  }

  function render() {
    const users = Marketplace.getUsers();
    const merchants = users.filter((u) => u.role === "merchant");
    const services = Marketplace.getServices();
    const bookings = Marketplace.getBookings();

    $("adminTotalUsers").textContent = users.length;
    $("adminTotalMerchants").textContent = merchants.length;
    $("adminTotalServices").textContent = services.length;
    $("adminTotalBookings").textContent = bookings.length;
    shell?.setBadge("bookings", bookings.filter((b) => b.status === "Pending").length);

    // Users table
    const usersBody = $("adminUsersBody");
    if (usersBody) {
      usersBody.innerHTML = users.map((u) => `
        <tr>
          <td><span class="table-primary">${esc(u.name)}</span></td>
          <td>${esc(u.email)}</td>
          <td>${statusBadge(u.role === "merchant" ? "Merchant" : "Customer")}</td>
          <td>${esc(u.businessName || "—")}</td>
        </tr>`).join("") || `<tr><td colspan="4" style="text-align:center;padding:24px;color:var(--muted)">No users in browser storage.</td></tr>`;
    }

    // Merchants table
    const merchantsBody = $("adminMerchantsBody");
    if (merchantsBody) {
      merchantsBody.innerHTML = merchants.map((m) => {
        const count = services.filter((s) => s.merchantId === m.id).length;
        return `
          <tr>
            <td><span class="table-primary">${esc(m.businessName || m.name)}</span><span class="table-sub">${esc(m.name)}</span></td>
            <td>${esc(m.email)}</td>
            <td class="tabular">${count}</td>
            <td>${statusBadge("Active")}</td>
          </tr>`;
      }).join("") || `<tr><td colspan="4" style="text-align:center;padding:24px;color:var(--muted)">No merchant accounts yet.</td></tr>`;
    }

    // Services moderation table
    const svcHtml = services.map((s) => `
      <tr>
        <td><span class="table-primary">${esc(s.title)}</span><span class="table-sub">${esc(s.category)}</span></td>
        <td>${esc(s.provider)}</td>
        <td class="tabular">${Marketplace.money(s.price)}</td>
        <td>${statusBadge(s.blocked ? "Hidden" : s.available === false ? "Unavailable" : "Active")}</td>
        <td>
          <button class="btn btn-outline btn-sm" type="button" data-moderate="${esc(s.id)}">
            ${icon(s.blocked ? "eye" : "eye-off", { size: 14 })} ${s.blocked ? "Restore" : "Hide"}
          </button>
        </td>
      </tr>`).join("") || `<tr><td colspan="5" style="text-align:center;padding:24px;color:var(--muted)">No services listed.</td></tr>`;

    if ($("adminServicesBody")) $("adminServicesBody").innerHTML = svcHtml;

    // Categories breakdown
    const catBody = $("adminCategoriesBody");
    if (catBody) {
      const catCounts = {};
      services.forEach((s) => { catCounts[s.category] = (catCounts[s.category] || 0) + 1; });
      const rows = Object.entries(catCounts).sort((a, b) => b[1] - a[1]);
      catBody.innerHTML = rows.map(([cat, count]) => `
        <tr>
          <td><span style="display:inline-flex;align-items:center;gap:10px">${Marketplace.categoryIcon(cat)}<strong>${esc(cat)}</strong></span></td>
          <td class="tabular">${count}</td>
          <td>${statusBadge("Active")}</td>
        </tr>`).join("");
    }

    // Bookings table
    const bookingsHtml = bookings.length
      ? bookings.map((b) => `
        <tr>
          <td><span class="table-primary">${esc(b.serviceTitle)}</span><span class="table-sub">Ref: ${esc(b.id)}</span></td>
          <td>${esc(b.provider)}</td>
          <td>${esc(b.date)} &middot; ${esc(b.time)}</td>
          <td class="tabular">${Marketplace.money(b.price)}</td>
          <td>${statusBadge(b.status)}</td>
        </tr>`).join("")
      : `<tr><td colspan="5" style="text-align:center;padding:28px;color:var(--muted)">No live demo bookings stored in this browser yet. Charts above show clearly labelled sample data.</td></tr>`;

    if ($("adminBookingsBody")) $("adminBookingsBody").innerHTML = bookingsHtml;
    if ($("adminOverviewBookings")) $("adminOverviewBookings").innerHTML = bookings.length ? bookings.slice(0, 5).map((b) => `
      <tr>
        <td><span class="table-primary">${esc(b.serviceTitle)}</span></td>
        <td>${esc(b.provider)}</td>
        <td>${esc(b.date)}</td>
        <td class="tabular">${Marketplace.money(b.price)}</td>
        <td>${statusBadge(b.status)}</td>
      </tr>`).join("") : `<tr><td colspan="5" style="text-align:center;padding:26px;color:var(--muted)">No booking requests saved in this browser yet.</td></tr>`;

    // Reviews
    const revEl = $("adminReviewsList");
    if (revEl) {
      const reviewed = bookings.filter((b) => b.review);
      revEl.innerHTML = reviewed.length
        ? reviewed.map((b) => `
          <div class="listing-row">
            <div class="listing-main">
              <span class="service-icon">${icon("message-square", { size: 18 })}</span>
              <div><strong>${esc(b.serviceTitle)}</strong><small>${esc(b.provider)} &middot; ${esc(b.date)}</small><small style="color:var(--text-secondary)">&ldquo;${esc(b.review.text)}&rdquo;</small></div>
            </div>
            <span class="rating">${icon("star", { size: 14, fill: "currentColor" })}${Number(b.review.rating)}/5</span>
          </div>`).join("")
        : `<div class="empty-state"><span class="empty-state-icon">${icon("star", { size: 20 })}</span><strong>No submitted reviews yet</strong>Customer reviews posted on completed bookings will appear here.</div>`;
    }
  }

  // Service moderation handler (uses Marketplace helper with null guard)
  document.addEventListener("click", (event) => {
    const btn = event.target.closest("[data-moderate]");
    if (!btn) return;
    try {
      const updated = Marketplace.moderateService(btn.dataset.moderate);
      Marketplace.toast(updated.blocked ? "Service hidden from marketplace." : "Service restored.");
      render();
    } catch (err) {
      Marketplace.toast(err.message, "error");
    }
  });

  // Period selector sync
  document.querySelectorAll("[data-period-select]").forEach((sel) => {
    sel.value = currentPeriod;
    sel.addEventListener("change", () => {
      currentPeriod = sel.value;
      document.querySelectorAll("[data-period-select]").forEach((o) => { o.value = currentPeriod; });
      const label = window.AnalyticsData ? window.AnalyticsData.getPeriodLabel(currentPeriod) : currentPeriod;
      document.querySelectorAll("[data-period-badge]").forEach((b) => { b.textContent = `Demo data · ${label}`; });
      mountCharts();
    });
  });

  // Theme select in settings
  const themeSel = $("adminThemeSelect");
  if (themeSel && window.Theme) {
    themeSel.value = window.Theme.currentTheme();
    themeSel.addEventListener("change", () => window.Theme.applyTheme(themeSel.value, { persist: true, animate: true }));
    document.addEventListener("multiclient:theme-change", (e) => { themeSel.value = e.detail.theme; });
  }

  render();
  window.requestAnimationFrame(mountCharts);
});
