import { TILE_SIZE, MAX_STACK } from '../core/Constants.js';

export class WorldDrop {
  constructor({ type, itemId = 0, count = 1, gemValue = 1, x, y, vx = 0, vy = -120, pickupDelay = 0.25 }) {
    this.type = type; // 'item' | 'gem'
    this.itemId = itemId;
    this.count = count;
    this.gemValue = gemValue;
    this.x = x;
    this.y = y;
    this.vx = vx;
    this.vy = vy;
    this.pickupDelay = pickupDelay;
    this.age = 0;
    this.bobPhase = Math.random() * Math.PI * 2;
    this.pullTime = 0;
    this.collected = false;
  }

  update(dt, world, player, megaMagnet = false) {
    this.age += dt;
    this.pickupDelay = Math.max(0, this.pickupDelay - dt);

    // Ease-In Yay Eğrili Mıknatıs Çekişi (yumuşak hızlanan kavisli süzülme)
    if (this.pickupDelay <= 0 && player) {
      const pc = player.getCenter();
      const dx = pc.x - this.x;
      const dy = pc.y - this.y;
      const dist = Math.hypot(dx, dy);

      const magnetRadius = megaMagnet ? 260 : 74;
      if (dist < magnetRadius && dist > 1) {
        this.pullTime = Math.min(1, this.pullTime + dt * 3.8);
        // Quadratic ease-in + mesafeye bağlı hızlanma
        const easeIn = this.pullTime * this.pullTime;
        const closeness = 1 - dist / magnetRadius;
        const speed = (megaMagnet ? 220 : 120) + (easeIn * 440) + (closeness * 240);

        const dirX = dx / dist;
        const dirY = dy / dist;
        // Hafif yukarı kavisli yay (arc lift) — çekim başlangıcında yumuşak yükselip oyuncuya süzülür
        const arcLift = Math.sin(this.pullTime * Math.PI) * -55;

        const blend = 1 - Math.exp(-14 * dt);
        this.vx += (dirX * speed - this.vx) * blend;
        this.vy += (dirY * speed + arcLift - this.vy) * blend;

        this.x += this.vx * dt;
        this.y += this.vy * dt;
        return;
      } else {
        this.pullTime = Math.max(0, this.pullTime - dt * 4);
      }
    }

    // Yerçekimi & zemin çarpışması
    this.vy = Math.min(420, this.vy + 900 * dt);
    this.vx *= Math.exp(-3.2 * dt);

    const nextX = this.x + this.vx * dt;
    const txCheck = Math.floor(nextX / TILE_SIZE);
    const tyMid = Math.floor(this.y / TILE_SIZE);
    if (!world.isSolid(txCheck, tyMid)) {
      this.x = nextX;
    } else {
      this.vx = -this.vx * 0.3;
    }

    const nextY = this.y + this.vy * dt;
    const tyFoot = Math.floor((nextY + 8) / TILE_SIZE);
    const txCur = Math.floor(this.x / TILE_SIZE);
    if (this.vy >= 0 && (world.isSolid(txCur, tyFoot) || world.isOneWay(txCur, tyFoot))) {
      this.y = tyFoot * TILE_SIZE - 8;
      if (this.vy > 110) {
        this.vy = -this.vy * 0.28;
      } else {
        this.vy = 0;
      }
    } else {
      this.y = nextY;
    }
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
      vx: 0,
      vy: 0,
      pickupDelay: 0.1,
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
          x: worldX + (Math.random() - 0.5) * 10,
          y: worldY - 4,
          vx: (Math.random() - 0.5) * 130,
          vy: -130 - Math.random() * 110,
          pickupDelay: 0.2,
        })
      );
    }
  }
  return drops;
}

export function mergeNearbyItemDrops(drops) {
  for (let i = 0; i < drops.length; i++) {
    const a = drops[i];
    if (a.collected || a.type !== 'item' || a.count >= MAX_STACK) continue;
    for (let j = i + 1; j < drops.length; j++) {
      const b = drops[j];
      if (b.collected || b.type !== 'item' || b.itemId !== a.itemId) continue;
      if (Math.hypot(a.x - b.x, a.y - b.y) <= TILE_SIZE * 1.5) {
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
