(function () {
  "use strict";

  const root = document.getElementById("admin-root");
  const topbar = document.getElementById("adm-topbar");
  const modalRoot = document.getElementById("adm-modal-root");
  const toastEl = document.getElementById("adm-toast");
  const storePill = document.getElementById("adm-store-pill");
  const toggleStoreBtn = document.getElementById("adm-toggle-store-btn");
  const logoutBtn = document.getElementById("adm-logout-btn");

  const state = {
    authenticated: false,
    tab: "orders",
    data: null,
    outletQuery: "",
    outletCity: "",
    outletLimit: 60,
    productQuery: "",
    productCategory: "",
    orderFilter: "ALL",
  };

  let toastTimer = null;

  function showToast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove("show"), 2600);
  }

  function esc(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function rp(val) {
    return "Rp " + Number(val || 0).toLocaleString("id-ID");
  }

  async function api(path, opts = {}) {
    const res = await fetch(path, {
      credentials: "same-origin",
      headers: {
        "Content-Type": "application/json",
        ...(opts.headers || {}),
      },
      ...opts,
    });
    const json = await res.json().catch(() => ({}));
    if (res.status === 401) {
      state.authenticated = false;
      state.data = null;
      render();
      throw new Error(json.error || "Sesi berakhir. Silakan login kembali.");
    }
    if (!res.ok) {
      throw new Error(json.error || "Terjadi kesalahan pada server.");
    }
    return json;
  }

  async function loadSummary() {
    const data = await api("/api/backoffice/summary");
    state.authenticated = true;
    state.data = data;
    render();
  }

  function updateTopbar() {
    if (!state.authenticated || !state.data) {
      topbar.hidden = true;
      return;
    }
    topbar.hidden = false;
    const isOpen = state.data.config.isOpen !== false;
    storePill.textContent = isOpen ? "Toko Buka" : "Toko Tutup";
    storePill.className = "adm-pill " + (isOpen ? "open" : "closed");
    toggleStoreBtn.textContent = isOpen ? "Tutup Toko Sementara" : "Buka Toko Sekarang";
  }

  function renderLogin(errorMsg = "") {
    updateTopbar();
    root.innerHTML = `
      <div class="adm-login-wrap">
        <div style="margin-bottom:14px;">
          <span class="adm-badge">Akses Privat Admin</span>
        </div>
        <h2>Masuk Backoffice</h2>
        <p class="adm-muted" style="margin-top:0;margin-bottom:18px;">
          Halaman khusus pengelola. Masukkan kredensial Anda untuk melanjutkan.
        </p>
        ${errorMsg ? `<div class="adm-pill closed" style="display:block;border-radius:10px;padding:10px;margin-bottom:14px;">${esc(errorMsg)}</div>` : ""}
        <form id="adm-login-form" autocomplete="off">
          <div class="adm-field">
            <label for="adm-user">Username</label>
            <input class="adm-input" id="adm-user" name="username" autocomplete="off" required />
          </div>
          <div class="adm-field">
            <label for="adm-pass">Password</label>
            <input class="adm-input" id="adm-pass" name="password" type="password" autocomplete="new-password" required />
          </div>
          <button type="submit" class="adm-btn adm-btn-primary" style="width:100%;padding:11px;">Masuk ke Dashboard</button>
        </form>
      </div>
    `;

    document.getElementById("adm-login-form").addEventListener("submit", async (e) => {
      e.preventDefault();
      const username = document.getElementById("adm-user").value.trim();
      const password = document.getElementById("adm-pass").value;
      try {
        await fetch("/api/backoffice/login", {
          method: "POST",
          credentials: "same-origin",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ username, password }),
        }).then(async (r) => {
          const j = await r.json().catch(() => ({}));
          if (!r.ok) throw new Error(j.error || "Login gagal");
          return j;
        });
        showToast("Berhasil masuk ke Backoffice!");
        await loadSummary();
      } catch (err) {
        renderLogin(err.message);
      }
    });
  }

  function renderStats() {
    const s = state.data.stats;
    return `
      <div class="adm-stats">
        <div class="adm-stat">
          <div class="adm-stat-label">Total Pesanan</div>
          <div class="adm-stat-val">${s.totalOrders}</div>
        </div>
        <div class="adm-stat">
          <div class="adm-stat-label">Pesanan Aktif</div>
          <div class="adm-stat-val">${s.activeCount}</div>
        </div>
        <div class="adm-stat">
          <div class="adm-stat-label">Omzet Masuk</div>
          <div class="adm-stat-val">${rp(s.revenue)}</div>
        </div>
        <div class="adm-stat">
          <div class="adm-stat-label">Gerai Fore Aktif</div>
          <div class="adm-stat-val">${s.openOutlets} / ${s.totalOutlets}</div>
        </div>
        <div class="adm-stat">
          <div class="adm-stat-label">Total Menu</div>
          <div class="adm-stat-val">${s.totalProducts}</div>
        </div>
      </div>
    `;
  }

  function renderTabs() {
    const tabs = [
      { id: "orders", label: "Pesanan Masuk" },
      { id: "outlets", label: "Gerai & Stok (" + state.data.outlets.length + ")" },
      { id: "products", label: "Katalog Menu (" + state.data.products.length + ")" },
      { id: "settings", label: "Pengaturan, QRIS & Keamanan" },
    ];
    return `
      <div class="adm-tabs">
        ${tabs
          .map(
            (t) =>
              `<button type="button" class="adm-tab ${state.tab === t.id ? "active" : ""}" data-tab="${t.id}">${esc(t.label)}</button>`
          )
          .join("")}
      </div>
    `;
  }

  function renderOrdersTab() {
    const statusLabels = {
      baru: "Baru / Menunggu Bayar",
      diproses: "Sedang Dipesan di Fore",
      siap: "Siap Diambil",
      selesai: "Selesai",
      batal: "Dibatalkan",
    };
    const statuses = ["ALL", "baru", "diproses", "siap", "selesai", "batal"];
    const filtered = state.data.orders.filter((o) => state.orderFilter === "ALL" || o.status === state.orderFilter);

    return `
      <div class="adm-card">
        <div class="adm-card-head">
          <h3>Daftar Pesanan Pelanggan</h3>
          <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
            <select class="adm-select" id="adm-order-filter" style="width:auto;">
              ${statuses.map((s) => `<option value="${esc(s)}" ${state.orderFilter === s ? "selected" : ""}>${s === "ALL" ? "Semua Status" : esc(statusLabels[s] || s)}</option>`).join("")}
            </select>
            <button type="button" class="adm-btn adm-btn-sm" id="adm-refresh-orders">Muat Ulang</button>
          </div>
        </div>
        ${
          filtered.length === 0
            ? `<p class="adm-muted">Belum ada pesanan dengan filter ini.</p>`
            : `<div class="adm-table-wrap">
                <table class="adm-table">
                  <thead>
                    <tr>
                      <th>Kode & Waktu</th>
                      <th>Pelanggan & Gerai</th>
                      <th>Item Pesanan</th>
                      <th>Total & Pembayaran</th>
                      <th>Proses Fore & Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${filtered
                      .map((o) => {
                        const outletId = o.outlet?.id || o.outletId || "";
                        const outletName = o.outlet?.name || o.outletName || outletId;
                        const items = o.lines || o.items || [];
                        return `
                      <tr>
                        <td>
                          <strong>${esc(o.code)}</strong><br/>
                          <span class="adm-muted">${new Date(o.createdAt).toLocaleString("id-ID")}</span>
                        </td>
                        <td>
                          <strong>${esc(o.customerName || "-")}</strong><br/>
                          <span class="adm-muted">${esc(o.customerPhone || "-")}</span><br/>
                          <span class="adm-pill">${esc(outletName)}</span>
                        </td>
                        <td>
                          ${items
                            .map(
                              (it) => `
                            <div style="margin-bottom:6px;">
                              <strong>${it.qty}x ${esc(it.name)}</strong>
                              ${it.summary || it.optionsText ? `<div class="adm-muted">${esc(it.summary || it.optionsText)}</div>` : ""}
                              ${
                                it.productId && outletId
                                  ? `<button type="button" class="adm-btn adm-btn-sm" style="margin-top:3px;padding:2px 6px;font-size:11px;" data-mark-soldout="${esc(outletId)}::${esc(it.productId)}">Tandai Habis di Gerai Ini</button>`
                                  : ""
                              }
                            </div>
                          `
                            )
                            .join("")}
                        </td>
                        <td>
                          <strong>${rp(o.grandTotal ?? o.pricing?.total)}</strong><br/>
                          <span class="adm-muted">${o.proofImage ? "Bukti Bayar Terupload" : "QRIS / Transfer"}</span>
                          ${o.promoApplied ? `<br/><span class="adm-pill warn">Promo: ${esc(o.promoApplied)}</span>` : ""}
                        </td>
                        <td>
                          <div style="display:flex;flex-direction:column;gap:6px;min-width:210px;">
                            <select class="adm-select" data-order-status="${esc(o.code)}">
                              ${statuses
                                .filter((s) => s !== "ALL")
                                .map((s) => `<option value="${esc(s)}" ${o.status === s ? "selected" : ""}>${esc(statusLabels[s] || s)}</option>`)
                                .join("")}
                            </select>
                            <input class="adm-input" placeholder="Kode Ambil Fore (mis. F-102)" value="${esc(o.foreOrderCode || "")}" data-order-forecode="${esc(o.code)}" />
                            <input class="adm-input" placeholder="Nama Pickup Fore" value="${esc(o.forePickupName || "")}" data-order-pickup="${esc(o.code)}" />
                            <input class="adm-input" placeholder="Catatan admin..." value="${esc(o.adminNote || "")}" data-order-note="${esc(o.code)}" />
                            <button type="button" class="adm-btn adm-btn-blue adm-btn-sm" data-save-order="${esc(o.code)}">Simpan Update</button>
                          </div>
                        </td>
                      </tr>
                    `;
                      })
                      .join("")}
                  </tbody>
                </table>
              </div>`
        }
      </div>
    `;
  }

  function renderOutletsTab() {
    const cities = Array.from(new Set(state.data.outlets.map((o) => o.city).filter(Boolean))).sort();
    const q = state.outletQuery.trim().toLowerCase();
    const filtered = state.data.outlets.filter((o) => {
      if (state.outletCity && o.city !== state.outletCity) return false;
      if (!q) return true;
      return (
        (o.name || "").toLowerCase().includes(q) ||
        (o.city || "").toLowerCase().includes(q) ||
        (o.address || "").toLowerCase().includes(q)
      );
    });
    const visible = filtered.slice(0, state.outletLimit);

    return `
      <div class="adm-card">
        <div class="adm-card-head">
          <h3>Tambah Gerai Fore Baru (Khusus Admin)</h3>
        </div>
        <form id="adm-add-outlet-form" class="adm-grid-3">
          <div class="adm-field">
            <label>Nama Gerai *</label>
            <input class="adm-input" id="new-outlet-name" required placeholder="Fore Coffee — ..." />
          </div>
          <div class="adm-field">
            <label>Kota / Provinsi *</label>
            <input class="adm-input" id="new-outlet-city" required placeholder="Manado / Jakarta Selatan" />
          </div>
          <div class="adm-field">
            <label>Jam Buka - Tutup</label>
            <div style="display:flex;gap:6px;">
              <input class="adm-input" id="new-outlet-open" value="07:00" />
              <input class="adm-input" id="new-outlet-close" value="22:00" />
            </div>
          </div>
          <div class="adm-field">
            <label>Zona Waktu</label>
            <select class="adm-select" id="new-outlet-tz">
              <option value="WIB">WIB</option>
              <option value="WITA">WITA</option>
              <option value="WIT">WIT</option>
            </select>
          </div>
          <div class="adm-field" style="grid-column:span 2;">
            <label>Alamat Lengkap</label>
            <input class="adm-input" id="new-outlet-address" placeholder="Jl. ..." />
          </div>
          <div style="display:flex;align-items:flex-end;margin-bottom:14px;">
            <button type="submit" class="adm-btn adm-btn-primary">Tambah Gerai</button>
          </div>
        </form>
      </div>

      <div class="adm-card">
        <div class="adm-card-head">
          <h3>Daftar Gerai Resmi (${filtered.length} cocok)</h3>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <input class="adm-input" id="adm-outlet-search" style="width:220px;" placeholder="Cari gerai (mis. Tikala)..." value="${esc(state.outletQuery)}" />
            <select class="adm-select" id="adm-outlet-city" style="width:190px;">
              <option value="">Semua Kota/Provinsi</option>
              ${cities.map((c) => `<option value="${esc(c)}" ${state.outletCity === c ? "selected" : ""}>${esc(c)}</option>`).join("")}
            </select>
          </div>
        </div>
        <div class="adm-table-wrap">
          <table class="adm-table">
            <thead>
              <tr>
                <th>Gerai</th>
                <th>Kota</th>
                <th>Jam & Status</th>
                <th>Stok Menu & Aksi</th>
              </tr>
            </thead>
            <tbody>
              ${visible
                .map(
                  (o) => `
                <tr>
                  <td>
                    <strong>${esc(o.name)}</strong><br/>
                    <span class="adm-muted">${esc(o.address || "")}</span>
                  </td>
                  <td>${esc(o.city)}<br/><span class="adm-muted">${esc(o.tz || "WIB")}</span></td>
                  <td>
                    <span>${esc(o.open)} – ${esc(o.close)}</span><br/>
                    <select class="adm-select" style="margin-top:6px;width:auto;" data-outlet-mode="${esc(o.id)}">
                      <option value="auto" ${o.statusMode === "auto" ? "selected" : ""}>Otomatis (Jam)</option>
                      <option value="force_open" ${o.statusMode === "force_open" ? "selected" : ""}>Paksa Buka</option>
                      <option value="force_closed" ${o.statusMode === "force_closed" ? "selected" : ""}>Paksa Tutup</option>
                    </select>
                  </td>
                  <td>
                    <div style="display:flex;gap:6px;flex-wrap:wrap;">
                      <button type="button" class="adm-btn adm-btn-blue adm-btn-sm" data-manage-stock="${esc(o.id)}">Kelola Stok Menu</button>
                      <button type="button" class="adm-btn adm-btn-danger adm-btn-sm" data-delete-outlet="${esc(o.id)}">Hapus</button>
                    </div>
                  </td>
                </tr>
              `
                )
                .join("")}
            </tbody>
          </table>
        </div>
        ${
          filtered.length > visible.length
            ? `<div style="text-align:center;margin-top:14px;">
                <button type="button" class="adm-btn" id="adm-load-more-outlets">Tampilkan Lebih Banyak (${filtered.length - visible.length} lagi)</button>
              </div>`
            : ""
        }
      </div>
    `;
  }

  function renderProductsTab() {
    const q = state.productQuery.trim().toLowerCase();
    const cats = state.data.categories || [];
    const filtered = state.data.products.filter((p) => {
      if (state.productCategory && p.category !== state.productCategory) return false;
      if (!q) return true;
      return (p.name || "").toLowerCase().includes(q) || (p.category || "").toLowerCase().includes(q);
    });

    return `
      <div class="adm-grid-2">
        <div class="adm-card">
          <div class="adm-card-head">
            <h3>Tambah Produk Baru</h3>
          </div>
          <form id="adm-add-product-form">
            <div class="adm-grid-2">
              <div class="adm-field">
                <label>Nama Produk *</label>
                <input class="adm-input" id="new-prod-name" required placeholder="Iced Butterscotch Latte" />
              </div>
              <div class="adm-field">
                <label>Kategori *</label>
                <select class="adm-select" id="new-prod-cat">
                  ${cats.map((c) => `<option value="${esc(c.id)}">${esc(c.label || c.id)}</option>`).join("")}
                </select>
              </div>
              <div class="adm-field">
                <label>Harga Jual Jasdor (Rp) *</label>
                <input class="adm-input" type="number" id="new-prod-price" required min="1000" value="25000" />
              </div>
              <div class="adm-field">
                <label>Harga Asli / Coret (Rp)</label>
                <input class="adm-input" type="number" id="new-prod-orig" min="0" value="32000" />
              </div>
              <div class="adm-field">
                <label>Badge (opsional)</label>
                <input class="adm-input" id="new-prod-badge" placeholder="Best Seller / Baru" />
              </div>
              <div class="adm-field">
                <label>URL Gambar Custom (opsional)</label>
                <input class="adm-input" id="new-prod-img" placeholder="https://..." />
              </div>
            </div>
            <div class="adm-field">
              <label>Deskripsi</label>
              <input class="adm-input" id="new-prod-desc" placeholder="Deskripsi singkat minuman..." />
            </div>
            <button type="submit" class="adm-btn adm-btn-primary">Tambah ke Katalog</button>
          </form>
        </div>

        <div class="adm-card">
          <div class="adm-card-head">
            <h3>Diskon Massal Harga Jual</h3>
          </div>
          <p class="adm-muted">Ubah harga jual semua menu secara otomatis berdasarkan persentase diskon dari harga asli.</p>
          <form id="adm-bulk-discount-form" style="display:flex;gap:8px;align-items:flex-end;">
            <div class="adm-field" style="flex:1;margin-bottom:0;">
              <label>Diskon (%)</label>
              <input class="adm-input" type="number" id="adm-bulk-pct" min="0" max="80" value="20" />
            </div>
            <button type="submit" class="adm-btn adm-btn-blue">Terapkan ke Semua</button>
          </form>
        </div>
      </div>

      <div class="adm-card">
        <div class="adm-card-head">
          <h3>Daftar Menu (${filtered.length})</h3>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <input class="adm-input" id="adm-prod-search" style="width:210px;" placeholder="Cari menu..." value="${esc(state.productQuery)}" />
            <select class="adm-select" id="adm-prod-cat" style="width:180px;">
              <option value="">Semua Kategori</option>
              ${cats.map((c) => `<option value="${esc(c.id)}" ${state.productCategory === c.id ? "selected" : ""}>${esc(c.label || c.id)}</option>`).join("")}
            </select>
          </div>
        </div>
        <div class="adm-table-wrap">
          <table class="adm-table">
            <thead>
              <tr>
                <th>Menu</th>
                <th>Kategori</th>
                <th>Harga Jual & Asli</th>
                <th>Status & Badge</th>
                <th>Aksi</th>
              </tr>
            </thead>
            <tbody>
              ${filtered
                .map(
                  (p) => `
                <tr>
                  <td>
                    <div style="display:flex;gap:10px;align-items:center;">
                      ${p.customImage || p.image ? `<img class="adm-thumb" src="${esc(p.customImage || p.image)}" alt="" />` : ""}
                      <div>
                        <input class="adm-input" style="min-width:170px;" value="${esc(p.name)}" data-prod-name="${esc(p.id)}" />
                      </div>
                    </div>
                  </td>
                  <td><span class="adm-pill">${esc(p.category)}</span></td>
                  <td>
                    <div style="display:flex;gap:6px;">
                      <input class="adm-input" type="number" style="width:100px;" value="${p.price}" data-prod-price="${esc(p.id)}" />
                      <input class="adm-input" type="number" style="width:100px;" value="${p.origPrice || p.price}" data-prod-orig="${esc(p.id)}" />
                    </div>
                  </td>
                  <td>
                    <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">
                      <select class="adm-select" style="width:auto;" data-prod-avail="${esc(p.id)}">
                        <option value="1" ${p.available !== false ? "selected" : ""}>Tersedia</option>
                        <option value="0" ${p.available === false ? "selected" : ""}>Habis Global</option>
                      </select>
                      <input class="adm-input" style="width:110px;" placeholder="Badge" value="${esc(p.badge || "")}" data-prod-badge="${esc(p.id)}" />
                    </div>
                  </td>
                  <td>
                    <div style="display:flex;gap:6px;">
                      <button type="button" class="adm-btn adm-btn-ok adm-btn-sm" data-save-prod="${esc(p.id)}">Simpan</button>
                      <button type="button" class="adm-btn adm-btn-danger adm-btn-sm" data-delete-prod="${esc(p.id)}">Hapus</button>
                    </div>
                  </td>
                </tr>
              `
                )
                .join("")}
            </tbody>
          </table>
        </div>
      </div>
    `;
  }

  function renderSettingsTab() {
    const c = state.data.config || {};
    const pay = c.paymentInfo || {};
    const promos = c.promos || [];
    const wifi = c.wifiFore || {};

    return `
      <form id="adm-settings-form">
        <div class="adm-grid-2">
          <div class="adm-card">
            <div class="adm-card-head"><h3>Identitas Toko & WhatsApp</h3></div>
            <div class="adm-field">
              <label>Nama Toko</label>
              <input class="adm-input" id="cfg-storeName" value="${esc(c.storeName || "")}" />
            </div>
            <div class="adm-field">
              <label>Tagline</label>
              <input class="adm-input" id="cfg-tagline" value="${esc(c.tagline || "")}" />
            </div>
            <div class="adm-field">
              <label>Nomor WhatsApp Admin (628...)</label>
              <input class="adm-input" id="cfg-wa" value="${esc(c.whatsappNumber || "")}" />
            </div>
            <div class="adm-field">
              <label>Link Saluran WhatsApp</label>
              <input class="adm-input" id="cfg-wa-chan" value="${esc(c.whatsappChannelUrl || "")}" />
            </div>
            <div class="adm-field">
              <label>Biaya Kantong / Packing (Rp)</label>
              <input class="adm-input" type="number" id="cfg-bagFee" value="${Number(c.bagFee || 0)}" />
            </div>
            <div class="adm-field">
              <label>Alasan Tutup (jika toko ditutup)</label>
              <input class="adm-input" id="cfg-closedReason" value="${esc(c.closedReason || "")}" />
            </div>
            <div class="adm-field">
              <label>Catatan Pickup Default</label>
              <input class="adm-input" id="cfg-pickupNote" value="${esc(c.pickupNote || "")}" />
            </div>
          </div>

          <div class="adm-card">
            <div class="adm-card-head"><h3>Pembayaran & QRIS</h3></div>
            <div class="adm-field">
              <label>Nama Merchant QRIS</label>
              <input class="adm-input" id="cfg-qrisName" value="${esc(pay.qrisMerchantName || "")}" />
            </div>
            <div class="adm-field">
              <label>Upload Gambar QRIS (JPG/PNG)</label>
              <input class="adm-input" type="file" id="cfg-qris-file" accept="image/*" />
              <input type="hidden" id="cfg-qrisData" value="${esc(pay.qrisImageData || "")}" />
              ${pay.qrisImageData ? `<img id="cfg-qris-preview" class="adm-qris-preview" src="${esc(pay.qrisImageData)}" alt="Preview QRIS" />` : `<img id="cfg-qris-preview" class="adm-qris-preview" style="display:none;" alt="Preview QRIS" />`}
            </div>
            <div class="adm-grid-2">
              <div class="adm-field">
                <label>Bank Transfer</label>
                <input class="adm-input" id="cfg-bankName" value="${esc(pay.bankName || "")}" />
              </div>
              <div class="adm-field">
                <label>No. Rekening</label>
                <input class="adm-input" id="cfg-bankAcc" value="${esc(pay.bankAccount || "")}" />
              </div>
            </div>
            <div class="adm-field">
              <label>Atas Nama Rekening</label>
              <input class="adm-input" id="cfg-bankHolder" value="${esc(pay.bankHolder || "")}" />
            </div>
            <div class="adm-grid-2">
              <div class="adm-field">
                <label>DANA / GoPay / OVO</label>
                <input class="adm-input" id="cfg-ewallet" value="${esc(pay.ewalletNumber || "")}" />
              </div>
              <div class="adm-field">
                <label>Wi-Fi Fore (SSID / Pass)</label>
                <input class="adm-input" id="cfg-wifi" value="${esc((wifi.ssid || "") + " / " + (wifi.password || ""))}" />
              </div>
            </div>
          </div>
        </div>

        <div class="adm-grid-2">
          <div class="adm-card">
            <div class="adm-card-head"><h3>Kode Promo / Voucher (JSON)</h3></div>
            <p class="adm-muted">Format: <code>[{"code":"GINA10","type":"percent","value":10,"minSubtotal":30000,"active":true}]</code></p>
            <textarea class="adm-textarea" id="cfg-promos" rows="5">${esc(JSON.stringify(promos, null, 2))}</textarea>
          </div>

          <div class="adm-card">
            <div class="adm-card-head"><h3>Keamanan & URL Rahasia Admin</h3></div>
            <div class="adm-field">
              <label>Slug URL Admin Rahasia (saat ini: /${esc(c.adminSecretSlug || "dapur-gina")})</label>
              <input class="adm-input" id="cfg-slug" value="${esc(c.adminSecretSlug || "dapur-gina")}" />
            </div>
            <div class="adm-field">
              <label>Username Admin Baru (kosongkan jika tetap)</label>
              <input class="adm-input" id="cfg-newUser" autocomplete="off" />
            </div>
            <div class="adm-field">
              <label>Password Baru (kosongkan jika tetap)</label>
              <input class="adm-input" type="password" id="cfg-newPass" autocomplete="new-password" />
            </div>
          </div>
        </div>

        <button type="submit" class="adm-btn adm-btn-primary" style="padding:12px 20px;font-size:15px;">Simpan Semua Pengaturan</button>
      </form>
    `;
  }

  async function openOutletStockModal(outletId) {
    try {
      const res = await api(`/api/backoffice/outlet-stock/${encodeURIComponent(outletId)}`);
      const renderModal = (filterText = "") => {
        const q = filterText.trim().toLowerCase();
        const items = res.items.filter((it) => !q || it.name.toLowerCase().includes(q) || it.category.toLowerCase().includes(q));
        modalRoot.innerHTML = `
          <div class="adm-modal-backdrop" id="adm-stock-backdrop">
            <div class="adm-modal">
              <div class="adm-card-head">
                <div>
                  <h3>Stok Menu — ${esc(res.outlet.name)}</h3>
                  <span class="adm-muted">${esc(res.outlet.city)}</span>
                </div>
                <div style="display:flex;gap:8px;">
                  <button type="button" class="adm-btn adm-btn-sm" id="adm-reset-stock-btn">Reset Semua "Habis Hari Ini"</button>
                  <button type="button" class="adm-btn adm-btn-danger adm-btn-sm" id="adm-close-stock-btn">Tutup</button>
                </div>
              </div>
              <div class="adm-field">
                <input class="adm-input" id="adm-stock-search" placeholder="Cari menu di gerai ini..." value="${esc(filterText)}" />
              </div>
              <div class="adm-table-wrap">
                <table class="adm-table">
                  <thead>
                    <tr>
                      <th>Menu</th>
                      <th>Kategori</th>
                      <th>Status di Gerai Ini</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${items
                      .map(
                        (it) => `
                      <tr>
                        <td><strong>${esc(it.name)}</strong><br/><span class="adm-muted">${rp(it.price)}</span></td>
                        <td><span class="adm-pill">${esc(it.category)}</span></td>
                        <td>
                          <select class="adm-select" data-stock-prod="${esc(it.id)}">
                            <option value="available" ${it.outletState === "available" ? "selected" : ""}>Tersedia</option>
                            <option value="sold_out_today" ${it.outletState === "sold_out_today" ? "selected" : ""}>Habis Hari Ini</option>
                            <option value="excluded" ${it.outletState === "excluded" ? "selected" : ""}>Tidak Dijual di Gerai Ini</option>
                          </select>
                        </td>
                      </tr>
                    `
                      )
                      .join("")}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        `;

        document.getElementById("adm-close-stock-btn").onclick = () => (modalRoot.innerHTML = "");
        document.getElementById("adm-stock-backdrop").onclick = (e) => {
          if (e.target.id === "adm-stock-backdrop") modalRoot.innerHTML = "";
        };
        document.getElementById("adm-stock-search").oninput = (e) => renderModal(e.target.value);
        document.getElementById("adm-reset-stock-btn").onclick = async () => {
          await api(`/api/backoffice/outlet-stock/${encodeURIComponent(outletId)}`, {
            method: "PATCH",
            body: JSON.stringify({ resetToday: true }),
          });
          showToast("Stok 'Habis Hari Ini' direset!");
          openOutletStockModal(outletId);
        };
        modalRoot.querySelectorAll("[data-stock-prod]").forEach((sel) => {
          sel.onchange = async () => {
            const productId = sel.getAttribute("data-stock-prod");
            const outletState = sel.value;
            await api(`/api/backoffice/outlet-stock/${encodeURIComponent(outletId)}`, {
              method: "PATCH",
              body: JSON.stringify({ productId, outletState }),
            });
            const found = res.items.find((x) => x.id === productId);
            if (found) found.outletState = outletState;
            showToast("Status stok diperbarui!");
          };
        });
      };
      renderModal();
    } catch (err) {
      showToast(err.message);
    }
  }

  function bindTabEvents() {
    root.querySelectorAll("[data-tab]").forEach((btn) => {
      btn.onclick = () => {
        state.tab = btn.getAttribute("data-tab");
        render();
      };
    });

    if (state.tab === "orders") {
      const filterEl = document.getElementById("adm-order-filter");
      if (filterEl) {
        filterEl.onchange = () => {
          state.orderFilter = filterEl.value;
          render();
        };
      }
      const refreshEl = document.getElementById("adm-refresh-orders");
      if (refreshEl) refreshEl.onclick = () => loadSummary();

      root.querySelectorAll("[data-save-order]").forEach((btn) => {
        btn.onclick = async () => {
          const code = btn.getAttribute("data-save-order");
          const status = root.querySelector(`[data-order-status="${code}"]`).value;
          const foreOrderCode = root.querySelector(`[data-order-forecode="${code}"]`).value.trim();
          const forePickupName = root.querySelector(`[data-order-pickup="${code}"]`).value.trim();
          const adminNote = root.querySelector(`[data-order-note="${code}"]`).value.trim();
          try {
            await api(`/api/backoffice/orders/${encodeURIComponent(code)}`, {
              method: "PATCH",
              body: JSON.stringify({ status, foreOrderCode, forePickupName, adminNote }),
            });
            showToast("Pesanan " + code + " diperbarui!");
            await loadSummary();
          } catch (err) {
            showToast(err.message);
          }
        };
      });

      root.querySelectorAll("[data-mark-soldout]").forEach((btn) => {
        btn.onclick = async () => {
          const [outletId, productId] = btn.getAttribute("data-mark-soldout").split("::");
          try {
            await api(`/api/backoffice/outlet-stock/${encodeURIComponent(outletId)}`, {
              method: "PATCH",
              body: JSON.stringify({ productId, outletState: "sold_out_today" }),
            });
            showToast("Menu ditandai Habis Hari Ini di gerai tersebut!");
          } catch (err) {
            showToast(err.message);
          }
        };
      });
    }

    if (state.tab === "outlets") {
      const addForm = document.getElementById("adm-add-outlet-form");
      if (addForm) {
        addForm.onsubmit = async (e) => {
          e.preventDefault();
          try {
            await api("/api/backoffice/outlets", {
              method: "POST",
              body: JSON.stringify({
                name: document.getElementById("new-outlet-name").value.trim(),
                city: document.getElementById("new-outlet-city").value.trim(),
                open: document.getElementById("new-outlet-open").value.trim(),
                close: document.getElementById("new-outlet-close").value.trim(),
                tz: document.getElementById("new-outlet-tz").value,
                address: document.getElementById("new-outlet-address").value.trim(),
              }),
            });
            showToast("Gerai baru ditambahkan!");
            await loadSummary();
          } catch (err) {
            showToast(err.message);
          }
        };
      }

      const searchEl = document.getElementById("adm-outlet-search");
      if (searchEl) {
        searchEl.oninput = () => {
          state.outletQuery = searchEl.value;
          state.outletLimit = 60;
          render();
          const el = document.getElementById("adm-outlet-search");
          if (el) {
            el.focus();
            el.setSelectionRange(el.value.length, el.value.length);
          }
        };
      }
      const cityEl = document.getElementById("adm-outlet-city");
      if (cityEl) {
        cityEl.onchange = () => {
          state.outletCity = cityEl.value;
          state.outletLimit = 60;
          render();
        };
      }
      const loadMoreEl = document.getElementById("adm-load-more-outlets");
      if (loadMoreEl) {
        loadMoreEl.onclick = () => {
          state.outletLimit += 60;
          render();
        };
      }
      root.querySelectorAll("[data-outlet-mode]").forEach((sel) => {
        sel.onchange = async () => {
          const id = sel.getAttribute("data-outlet-mode");
          try {
            await api(`/api/backoffice/outlets/${encodeURIComponent(id)}`, {
              method: "PATCH",
              body: JSON.stringify({ statusMode: sel.value }),
            });
            showToast("Status gerai diperbarui!");
            await loadSummary();
          } catch (err) {
            showToast(err.message);
          }
        };
      });
      root.querySelectorAll("[data-manage-stock]").forEach((btn) => {
        btn.onclick = () => openOutletStockModal(btn.getAttribute("data-manage-stock"));
      });
      root.querySelectorAll("[data-delete-outlet]").forEach((btn) => {
        btn.onclick = async () => {
          if (!confirm("Hapus gerai ini?")) return;
          const id = btn.getAttribute("data-delete-outlet");
          try {
            await api(`/api/backoffice/outlets/${encodeURIComponent(id)}`, { method: "DELETE" });
            showToast("Gerai dihapus!");
            await loadSummary();
          } catch (err) {
            showToast(err.message);
          }
        };
      });
    }

    if (state.tab === "products") {
      const addProd = document.getElementById("adm-add-product-form");
      if (addProd) {
        addProd.onsubmit = async (e) => {
          e.preventDefault();
          try {
            await api("/api/backoffice/products", {
              method: "POST",
              body: JSON.stringify({
                name: document.getElementById("new-prod-name").value.trim(),
                category: document.getElementById("new-prod-cat").value,
                price: Number(document.getElementById("new-prod-price").value),
                origPrice: Number(document.getElementById("new-prod-orig").value),
                badge: document.getElementById("new-prod-badge").value.trim(),
                customImage: document.getElementById("new-prod-img").value.trim(),
                description: document.getElementById("new-prod-desc").value.trim(),
              }),
            });
            showToast("Produk baru ditambahkan!");
            await loadSummary();
          } catch (err) {
            showToast(err.message);
          }
        };
      }
      const bulkForm = document.getElementById("adm-bulk-discount-form");
      if (bulkForm) {
        bulkForm.onsubmit = async (e) => {
          e.preventDefault();
          try {
            await api("/api/backoffice/bulk-discount", {
              method: "POST",
              body: JSON.stringify({ percent: Number(document.getElementById("adm-bulk-pct").value) }),
            });
            showToast("Diskon massal diterapkan!");
            await loadSummary();
          } catch (err) {
            showToast(err.message);
          }
        };
      }
      const ps = document.getElementById("adm-prod-search");
      if (ps) {
        ps.oninput = () => {
          state.productQuery = ps.value;
          render();
          const el = document.getElementById("adm-prod-search");
          if (el) {
            el.focus();
            el.setSelectionRange(el.value.length, el.value.length);
          }
        };
      }
      const pc = document.getElementById("adm-prod-cat");
      if (pc) {
        pc.onchange = () => {
          state.productCategory = pc.value;
          render();
        };
      }
      root.querySelectorAll("[data-save-prod]").forEach((btn) => {
        btn.onclick = async () => {
          const id = btn.getAttribute("data-save-prod");
          const payload = {
            name: root.querySelector(`[data-prod-name="${id}"]`).value.trim(),
            price: Number(root.querySelector(`[data-prod-price="${id}"]`).value),
            origPrice: Number(root.querySelector(`[data-prod-orig="${id}"]`).value),
            available: root.querySelector(`[data-prod-avail="${id}"]`).value === "1",
            badge: root.querySelector(`[data-prod-badge="${id}"]`).value.trim(),
          };
          try {
            await api(`/api/backoffice/products/${encodeURIComponent(id)}`, {
              method: "PATCH",
              body: JSON.stringify(payload),
            });
            showToast("Menu diperbarui!");
            await loadSummary();
          } catch (err) {
            showToast(err.message);
          }
        };
      });
      root.querySelectorAll("[data-delete-prod]").forEach((btn) => {
        btn.onclick = async () => {
          if (!confirm("Hapus produk ini?")) return;
          const id = btn.getAttribute("data-delete-prod");
          try {
            await api(`/api/backoffice/products/${encodeURIComponent(id)}`, { method: "DELETE" });
            showToast("Produk dihapus!");
            await loadSummary();
          } catch (err) {
            showToast(err.message);
          }
        };
      });
    }

    if (state.tab === "settings") {
      const qrisFile = document.getElementById("cfg-qris-file");
      if (qrisFile) {
        qrisFile.onchange = () => {
          const file = qrisFile.files && qrisFile.files[0];
          if (!file) return;
          const reader = new FileReader();
          reader.onload = () => {
            document.getElementById("cfg-qrisData").value = reader.result;
            const prev = document.getElementById("cfg-qris-preview");
            prev.src = reader.result;
            prev.style.display = "block";
          };
          reader.readAsDataURL(file);
        };
      }
      const settingsForm = document.getElementById("adm-settings-form");
      if (settingsForm) {
        settingsForm.onsubmit = async (e) => {
          e.preventDefault();
          try {
            let promos = [];
            try {
              promos = JSON.parse(document.getElementById("cfg-promos").value || "[]");
            } catch {
              throw new Error("Format JSON Kode Promo tidak valid.");
            }
            const wifiParts = (document.getElementById("cfg-wifi").value || "").split("/");
            const oldSlug = state.data.config.adminSecretSlug || "dapur-gina";
            const newSlug = document.getElementById("cfg-slug").value.trim().replace(/^\/+|\/+$/g, "");
            const payload = {
              storeName: document.getElementById("cfg-storeName").value.trim(),
              tagline: document.getElementById("cfg-tagline").value.trim(),
              whatsappNumber: document.getElementById("cfg-wa").value.trim(),
              whatsappChannelUrl: document.getElementById("cfg-wa-chan").value.trim(),
              bagFee: Number(document.getElementById("cfg-bagFee").value || 0),
              closedReason: document.getElementById("cfg-closedReason").value.trim(),
              pickupNote: document.getElementById("cfg-pickupNote").value.trim(),
              promos,
              paymentInfo: {
                qrisMerchantName: document.getElementById("cfg-qrisName").value.trim(),
                qrisImageData: document.getElementById("cfg-qrisData").value,
                bankName: document.getElementById("cfg-bankName").value.trim(),
                bankAccount: document.getElementById("cfg-bankAcc").value.trim(),
                bankHolder: document.getElementById("cfg-bankHolder").value.trim(),
                ewalletNumber: document.getElementById("cfg-ewallet").value.trim(),
              },
              wifiFore: {
                ssid: (wifiParts[0] || "").trim(),
                password: (wifiParts[1] || "").trim(),
              },
            };
            const newUser = document.getElementById("cfg-newUser").value.trim();
            const newPass = document.getElementById("cfg-newPass").value;
            if (newUser) payload.newUsername = newUser;
            if (newPass) payload.newPassword = newPass;
            if (newSlug && newSlug !== oldSlug) payload.adminSecretSlug = newSlug;

            await api("/api/backoffice/config", {
              method: "PATCH",
              body: JSON.stringify(payload),
            });
            showToast("Semua pengaturan tersimpan!");
            if (newSlug && newSlug !== oldSlug) {
              window.location.href = "/" + newSlug;
              return;
            }
            await loadSummary();
          } catch (err) {
            showToast(err.message);
          }
        };
      }
    }
  }

  function render() {
    if (!state.authenticated || !state.data) {
      renderLogin();
      return;
    }
    updateTopbar();
    let tabBody = "";
    if (state.tab === "orders") tabBody = renderOrdersTab();
    else if (state.tab === "outlets") tabBody = renderOutletsTab();
    else if (state.tab === "products") tabBody = renderProductsTab();
    else if (state.tab === "settings") tabBody = renderSettingsTab();

    root.innerHTML = renderStats() + renderTabs() + tabBody;
    bindTabEvents();
  }

  toggleStoreBtn.onclick = async () => {
    if (!state.data) return;
    try {
      const nextOpen = !(state.data.config.isOpen !== false);
      await api("/api/backoffice/config", {
        method: "PATCH",
        body: JSON.stringify({ isOpen: nextOpen }),
      });
      showToast(nextOpen ? "Toko dibuka!" : "Toko ditutup sementara!");
      await loadSummary();
    } catch (err) {
      showToast(err.message);
    }
  };

  logoutBtn.onclick = async () => {
    await fetch("/api/backoffice/logout", { method: "POST", credentials: "same-origin" }).catch(() => {});
    state.authenticated = false;
    state.data = null;
    renderLogin("Anda telah keluar dari Backoffice.");
  };

  loadSummary().catch(() => renderLogin());
})();
