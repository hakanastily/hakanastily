/**
 * Hile denetimi. Envanter istemcide hesaplandığı için bu bir sınırlamadır, tam koruma değil.
 *  - limitState: gem, eşya ve growtoken artış hızı
 *  - checkItems: mağaza eşyası ve envanter slotu ancak bedeli ödenerek çoğalır
 */
// Mağaza fiyatları (src/systems/StoreSystem.js ve Constants.js ile aynı tutulmalı)
const PRICES = {
  92: 1600, // Pickaxe (Kazma)
  80: 2500, // Angel Wings
  90: 2200, // Air Robinsons
  84: 800, // Top Hat
  97: 650, // Anime Spiky Hair
  85: 400, // Cool Shades
  86: 450, // Red Hoodie
  89: 350, // Blue Jeans
  60: 50, // Bronze Lock
  62: 500, // Silver Lock
  63: 2000, // World Lock (WL)
  303: 3000, // Ruby Lock
  684: 5000, // Rainbow Lock
  682: 8000, // Amethyst Lock
  687: 12000, // Star Lock
  683: 18000, // Opal Lock
  685: 25000, // Obsidian Lock
  686: 35000, // Dragon Lock
};

// Birbirine çevrilen eşyalar tek kalemde sayılır: 1 Diamond Lock = 100 World Lock
const WORTH = { 64: ['63', 100] };

// Bedelli eşyanın tohumu satılmaz; ancak moderatörden gelir ve deftere kendi numarasıyla yazılır
const SEED_OFFSET = 1000; // src/core/Constants.js ile aynı
const isPriced = (id) => Boolean(PRICES[id] || WORTH[id]);
const PRICED_SEEDS = [...Object.keys(PRICES), ...Object.keys(WORTH)].map((id) => [String(Number(id) + SEED_OFFSET), Infinity]);

/** Eşyanın defterdeki karşılığı: [kimlik, adet]; defterde tutulmuyorsa null. */
function ledgerUnit(id, n) {
  if (id > SEED_OFFSET) return isPriced(id - SEED_OFFSET) ? [String(id), n] : null;
  if (WORTH[id]) return [WORTH[id][0], n * WORTH[id][1]];
  return PRICES[id] ? [String(id), n] : null;
}

// ==================== EKONOMİ HIZ SINIRI ====================
// Envanter hâlâ istemcide hesaplanıyor; burada yalnız artış hızı sınırlanır.
const LIMITS = {
  gems: { cap: 10000, rate: 20 }, // [en fazla birikim, saniyede dolan]
  items: { cap: 2000, rate: 5 },
  growtokens: { cap: 50, rate: 1 / 60 },
};
const budgets = new Map();
const grants = new Map(); // moderatörün verdiği: hız sınırının üstüne ek pay

/** Verilen Gem ve eşya sonraki kayıtlarda kırpılmaz. Yalnız artı değer. */
function grant(key, { gems = 0, items = 0 }) {
  const g = grants.get(key) || { gems: 0, items: 0 };
  g.gems += Math.max(0, gems);
  g.items += Math.max(0, items);
  grants.set(key, g);
}

function limitState(key, prev, next) {
  const now = Date.now();
  let b = budgets.get(key);
  if (!b) {
    b = { at: now };
    for (const [n, l] of Object.entries(LIMITS)) b[n] = l.cap;
    budgets.set(key, b);
  }
  for (const [n, l] of Object.entries(LIMITS)) b[n] = Math.min(l.cap, b[n] + ((now - b.at) / 1000) * l.rate);
  b.at = now;

  const int = (v) => (Number.isFinite(v) && v > 0 ? Math.floor(v) : 0);
  const allow = (name, before, after) => {
    const up = Math.max(0, int(after) - int(before));
    let ok = Math.min(up, Math.floor(b[name]));
    b[name] -= ok;
    // Normal pay yetmezse moderatörün verdiği paydan düşer
    const gift = grants.get(key);
    const extra = Math.min(up - ok, gift?.[name] || 0);
    if (extra) {
      gift[name] -= extra;
      ok += extra;
    }
    return int(after) - (up - ok);
  };

  next.gems = allow('gems', prev.gems, next.gems);
  if (next.progression) {
    next.progression.growtokens = allow('growtokens', prev.progression?.growtokens, next.progression.growtokens);
  }
  const have = new Map();
  for (const e of prev.inventory?.items || []) have.set(e.itemId, (have.get(e.itemId) || 0) + int(e.count));
  if (Array.isArray(next.inventory?.items)) {
    for (const e of next.inventory.items) {
      if (!e) continue;
      const before = have.get(e.itemId) || 0;
      e.count = allow('items', before, e.count);
      have.set(e.itemId, Math.max(0, before - e.count)); // aynı eşya iki kez yazılamaz
    }
  }
  return next;
}

// Envanter slotları: src/systems/Slots.js ile aynı tut
const START_SLOTS = 15, SLOT_STEP = 5, MAX_SLOTS = 500;
function savedSlots(inventory) {
  const n = Number.isInteger(inventory?.slots) ? inventory.slots : (inventory?.items?.length || 0);
  const steps = Math.ceil(Math.max(0, n - START_SLOTS) / SLOT_STEP);
  return Math.min(MAX_SLOTS, START_SLOTS + steps * SLOT_STEP);
}
const slotPrice = (slots) => ((slots - START_SLOTS) / SLOT_STEP + 1) * 100;

// ledger: { itemId: meşru olarak sahip olunmuş en yüksek adet }
const SLACK = 500; // iki kayıt arasında kazanılmış olabilecek gem

function checkItems(ledger, prev, next) {
  const items = Array.isArray(next.inventory?.items) ? next.inventory.items.filter(Boolean) : [];
  let wallet = (prev.gems || 0) + SLACK - (next.gems || 0);
  if (next.inventory) {
    // Son kabul edilen slot sayısından ancak ödeyerek yukarı çıkılır, aşağı inilmez
    let slots = savedSlots(prev.inventory);
    while (next.inventory.slots >= slots + SLOT_STEP && slots < MAX_SLOTS && wallet >= slotPrice(slots)) {
      wallet -= slotPrice(slots);
      slots += SLOT_STEP;
    }
    next.inventory.slots = slots;
  }
  for (const [id, price] of [...Object.entries(PRICES), ...PRICED_SEEDS]) {
    const worth = (e) => {
      const unit = ledgerUnit(e.itemId, 1);
      return unit && unit[0] === id ? unit[1] : 0;
    };
    const mine = items.filter(worth).sort((a, b) => worth(a) - worth(b));
    const have = mine.reduce((t, e) => t + e.count * worth(e), 0);
    let extra = have - (ledger[id] || 0);
    while (extra > 0 && wallet >= price) {
      wallet -= price;
      ledger[id] = (ledger[id] || 0) + 1;
      extra -= 1;
    }
    for (const e of mine) {
      const cut = Math.min(e.count, Math.ceil(Math.max(0, extra) / worth(e)));
      e.count -= cut;
      extra -= cut * worth(e);
    }
    const equipped = next.inventory?.equipped || {};
    for (const slot of Object.keys(equipped)) {
      if (String(equipped[slot]) === id && !ledger[id]) equipped[slot] = null;
    }
  }
  if (next.inventory) next.inventory.items = items.filter((e) => e.count > 0);
  return next;
}

module.exports = { PRICES, SEED_OFFSET, isPriced, ledgerUnit, grant, limitState, checkItems, savedSlots, slotPrice };
