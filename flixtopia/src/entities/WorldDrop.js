import { TILE_SIZE, MAX_STACK } from '../core/Constants.js';

/** Kırılan bloktan çıkan eşya ve gem bu kadar saniye sonra alınabilir. Sunucu da bunu kullanır (drops.mjs). */
export const BREAK_PICKUP_SEC = 0.06;

export class WorldDrop {
  constructor({ type, itemId = 0, count = 1, gemValue = 1, x, y, id = null, pickupDelay = BREAK_PICKUP_SEC }) {
    this.type = type; // 'item' | 'gem'
    this.itemId = itemId;
    this.count = count;
    this.gemValue = gemValue;
    this.id = id;
    this.x = (Math.floor(x / TILE_SIZE) + 0.5) * TILE_SIZE;
    this.y = (Math.floor(y / TILE_SIZE) + 0.5) * TILE_SIZE;
    this.pickupDelay = pickupDelay;
    this.age = 0;
    this.bobPhase = Math.random() * Math.PI * 2;
    this.collected = false;
  }

  update(dt) {
    this.age += dt;
    this.pickupDelay = Math.max(0, this.pickupDelay - dt);
  }

  toJSON() {
    return {
      type: this.type,
      itemId: this.itemId,
      count: this.count,
      gemValue: this.gemValue,
      x: Math.round(this.x),
      y: Math.round(this.y),
    };
  }

  static fromJSON(d) {
    return new WorldDrop({
      type: d.type,
      itemId: d.itemId || 0,
      count: d.count || 1,
      gemValue: d.gemValue || 1,
      x: d.x,
      y: d.y,
      id: d.id,
      pickupDelay: BREAK_PICKUP_SEC,
    });
  }
}

export function splitGemsIntoDrops(totalGems, worldX, worldY) {
  const tiers = [100, 50, 10, 5, 1];
  const drops = [];
  let rem = Math.max(0, Math.floor(totalGems));
  for (const tier of tiers) {
    while (rem >= tier) {
      rem -= tier;
      drops.push(
        new WorldDrop({
          type: 'gem',
          gemValue: tier,
          x: worldX,
          y: worldY,
        })
      );
    }
  }
  return drops;
}

// Aynı karede birikince üst kademeye dönüşür: 5×1→5, 2×5→10, 5×10→50, 2×50→100.
export function mergeGemDrops(drops) {
  for (const [from, to] of [[1, 5], [5, 10], [10, 50], [50, 100]]) {
    const piles = new Map();
    for (const d of drops) {
      if (d.collected || d.type !== 'gem' || d.gemValue !== from) continue;
      const key = d.x + ',' + d.y;
      const pile = piles.get(key) || [];
      piles.set(key, pile);
      pile.push(d);
      if (pile.length < to / from) continue;
      for (const old of pile) if (old !== d) old.collected = true;
      d.gemValue = to;
      piles.delete(key);
    }
  }
}

export function mergeNearbyItemDrops(drops) {
  mergeGemDrops(drops);
  for (let i = 0; i < drops.length; i++) {
    const a = drops[i];
    if (a.collected || a.type !== 'item' || a.count >= MAX_STACK) continue;
    for (let j = i + 1; j < drops.length; j++) {
      const b = drops[j];
      if (b.collected || b.type !== 'item' || b.itemId !== a.itemId) continue;
      if (a.x === b.x && a.y === b.y) {
        const space = MAX_STACK - a.count;
        const move = Math.min(space, b.count);
        a.count += move;
        b.count -= move;
        if (b.count <= 0) b.collected = true;
        if (a.count >= MAX_STACK) break;
      }
    }
  }
}
