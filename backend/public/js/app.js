/* ==========================================================================
   MultiClient Core Marketplace Module
   Preserves existing localStorage keys and all working user/service/booking flows.
   Backend API/MongoDB integration can replace read/write helpers cleanly later.
   ========================================================================== */
(function () {
  "use strict";

  const KEYS = {
    users: "multiclient_users_v1",
    session: "multiclient_session_v1",
    services: "multiclient_services_v1",
    bookings: "multiclient_bookings_v1",
    favourites: "multiclient_favourites_v1"
  };

  const starterServices = [
    {
      id: "svc-web",
      title: "Website Design & Development",
      category: "Technology",
      price: 2500,
      rating: 4.9,
      reviews: 124,
      duration: "3–5 days",
      provider: "PixelCraft Studio",
      location: "Online",
      available: true,
      featured: true,
      trending: true,
      merchantId: "demo-merchant",
      description: "Modern, responsive websites for growing businesses. Includes a clean design, mobile-friendly layout and basic SEO setup."
    },
    {
      id: "svc-clean",
      title: "Home Deep Cleaning",
      category: "Home Services",
      price: 899,
      rating: 4.8,
      reviews: 86,
      duration: "2–3 hours",
      provider: "FreshNest Services",
      location: "Balasore",
      available: true,
      featured: true,
      trending: true,
      merchantId: "demo-merchant",
      description: "A detailed home cleaning service covering kitchens, bathrooms, bedrooms and living spaces with eco-safe supplies."
    },
    {
      id: "svc-beauty",
      title: "Salon & Grooming",
      category: "Beauty & Wellness",
      price: 699,
      rating: 4.7,
      reviews: 92,
      duration: "45–90 min",
      provider: "GlowUp Studio",
      location: "Balasore",
      available: true,
      featured: true,
      trending: true,
      merchantId: "demo-merchant",
      description: "Personal grooming, haircut and salon care delivered by experienced professionals in a hygienic studio or at home."
    },
    {
      id: "svc-repair",
      title: "AC & Appliance Repair",
      category: "Repairs",
      price: 499,
      rating: 4.8,
      reviews: 73,
      duration: "1–2 hours",
      provider: "QuickFix Experts",
      location: "Balasore",
      available: true,
      featured: true,
      trending: true,
      merchantId: "demo-merchant",
      description: "Diagnostics, servicing and repair support for air conditioners, electrical panels and everyday home appliances."
    },
    {
      id: "svc-tutor",
      title: "Personal Mathematics Tutor",
      category: "Education",
      price: 400,
      rating: 4.9,
      reviews: 51,
      duration: "1 hour",
      provider: "LearnWise Academy",
      location: "Online",
      available: true,
      featured: false,
      trending: false,
      merchantId: "demo-merchant",
      description: "One-to-one mathematics sessions focused on clear concepts, structured practice and confident exam preparation."
    },
    {
      id: "svc-photo",
      title: "Event Photography",
      category: "Events",
      price: 1800,
      rating: 4.8,
      reviews: 39,
      duration: "2 hours",
      provider: "FrameStory Media",
      location: "Balasore",
      available: true,
      featured: false,
      trending: true,
      merchantId: "demo-merchant",
      description: "Candid and portrait photography for birthdays, intimate celebrations, brand launches and personal events."
    },
    {
      id: "svc-auto",
      title: "Car Diagnostic & Servicing",
      category: "Automotive",
      price: 1199,
      rating: 4.7,
      reviews: 44,
      duration: "2–3 hours",
      provider: "DriveCare Garage",
      location: "Balasore",
      available: true,
      featured: false,
      trending: false,
      merchantId: "demo-merchant",
      description: "Multi-point vehicle inspection, computerized fault check and preventive maintenance report."
    },
    {
      id: "svc-biz",
      title: "Office Network & IT Setup",
      category: "Business",
      price: 1999,
      rating: 4.9,
      reviews: 31,
      duration: "2–4 hours",
      provider: "PixelCraft Studio",
      location: "Bhubaneswar",
      available: true,
      featured: false,
      trending: false,
      merchantId: "demo-merchant",
      description: "Structured Wi-Fi, router hardening, workstation setup and cloud backup configuration for small teams."
    }
  ];

  const starterUsers = [
    { id: "demo-customer", name: "Demo Customer", email: "customer@demo.com", role: "customer", businessName: "" },
    { id: "demo-merchant", name: "Demo Merchant", email: "merchant@demo.com", role: "merchant", businessName: "PixelCraft Studio" }
  ];

  function read(key, fallback) {
    try {
      const value = localStorage.getItem(key);
      return value ? JSON.parse(value) : fallback;
    } catch (error) {
      console.error("Unable to read browser storage:", error);
      return fallback;
    }
  }

  function write(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch (error) {
      console.error("Unable to write browser storage:", error);
      throw new Error("Browser storage is full or unavailable.");
    }
  }

  function initialize() {
    if (!localStorage.getItem(KEYS.users)) write(KEYS.users, starterUsers);
    if (!localStorage.getItem(KEYS.services)) write(KEYS.services, starterServices);
    if (!localStorage.getItem(KEYS.bookings)) write(KEYS.bookings, []);
  }

  function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, (char) => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    }[char]));
  }

  function currentUser() { return read(KEYS.session, null); }
  function getUsers() { return read(KEYS.users, []); }
  function getServices() { return read(KEYS.services, []); }
  function getBookings() { return read(KEYS.bookings, []); }
  function getService(id) { return getServices().find((item) => item.id === id) || null; }

  function getFavourites() {
    const arr = read(KEYS.favourites, []);
    return Array.isArray(arr) ? arr : [];
  }

  function toggleFavourite(serviceId) {
    const set = new Set(getFavourites());
    if (set.has(serviceId)) set.delete(serviceId);
    else set.add(serviceId);
    write(KEYS.favourites, [...set]);
    return set.has(serviceId);
  }

  function money(amount) {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0
    }).format(Number(amount) || 0);
  }

  function icon(name, opts) {
    return window.Icons ? window.Icons.svg(name, opts) : "";
  }

  function categoryIcon(category) {
    const name = window.Icons ? window.Icons.categoryIconName(category) : "layers";
    return icon(name, { size: 18 });
  }

  function categoryImage(category) {
    return window.Icons ? window.Icons.categoryImage(category) : "assets/images/fallback-service.webp";
  }

  function toast(message, type) {
    let region = document.querySelector(".toast-region");
    if (!region) {
      region = document.createElement("div");
      region.className = "toast-region";
      region.setAttribute("aria-live", "polite");
      region.setAttribute("role", "status");
      document.body.appendChild(region);
    }
    const item = document.createElement("div");
    item.className = `toast${type === "error" ? " error" : ""}`;
    const iconEl = document.createElement("span");
    iconEl.className = "icon";
    iconEl.innerHTML = icon(type === "error" ? "x" : "check-circle-2", { size: 17 });
    const textEl = document.createElement("span");
    textEl.textContent = message;
    item.append(iconEl, textEl);
    while (region.children.length >= 3) region.firstElementChild.remove();
    region.appendChild(item);
    window.setTimeout(() => {
      item.style.opacity = "0";
      item.style.transition = "opacity 180ms ease";
      window.setTimeout(() => item.remove(), 200);
    }, 3400);
  }

  function statusClass(status) {
    const key = String(status || "").toLowerCase();
    if (key === "pending") return "status-pending";
    if (["cancelled", "rejected", "hidden", "unavailable"].includes(key)) return "status-muted";
    return "status-active";
  }

  function serviceCard(service) {
    const title = escapeHTML(service.title);
    const category = escapeHTML(service.category);
    const description = escapeHTML(service.description);
    const provider = escapeHTML(service.provider);
    const location = escapeHTML(service.location || "Online");
    const imgSrc = escapeHTML(categoryImage(service.category));
    const fallbackSrc = "assets/images/fallback-service.webp";
    const available = service.available !== false;
    const ratingVal = Number(service.rating || 5).toFixed(1);
    const reviewCount = Number(service.reviews || 0);
    return `
      <article class="service-card">
        <div class="service-art">
          <img src="${imgSrc}" alt="${title} — ${category}" loading="lazy" decoding="async" onerror="this.onerror=null;this.src='${fallbackSrc}'">
          <span class="art-label">${category}</span>
          <span class="art-status"><span class="dot ${available ? "" : "dot-muted"}"></span>${available ? "Available" : "Unavailable"}</span>
        </div>
        <div class="service-info">
          <div class="service-meta">
            <span class="service-meta-loc">${icon("map-pin", { size: 14 })}${location}</span>
            <span class="rating">${icon("star", { size: 13, fill: "currentColor" })}${ratingVal} <span class="muted">(${reviewCount})</span></span>
          </div>
          <h3>${title}</h3>
          <p>${description}</p>
          <div class="provider-line">${icon("shield-check", { size: 14 })}<span>${provider}</span></div>
          <div class="service-bottom">
            <div class="price">${money(service.price)} <small>/ starting</small></div>
            <div class="service-actions">
              ${available
                ? `<a class="btn btn-primary btn-sm" href="booking.html?service=${encodeURIComponent(service.id)}">Book now ${icon("arrow-right", { size: 14 })}</a>`
                : `<span class="btn btn-outline btn-sm" aria-disabled="true">Unavailable</span>`}
            </div>
          </div>
        </div>
      </article>`;
  }

  function renderServiceCards(target, services) {
    const element = typeof target === "string" ? document.querySelector(target) : target;
    if (!element) return;
    if (!services.length) {
      element.innerHTML = `<div class="empty-state"><span class="empty-state-icon">${icon("search", { size: 20 })}</span><strong>No services found</strong>Try another search term or clear a filter.</div>`;
      return;
    }
    element.innerHTML = services.map(serviceCard).join("");
  }

  function logout() {
    localStorage.removeItem(KEYS.session);
    window.location.href = "index.html";
  }

  function renderLayout() {
    const user = currentUser();
    const path = window.location.pathname.split("/").pop() || "index.html";
    const header = document.querySelector("[data-site-header]");
    const footer = document.querySelector("[data-site-footer]");

    if (header) {
      const dashboardHref = user?.role === "merchant" ? "merchant-dashboard.html" : "customer-dashboard.html";
      header.classList.add("site-header");
      header.innerHTML = `
        <div class="container nav-wrap">
          <a class="brand" href="index.html" aria-label="MultiClient home">
            <span class="brand-mark">M</span>
            <span class="brand-text">Multi<em>Client</em></span>
          </a>
          <nav class="nav-links" aria-label="Main navigation">
            <a class="${path === "index.html" ? "active" : ""}" href="index.html">Home</a>
            <a class="${path === "services.html" ? "active" : ""}" href="services.html">Explore services</a>
            <a href="index.html#categories">Categories</a>
            <a href="index.html#how-it-works">How it works</a>
            <a href="index.html#for-providers">For providers</a>
          </nav>
          <div class="nav-right">
            <div class="nav-actions">
              ${user
                ? `<span class="nav-user">Hi, ${escapeHTML(user.name.split(" ")[0])}</span>
                   <a class="btn btn-outline btn-sm" href="${dashboardHref}">Dashboard</a>
                   <button class="btn btn-ghost btn-sm" type="button" data-logout>Log out</button>`
                : `<a class="btn btn-ghost btn-sm" href="login.html">Log in</a>
                   <a class="btn btn-primary btn-sm" href="register.html">Get started</a>`}
            </div>
            <button class="theme-toggle" type="button" data-theme-toggle aria-label="Switch theme"></button>
            <button class="mobile-menu" type="button" aria-label="Toggle navigation" aria-expanded="false">${icon("menu", { size: 20 })}</button>
          </div>
        </div>`;

      const menuButton = header.querySelector(".mobile-menu");
      menuButton?.addEventListener("click", () => {
        const opened = header.classList.toggle("menu-open");
        menuButton.setAttribute("aria-expanded", String(opened));
        menuButton.innerHTML = icon(opened ? "x" : "menu", { size: 20 });
      });
      header.querySelector("[data-logout]")?.addEventListener("click", logout);
    }

    if (footer) {
      footer.classList.add("site-footer");
      footer.innerHTML = `
        <div class="container footer-grid">
          <div class="footer-brand">
            <a class="brand" href="index.html">
              <span class="brand-mark">M</span>
              <span class="brand-text">Multi<em>Client</em></span>
            </a>
            <p>A modern multi-client service marketplace connecting customers with independent local and online professionals.</p>
          </div>
          <div class="footer-col">
            <h3>Marketplace</h3>
            <ul>
              <li><a href="services.html">Explore services</a></li>
              <li><a href="services.html?category=Home%20Services">Home services</a></li>
              <li><a href="services.html?category=Technology">Technology</a></li>
              <li><a href="services.html?category=Repairs">Repairs &amp; maintenance</a></li>
            </ul>
          </div>
          <div class="footer-col">
            <h3>For users</h3>
            <ul>
              <li><a href="index.html#how-it-works">How booking works</a></li>
              <li><a href="register.html?role=merchant">Become a provider</a></li>
              <li><a href="login.html">Log in</a></li>
              <li><a href="register.html">Create account</a></li>
            </ul>
          </div>
          <div class="footer-col">
            <h3>Demo workspaces</h3>
            <ul>
              <li><a href="customer-dashboard.html">Customer dashboard</a></li>
              <li><a href="merchant-dashboard.html">Merchant dashboard</a></li>
              <li><a href="admin.html">Admin demo preview</a></li>
              <li><a href="design-system.html">Design tokens</a></li>
            </ul>
          </div>
        </div>
        <div class="container footer-bottom">
          <span>&copy; ${new Date().getFullYear()} MultiClient Marketplace</span>
          <span>Demo prototype — providers, bookings, reviews and chart figures are sample data.</span>
        </div>`;
    }

    if (window.Theme) window.Theme.updateButtons(window.Theme.currentTheme());
  }

  function registerUser({ name, email, role, businessName }) {
    const users = getUsers();
    const normalizedEmail = email.trim().toLowerCase();
    if (users.some((u) => u.email.toLowerCase() === normalizedEmail)) {
      throw new Error("An account with this email already exists. Please log in instead.");
    }
    const user = {
      id: `user-${Date.now()}`,
      name: name.trim(),
      email: normalizedEmail,
      role,
      businessName: role === "merchant" ? businessName.trim() : ""
    };
    users.push(user);
    write(KEYS.users, users);
    write(KEYS.session, user);
    return user;
  }

  function loginUser(email) {
    const normalizedEmail = email.trim().toLowerCase();
    const user = getUsers().find((item) => item.email.toLowerCase() === normalizedEmail);
    if (!user) throw new Error("No demo profile found for this email. Register first or use one of the demo accounts.");
    write(KEYS.session, user);
    return user;
  }

  function updateCurrentUser(changes) {
    const user = currentUser();
    if (!user) throw new Error("Not signed in.");
    const updated = { ...user, ...changes };
    const users = getUsers().map((u) => (u.id === user.id ? updated : u));
    write(KEYS.users, users);
    write(KEYS.session, updated);
    return updated;
  }

  function requireRole(role) {
    const user = currentUser();
    if (!user) {
      window.location.href = `login.html?next=${encodeURIComponent(window.location.pathname.split("/").pop())}`;
      return null;
    }
    if (role && user.role !== role) {
      toast(`This page is for ${role}s. Redirecting to your workspace.`, "error");
      window.setTimeout(() => {
        window.location.href = user.role === "merchant" ? "merchant-dashboard.html" : "customer-dashboard.html";
      }, 900);
      return null;
    }
    return user;
  }

  function addService(input) {
    const user = currentUser();
    if (!user || user.role !== "merchant") throw new Error("Please log in with a merchant account to add a service.");
    const services = getServices();
    const service = {
      id: `svc-${Date.now()}`,
      title: input.title.trim(),
      category: input.category,
      price: Number(input.price),
      rating: 5,
      reviews: 0,
      duration: input.duration.trim() || "As arranged",
      provider: user.businessName || user.name,
      location: input.location.trim() || "Online",
      available: true,
      merchantId: user.id,
      description: input.description.trim()
    };
    services.unshift(service);
    write(KEYS.services, services);
    return service;
  }

  function updateService(id, changes) {
    const user = currentUser();
    const services = getServices();
    const index = services.findIndex((item) => item.id === id && item.merchantId === user?.id);
    if (index < 0) throw new Error("Service not found or you do not have permission to update it.");
    if (services[index].blocked && changes.available) throw new Error("An admin has hidden this service.");
    services[index] = { ...services[index], ...changes };
    write(KEYS.services, services);
  }

  function deleteService(id) {
    const user = currentUser();
    const services = getServices();
    const service = services.find((item) => item.id === id && item.merchantId === user?.id);
    if (!service) throw new Error("Service not found or you do not have permission to delete it.");
    write(KEYS.services, services.filter((item) => item.id !== id));
  }

  function moderateService(id) {
    const services = getServices();
    const service = services.find((item) => item.id === id);
    if (!service) throw new Error("Service not found.");
    service.blocked = !service.blocked;
    service.available = !service.blocked;
    write(KEYS.services, services);
    return service;
  }

  function createBooking({ serviceId, date, time, notes }) {
    const user = currentUser();
    if (!user || user.role !== "customer") throw new Error("Please log in with a customer account to book a service.");
    const service = getService(serviceId);
    if (!service || service.available === false) throw new Error("This service is no longer available.");
    const bookings = getBookings();
    if (bookings.some((b) => b.serviceId === serviceId && b.date === date && b.time === time && ["Pending", "Confirmed"].includes(b.status))) {
      throw new Error("That time slot is already requested. Please choose another time.");
    }
    const booking = {
      id: `MC-${Date.now().toString().slice(-8)}`,
      serviceId: service.id,
      serviceTitle: service.title,
      category: service.category,
      provider: service.provider,
      customerId: user.id,
      customerName: user.name,
      merchantId: service.merchantId,
      price: service.price,
      date,
      time,
      notes: notes.trim(),
      status: "Pending"
    };
    bookings.unshift(booking);
    write(KEYS.bookings, bookings);
    return booking;
  }

  function getMyBookings() {
    const user = currentUser();
    if (!user) return [];
    return getBookings().filter((b) => (user.role === "merchant" ? b.merchantId === user.id : b.customerId === user.id));
  }

  function updateBookingStatus(bookingId, status) {
    const user = currentUser();
    if (!user || user.role !== "merchant") throw new Error("Only a merchant can update booking requests.");
    const bookings = getBookings();
    const index = bookings.findIndex((b) => b.id === bookingId && b.merchantId === user.id);
    if (index < 0) throw new Error("Booking request not found.");
    if (!["Pending", "Confirmed", "Cancelled", "Completed", "Rejected"].includes(status)) throw new Error("Invalid booking status.");
    bookings[index].status = status;
    write(KEYS.bookings, bookings);
  }

  function changeOwnBooking(id, allowed, changes) {
    const user = currentUser();
    const bookings = getBookings();
    const booking = bookings.find((b) => b.id === id && b.customerId === user?.id);
    if (!booking || !allowed.includes(booking.status)) throw new Error("This booking can’t be changed.");
    Object.assign(booking, changes);
    write(KEYS.bookings, bookings);
  }

  initialize();
  renderLayout();

  window.Marketplace = {
    KEYS,
    escapeHTML,
    currentUser,
    getUsers,
    getServices,
    getBookings,
    getService,
    getFavourites,
    toggleFavourite,
    money,
    icon,
    categoryIcon,
    categoryImage,
    statusClass,
    toast,
    serviceCard,
    renderServiceCards,
    registerUser,
    loginUser,
    updateCurrentUser,
    requireRole,
    addService,
    updateService,
    deleteService,
    moderateService,
    createBooking,
    getMyBookings,
    updateBookingStatus,
    changeOwnBooking,
    logout
  };
})();
