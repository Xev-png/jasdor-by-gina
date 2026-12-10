const http = require("node:http");
const fs = require("node:fs");
const fsp = require("node:fs/promises");
const path = require("node:path");
const crypto = require("node:crypto");
const {
  FORE_CATEGORIES,
  FORE_PRODUCTS,
  CUSTOMIZATION_PROFILES,
  FORE_OUTLETS,
  DEFAULT_STORE_CONFIG
} = require("./data/fore-seed");

const PORT = Number(process.env.PORT) || 3456;
const HOST = process.env.HOST || "0.0.0.0";
const PUBLIC_DIR = path.join(__dirname, "public");
const PRIVATE_DIR = path.join(__dirname, "private");
const DATA_DIR = process.env.DATA_DIR
  ? path.resolve(process.env.DATA_DIR)
  : path.join(__dirname, "data");
const DB_PATH = process.env.DB_PATH
  ? path.resolve(process.env.DB_PATH)
  : path.join(DATA_DIR, "db.json");

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".ico": "image/x-icon"
};

// Active admin sessions & brute-force rate limiter
const adminSessions = new Map();
const loginAttempts = new Map(); // ip -> { count, lockUntil }

function hashPassword(pw) {
  return crypto.createHash("sha256").update("jasdor_gina_salt_v2:" + String(pw)).digest("hex");
}

function createInitialOutletStock() {
  // Airport & rest-area express kiosks naturally exclude Greeting Card (78 vs 79 items)
  const stock = {};
  for (const o of FORE_OUTLETS) {
    if (/bandara|soekarno|boarding|terminal|rest area/i.test(o.name)) {
      stock[o.id] = { excluded: ["fore-2001"], soldOutDates: {} };
    }
  }
  return stock;
}

function loadInitialPaymentSeed() {
  try {
    const seedFile = path.join(__dirname, "data", "initial-payment.json");
    if (fs.existsSync(seedFile)) {
      return JSON.parse(fs.readFileSync(seedFile, "utf8"));
    }
  } catch {
    // ignore invalid optional seed
  }
  return null;
}

function createInitialDb() {
  const baseConfig = structuredClone(DEFAULT_STORE_CONFIG);
  const paySeed = loadInitialPaymentSeed();
  if (paySeed) {
    if (paySeed.storeName) baseConfig.storeName = paySeed.storeName;
    if (paySeed.tagline) baseConfig.tagline = paySeed.tagline;
    if (paySeed.whatsappNumber) baseConfig.whatsappNumber = paySeed.whatsappNumber;
    if (paySeed.whatsappChannelUrl) baseConfig.whatsappChannelUrl = paySeed.whatsappChannelUrl;
    if (typeof paySeed.bagFee === "number") baseConfig.bagFee = paySeed.bagFee;
    if (Array.isArray(paySeed.promos)) baseConfig.promos = paySeed.promos;
    if (paySeed.wifiFore) baseConfig.wifiFore = { ...baseConfig.wifiFore, ...paySeed.wifiFore };
    if (paySeed.paymentInfo) baseConfig.paymentInfo = { ...baseConfig.paymentInfo, ...paySeed.paymentInfo };
  }
  return {
    outletsVersion: "official-423-v1",
    priceSyncVersion: "menu-prices-2026-12-v2",
    credentialsVersion: "nina2005-v1",
    config: {
      ...baseConfig,
      adminSecretSlug: process.env.ADMIN_SLUG || "dapur-gina"
    },
    adminUsername: (process.env.ADMIN_USER || "nina2005").toLowerCase(),
    adminPasswordHash: hashPassword(process.env.ADMIN_PASSWORD || "14nina05"),
    products: FORE_PRODUCTS.map((p) => ({
      ...p,
      available: true,
      customImage: ""
    })),
    outlets: FORE_OUTLETS.map((o) => ({
      ...o,
      statusMode: o.statusMode || "auto"
    })),
    outletStock: createInitialOutletStock(),
    orders: [],
    stamps: {},
    dailyCounter: {
      date: new Date().toISOString().slice(0, 10),
      seq: 0
    }
  };
}

let db = null;
let saveQueue = Promise.resolve();

async function initDb() {
  await fsp.mkdir(DATA_DIR, { recursive: true });
  try {
    const raw = await fsp.readFile(DB_PATH, "utf8");
    db = JSON.parse(raw);
    let dirty = false;

    if (!db.config) {
      db.config = structuredClone(DEFAULT_STORE_CONFIG);
      dirty = true;
    }
    if (!db.config.adminSecretSlug) {
      db.config.adminSecretSlug = process.env.ADMIN_SLUG || "dapur-gina";
      dirty = true;
    }
    if (db.credentialsVersion !== "nina2005-v1") {
      db.adminUsername = (process.env.ADMIN_USER || "nina2005").toLowerCase();
      db.adminPasswordHash = hashPassword(process.env.ADMIN_PASSWORD || "14nina05");
      db.passwordHashV2 = true;
      db.credentialsVersion = "nina2005-v1";
      dirty = true;
    }

    if (!Array.isArray(db.products) || db.products.length === 0) {
      db.products = FORE_PRODUCTS.map((p) => ({ ...p, available: true, customImage: "" }));
      db.priceSyncVersion = "menu-prices-2026-12-v2";
      dirty = true;
    } else if (db.priceSyncVersion !== "menu-prices-2026-12-v2") {
      const seedPriceMap = new Map(FORE_PRODUCTS.map((p) => [p.id, p.price]));
      for (const prod of db.products) {
        if (seedPriceMap.has(prod.id)) {
          prod.price = seedPriceMap.get(prod.id);
        }
      }
      db.priceSyncVersion = "menu-prices-2026-12-v2";
      dirty = true;
    }

    // Force upgrade to 100% official 423 Fore outlets, purging all old non-official out-* entries
    if (db.outletsVersion !== "official-423-v1" || !Array.isArray(db.outlets) || db.outlets.length < 400) {
      const customAdded = Array.isArray(db.outlets)
        ? db.outlets.filter((o) => String(o.id || "").startsWith("out-custom-"))
        : [];
      db.outlets = [
        ...customAdded,
        ...FORE_OUTLETS.map((o) => ({ ...o, statusMode: "auto" }))
      ];
      db.outletStock = {
        ...createInitialOutletStock(),
        ...(db.outletStock || {})
      };
      db.outletsVersion = "official-423-v1";
      dirty = true;
    }

    if (!db.outletStock || typeof db.outletStock !== "object") {
      db.outletStock = createInitialOutletStock();
      dirty = true;
    }
    if (!Array.isArray(db.orders)) db.orders = [];
    if (!db.stamps) db.stamps = {};
    if (!db.dailyCounter) {
      db.dailyCounter = { date: new Date().toISOString().slice(0, 10), seq: 0 };
    }
    if (dirty) await persistDb();
  } catch {
    db = createInitialDb();
    db.passwordHashV2 = true;
    await persistDb();
  }
}

function persistDb() {
  saveQueue = saveQueue
    .then(async () => {
      const tmp = DB_PATH + ".tmp";
      await fsp.writeFile(tmp, JSON.stringify(db, null, 2), "utf8");
      await fsp.rename(tmp, DB_PATH);
    })
    .catch((err) => {
      console.error("Failed saving db.json:", err);
    });
  return saveQueue;
}

// Timezone & Operating Hours Engine (WIB / WITA / WIT)
function resolveOutletTimezone(outlet) {
  if (outlet.tz === "WIT" || Number(outlet.lng) >= 127) {
    return { label: "WIT", offsetHours: 9 };
  }
  if (outlet.tz === "WITA" || Number(outlet.lng) >= 114) {
    return { label: "WITA", offsetHours: 8 };
  }
  return { label: "WIB", offsetHours: 7 };
}

function parseMinutes(hhmm, fallback = 420) {
  const m = String(hhmm || "").match(/^(\d{1,2}):(\d{2})$/);
  if (!m) return fallback;
  return Number(m[1]) * 60 + Number(m[2]);
}

function evaluateOutletStatus(outlet) {
  const tz = resolveOutletTimezone(outlet);
  const shifted = new Date(Date.now() + tz.offsetHours * 3600 * 1000);
  const localDateStr = shifted.toISOString().slice(0, 10);
  const curMinutes = shifted.getUTCHours() * 60 + shifted.getUTCMinutes();

  const openMin = parseMinutes(outlet.open, 7 * 60);
  const closeMin = parseMinutes(outlet.close, 22 * 60);

  let withinHours = false;
  if (closeMin >= openMin) {
    withinHours = curMinutes >= openMin && curMinutes < closeMin;
  } else {
    withinHours = curMinutes >= openMin || curMinutes < closeMin;
  }

  const mode = outlet.statusMode || "auto";
  let isOpenNow = withinHours;
  let statusBadge = "";

  if (mode === "open") {
    isOpenNow = true;
    statusBadge = `Buka s/d ${outlet.close} ${tz.label}`;
  } else if (mode === "closed") {
    isOpenNow = false;
    statusBadge = "Tutup sementara";
  } else {
    isOpenNow = withinHours;
    statusBadge = withinHours
      ? `Buka s/d ${outlet.close} ${tz.label}`
      : `Tutup (Buka ${outlet.open} ${tz.label})`;
  }

  const stockRec = db.outletStock[outlet.id] || { excluded: [], soldOutDates: {} };
  const excludedSet = new Set(stockRec.excluded || []);
  const soldOutDates = stockRec.soldOutDates || {};

  let availableCount = 0;
  let soldOutTodayCount = 0;
  let totalSoldHere = 0;

  for (const p of db.products) {
    if (excludedSet.has(p.id)) continue;
    totalSoldHere += 1;
    if (!p.available || soldOutDates[p.id] === localDateStr) {
      soldOutTodayCount += 1;
    } else {
      availableCount += 1;
    }
  }

  return {
    isOpenNow,
    statusBadge,
    tzLabel: tz.label,
    localDateStr,
    totalSoldHere,
    availableCount,
    soldOutTodayCount
  };
}

function getProductOutletAvailability(product, outletId) {
  if (!product.available) {
    return { available: false, reason: "global_habis", label: "Stok habis" };
  }
  if (!outletId) {
    return { available: true, reason: "", label: "" };
  }
  const outlet = db.outlets.find((o) => o.id === outletId);
  if (!outlet) {
    return { available: false, reason: "outlet_invalid", label: "Gerai tidak valid" };
  }
  const { localDateStr } = evaluateOutletStatus(outlet);
  const stockRec = db.outletStock[outletId] || { excluded: [], soldOutDates: {} };
  if (Array.isArray(stockRec.excluded) && stockRec.excluded.includes(product.id)) {
    return { available: false, reason: "tidak_ada_di_gerai", label: "Tidak dijual di gerai ini" };
  }
  if (stockRec.soldOutDates && stockRec.soldOutDates[product.id] === localDateStr) {
    return { available: false, reason: "outlet_habis_hari_ini", label: "Habis di gerai ini" };
  }
  return { available: true, reason: "", label: "" };
}

function buildCatalogForOutlet(outletId) {
  const outlet = outletId ? db.outlets.find((o) => o.id === outletId) : null;
  const outletMeta = outlet ? evaluateOutletStatus(outlet) : null;

  const items = db.products
    .map((p) => {
      const av = getProductOutletAvailability(p, outlet ? outlet.id : "");
      return {
        ...p,
        outletAvailable: av.available,
        unavailableReason: av.reason,
        unavailableLabel: av.label
      };
    })
    .filter((p) => p.unavailableReason !== "tidak_ada_di_gerai");

  return {
    outlet: outlet ? { ...outlet, ...outletMeta } : null,
    products: items,
    stats: {
      total: items.length,
      available: items.filter((x) => x.outletAvailable).length,
      soldOut: items.filter((x) => !x.outletAvailable).length
    }
  };
}

function normalizePhone(input) {
  if (!input) return "";
  let digits = String(input).replace(/\D/g, "");
  if (digits.startsWith("0")) digits = "62" + digits.slice(1);
  else if (digits.startsWith("8")) digits = "62" + digits;
  return digits;
}

function formatRupiah(amount) {
  const n = Math.max(0, Math.round(Number(amount) || 0));
  return "Rp" + n.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");
}

function haversineMeters(lat1, lon1, lat2, lon2) {
  const toRad = (deg) => (deg * Math.PI) / 180;
  const R = 6371000;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function formatDistance(meters) {
  if (!Number.isFinite(meters)) return "";
  if (meters < 1000) return `${Math.max(15, Math.round(meters))} m`;
  const km = (meters / 1000).toFixed(1).replace(".", ",");
  return `${km} km`;
}

function generateOrderCode() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let part = "";
  for (let i = 0; i < 4; i++) {
    part += chars[Math.floor(Math.random() * chars.length)];
  }
  return `JBG-${part}`;
}

function nextQueueNumber() {
  const today = new Date().toISOString().slice(0, 10);
  if (db.dailyCounter.date !== today) {
    db.dailyCounter.date = today;
    db.dailyCounter.seq = 0;
  }
  db.dailyCounter.seq += 1;
  return "#" + String(db.dailyCounter.seq).padStart(3, "0");
}

function checkExpiredOrders() {
  const now = Date.now();
  let changed = false;
  for (const ord of db.orders) {
    if (ord.status === "baru" && !ord.proofImage && ord.expiresAt && now > new Date(ord.expiresAt).getTime()) {
      ord.status = "batal";
      ord.cancelReason = "kedaluwarsa";
      ord.updatedAt = new Date().toISOString();
      changed = true;
    }
  }
  if (changed) persistDb();
}

function computeLinePricing(product, selections = {}) {
  const groups = CUSTOMIZATION_PROFILES[product.profile] || [];
  let extraPrice = 0;
  let extraOrigPrice = 0;
  const chosenLabels = [];

  const effectiveMap = {};
  for (const g of groups) {
    if (g.type === "single") {
      const pickedId = selections[g.id];
      const found = g.options.find((o) => o.id === pickedId) || g.options.find((o) => o.default) || g.options[0];
      if (found) effectiveMap[g.id] = found.id;
    }
  }

  for (const g of groups) {
    if (g.onlyWhen) {
      const [depKey, depVal] = Object.entries(g.onlyWhen)[0];
      if (effectiveMap[depKey] !== depVal) continue;
    }
    if (g.type === "single") {
      const pickedId = effectiveMap[g.id];
      const opt = g.options.find((o) => o.id === pickedId);
      if (opt) {
        extraPrice += opt.price || 0;
        extraOrigPrice += opt.price > 0 ? Math.round((opt.price * 1.28) / 500) * 500 : 0;
        chosenLabels.push(opt.label);
      }
    } else if (g.type === "multi") {
      const rawArr = Array.isArray(selections[g.id]) ? selections[g.id].slice(0, g.max || 2) : [];
      for (const optId of rawArr) {
        const opt = g.options.find((o) => o.id === optId);
        if (opt) {
          extraPrice += opt.price || 0;
          extraOrigPrice += opt.price > 0 ? Math.round((opt.price * 1.28) / 500) * 500 : 0;
          chosenLabels.push(opt.label);
        }
      }
    }
  }

  const unitPrice = product.price + extraPrice;
  const unitOrigPrice = Math.max(unitPrice, (product.origPrice || product.price) + extraOrigPrice);

  return {
    unitPrice,
    unitOrigPrice,
    optionsSummary: chosenLabels.join(", ")
  };
}

function calculateQuote({ lines = [], promoCode = "", useBag = false, outletId = "" }) {
  let subtotal = 0;
  let officialTotal = 0;
  let totalQty = 0;
  const resolvedLines = [];
  const unavailableItems = [];

  for (const rawLine of lines.slice(0, 25)) {
    const product = db.products.find((p) => p.id === rawLine.productId);
    if (!product) continue;

    const av = getProductOutletAvailability(product, outletId);
    const qty = Math.max(1, Math.min(20, Math.floor(Number(rawLine.qty) || 1)));
    const { unitPrice, unitOrigPrice, optionsSummary } = computeLinePricing(product, rawLine.selections || {});
    const lineTotal = unitPrice * qty;
    const lineOrigTotal = unitOrigPrice * qty;

    if (!av.available) {
      unavailableItems.push({
        productId: product.id,
        name: product.name,
        label: av.label
      });
    } else {
      subtotal += lineTotal;
      officialTotal += lineOrigTotal;
      totalQty += qty;
    }

    resolvedLines.push({
      productId: product.id,
      productCode: product.code,
      name: product.name,
      qty,
      unitPrice,
      unitOrigPrice,
      lineTotal,
      lineOrigTotal,
      selections: rawLine.selections || {},
      optionsSummary,
      cardNote: product.profile === "other" ? String(rawLine.cardNote || "").slice(0, 80) : "",
      outletAvailable: av.available,
      unavailableLabel: av.label
    });
  }

  let bundleDiscount = 0;
  let bundleLabel = "";
  const sortedTiers = [...(db.config.bundleTiers || [])].sort((a, b) => b.minItems - a.minItems);
  for (const tier of sortedTiers) {
    if (totalQty >= tier.minItems) {
      bundleDiscount = tier.discount;
      bundleLabel = tier.label;
      break;
    }
  }

  let promoDiscount = 0;
  let promoApplied = null;
  let promoMessage = "";
  const cleanCode = String(promoCode || "").trim().toUpperCase();
  if (cleanCode) {
    const foundPromo = (db.config.promos || []).find((p) => p.active && p.code.toUpperCase() === cleanCode);
    if (!foundPromo) {
      promoMessage = "Kode voucher tidak ditemukan atau sudah tidak aktif.";
    } else if (subtotal < foundPromo.minSubtotal) {
      promoMessage = `Minimal belanja ${formatRupiah(foundPromo.minSubtotal)} untuk kode ${foundPromo.code}.`;
    } else {
      promoDiscount = foundPromo.discount;
      promoApplied = foundPromo.code;
      promoMessage = `Voucher ${foundPromo.code} berhasil dipasang (-${formatRupiah(promoDiscount)}).`;
    }
  }

  const bagCount = useBag && totalQty > 0 ? Math.ceil(totalQty / 4) : 0;
  const bagFee = bagCount * (Number(db.config.bagFee) || 2000);

  const grandTotal = Math.max(0, subtotal - bundleDiscount - promoDiscount + bagFee);
  const directMenuSavings = Math.max(0, officialTotal - subtotal);
  const totalSavings = directMenuSavings + bundleDiscount + promoDiscount;

  return {
    lines: resolvedLines,
    unavailableItems,
    totalQty,
    subtotal,
    officialTotal,
    directMenuSavings,
    bundleDiscount,
    bundleLabel,
    promoDiscount,
    promoApplied,
    promoMessage,
    useBag: Boolean(useBag && totalQty > 0),
    bagCount,
    bagFee,
    grandTotal,
    totalSavings
  };
}

function buildWhatsAppMessage(order, originUrl) {
  const linesText = order.lines
    .map((item, idx) => {
      const block = [
        `${idx + 1}. ${item.name}`,
        `   Jumlah: ${item.qty}`,
        item.optionsSummary ? `   Pilihan: ${item.optionsSummary}` : "",
        item.cardNote ? `   Ucapan: ${item.cardNote}` : "",
        `   Harga: ${formatRupiah(item.lineTotal)}`
      ].filter(Boolean);
      return block.join("\n");
    })
    .join("\n\n");

  const trackUrl = `${originUrl}/pesanan/${order.code}`;
  const paymentRows = [`Harga menu: ${formatRupiah(order.subtotal)}`];
  if (order.bundleDiscount > 0) {
    paymentRows.push(`Hemat pesan banyak: -${formatRupiah(order.bundleDiscount)}`);
  }
  if (order.promoDiscount > 0) {
    paymentRows.push(`Voucher (${order.promoApplied}): -${formatRupiah(order.promoDiscount)}`);
  }
  if (order.bagFee > 0) {
    paymentRows.push(`Tas belanja (${order.bagCount}x): +${formatRupiah(order.bagFee)}`);
  }
  paymentRows.push(`Total bayar: ${formatRupiah(order.grandTotal)}`);

  const headerRows = [
    `*FORE | PESANAN BARU*`,
    ``,
    `Hai ${db.config.storeName}, aku ${order.customerName}. Tolong pesankan Fore di bawah ini ya.`,
    ``,
    `Nama: ${order.pickupRecipient || order.customerName}`,
    order.giftFrom ? `Traktiran dari: ${order.giftFrom}` : "",
    `Outlet: Fore Coffee ${order.outlet.name} (${order.outlet.city})`,
    `Pickup: Diambil sendiri di outlet`
  ].filter((row, i, arr) => !(row === "" && arr[i - 1] === ""));

  const footerRows = [
    `Nomor antrian: ${order.queueNumber}`,
    `Kode pesanan: ${order.code}`,
    order.replacesCode ? `Mengganti pesanan: ${order.replacesCode}` : "",
    `Bayar QRIS dan cek status: ${trackUrl}`,
    ``,
    `Makasih Gina, kutunggu balasannya!`
  ].filter(Boolean);

  return [
    headerRows.join("\n"),
    "",
    "*PESANAN*",
    linesText,
    "",
    "*RINCIAN PEMBAYARAN*",
    paymentRows.join("\n"),
    "",
    footerRows.join("\n")
  ].join("\n");
}

function escapeXml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function renderMenuTileSvg(product) {
  const tones = {
    espresso: { bg: "#f5ebd6", band: "#0d2e93", ink: "#0a1f66", tag: "#eb6f14" },
    caramel: { bg: "#f7ecd7", band: "#0d2e93", ink: "#0a1f66", tag: "#d95f0e" },
    matcha: { bg: "#eaf2e8", band: "#0d2e93", ink: "#0a1f66", tag: "#eb6f14" },
    berry: { bg: "#f7e6ea", band: "#0d2e93", ink: "#0a1f66", tag: "#d9435f" },
    choco: { bg: "#f2e7dc", band: "#0d2e93", ink: "#0a1f66", tag: "#eb6f14" },
    cheese: { bg: "#fbf0d4", band: "#0d2e93", ink: "#0a1f66", tag: "#e06810" },
    citrus: { bg: "#faedd4", band: "#0d2e93", ink: "#0a1f66", tag: "#eb6f14" },
    pastry: { bg: "#f6ead6", band: "#0d2e93", ink: "#0a1f66", tag: "#d95f0e" }
  };
  const pal = tones[product.tone] || tones.espresso;
  const catObj = FORE_CATEGORIES.find((c) => c.key === product.category);
  const catLabel = catObj ? catObj.name : "Fore Coffee";
  const words = product.name.split(" ");
  const line1 = words.slice(0, 2).join(" ");
  const line2 = words.slice(2, 5).join(" ");

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="240" height="240" viewBox="0 0 240 240" role="img" aria-label="${escapeXml(product.name)}">
  <rect width="240" height="240" fill="${pal.bg}"/>
  <rect x="10" y="10" width="220" height="220" rx="18" fill="none" stroke="${pal.band}" stroke-width="3"/>
  <rect x="22" y="22" width="196" height="30" rx="10" fill="${pal.band}"/>
  <text x="34" y="42" fill="#ff9436" font-family="sans-serif" font-size="12" font-weight="800">${escapeXml(catLabel.toUpperCase())}</text>
  <text x="24" y="106" fill="${pal.ink}" font-family="sans-serif" font-size="21" font-weight="800">${escapeXml(line1)}</text>
  ${line2 ? `<text x="24" y="133" fill="${pal.ink}" font-family="sans-serif" font-size="19" font-weight="800">${escapeXml(line2)}</text>` : ""}
  <line x1="24" y1="168" x2="216" y2="168" stroke="${pal.band}" stroke-width="2" stroke-dasharray="5 5"/>
  <rect x="24" y="182" width="110" height="26" rx="8" fill="${pal.tag}"/>
  <text x="79" y="199" text-anchor="middle" fill="#fffaf0" font-family="sans-serif" font-size="11" font-weight="800">FORE COFFEE</text>
  <text x="214" y="200" text-anchor="end" fill="${pal.ink}" font-family="sans-serif" font-size="12" font-weight="700">#${escapeXml(product.code)}</text>
</svg>`;
}

function renderPlaceholderQrisSvg(storeName, amountText) {
  let cells = "";
  for (let r = 0; r < 21; r++) {
    for (let c = 0; c < 21; c++) {
      const inFinderTL = r < 7 && c < 7;
      const inFinderTR = r < 7 && c >= 14;
      const inFinderBL = r >= 14 && c < 7;
      let dark = false;
      if (inFinderTL || inFinderTR || inFinderBL) {
        const lr = r >= 14 ? r - 14 : r;
        const lc = c >= 14 ? c - 14 : c;
        dark = lr === 0 || lr === 6 || lc === 0 || lc === 6 || (lr >= 2 && lr <= 4 && lc >= 2 && lc <= 4);
      } else {
        dark = ((r * 17 + c * 31 + r * c) % 5) < 2;
      }
      if (dark) {
        cells += `<rect x="${46 + c * 9}" y="${76 + r * 9}" width="8" height="8" rx="1.5" fill="#0a1f66"/>`;
      }
    }
  }
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="280" height="330" viewBox="0 0 280 330" role="img" aria-label="QRIS ${escapeXml(storeName)}">
  <rect width="280" height="330" rx="18" fill="#f5ebd6" stroke="#0d2e93" stroke-width="3"/>
  <rect x="14" y="14" width="252" height="44" rx="10" fill="#0d2e93"/>
  <text x="140" y="34" text-anchor="middle" fill="#ff9130" font-family="sans-serif" font-size="14" font-weight="900">QRIS JASDOR BY GINA</text>
  <text x="140" y="50" text-anchor="middle" fill="#f5ebd6" font-family="sans-serif" font-size="10" font-weight="600">Semua M-Banking &amp; E-Wallet</text>
  <rect x="36" y="66" width="208" height="208" rx="12" fill="#ffffff" stroke="#0d2e93" stroke-width="2"/>
  ${cells}
  <text x="140" y="296" text-anchor="middle" fill="#0a1f66" font-family="sans-serif" font-size="14" font-weight="800">${escapeXml(amountText || storeName)}</text>
  <text x="140" y="314" text-anchor="middle" fill="#eb6f14" font-family="sans-serif" font-size="11" font-weight="700">WA Konfirmasi: 0853-9733-9937</text>
</svg>`;
}

function sendJson(res, status, payload, extraHeaders = {}) {
  const body = JSON.stringify(payload);
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    ...extraHeaders
  });
  res.end(body);
}

function readJsonBody(req, maxBytes = 6 * 1024 * 1024) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on("data", (chunk) => {
      size += chunk.length;
      if (size > maxBytes) {
        reject(new Error("Ukuran data melebihi batas maksimum."));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on("end", () => {
      try {
        const str = Buffer.concat(chunks).toString("utf8");
        resolve(str ? JSON.parse(str) : {});
      } catch {
        reject(new Error("Format JSON tidak valid."));
      }
    });
    req.on("error", reject);
  });
}

function parseCookies(req) {
  const header = req.headers.cookie || "";
  const out = {};
  header.split(";").forEach((part) => {
    const idx = part.indexOf("=");
    if (idx > 0) {
      out[part.slice(0, idx).trim()] = decodeURIComponent(part.slice(idx + 1).trim());
    }
  });
  return out;
}

function extractAdminToken(req) {
  const cookies = parseCookies(req);
  if (cookies.jbg_adm_sess) return cookies.jbg_adm_sess;
  const auth = req.headers.authorization || "";
  if (auth.startsWith("Bearer ")) return auth.slice(7).trim();
  return "";
}

function isAdminAuthorized(req) {
  const token = extractAdminToken(req);
  if (!token) return false;
  const exp = adminSessions.get(token);
  if (!exp) return false;
  if (Date.now() > exp) {
    adminSessions.delete(token);
    return false;
  }
  return true;
}

function publicStorePayload() {
  // Never include adminSecretSlug or any admin metadata in public payload!
  const pi = db.config.paymentInfo || {};
  const customQris = pi.qrisImageData || pi.qrisImage || "";
  const bankSummary =
    pi.bankName && pi.bankAccount
      ? `${pi.bankName} ${pi.bankAccount}${pi.bankHolder ? " (a.n. " + pi.bankHolder + ")" : ""}`
      : "";
  const altTransfer = [bankSummary, pi.ewalletNumber, pi.ewalletFallback].filter(Boolean).join(" · ");

  return {
    storeName: db.config.storeName,
    tagline: db.config.tagline,
    pickupNote: db.config.pickupNote,
    pickupDefaultName: db.config.pickupDefaultName,
    isOpen: Boolean(db.config.isOpen),
    closedReason: db.config.closedReason,
    whatsappNumber: db.config.whatsappNumber,
    whatsappChannelUrl: db.config.whatsappChannelUrl,
    bagFee: db.config.bagFee,
    bundleTiers: db.config.bundleTiers,
    promos: (db.config.promos || []).filter((p) => p.active),
    paymentInfo: {
      qrisTitle: pi.qrisMerchantName || pi.qrisTitle || "QRIS Jasdor by Gina",
      qrisMerchantName: pi.qrisMerchantName || "",
      hasCustomQris: Boolean(customQris),
      qrisImage: customQris || "/api/qris.svg",
      ewalletFallback: altTransfer,
      expireMinutes: pi.expireMinutes || 30
    },
    wifiFore: db.config.wifiFore
  };
}

async function handleApi(req, res, urlObj) {
  const pathname = urlObj.pathname;
  const method = req.method;

  checkExpiredOrders();

  if (method === "GET" && pathname.startsWith("/api/art/") && pathname.endsWith(".svg")) {
    const prodId = pathname.slice("/api/art/".length, -4);
    const product = db.products.find((p) => p.id === prodId) || FORE_PRODUCTS[0];
    const svg = renderMenuTileSvg(product);
    res.writeHead(200, {
      "Content-Type": "image/svg+xml; charset=utf-8",
      "Cache-Control": "public, max-age=3600"
    });
    res.end(svg);
    return;
  }

  if (method === "GET" && pathname === "/api/qris.svg") {
    const amount = urlObj.searchParams.get("amount") || "";
    const svg = renderPlaceholderQrisSvg(db.config.storeName, amount ? `Total: ${formatRupiah(amount)}` : "");
    res.writeHead(200, {
      "Content-Type": "image/svg+xml; charset=utf-8",
      "Cache-Control": "no-store"
    });
    res.end(svg);
    return;
  }

  // Bootstrap public storefront
  if (method === "GET" && pathname === "/api/bootstrap") {
    const outletId = urlObj.searchParams.get("outletId") || "";
    const catalog = buildCatalogForOutlet(outletId);
    const cities = Array.from(new Set(db.outlets.map((o) => o.city))).sort();
    const openNowCount = db.outlets.filter((o) => evaluateOutletStatus(o).isOpenNow).length;

    sendJson(res, 200, {
      ok: true,
      store: publicStorePayload(),
      categories: FORE_CATEGORIES,
      customizationProfiles: CUSTOMIZATION_PROFILES,
      products: catalog.products,
      catalogStats: catalog.stats,
      selectedOutletDetail: catalog.outlet,
      outletStats: {
        total: db.outlets.length,
        openCount: openNowCount,
        cities
      }
    });
    return;
  }

  // Outlet-specific catalog endpoint
  if (method === "GET" && pathname === "/api/catalog") {
    const outletId = urlObj.searchParams.get("outletId") || "";
    const catalog = buildCatalogForOutlet(outletId);
    sendJson(res, 200, {
      ok: true,
      outlet: catalog.outlet,
      products: catalog.products,
      stats: catalog.stats
    });
    return;
  }

  // Official Outlets search + GPS nearest
  if (method === "GET" && pathname === "/api/outlets") {
    const q = (urlObj.searchParams.get("q") || "").trim().toLowerCase();
    const city = (urlObj.searchParams.get("city") || "").trim().toLowerCase();
    const onlyOpen = urlObj.searchParams.get("onlyOpen") === "1";
    const limit = Math.min(500, Math.max(10, Number(urlObj.searchParams.get("limit")) || 500));
    const lat = parseFloat(urlObj.searchParams.get("lat"));
    const lng = parseFloat(urlObj.searchParams.get("lng"));
    const hasCoords = Number.isFinite(lat) && Number.isFinite(lng);

    let list = db.outlets.map((o) => {
      const hasValidLatLng = Number.isFinite(Number(o.lat)) && Number.isFinite(Number(o.lng));
      const distanceMeters = hasCoords && hasValidLatLng ? haversineMeters(lat, lng, Number(o.lat), Number(o.lng)) : null;
      const live = evaluateOutletStatus(o);
      return {
        id: o.id,
        code: o.code,
        name: o.name,
        city: o.city,
        address: o.address,
        open: o.open,
        close: o.close,
        mapsUrl: o.mapsUrl || "",
        hasExactGps: Boolean(o.hasExactGps),
        ...live,
        distanceMeters,
        distanceText: distanceMeters !== null ? formatDistance(distanceMeters) : ""
      };
    });

    if (onlyOpen) {
      list = list.filter((o) => o.isOpenNow);
    }
    if (city && city !== "semua") {
      list = list.filter((o) => o.city.toLowerCase() === city);
    }
    if (q) {
      const tokens = q.split(/\s+/).filter(Boolean);
      list = list.filter((o) => {
        const hay = `${o.name} ${o.city} ${o.address} ${o.code || ""}`.toLowerCase();
        return tokens.every((tk) => hay.includes(tk));
      });
    }

    if (hasCoords) {
      list.sort((a, b) => {
        if (a.distanceMeters === null) return 1;
        if (b.distanceMeters === null) return -1;
        return a.distanceMeters - b.distanceMeters;
      });
    } else {
      list.sort((a, b) => Number(b.isOpenNow) - Number(a.isOpenNow) || a.city.localeCompare(b.city) || a.name.localeCompare(b.name));
    }

    const totalMatched = list.length;
    sendJson(res, 200, {
      ok: true,
      total: db.outlets.length,
      openTotal: db.outlets.filter((o) => evaluateOutletStatus(o).isOpenNow).length,
      filtered: totalMatched,
      outlets: list.slice(0, limit)
    });
    return;
  }

  // Quote calculation
  if (method === "POST" && pathname === "/api/quote") {
    const body = await readJsonBody(req);
    const quote = calculateQuote(body);
    sendJson(res, 200, { ok: true, quote });
    return;
  }

  // Loyalty stamps lookup
  if (method === "GET" && pathname === "/api/stamps") {
    const phone = normalizePhone(urlObj.searchParams.get("phone") || "");
    const count = phone && db.stamps[phone] ? db.stamps[phone] : 0;
    sendJson(res, 200, {
      ok: true,
      phone,
      stamps: count,
      target: 10
    });
    return;
  }

  // Create order (Customers ONLY select official registered outlets, ZERO custom outlet injection!)
  if (method === "POST" && pathname === "/api/orders") {
    if (!db.config.isOpen) {
      sendJson(res, 400, {
        ok: false,
        error: "Toko sedang tutup. Silakan pesan kembali saat Jasdor by Gina sudah buka ya."
      });
      return;
    }

    const body = await readJsonBody(req);
    const customerName = String(body.customerName || "").trim().slice(0, 28);
    if (customerName.length < 2) {
      sendJson(res, 400, { ok: false, error: "Isi nama panggilan minimal 2 huruf untuk meja pickup Fore." });
      return;
    }

    const customerPhone = normalizePhone(body.customerPhone || "");
    const giftFrom = String(body.giftFrom || "").trim().slice(0, 32);

    const foundOut = body.outletId ? db.outlets.find((o) => o.id === body.outletId) : null;
    if (!foundOut) {
      sendJson(res, 400, { ok: false, error: "Pilih gerai resmi Fore Coffee tujuan pengambilan terlebih dahulu." });
      return;
    }

    const live = evaluateOutletStatus(foundOut);
    if (!live.isOpenNow) {
      sendJson(res, 400, {
        ok: false,
        error: `Gerai Fore ${foundOut.name} sedang tutup (${live.statusBadge}). Pilih gerai lain yang sedang buka.`
      });
      return;
    }

    const outletInfo = {
      id: foundOut.id,
      code: foundOut.code,
      name: foundOut.name,
      city: foundOut.city,
      address: foundOut.address
    };

    const quote = calculateQuote({
      lines: body.lines || [],
      promoCode: body.promoCode || "",
      useBag: Boolean(body.useBag),
      outletId: foundOut.id
    });

    if (quote.unavailableItems.length > 0) {
      const names = quote.unavailableItems.map((u) => u.name).join(", ");
      sendJson(res, 400, {
        ok: false,
        error: `Maaf, menu berikut sedang habis di Fore ${outletInfo.name}: ${names}. Hapus dari bon atau pilih menu lain.`
      });
      return;
    }

    if (quote.lines.length === 0 || quote.totalQty === 0) {
      sendJson(res, 400, { ok: false, error: "Bon pesanan masih kosong." });
      return;
    }

    let replacesCode = "";
    if (body.replacesCode) {
      const prev = db.orders.find((o) => o.code === String(body.replacesCode).toUpperCase());
      if (prev && prev.status === "baru") {
        prev.status = "batal";
        prev.cancelReason = "diganti";
        prev.updatedAt = new Date().toISOString();
        replacesCode = prev.code;
      }
    }

    let code = generateOrderCode();
    while (db.orders.some((o) => o.code === code)) {
      code = generateOrderCode();
    }

    const nowIso = new Date().toISOString();
    const expireMs = (Number(db.config.paymentInfo?.expireMinutes) || 30) * 60 * 1000;
    const expiresAt = new Date(Date.now() + expireMs).toISOString();

    const proto = String(req.headers["x-forwarded-proto"] || "http").split(",")[0].trim() || "http";
    const origin =
      body.originUrl && /^https?:\/\//i.test(body.originUrl)
        ? String(body.originUrl).replace(/\/+$/, "")
        : `${proto}://${req.headers.host || "localhost:" + PORT}`;

    const order = {
      code,
      queueNumber: nextQueueNumber(),
      status: "baru",
      cancelReason: "",
      customerName,
      pickupRecipient: customerName,
      customerPhone,
      giftFrom,
      outlet: outletInfo,
      lines: quote.lines,
      totalQty: quote.totalQty,
      subtotal: quote.subtotal,
      officialTotal: quote.officialTotal,
      bundleDiscount: quote.bundleDiscount,
      promoApplied: quote.promoApplied,
      promoDiscount: quote.promoDiscount,
      useBag: quote.useBag,
      bagCount: quote.bagCount,
      bagFee: quote.bagFee,
      grandTotal: quote.grandTotal,
      totalSavings: quote.totalSavings,
      replacesCode,
      proofImage: "",
      proofNote: "",
      proofUploadedAt: "",
      forePickupName: "",
      foreOrderCode: "",
      adminNote: "",
      createdAt: nowIso,
      updatedAt: nowIso,
      expiresAt
    };

    const waMessage = buildWhatsAppMessage(order, origin);
    const waPhone = normalizePhone(db.config.whatsappNumber);
    order.waMessage = waMessage;
    order.waUrl = `https://wa.me/${waPhone}?text=${encodeURIComponent(waMessage)}`;

    db.orders.unshift(order);
    await persistDb();

    sendJson(res, 201, { ok: true, order });
    return;
  }

  // Get single order by code
  if (method === "GET" && pathname.startsWith("/api/orders/")) {
    const parts = pathname.split("/").filter(Boolean);
    if (parts.length === 3) {
      const code = decodeURIComponent(parts[2]).trim().toUpperCase();
      const order = db.orders.find((o) => o.code === code);
      if (!order) {
        sendJson(res, 404, { ok: false, error: "Pesanan dengan kode tersebut tidak ditemukan." });
        return;
      }
      const stamps = order.customerPhone ? db.stamps[order.customerPhone] || 0 : 0;
      sendJson(res, 200, {
        ok: true,
        order,
        stamps,
        paymentInfo: publicStorePayload().paymentInfo,
        storeName: db.config.storeName,
        whatsappNumber: db.config.whatsappNumber,
        pickupNote: db.config.pickupNote
      });
      return;
    }
  }

  // Upload payment proof
  if (method === "POST" && /^\/api\/orders\/[^/]+\/proof$/.test(pathname)) {
    const code = decodeURIComponent(pathname.split("/")[3]).trim().toUpperCase();
    const order = db.orders.find((o) => o.code === code);
    if (!order) {
      sendJson(res, 404, { ok: false, error: "Kode pesanan tidak ditemukan." });
      return;
    }
    if (order.status === "batal") {
      sendJson(res, 400, { ok: false, error: "Pesanan ini sudah dibatalkan, silakan buat pesanan baru." });
      return;
    }
    const body = await readJsonBody(req);
    const proofImage = String(body.proofImage || "");
    if (!proofImage.startsWith("data:image/")) {
      sendJson(res, 400, { ok: false, error: "Pilih file gambar bukti pembayaran QRIS terlebih dahulu." });
      return;
    }
    order.proofImage = proofImage;
    order.proofNote = String(body.proofNote || "").trim().slice(0, 100);
    order.proofUploadedAt = new Date().toISOString();
    order.updatedAt = order.proofUploadedAt;
    await persistDb();

    sendJson(res, 200, { ok: true, order });
    return;
  }

  // ================= HARDENED PRIVATE ADMIN API (/api/backoffice/*) =================

  if (method === "POST" && pathname === "/api/backoffice/login") {
    const ip =
      String(
        req.headers["cf-connecting-ip"] ||
          String(req.headers["x-forwarded-for"] || "").split(",")[0] ||
          req.socket.remoteAddress ||
          "unknown"
      ).trim();
    const attempt = loginAttempts.get(ip) || { count: 0, lockUntil: 0 };
    if (Date.now() < attempt.lockUntil) {
      const minsLeft = Math.ceil((attempt.lockUntil - Date.now()) / 60000);
      sendJson(res, 429, {
        ok: false,
        error: `Terlalu banyak percobaan gagal. Akses dikunci selama ${minsLeft} menit.`
      });
      return;
    }

    const body = await readJsonBody(req);
    const username = String(body.username || "").trim().toLowerCase();
    const pwHash = hashPassword(body.password || "");

    if (username !== (db.adminUsername || "nina2005") || pwHash !== db.adminPasswordHash) {
      attempt.count += 1;
      if (attempt.count >= 5) {
        attempt.lockUntil = Date.now() + 15 * 60 * 1000;
        attempt.count = 0;
      }
      loginAttempts.set(ip, attempt);
      sendJson(res, 401, { ok: false, error: "Username atau kata sandi Admin salah." });
      return;
    }

    loginAttempts.delete(ip);
    const token = crypto.randomBytes(32).toString("hex");
    const maxAgeSec = 12 * 60 * 60;
    adminSessions.set(token, Date.now() + maxAgeSec * 1000);

    sendJson(
      res,
      200,
      { ok: true, username: db.adminUsername },
      {
        "Set-Cookie": `jbg_adm_sess=${token}; HttpOnly; Path=/; Max-Age=${maxAgeSec}; SameSite=Strict`
      }
    );
    return;
  }

  if (method === "POST" && pathname === "/api/backoffice/logout") {
    const token = extractAdminToken(req);
    if (token) adminSessions.delete(token);
    sendJson(
      res,
      200,
      { ok: true },
      {
        "Set-Cookie": "jbg_adm_sess=; HttpOnly; Path=/; Max-Age=0; SameSite=Strict"
      }
    );
    return;
  }

  if (pathname.startsWith("/api/backoffice/")) {
    if (!isAdminAuthorized(req)) {
      sendJson(res, 401, { ok: false, error: "Akses ditolak. Silakan masuk terlebih dahulu." });
      return;
    }

    if (method === "GET" && pathname === "/api/backoffice/summary") {
      const activeCount = db.orders.filter((o) => ["baru", "diproses", "siap"].includes(o.status)).length;
      const doneOrders = db.orders.filter((o) => o.status === "selesai");
      const revenue = doneOrders.reduce((acc, o) => acc + (o.grandTotal || 0), 0);
      const outletsWithStatus = db.outlets.map((o) => ({
        ...o,
        ...evaluateOutletStatus(o)
      }));

      sendJson(res, 200, {
        ok: true,
        adminUsername: db.adminUsername || "gina",
        stats: {
          totalOrders: db.orders.length,
          activeCount,
          completedCount: doneOrders.length,
          revenue,
          totalOutlets: db.outlets.length,
          openOutlets: outletsWithStatus.filter((x) => x.isOpenNow).length,
          totalProducts: db.products.length
        },
        config: db.config,
        orders: db.orders.slice(0, 120),
        products: db.products,
        outlets: outletsWithStatus,
        categories: FORE_CATEGORIES
      });
      return;
    }

    // Per-outlet stock detail
    if (method === "GET" && pathname.startsWith("/api/backoffice/outlet-stock/")) {
      const outletId = decodeURIComponent(pathname.slice("/api/backoffice/outlet-stock/".length));
      const outlet = db.outlets.find((o) => o.id === outletId);
      if (!outlet) {
        sendJson(res, 404, { ok: false, error: "Gerai tidak ditemukan." });
        return;
      }
      const live = evaluateOutletStatus(outlet);
      const rec = db.outletStock[outletId] || { excluded: [], soldOutDates: {} };
      const excludedSet = new Set(rec.excluded || []);
      const soldOutDates = rec.soldOutDates || {};

      const items = db.products.map((p) => {
        let state = "available";
        if (excludedSet.has(p.id)) state = "excluded";
        else if (soldOutDates[p.id] === live.localDateStr) state = "sold_out_today";
        return {
          id: p.id,
          name: p.name,
          category: p.category,
          price: p.price,
          globalAvailable: p.available,
          outletState: state
        };
      });

      sendJson(res, 200, {
        ok: true,
        outlet: { ...outlet, ...live },
        items
      });
      return;
    }

    // Update per-outlet stock
    if (method === "PATCH" && pathname.startsWith("/api/backoffice/outlet-stock/")) {
      const outletId = decodeURIComponent(pathname.slice("/api/backoffice/outlet-stock/".length));
      const outlet = db.outlets.find((o) => o.id === outletId);
      if (!outlet) {
        sendJson(res, 404, { ok: false, error: "Gerai tidak ditemukan." });
        return;
      }
      const live = evaluateOutletStatus(outlet);
      if (!db.outletStock[outletId]) {
        db.outletStock[outletId] = { excluded: [], soldOutDates: {} };
      }
      const rec = db.outletStock[outletId];
      if (!Array.isArray(rec.excluded)) rec.excluded = [];
      if (!rec.soldOutDates) rec.soldOutDates = {};

      const body = await readJsonBody(req);
      if (body.resetToday) {
        rec.soldOutDates = {};
      } else if (body.productId && body.outletState) {
        const pid = String(body.productId);
        rec.excluded = rec.excluded.filter((x) => x !== pid);
        delete rec.soldOutDates[pid];

        if (body.outletState === "sold_out_today") {
          rec.soldOutDates[pid] = live.localDateStr;
        } else if (body.outletState === "excluded") {
          rec.excluded.push(pid);
        }
      }

      await persistDb();
      sendJson(res, 200, { ok: true });
      return;
    }

    // Add new Fore outlet (Admin ONLY!)
    if (method === "POST" && pathname === "/api/backoffice/outlets") {
      const body = await readJsonBody(req);
      const name = String(body.name || "").trim().replace(/^fore(\s+coffee)?\s+/i, "");
      const city = String(body.city || "").trim();
      const address = String(body.address || "").trim();
      if (!name || !city) {
        sendJson(res, 400, { ok: false, error: "Nama gerai dan kota wajib diisi." });
        return;
      }
      const id = "out-custom-" + Date.now();
      const newOutlet = {
        id,
        code: ("FC-NEW-" + Math.floor(100 + Math.random() * 899)).toUpperCase(),
        name,
        city,
        address: address || `Fore Coffee ${name}, ${city}`,
        open: String(body.open || "07:00"),
        close: String(body.close || "22:00"),
        tz: ["WIB", "WITA", "WIT"].includes(body.tz) ? body.tz : "WIB",
        lat: Number.isFinite(Number(body.lat)) && body.lat !== "" ? Number(body.lat) : null,
        lng: Number.isFinite(Number(body.lng)) && body.lng !== "" ? Number(body.lng) : null,
        mapsUrl: String(body.mapsUrl || "").trim(),
        statusMode: "auto",
        isOpen: true
      };
      db.outlets.unshift(newOutlet);
      await persistDb();
      sendJson(res, 201, { ok: true, outlet: newOutlet });
      return;
    }

    // Update outlet hours / mode / address (Admin ONLY!)
    if (method === "PATCH" && pathname.startsWith("/api/backoffice/outlets/")) {
      const outId = decodeURIComponent(pathname.slice("/api/backoffice/outlets/".length));
      const outlet = db.outlets.find((o) => o.id === outId);
      if (!outlet) {
        sendJson(res, 404, { ok: false, error: "Gerai tidak ditemukan." });
        return;
      }
      const body = await readJsonBody(req);
      if (body.statusMode && ["auto", "open", "closed"].includes(body.statusMode)) {
        outlet.statusMode = body.statusMode;
      }
      if (typeof body.name === "string" && body.name.trim()) outlet.name = body.name.trim();
      if (typeof body.city === "string" && body.city.trim()) outlet.city = body.city.trim();
      if (typeof body.address === "string" && body.address.trim()) outlet.address = body.address.trim();
      if (typeof body.open === "string" && body.open.trim()) outlet.open = body.open.trim();
      if (typeof body.close === "string" && body.close.trim()) outlet.close = body.close.trim();
      await persistDb();
      sendJson(res, 200, { ok: true, outlet: { ...outlet, ...evaluateOutletStatus(outlet) } });
      return;
    }

    // Delete outlet (Admin ONLY!)
    if (method === "DELETE" && pathname.startsWith("/api/backoffice/outlets/")) {
      const outId = decodeURIComponent(pathname.slice("/api/backoffice/outlets/".length));
      const idx = db.outlets.findIndex((o) => o.id === outId);
      if (idx < 0) {
        sendJson(res, 404, { ok: false, error: "Gerai tidak ditemukan." });
        return;
      }
      db.outlets.splice(idx, 1);
      delete db.outletStock[outId];
      await persistDb();
      sendJson(res, 200, { ok: true });
      return;
    }

    // Add new Fore product (Admin ONLY!)
    if (method === "POST" && pathname === "/api/backoffice/products") {
      const body = await readJsonBody(req);
      const name = String(body.name || "").trim();
      const category = String(body.category || "fore-signature").trim();
      const price = Math.max(1000, Math.round(Number(body.price) || 24500));
      const origPrice = Math.max(price, Math.round(Number(body.origPrice) || price));
      if (!name) {
        sendJson(res, 400, { ok: false, error: "Nama produk baru wajib diisi." });
        return;
      }
      const newProd = {
        id: "fore-custom-" + Date.now(),
        code: String(Math.floor(3000 + Math.random() * 6999)),
        category,
        name,
        price,
        origPrice,
        badge: String(body.badge || "Menu baru").trim().slice(0, 24),
        profile: String(body.profile || "coffee-milk"),
        description: String(body.description || `Menu spesial Fore Coffee ${name}.`).trim(),
        remoteImage: "",
        customImage: String(body.customImage || ""),
        tone: "caramel",
        available: true
      };
      db.products.unshift(newProd);
      await persistDb();
      sendJson(res, 201, { ok: true, product: newProd });
      return;
    }

    // Update product
    if (method === "PATCH" && pathname.startsWith("/api/backoffice/products/")) {
      const prodId = decodeURIComponent(pathname.slice("/api/backoffice/products/".length));
      const product = db.products.find((p) => p.id === prodId);
      if (!product) {
        sendJson(res, 404, { ok: false, error: "Produk tidak ditemukan." });
        return;
      }
      const body = await readJsonBody(req);
      if (typeof body.name === "string" && body.name.trim()) product.name = body.name.trim();
      if (typeof body.description === "string") product.description = body.description.trim();
      if (body.price !== undefined) product.price = Math.max(500, Math.round(Number(body.price) || product.price));
      if (body.origPrice !== undefined) product.origPrice = Math.max(product.price, Math.round(Number(body.origPrice) || product.origPrice));
      if (typeof body.available === "boolean") product.available = body.available;
      if (typeof body.badge === "string") product.badge = body.badge.trim().slice(0, 24);
      if (typeof body.customImage === "string") product.customImage = body.customImage.trim();

      await persistDb();
      sendJson(res, 200, { ok: true, product });
      return;
    }

    // Delete custom product
    if (method === "DELETE" && pathname.startsWith("/api/backoffice/products/")) {
      const prodId = decodeURIComponent(pathname.slice("/api/backoffice/products/".length));
      const idx = db.products.findIndex((p) => p.id === prodId);
      if (idx < 0) {
        sendJson(res, 404, { ok: false, error: "Produk tidak ditemukan." });
        return;
      }
      db.products.splice(idx, 1);
      await persistDb();
      sendJson(res, 200, { ok: true });
      return;
    }

    // Bulk discount
    if (method === "POST" && pathname === "/api/backoffice/bulk-discount") {
      const body = await readJsonBody(req);
      const percent = Math.min(60, Math.max(0, Number(body.percent) || 0));
      for (const p of db.products) {
        if (p.origPrice > 0 && p.category !== "others") {
          const raw = p.origPrice * (1 - percent / 100);
          p.price = Math.max(1000, Math.ceil(raw / 500) * 500);
        }
      }
      await persistDb();
      sendJson(res, 200, { ok: true, products: db.products });
      return;
    }

    // Update store settings & security credentials
    if (method === "PATCH" && pathname === "/api/backoffice/config") {
      const body = await readJsonBody(req);
      const cfg = db.config;
      if (typeof body.storeName === "string" && body.storeName.trim()) cfg.storeName = body.storeName.trim();
      if (typeof body.tagline === "string") cfg.tagline = body.tagline.trim();
      if (typeof body.pickupNote === "string") cfg.pickupNote = body.pickupNote.trim();
      if (typeof body.pickupDefaultName === "string") cfg.pickupDefaultName = body.pickupDefaultName.trim();
      if (typeof body.isOpen === "boolean") cfg.isOpen = body.isOpen;
      if (typeof body.closedReason === "string") cfg.closedReason = body.closedReason.trim();
      if (typeof body.whatsappNumber === "string" && body.whatsappNumber.trim()) {
        cfg.whatsappNumber = normalizePhone(body.whatsappNumber);
      }
      if (typeof body.whatsappChannelUrl === "string") cfg.whatsappChannelUrl = body.whatsappChannelUrl.trim();
      if (body.bagFee !== undefined) cfg.bagFee = Math.max(0, Number(body.bagFee) || 0);
      if (Array.isArray(body.promos)) cfg.promos = body.promos;
      if (body.paymentInfo && typeof body.paymentInfo === "object") {
        cfg.paymentInfo = { ...cfg.paymentInfo, ...body.paymentInfo };
        if (typeof body.paymentInfo.qrisImageData === "string" && body.paymentInfo.qrisImageData) {
          cfg.paymentInfo.qrisImage = body.paymentInfo.qrisImageData;
        }
        if (typeof body.paymentInfo.qrisMerchantName === "string" && body.paymentInfo.qrisMerchantName.trim()) {
          cfg.paymentInfo.qrisTitle = body.paymentInfo.qrisMerchantName.trim();
        }
      }
      if (body.wifiFore && typeof body.wifiFore === "object") {
        cfg.wifiFore = { ...cfg.wifiFore, ...body.wifiFore };
      }
      if (typeof body.newUsername === "string" && /^[a-z0-9_-]{3,24}$/i.test(body.newUsername.trim())) {
        db.adminUsername = body.newUsername.trim().toLowerCase();
      }
      if (typeof body.newPassword === "string" && body.newPassword.trim().length >= 5) {
        db.adminPasswordHash = hashPassword(body.newPassword.trim());
      }
      if (typeof body.adminSecretSlug === "string") {
        const cleanSlug = body.adminSecretSlug.trim().toLowerCase().replace(/[^a-z0-9-]/g, "");
        if (cleanSlug.length >= 5 && !["outlet", "menu", "keranjang", "pesanan", "admin"].includes(cleanSlug)) {
          cfg.adminSecretSlug = cleanSlug;
        }
      }

      await persistDb();
      sendJson(res, 200, { ok: true, config: db.config, adminUsername: db.adminUsername });
      return;
    }

    // Update order status
    if (method === "PATCH" && pathname.startsWith("/api/backoffice/orders/")) {
      const code = decodeURIComponent(pathname.slice("/api/backoffice/orders/".length)).toUpperCase();
      const order = db.orders.find((o) => o.code === code);
      if (!order) {
        sendJson(res, 404, { ok: false, error: "Pesanan tidak ditemukan." });
        return;
      }
      const prevStatus = order.status;
      const body = await readJsonBody(req);
      if (body.status && ["baru", "diproses", "siap", "selesai", "batal"].includes(body.status)) {
        order.status = body.status;
        if (body.status === "batal" && !order.cancelReason) {
          order.cancelReason = body.cancelReason || "dibatalkan toko";
        }
      }
      if (typeof body.forePickupName === "string") order.forePickupName = body.forePickupName.trim().slice(0, 40);
      if (typeof body.foreOrderCode === "string") order.foreOrderCode = body.foreOrderCode.trim().slice(0, 40);
      if (typeof body.adminNote === "string") order.adminNote = body.adminNote.trim().slice(0, 140);
      order.updatedAt = new Date().toISOString();

      if (prevStatus !== "selesai" && order.status === "selesai" && order.customerPhone && !order.stampsAwarded) {
        db.stamps[order.customerPhone] = (db.stamps[order.customerPhone] || 0) + (order.totalQty || 1);
        order.stampsAwarded = true;
      }

      await persistDb();
      sendJson(res, 200, { ok: true, order });
      return;
    }
  }

  sendJson(res, 404, { ok: false, error: "Halaman tidak ditemukan." });
}

async function servePrivateAdmin(req, res, subAsset) {
  const targetFile = subAsset || "admin.html";
  const safePath = path.normalize(path.join(PRIVATE_DIR, targetFile));
  if (!safePath.startsWith(PRIVATE_DIR)) {
    res.writeHead(403);
    res.end("Forbidden");
    return;
  }
  try {
    const stat = await fsp.stat(safePath);
    if (stat.isFile()) {
      const ext = path.extname(safePath).toLowerCase();
      res.writeHead(200, {
        "Content-Type": MIME_TYPES[ext] || "application/octet-stream",
        "Cache-Control": "no-store, no-cache, must-revalidate",
        "X-Robots-Tag": "noindex, nofollow",
        "X-Frame-Options": "DENY"
      });
      fs.createReadStream(safePath).pipe(res);
      return;
    }
  } catch {
    // not found
  }
  res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
  res.end("404 Halaman Tidak Ditemukan");
}

async function serveCustomerOrRoutes(req, res, urlObj) {
  const pathname = decodeURIComponent(urlObj.pathname);
  const secretSlug = db.config.adminSecretSlug || "dapur-gina";
  const secretBase = `/${secretSlug}`;

  // Block guessed admin URLs (/admin, /login, /wp-admin, /dashboard) strictly with 404!
  if (/^\/(admin|wp-admin|login|dashboard|administrator)(\/|$)/i.test(pathname)) {
    res.writeHead(404, { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" });
    res.end(`<!DOCTYPE html><html lang="id"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Halaman Tidak Ditemukan</title><style>body{font-family:system-ui,sans-serif;background:#f6efe0;color:#0d2e93;display:flex;align-items:center;justify-content:center;min-height:100vh;margin:0;text-align:center;padding:20px}.box{background:#fffdf7;border:2px solid #0d2e93;border-radius:18px;padding:32px;max-width:400px;box-shadow:4px 4px 0 #0d2e93}a{display:inline-block;margin-top:16px;padding:10px 20px;background:#ff8826;color:#0a1f66;font-weight:800;text-decoration:none;border-radius:999px;border:2px solid #0d2e93}</style></head><body><div class="box"><h1>404</h1><p>Halaman yang kamu cari tidak tersedia.</p><a href="/">Kembali ke Beranda Jasdor</a></div></body></html>`);
    return;
  }

  // Private Admin Portal served ONLY on Gina's secret URL
  if (pathname === secretBase || pathname === `${secretBase}/`) {
    await servePrivateAdmin(req, res, "admin.html");
    return;
  }
  if (pathname.startsWith(`${secretBase}/assets/`)) {
    const assetName = pathname.slice(`${secretBase}/assets/`.length);
    await servePrivateAdmin(req, res, assetName);
    return;
  }

  // Customer Static Assets in public/
  const reqFile = pathname === "/" ? "/index.html" : pathname;
  const safePath = path.normalize(path.join(PUBLIC_DIR, reqFile));
  if (!safePath.startsWith(PUBLIC_DIR)) {
    res.writeHead(403);
    res.end("Forbidden");
    return;
  }

  try {
    const stat = await fsp.stat(safePath);
    if (stat.isFile()) {
      const ext = path.extname(safePath).toLowerCase();
      res.writeHead(200, {
        "Content-Type": MIME_TYPES[ext] || "application/octet-stream",
        "Cache-Control": ext === ".html" ? "no-cache" : "public, max-age=300"
      });
      fs.createReadStream(safePath).pipe(res);
      return;
    }
  } catch {
    // Check Customer SPA routes ONLY (/outlet, /menu, /keranjang, /pesanan, /pesanan/:code)
  }

  const customerRoutes = [
    /^\/outlet\/?$/,
    /^\/menu\/?$/,
    /^\/keranjang\/?$/,
    /^\/pesanan(\/[A-Za-z0-9-]+)?\/?$/
  ];

  if (customerRoutes.some((rx) => rx.test(pathname))) {
    const indexHtml = path.join(PUBLIC_DIR, "index.html");
    res.writeHead(200, { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-cache" });
    fs.createReadStream(indexHtml).pipe(res);
    return;
  }

  res.writeHead(404, { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" });
  res.end(`<!DOCTYPE html><html lang="id"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Halaman Tidak Ditemukan</title><style>body{font-family:system-ui,sans-serif;background:#f6efe0;color:#0d2e93;display:flex;align-items:center;justify-content:center;min-height:100vh;margin:0;text-align:center;padding:20px}.box{background:#fffdf7;border:2px solid #0d2e93;border-radius:18px;padding:32px;max-width:400px;box-shadow:4px 4px 0 #0d2e93}a{display:inline-block;margin-top:16px;padding:10px 20px;background:#ff8826;color:#0a1f66;font-weight:800;text-decoration:none;border-radius:999px;border:2px solid #0d2e93}</style></head><body><div class="box"><h1>404</h1><p>Halaman tidak ditemukan.</p><a href="/">Ke Beranda Jasdor by Gina</a></div></body></html>`);
}

async function start() {
  await initDb();
  const server = http.createServer(async (req, res) => {
    try {
      const urlObj = new URL(req.url, `http://${req.headers.host || "localhost"}`);
      if (urlObj.pathname === "/healthz" || urlObj.pathname === "/api/health") {
        sendJson(res, 200, { ok: true, status: "healthy", outlets: db.outlets.length, products: db.products.length });
        return;
      }
      if (urlObj.pathname.startsWith("/api/")) {
        await handleApi(req, res, urlObj);
      } else {
        await serveCustomerOrRoutes(req, res, urlObj);
      }
    } catch (err) {
      console.error("Request error:", err);
      if (!res.headersSent) {
        sendJson(res, 500, { ok: false, error: err.message || "Terjadi kesalahan pada server." });
      }
    }
  });

  server.listen(PORT, HOST, () => {
    const slug = db.config.adminSecretSlug || "dapur-gina";
    console.log(`Jasdor by Gina listening on ${HOST}:${PORT}`);
    console.log(`Jasdor by Gina (Customer): http://localhost:${PORT}`);
    console.log(`Jasdor by Gina (Private Backoffice): http://localhost:${PORT}/${slug}`);
  });
}

start();
