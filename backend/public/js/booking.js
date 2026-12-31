/* ==========================================================================
   MultiClient Booking Request Controller
   Reusable initializer supports both direct load and no-reload SPA navigation.
   ========================================================================== */
(function () {
  "use strict";

  function initBookingPage() {
    const form = document.getElementById("bookingForm");
    const panel = document.getElementById("bookingFormPanel");
    if (!form && !panel) return;

    const icon = (name, opts) => (window.Icons ? window.Icons.svg(name, opts) : "");
    const user = Marketplace.currentUser();
    if (!user) {
      const next = encodeURIComponent("booking.html" + window.location.search);
      const dest = `login.html?next=${next}`;
      if (window.Router) window.Router.navigate(dest);
      else window.location.href = dest;
      return;
    }
    if (user.role !== "customer") {
      Marketplace.toast("Please use a customer account to request a booking.", "error");
      window.setTimeout(() => { window.location.href = "merchant-dashboard.html"; }, 900);
      return;
    }

    const serviceId = new URLSearchParams(window.location.search).get("service");
    const service = Marketplace.getService(serviceId);
    const dateInput = document.getElementById("bookingDate");
    if (dateInput) dateInput.min = new Date().toLocaleDateString("en-CA");

    if (!service || service.available === false) {
      panel.innerHTML = `
        <div class="empty-state">
          <span class="empty-state-icon">${icon("calendar", { size: 22 })}</span>
          <strong>Service unavailable</strong>
          <span>This listing may have been removed or is not currently accepting bookings.</span>
          <a class="btn btn-outline" style="margin-top:8px" href="services.html">${icon("arrow-left", { size: 15 })} Browse services</a>
        </div>`;
      const summary = document.getElementById("bookingSummary");
      if (summary) summary.hidden = true;
      return;
    }

    const summaryPhoto = document.getElementById("summaryPhoto");
    if (summaryPhoto) {
      summaryPhoto.src = Marketplace.categoryImage(service.category);
      summaryPhoto.alt = `${service.title} — ${service.category}`;
      summaryPhoto.onerror = () => { summaryPhoto.src = "assets/images/fallback-service.webp"; };
    }
    document.getElementById("summaryTitle").textContent = service.title;
    document.getElementById("summaryProvider").textContent = `${service.provider} · ${service.location || "Online"}`;
    document.getElementById("summaryDescription").textContent = service.description;
    document.getElementById("summaryDuration").textContent = service.duration || "Flexible";
    document.getElementById("summaryPrice").textContent = Marketplace.money(service.price);

    if (form && !form.dataset.bound) {
      form.dataset.bound = "1";
      form.addEventListener("submit", async (event) => {
        event.preventDefault();
        const timeVal = document.getElementById("bookingTime").value;
        const summaryText = `${service.title} on ${dateInput.value} at ${timeVal}. Starting price: ${Marketplace.money(service.price)}. No payment is taken in this demo.`;
        if (!(await window.askConfirm("Confirm booking request", summaryText, "Send request"))) return;
        try {
          const booking = Marketplace.createBooking({
            serviceId: service.id,
            date: dateInput.value,
            time: timeVal,
            notes: document.getElementById("bookingNotes").value
          });
          form.hidden = true;
          const success = document.getElementById("bookingSuccess");
          success.hidden = false;
          success.innerHTML = `
            <div class="success-panel">
              <div class="success-icon">${icon("check", { size: 28, strokeWidth: 2.5 })}</div>
              <h2>Booking request sent</h2>
              <p class="muted">Your request for <strong>${Marketplace.escapeHTML(service.title)}</strong> has been saved in this browser demo.</p>
              <p>Reference: <strong>${Marketplace.escapeHTML(booking.id)}</strong></p>
              <span class="status status-pending">Pending provider confirmation</span>
              <div style="display:flex;flex-wrap:wrap;gap:10px;justify-content:center;margin-top:8px">
                <a class="btn btn-green" href="customer-dashboard.html#bookings">View my bookings</a>
                <a class="btn btn-outline" href="services.html">Explore more</a>
              </div>
            </div>`;
          Marketplace.toast("Booking request saved.");
        } catch (error) {
          Marketplace.toast(error.message, "error");
        }
      });
    }
  }

  window.PageInit = window.PageInit || {};
  window.PageInit.booking = initBookingPage;

  document.addEventListener("DOMContentLoaded", initBookingPage);
})();
