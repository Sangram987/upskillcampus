/* ==========================================================================
   MultiClient Demo Authentication Controller
   Reusable initializer supports both direct load and no-reload SPA navigation.
   ========================================================================== */
(function () {
  "use strict";

  function initAuthPage() {
    const loginForm = document.getElementById("loginForm");
    const registerForm = document.getElementById("registerForm");
    if (!loginForm && !registerForm) return;

    const params = new URLSearchParams(window.location.search);

    function destination(user) {
      const requested = params.get("next");
      if (requested && /^(?:[a-z0-9-]+\.html)(?:\?[a-z0-9%._=&-]*)?$/i.test(requested)) return requested;
      return user.role === "merchant" ? "merchant-dashboard.html" : "customer-dashboard.html";
    }

    document.querySelectorAll("[data-demo-email]").forEach((button) => {
      if (button.dataset.bound) return;
      button.dataset.bound = "1";
      button.addEventListener("click", () => {
        document.getElementById("loginEmail").value = button.dataset.demoEmail;
        document.getElementById("loginPassword").value = "demo1234";
        document.getElementById("loginPassword").focus();
      });
    });

    if (loginForm && !loginForm.dataset.bound) {
      loginForm.dataset.bound = "1";
      loginForm.addEventListener("submit", (event) => {
        event.preventDefault();
        const email = document.getElementById("loginEmail").value;
        const password = document.getElementById("loginPassword").value;
        if (password.length < 4) return Marketplace.toast("Enter at least 4 characters for the demo password.", "error");
        try {
          const user = Marketplace.loginUser(email);
          window.location.href = destination(user);
        } catch (error) {
          Marketplace.toast(error.message, "error");
        }
      });
    }

    const roleSelect = document.getElementById("registerRole");
    const businessGroup = document.getElementById("businessNameGroup");
    const businessInput = document.getElementById("businessName");
    function updateRoleFields() {
      const isMerchant = roleSelect?.value === "merchant";
      if (businessGroup) businessGroup.hidden = !isMerchant;
      if (businessInput) businessInput.required = isMerchant;
    }
    if (roleSelect && !roleSelect.dataset.bound) {
      roleSelect.dataset.bound = "1";
      roleSelect.addEventListener("change", updateRoleFields);
    }
    if (roleSelect && params.get("role") === "merchant") roleSelect.value = "merchant";
    updateRoleFields();

    if (registerForm && !registerForm.dataset.bound) {
      registerForm.dataset.bound = "1";
      registerForm.addEventListener("submit", (event) => {
        event.preventDefault();
        const name = document.getElementById("registerName").value.trim();
        const email = document.getElementById("registerEmail").value.trim();
        const role = roleSelect.value;
        const businessName = businessInput?.value || "";
        const password = document.getElementById("registerPassword").value;
        const confirmPassword = document.getElementById("confirmPassword").value;
        if (password.length < 4) return Marketplace.toast("Password must contain at least 4 characters for this prototype.", "error");
        if (password !== confirmPassword) return Marketplace.toast("The passwords do not match.", "error");
        if (role === "merchant" && !businessName.trim()) return Marketplace.toast("Please enter your business name.", "error");
        try {
          const user = Marketplace.registerUser({ name, email, role, businessName });
          Marketplace.toast("Demo account created successfully.");
          window.setTimeout(() => { window.location.href = destination(user); }, 500);
        } catch (error) {
          Marketplace.toast(error.message, "error");
        }
      });
    }
  }

  window.PageInit = window.PageInit || {};
  window.PageInit.auth = initAuthPage;

  document.addEventListener("DOMContentLoaded", initAuthPage);
})();
