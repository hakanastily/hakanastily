// Otomatın kuralları. İstemci (test modu) ve sunucu (server/otomat.js) aynı işlevi kullanır.
// Kayıt: kare -> { itemId, stock, price: tanesi kaç World Lock, earned: biriken World Lock }
import { ITEM_ID, MAX_MACHINE_STOCK, MAX_STACK } from '../core/Constants.js';
import { getItem, isTool } from '../data/ItemDatabase.js';

const { WORLD_LOCK: WL, DIAMOND_LOCK: DL } = ITEM_ID; // 1 Diamond Lock = 100 World Lock
export const VEND_PRICE_MAX = 20000;
export const emptyVend = () => ({ itemId: 0, stock: 0, price: 0, earned: 0 });
/** İçinde eşya ya da kazanç olan otomat kırılmaz. */
export const vendHolds = (v) => Boolean(v && (v.stock > 0 || v.earned > 0));
export const vendItemOk = (id) => Number.isInteger(id) && id > ITEM_ID.AIR && getItem(id).id === id && !isTool(id) && id !== WL && id !== DL;

const whole = (n, max) => Number.isInteger(n) && n > 0 && n <= max;
const nameOf = (id) => getItem(id).name.replace(/ \(.*/, '');

/** Bedeli World Lock ve Diamond Lock ile öder, gerekirse üstünü World Lock verir. Yetmezse null. */
function pay(total, wl, dl) {
  const most = Math.min(dl, Math.floor(total / 100)); // en az World Lock isteyen ödeme
  if (total - most * 100 <= wl) return [[WL, most * 100 - total], [DL, -most]];
  const d = Math.ceil(total / 100);
  return d <= dl ? [[WL, d * 100 - total], [DL, -d]] : null;
}

const kinds = (items) => [...items.values()].filter((n) => n > 0).length;

/** Çantaya bu kadar daha sığar. */
const room = (bag, id) => {
  const have = bag.items.get(id) || 0;
  return have > 0 || kinds(bag.items) < bag.slots ? Math.max(0, MAX_STACK - have) : 0;
};

/**
 * Otomatta tek işlem. bag: { items: Map(eşya -> adet), slots }.
 * Döner: { error } ya da { vend: yeni kayıt, items: [[eşya, ±adet]], text }. Hiçbir şeyi kendisi değiştirmez.
 * put, price, take ve collect yalnız yöneticinindir; bunu çağıran denetler (VEND_MANAGE).
 */
export const VEND_MANAGE = new Set(['put', 'price', 'take', 'collect']);
export function vendAct(old, msg, bag) {
  const vend = { ...emptyVend(), ...old };
  const done = (items, text = '') => ({ vend, items: items.filter(([, n]) => n), text });
  const { act, itemId, count, price } = msg;

  if (act === 'put') {
    if (!vendItemOk(itemId)) return { error: 'Bu eşya otomata konmaz.' };
    if (vend.stock && vend.itemId !== itemId) return { error: 'Otomatta başka bir eşya var.' };
    if (!whole(price, VEND_PRICE_MAX)) return { error: `Fiyat 1 ile ${VEND_PRICE_MAX} WL arasında olmalı.` };
    if (!whole(count, MAX_STACK) || (bag.items.get(itemId) || 0) < count) return { error: 'Çantanda bu kadar yok.' };
    if (vend.stock + count > MAX_MACHINE_STOCK) return { error: `Otomat en çok ${MAX_MACHINE_STOCK} eşya alır.` };
    Object.assign(vend, { itemId, price, stock: vend.stock + count });
    return done([[itemId, -count]]);
  }
  if (act === 'price') {
    if (!vend.stock) return { error: 'Otomat boş.' };
    if (!whole(price, VEND_PRICE_MAX)) return { error: `Fiyat 1 ile ${VEND_PRICE_MAX} WL arasında olmalı.` };
    vend.price = price;
    return done([]);
  }
  if (act === 'take') {
    const n = Math.min(vend.stock, room(bag, vend.itemId));
    if (!vend.stock) return { error: 'Otomat boş.' };
    if (!n) return { error: 'Çantanda yer yok.' };
    vend.stock -= n;
    return done([[vend.itemId, n]]);
  }
  if (act === 'collect') {
    if (!vend.earned) return { error: 'Kazanç yok.' };
    const d = Math.min(Math.floor(vend.earned / 100), room(bag, DL));
    const after = new Map(bag.items);
    if (d) after.set(DL, (after.get(DL) || 0) + d);
    const w = Math.min(vend.earned - d * 100, room({ items: after, slots: bag.slots }, WL));
    if (!d && !w) return { error: 'Çantanda yer yok.' };
    vend.earned -= d * 100 + w;
    return done([[WL, w], [DL, d]], `${d * 100 + w} WL kazanç alındı.`);
  }
  if (act === 'buy') {
    if (!vend.stock) return { error: 'Otomat boş.' };
    // Alıcının gördüğü eşya ve fiyat bu arada değiştiyse yeni fiyattan satılmaz
    if (vend.itemId !== itemId || vend.price !== price) return { error: 'Otomat değişti, yeniden bak.' };
    if (!whole(count, MAX_STACK)) return { error: 'Geçersiz adet.' };
    if (count > vend.stock) return { error: `Stokta ${vend.stock} tane var.` };
    const total = price * count;
    const paid = pay(total, bag.items.get(WL) || 0, bag.items.get(DL) || 0);
    if (!paid) return { error: `World Lock yetmiyor, ${total} WL gerekli.` };
    const after = new Map(bag.items);
    for (const [id, n] of [...paid, [itemId, count]]) {
      if (!n) continue;
      const left = (after.get(id) || 0) + n;
      if (left > MAX_STACK) return { error: id === WL ? 'Para üstü çantana sığmıyor.' : `En çok ${MAX_STACK} tane taşıyabilirsin.` };
      if (left) after.set(id, left);
      else after.delete(id);
    }
    // Yeni göz açılmıyorsa taşan çanta da alabilir
    if (kinds(after) > Math.max(bag.slots, kinds(bag.items))) return { error: 'Çantanda yer yok.' };
    vend.stock -= count;
    vend.earned += total;
    return done([...paid, [itemId, count]], `${count} ${nameOf(itemId)} aldın, ${total} WL ödedin.`);
  }
  return { error: 'Geçersiz işlem.' };
}
