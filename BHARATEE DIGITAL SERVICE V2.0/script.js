/* ==========================================================================
   BHARATEE GROUP — Interactive Frontend Logic (Zero Dependencies)
   Handles: Service filtering/search, Live Photo Frame estimator, Portfolio
   filter & keyboard Lightbox, Packages switcher, Dual-Mode Booking & WhatsApp
   integration, Local inquiry history, Shop Open/Closed IST clock, vCard export
   ========================================================================== */

(function () {
  "use strict";

  const IS_PREVIEW = new URLSearchParams(window.location.search).get("preview") === "1";
  let DATA = window.BHARATEE_DATA;
  if (IS_PREVIEW) {
    try {
      const draftRaw = localStorage.getItem("bharatee_admin_draft_v1");
      const uploadsRaw = localStorage.getItem("bharatee_admin_uploads_v1");
      if (draftRaw) {
        DATA = JSON.parse(draftRaw);
        const uploads = uploadsRaw ? JSON.parse(uploadsRaw) : {};
        (DATA.portfolioItems || []).forEach((item) => {
          if (uploads[item.image]) item.image = uploads[item.image];
        });
      }
      const bar = document.createElement("div");
      bar.style.cssText = "position:sticky;top:0;z-index:200;background:#f85808;color:#fff;padding:10px 18px;font:700 13px/1.4 Inter,sans-serif;display:flex;align-items:center;justify-content:center;gap:14px;flex-wrap:wrap;text-align:center;";
      bar.innerHTML = '<span>Preview Mode — Showing unsaved Admin Panel draft changes</span><a href="admin.html" style="background:#fff;color:#081868;padding:4px 11px;border-radius:999px;text-decoration:none;font-size:12px;">← Back to Admin</a><a href="index.html" style="color:#fff;text-decoration:underline;font-size:12px;">Exit Preview</a>';
      document.body.prepend(bar);
    } catch { /* fallback to published data.js */ }
  }
  const BIZ = DATA.business;
  const STORAGE_KEY = "bharatee_recent_inquiries_v1";

  const ICONS = {
    briefcase: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/></svg>',
    graduation: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 10v6M2 10l10-5 10 5-10 5z"/><path d="M6 12v5c3 3 9 3 12 0v-5"/></svg>',
    "file-text": '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>',
    shield: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>',
    landmark: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="3" y1="22" x2="21" y2="22"/><line x1="6" y1="18" x2="6" y2="11"/><line x1="10" y1="18" x2="10" y2="11"/><line x1="14" y1="18" x2="14" y2="11"/><line x1="18" y1="18" x2="18" y2="11"/><polygon points="12 2 20 7 4 7"/></svg>',
    ticket: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 9a3 3 0 0 1 0 6v2a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-2a3 3 0 0 1 0-6V7a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2Z"/></svg>',
    printer: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 6 2 18 2 18 9"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/></svg>',
    layers: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/></svg>',
    camera: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></svg>',
    frame: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>',
    sparkles: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l1.9 5.8L20 10.7l-5.8 1.9L12 18.5l-1.9-5.9L4 10.7l6.1-1.9z"/></svg>',
    globe: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>',
    check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>'
  };

  const escapeHTML = (str) =>
    String(str).replace(/[&<>"']/g, (ch) => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    }[ch]));

  const waLink = (text) =>
    `https://wa.me/${BIZ.whatsappNumber}?text=${encodeURIComponent(text)}`;

  const showToast = (msg) => {
    const toast = document.getElementById("toast");
    toast.textContent = msg;
    toast.classList.add("is-show");
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => toast.classList.remove("is-show"), 2600);
  };

  /* ------------------------------------------------------------------------
     1. Live Shop Open/Closed Indicator (IST Timezone)
     ------------------------------------------------------------------------ */
  function updateShopStatus() {
    const el = document.getElementById("shopStatus");
    if (!el) return;
    try {
      const parts = new Intl.DateTimeFormat("en-IN", {
        timeZone: "Asia/Kolkata",
        hour: "numeric",
        minute: "numeric",
        hour12: false
      }).formatToParts(new Date());
      const h = parseInt(parts.find((p) => p.type === "hour").value, 10) % 24;
      const m = parseInt(parts.find((p) => p.type === "minute").value, 10);
      const cur = h + m / 60;
      const open = cur >= BIZ.openHourIST && cur < BIZ.closeHourIST;
      el.textContent = open ? "Open Now" : "Closed · Opens 9 AM";
      el.classList.toggle("is-open", open);
    } catch {
      el.textContent = "Open Daily 9 AM – 8:30 PM";
      el.classList.add("is-open");
    }
  }

  /* ------------------------------------------------------------------------
     2. Sticky Header, Scroll Spy, Scroll-to-Top & Mobile Drawer
     ------------------------------------------------------------------------ */
  const header = document.getElementById("siteHeader");
  const scrollTopBtn = document.getElementById("scrollTopBtn");
  const mobileDrawer = document.getElementById("mobileDrawer");
  const mobileMenuBtn = document.getElementById("mobileMenuBtn");
  const mobileCloseBtn = document.getElementById("mobileCloseBtn");

  window.addEventListener("scroll", () => {
    const y = window.scrollY;
    header.classList.toggle("is-scrolled", y > 24);
    scrollTopBtn.classList.toggle("is-visible", y > 520);
  }, { passive: true });

  scrollTopBtn.addEventListener("click", () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  });

  function setDrawer(open) {
    mobileDrawer.classList.toggle("is-open", open);
    mobileDrawer.setAttribute("aria-hidden", String(!open));
    mobileMenuBtn.setAttribute("aria-expanded", String(open));
    document.body.style.overflow = open ? "hidden" : "";
  }

  mobileMenuBtn.addEventListener("click", () => setDrawer(true));
  mobileCloseBtn.addEventListener("click", () => setDrawer(false));
  mobileDrawer.addEventListener("click", (e) => {
    if (e.target === mobileDrawer) setDrawer(false);
  });
  mobileDrawer.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", () => setDrawer(false));
  });

  // Active nav highlight
  const sections = document.querySelectorAll("main section[id]");
  const navLinks = document.querySelectorAll(".desktop-nav .nav-link");
  const navObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        const id = entry.target.getAttribute("id");
        navLinks.forEach((l) => {
          const href = l.getAttribute("href");
          l.classList.toggle("is-active", href === `#${id}` || (id === "about-owner" && href === "#contact"));
        });
      }
    });
  }, { rootMargin: "-40% 0px -50% 0px" });
  sections.forEach((s) => navObserver.observe(s));

  // Scroll Reveal
  const revealObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("is-in");
        revealObserver.unobserve(entry.target);
      }
    });
  }, { threshold: 0.03, rootMargin: "0px 0px 40px 0px" });
  document.querySelectorAll(".reveal").forEach((el) => revealObserver.observe(el));

  /* ------------------------------------------------------------------------
     3. Bharatee Digital Service Catalog + Search & Filter
     ------------------------------------------------------------------------ */
  let activeServiceFilter = "all";
  const servicesGrid = document.getElementById("servicesGrid");
  const serviceSearch = document.getElementById("serviceSearch");

  function renderServices() {
    const q = (serviceSearch.value || "").trim().toLowerCase();
    const list = DATA.digitalServices.filter((item) => {
      const catOk = activeServiceFilter === "all" || item.category === activeServiceFilter;
      const searchOk = !q ||
        item.title.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q);
      return catOk && searchOk;
    });

    if (!list.length) {
      servicesGrid.innerHTML = `
        <div class="empty-state">
          <strong>No matching service found.</strong><br>
          Call or WhatsApp <strong>${BIZ.phoneDisplay}</strong> — we likely handle it in-store!
        </div>`;
      return;
    }

    servicesGrid.innerHTML = list.map((s) => {
      const msg = `Hello Bharatee Digital Service, I would like to inquire about: ${s.title}.`;
      return `
        <article class="service-card" data-cat="${escapeHTML(s.category)}">
          <div class="service-top">
            <div class="service-icon">${ICONS[s.icon] || ICONS.briefcase}</div>
            <span class="turnaround-pill">${escapeHTML(s.turnaround)}</span>
          </div>
          <h3 class="service-title">${escapeHTML(s.title)}</h3>
          <p class="service-desc">${escapeHTML(s.description)}</p>
          <div class="service-foot">
            <span class="service-price">${escapeHTML(s.price)}</span>
            <a class="service-action" href="${waLink(msg)}" target="_blank" rel="noopener">
              Ask on WhatsApp <span aria-hidden="true">→</span>
            </a>
          </div>
        </article>`;
    }).join("");
  }

  document.querySelectorAll("[data-service-filter]").forEach((btn) => {
    btn.addEventListener("click", () => {
      activeServiceFilter = btn.dataset.serviceFilter;
      document.querySelectorAll("[data-service-filter]").forEach((b) => {
        const active = b === btn;
        b.classList.toggle("is-active", active);
        b.setAttribute("aria-selected", String(active));
      });
      renderServices();
    });
  });

  serviceSearch.addEventListener("input", renderServices);

  /* ------------------------------------------------------------------------
     4. Interactive Custom Photo Frame Builder
     ------------------------------------------------------------------------ */
  const fb = DATA.frameBuilder;
  const frameState = {
    style: fb.styles[0],
    size: fb.sizes[2] || fb.sizes[0],
    finish: fb.finishes[0]
  };

  const styleOptsEl = document.getElementById("frameStyleOptions");
  const sizeOptsEl = document.getElementById("frameSizeOptions");
  const finishSelEl = document.getElementById("frameFinishSelect");
  const previewFrame = document.getElementById("previewFrame");
  const frameStyleNote = document.getElementById("frameStyleNote");
  const frameDimsBadge = document.getElementById("frameDimsBadge");
  const framePriceVal = document.getElementById("framePriceVal");
  const orderFrameBtn = document.getElementById("orderFrameBtn");

  function initFrameBuilder() {
    styleOptsEl.innerHTML = fb.styles.map((st, idx) => `
      <button type="button" class="style-option ${idx === 0 ? "is-active" : ""}" data-style-id="${st.id}">
        <span class="swatch" style="background:${st.color};"></span>
        <span class="style-opt-name">${escapeHTML(st.name)}</span>
      </button>
    `).join("");

    sizeOptsEl.innerHTML = fb.sizes.map((sz) => `
      <button type="button" class="size-option ${sz.id === frameState.size.id ? "is-active" : ""}" data-size-id="${sz.id}">
        <span class="size-val">${escapeHTML(sz.label)}</span>
        <span class="size-use">${escapeHTML(sz.usage)}</span>
      </button>
    `).join("");

    finishSelEl.innerHTML = fb.finishes.map((fn) =>
      `<option value="${fn.id}">${escapeHTML(fn.name)}${fn.addon ? ` (+₹${fn.addon})` : " (Included)"}</option>`
    ).join("");

    styleOptsEl.querySelectorAll(".style-option").forEach((btn) => {
      btn.addEventListener("click", () => {
        frameState.style = fb.styles.find((s) => s.id === btn.dataset.styleId);
        styleOptsEl.querySelectorAll(".style-option").forEach((b) => b.classList.toggle("is-active", b === btn));
        updateFramePreview();
      });
    });

    sizeOptsEl.querySelectorAll(".size-option").forEach((btn) => {
      btn.addEventListener("click", () => {
        frameState.size = fb.sizes.find((s) => s.id === btn.dataset.sizeId);
        sizeOptsEl.querySelectorAll(".size-option").forEach((b) => b.classList.toggle("is-active", b === btn));
        updateFramePreview();
      });
    });

    finishSelEl.addEventListener("change", () => {
      frameState.finish = fb.finishes.find((f) => f.id === finishSelEl.value);
      updateFramePreview();
    });

    updateFramePreview();
  }

  function updateFramePreview() {
    const { style, size, finish } = frameState;
    const isAcrylic = style.id === "acrylic";
    previewFrame.classList.toggle("is-acrylic", isAcrylic);
    previewFrame.style.aspectRatio = size.ratio;

    if (!isAcrylic) {
      previewFrame.style.background = style.color;
      previewFrame.style.boxShadow = `0 22px 36px rgba(25,20,14,0.28), inset 0 0 0 3px ${style.innerBorder}`;
    } else {
      previewFrame.style.background = "";
      previewFrame.style.boxShadow = "";
    }

    const total = Math.round((size.basePrice * style.multiplier + finish.addon) / 10) * 10;
    frameStyleNote.textContent = style.note;
    frameDimsBadge.textContent = `${size.label} · ${style.name}`;
    framePriceVal.textContent = `₹${total.toLocaleString("en-IN")}`;

    const msg = `Hello Bharatee Digital Service! I would like to order a Custom Photo Frame:\n• Material: ${style.name}\n• Size: ${size.label}\n• Finish: ${finish.name}\n• Estimated Price: ₹${total}`;
    orderFrameBtn.href = waLink(msg);
  }

  /* ------------------------------------------------------------------------
     5. Bharatee Graphix Portfolio Filter & Keyboard Lightbox
     ------------------------------------------------------------------------ */
  let activeGalleryFilter = "all";
  let visiblePortfolio = [];
  let lightboxIndex = 0;

  const portfolioGrid = document.getElementById("portfolioGrid");
  const lightbox = document.getElementById("lightbox");
  const lightboxImg = document.getElementById("lightboxImg");
  const lightboxCat = document.getElementById("lightboxCat");
  const lightboxTitle = document.getElementById("lightboxTitle");
  const lightboxSub = document.getElementById("lightboxSub");

  function renderPortfolio() {
    visiblePortfolio = DATA.portfolioItems.filter(
      (p) => activeGalleryFilter === "all" || p.category === activeGalleryFilter
    );

    portfolioGrid.innerHTML = visiblePortfolio.map((item, idx) => `
      <figure class="portfolio-card ${activeGalleryFilter === "all" && item.aspect === "wide" ? "is-wide" : ""}" data-idx="${idx}" tabindex="0" role="button" aria-label="Open ${escapeHTML(item.title)} preview">
        <img src="${escapeHTML(item.image)}" alt="${escapeHTML(item.title)}">
        <figcaption class="portfolio-overlay">
          <span class="portfolio-cat">${escapeHTML(item.categoryLabel)}</span>
          <span class="portfolio-title">${escapeHTML(item.title)}</span>
          <span class="portfolio-sub">${escapeHTML(item.subtitle)}</span>
        </figcaption>
      </figure>
    `).join("");

    portfolioGrid.querySelectorAll(".portfolio-card").forEach((card) => {
      const open = () => openLightbox(parseInt(card.dataset.idx, 10));
      card.addEventListener("click", open);
      card.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          open();
        }
      });
    });
  }

  function showLightboxSlide(idx) {
    if (!visiblePortfolio.length) return;
    lightboxIndex = (idx + visiblePortfolio.length) % visiblePortfolio.length;
    const item = visiblePortfolio[lightboxIndex];
    lightboxImg.src = item.image;
    lightboxImg.alt = item.title;
    lightboxCat.textContent = item.categoryLabel;
    lightboxTitle.textContent = item.title;
    lightboxSub.textContent = item.subtitle;
  }

  function openLightbox(idx) {
    showLightboxSlide(idx);
    lightbox.classList.add("is-open");
    lightbox.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
  }

  function closeLightbox() {
    lightbox.classList.remove("is-open");
    lightbox.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
  }

  document.getElementById("lightboxClose").addEventListener("click", closeLightbox);
  document.getElementById("lightboxPrev").addEventListener("click", () => showLightboxSlide(lightboxIndex - 1));
  document.getElementById("lightboxNext").addEventListener("click", () => showLightboxSlide(lightboxIndex + 1));
  lightbox.addEventListener("click", (e) => {
    if (e.target === lightbox) closeLightbox();
  });

  document.getElementById("lightboxBookBtn").addEventListener("click", () => {
    const item = visiblePortfolio[lightboxIndex];
    closeLightbox();
    switchBookingMode("graphix", `${item.categoryLabel} Photography & Videography`);
    document.getElementById("contact").scrollIntoView({ behavior: "smooth" });
  });

  document.addEventListener("keydown", (e) => {
    if (!lightbox.classList.contains("is-open")) return;
    if (e.key === "Escape") closeLightbox();
    if (e.key === "ArrowLeft") showLightboxSlide(lightboxIndex - 1);
    if (e.key === "ArrowRight") showLightboxSlide(lightboxIndex + 1);
  });

  document.querySelectorAll("[data-gallery-filter]").forEach((btn) => {
    btn.addEventListener("click", () => {
      activeGalleryFilter = btn.dataset.galleryFilter;
      document.querySelectorAll("[data-gallery-filter]").forEach((b) => {
        const active = b === btn;
        b.classList.toggle("is-active", active);
        b.setAttribute("aria-selected", String(active));
      });
      renderPortfolio();
    });
  });

  /* ------------------------------------------------------------------------
     6. Photography & Videography Packages Switcher
     ------------------------------------------------------------------------ */
  const packagesGrid = document.getElementById("packagesGrid");

  function renderPackages(tab) {
    const list = DATA.packages[tab] || DATA.packages.wedding;
    packagesGrid.classList.toggle("is-two", list.length === 2);
    packagesGrid.innerHTML = list.map((p) => `
      <article class="package-card ${p.featured ? "is-featured" : ""}">
        ${p.badge ? `<span class="package-badge">${escapeHTML(p.badge)}</span>` : ""}
        <h3 class="package-name">${escapeHTML(p.name)}</h3>
        <p class="package-tagline">${escapeHTML(p.tagline)}</p>
        <div class="package-price">${escapeHTML(p.price)}</div>
        <div class="package-note">${escapeHTML(p.priceNote)}</div>
        <ul class="package-features">
          ${p.features.map((f) => `<li>${ICONS.check}<span>${escapeHTML(f)}</span></li>`).join("")}
        </ul>
        <button type="button" class="btn ${p.featured ? "btn-amber" : "btn-outline-light"}" data-select-pkg="${escapeHTML(p.name)}">
          Select Package &amp; Inquire
        </button>
      </article>
    `).join("");

    packagesGrid.querySelectorAll("[data-select-pkg]").forEach((btn) => {
      btn.addEventListener("click", () => {
        switchBookingMode("graphix", `Package: ${btn.dataset.selectPkg}`);
        document.getElementById("contact").scrollIntoView({ behavior: "smooth" });
      });
    });
  }

  document.querySelectorAll("[data-pkg-tab]").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll("[data-pkg-tab]").forEach((b) => {
        const active = b === btn;
        b.classList.toggle("is-active", active);
        b.setAttribute("aria-selected", String(active));
      });
      renderPackages(btn.dataset.pkgTab);
    });
  });

  /* ------------------------------------------------------------------------
     7. Dual-Mode Booking / Inquiry Form + Local History + WhatsApp Launcher
     ------------------------------------------------------------------------ */
  let bookingMode = "digital";
  const form = document.getElementById("inquiryForm");
  const serviceSelect = document.getElementById("serviceSelect");
  const serviceSelectLabel = document.getElementById("serviceSelectLabel");
  const preferredDateLabel = document.getElementById("preferredDateLabel");
  const eventLocationLabel = document.getElementById("eventLocationLabel");
  const receiptBox = document.getElementById("inquiryReceipt");

  const DIGITAL_OPTIONS = [
    "Online Job Application Form (OSSC / OPSC / SSC / UPSC)",
    "Scholarship / College Admission Portal",
    "PAN Card / Voter ID / Passport Support",
    "Custom Photo Frame Order",
    "Color Printing / Xerox / Lamination / PVC Card",
    "Train / Bus / Flight Ticket Booking",
    "Passport Size Photo / Photo Restoration",
    "Resume / Bio-Data / Odia-English Typing",
    "Other Cyber Cafe / Digital Service"
  ];

  const GRAPHIX_OPTIONS = [
    "Wedding Photography & Videography",
    "Pre-Wedding Outdoor Shoot & Film",
    "Maternity Portrait Session",
    "Birthday / Naming Ceremony Coverage",
    "Package: Essential Wedding",
    "Package: Signature Wedding Suite",
    "Package: Grand Royal Film",
    "Package: Golden Hour Story",
    "Package: Cinematic Couple Film",
    "Package: Maternity Fine-Art Shoot",
    "Package: Birthday & Milestone Event",
    "Other Event / Commercial Shoot"
  ];

  function switchBookingMode(mode, preselect) {
    bookingMode = mode;
    document.querySelectorAll(".mode-btn").forEach((b) => {
      const active = b.dataset.mode === mode;
      b.classList.toggle("is-active", active);
      b.setAttribute("aria-selected", String(active));
    });

    const opts = mode === "digital" ? DIGITAL_OPTIONS : GRAPHIX_OPTIONS;
    serviceSelect.innerHTML = opts.map((o) => `<option value="${escapeHTML(o)}">${escapeHTML(o)}</option>`).join("");

    if (preselect) {
      const existing = opts.find((o) => o.toLowerCase().includes(preselect.toLowerCase().replace("package: ", "")));
      if (existing) {
        serviceSelect.value = existing;
      } else {
        const customOpt = document.createElement("option");
        customOpt.value = preselect;
        customOpt.textContent = preselect;
        serviceSelect.prepend(customOpt);
        serviceSelect.value = preselect;
      }
    }

    if (mode === "digital") {
      serviceSelectLabel.textContent = "Select Digital Service *";
      preferredDateLabel.textContent = "Preferred Visit Date";
      eventLocationLabel.textContent = "Village / Town (Optional)";
    } else {
      serviceSelectLabel.textContent = "Select Shoot / Package *";
      preferredDateLabel.textContent = "Event / Shoot Date";
      eventLocationLabel.textContent = "Event Venue / Town";
    }
  }

  document.getElementById("modeDigitalBtn").addEventListener("click", () => switchBookingMode("digital"));
  document.getElementById("modeGraphixBtn").addEventListener("click", () => switchBookingMode("graphix"));
  document.getElementById("bannerCheckDateBtn").addEventListener("click", () => switchBookingMode("graphix"));

  function loadRecentInquiries() {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
    } catch {
      return [];
    }
  }

  function renderRecentInquiries() {
    const items = loadRecentInquiries();
    const wrap = document.getElementById("recentInquiriesWrap");
    const list = document.getElementById("recentInquiriesList");
    wrap.classList.toggle("has-items", items.length > 0);
    list.innerHTML = items.slice(0, 3).map((it) => `
      <div class="recent-item">
        <span><strong>${escapeHTML(it.brand)}</strong> · ${escapeHTML(it.service)}</span>
        <span style="color:#5a6582;white-space:nowrap;">${escapeHTML(it.dateLabel)}</span>
      </div>
    `).join("");
  }

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const name = document.getElementById("custName").value.trim();
    const phone = document.getElementById("custPhone").value.replace(/\D/g, "");
    const service = serviceSelect.value;
    const prefDate = document.getElementById("preferredDate").value;
    const location = document.getElementById("eventLocation").value.trim();
    const notes = document.getElementById("custMessage").value.trim();

    if (!name) {
      showToast("Please enter your full name.");
      document.getElementById("custName").focus();
      return;
    }
    if (phone.length !== 10) {
      showToast("Please enter a valid 10-digit mobile number.");
      document.getElementById("custPhone").focus();
      return;
    }

    const brandName = bookingMode === "digital" ? "Bharatee Digital Service" : "Bharatee Graphix";
    const lines = [
      `Hello Nilamani Pujhari (${brandName}),`,
      ``,
      `*New Website Inquiry*`,
      `• Name: ${name}`,
      `• Phone: ${phone}`,
      `• Service: ${service}`
    ];
    if (prefDate) lines.push(`• Date: ${prefDate}`);
    if (location) lines.push(`• Location: ${location}`);
    if (notes) lines.push(`• Details: ${notes}`);

    const url = waLink(lines.join("\n"));

    // Save locally for quick customer reference
    const history = loadRecentInquiries();
    history.unshift({
      brand: bookingMode === "digital" ? "Digital" : "Graphix",
      service: service.split("(")[0].trim(),
      dateLabel: new Date().toLocaleDateString("en-IN", { day: "numeric", month: "short" })
    });
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(history.slice(0, 5)));
    } catch { /* ignore storage quota errors */ }
    renderRecentInquiries();

    receiptBox.innerHTML = `
      <strong>Inquiry Ready — ${escapeHTML(brandName)}</strong>
      Thank you, ${escapeHTML(name)}! Your request for <b>${escapeHTML(service)}</b> has been prepared.
      <div style="margin-top:10px;">
        <a href="${url}" target="_blank" rel="noopener" class="btn btn-whatsapp btn-sm">Open WhatsApp Message →</a>
      </div>`;
    receiptBox.classList.add("is-visible");

    window.open(url, "_blank", "noopener");
    showToast("Opening WhatsApp with your inquiry details!");
  });

  document.getElementById("resetInquiryBtn").addEventListener("click", () => {
    form.reset();
    receiptBox.classList.remove("is-visible");
  });

  /* ------------------------------------------------------------------------
     8. Copy Phone Number & Download vCard (.vcf) Contact
     ------------------------------------------------------------------------ */
  document.getElementById("copyPhoneBtn").addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(BIZ.phoneDisplay);
      showToast(`Copied ${BIZ.phoneDisplay} to clipboard!`);
    } catch {
      showToast(`Call or WhatsApp: ${BIZ.phoneDisplay}`);
    }
  });

  document.getElementById("saveVcardBtn").addEventListener("click", () => {
    const vcard = [
      "BEGIN:VCARD",
      "VERSION:3.0",
      "N:Pujhari;Nilamani;;;",
      "FN:Nilamani Pujhari (Bharatee Digital & Graphix)",
      "ORG:Bharatee Digital Service & Bharatee Graphix",
      `TEL;TYPE=CELL,VOICE:+${BIZ.phoneRaw}`,
      "ADR;TYPE=WORK:;;Near Bank of Baroda, Junagarh;Kalahandi;Odisha;766014;India",
      "NOTE:Cyber Cafe, Photo Frames, Online Jobwork & Wedding/Pre-Wedding/Maternity/Birthday Photography & Videography",
      "END:VCARD"
    ].join("\r\n");

    const blob = new Blob([vcard], { type: "text/vcard;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "Nilamani-Pujhari-Bharatee.vcf";
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(a.href);
    showToast("Contact card saved! Open it to add to your phone.");
  });

  /* ------------------------------------------------------------------------
     Initialize
     ------------------------------------------------------------------------ */
  document.getElementById("currentYear").textContent = new Date().getFullYear();
  updateShopStatus();
  renderServices();
  initFrameBuilder();
  renderPortfolio();
  renderPackages("wedding");
  switchBookingMode("digital");
  renderRecentInquiries();
})();
