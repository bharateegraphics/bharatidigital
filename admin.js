/* ==========================================================================
   BHARATEE GROUP — Owner Admin Panel Logic (Zero Dependencies)
   - Manages Business Info, Digital Services, Photo Frame Builder,
     Portfolio Gallery (with auto image resizing/compression), Shoot Packages
   - Supports Live Draft Preview (?preview=1), Export data.js + Images,
     Backup/Restore JSON, and One-Click Direct Publish to GitHub Pages
   ========================================================================== */

(function () {
  "use strict";

  const DRAFT_KEY = "bharatee_admin_draft_v1";
  const UPLOADS_KEY = "bharatee_admin_uploads_v1"; // { "assets/images/foo.jpg": "data:image/jpeg;base64,..." }
  const GH_KEY = "bharatee_admin_gh_cfg_v1";
  const PIN_KEY = "bharatee_admin_pin_v1";
  const UNLOCK_SESSION_KEY = "bharatee_admin_unlocked_v1";
  const DEFAULT_PIN = "bharatee2026";

  const TAB_TITLES = {
    overview: "Dashboard Overview",
    business: "Business Info & Contact",
    services: "Digital Services",
    frames: "Photo Frame Designs & Prices",
    portfolio: "Portfolio Gallery Manager",
    packages: "Shoot Packages",
    publish: "Publish, Backup & Security"
  };

  const ICON_CHOICES = [
    "briefcase", "graduation", "file-text", "shield", "landmark",
    "ticket", "printer", "layers", "camera", "frame", "sparkles", "globe"
  ];

  const PORTFOLIO_CAT_LABELS = {
    wedding: "Wedding",
    prewedding: "Pre-Wedding",
    maternity: "Maternity",
    birthday: "Birthday",
    cinematography: "Cinematography"
  };

  const clone = (v) => JSON.parse(JSON.stringify(v));
  const esc = (str) =>
    String(str ?? "").replace(/[&<>"']/g, (c) => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    }[c]));

  const slugify = (text) =>
    String(text || "item")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || `item-${Date.now()}`;

  const showToast = (msg) => {
    const el = document.getElementById("toast");
    el.textContent = msg;
    el.classList.add("is-show");
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => el.classList.remove("is-show"), 2800);
  };

  // State
  let data = loadDraft() || clone(window.BHARATEE_DATA);
  let pendingUploads = loadPendingUploads(); // { "assets/images/name.jpg": dataUrl }
  let isDirty = !!localStorage.getItem(DRAFT_KEY) || Object.keys(pendingUploads).length > 0;
  let activePkgCat = "wedding";
  let currentModalSubmit = null;

  function loadDraft() {
    try {
      const raw = localStorage.getItem(DRAFT_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch { return null; }
  }

  function loadPendingUploads() {
    try {
      const raw = localStorage.getItem(UPLOADS_KEY);
      return raw ? JSON.parse(raw) : {};
    } catch { return {}; }
  }

  function saveDraft(silent) {
    try {
      localStorage.setItem(DRAFT_KEY, JSON.stringify(data));
      isDirty = true;
      updateDirtyIndicator();
      if (!silent) showToast("Saved to draft!");
    } catch {
      showToast("Browser storage full — publish or download your changes.");
    }
  }

  function savePendingUploads() {
    try {
      localStorage.setItem(UPLOADS_KEY, JSON.stringify(pendingUploads));
    } catch {
      showToast("Note: Image too large for browser draft storage; keep this tab open until you publish or download.");
    }
  }

  function updateDirtyIndicator() {
    const pill = document.getElementById("unsavedStatus");
    const pendingCount = Object.keys(pendingUploads).length;
    if (isDirty || pendingCount > 0) {
      pill.textContent = pendingCount > 0
        ? `Draft ready · ${pendingCount} new photo${pendingCount > 1 ? "s" : ""} pending`
        : "Unsaved draft changes (click Publish or Download data.js)";
      pill.classList.add("is-dirty");
    } else {
      pill.textContent = "Synced with live data.js";
      pill.classList.remove("is-dirty");
    }
  }

  /* ------------------------------------------------------------------------
     Lock Screen (Local convenience PIN)
     ------------------------------------------------------------------------ */
  const lockScreen = document.getElementById("lockScreen");
  const adminApp = document.getElementById("adminApp");
  const getSavedPin = () => localStorage.getItem(PIN_KEY) || DEFAULT_PIN;

  function openApp() {
    lockScreen.hidden = true;
    adminApp.hidden = false;
    renderAll();
  }

  document.getElementById("lockForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const entered = document.getElementById("adminPinInput").value.trim();
    const err = document.getElementById("lockError");
    if (entered === getSavedPin()) {
      err.textContent = "";
      sessionStorage.setItem(UNLOCK_SESSION_KEY, "1");
      openApp();
    } else {
      err.textContent = "Incorrect PIN. Try again.";
    }
  });

  document.getElementById("lockAgainBtn").addEventListener("click", () => {
    sessionStorage.removeItem(UNLOCK_SESSION_KEY);
    adminApp.hidden = true;
    lockScreen.hidden = false;
    document.getElementById("adminPinInput").value = "";
  });

  /* ------------------------------------------------------------------------
     Navigation Tabs & Mobile Sidebar
     ------------------------------------------------------------------------ */
  const sidebar = document.getElementById("sidebar");
  const backdrop = document.getElementById("sidebarBackdrop");

  function setSidebar(open) {
    sidebar.classList.toggle("is-open", open);
    backdrop.classList.toggle("is-open", open);
  }

  document.getElementById("sidebarOpenBtn").addEventListener("click", () => setSidebar(true));
  document.getElementById("sidebarCloseBtn").addEventListener("click", () => setSidebar(false));
  backdrop.addEventListener("click", () => setSidebar(false));

  function switchTab(tab) {
    document.querySelectorAll(".nav-item").forEach((b) => b.classList.toggle("is-active", b.dataset.tab === tab));
    document.querySelectorAll(".panel").forEach((p) => p.classList.toggle("is-active", p.id === `tab-${tab}`));
    document.getElementById("topbarTitle").textContent = TAB_TITLES[tab] || "Admin Panel";
    setSidebar(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  document.querySelectorAll(".nav-item").forEach((btn) => {
    btn.addEventListener("click", () => switchTab(btn.dataset.tab));
  });
  document.querySelectorAll("[data-jump]").forEach((btn) => {
    btn.addEventListener("click", () => switchTab(btn.dataset.jump));
  });

  /* ------------------------------------------------------------------------
     Reusable Modal Helper
     ------------------------------------------------------------------------ */
  const modal = document.getElementById("editorModal");
  const modalTitle = document.getElementById("modalTitle");
  const modalBody = document.getElementById("modalBody");
  const modalForm = document.getElementById("modalForm");
  const modalSaveBtn = document.getElementById("modalSaveBtn");

  function openModal({ title, html, saveLabel = "Save", onSubmit, afterRender }) {
    modalTitle.textContent = title;
    modalBody.innerHTML = html;
    modalSaveBtn.textContent = saveLabel;
    currentModalSubmit = onSubmit;
    modal.classList.add("is-open");
    modal.setAttribute("aria-hidden", "false");
    if (afterRender) afterRender(modalBody);
  }

  function closeModal() {
    modal.classList.remove("is-open");
    modal.setAttribute("aria-hidden", "true");
    currentModalSubmit = null;
  }

  document.getElementById("modalCloseBtn").addEventListener("click", closeModal);
  document.getElementById("modalCancelBtn").addEventListener("click", closeModal);
  modal.addEventListener("click", (e) => { if (e.target === modal) closeModal(); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && modal.classList.contains("is-open")) closeModal(); });

  modalForm.addEventListener("submit", (e) => {
    e.preventDefault();
    if (currentModalSubmit) {
      const ok = currentModalSubmit(new FormData(modalForm), modalForm);
      if (ok !== false) closeModal();
    }
  });

  /* ------------------------------------------------------------------------
     Image Resizer & Compressor (for monthly portfolio uploads)
     ------------------------------------------------------------------------ */
  function compressImageToDataUrl(file, maxWidth = 1280, quality = 0.82) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error("Could not read file."));
      reader.onload = () => {
        const img = new Image();
        img.onerror = () => reject(new Error("Unsupported image file."));
        img.onload = () => {
          let w = img.width;
          let h = img.height;
          if (w > maxWidth) {
            h = Math.round(h * maxWidth / w);
            w = maxWidth;
          }
          const canvas = document.createElement("canvas");
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext("2d");
          ctx.fillStyle = "#ffffff";
          ctx.fillRect(0, 0, w, h);
          ctx.drawImage(img, 0, 0, w, h);
          const dataUrl = canvas.toDataURL("image/jpeg", quality);
          const approxKB = Math.round((dataUrl.length * 3) / 4 / 1024);
          resolve({ dataUrl, width: w, height: h, approxKB });
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  /* ------------------------------------------------------------------------
     Render All Sections
     ------------------------------------------------------------------------ */
  function renderAll() {
    updateDirtyIndicator();
    renderOverview();
    renderBusinessForm();
    renderServices();
    renderFrames();
    renderPortfolio();
    renderPackages();
    loadGithubForm();
  }

  function renderOverview() {
    document.getElementById("welcomeOwner").textContent = data.business.ownerName || "Owner";
    const totalPkgs =
      (data.packages.wedding?.length || 0) +
      (data.packages.prewedding?.length || 0) +
      (data.packages.events?.length || 0);
    const frameCount =
      (data.frameBuilder.styles?.length || 0) + (data.frameBuilder.sizes?.length || 0);

    document.getElementById("overviewStats").innerHTML = `
      <div class="stat-card"><div class="stat-num">${data.digitalServices.length}</div><div class="stat-label">Digital Services</div></div>
      <div class="stat-card"><div class="stat-num">${frameCount}</div><div class="stat-label">Frame Designs &amp; Sizes</div></div>
      <div class="stat-card"><div class="stat-num">${data.portfolioItems.length}</div><div class="stat-label">Portfolio Photos</div></div>
      <div class="stat-card"><div class="stat-num">${totalPkgs}</div><div class="stat-label">Shoot Packages</div></div>
    `;
  }

  /* ------------------------------------------------------------------------
     Business Info Form
     ------------------------------------------------------------------------ */
  function renderBusinessForm() {
    const b = data.business;
    document.getElementById("bizGroupName").value = b.groupName || "";
    document.getElementById("bizOwnerName").value = b.ownerName || "";
    document.getElementById("bizPhoneDisplay").value = b.phoneDisplay || "";
    document.getElementById("bizWhatsapp").value = b.whatsappNumber || "";
    document.getElementById("bizAddr1").value = b.addressLine1 || "";
    document.getElementById("bizAddr2").value = b.addressLine2 || "";
    document.getElementById("bizMapsUrl").value = b.mapsSearchUrl || "";
    document.getElementById("bizHoursLabel").value = b.hoursLabel || "";
    document.getElementById("bizOpenHour").value = b.openHourIST ?? 9;
    document.getElementById("bizCloseHour").value = b.closeHourIST ?? 20.5;
  }

  document.getElementById("businessForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const a1 = document.getElementById("bizAddr1").value.trim();
    const a2 = document.getElementById("bizAddr2").value.trim();
    const wa = document.getElementById("bizWhatsapp").value.replace(/\D/g, "");
    data.business = {
      ...data.business,
      groupName: document.getElementById("bizGroupName").value.trim(),
      ownerName: document.getElementById("bizOwnerName").value.trim(),
      phoneDisplay: document.getElementById("bizPhoneDisplay").value.trim(),
      phoneRaw: wa,
      whatsappNumber: wa,
      addressLine1: a1,
      addressLine2: a2,
      fullAddress: `${a1}, ${a2}`,
      mapsSearchUrl: document.getElementById("bizMapsUrl").value.trim(),
      hoursLabel: document.getElementById("bizHoursLabel").value.trim(),
      openHourIST: parseFloat(document.getElementById("bizOpenHour").value),
      closeHourIST: parseFloat(document.getElementById("bizCloseHour").value)
    };
    saveDraft();
    renderOverview();
  });

  /* ------------------------------------------------------------------------
     Digital Services CRUD
     ------------------------------------------------------------------------ */
  const adminServiceCatFilter = document.getElementById("adminServiceCatFilter");
  adminServiceCatFilter.addEventListener("change", renderServices);

  function renderServices() {
    const f = adminServiceCatFilter.value;
    const container = document.getElementById("adminServicesList");
    const items = data.digitalServices
      .map((item, idx) => ({ item, idx }))
      .filter(({ item }) => f === "all" || item.category === f);

    container.innerHTML = items.length ? items.map(({ item, idx }) => `
      <div class="item-row">
        <div class="item-row-main">
          <div>
            <div class="item-title">${esc(item.title)}</div>
            <div class="item-sub">${esc(item.description)}</div>
          </div>
        </div>
        <div class="item-meta">
          <span class="cat-badge">${esc(item.category)}</span>
          <span class="cat-badge">${esc(item.turnaround)}</span>
          <span class="price-badge">${esc(item.price)}</span>
          <div class="row-actions">
            <button type="button" class="icon-btn" title="Move Up" data-svc-move="${idx}" data-dir="-1">↑</button>
            <button type="button" class="icon-btn" title="Move Down" data-svc-move="${idx}" data-dir="1">↓</button>
            <button type="button" class="icon-btn" title="Edit" data-svc-edit="${idx}">✎</button>
            <button type="button" class="icon-btn is-danger" title="Delete" data-svc-del="${idx}">✕</button>
          </div>
        </div>
      </div>
    `).join("") : `<div class="card muted" style="text-align:center;">No services in this category yet.</div>`;

    container.querySelectorAll("[data-svc-edit]").forEach((b) =>
      b.addEventListener("click", () => openServiceModal(Number(b.dataset.svcEdit)))
    );
    container.querySelectorAll("[data-svc-del]").forEach((b) =>
      b.addEventListener("click", () => {
        const i = Number(b.dataset.svcDel);
        if (confirm(`Delete "${data.digitalServices[i].title}"?`)) {
          data.digitalServices.splice(i, 1);
          saveDraft();
          renderServices();
          renderOverview();
        }
      })
    );
    container.querySelectorAll("[data-svc-move]").forEach((b) =>
      b.addEventListener("click", () => {
        const i = Number(b.dataset.svcMove);
        const target = i + Number(b.dataset.dir);
        if (target < 0 || target >= data.digitalServices.length) return;
        const [moved] = data.digitalServices.splice(i, 1);
        data.digitalServices.splice(target, 0, moved);
        saveDraft(true);
        renderServices();
      })
    );
  }

  function openServiceModal(editIdx = null) {
    const s = editIdx !== null ? data.digitalServices[editIdx] : {
      id: "", category: "jobwork", icon: "briefcase", title: "", description: "", turnaround: "Same Day", price: "From ₹50"
    };
    openModal({
      title: editIdx !== null ? "Edit Digital Service" : "Add Digital Service",
      html: `
        <div class="field"><label class="field-label">Service Title *</label><input name="title" class="input" value="${esc(s.title)}" required></div>
        <div class="form-grid">
          <div class="field">
            <label class="field-label">Category</label>
            <select name="category" class="input">
              ${["jobwork", "cyber", "govt", "frames"].map((c) => `<option value="${c}" ${s.category === c ? "selected" : ""}>${c}</option>`).join("")}
            </select>
          </div>
          <div class="field">
            <label class="field-label">Icon</label>
            <select name="icon" class="input">
              ${ICON_CHOICES.map((ic) => `<option value="${ic}" ${s.icon === ic ? "selected" : ""}>${ic}</option>`).join("")}
            </select>
          </div>
          <div class="field"><label class="field-label">Price Label *</label><input name="price" class="input" value="${esc(s.price)}" placeholder="From ₹50" required></div>
          <div class="field"><label class="field-label">Turnaround</label><input name="turnaround" class="input" value="${esc(s.turnaround)}" placeholder="Same Day / 15 Mins"></div>
        </div>
        <div class="field"><label class="field-label">Description *</label><textarea name="description" class="input" required>${esc(s.description)}</textarea></div>
      `,
      onSubmit: (fd) => {
        const entry = {
          id: s.id || slugify(fd.get("title")),
          category: fd.get("category"),
          icon: fd.get("icon"),
          title: fd.get("title").trim(),
          description: fd.get("description").trim(),
          turnaround: fd.get("turnaround").trim() || "Same Day",
          price: fd.get("price").trim()
        };
        if (editIdx !== null) data.digitalServices[editIdx] = entry;
        else data.digitalServices.push(entry);
        saveDraft();
        renderServices();
        renderOverview();
      }
    });
  }

  document.getElementById("addServiceBtn").addEventListener("click", () => openServiceModal(null));

  /* ------------------------------------------------------------------------
     Custom Photo Frame Builder CRUD
     ------------------------------------------------------------------------ */
  function renderFrames() {
    const { styles, sizes, finishes } = data.frameBuilder;

    const stylesEl = document.getElementById("frameStylesList");
    stylesEl.innerHTML = styles.map((st, i) => `
      <div class="item-row">
        <div class="item-row-main">
          <div class="item-swatch" style="background:${esc(st.color)};"></div>
          <div>
            <div class="item-title">${esc(st.name)}</div>
            <div class="item-sub">${esc(st.note)}</div>
          </div>
        </div>
        <div class="item-meta">
          <span class="price-badge">×${esc(st.multiplier)}</span>
          <div class="row-actions">
            <button type="button" class="icon-btn" data-st-edit="${i}">✎</button>
            <button type="button" class="icon-btn is-danger" data-st-del="${i}">✕</button>
          </div>
        </div>
      </div>
    `).join("");

    const sizesEl = document.getElementById("frameSizesList");
    sizesEl.innerHTML = sizes.map((sz, i) => `
      <div class="item-row">
        <div class="item-row-main">
          <div>
            <div class="item-title">${esc(sz.label)}</div>
            <div class="item-sub">Best for: ${esc(sz.usage)} · Ratio ${esc(sz.ratio)}</div>
          </div>
        </div>
        <div class="item-meta">
          <span class="price-badge">Base ₹${esc(sz.basePrice)}</span>
          <div class="row-actions">
            <button type="button" class="icon-btn" data-sz-edit="${i}">✎</button>
            <button type="button" class="icon-btn is-danger" data-sz-del="${i}">✕</button>
          </div>
        </div>
      </div>
    `).join("");

    const finEl = document.getElementById("frameFinishesList");
    finEl.innerHTML = finishes.map((fn, i) => `
      <div class="item-row">
        <div class="item-row-main">
          <div class="item-title">${esc(fn.name)}</div>
        </div>
        <div class="item-meta">
          <span class="price-badge">${fn.addon > 0 ? `+₹${fn.addon}` : "Included (₹0)"}</span>
          <div class="row-actions">
            <button type="button" class="icon-btn" data-fn-edit="${i}">✎</button>
            <button type="button" class="icon-btn is-danger" data-fn-del="${i}">✕</button>
          </div>
        </div>
      </div>
    `).join("");

    stylesEl.querySelectorAll("[data-st-edit]").forEach((b) => b.addEventListener("click", () => openFrameStyleModal(Number(b.dataset.stEdit))));
    stylesEl.querySelectorAll("[data-st-del]").forEach((b) => b.addEventListener("click", () => {
      if (styles.length <= 1) return showToast("Keep at least one frame design.");
      styles.splice(Number(b.dataset.stDel), 1); saveDraft(); renderFrames(); renderOverview();
    }));

    sizesEl.querySelectorAll("[data-sz-edit]").forEach((b) => b.addEventListener("click", () => openFrameSizeModal(Number(b.dataset.szEdit))));
    sizesEl.querySelectorAll("[data-sz-del]").forEach((b) => b.addEventListener("click", () => {
      if (sizes.length <= 1) return showToast("Keep at least one frame size.");
      sizes.splice(Number(b.dataset.szDel), 1); saveDraft(); renderFrames(); renderOverview();
    }));

    finEl.querySelectorAll("[data-fn-edit]").forEach((b) => b.addEventListener("click", () => openFrameFinishModal(Number(b.dataset.fnEdit))));
    finEl.querySelectorAll("[data-fn-del]").forEach((b) => b.addEventListener("click", () => {
      if (finishes.length <= 1) return showToast("Keep at least one finish option.");
      finishes.splice(Number(b.dataset.fnDel), 1); saveDraft(); renderFrames();
    }));
  }

  function openFrameStyleModal(i = null) {
    const st = i !== null ? data.frameBuilder.styles[i] : {
      id: "", name: "", color: "#6E4323", innerBorder: "#4A2A13", multiplier: 1.0, note: ""
    };
    openModal({
      title: i !== null ? "Edit Frame Design" : "Add Frame Design",
      html: `
        <div class="field"><label class="field-label">Design Name *</label><input name="name" class="input" value="${esc(st.name)}" placeholder="e.g. Walnut Wood" required></div>
        <div class="form-grid">
          <div class="field"><label class="field-label">Outer Border Color</label><input type="color" name="color" class="input" style="height:44px;padding:4px;" value="${esc(st.color)}"></div>
          <div class="field"><label class="field-label">Inner Shadow Color</label><input type="color" name="innerBorder" class="input" style="height:44px;padding:4px;" value="${esc(st.innerBorder)}"></div>
        </div>
        <div class="field"><label class="field-label">Price Multiplier (1.0 = normal, 1.25 = +25%)</label><input type="number" step="0.05" min="0.5" max="5" name="multiplier" class="input" value="${esc(st.multiplier)}" required></div>
        <div class="field"><label class="field-label">Short Description</label><input name="note" class="input" value="${esc(st.note)}" placeholder="Ideal for living room walls"></div>
      `,
      onSubmit: (fd) => {
        const entry = {
          id: st.id || slugify(fd.get("name")),
          name: fd.get("name").trim(),
          color: fd.get("color"),
          innerBorder: fd.get("innerBorder"),
          multiplier: parseFloat(fd.get("multiplier")) || 1.0,
          note: fd.get("note").trim()
        };
        if (i !== null) data.frameBuilder.styles[i] = entry;
        else data.frameBuilder.styles.push(entry);
        saveDraft(); renderFrames(); renderOverview();
      }
    });
  }

  function openFrameSizeModal(i = null) {
    const sz = i !== null ? data.frameBuilder.sizes[i] : {
      id: "", label: "", basePrice: 500, ratio: "2 / 3", usage: "Wall Portrait"
    };
    openModal({
      title: i !== null ? "Edit Frame Size" : "Add Frame Size",
      html: `
        <div class="form-grid">
          <div class="field"><label class="field-label">Size Label *</label><input name="label" class="input" value="${esc(sz.label)}" placeholder='e.g. 20×30"' required></div>
          <div class="field"><label class="field-label">Base Price (₹) *</label><input type="number" step="10" min="50" name="basePrice" class="input" value="${esc(sz.basePrice)}" required></div>
          <div class="field">
            <label class="field-label">Preview Shape</label>
            <select name="ratio" class="input">
              <option value="3 / 4" ${sz.ratio === "3 / 4" ? "selected" : ""}>Portrait (3:4)</option>
              <option value="2 / 3" ${sz.ratio === "2 / 3" ? "selected" : ""}>Tall Portrait (2:3)</option>
              <option value="4 / 3" ${sz.ratio === "4 / 3" ? "selected" : ""}>Landscape (4:3)</option>
              <option value="1 / 1" ${sz.ratio === "1 / 1" ? "selected" : ""}>Square (1:1)</option>
            </select>
          </div>
          <div class="field"><label class="field-label">Usage Tag</label><input name="usage" class="input" value="${esc(sz.usage)}" placeholder="Popular / Gift"></div>
        </div>
      `,
      onSubmit: (fd) => {
        const entry = {
          id: sz.id || slugify(fd.get("label")),
          label: fd.get("label").trim(),
          basePrice: Math.round(Number(fd.get("basePrice"))),
          ratio: fd.get("ratio"),
          usage: fd.get("usage").trim() || "Portrait"
        };
        if (i !== null) data.frameBuilder.sizes[i] = entry;
        else data.frameBuilder.sizes.push(entry);
        saveDraft(); renderFrames(); renderOverview();
      }
    });
  }

  function openFrameFinishModal(i = null) {
    const fn = i !== null ? data.frameBuilder.finishes[i] : { id: "", name: "", addon: 0 };
    openModal({
      title: i !== null ? "Edit Frame Finish" : "Add Frame Finish",
      html: `
        <div class="field"><label class="field-label">Finish Name *</label><input name="name" class="input" value="${esc(fn.name)}" placeholder="e.g. Anti-Glare Museum Glass" required></div>
        <div class="field"><label class="field-label">Extra Charge (₹)</label><input type="number" step="10" min="0" name="addon" class="input" value="${esc(fn.addon)}" required></div>
      `,
      onSubmit: (fd) => {
        const entry = {
          id: fn.id || slugify(fd.get("name")),
          name: fd.get("name").trim(),
          addon: Math.round(Number(fd.get("addon")) || 0)
        };
        if (i !== null) data.frameBuilder.finishes[i] = entry;
        else data.frameBuilder.finishes.push(entry);
        saveDraft(); renderFrames();
      }
    });
  }

  document.getElementById("addFrameStyleBtn").addEventListener("click", () => openFrameStyleModal(null));
  document.getElementById("addFrameSizeBtn").addEventListener("click", () => openFrameSizeModal(null));
  document.getElementById("addFrameFinishBtn").addEventListener("click", () => openFrameFinishModal(null));

  /* ------------------------------------------------------------------------
     Portfolio Gallery CRUD + Auto Image Compression
     ------------------------------------------------------------------------ */
  const adminPortfolioFilter = document.getElementById("adminPortfolioFilter");
  adminPortfolioFilter.addEventListener("change", renderPortfolio);

  function renderPortfolio() {
    const f = adminPortfolioFilter.value;
    const grid = document.getElementById("adminPortfolioGrid");
    const pendingKeys = Object.keys(pendingUploads);
    const bar = document.getElementById("pendingUploadsBar");
    bar.hidden = pendingKeys.length === 0;
    document.getElementById("pendingUploadsText").textContent =
      `${pendingKeys.length} new optimized photo${pendingKeys.length > 1 ? "s" : ""} ready to publish to GitHub or download.`;

    const items = data.portfolioItems
      .map((item, idx) => ({ item, idx }))
      .filter(({ item }) => f === "all" || item.category === f);

    grid.innerHTML = items.length ? items.map(({ item, idx }) => {
      const previewSrc = pendingUploads[item.image] || item.image;
      const isPending = !!pendingUploads[item.image];
      return `
        <article class="photo-card">
          <div class="photo-thumb-wrap">
            <img src="${esc(previewSrc)}" alt="${esc(item.title)}">
            <span class="photo-thumb-badge">${esc(item.categoryLabel)}</span>
            ${isPending ? `<span class="photo-thumb-badge is-pending">New Upload</span>` : ""}
          </div>
          <div class="photo-body">
            <div class="photo-title">${esc(item.title)}</div>
            <div class="photo-sub">${esc(item.subtitle)}</div>
            <div class="photo-path">${esc(item.image)}</div>
          </div>
          <div class="photo-foot">
            <div class="row-actions">
              <button type="button" class="icon-btn" title="Move Earlier" data-pf-move="${idx}" data-dir="-1">←</button>
              <button type="button" class="icon-btn" title="Move Later" data-pf-move="${idx}" data-dir="1">→</button>
            </div>
            <div class="row-actions">
              <button type="button" class="icon-btn" title="Edit" data-pf-edit="${idx}">✎</button>
              <button type="button" class="icon-btn is-danger" title="Delete" data-pf-del="${idx}">✕</button>
            </div>
          </div>
        </article>`;
    }).join("") : `<div class="card muted" style="grid-column:1/-1;text-align:center;">No photos in this category yet.</div>`;

    grid.querySelectorAll("[data-pf-edit]").forEach((b) => b.addEventListener("click", () => openPortfolioModal(Number(b.dataset.pfEdit))));
    grid.querySelectorAll("[data-pf-del]").forEach((b) => b.addEventListener("click", () => {
      const i = Number(b.dataset.pfDel);
      const removed = data.portfolioItems[i];
      if (confirm(`Remove "${removed.title}" from portfolio?`)) {
        data.portfolioItems.splice(i, 1);
        if (pendingUploads[removed.image]) {
          delete pendingUploads[removed.image];
          savePendingUploads();
        }
        saveDraft();
        renderPortfolio();
        renderOverview();
      }
    }));
    grid.querySelectorAll("[data-pf-move]").forEach((b) => b.addEventListener("click", () => {
      const i = Number(b.dataset.pfMove);
      const target = i + Number(b.dataset.dir);
      if (target < 0 || target >= data.portfolioItems.length) return;
      const [moved] = data.portfolioItems.splice(i, 1);
      data.portfolioItems.splice(target, 0, moved);
      saveDraft(true);
      renderPortfolio();
    }));
  }

  function openPortfolioModal(editIdx = null) {
    const p = editIdx !== null ? data.portfolioItems[editIdx] : {
      id: "", category: "wedding", categoryLabel: "Wedding", title: "", subtitle: "", image: "", aspect: "standard"
    };
    let uploadedResult = null;
    const currentPreview = pendingUploads[p.image] || p.image;

    openModal({
      title: editIdx !== null ? "Edit Portfolio Photo" : "Upload New Monthly Photo",
      saveLabel: editIdx !== null ? "Update Photo" : "Add to Portfolio",
      html: `
        <div class="field">
          <label class="field-label">Upload Photo File (Auto-Resized &amp; Compressed)</label>
          <label class="upload-dropzone" for="pfFileInput">
            <div><strong>Tap to choose a photo</strong> from phone or computer</div>
            <div class="field-hint">JPG / PNG / WebP — automatically resized to max 1280px JPEG</div>
            <input type="file" id="pfFileInput" accept="image/*" hidden>
            <img id="pfPreviewImg" class="upload-preview" src="${esc(currentPreview)}" ${currentPreview ? "" : "hidden"} alt="Preview">
            <div id="pfFileInfo" class="field-hint" style="margin-top:6px;"></div>
          </label>
        </div>
        <div class="field"><label class="field-label">Title *</label><input name="title" class="input" value="${esc(p.title)}" placeholder="e.g. Royal Evening Reception · Junagarh" required></div>
        <div class="field"><label class="field-label">Subtitle / Details</label><input name="subtitle" class="input" value="${esc(p.subtitle)}" placeholder="e.g. Candid Wedding Coverage · Dec 2026"></div>
        <div class="form-grid">
          <div class="field">
            <label class="field-label">Category</label>
            <select name="category" class="input">
              ${Object.entries(PORTFOLIO_CAT_LABELS).map(([k, lbl]) => `<option value="${k}" ${p.category === k ? "selected" : ""}>${lbl}</option>`).join("")}
            </select>
          </div>
          <div class="field">
            <label class="field-label">Grid Width</label>
            <select name="aspect" class="input">
              <option value="standard" ${p.aspect === "standard" ? "selected" : ""}>Standard (4:3)</option>
              <option value="wide" ${p.aspect === "wide" ? "selected" : ""}>Wide Feature (16:9)</option>
            </select>
          </div>
        </div>
        <div class="field">
          <label class="field-label">Image Path / Filename</label>
          <input name="image" id="pfImagePath" class="input" value="${esc(p.image)}" placeholder="Auto-filled when you upload, or enter URL">
        </div>
      `,
      afterRender: (body) => {
        const fileIn = body.querySelector("#pfFileInput");
        const prevImg = body.querySelector("#pfPreviewImg");
        const infoEl = body.querySelector("#pfFileInfo");
        const pathEl = body.querySelector("#pfImagePath");
        fileIn.addEventListener("change", async () => {
          const file = fileIn.files?.[0];
          if (!file) return;
          infoEl.textContent = "Optimizing image...";
          try {
            const res = await compressImageToDataUrl(file, 1280, 0.82);
            const cleanBase = slugify(file.name.replace(/\.[^.]+$/, ""));
            const targetPath = `assets/images/${cleanBase}-${Date.now().toString().slice(-4)}.jpg`;
            uploadedResult = { ...res, path: targetPath };
            prevImg.src = res.dataUrl;
            prevImg.hidden = false;
            pathEl.value = targetPath;
            infoEl.textContent = `Ready! Resized to ${res.width}×${res.height} (~${res.approxKB} KB)`;
          } catch (err) {
            infoEl.textContent = err.message;
          }
        });
      },
      onSubmit: (fd) => {
        const imagePath = (fd.get("image") || "").trim();
        if (!imagePath) {
          showToast("Please upload a photo or enter an image path/URL.");
          return false;
        }
        const cat = fd.get("category");
        const entry = {
          id: p.id || slugify(fd.get("title")),
          category: cat,
          categoryLabel: PORTFOLIO_CAT_LABELS[cat] || cat,
          title: fd.get("title").trim(),
          subtitle: fd.get("subtitle").trim() || `${PORTFOLIO_CAT_LABELS[cat]} · Bharatee Graphix`,
          image: imagePath,
          aspect: fd.get("aspect")
        };
        if (uploadedResult) {
          pendingUploads[imagePath] = uploadedResult.dataUrl;
          savePendingUploads();
        }
        if (editIdx !== null) data.portfolioItems[editIdx] = entry;
        else data.portfolioItems.unshift(entry); // New monthly photo appears FIRST!
        saveDraft();
        renderPortfolio();
        renderOverview();
      }
    });
  }

  document.getElementById("addPortfolioBtn").addEventListener("click", () => openPortfolioModal(null));

  /* ------------------------------------------------------------------------
     Shoot Packages CRUD
     ------------------------------------------------------------------------ */
  document.querySelectorAll("[data-pkg-cat]").forEach((btn) => {
    btn.addEventListener("click", () => {
      activePkgCat = btn.dataset.pkgCat;
      document.querySelectorAll("[data-pkg-cat]").forEach((b) => b.classList.toggle("is-active", b === btn));
      renderPackages();
    });
  });

  function renderPackages() {
    const list = data.packages[activePkgCat] || [];
    const grid = document.getElementById("adminPackagesGrid");
    grid.innerHTML = list.length ? list.map((p, i) => `
      <article class="pkg-admin-card ${p.featured ? "is-featured" : ""}">
        <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px;">
          <h4 class="item-title" style="font-size:17px;">${esc(p.name)}</h4>
          ${p.badge ? `<span class="cat-badge is-new">${esc(p.badge)}</span>` : ""}
        </div>
        <div class="item-sub">${esc(p.tagline)}</div>
        <div class="pkg-admin-price">${esc(p.price)}</div>
        <div class="field-hint">${esc(p.priceNote)}</div>
        <ul class="pkg-admin-features">
          ${(p.features || []).map((f) => `<li>${esc(f)}</li>`).join("")}
        </ul>
        <div class="pkg-admin-foot">
          <div class="row-actions">
            <button type="button" class="icon-btn" data-pk-move="${i}" data-dir="-1">←</button>
            <button type="button" class="icon-btn" data-pk-move="${i}" data-dir="1">→</button>
          </div>
          <div class="row-actions">
            <button type="button" class="btn btn-outline btn-sm" data-pk-edit="${i}">Edit</button>
            <button type="button" class="icon-btn is-danger" data-pk-del="${i}">✕</button>
          </div>
        </div>
      </article>
    `).join("") : `<div class="card muted" style="grid-column:1/-1;text-align:center;">No packages in this category yet.</div>`;

    grid.querySelectorAll("[data-pk-edit]").forEach((b) => b.addEventListener("click", () => openPackageModal(Number(b.dataset.pkEdit))));
    grid.querySelectorAll("[data-pk-del]").forEach((b) => b.addEventListener("click", () => {
      const i = Number(b.dataset.pkDel);
      if (confirm(`Delete package "${list[i].name}"?`)) {
        list.splice(i, 1); saveDraft(); renderPackages(); renderOverview();
      }
    }));
    grid.querySelectorAll("[data-pk-move]").forEach((b) => b.addEventListener("click", () => {
      const i = Number(b.dataset.pkMove);
      const target = i + Number(b.dataset.dir);
      if (target < 0 || target >= list.length) return;
      const [moved] = list.splice(i, 1);
      list.splice(target, 0, moved);
      saveDraft(true); renderPackages();
    }));
  }

  function openPackageModal(editIdx = null) {
    const list = data.packages[activePkgCat];
    const p = editIdx !== null ? list[editIdx] : {
      name: "", tagline: "", price: "₹14,999", priceNote: "Customizable starting estimate", featured: false, badge: "", features: []
    };
    openModal({
      title: editIdx !== null ? "Edit Shoot Package" : "Add Shoot Package",
      html: `
        <div class="form-grid">
          <div class="field"><label class="field-label">Package Name *</label><input name="name" class="input" value="${esc(p.name)}" required></div>
          <div class="field"><label class="field-label">Starting Price *</label><input name="price" class="input" value="${esc(p.price)}" placeholder="₹24,999" required></div>
        </div>
        <div class="field"><label class="field-label">Tagline</label><input name="tagline" class="input" value="${esc(p.tagline)}" placeholder="Short one-line summary"></div>
        <div class="form-grid">
          <div class="field"><label class="field-label">Price Note</label><input name="priceNote" class="input" value="${esc(p.priceNote)}"></div>
          <div class="field"><label class="field-label">Highlight Badge (optional)</label><input name="badge" class="input" value="${esc(p.badge || "")}" placeholder="e.g. Most Popular"></div>
        </div>
        <label class="checkbox-row"><input type="checkbox" name="featured" ${p.featured ? "checked" : ""}> Highlight as Featured Package</label>
        <div class="field">
          <label class="field-label">Included Deliverables (one per line) *</label>
          <textarea name="features" class="input" style="min-height:130px;" required>${esc((p.features || []).join("\n"))}</textarea>
        </div>
      `,
      onSubmit: (fd, form) => {
        const entry = {
          name: fd.get("name").trim(),
          tagline: fd.get("tagline").trim(),
          price: fd.get("price").trim(),
          priceNote: fd.get("priceNote").trim() || "Customizable starting estimate",
          featured: form.querySelector("[name=featured]").checked,
          features: fd.get("features").split("\n").map((l) => l.trim()).filter(Boolean)
        };
        const badge = fd.get("badge").trim();
        if (badge) entry.badge = badge;
        if (editIdx !== null) list[editIdx] = entry;
        else list.push(entry);
        saveDraft();
        renderPackages();
        renderOverview();
      }
    });
  }

  document.getElementById("addPackageBtn").addEventListener("click", () => openPackageModal(null));

  /* ------------------------------------------------------------------------
     Generate Clean data.js & File Download Helpers
     ------------------------------------------------------------------------ */
  function buildDataJsString() {
    return `/* ==========================================================================\n` +
      `   BHARATEE GROUP — Website Configuration (Updated via Admin Panel)\n` +
      `   Last updated: ${new Date().toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })} IST\n` +
      `   ========================================================================== */\n\n` +
      `window.BHARATEE_DATA = ${JSON.stringify(data, null, 2)};\n`;
  }

  function downloadBlob(blob, filename) {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1500);
  }

  function downloadDataJs() {
    downloadBlob(new Blob([buildDataJsString()], { type: "application/javascript;charset=utf-8" }), "data.js");
    showToast("Downloaded data.js! Upload it to GitHub root to go live.");
  }

  function downloadPendingPhotos() {
    const entries = Object.entries(pendingUploads);
    if (!entries.length) return showToast("No new photos waiting to download.");
    entries.forEach(([path, dataUrl], idx) => {
      setTimeout(() => {
        const fname = path.split("/").pop();
        fetch(dataUrl).then((r) => r.blob()).then((b) => downloadBlob(b, fname));
      }, idx * 250);
    });
    showToast(`Downloading ${entries.length} compressed photo(s) — upload them to assets/images/ on GitHub.`);
  }

  document.getElementById("downloadDataBtn").addEventListener("click", downloadDataJs);
  document.getElementById("exportDataJsBtn").addEventListener("click", downloadDataJs);
  document.getElementById("downloadPendingPhotosBtn").addEventListener("click", downloadPendingPhotos);

  document.getElementById("previewSiteBtn").addEventListener("click", () => {
    saveDraft(true);
    savePendingUploads();
    window.open("index.html?preview=1", "_blank", "noopener");
  });

  // JSON Backup / Restore / Reset
  document.getElementById("exportJsonBtn").addEventListener("click", () => {
    downloadBlob(new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }), "bharatee-backup.json");
    showToast("Backup JSON exported.");
  });

  document.getElementById("importJsonInput").addEventListener("change", (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(reader.result);
        if (!parsed.business || !parsed.digitalServices || !parsed.portfolioItems) {
          throw new Error("Invalid backup structure.");
        }
        data = parsed;
        saveDraft();
        renderAll();
        showToast("Backup imported successfully!");
      } catch (err) {
        showToast("Import failed: " + err.message);
      }
    };
    reader.readAsText(file);
  });

  document.getElementById("resetDraftBtn").addEventListener("click", () => {
    if (!confirm("Discard all unsaved draft edits and pending uploads, and reload the live data.js?")) return;
    localStorage.removeItem(DRAFT_KEY);
    localStorage.removeItem(UPLOADS_KEY);
    pendingUploads = {};
    data = clone(window.BHARATEE_DATA);
    isDirty = false;
    renderAll();
    showToast("Reloaded live data.js.");
  });

  /* ------------------------------------------------------------------------
     GitHub Pages Direct One-Click Publisher (Contents API)
     ------------------------------------------------------------------------ */
  function loadGithubCfg() {
    try { return JSON.parse(localStorage.getItem(GH_KEY) || "{}"); } catch { return {}; }
  }

  function loadGithubForm() {
    const cfg = loadGithubCfg();
    document.getElementById("ghOwner").value = cfg.owner || "";
    document.getElementById("ghRepo").value = cfg.repo || "";
    document.getElementById("ghBranch").value = cfg.branch || "main";
    document.getElementById("ghToken").value = cfg.token || "";
  }

  function saveGithubCfg() {
    const cfg = {
      owner: document.getElementById("ghOwner").value.trim(),
      repo: document.getElementById("ghRepo").value.trim(),
      branch: document.getElementById("ghBranch").value.trim() || "main",
      token: document.getElementById("ghToken").value.trim()
    };
    localStorage.setItem(GH_KEY, JSON.stringify(cfg));
    return cfg;
  }

  document.getElementById("githubForm").addEventListener("submit", (e) => {
    e.preventDefault();
    saveGithubCfg();
    showToast("GitHub settings saved in this browser.");
  });

  function logLine(msg, reset = false) {
    const el = document.getElementById("publishLog");
    el.hidden = false;
    el.textContent = reset ? msg : `${el.textContent}\n${msg}`;
    el.scrollTop = el.scrollHeight;
  }

  function utf8ToBase64(str) {
    const bytes = new TextEncoder().encode(str);
    let bin = "";
    bytes.forEach((b) => { bin += String.fromCharCode(b); });
    return btoa(bin);
  }

  async function ghPutFile(cfg, path, base64Content, message) {
    const apiBase = `https://api.github.com/repos/${cfg.owner}/${cfg.repo}/contents/${path}`;
    const headers = {
      Authorization: `Bearer ${cfg.token}`,
      Accept: "application/vnd.github+json",
      "Content-Type": "application/json"
    };
    let sha;
    const getRes = await fetch(`${apiBase}?ref=${encodeURIComponent(cfg.branch)}`, { headers });
    if (getRes.ok) {
      const existing = await getRes.json();
      sha = existing.sha;
    }
    const body = { message, content: base64Content, branch: cfg.branch };
    if (sha) body.sha = sha;
    const putRes = await fetch(apiBase, { method: "PUT", headers, body: JSON.stringify(body) });
    if (!putRes.ok) {
      const err = await putRes.json().catch(() => ({}));
      throw new Error(err.message || `HTTP ${putRes.status} uploading ${path}`);
    }
  }

  document.getElementById("testGithubBtn").addEventListener("click", async () => {
    const cfg = saveGithubCfg();
    if (!cfg.owner || !cfg.repo || !cfg.token) {
      return showToast("Enter GitHub username, repo name, and token first.");
    }
    logLine("Testing GitHub connection...", true);
    try {
      const res = await fetch(`https://api.github.com/repos/${cfg.owner}/${cfg.repo}`, {
        headers: { Authorization: `Bearer ${cfg.token}`, Accept: "application/vnd.github+json" }
      });
      if (!res.ok) throw new Error(`HTTP ${res.status} — check username, repo name, or token permissions.`);
      const info = await res.json();
      logLine(`✓ Connected to ${info.full_name} (default branch: ${info.default_branch})`);
      showToast("GitHub connection OK!");
    } catch (err) {
      logLine(`✗ Error: ${err.message}`);
    }
  });

  async function publishAllToGithub() {
    switchTab("publish");
    const cfg = saveGithubCfg();
    if (!cfg.owner || !cfg.repo || !cfg.token) {
      showToast("Fill in your GitHub username, repo & token to publish live.");
      return;
    }
    const btn = document.getElementById("publishNowBtn");
    btn.disabled = true;
    logLine(`Starting live publish to ${cfg.owner}/${cfg.repo} (${cfg.branch})...`, true);

    try {
      // 1. Upload any new compressed portfolio images first
      const uploadEntries = Object.entries(pendingUploads);
      for (const [path, dataUrl] of uploadEntries) {
        logLine(`Uploading ${path}...`);
        const base64Body = dataUrl.split(",")[1];
        await ghPutFile(cfg, path, base64Body, `Add portfolio photo ${path}`);
        logLine(`✓ Uploaded ${path}`);
      }

      // 2. Commit updated data.js
      logLine("Committing updated data.js...");
      await ghPutFile(cfg, "data.js", utf8ToBase64(buildDataJsString()), "Update website data via Admin Panel");
      logLine("✓ data.js published successfully!");

      // 3. Clear local dirty flags
      pendingUploads = {};
      localStorage.removeItem(UPLOADS_KEY);
      localStorage.removeItem(DRAFT_KEY);
      isDirty = false;
      updateDirtyIndicator();
      renderPortfolio();
      logLine(`\n🎉 All changes published! GitHub Pages refreshes in ~1–2 minutes:\nhttps://${cfg.owner}.github.io/${cfg.repo}/`);
      showToast("Published live to GitHub Pages!");
    } catch (err) {
      logLine(`✗ Publish failed: ${err.message}`);
      showToast("Publish failed — check log for details.");
    } finally {
      btn.disabled = false;
    }
  }

  document.getElementById("publishNowBtn").addEventListener("click", publishAllToGithub);
  document.getElementById("quickPublishBtn").addEventListener("click", publishAllToGithub);
  document.getElementById("publishPendingBtn").addEventListener("click", publishAllToGithub);

  /* ------------------------------------------------------------------------
     Change Local PIN
     ------------------------------------------------------------------------ */
  document.getElementById("pinForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const next = document.getElementById("newPinInput").value.trim();
    if (next.length < 4) return showToast("PIN must be at least 4 characters.");
    localStorage.setItem(PIN_KEY, next);
    document.getElementById("newPinInput").value = "";
    showToast("Admin PIN updated for this browser!");
  });

  /* ------------------------------------------------------------------------
     Auto-unlock on reload after all constants & listeners are initialized
     ------------------------------------------------------------------------ */
  if (sessionStorage.getItem(UNLOCK_SESSION_KEY) === "1") {
    openApp();
  }
})();
