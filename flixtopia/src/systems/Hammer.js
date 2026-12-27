import { ITEM_ID } from '../core/Constants.js';
import { getItem } from '../data/ItemDatabase.js';
import { BlobTiles } from '../graphics/BlobTiles.js';

/**
 * Çekiç bloğu kırmaz, biçimini değiştirir; ikinci vuruş eski hâline döndürür.
 * Üstünde blok olan toprağa çim ekler; üstü toprakla kaynaşan toprakta etkisizdir.
 * Döner: 'dirt' çim kalktı, 'grass' çim geldi, 'split' ayrıldı, 'join' birleşir, null etkisiz.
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
  const grass = !BlobTiles.hasGrass(world, tx, ty);
  const natural = BlobTiles.growsGrass(world, tx, ty);
  // İz yalnız kendiliğinden olandan farklıysa tutulur
  if (grass && !natural) world.grassed.add(idx);
  else world.grassed.delete(idx);
  world.setHammered(tx, ty, !grass && natural);
  return grass ? 'grass' : 'dirt';
}
