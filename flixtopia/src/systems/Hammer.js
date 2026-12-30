import { ITEM_ID } from '../core/Constants.js';
import { getItem } from '../data/ItemDatabase.js';
import { BlobTiles, NATURAL_TURF, TURF } from '../graphics/BlobTiles.js';

/**
 * Çekiç bloğu kırmaz, biçimini değiştirir. Birleşen blokta ikinci vuruş eski hâline döndürür.
 * Toprağın üç hâli vardır: çıplak, çim, kar. İlk vuruş kendiliğinden gelen örtüyü (NATURAL_TURF)
 * kaldırır, üstünde blok varsa ekler; ikincisi öbür örtüyü koyar, üçüncüsü başa döner. Üstü toprakla kaynaşan toprakta etkisizdir.
 * Döner: 'dirt', 'grass' ve 'snow' toprağın yeni hâli, 'split' ayrıldı, 'join' birleşir, null etkisiz.
 */
export function hammerTile(world, tx, ty) {
  if (!world.inBounds(tx, ty)) return null;
  const id = world.getFG(tx, ty);
  const idx = world.getIndex(tx, ty);
  if (getItem(id).joinsSame) {
    const on = !world.hammered.has(idx);
    world.setHammered(tx, ty, on);
    return on ? 'split' : 'join';
  }
  if (id !== ITEM_ID.DIRT || !BlobTiles.hasTopEdge(world, tx, ty)) return null;
  const now = BlobTiles.turfAt(world, tx, ty);
  const other = NATURAL_TURF === TURF.SNOW ? TURF.GRASS : TURF.SNOW;
  const order = BlobTiles.growsGrass(world, tx, ty) ? [NATURAL_TURF, TURF.BARE, other] : [TURF.BARE, NATURAL_TURF, other];
  const natural = order[0];
  const next = order[(order.indexOf(now) + 1) % 3];
  // İz yalnız kendiliğinden olandan farklıysa tutulur
  const mark = (set, on) => (on ? set.add(idx) : set.delete(idx));
  mark(world.snowed, next === TURF.SNOW && next !== natural);
  mark(world.grassed, next === TURF.GRASS && next !== natural);
  world.setHammered(tx, ty, next === TURF.BARE && next !== natural);
  return ['dirt', 'grass', 'snow'][next];
}
