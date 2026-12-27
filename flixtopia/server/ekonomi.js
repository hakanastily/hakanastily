/**
 * Sunucu yetkili ekonomi çekirdeği. HENÜZ server.js'e BAĞLI DEĞİL.
 * Cüzdan: { gems, items: Map(itemId -> adet) }. İstemci miktar değil yalnız niyet gönderir.
 * Her işlem ya tamamen uygulanır ya da hiç uygulanmaz.
 */
const posInt = (n) => Number.isSafeInteger(n) && n > 0;
const createWallet = () => ({ gems: 0, items: new Map() });
const count = (w, id) => w.items.get(id) || 0;

// Yalnız sunucu çağırır (düşen eşya toplama, ödül vb.)
function give(w, id, n) {
  if (!posInt(n) || !Number.isSafeInteger(count(w, id) + n)) return false;
  w.items.set(id, count(w, id) + n);
  return true;
}

// Blok koyma, tohum ekme, eşya tüketme
function take(w, id, n = 1) {
  if (!posInt(n) || count(w, id) < n) return false;
  if (count(w, id) === n) w.items.delete(id);
  else w.items.set(id, count(w, id) - n);
  return true;
}

// Mağaza: fiyat ve ödül sunucudaki katalogdan gelir
function buy(w, catalog, productId) {
  const p = catalog.find((x) => x.id === productId);
  if (!p || p.currency !== 'gems' || w.gems < p.price) return false;
  w.gems -= p.price;
  for (const r of p.rewards) give(w, r.itemId, r.count);
  return true;
}

// Satış makinesi: ödeme ve mal aynı anda el değiştirir, kazanç makinede birikir.
// machine: { itemId, mode: 'per_wl' | 'wl_each', price, stock, earnedWLs }
function vendingBuy(w, machine, wlId, times = 1) {
  if (!posInt(times) || !posInt(machine.price)) return false;
  const perWl = machine.mode === 'per_wl';
  const qty = (perWl ? machine.price : 1) * times;
  const cost = (perWl ? 1 : machine.price) * times;
  if (!posInt(qty) || machine.stock < qty || !take(w, wlId, cost)) return false;
  machine.stock -= qty;
  machine.earnedWLs += cost;
  give(w, machine.itemId, qty);
  return true;
}

module.exports = { createWallet, count, give, take, buy, vendingBuy };
