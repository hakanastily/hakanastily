/**
 * Slots.js — envanter slot sayısı ve mağazadaki genişletme fiyatı.
 * Araçlar (Yumruk, Anahtar, Çekiç) slot harcamaz. server/hile.js aynı kuralları kullanır, birlikte değiştir.
 */
export const START_SLOTS = 15;
export const SLOT_STEP = 5;
export const MAX_SLOTS = 500;

/** Kayıttaki slot sayısı. Slot bilgisi olmayan eski kayıt, elindeki eşyaların sığacağı kadar slotla başlar. */
export function savedSlots(inventory) {
  const n = Number.isInteger(inventory?.slots) ? inventory.slots : (inventory?.items?.length || 0);
  const steps = Math.ceil(Math.max(0, n - START_SLOTS) / SLOT_STEP);
  return Math.min(MAX_SLOTS, START_SLOTS + steps * SLOT_STEP);
}

/** Sıradaki +5 slotun gem fiyatı: 100, 200, 300... */
export function slotPrice(slots) {
  return ((slots - START_SLOTS) / SLOT_STEP + 1) * 100;
}
