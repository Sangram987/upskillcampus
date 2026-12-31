/* ==========================================================================
   MultiClient Shared UI Behaviour — Scroll Reveal, Modals & Confirm Dialog
   Uses CSS transitions and Web Animations API (no external animation library).
   ========================================================================== */
(function () {
  "use strict";

  const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function initScrollReveal(scope = document) {
    const targets = scope.querySelectorAll("[data-reveal]");
    if (!targets.length) return;
    if (prefersReduced || !("IntersectionObserver" in window)) {
      targets.forEach((el) => el.classList.add("is-visible"));
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        });
      },
      { threshold: 0.06, rootMargin: "0px 0px -20px 0px" }
    );
    targets.forEach((el) => {
      if (el.classList.contains("is-visible")) return;
      el.classList.add("reveal");
      observer.observe(el);
    });
  }

  window.initScrollReveal = initScrollReveal;

  // Native <dialog> open/close delegation
  document.addEventListener("click", (event) => {
    const opener = event.target.closest("[data-modal-open]");
    if (opener) {
      const dialog = document.getElementById(opener.dataset.modalOpen);
      if (dialog && typeof dialog.showModal === "function") dialog.showModal();
    }
    const closer = event.target.closest("[data-modal-close]");
    if (closer) closer.closest("dialog")?.close();
  });

  // Subtle Web Animations API pulse helper for refreshed containers
  window.animateRefresh = function (el) {
    if (!el || prefersReduced || typeof el.animate !== "function") return;
    el.animate(
      [
        { opacity: 0.65, transform: "translateY(4px)" },
        { opacity: 1, transform: "translateY(0)" }
      ],
      { duration: 220, easing: "cubic-bezier(0.22, 1, 0.36, 1)" }
    );
  };

  // Accessible promise-based confirmation dialog
  window.askConfirm = function (title, text, okLabel = "Confirm") {
    return new Promise((resolve) => {
      const dialog = document.createElement("dialog");
      dialog.className = "modal";
      dialog.innerHTML = `
        <h2></h2>
        <p></p>
        <form method="dialog" class="modal-actions">
          <button class="btn btn-outline" value="no" type="submit">Cancel</button>
          <button class="btn btn-primary" value="yes" type="submit"></button>
        </form>`;
      dialog.querySelector("h2").textContent = title;
      dialog.querySelector("p").textContent = text;
      dialog.querySelector('[value="yes"]').textContent = okLabel;
      dialog.addEventListener("close", () => {
        resolve(dialog.returnValue === "yes");
        window.setTimeout(() => dialog.remove(), 220);
      });
      document.body.append(dialog);
      dialog.showModal();
    });
  };

  document.addEventListener("DOMContentLoaded", () => initScrollReveal(document));
})();
