import { TILE_SIZE, PHYSICS, ITEM_ID, getSeedId } from '../core/Constants.js';
import { getItem } from '../data/ItemDatabase.js';
import { AnimationController } from './AnimationController.js';

const BOT_PROFILES = [
  {
    name: 'ProFarmer',
    skinTone: 0,
    equipped: { hat: ITEM_ID.GAMING_HEADPHONES, hair: ITEM_ID.MESSY_GAMER_HAIR, face: ITEM_ID.COOL_SHADES, shirt: ITEM_ID.MIDNIGHT_PURPLE_HOODIE, pants: ITEM_ID.CARGO_PANTS, shoes: ITEM_ID.AIR_ROBINSONS, hand: ITEM_ID.ZEUS_LIGHTNING, wings: ITEM_ID.COSMIC_CAPE },
    phrases: ['SELL CHANDELIER 20/1 WL!', 'BUYING DIRT SEEDS 200/1 WL!', 'ZEUS BOLT OP!'],
    tradePool: [ITEM_ID.WORLD_LOCK, ITEM_ID.CHANDELIER, getSeedId(ITEM_ID.GRASS), ITEM_ID.WOOD_PLATFORM],
  },
  {
    name: 'WLTrader',
    skinTone: 2,
    equipped: { hat: ITEM_ID.TOP_HAT, hair: ITEM_ID.CURTAIN_HAIR, face: ITEM_ID.GOLDEN_MONOCLE, shirt: ITEM_ID.BLACK_TUXEDO, pants: ITEM_ID.BLUE_JEANS, shoes: ITEM_ID.SPEED_BOOTS, hand: ITEM_ID.RAYMAN_FIST, wings: ITEM_ID.ROYAL_CAPE },
    phrases: ['BUYING ALL RARE SEEDS!', 'CHECK MY VEND!', 'SELLING GOLDEN ANGEL WINGS!'],
    tradePool: [ITEM_ID.WORLD_LOCK, ITEM_ID.ANGEL_WINGS, ITEM_ID.CRYSTAL_BLOCK, ITEM_ID.GOLD_BLOCK],
  },
  {
    name: 'AngelQueen',
    skinTone: 1,
    equipped: { hat: ITEM_ID.GOLDEN_HALO, hair: ITEM_ID.TWIN_TAILS, face: ITEM_ID.ANIME_BLUSH_EYES, shirt: ITEM_ID.RED_HOODIE, pants: ITEM_ID.BLUE_JEANS, shoes: ITEM_ID.AIR_ROBINSONS, hand: ITEM_ID.CADUCEUS, wings: ITEM_ID.GOLDEN_ANGEL_WINGS },
    phrases: ['TRADE ME FOR WLS!', 'BUYING LAVA SEEDS!', 'NICE SET!'],
    tradePool: [ITEM_ID.WORLD_LOCK, ITEM_ID.GOLDEN_CROWN, ITEM_ID.VENDING_MACHINE, ITEM_ID.DISPLAY_BOX],
  },
  {
    name: 'ShadowNinja',
    skinTone: 3,
    equipped: { hat: ITEM_ID.SAMURAI_KABUTO, hair: ITEM_ID.SAMURAI_TOPKNOT, face: ITEM_ID.NINJA_MASK, shirt: ITEM_ID.NINJA_GARB, pants: ITEM_ID.CARGO_PANTS, shoes: ITEM_ID.FIERY_BOOTS, hand: ITEM_ID.KATANA, wings: ITEM_ID.NIGHTMARE_DEVIL_WINGS },
    phrases: ['SELLING GRASS SEEDS 50/1 WL!', 'SPLICE DIRT + ROCK!', 'WHO HAS MAGPLANT?'],
    tradePool: [ITEM_ID.WORLD_LOCK, getSeedId(ITEM_ID.GOLD_BLOCK), getSeedId(ITEM_ID.CHANDELIER), ITEM_ID.BRICK],
  },
  {
    name: 'PhoenixLord',
    skinTone: 4,
    equipped: { hat: ITEM_ID.GOLDEN_CROWN, hair: ITEM_ID.FLAME_HAIR, face: ITEM_ID.FOCUSED_EYES, shirt: ITEM_ID.CYBERPUNK_ARMOR, pants: ITEM_ID.BLUE_JEANS, shoes: ITEM_ID.FIERY_BOOTS, hand: ITEM_ID.DRAGON_HAND, wings: ITEM_ID.PHOENIX_WINGS },
    phrases: ['BUYING DL & BGL!', 'SELLING PHOENIX WINGS!', 'PRO TRADE ONLY!'],
    tradePool: [ITEM_ID.WORLD_LOCK, ITEM_ID.DIAMOND_LOCK, ITEM_ID.NEON_BLOCK, ITEM_ID.BOUNCER],
  },
  {
    name: 'CyberDoc',
    skinTone: 0,
    equipped: { hat: ITEM_ID.CAT_EARS, hair: ITEM_ID.CYBER_NEON_HAIR, face: ITEM_ID.SURGICAL_MASK, shirt: ITEM_ID.DOCTOR_SCRUBS, pants: ITEM_ID.BLUE_JEANS, shoes: ITEM_ID.SPEED_BOOTS, hand: ITEM_ID.PICKAXE, wings: ITEM_ID.JETPACK },
    phrases: ['DONATE PLS :(', 'LOOK AT MY JETPACK!', 'COOL WORLD!'],
    tradePool: [ITEM_ID.WORLD_LOCK, ITEM_ID.DIRT, ITEM_ID.WOOD_BLOCK, ITEM_ID.GLASS_PANE],
  },
];

let nextNpcUid = 1;

export class NpcManager {
  constructor() {
    this.npcs = [];
    this._vendShopTimer = 8;
  }

  clear() {
    this.npcs = [];
  }

  populateForWorld(world) {
    this.clear();
    if (!world) return;
    if (world.name === 'START') {
      this._spawnPresetCount(world, 4);
    } else if (world.name === 'BUYWL') {
      this._spawnPresetCount(world, 6);
    }
  }

  _spawnPresetCount(world, count) {
    const used = new Set();
    for (let i = 0; i < count; i++) {
      const profile = BOT_PROFILES[i % BOT_PROFILES.length];
      let name = profile.name;
      if (used.has(name)) name = `${name}${i + 1}`;
      used.add(name);
      const offsetTiles = (i % 2 === 0 ? 1 : -1) * (2 + Math.floor(i / 2) * 3);
      const sx = Math.max(4, Math.min(world.width - 5, world.spawnX + offsetTiles));
      this.spawnNpc(world, sx, world.spawnY, { ...profile, name });
    }
  }

  spawnRandomBot(world, nearTileX = null, nearTileY = null) {
    const profile = BOT_PROFILES[Math.floor(Math.random() * BOT_PROFILES.length)];
    const existingNames = new Set(this.npcs.map((n) => n.name));
    let name = profile.name;
    let suffix = 2;
    while (existingNames.has(name)) {
      name = `${profile.name}${suffix++}`;
    }
    const tx = nearTileX !== null ? nearTileX : world.spawnX + Math.floor((Math.random() - 0.5) * 10);
    const ty = nearTileY !== null ? nearTileY : world.spawnY;
    return this.spawnNpc(world, Math.max(2, Math.min(world.width - 3, tx)), ty, { ...profile, name });
  }

  spawnNpc(world, tileX, tileY, profile) {
    const npc = {
      uid: nextNpcUid++,
      name: profile.name,
      skinTone: profile.skinTone ?? 0,
      equipped: { ...(profile.equipped || {}) },
      phrases: profile.phrases || ['SELLING ITEMS!', 'TRADE ME!'],
      tradePool: profile.tradePool || [ITEM_ID.WORLD_LOCK],
      w: PHYSICS.PLAYER_WIDTH,
      h: PHYSICS.PLAYER_HEIGHT,
      x: tileX * TILE_SIZE + (TILE_SIZE - PHYSICS.PLAYER_WIDTH) / 2,
      y: tileY * TILE_SIZE + (TILE_SIZE - PHYSICS.PLAYER_HEIGHT),
      vx: 0,
      vy: 0,
      facing: Math.random() > 0.5 ? 1 : -1,
      onGround: false,
      anim: new AnimationController(),
      emote: null,
      emoteTimer: 0,
      speechText: '',
      speechTimer: 0,
      aiMoveDir: 0,
      aiTimer: 1 + Math.random() * 2,
      chatTimer: 2 + Math.random() * 6,
      punchAnimTimer: 0,
    };
    this.npcs.push(npc);
    return npc;
  }

  findAtWorldPos(wx, wy, radius = 24) {
    for (const npc of this.npcs) {
      const cx = npc.x + npc.w / 2;
      const cy = npc.y + npc.h / 2;
      if (Math.hypot(wx - cx, wy - cy) <= radius) {
        return npc;
      }
    }
    return null;
  }

  findByName(query) {
    const q = query.trim().toLowerCase();
    if (!q) return null;
    return (
      this.npcs.find((n) => n.name.toLowerCase() === q) ||
      this.npcs.find((n) => n.name.toLowerCase().includes(q)) ||
      null
    );
  }

  removeNpc(uid) {
    const idx = this.npcs.findIndex((n) => n.uid === uid);
    if (idx !== -1) {
      const [removed] = this.npcs.splice(idx, 1);
      return removed;
    }
    return null;
  }

  makeAllSay(text) {
    for (const npc of this.npcs) {
      npc.speechText = text.slice(0, 100);
      npc.speechTimer = 5.5;
    }
  }

  update(dt, world, onNpcVendBuy) {
    for (const npc of this.npcs) {
      // AI yürüyüş, zıplama & emote kararları
      npc.aiTimer -= dt;
      if (npc.aiTimer <= 0) {
        const roll = Math.random();
        if (roll < 0.35) {
          npc.aiMoveDir = 0;
          npc.aiTimer = 1.2 + Math.random() * 2.2;
          if (Math.random() < 0.35) {
            const emotes = ['dance', 'wave', 'love'];
            npc.emote = emotes[Math.floor(Math.random() * emotes.length)];
            npc.emoteTimer = 2.6;
          }
        } else {
          npc.aiMoveDir = Math.random() > 0.5 ? 1 : -1;
          npc.facing = npc.aiMoveDir;
          npc.aiTimer = 1.0 + Math.random() * 2.6;
        }
      }

      // Ticaret balonları
      npc.chatTimer -= dt;
      if (npc.chatTimer <= 0) {
        npc.speechText = npc.phrases[Math.floor(Math.random() * npc.phrases.length)];
        npc.speechTimer = 4.5;
        npc.chatTimer = 7 + Math.random() * 10;
      }

      if (npc.speechTimer > 0) {
        npc.speechTimer = Math.max(0, npc.speechTimer - dt);
        if (npc.speechTimer <= 0) npc.speechText = '';
      }
      if (npc.emoteTimer > 0) {
        npc.emoteTimer = Math.max(0, npc.emoteTimer - dt);
        if (npc.emoteTimer <= 0) npc.emote = null;
      }



      // Gerçek fizik (yürüme + engel görünce zıplama + yerçekimi + AABB)
      const speed = 115;
      if (npc.aiMoveDir !== 0) {
        npc.vx = npc.aiMoveDir * speed;
        npc.facing = npc.aiMoveDir;
        // Önünde blok varsa zıpla
        const aheadTx = Math.floor((npc.x + (npc.facing > 0 ? npc.w + 4 : -4)) / TILE_SIZE);
        const footTy = Math.floor((npc.y + npc.h - 4) / TILE_SIZE);
        if (npc.onGround && world.isSolid(aheadTx, footTy)) {
          npc.vy = PHYSICS.JUMP_VELOCITY * 0.92;
          npc.onGround = false;
        }
      } else {
        npc.vx *= Math.pow(0.01, dt);
        if (Math.abs(npc.vx) < 4) npc.vx = 0;
      }

      // Ara sıra keyfi zıplama
      if (npc.onGround && Math.random() < 0.004) {
        npc.vy = PHYSICS.JUMP_VELOCITY * 0.9;
        npc.onGround = false;
      }

      npc.vy = Math.min(PHYSICS.MAX_FALL_SPEED, npc.vy + PHYSICS.GRAVITY * dt);

      // X çarpışma
      npc.x += npc.vx * dt;
      const eps = 0.01;
      const topT = Math.floor((npc.y + eps) / TILE_SIZE);
      const botT = Math.floor((npc.y + npc.h - eps) / TILE_SIZE);
      if (npc.vx > 0) {
        const rightT = Math.floor((npc.x + npc.w) / TILE_SIZE);
        for (let ty = topT; ty <= botT; ty++) {
          if (world.isSolid(rightT, ty)) {
            npc.x = rightT * TILE_SIZE - npc.w - eps;
            npc.vx = 0;
            npc.aiMoveDir = -1;
            break;
          }
        }
      } else if (npc.vx < 0) {
        const leftT = Math.floor(npc.x / TILE_SIZE);
        for (let ty = topT; ty <= botT; ty++) {
          if (world.isSolid(leftT, ty)) {
            npc.x = (leftT + 1) * TILE_SIZE + eps;
            npc.vx = 0;
            npc.aiMoveDir = 1;
            break;
          }
        }
      }

      // Y çarpışma
      const prevBottom = npc.y + npc.h;
      npc.y += npc.vy * dt;
      npc.onGround = false;
      const leftT = Math.floor((npc.x + eps) / TILE_SIZE);
      const rightT = Math.floor((npc.x + npc.w - eps) / TILE_SIZE);
      if (npc.vy >= 0) {
        const bT = Math.floor((npc.y + npc.h) / TILE_SIZE);
        for (let tx = leftT; tx <= rightT; tx++) {
          const tileTop = bT * TILE_SIZE;
          if (world.isSolid(tx, bT) || (world.isOneWay(tx, bT) && prevBottom <= tileTop + 3)) {
            npc.y = tileTop - npc.h;
            npc.vy = 0;
            npc.onGround = true;
            break;
          }
        }
      } else {
        const tT = Math.floor(npc.y / TILE_SIZE);
        for (let tx = leftT; tx <= rightT; tx++) {
          if (world.isSolid(tx, tT)) {
            npc.y = (tT + 1) * TILE_SIZE + eps;
            npc.vy = 0;
            break;
          }
        }
      }

      // Dünya sınırları
      const maxX = world.width * TILE_SIZE - npc.w - 32;
      if (npc.x < 32) { npc.x = 32; npc.aiMoveDir = 1; }
      if (npc.x > maxX) { npc.x = maxX; npc.aiMoveDir = -1; }

      npc.anim.update(dt, {
        vx: npc.vx,
        vy: npc.vy,
        onGround: npc.onGround,
        inWater: false,
        onLadder: false,
        isFlying: false,
        emote: npc.emote,
        moveSpeedRef: 115,
      });
    }

    // NPC'lerin dünyadaki stoklu oyuncu Vending Machine'lerinden alışveriş yapması
    if (this.npcs.length > 0 && world.vendingMachines.size > 0 && onNpcVendBuy) {
      this._vendShopTimer -= dt;
      if (this._vendShopTimer <= 0) {
        this._vendShopTimer = 14 + Math.random() * 14;
        const stockedVends = Array.from(world.vendingMachines.entries()).filter(
          ([, v]) => v.itemId > 0 && v.stock > 0 && v.price > 0
        );
        if (stockedVends.length > 0) {
          const [idx, vend] = stockedVends[Math.floor(Math.random() * stockedVends.length)];
          const buyer = this.npcs[Math.floor(Math.random() * this.npcs.length)];
          let qtyBought = 0;
          let wlPaid = 0;
          if (vend.mode === 'per_wl') {
            // X Adet = 1 WL
            if (vend.stock >= vend.price) {
              qtyBought = vend.price;
              wlPaid = 1;
            }
          } else {
            // 1 Adet = X WL (makul fiyatlıysa al)
            if (vend.price <= 250 && vend.stock >= 1) {
              qtyBought = 1;
              wlPaid = vend.price;
            }
          }
          if (qtyBought > 0 && wlPaid > 0) {
            vend.stock -= qtyBought;
            vend.earnedWLs += wlPaid;
            buyer.speechText = `Vending'den ${qtyBought}x ${getItem(vend.itemId).name} aldım!`;
            buyer.speechTimer = 4.0;
            onNpcVendBuy(buyer.name, vend, qtyBought, wlPaid, idx);
          }
        }
      }
    }
  }

  /**
   * 2 Aşamalı Trade Penceresi için NPC'nin piyasa değerine (wlValue) göre otomatik karşı teklifi
   */
  static computeCounterOffer(npc, playerOfferSlots) {
    let totalWL = 0;
    let offeredOnlyLocks = true;
    for (const s of playerOfferSlots) {
      if (!s || s.count <= 0) continue;
      const item = getItem(s.itemId);
      totalWL += (item.wlValue || 0.02) * s.count;
      if (
        s.itemId !== ITEM_ID.WORLD_LOCK &&
        s.itemId !== ITEM_ID.DIAMOND_LOCK &&
        s.itemId !== ITEM_ID.BLUE_GEM_LOCK
      ) {
        offeredOnlyLocks = false;
      }
    }

    if (totalWL < 0.1) return [];

    const npcOffer = [];
    // Eğer oyuncu WL/DL verdiyse NPC kendi havuzundan eşdeğer nadir eşya sunar
    if (offeredOnlyLocks) {
      const pool = (npc.tradePool || [ITEM_ID.CHANDELIER, ITEM_ID.ANGEL_WINGS]).filter(
        (id) => id !== ITEM_ID.WORLD_LOCK && id !== ITEM_ID.DIAMOND_LOCK && id !== ITEM_ID.BLUE_GEM_LOCK
      );
      let remWL = totalWL;
      for (const candidateId of pool) {
        if (npcOffer.length >= 4 || remWL < 0.2) break;
        const def = getItem(candidateId);
        const unit = Math.max(0.05, def.wlValue || 1);
        const qty = Math.min(200, Math.floor(remWL / unit));
        if (qty > 0) {
          npcOffer.push({ itemId: candidateId, count: qty });
          remWL -= qty * unit;
        }
      }
      if (npcOffer.length === 0) {
        const count = Math.min(200, Math.max(1, Math.floor(totalWL * 4)));
        npcOffer.push({ itemId: ITEM_ID.CHANDELIER, count });
      }
      return npcOffer;
    }

    // Eğer oyuncu blok/tohum/eşya verdiyse NPC adil WL / DL teklif eder
    const fairWL = Math.max(1, Math.round(totalWL));
    const dls = Math.floor(fairWL / 100);
    const wls = fairWL % 100;
    if (dls > 0) npcOffer.push({ itemId: ITEM_ID.DIAMOND_LOCK, count: Math.min(200, dls) });
    if (wls > 0) npcOffer.push({ itemId: ITEM_ID.WORLD_LOCK, count: Math.min(200, wls) });
    return npcOffer;
  }
}
