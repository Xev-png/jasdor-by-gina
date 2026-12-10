(() => {
  const STORAGE_KEYS = {
    CART: "jbg_cart_v1",
    OUTLET: "jbg_outlet_v1",
    ORDERS: "jbg_device_orders_v1",
    CUSTOMER: "jbg_customer_v1",
    REPLACES: "jbg_replaces_v1"
  };

  const state = {
    store: null,
    categories: [],
    profiles: {},
    products: [],
    catalogStats: { total: 79, available: 79, soldOut: 0 },
    selectedOutletLive: null,
    outlets: [],
    openOutletsTotal: 0,
    cities: [],
    selectedCity: "Semua",
    outletSearch: "",
    onlyOpenOutlets: true,
    hideSoldOutMenu: false,
    coords: null,
    selectedOutlet: loadLocal(STORAGE_KEYS.OUTLET, null),
    activeCategory: "all",
    menuSearch: "",
    cart: loadLocal(STORAGE_KEYS.CART, []),
    promoCode: "",
    useBag: false,
    quote: null,
    replacesCode: loadLocal(STORAGE_KEYS.REPLACES, ""),
    modalProduct: null,
    modalSelections: {},
    modalQty: 1,
    modalCardNote: "",
    modalExtrasOpen: false,
    currentTrackedOrder: null,
    trackerPollTimer: null,
    catalogPollTimer: null
  };

  function loadLocal(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  }

  function saveLocal(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // ignore storage quota errors
    }
  }

  function formatRp(num) {
    const n = Math.max(0, Math.round(Number(num) || 0));
    return "Rp" + n.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  }

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function showToast(message) {
    const region = document.getElementById("toast-region");
    if (!region) return;
    const el = document.createElement("div");
    el.className = "toast-msg";
    el.textContent = message;
    region.appendChild(el);
    setTimeout(() => {
      el.remove();
    }, 2600);
  }

  async function copyText(text, successMsg) {
    try {
      await navigator.clipboard.writeText(text);
      showToast(successMsg);
    } catch {
      const ta = document.createElement("textarea");
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      ta.remove();
      showToast(successMsg);
    }
  }

  function progressiveLoadImage(imgEl, remoteUrl) {
    if (!remoteUrl || !navigator.onLine) return;
    const probe = new Image();
    probe.onload = () => {
      if (probe.naturalWidth > 10) {
        imgEl.src = remoteUrl;
      }
    };
    probe.src = remoteUrl;
  }

  // Download QRIS SVG/DataURL as PNG to phone gallery!
  function downloadQrisAsPng(imgSrc, orderCode, grandTotal) {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      const canvas = document.createElement("canvas");
      const scale = 2;
      canvas.width = (img.naturalWidth || 280) * scale;
      canvas.height = (img.naturalHeight || 330) * scale;
      const ctx = canvas.getContext("2d");
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      const pngUrl = canvas.toDataURL("image/png");
      const a = document.createElement("a");
      a.href = pngUrl;
      a.download = `QRIS-JasdorGina-${orderCode}-${grandTotal}.png`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      showToast("Gambar QRIS berhasil disimpan ke perangkatmu.");
    };
    img.onerror = () => {
      window.open(imgSrc, "_blank");
    };
    img.src = imgSrc;
  }

  // Guided 3-Step Journey Strip
  function updateJourneyBar(activeNav) {
    const bar = document.getElementById("journey-bar");
    if (!bar) return;
    if (activeNav === "/admin") {
      bar.hidden = true;
      return;
    }
    bar.hidden = false;

    const s1 = document.getElementById("jstep-1");
    const s2 = document.getElementById("jstep-2");
    const s3 = document.getElementById("jstep-3");
    const s1Sub = document.getElementById("jstep-1-sub");
    const s2Sub = document.getElementById("jstep-2-sub");
    const s3Sub = document.getElementById("jstep-3-sub");

    const cartCount = state.cart.reduce((a, b) => a + b.qty, 0);

    s1.className = "journey-step";
    s2.className = "journey-step";
    s3.className = "journey-step";

    if (state.selectedOutlet) {
      s1.classList.add("is-done");
      s1Sub.textContent = `Fore ${state.selectedOutlet.name}`;
    } else {
      s1Sub.textContent = "Pilih cabang dulu";
    }

    if (cartCount > 0) {
      s2.classList.add("is-done");
      s2Sub.textContent = `${cartCount} item dipilih`;
      s3Sub.textContent = state.quote ? `Bayar ${formatRp(state.quote.grandTotal)}` : "Lanjut bayar";
    } else {
      s2Sub.textContent = `${state.catalogStats.available || 79} menu tersedia`;
      s3Sub.textContent = "QRIS & meja pickup";
    }

    if (activeNav === "/outlet" || (!state.selectedOutlet && activeNav === "/")) {
      s1.classList.remove("is-done");
      s1.classList.add("is-active");
    } else if (activeNav === "/menu" || (state.selectedOutlet && activeNav === "/")) {
      s2.classList.remove("is-done");
      s2.classList.add("is-active");
    } else if (activeNav === "/pesanan") {
      s3.classList.add("is-active");
    }
  }

  // SPA Routing
  function navigate(path, push = true) {
    if (push && window.location.pathname !== path) {
      window.history.pushState({}, "", path);
    }
    renderRoute();
    window.scrollTo({ top: 0, behavior: "auto" });
  }

  function renderRoute() {
    const pathname = window.location.pathname.replace(/\/+$/, "") || "/";
    const views = {
      home: document.getElementById("view-home"),
      outlet: document.getElementById("view-outlet"),
      menu: document.getElementById("view-menu"),
      tracker: document.getElementById("view-tracker"),
      admin: document.getElementById("view-admin")
    };

    Object.values(views).forEach((v) => {
      if (v) v.hidden = true;
    });

    if (state.trackerPollTimer) {
      clearInterval(state.trackerPollTimer);
      state.trackerPollTimer = null;
    }
    if (state.catalogPollTimer) {
      clearInterval(state.catalogPollTimer);
      state.catalogPollTimer = null;
    }

    let activeNav = "/";
    if (pathname === "/outlet") {
      views.outlet.hidden = false;
      activeNav = "/outlet";
      renderOutletPage();
    } else if (pathname === "/menu" || pathname === "/keranjang") {
      views.menu.hidden = false;
      activeNav = "/menu";
      renderMenuPage();
      state.catalogPollTimer = setInterval(() => {
        loadCatalogForSelectedOutlet(true);
      }, 15000);
    } else if (pathname.startsWith("/pesanan")) {
      views.tracker.hidden = false;
      activeNav = "/pesanan";
      const parts = pathname.split("/").filter(Boolean);
      const code = parts[1] ? decodeURIComponent(parts[1]).toUpperCase() : "";
      renderTrackerPage(code);
    } else {
      views.home.hidden = false;
      activeNav = "/";
      renderHomePage();
    }

    document.querySelectorAll(".main-nav .nav-tab, .mobile-bottom-dock .dock-item").forEach((link) => {
      const target = link.getAttribute("data-nav");
      const isCurrent = target === activeNav;
      link.classList.toggle("is-active", isCurrent);
      if (isCurrent) link.setAttribute("aria-current", "page");
      else link.removeAttribute("aria-current");
    });

    closeMobileSlip();
    updateJourneyBar(activeNav);
    updateMobileCartVisibility(activeNav);
  }

  function openMobileSlip() {
    if (window.innerWidth > 1024) {
      if (window.location.pathname !== "/menu") navigate("/menu");
      document.getElementById("order-slip-panel")?.scrollIntoView({ behavior: "smooth" });
      return;
    }
    if (window.location.pathname !== "/menu") {
      navigate("/menu");
    }
    const slip = document.getElementById("order-slip-panel");
    const backdrop = document.getElementById("mobile-slip-backdrop");
    if (slip) slip.classList.add("is-open-mobile");
    if (backdrop) backdrop.hidden = false;
  }

  function closeMobileSlip() {
    const slip = document.getElementById("order-slip-panel");
    const backdrop = document.getElementById("mobile-slip-backdrop");
    if (slip) slip.classList.remove("is-open-mobile");
    if (backdrop) backdrop.hidden = true;
  }

  function updateHeaderAndStoreChrome() {
    if (!state.store) return;
    const s = state.store;
    document.getElementById("hdr-store-name").textContent = s.storeName;
    document.getElementById("ftr-store-name").textContent = s.storeName;
    document.getElementById("home-tagline").textContent = s.tagline;

    const chip = document.getElementById("hdr-status-chip");
    const statusText = document.getElementById("hdr-status-text");
    const closedBanner = document.getElementById("global-closed-banner");
    const utilStatus = document.getElementById("util-status-line");

    if (s.isOpen) {
      chip.classList.remove("is-closed");
      statusText.textContent = "Toko buka";
      closedBanner.hidden = true;
      utilStatus.textContent = "Buka, siap terima pesanan Fore";
    } else {
      chip.classList.add("is-closed");
      statusText.textContent = "Toko tutup";
      closedBanner.hidden = false;
      document.getElementById("global-closed-reason").textContent =
        s.closedReason || "Pesanan belum bisa dibuat sekarang. Coba lagi saat toko buka ya.";
      utilStatus.textContent = "Tutup sementara, menu tetap bisa dilihat";
    }

    const askUrl = `https://wa.me/${s.whatsappNumber}?text=${encodeURIComponent(
      `Halo ${s.storeName}, mau tanya info order Fore hari ini ya.`
    )}`;
    document.getElementById("closed-wa-ask").href = askUrl;
    document.getElementById("ftr-wa-chat").href = askUrl;
    document.getElementById("ftr-wa-channel").href = s.whatsappChannelUrl || askUrl;

    const heroWaPill = document.getElementById("hero-wa-pill");
    const heroWaText = document.getElementById("hero-wa-text");
    if (heroWaPill) heroWaPill.href = askUrl;
    if (heroWaText && s.whatsappNumber) {
      const localNum = s.whatsappNumber.startsWith("62") ? "0" + s.whatsappNumber.slice(2) : s.whatsappNumber;
      heroWaText.textContent = localNum;
    }

    if (s.wifiFore) {
      document.getElementById("util-wifi-val").textContent = `Sandi: ${s.wifiFore.password}`;
    }

    if (s.promos && s.promos.length > 0) {
      const topPromo = s.promos[0];
      document.getElementById("home-promo-highlight").innerHTML = `<strong>${escapeHtml(
        topPromo.code
      )}</strong> (-${formatRp(topPromo.discount)})`;
    }

    const bagLabel = document.querySelector('label[for="bag-checkbox"] span');
    if (bagLabel) {
      bagLabel.textContent = `Tambah tas belanja kain (+${formatRp(s.bagFee || 2000)})`;
    }
  }

  // Per-Outlet Catalog Fetcher
  async function loadCatalogForSelectedOutlet(silent = false) {
    const outId = state.selectedOutlet && !state.selectedOutlet.isManual ? state.selectedOutlet.id : "";
    try {
      const res = await fetch(`/api/catalog?outletId=${encodeURIComponent(outId)}`);
      const data = await res.json();
      if (data.ok) {
        state.products = data.products;
        state.catalogStats = data.stats;
        state.selectedOutletLive = data.outlet;
        if (!silent) {
          if (window.location.pathname === "/menu") renderMenuPage();
          else if (window.location.pathname === "/") renderHomePage();
        } else if (window.location.pathname === "/menu") {
          renderMenuHeaderBanner();
          renderMenuCatalogList();
        }
        refreshQuoteAndRenderSlip();
      }
    } catch {
      // ignore transient error
    }
  }

  // Outlets Fetching & Geolocation
  async function loadOutlets() {
    const params = new URLSearchParams();
    if (state.outletSearch) params.set("q", state.outletSearch);
    if (state.selectedCity && state.selectedCity !== "Semua") params.set("city", state.selectedCity);
    if (state.onlyOpenOutlets) params.set("onlyOpen", "1");
    params.set("limit", String(state.outletLimit || 60));
    if (state.coords) {
      params.set("lat", String(state.coords.lat));
      params.set("lng", String(state.coords.lng));
    }
    const res = await fetch(`/api/outlets?${params.toString()}`);
    const data = await res.json();
    if (data.ok) {
      state.outlets = data.outlets || [];
      state.outletsFiltered = data.filtered || state.outlets.length;
      state.openOutletsTotal = data.openTotal || 0;
    }
  }

  function requestUserLocation(afterDone) {
    if (!navigator.geolocation) {
      showToast("Perangkat ini tidak mendukung GPS otomatis. Silakan pilih kota atau cari nama cabang.");
      return;
    }
    showToast("Mencari gerai Fore terdekat dari lokasimu…");
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        state.coords = {
          lat: pos.coords.latitude,
          lng: pos.coords.longitude
        };
        state.selectedCity = "Semua";
        await loadOutlets();
        if (state.outlets.length > 0) {
          await selectOutlet(state.outlets[0], false);
          showToast(`Gerai terdekat ditemukan: Fore ${state.outlets[0].name} (${state.outlets[0].distanceText})`);
        }
        if (typeof afterDone === "function") afterDone();
      },
      () => {
        showToast("Izin lokasi belum aktif. Kamu tetap bisa pilih kota atau ketik nama cabang.");
      },
      { enableHighAccuracy: false, timeout: 8000 }
    );
  }

  async function selectOutlet(outletObj, goToMenu = true) {
    state.selectedOutlet = {
      id: outletObj.id,
      code: outletObj.code || "FORE",
      name: outletObj.name,
      city: outletObj.city || "Indonesia",
      address: outletObj.address || "",
      isManual: Boolean(outletObj.isManual)
    };
    saveLocal(STORAGE_KEYS.OUTLET, state.selectedOutlet);
    await loadCatalogForSelectedOutlet(true);
    renderHomeSelectedOutlet();
    updateJourneyBar(window.location.pathname);

    if (goToMenu) {
      navigate("/menu");
      showToast(`Gerai dipilih: Fore ${outletObj.name}. Silakan pilih minumanmu!`);
    } else {
      renderOutletPage();
    }
  }

  function renderOutletCardHtml(o) {
    const isPicked = state.selectedOutlet && state.selectedOutlet.id === o.id;
    const openNow = o.isOpenNow !== false;
    const stockSummary =
      o.soldOutTodayCount > 0
        ? `${o.availableCount} menu tersedia · ${o.soldOutTodayCount} habis hari ini`
        : `${o.availableCount || 79} menu lengkap tersedia`;

    return `
      <button type="button" class="outlet-card ${isPicked ? "is-picked" : ""} ${
        !openNow ? "is-outlet-closed" : ""
      }" data-pick-outlet="${escapeHtml(o.id)}">
        <span class="outlet-info">
          <span class="board-cta-row" style="gap: 6px;">
            <span class="badge-sage">${escapeHtml(o.city)}</span>
            <span class="${openNow ? "badge-open" : "badge-closed"}">${escapeHtml(
              o.statusBadge || (openNow ? "Buka" : "Tutup")
            )}</span>
          </span>
          <span class="outlet-name">Fore ${escapeHtml(o.name)}</span>
          <span class="outlet-addr">${escapeHtml(o.address)}</span>
          <span class="outlet-addr" style="font-weight: 700; color: var(--color-ink-2);">${escapeHtml(
            stockSummary
          )}</span>
        </span>
        <span class="outlet-meta-right">
          ${o.distanceText ? `<span class="distance-tag">${escapeHtml(o.distanceText)}</span>` : ""}
          <span class="badge-pill">${isPicked ? "Terpilih" : "Pilih Gerai"}</span>
        </span>
      </button>
    `;
  }

  function bindOutletCardClicks(container) {
    container.querySelectorAll("[data-pick-outlet]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.getAttribute("data-pick-outlet");
        const found = state.outlets.find((x) => x.id === id);
        if (found) selectOutlet(found, true);
      });
    });
  }

  // HOME PAGE
  function renderHomeSelectedOutlet() {
    const nameEl = document.getElementById("home-selected-outlet-name");
    const addrEl = document.getElementById("home-selected-outlet-addr");
    if (!nameEl || !addrEl) return;
    if (state.selectedOutlet) {
      const liveText = state.selectedOutletLive ? ` — ${state.selectedOutletLive.statusBadge}` : "";
      nameEl.textContent = `Fore ${state.selectedOutlet.name} (${state.selectedOutlet.city})${liveText}`;
      addrEl.textContent = state.selectedOutlet.address;
    } else {
      nameEl.textContent = "Belum memilih gerai Fore";
      addrEl.textContent = "Ketuk Deteksi Cabang Terdekat di bawah supaya stok menu sesuai gerai terdekatmu.";
    }
  }

  function renderHomePage() {
    renderHomeSelectedOutlet();
    const badge = document.getElementById("home-outlet-badge");
    if (badge) {
      badge.textContent = `${state.openOutletsTotal || state.outlets.length}+ Gerai Buka`;
    }

    const trioWrap = document.getElementById("hero-trio-cups");
    if (trioWrap && state.products.length > 0) {
      const trioIds = ["fore-2568", "fore-1002", "fore-1004"];
      const trioItems = trioIds.map((id) => state.products.find((p) => p.id === id)).filter(Boolean);
      trioWrap.innerHTML = trioItems
        .map((p) => {
          const localSvg = `/api/art/${encodeURIComponent(p.id)}.svg`;
          const remoteImg = p.customImage || p.remoteImage || "";
          return `
            <button type="button" class="trio-cup-card" data-open-product="${escapeHtml(p.id)}">
              <img class="trio-cup-img" src="${localSvg}" data-remote-src="${escapeHtml(
                remoteImg
              )}" width="120" height="120" alt="${escapeHtml(p.name)}">
              <span class="trio-cup-name">${escapeHtml(p.name)}</span>
              <span class="trio-cup-price">${formatRp(p.price)}</span>
            </button>
          `;
        })
        .join("");
      bindMenuCardClicks(trioWrap);
    }

    const homeOutletsGrid = document.getElementById("home-outlets-grid");
    if (homeOutletsGrid) {
      const topSix = state.outlets.slice(0, 6);
      homeOutletsGrid.innerHTML = topSix.map(renderOutletCardHtml).join("");
      bindOutletCardClicks(homeOutletsGrid);
    }

    const featuredGrid = document.getElementById("home-featured-grid");
    if (featuredGrid) {
      const picks = state.products.filter((p) => p.outletAvailable !== false && p.badge).slice(0, 6);
      featuredGrid.innerHTML = picks.map(renderMenuCardHtml).join("");
      bindMenuCardClicks(featuredGrid);
    }
  }

  // OUTLET PAGE
  function renderOutletPage() {
    const chipsWrap = document.getElementById("outlet-city-chips");
    const allCities = ["Semua", ...state.cities];
    chipsWrap.innerHTML = allCities
      .map(
        (c) => `
        <button type="button" role="tab" aria-selected="${state.selectedCity === c}" class="filter-chip ${
          state.selectedCity === c ? "is-selected" : ""
        }" data-city="${escapeHtml(c)}">
          ${escapeHtml(c)}
        </button>
      `
      )
      .join("");

    chipsWrap.querySelectorAll("[data-city]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        state.selectedCity = btn.getAttribute("data-city");
        await loadOutlets();
        renderOutletPage();
      });
    });

    const info = document.getElementById("outlet-count-info");
    info.textContent = state.coords
      ? `Diurutkan otomatis dari gerai terdekatmu (${state.outlets.length} gerai tampil).`
      : `${state.outletsFiltered || state.outlets.length} gerai resmi Fore cocok. Pilih gerai untuk memuat menu & stoknya.`;
    const moreWrap = document.getElementById("outlet-load-more-wrap");
    if (moreWrap) moreWrap.hidden = !(state.outletsFiltered > state.outlets.length);

    const grid = document.getElementById("outlet-list-grid");
    if (state.outlets.length === 0) {
      grid.innerHTML = `
        <div class="empty-box">
          <p class="cart-line-name">Tidak ada gerai yang cocok dengan pencarian</p>
          <p class="cart-line-opts">Coba matikan centang "Hanya yang buka" atau ketik nama gerai/kota lain.</p>
        </div>
      `;
    } else {
      grid.innerHTML = state.outlets.map(renderOutletCardHtml).join("");
      bindOutletCardClicks(grid);
    }
  }

  // MENU CATALOG & 1-TAP QUICK ADD
  function getProductCartCount(productId) {
    return state.cart.filter((c) => c.productId === productId).reduce((sum, c) => sum + c.qty, 0);
  }

  function buildDefaultSelectionsForProduct(product) {
    const selections = {};
    const groups = state.profiles[product.profile] || [];
    for (const g of groups) {
      if (g.type === "single") {
        const def = g.options.find((o) => o.default) || g.options[0];
        if (def) selections[g.id] = def.id;
      } else {
        selections[g.id] = [];
      }
    }
    return selections;
  }

  function quickAddStandardProduct(productId) {
    const product = state.products.find((p) => p.id === productId);
    if (!product || product.outletAvailable === false) return;
    if (state.store && !state.store.isOpen) return;

    // If no outlet selected yet, guide user cleanly!
    if (!state.selectedOutlet) {
      showToast("Pilih gerai Fore terdekat dulu supaya ketersediaan menunya sesuai!");
      navigate("/outlet");
      return;
    }

    const defaultSel = buildDefaultSelectionsForProduct(product);
    const keyPayload = JSON.stringify({ id: product.id, sel: defaultSel, note: "" });
    const existing = state.cart.find((c) => c.signature === keyPayload);
    if (existing) {
      existing.qty = Math.min(20, existing.qty + 1);
    } else {
      state.cart.push({
        signature: keyPayload,
        productId: product.id,
        qty: 1,
        selections: defaultSel,
        cardNote: ""
      });
    }

    saveLocal(STORAGE_KEYS.CART, state.cart);
    refreshQuoteAndRenderSlip();
    if (window.location.pathname === "/menu") renderMenuCatalogList();
    else renderHomePage();
    showToast(`+1 ${product.name} masuk ke Bon!`);
  }

  function renderMenuCardHtml(p) {
    const storeClosed = state.store && !state.store.isOpen;
    const outletClosed = state.selectedOutletLive && state.selectedOutletLive.isOpenNow === false;
    const isSoldOut = p.outletAvailable === false;
    const disabled = storeClosed || outletClosed || isSoldOut;

    const localSvg = `/api/art/${encodeURIComponent(p.id)}.svg`;
    const remoteImg = p.customImage || p.remoteImage || "";
    const savings = Math.max(0, (p.origPrice || 0) - p.price);
    const inCartQty = getProductCartCount(p.id);
    const hasCustomOptions = (state.profiles[p.profile] || []).length > 1;

    let rightControlsHtml = "";
    if (isSoldOut) {
      rightControlsHtml = `<span class="badge-closed">${escapeHtml(p.unavailableLabel || "Habis di gerai ini")}</span>`;
    } else if (storeClosed) {
      rightControlsHtml = `<span class="badge-sage">Toko tutup</span>`;
    } else if (outletClosed) {
      rightControlsHtml = `<span class="badge-closed">Gerai tutup</span>`;
    } else {
      rightControlsHtml = `
        <span class="menu-actions-pair">
          ${
            hasCustomOptions
              ? `<button type="button" class="btn-mini-customize" data-open-product="${escapeHtml(p.id)}">Atur rasa</button>`
              : ""
          }
          <button type="button" class="btn-mini-add" data-quick-add="${escapeHtml(p.id)}">+ Tambah</button>
        </span>
      `;
    }

    return `
      <article class="menu-card-shell ${isSoldOut ? "is-sold-out" : ""}">
        ${inCartQty > 0 ? `<span class="in-cart-pill">${inCartQty}x di bon</span>` : ""}
        <div class="menu-thumb-wrap" ${!disabled ? `data-open-product="${escapeHtml(p.id)}" style="cursor:pointer;"` : ""}>
          <img class="menu-thumb" src="${localSvg}" data-remote-src="${escapeHtml(
            remoteImg
          )}" width="92" height="92" alt="${escapeHtml(p.name)}" loading="lazy">
        </div>
        <div class="menu-body">
          <div class="menu-top-row" ${!disabled ? `data-open-product="${escapeHtml(p.id)}" style="cursor:pointer;"` : ""}>
            <span class="menu-title">${escapeHtml(p.name)}</span>
            ${
              isSoldOut
                ? ""
                : savings > 0
                  ? `<span class="badge-seal">-${formatRp(savings)}</span>`
                  : p.badge
                    ? `<span class="badge-sage">${escapeHtml(p.badge)}</span>`
                    : ""
            }
          </div>
          <p class="menu-desc">${escapeHtml(p.description)}</p>
          <div class="menu-price-row">
            <span class="price-pair">
              <span class="price-jasdor">${formatRp(p.price)}</span>
              ${p.origPrice > p.price ? `<span class="price-official">${formatRp(p.origPrice)}</span>` : ""}
            </span>
            ${rightControlsHtml}
          </div>
        </div>
      </article>
    `;
  }

  function bindMenuCardClicks(container) {
    container.querySelectorAll("img[data-remote-src]").forEach((img) => {
      progressiveLoadImage(img, img.getAttribute("data-remote-src"));
    });
    container.querySelectorAll("[data-open-product]").forEach((el) => {
      el.addEventListener("click", (e) => {
        e.stopPropagation();
        const prodId = el.getAttribute("data-open-product");
        openCustomizerModal(prodId);
      });
    });
    container.querySelectorAll("[data-quick-add]").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        quickAddStandardProduct(btn.getAttribute("data-quick-add"));
      });
    });
  }

  function renderMenuHeaderBanner() {
    const outTitle = document.getElementById("menu-outlet-title");
    const outSub = document.getElementById("menu-outlet-sub");
    const liveBadge = document.getElementById("menu-outlet-live-badge");
    const ctaBtn = document.getElementById("menu-pick-outlet-cta");

    if (state.selectedOutlet) {
      outTitle.textContent = `Fore ${state.selectedOutlet.name} (${state.selectedOutlet.city})`;
      const st = state.catalogStats;
      const stockInfo =
        st.soldOut > 0
          ? `${st.available} menu tersedia · ${st.soldOut} menu sedang habis di gerai ini`
          : `Semua ${st.available} menu tersedia di gerai ini`;
      outSub.textContent = stockInfo;
      ctaBtn.textContent = "Ganti Gerai";
      ctaBtn.className = "btn-secondary";

      if (state.selectedOutletLive) {
        liveBadge.hidden = false;
        liveBadge.className = state.selectedOutletLive.isOpenNow ? "badge-open" : "badge-closed";
        liveBadge.textContent = state.selectedOutletLive.statusBadge;
      } else {
        liveBadge.hidden = false;
        liveBadge.className = "badge-open";
        liveBadge.textContent = "Cabang Manual";
      }
    } else {
      outTitle.textContent = "Langkah 1: Pilih gerai Fore dulu yuk!";
      outSub.textContent = "Pilih gerai supaya daftar menu dan info stok habis/tersedia akurat sesuai cabang tujuanmu.";
      liveBadge.hidden = true;
      ctaBtn.textContent = "Pilih Gerai Fore";
      ctaBtn.className = "btn";
    }
  }

  function renderMenuPage() {
    renderMenuHeaderBanner();

    const tabsEl = document.getElementById("menu-category-tabs");
    const catList = [{ key: "all", name: "Semua Menu" }, ...state.categories];
    tabsEl.innerHTML = catList
      .map(
        (c) => `
        <button type="button" role="tab" aria-selected="${state.activeCategory === c.key}" class="filter-chip ${
          state.activeCategory === c.key ? "is-selected" : ""
        }" data-cat="${escapeHtml(c.key)}">
          ${escapeHtml(c.name)}
        </button>
      `
      )
      .join("");

    tabsEl.querySelectorAll("[data-cat]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.activeCategory = btn.getAttribute("data-cat");
        renderMenuCatalogList();
        renderMenuPageCategoryHighlight();
        btn.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
      });
    });

    renderMenuCatalogList();
    refreshQuoteAndRenderSlip();
  }

  function renderMenuPageCategoryHighlight() {
    document.querySelectorAll("#menu-category-tabs [data-cat]").forEach((btn) => {
      const active = btn.getAttribute("data-cat") === state.activeCategory;
      btn.classList.toggle("is-selected", active);
      btn.setAttribute("aria-selected", String(active));
    });
  }

  function renderMenuCatalogList() {
    const q = state.menuSearch.trim().toLowerCase();
    const clearBtn = document.getElementById("menu-clear-search");
    clearBtn.hidden = !q;

    let filtered = state.products;
    if (state.hideSoldOutMenu) {
      filtered = filtered.filter((p) => p.outletAvailable !== false);
    }
    if (q) {
      filtered = filtered.filter(
        (p) => p.name.toLowerCase().includes(q) || p.description.toLowerCase().includes(q)
      );
    } else if (state.activeCategory !== "all") {
      filtered = filtered.filter((p) => p.category === state.activeCategory);
    }

    document.getElementById("menu-count-badge").textContent = `${filtered.length} menu`;

    const container = document.getElementById("menu-catalog-container");
    if (filtered.length === 0) {
      container.innerHTML = `
        <div class="empty-box">
          <p class="cart-line-name">Menu tidak ditemukan</p>
          <p class="cart-line-opts">Coba kata kunci lain seperti Aren, Matcha, Butterscotch, atau Croissant.</p>
        </div>
      `;
      return;
    }

    const groupsHtml = state.categories
      .map((cat) => {
        const items = filtered.filter((p) => p.category === cat.key);
        if (items.length === 0) return "";
        return `
          <section class="menu-group" aria-labelledby="cat-head-${escapeHtml(cat.key)}">
            <div class="section-bar">
              <h2 class="section-heading" id="cat-head-${escapeHtml(cat.key)}">${escapeHtml(cat.name)}</h2>
              <span class="section-sub">${items.length} pilihan</span>
            </div>
            <div class="menu-grid">
              ${items.map(renderMenuCardHtml).join("")}
            </div>
          </section>
        `;
      })
      .filter(Boolean)
      .join("");

    container.innerHTML = groupsHtml;
    bindMenuCardClicks(container);
  }

  // PRODUCT CUSTOMIZER MODAL WITH 1-TAP PRESETS & CLEAN ACCORDION
  function openCustomizerModal(productId) {
    if (!state.selectedOutlet) {
      showToast("Pilih gerai Fore terdekat dulu supaya stok menunya sesuai!");
      navigate("/outlet");
      return;
    }

    const product = state.products.find((p) => p.id === productId);
    if (!product || product.outletAvailable === false) return;
    if (state.store && !state.store.isOpen) return;
    if (state.selectedOutletLive && state.selectedOutletLive.isOpenNow === false) {
      showToast("Gerai ini sedang tutup. Pilih gerai Fore lain yang sedang buka ya.");
      return;
    }

    state.modalProduct = product;
    state.modalQty = 1;
    state.modalCardNote = "";
    state.modalExtrasOpen = false;
    state.modalSelections = buildDefaultSelectionsForProduct(product);

    document.getElementById("cust-modal-title").textContent = product.name;
    document.getElementById("cust-modal-desc").textContent = product.description;
    renderModalOptions();
    document.getElementById("customizer-modal").hidden = false;
  }

  function closeCustomizerModal() {
    document.getElementById("customizer-modal").hidden = true;
    state.modalProduct = null;
  }

  function computeModalUnitPrice() {
    const p = state.modalProduct;
    if (!p) return 0;
    const groups = state.profiles[p.profile] || [];
    let extra = 0;
    for (const g of groups) {
      if (g.onlyWhen) {
        const [depKey, depVal] = Object.entries(g.onlyWhen)[0];
        if (state.modalSelections[depKey] !== depVal) continue;
      }
      if (g.type === "single") {
        const chosen = g.options.find((o) => o.id === state.modalSelections[g.id]);
        if (chosen) extra += chosen.price || 0;
      } else if (g.type === "multi") {
        const arr = state.modalSelections[g.id] || [];
        for (const id of arr) {
          const chosen = g.options.find((o) => o.id === id);
          if (chosen) extra += chosen.price || 0;
        }
      }
    }
    return p.price + extra;
  }

  function applyModalPreset(presetType) {
    const p = state.modalProduct;
    if (!p) return;
    const defaults = buildDefaultSelectionsForProduct(p);
    state.modalSelections = defaults;
    const groups = state.profiles[p.profile] || [];

    if (presetType === "less-sugar") {
      const sw = groups.find((g) => g.id === "sweetness");
      if (sw && sw.options.some((o) => o.id === "less-sweet")) {
        state.modalSelections.sweetness = "less-sweet";
      }
    } else if (presetType === "large") {
      const sz = groups.find((g) => g.id === "size");
      const lrgOpt = sz && sz.options.find((o) => o.price > 0);
      if (sz && lrgOpt) {
        state.modalSelections.size = lrgOpt.id;
      }
    }
    renderModalOptions();
  }

  function renderGroupPillsHtml(g) {
    if (g.onlyWhen) {
      const [depKey, depVal] = Object.entries(g.onlyWhen)[0];
      if (state.modalSelections[depKey] !== depVal) return "";
    }
    const pills = g.options
      .map((opt) => {
        const isChosen =
          g.type === "single"
            ? state.modalSelections[g.id] === opt.id
            : (state.modalSelections[g.id] || []).includes(opt.id);
        const delta = opt.price > 0 ? `+${formatRp(opt.price)}` : "Gratis";
        return `
          <button type="button" class="opt-pill ${isChosen ? "is-chosen" : ""}" data-opt-group="${escapeHtml(
            g.id
          )}" data-opt-id="${escapeHtml(opt.id)}">
            <span>${escapeHtml(opt.label)}</span>
            <span>${delta}</span>
          </button>
        `;
      })
      .join("");

    return `
      <div class="opt-group">
        <p class="field-label">${escapeHtml(g.name)}</p>
        <div class="opt-grid">${pills}</div>
      </div>
    `;
  }

  function renderModalOptions() {
    const p = state.modalProduct;
    if (!p) return;
    const body = document.getElementById("cust-modal-body");
    const groups = state.profiles[p.profile] || [];

    const coreIds = new Set(["temp", "size", "sweetness", "ice", "warming", "serve", "card-style"]);
    const coreGroups = groups.filter((g) => coreIds.has(g.id));
    const extraGroups = groups.filter((g) => !coreIds.has(g.id));

    const htmlParts = [];

    // 1-Tap Quick Presets for Drinks
    const hasSizeAndSweet = groups.some((g) => g.id === "size") && groups.some((g) => g.id === "sweetness");
    if (hasSizeAndSweet) {
      htmlParts.push(`
        <div class="preset-strip">
          <span style="width: 100%; font-size: var(--text-xs); font-weight: 800; color: var(--color-accent);">Racikan Cepat 1-Klik:</span>
          <button type="button" class="preset-btn" data-preset="standard">Standar Barista</button>
          <button type="button" class="preset-btn" data-preset="less-sugar">Less Sugar (Kurang Manis)</button>
          <button type="button" class="preset-btn" data-preset="large">Ukuran Large (+Rp5rb)</button>
        </div>
      `);
    }

    for (const g of coreGroups) {
      const block = renderGroupPillsHtml(g);
      if (block) htmlParts.push(block);
    }

    if (extraGroups.length > 0) {
      const extrasContent = extraGroups.map(renderGroupPillsHtml).filter(Boolean).join("");
      htmlParts.push(`
        <details class="extras-details" id="modal-extras-acc" ${state.modalExtrasOpen ? "open" : ""}>
          <summary>Ganti Susu Oat, Tambah Shot, Sirup &amp; Topping (Opsional)</summary>
          <div style="display: flex; flex-direction: column; gap: var(--space-md); padding-top: var(--space-sm);">
            ${extrasContent}
          </div>
        </details>
      `);
    }

    if (p.profile === "other") {
      htmlParts.push(`
        <div class="field-group">
          <label class="field-label" for="modal-card-msg">Tulis pesan kartu ucapan</label>
          <input class="input" id="modal-card-msg" type="text" maxlength="80" value="${escapeHtml(
            state.modalCardNote
          )}" placeholder="Contoh: Semangat kerjanya hari ini!">
        </div>
      `);
    }

    body.innerHTML = htmlParts.join("");

    body.querySelectorAll("[data-preset]").forEach((b) => {
      b.addEventListener("click", () => applyModalPreset(b.getAttribute("data-preset")));
    });

    const acc = document.getElementById("modal-extras-acc");
    if (acc) {
      acc.addEventListener("toggle", () => {
        state.modalExtrasOpen = acc.open;
      });
    }

    body.querySelectorAll("[data-opt-group]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const gId = btn.getAttribute("data-opt-group");
        const oId = btn.getAttribute("data-opt-id");
        const grp = groups.find((x) => x.id === gId);
        if (!grp) return;

        if (!coreIds.has(gId)) state.modalExtrasOpen = true;

        if (grp.type === "single") {
          state.modalSelections[gId] = oId;
        } else {
          const current = Array.isArray(state.modalSelections[gId]) ? [...state.modalSelections[gId]] : [];
          const idx = current.indexOf(oId);
          if (idx >= 0) {
            current.splice(idx, 1);
          } else if (current.length < (grp.max || 2)) {
            current.push(oId);
          } else {
            showToast(`Maksimal ${grp.max || 2} pilihan untuk ${grp.name}.`);
          }
          state.modalSelections[gId] = current;
        }
        renderModalOptions();
      });
    });

    const msgInput = document.getElementById("modal-card-msg");
    if (msgInput) {
      msgInput.addEventListener("input", (e) => {
        state.modalCardNote = e.target.value;
      });
    }

    document.getElementById("modal-qty-val").textContent = String(state.modalQty);
    const total = computeModalUnitPrice() * state.modalQty;
    document.getElementById("modal-add-btn").textContent = `Tambah ke Bon (${formatRp(total)})`;
  }

  function addModalItemToCart() {
    if (!state.modalProduct) return;
    const keyPayload = JSON.stringify({
      id: state.modalProduct.id,
      sel: state.modalSelections,
      note: state.modalCardNote
    });

    const existing = state.cart.find((c) => c.signature === keyPayload);
    if (existing) {
      existing.qty = Math.min(20, existing.qty + state.modalQty);
    } else {
      state.cart.push({
        signature: keyPayload,
        productId: state.modalProduct.id,
        qty: state.modalQty,
        selections: structuredClone(state.modalSelections),
        cardNote: state.modalCardNote
      });
    }

    saveLocal(STORAGE_KEYS.CART, state.cart);
    const addedName = state.modalProduct.name;
    closeCustomizerModal();
    refreshQuoteAndRenderSlip();
    if (window.location.pathname === "/menu") renderMenuCatalogList();
    showToast(`${addedName} ditambahkan ke Bon!`);

    if (window.location.pathname === "/") {
      navigate("/menu");
    }
  }

  // CART & OUTLET-AWARE LIVE QUOTE ("BON PESANAN GINA")
  async function refreshQuoteAndRenderSlip() {
    const totalCount = state.cart.reduce((acc, c) => acc + c.qty, 0);
    document.getElementById("hdr-cart-label").textContent = `Bon (${totalCount})`;
    document.getElementById("slip-qty-badge").textContent = `${totalCount} item`;

    const replacesBanner = document.getElementById("replaces-banner");
    if (state.replacesCode) {
      replacesBanner.hidden = false;
      document.getElementById("replaces-code-label").textContent = state.replacesCode;
    } else {
      replacesBanner.hidden = true;
    }

    const emptyEl = document.getElementById("slip-empty-state");
    const filledEl = document.getElementById("slip-filled-body");

    if (state.cart.length === 0) {
      emptyEl.hidden = false;
      filledEl.hidden = true;
      state.quote = null;
      updateJourneyBar(window.location.pathname);
      updateMobileCartVisibility(window.location.pathname);
      return;
    }

    emptyEl.hidden = true;
    filledEl.hidden = false;

    const outletId = state.selectedOutlet && !state.selectedOutlet.isManual ? state.selectedOutlet.id : "";
    const res = await fetch("/api/quote", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        lines: state.cart,
        promoCode: state.promoCode,
        useBag: state.useBag,
        outletId
      })
    });
    const data = await res.json();
    if (!data.ok) return;
    const q = data.quote;
    state.quote = q;

    // Alert if any item in cart is sold out at the selected outlet!
    const unavailBox = document.getElementById("slip-unavailable-box");
    if (q.unavailableItems && q.unavailableItems.length > 0) {
      unavailBox.hidden = false;
      document.getElementById("slip-unavailable-names").textContent = q.unavailableItems
        .map((u) => `${u.name} (${u.label})`)
        .join(", ");
    } else {
      unavailBox.hidden = true;
    }

    const linesEl = document.getElementById("slip-lines-list");
    linesEl.innerHTML = q.lines
      .map(
        (line, idx) => `
        <div class="cart-line" style="${!line.outletAvailable ? "opacity: 0.6;" : ""}">
          <div class="cart-line-head">
            <span class="cart-line-name">${escapeHtml(line.name)} ${
              !line.outletAvailable ? `<span class="badge-closed">${escapeHtml(line.unavailableLabel)}</span>` : ""
            }</span>
            <span class="cart-line-name num">${formatRp(line.lineTotal)}</span>
          </div>
          ${line.optionsSummary ? `<p class="cart-line-opts">${escapeHtml(line.optionsSummary)}</p>` : ""}
          ${line.cardNote ? `<p class="cart-line-opts">Ucapan: ${escapeHtml(line.cardNote)}</p>` : ""}
          <div class="cart-line-controls">
            <div class="qty-stepper">
              <button type="button" class="qty-btn" data-cart-dec="${idx}" aria-label="Kurangi item">-</button>
              <span class="num">${line.qty}</span>
              <button type="button" class="qty-btn" data-cart-inc="${idx}" aria-label="Tambah item">+</button>
            </div>
            <button type="button" class="btn-ghost" data-cart-del="${idx}" style="height: 28px; padding-inline: var(--space-xs);">Hapus</button>
          </div>
        </div>
      `
      )
      .join("");

    linesEl.querySelectorAll("[data-cart-dec]").forEach((b) => {
      b.addEventListener("click", () => {
        const i = Number(b.getAttribute("data-cart-dec"));
        if (state.cart[i].qty > 1) state.cart[i].qty -= 1;
        else state.cart.splice(i, 1);
        saveLocal(STORAGE_KEYS.CART, state.cart);
        refreshQuoteAndRenderSlip();
        if (window.location.pathname === "/menu") renderMenuCatalogList();
      });
    });

    linesEl.querySelectorAll("[data-cart-inc]").forEach((b) => {
      b.addEventListener("click", () => {
        const i = Number(b.getAttribute("data-cart-inc"));
        state.cart[i].qty = Math.min(20, state.cart[i].qty + 1);
        saveLocal(STORAGE_KEYS.CART, state.cart);
        refreshQuoteAndRenderSlip();
        if (window.location.pathname === "/menu") renderMenuCatalogList();
      });
    });

    linesEl.querySelectorAll("[data-cart-del]").forEach((b) => {
      b.addEventListener("click", () => {
        const i = Number(b.getAttribute("data-cart-del"));
        state.cart.splice(i, 1);
        saveLocal(STORAGE_KEYS.CART, state.cart);
        refreshQuoteAndRenderSlip();
        if (window.location.pathname === "/menu") renderMenuCatalogList();
      });
    });

    const nudgeEl = document.getElementById("slip-bundle-nudge");
    if (q.totalQty < 3) {
      nudgeEl.textContent = `Tambah ${3 - q.totalQty} cup lagi dapat ekstra diskon pesan banyak Rp3.000!`;
    } else if (q.totalQty < 5) {
      nudgeEl.textContent = `Diskon pesan banyak Rp3.000 aktif! Tambah ${5 - q.totalQty} lagi jadi hemat Rp6.000.`;
    } else {
      nudgeEl.textContent = `Diskon maksimal pesan banyak Rp6.000 sudah aktif!`;
    }

    document.getElementById("promo-feedback").textContent = q.promoMessage || "";
    document.getElementById("sum-official").textContent = formatRp(q.officialTotal);
    document.getElementById("sum-subtotal").textContent = formatRp(q.subtotal);

    document.getElementById("sum-bundle-row").hidden = q.bundleDiscount <= 0;
    document.getElementById("sum-bundle").textContent = `-${formatRp(q.bundleDiscount)}`;

    document.getElementById("sum-promo-row").hidden = q.promoDiscount <= 0;
    document.getElementById("sum-promo-label").textContent = `Voucher ${q.promoApplied || ""}`;
    document.getElementById("sum-promo").textContent = `-${formatRp(q.promoDiscount)}`;

    document.getElementById("sum-bag-row").hidden = q.bagFee <= 0;
    document.getElementById("sum-bag").textContent = `+${formatRp(q.bagFee)}`;

    document.getElementById("sum-grand").textContent = formatRp(q.grandTotal);
    document.getElementById("sum-savings").textContent = formatRp(q.totalSavings);

    const submitBtn = document.getElementById("submit-order-btn");
    const hasUnavail = q.unavailableItems && q.unavailableItems.length > 0;
    const outletClosed = state.selectedOutletLive && state.selectedOutletLive.isOpenNow === false;

    if (state.store && !state.store.isOpen) {
      submitBtn.disabled = true;
      submitBtn.textContent = "Toko sedang tutup";
    } else if (outletClosed) {
      submitBtn.disabled = true;
      submitBtn.textContent = "Gerai Fore sedang tutup";
    } else if (hasUnavail) {
      submitBtn.disabled = true;
      submitBtn.textContent = "Hapus menu habis dulu";
    } else {
      submitBtn.disabled = false;
      submitBtn.textContent = `Lanjut Bayar QRIS (${formatRp(q.grandTotal)})`;
    }

    document.getElementById("mobile-cart-summary").textContent = `${totalCount} item · ${formatRp(q.grandTotal)}`;
    updateJourneyBar(window.location.pathname);
    updateMobileCartVisibility(window.location.pathname);
  }

  function updateMobileCartVisibility(pathname) {
    const bar = document.getElementById("mobile-cart-bar");
    const count = state.cart.reduce((a, b) => a + b.qty, 0);
    const show = count > 0 && !pathname.startsWith("/pesanan") && pathname !== "/admin";
    bar.classList.toggle("has-items", show);
  }

  // SUBMIT ORDER
  async function handleCheckoutSubmit(e) {
    e.preventDefault();
    if (!state.selectedOutlet) {
      showToast("Pilih gerai Fore Coffee tujuan pickup terlebih dahulu.");
      closeMobileSlip();
      navigate("/outlet");
      return;
    }

    const nameInput = document.getElementById("cust-name");
    const phoneInput = document.getElementById("cust-phone");
    const giftInput = document.getElementById("cust-gift");

    const customerName = nameInput.value.trim();
    if (customerName.length < 2) {
      nameInput.focus();
      return;
    }

    const btn = document.getElementById("submit-order-btn");
    btn.disabled = true;
    btn.textContent = "Membuat kode pesanan…";

    const payload = {
      customerName,
      customerPhone: phoneInput.value.trim(),
      giftFrom: giftInput.value.trim(),
      lines: state.cart,
      promoCode: state.promoCode,
      useBag: state.useBag,
      replacesCode: state.replacesCode || "",
      originUrl: window.location.origin
    };

    if (state.selectedOutlet.isManual) {
      payload.customOutletName = state.selectedOutlet.name;
      payload.customOutletCity = state.selectedOutlet.city;
      payload.customOutletAddress = state.selectedOutlet.address;
    } else {
      payload.outletId = state.selectedOutlet.id;
    }

    saveLocal(STORAGE_KEYS.CUSTOMER, {
      name: customerName,
      phone: phoneInput.value.trim()
    });

    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (!data.ok) {
        showToast(data.error || "Gagal membuat pesanan.");
        btn.disabled = false;
        refreshQuoteAndRenderSlip();
        return;
      }

      const savedList = loadLocal(STORAGE_KEYS.ORDERS, []);
      const filtered = savedList.filter((x) => x.code !== data.order.code);
      filtered.unshift({
        code: data.order.code,
        outletName: data.order.outlet.name,
        grandTotal: data.order.grandTotal,
        createdAt: data.order.createdAt,
        status: data.order.status
      });
      saveLocal(STORAGE_KEYS.ORDERS, filtered.slice(0, 20));

      state.cart = [];
      state.replacesCode = "";
      saveLocal(STORAGE_KEYS.CART, []);
      saveLocal(STORAGE_KEYS.REPLACES, "");
      closeMobileSlip();
      refreshQuoteAndRenderSlip();

      navigate(`/pesanan/${data.order.code}`);
    } catch {
      showToast("Koneksi terputus saat mengirim pesanan.");
      btn.disabled = false;
    }
  }

  // ORDER TRACKER & SUPER-EASY 1-2-3 PAYMENT PAGE (/pesanan & /pesanan/:code)
  async function syncSavedDeviceOrders() {
    const saved = loadLocal(STORAGE_KEYS.ORDERS, []);
    if (saved.length === 0) return;
    const checks = await Promise.all(
      saved.map(async (o) => {
        try {
          const r = await fetch(`/api/orders/${encodeURIComponent(o.code)}`);
          return r.ok ? o : null;
        } catch {
          return o;
        }
      })
    );
    const cleaned = checks.filter(Boolean);
    if (cleaned.length !== saved.length) {
      saveLocal(STORAGE_KEYS.ORDERS, cleaned);
      renderDeviceOrdersList();
    }
  }

  async function renderTrackerPage(orderCode) {
    renderDeviceOrdersList();
    syncSavedDeviceOrders();
    const detailArea = document.getElementById("tracker-detail-area");
    if (!orderCode) {
      detailArea.hidden = true;
      return;
    }

    document.getElementById("tracker-code-input").value = orderCode;
    detailArea.hidden = false;
    detailArea.innerHTML = `<div class="empty-box"><p class="cart-line-name">Memuat pesanan ${escapeHtml(orderCode)}…</p></div>`;

    await fetchAndRenderOrderDetail(orderCode);

    state.trackerPollTimer = setInterval(() => {
      fetchAndRenderOrderDetail(orderCode, true);
    }, 10000);
  }

  function renderDeviceOrdersList() {
    const listEl = document.getElementById("device-orders-list");
    const saved = loadLocal(STORAGE_KEYS.ORDERS, []);
    if (saved.length === 0) {
      listEl.innerHTML = `
        <div class="empty-box">
          <p class="cart-line-name">Belum ada pesanan di perangkat ini</p>
          <p class="cart-line-opts">Pesanan yang kamu buat dari HP ini akan tersimpan otomatis di sini.</p>
        </div>
      `;
      return;
    }

    listEl.innerHTML = saved
      .map(
        (o) => `
        <button type="button" class="outlet-card" data-open-order="${escapeHtml(o.code)}">
          <span class="outlet-info">
            <span class="outlet-name">${escapeHtml(o.code)}</span>
            <span class="outlet-addr">Fore ${escapeHtml(o.outletName)}</span>
          </span>
          <span class="outlet-meta-right">
            <span class="distance-tag">${formatRp(o.grandTotal)}</span>
            <span class="badge-pill">Buka Pesanan</span>
          </span>
        </button>
      `
      )
      .join("");

    listEl.querySelectorAll("[data-open-order]").forEach((btn) => {
      btn.addEventListener("click", () => {
        navigate(`/pesanan/${btn.getAttribute("data-open-order")}`);
      });
    });
  }

  async function fetchAndRenderOrderDetail(code, silent = false) {
    try {
      const res = await fetch(`/api/orders/${encodeURIComponent(code)}`);
      const data = await res.json();
      const detailArea = document.getElementById("tracker-detail-area");

      if (!data.ok) {
        if (!silent) {
          detailArea.innerHTML = `
            <div class="empty-box">
              <p class="cart-line-name">Pesanan ${escapeHtml(code)} tidak ditemukan</p>
              <p class="cart-line-opts">Periksa kembali kode pesanan (contoh: JBG-8X4P).</p>
            </div>
          `;
        }
        return;
      }

      const ord = data.order;
      state.currentTrackedOrder = ord;

      const renderSig = [
        ord.code,
        ord.status,
        ord.updatedAt,
        ord.proofImage ? "1" : "0",
        ord.foreOrderCode || "",
        ord.forePickupName || "",
        ord.adminNote || "",
        data.paymentInfo?.hasCustomQris ? "custom" : "svg",
        (data.paymentInfo?.qrisImage || "").length,
        data.paymentInfo?.qrisMerchantName || "",
        data.paymentInfo?.ewalletFallback || ""
      ].join("|");
      if (silent && state.lastOrderRenderSig === renderSig) {
        return;
      }
      state.lastOrderRenderSig = renderSig;

      const stageOrder = ["baru", "diproses", "siap", "selesai"];
      const stageLabels = [
        { key: "baru", label: "1. Menunggu Bayar" },
        { key: "diproses", label: "2. Diproses Gina" },
        { key: "siap", label: "3. Siap Diambil!" },
        { key: "selesai", label: "4. Selesai" }
      ];
      const curIdx = stageOrder.indexOf(ord.status);

      const statusRailHtml =
        ord.status === "batal"
          ? `<div class="closed-banner"><div><p class="closed-banner-title">Pesanan Dibatalkan (${escapeHtml(
              ord.cancelReason || "batal"
            )})</p><p class="closed-banner-desc">Silakan buat pesanan baru dari halaman Menu Fore.</p></div></div>`
          : `<ol class="status-rail">
              ${stageLabels
                .map((st, idx) => {
                  const cls = idx < curIdx ? "is-done" : idx === curIdx ? "is-current" : "";
                  return `<li class="status-step ${cls}">${escapeHtml(st.label)}</li>`;
                })
                .join("")}
            </ol>`;

      const qrisSrc =
        data.paymentInfo && data.paymentInfo.hasCustomQris
          ? data.paymentInfo.qrisImage
          : `/api/qris.svg?amount=${ord.grandTotal}`;

      const pickupCallout =
        ord.forePickupName || ord.foreOrderCode
          ? `
          <div class="selected-outlet-bar">
            <div>
              <p class="outlet-name">Cara Ambil di Meja Pickup Fore:</p>
              <p class="outlet-addr" style="font-size: var(--text-sm); color: var(--color-ink);">Sebut atas nama: <strong>${escapeHtml(
                ord.forePickupName || ord.customerName
              )}</strong> ${ord.foreOrderCode ? `· Kode Pickup: <strong>${escapeHtml(ord.foreOrderCode)}</strong>` : ""}</p>
              ${ord.adminNote ? `<p class="outlet-addr">Pesan Gina: ${escapeHtml(ord.adminNote)}</p>` : ""}
            </div>
          </div>`
          : `
          <div class="bundle-nudge">
            ${escapeHtml(
              data.pickupNote || "Setelah status berubah jadi Siap Diambil, langsung sebut nama pickup di meja Fore tanpa antre kasir."
            )}
          </div>`;

      detailArea.innerHTML = `
        <div class="tracker-layout">
          <!-- Right-first on mobile mindset: 3 Easy Payment & Confirmation Steps -->
          <div class="qris-frame">
            <h2 class="ticket-title">Selesaikan dalam 3 Langkah Mudah</h2>

            <!-- STEP 1: PAY QRIS -->
            <div class="pay-todo-card">
              <div class="pay-todo-head">
                <span>Langkah 1: Bayar via QRIS</span>
                <span class="badge-pill">${formatRp(ord.grandTotal)}</span>
              </div>
              <p class="outlet-addr">Pakai HP sendiri? Klik <strong>Simpan QRIS ke HP</strong> lalu pilih gambar dari galeri di aplikasi m-Banking / Dana / GoPay / ShopeePay.</p>
              ${
                data.paymentInfo?.qrisMerchantName
                  ? `<p class="outlet-addr" style="text-align: center; color: var(--color-accent);">Merchant: <strong>${escapeHtml(
                      data.paymentInfo.qrisMerchantName
                    )}</strong></p>`
                  : ""
              }
              <img class="qris-img" id="live-qris-img" src="${escapeHtml(qrisSrc)}" alt="QRIS ${escapeHtml(
                data.paymentInfo?.qrisMerchantName || "Jasdor by Gina"
              )}" style="margin-inline: auto; width: 100%; max-width: 260px; height: auto; border: 2px solid var(--color-rule);">
              <div class="board-cta-row" style="justify-content: center;">
                <button type="button" class="btn" id="download-qris-btn">Simpan QRIS ke HP</button>
                <button type="button" class="btn-secondary" id="copy-nominal-btn">Salin Nominal (${formatRp(ord.grandTotal)})</button>
              </div>
              ${
                data.paymentInfo?.ewalletFallback
                  ? `<p class="outlet-addr" style="text-align: center;">Alternatif transfer: <strong>${escapeHtml(
                      data.paymentInfo.ewalletFallback
                    )}</strong></p>`
                  : ""
              }
            </div>

            <!-- STEP 2: UPLOAD PROOF -->
            <div class="pay-todo-card">
              <div class="pay-todo-head">
                <span>Langkah 2: Upload Screenshot Bukti Bayar</span>
                ${ord.proofImage ? `<span class="badge-open">Sudah Terkirim</span>` : `<span class="badge-sage">Wajib</span>`}
              </div>
              ${
                ord.proofImage
                  ? `
                  <p class="outlet-addr">Bukti pembayaran sudah diterima di Dapur Admin Gina.</p>
                  <img src="${escapeHtml(ord.proofImage)}" alt="Bukti bayar" width="180" height="180" style="max-height: 150px; width: auto; margin-inline: auto; border-radius: var(--radius-inner);">
                `
                  : `
                  <form id="proof-upload-form" style="display: flex; flex-direction: column; gap: var(--space-xs);">
                    <input class="input" id="proof-file-input" type="file" accept="image/*" required style="padding-block: 6px;">
                    <input class="input" id="proof-note-input" type="text" maxlength="80" placeholder="Nama pengirim (opsional)" style="height: 38px;">
                    <button type="submit" class="btn-seal" id="proof-submit-btn">Upload Bukti Pembayaran</button>
                  </form>
                `
              }
            </div>

            <!-- STEP 3: CONFIRM TO WHATSAPP -->
            <div class="pay-todo-card">
              <div class="pay-todo-head">
                <span>Langkah 3: Kabari WhatsApp Gina</span>
              </div>
              <p class="outlet-addr">Klik tombol di bawah agar Gina langsung memproses pesananmu ke gerai Fore.</p>
              <a class="btn-wa-green" href="${escapeHtml(ord.waUrl)}" target="_blank" rel="noopener">
                Kirim Pesanan ke WhatsApp Gina
              </a>
            </div>
          </div>

          <!-- Left/Second: Order Status & Receipt Ticket -->
          <div class="ticket-card">
            <div class="ticket-head">
              <div>
                <h2 class="ticket-title">Bon ${escapeHtml(ord.code)} (${escapeHtml(ord.queueNumber)})</h2>
                <p class="section-sub">Pemesan: <strong>${escapeHtml(ord.customerName)}</strong></p>
              </div>
              <span class="badge-pill">${escapeHtml(ord.status.toUpperCase())}</span>
            </div>

            ${statusRailHtml}
            ${pickupCallout}

            <div>
              <p class="field-label">Gerai Pengambilan (Self-Pickup):</p>
              <p class="outlet-name">Fore Coffee ${escapeHtml(ord.outlet.name)} (${escapeHtml(ord.outlet.city)})</p>
              <p class="outlet-addr">${escapeHtml(ord.outlet.address)}</p>
            </div>

            <div class="slip-perforation">
              <p class="field-label" style="padding-bottom: var(--space-xs);">Daftar Pesanan (${ord.totalQty} item)</p>
              <div class="cart-lines" style="max-height: none;">
                ${ord.lines
                  .map(
                    (l) => `
                  <div class="cart-line">
                    <div class="cart-line-head">
                      <span class="cart-line-name">${l.qty}x ${escapeHtml(l.name)}</span>
                      <span class="cart-line-name num">${formatRp(l.lineTotal)}</span>
                    </div>
                    ${l.optionsSummary ? `<p class="cart-line-opts">${escapeHtml(l.optionsSummary)}</p>` : ""}
                  </div>
                `
                  )
                  .join("")}
              </div>
            </div>

            <div class="slip-perforation">
              <dl class="summary-dl">
                <div class="summary-row">
                  <dt>Subtotal harga Gina</dt>
                  <dd>${formatRp(ord.subtotal)}</dd>
                </div>
                ${
                  ord.bundleDiscount > 0
                    ? `<div class="summary-row is-savings"><dt>Hemat pesan banyak</dt><dd>-${formatRp(ord.bundleDiscount)}</dd></div>`
                    : ""
                }
                ${
                  ord.promoDiscount > 0
                    ? `<div class="summary-row is-savings"><dt>Voucher ${escapeHtml(ord.promoApplied)}</dt><dd>-${formatRp(ord.promoDiscount)}</dd></div>`
                    : ""
                }
                ${
                  ord.bagFee > 0
                    ? `<div class="summary-row"><dt>Tas belanja (${ord.bagCount}x)</dt><dd>+${formatRp(ord.bagFee)}</dd></div>`
                    : ""
                }
                <div class="summary-row is-total">
                  <dt>Total bayar</dt>
                  <dd>${formatRp(ord.grandTotal)}</dd>
                </div>
                <div class="summary-row is-savings">
                  <dt>Total hemat dari harga outlet</dt>
                  <dd>${formatRp(ord.totalSavings)}</dd>
                </div>
              </dl>
            </div>

            <div class="board-cta-row">
              <button type="button" class="btn-secondary" id="copy-wa-text-btn">Salin Teks WA</button>
              <button type="button" class="btn-ghost" id="print-receipt-btn">Cetak Struk</button>
              ${
                ord.status === "baru"
                  ? `<button type="button" class="btn-ghost" id="replace-order-btn">Ubah Pesanan</button>`
                  : ""
              }
            </div>
          </div>
        </div>
      `;

      document.getElementById("download-qris-btn")?.addEventListener("click", () => {
        downloadQrisAsPng(qrisSrc, ord.code, ord.grandTotal);
      });

      document.getElementById("copy-nominal-btn")?.addEventListener("click", () => {
        copyText(String(ord.grandTotal), `Nominal ${ord.grandTotal} berhasil disalin.`);
      });

      document.getElementById("copy-wa-text-btn")?.addEventListener("click", () => {
        copyText(ord.waMessage, "Format pesan WhatsApp berhasil disalin.");
      });

      document.getElementById("print-receipt-btn")?.addEventListener("click", () => window.print());

      document.getElementById("replace-order-btn")?.addEventListener("click", () => {
        state.cart = ord.lines.map((l) => ({
          signature: JSON.stringify({ id: l.productId, sel: l.selections || {}, note: l.cardNote || "" }),
          productId: l.productId,
          qty: l.qty,
          selections: l.selections || {},
          cardNote: l.cardNote || ""
        }));
        state.replacesCode = ord.code;
        saveLocal(STORAGE_KEYS.CART, state.cart);
        saveLocal(STORAGE_KEYS.REPLACES, ord.code);
        navigate("/menu");
      });

      const proofForm = document.getElementById("proof-upload-form");
      if (proofForm) {
        proofForm.addEventListener("submit", async (ev) => {
          ev.preventDefault();
          const fileInput = document.getElementById("proof-file-input");
          const noteInput = document.getElementById("proof-note-input");
          const file = fileInput.files && fileInput.files[0];
          if (!file) return;

          const submitBtn = document.getElementById("proof-submit-btn");
          submitBtn.disabled = true;
          submitBtn.textContent = "Mengunggah bukti…";

          const dataUrl = await readImageCompressed(file);
          const upRes = await fetch(`/api/orders/${encodeURIComponent(ord.code)}/proof`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              proofImage: dataUrl,
              proofNote: noteInput.value.trim()
            })
          });
          const upData = await upRes.json();
          if (upData.ok) {
            showToast("Bukti bayar terkirim! Lanjut klik tombol Kirim Pesanan ke WhatsApp Gina.");
            fetchAndRenderOrderDetail(ord.code);
          } else {
            showToast(upData.error || "Gagal mengunggah bukti pembayaran.");
            submitBtn.disabled = false;
            submitBtn.textContent = "Upload Bukti Pembayaran";
          }
        });
      }
    } catch {
      // silent retry
    }
  }

  function readImageCompressed(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (ev) => {
        const img = new Image();
        img.onload = () => {
          const maxDim = 960;
          let w = img.width;
          let h = img.height;
          if (w > maxDim || h > maxDim) {
            const ratio = Math.min(maxDim / w, maxDim / h);
            w = Math.round(w * ratio);
            h = Math.round(h * ratio);
          }
          const canvas = document.createElement("canvas");
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext("2d");
          ctx.drawImage(img, 0, 0, w, h);
          resolve(canvas.toDataURL("image/jpeg", 0.82));
        };
        img.onerror = () => resolve(ev.target.result);
        img.src = ev.target.result;
      };
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  }

  // Bootstrap & Wiring
  async function initApp() {
    const savedCust = loadLocal(STORAGE_KEYS.CUSTOMER, null);
    if (savedCust) {
      document.getElementById("cust-name").value = savedCust.name || "";
      document.getElementById("cust-phone").value = savedCust.phone || "";
    }

    document.body.addEventListener("click", (e) => {
      const navTrigger = e.target.closest("[data-nav]");
      if (navTrigger) {
        e.preventDefault();
        navigate(navTrigger.getAttribute("data-nav"));
      }
    });

    // Step 3 click in Journey Strip: open cart if items > 0, else open /pesanan
    document.getElementById("jstep-3").addEventListener("click", () => {
      if (state.cart.length > 0) openMobileSlip();
      else navigate("/pesanan");
    });

    window.addEventListener("popstate", () => renderRoute());

    document.getElementById("util-wifi-copy").addEventListener("click", () => {
      const pw = state.store?.wifiFore?.password || "Foreveryone";
      copyText(pw, `Sandi WiFi Fore (${pw}) berhasil disalin.`);
    });

    document.getElementById("util-share-store").addEventListener("click", () => {
      copyText(window.location.origin, "Tautan Jasdor by Gina berhasil disalin.");
    });

    document.getElementById("home-locate-btn").addEventListener("click", () => {
      requestUserLocation(() => navigate("/menu"));
    });

    document.getElementById("outlet-gps-btn").addEventListener("click", () => {
      requestUserLocation(() => renderOutletPage());
    });

    document.getElementById("outlet-only-open").addEventListener("change", async (e) => {
      state.onlyOpenOutlets = e.target.checked;
      await loadOutlets();
      renderOutletPage();
    });

    document.getElementById("hide-soldout-check").addEventListener("change", (e) => {
      state.hideSoldOutMenu = e.target.checked;
      renderMenuCatalogList();
    });

    document.getElementById("remove-unavailable-btn").addEventListener("click", () => {
      if (!state.quote || !state.quote.unavailableItems) return;
      const badIds = new Set(state.quote.unavailableItems.map((u) => u.productId));
      state.cart = state.cart.filter((c) => !badIds.has(c.productId));
      saveLocal(STORAGE_KEYS.CART, state.cart);
      refreshQuoteAndRenderSlip();
      if (window.location.pathname === "/menu") renderMenuCatalogList();
    });

    document.getElementById("outlet-load-more-btn").addEventListener("click", async () => {
      state.outletLimit = (state.outletLimit || 60) + 60;
      await loadOutlets();
      renderOutletPage();
    });

    // Drop any legacy manual outlet saved on this device (customers may only pick official outlets)
    if (state.selectedOutlet && (state.selectedOutlet.isManual || !String(state.selectedOutlet.id).startsWith("fore-official-") && !String(state.selectedOutlet.id).startsWith("out-custom-"))) {
      state.selectedOutlet = null;
      saveLocal(STORAGE_KEYS.OUTLET, null);
    }

    let outletDebounce = null;
    document.getElementById("outlet-search-input").addEventListener("input", (e) => {
      state.outletSearch = e.target.value;
      state.outletLimit = 60;
      clearTimeout(outletDebounce);
      outletDebounce = setTimeout(async () => {
        await loadOutlets();
        renderOutletPage();
      }, 180);
    });

    document.getElementById("menu-search-input").addEventListener("input", (e) => {
      state.menuSearch = e.target.value;
      renderMenuCatalogList();
    });
    document.getElementById("menu-clear-search").addEventListener("click", () => {
      state.menuSearch = "";
      document.getElementById("menu-search-input").value = "";
      renderMenuCatalogList();
    });

    document.getElementById("cust-modal-close").addEventListener("click", closeCustomizerModal);
    document.getElementById("customizer-modal").addEventListener("click", (e) => {
      if (e.target.id === "customizer-modal") closeCustomizerModal();
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        if (!document.getElementById("customizer-modal").hidden) {
          closeCustomizerModal();
        } else {
          closeMobileSlip();
        }
      }
    });
    document.getElementById("modal-qty-minus").addEventListener("click", () => {
      if (state.modalQty > 1) {
        state.modalQty -= 1;
        renderModalOptions();
      }
    });
    document.getElementById("modal-qty-plus").addEventListener("click", () => {
      state.modalQty = Math.min(20, state.modalQty + 1);
      renderModalOptions();
    });
    document.getElementById("modal-add-btn").addEventListener("click", addModalItemToCart);

    document.getElementById("apply-promo-btn").addEventListener("click", () => {
      state.promoCode = document.getElementById("promo-input").value.trim().toUpperCase();
      refreshQuoteAndRenderSlip();
    });
    document.getElementById("bag-checkbox").addEventListener("change", (e) => {
      state.useBag = e.target.checked;
      refreshQuoteAndRenderSlip();
    });
    document.getElementById("cancel-replace-btn").addEventListener("click", () => {
      state.replacesCode = "";
      saveLocal(STORAGE_KEYS.REPLACES, "");
      refreshQuoteAndRenderSlip();
    });
    document.getElementById("checkout-form").addEventListener("submit", handleCheckoutSubmit);

    document.getElementById("cust-phone").addEventListener("blur", async (e) => {
      const val = e.target.value.trim();
      const help = document.getElementById("stamp-status-help");
      if (val.length < 8) {
        help.textContent = "Dapat 1 stamp tiap cup selesai.";
        return;
      }
      try {
        const r = await fetch(`/api/stamps?phone=${encodeURIComponent(val)}`);
        const d = await r.json();
        if (d.ok) {
          help.textContent = `Stamp loyalitas nomor ini: ${d.stamps} / ${d.target} cup Fore.`;
        }
      } catch {
        // ignore
      }
    });

    document.getElementById("hdr-cart-btn").addEventListener("click", () => openMobileSlip());
    document.getElementById("mobile-cart-bar").addEventListener("click", () => openMobileSlip());
    document.getElementById("mobile-scroll-to-slip").addEventListener("click", (e) => {
      e.stopPropagation();
      openMobileSlip();
    });
    document.getElementById("close-mobile-slip-btn").addEventListener("click", closeMobileSlip);
    document.getElementById("mobile-slip-backdrop").addEventListener("click", closeMobileSlip);

    document.getElementById("tracker-search-form").addEventListener("submit", (e) => {
      e.preventDefault();
      let raw = document.getElementById("tracker-code-input").value.trim();
      const match = raw.match(/JBG-[A-Za-z0-9]+/i);
      const code = (match ? match[0] : raw).toUpperCase();
      if (code) navigate(`/pesanan/${code}`);
    });

    // Initial Bootstrap (outlet-aware!)
    const initOutletId = state.selectedOutlet && !state.selectedOutlet.isManual ? state.selectedOutlet.id : "";
    const bootRes = await fetch(`/api/bootstrap?outletId=${encodeURIComponent(initOutletId)}`);
    const boot = await bootRes.json();
    if (boot.ok) {
      state.store = boot.store;
      state.categories = boot.categories;
      state.profiles = boot.customizationProfiles;
      state.products = boot.products;
      state.catalogStats = boot.catalogStats || { total: 79, available: 79, soldOut: 0 };
      state.selectedOutletLive = boot.selectedOutletDetail || null;
      state.cities = boot.outletStats?.cities || [];
      state.openOutletsTotal = boot.outletStats?.openCount || 0;
      updateHeaderAndStoreChrome();
    }

    await loadOutlets();
    await refreshQuoteAndRenderSlip();
    renderRoute();

    window.JBGApp = {
      reloadBootstrap: async () => {
        const outId = state.selectedOutlet && !state.selectedOutlet.isManual ? state.selectedOutlet.id : "";
        const r = await fetch(`/api/bootstrap?outletId=${encodeURIComponent(outId)}`);
        const b = await r.json();
        if (b.ok) {
          state.store = b.store;
          state.products = b.products;
          state.catalogStats = b.catalogStats;
          state.selectedOutletLive = b.selectedOutletDetail;
          state.cities = b.outletStats?.cities || [];
          updateHeaderAndStoreChrome();
        }
        await loadOutlets();
      },
      readImageCompressed,
      formatRp,
      escapeHtml,
      showToast
    };
  }

  document.addEventListener("DOMContentLoaded", initApp);
})();
