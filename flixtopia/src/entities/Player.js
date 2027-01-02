import { MOD_ONLY, bodyInTile } from '../world/World.js';
import { isLinkDoor } from '../systems/Doors.js';
import {
  TILE_SIZE,
  PHYSICS,
  ITEM_ID,
  LAYER,
  EQUIP_SLOTS,
  PUNCH_COOLDOWN,
  PLACE_COOLDOWN,
  INTERACT_RANGE_TILES,
  WEATHER,
  isSeedId,
  getBlockIdFromSeed,
  getSeedId,
} from '../core/Constants.js';
import { getItem } from '../data/ItemDatabase.js';
import { getWeaponGrip } from '../graphics/CharacterSprites.js';
import { AnimationController } from './AnimationController.js';

export const DRAGON_BREATH_STYLES = {
  dragon_fire: {
    colors: ['#dc2626', '#f97316', '#fde047', '#ffffff'],
    ring: '#f97316',
    width: 14,
    sound: 'fire',
  },
  dragon_emerald: {
    colors: ['#047857', '#10b981', '#86efac', '#ffffff'],
    ring: '#4ade80',
    width: 14,
    sound: 'fire',
  },
  dragon_frost: {
    colors: ['#0284c7', '#38bdf8', '#e0f2fe', '#ffffff'],
    ring: '#7dd3fc',
    width: 14,
    sound: 'frost',
  },
  dragon_gold: {
    colors: ['#b45309', '#eab308', '#fef08a', '#ffffff'],
    ring: '#fde047',
    width: 15,
    sound: 'fire',
  },
  dragon_shadow: {
    colors: ['#3b0764', '#7c3aed', '#e879f9', '#f43f5e'],
    ring: '#a855f7',
    width: 15,
    sound: 'fire',
  },
  dragon_legend: {
    colors: ['#dc2626', '#f97316', '#facc15', '#ffffff'],
    ring: '#fde047',
    width: 20,
    sound: 'legend',
  },
};

// Yerel ve uzak oyuncu aynı süreleri kullanır. Yeni mesaj eskisinin ömrünü uzatmaz.
export class SpeechBubbles {
  messages = [];

  add(text, seconds = 5) {
    this.messages.push({ text: text.slice(0, 120), remaining: seconds });
  }

  /** Balon durdukça ağız oynar (Hero.js). */
  get talking() { return this.messages.length > 0; }

  update(dt) {
    for (let i = this.messages.length - 1; i >= 0; i--) {
      if ((this.messages[i].remaining -= dt) <= 0) this.messages.splice(i, 1);
    }
  }
}

export class Player {
  constructor(spawnTileX, spawnTileY, inventory, skinTone = 0) {
    this.inventory = inventory;
    this.buffs = null;
    this.displayName = 'Mod';
    this.isModerator = true; // isimdeki rozet
    this.isMod = false; // yetki: bedrock ve beyaz kapı
    this.skinTone = skinTone;

    this.w = PHYSICS.PLAYER_WIDTH;
    this.h = PHYSICS.PLAYER_HEIGHT;
    this.petState = { x: 0, y: 0, vx: 0, vy: 0, facing: 1, bobPhase: 0, puffTimer: 2.2 };
    this.anim = new AnimationController();
    this.respawn(spawnTileX, spawnTileY);

    this.facing = 1;
    this.onGround = false;
    this.inWater = false;
    this.onLadder = false;
    this.coyoteTimer = 0;
    this.jumpBufferTimer = 0;
    this.doubleJumpUsed = false;
    this.hazardCooldown = 0;
    this.dying = null; // ölüm efekti sürerken durumu (DeathFx.js)

    this.emote = null;
    this.emoteTimer = 0;
    this.speech = new SpeechBubbles();
    this.isSpeaking = false;
    this.typed = 0; // basılan tuş sayısı (0-255), öteki oyunculara harf ve tık olarak gider

    this.punchCooldown = 0;
    this._punchCounter = 0;
    this.rocketFuel = 0.48;
    this.placeCooldown = 0;
    this.punchTargetX = 0;
    this.punchTargetY = 0;
  }

  get selectedItemId() {
    return this.inventory ? this.inventory.selectedItemId : ITEM_ID.FIST;
  }

  hasDoubleJump() {
    if (!this.inventory) return false;
    for (const slot of EQUIP_SLOTS) {
      const id = this.inventory.equipped[slot];
      if (id && getItem(id).doubleJump) return true;
    }
    return false;
  }

  getSpeedBonus() {
    if (!this.inventory) return 0;
    let total = 0;
    for (const slot of EQUIP_SLOTS) {
      const id = this.inventory.equipped[slot];
      if (id && getItem(id).speedBonus) total += getItem(id).speedBonus;
    }
    if (this.buffs) total += this.buffs.getBonus('speedBonus');
    return Math.min(0.80, total);
  }

  hasSlowFall() {
    if (!this.inventory) return false;
    for (const slot of EQUIP_SLOTS) {
      const id = this.inventory.equipped[slot];
      if (id && getItem(id).slowFall) return true;
    }
    return false;
  }

  getExtraRange() {
    if (!this.inventory) return 0;
    let extra = 0;
    for (const slot of EQUIP_SLOTS) {
      const id = this.inventory.equipped[slot];
      if (id) extra = Math.max(extra, getItem(id).extraRange || 0);
    }
    if (this.buffs) extra += this.buffs.getBonus('extraRange');
    return extra;
  }

  getWoodBonus() {
    if (!this.inventory) return 0;
    let bonus = 0;
    for (const slot of EQUIP_SLOTS) {
      const id = this.inventory.equipped[slot];
      if (id) bonus = Math.max(bonus, getItem(id).woodBonus || 0);
    }
    return bonus;
  }

  getJumpBonus() {
    if (!this.inventory) return 0;
    let bonus = 0;
    for (const slot of EQUIP_SLOTS) {
      const id = this.inventory.equipped[slot];
      if (id) bonus += getItem(id).jumpBonus || 0;
    }
    if (this.buffs) bonus += this.buffs.getBonus('jumpBonus');
    return Math.min(0.55, bonus);
  }

  getAirControlBonus() {
    if (!this.inventory) return 0;
    let b = 0;
    for (const slot of EQUIP_SLOTS) {
      const id = this.inventory.equipped[slot];
      if (id) b = Math.max(b, getItem(id).airControlBonus || 0);
    }
    return b;
  }

  getWaterSpeedMult() {
    if (!this.inventory) return 1;
    let m = 1;
    for (const slot of EQUIP_SLOTS) {
      const id = this.inventory.equipped[slot];
      if (id && getItem(id).waterSpeedMult) m = Math.max(m, getItem(id).waterSpeedMult);
    }
    return m;
  }

  getCharScale() {
    if (!this.inventory) return 1;
    for (const slot of EQUIP_SLOTS) {
      const id = this.inventory.equipped[slot];
      if (id && getItem(id).charScale && getItem(id).charScale !== 1) return getItem(id).charScale;
    }
    return 1;
  }

  getPhantomAlpha() {
    if (!this.inventory) return 1;
    for (const slot of EQUIP_SLOTS) {
      const id = this.inventory.equipped[slot];
      if (id && getItem(id).phantomAlpha && getItem(id).phantomAlpha < 1) return getItem(id).phantomAlpha;
    }
    return 1;
  }

  hasNightVisionGlow() {
    if (!this.inventory) return false;
    for (const slot of EQUIP_SLOTS) {
      const id = this.inventory.equipped[slot];
      if (id && getItem(id).nightVisionGlow) return true;
    }
    return false;
  }

  getGemBonusMult() {
    if (!this.inventory) return 1;
    let bonus = 0;
    for (const slot of EQUIP_SLOTS) {
      const id = this.inventory.equipped[slot];
      if (id && getItem(id).gemBonus) bonus += getItem(id).gemBonus;
    }
    if (this.buffs) bonus += this.buffs.getBonus('gemBonus');
    return 1 + bonus;
  }

  getXpBonusMult() {
    if (!this.inventory) return 1;
    let bonus = 0;
    for (const slot of EQUIP_SLOTS) {
      const id = this.inventory.equipped[slot];
      if (id && getItem(id).xpBonus) bonus += getItem(id).xpBonus;
    }
    if (this.buffs) bonus += this.buffs.getBonus('xpBonus');
    return 1 + bonus;
  }

  getDoubleHarvestChance() {
    if (!this.inventory) return 0;
    let c = 0;
    for (const slot of EQUIP_SLOTS) {
      const id = this.inventory.equipped[slot];
      if (id && getItem(id).doubleHarvestChance) c = Math.max(c, getItem(id).doubleHarvestChance);
    }
    return c;
  }

  getFreeBuildChance() {
    if (!this.inventory) return 0;
    let c = 0;
    for (const slot of EQUIP_SLOTS) {
      const id = this.inventory.equipped[slot];
      if (id && getItem(id).freeBuildChance) c = Math.max(c, getItem(id).freeBuildChance);
    }
    return c;
  }

  getSpliceDoubleChance() {
    if (!this.inventory) return 0;
    let c = 0;
    for (const slot of EQUIP_SLOTS) {
      const id = this.inventory.equipped[slot];
      if (id && getItem(id).spliceDoubleChance) c = Math.max(c, getItem(id).spliceDoubleChance);
    }
    return c;
  }

  isNightBoostActive(world) {
    if (!this.inventory) return false;
    let hasBoost = false;
    for (const slot of EQUIP_SLOTS) {
      const id = this.inventory.equipped[slot];
      if (id && getItem(id).nightBoost) hasBoost = true;
    }
    if (!hasBoost) return false;
    const darkWeathers = new Set([
      WEATHER.NIGHT, WEATHER.SPOOKY, WEATHER.MIDNIGHT_PURPLE,
      WEATHER.GALAXY, WEATHER.GHOST, WEATHER.CITY, WEATHER.MATRIX,
    ]);
    return (world && darkWeathers.has(world.sky)) || this.y > 26 * TILE_SIZE;
  }

  isLavaImmune() {
    if (!this.inventory) return false;
    for (const slot of EQUIP_SLOTS) {
      const id = this.inventory.equipped[slot];
      if (id && getItem(id).lavaImmune) return true;
    }
    return false;
  }

  hasStormEvery5() {
    if (!this.inventory) return false;
    for (const slot of EQUIP_SLOTS) {
      const id = this.inventory.equipped[slot];
      if (id && getItem(id).stormEvery5) return true;
    }
    return false;
  }

  getGravityScale() {
    if (!this.inventory) return 1;
    let s = 1;
    for (const slot of EQUIP_SLOTS) {
      const id = this.inventory.equipped[slot];
      if (id && getItem(id).gravityScale) s *= getItem(id).gravityScale;
    }
    return s;
  }

  hasIceControl() {
    if (!this.inventory) return false;
    const sid = this.inventory.equipped.shoes;
    return Boolean(sid && getItem(sid).iceControl);
  }

  getIceSpeedBonus() {
    if (!this.inventory) return 0;
    const sid = this.inventory.equipped.shoes;
    return sid ? getItem(sid).iceSpeedBonus || 0 : 0;
  }

  hasSpringJumpFx() {
    if (!this.inventory) return false;
    const sid = this.inventory.equipped.shoes;
    return Boolean(sid && getItem(sid).springJumpFx);
  }

  hasRocketBoots() {
    if (!this.inventory) return false;
    const sid = this.inventory.equipped.shoes;
    return Boolean(sid && getItem(sid).rocketBootsBoost);
  }

  getShoeTrailColors() {
    if (!this.inventory || !this.inventory.equipped.shoes) return null;
    return getItem(this.inventory.equipped.shoes).shoeTrailColors || null;
  }

  getRingEffect() {
    if (!this.inventory || !this.inventory.equipped.ring) return null;
    return getItem(this.inventory.equipped.ring).ringEffect || null;
  }

  hasFireTrail() {
    if (!this.inventory) return false;
    for (const slot of EQUIP_SLOTS) {
      const id = this.inventory.equipped[slot];
      if (id && getItem(id).fireTrail) return true;
    }
    return false;
  }

  getShoeTrailColor() {
    if (!this.inventory) return 'rgba(255,255,255,0.85)';
    if (this.inventory.equipped.shoes === ITEM_ID.SPEED_BOOTS) return '#22d3ee';
    if (this.inventory.equipped.shoes === ITEM_ID.FIERY_BOOTS) return '#f97316';
    return '#fef08a';
  }

  /**
   * PASİF KIRMA GÜCÜ: Takılı TÜM eşyalar arasındaki EN YÜKSEK punchPower geçerlidir!
   * Kazma bunu kullanmaz, kazma efekti verir (hasDigEffect).
   */
  getPunchPower() {
    if (!this.inventory) return 1;
    let power = 1;
    let bonus = 0;
    for (const slot of EQUIP_SLOTS) {
      const id = this.inventory.equipped[slot];
      if (id) {
        const def = getItem(id);
        power = Math.max(power, def.punchPower || 1);
        bonus += def.punchPowerBonus || 0;
      }
    }
    if (this.buffs) bonus += this.buffs.getBonus('punchPowerBonus');
    return power + bonus;
  }

  /** Takılı eşyalardan biri kazma efekti veriyor mu (`digEffect: true`). Birden çok eşyada etki katlanmaz. */
  hasDigEffect() {
    return Boolean(this.inventory) && EQUIP_SLOTS.some((slot) => {
      const id = this.inventory.equipped[slot];
      return id && getItem(id).digEffect;
    });
  }

  /**
   * PASİF 3-BLOK KIRMA: Rayman's Fist veya Dragon of Legend takılıysa, görsel efekt başka bir eşyada
   * (ör. son takılan Focused Eyes) olsa bile 3-blok kırma mekaniği aktif kalır!
   */
  hasMultiBreak() {
    if (!this.inventory) return false;
    for (const slot of EQUIP_SLOTS) {
      const id = this.inventory.equipped[slot];
      if (id && getItem(id).raymanPunch) return true;
    }
    return false;
  }

  /**
   * AKTİF GÖRSEL VURUŞ EFEKTİ (EN SON TAKILAN KAZANIR!):
   * Örnek: Zeus takıp üstüne Focused Eyes takınca Focused Eyes lazeri geçerli olur;
   * Focused Eyes takıp üstüne Zeus takınca Zeus şimşeği geçerli olur.
   */
  getActiveVisualPunchEffect() {
    if (!this.inventory) return null;
    const item = this.inventory.getLatestVisualPunchEffectItem();
    return item ? item.punchEffectId : null;
  }

  respawn(spawnTileX, spawnTileY) {
    this.dying = null;
    this.x = spawnTileX * TILE_SIZE + (TILE_SIZE - this.w) / 2;
    this.y = spawnTileY * TILE_SIZE + (TILE_SIZE - this.h);
    this.vx = 0;
    this.vy = 0;
    this.doubleJumpUsed = false;
    this.petState.x = this.x - 24;
    this.petState.y = this.y - 8;
    this.petState.vx = 0;
    this.petState.vy = 0;
    if (this.anim) {
      this.anim.scaleX = 1;
      this.anim.scaleY = 1;
      this.anim.tilt = 0;
      this.anim.targetTilt = 0;
    }
  }

  say(text) {
    this.speech.add(text);
  }

  triggerEmote(emoteName) {
    this.emote = emoteName;
    this.emoteTimer = 4.2;
  }

  getCenter() {
    return { x: this.x + this.w / 2, y: this.y + this.h / 2 };
  }

  _computeAimAngle(targetX, targetY) {
    const c = this.getCenter();
    const dx = Math.abs(targetX - c.x);
    const dy = targetY - c.y;
    return Math.atan2(dy, Math.max(12, dx));
  }

  _getCurrentSwingStyle(overrideToolId = null) {
    const id = overrideToolId || (this.inventory ? this.inventory.equipped.hand : null);
    if (!id) return 'bare_fist';
    const grip = getWeaponGrip(id);
    return grip ? grip.style : 'bare_fist';
  }

  /** Vurma ve koyma menzili, kare olarak. 2,85 ile karakterin çevresinde 5×5 kare eder. */
  getReach(world = null) {
    return INTERACT_RANGE_TILES + this.getExtraRange() + (this.isNightBoostActive(world) ? 1 : 0);
  }

  canReachTile(tx, ty, mod, world = null) {
    if (mod && mod.infiniteRange) return true;
    // Piksel konumundan değil, durulan kareden ölçülür; yoksa karakter kayınca iki yan eşit kalmaz
    const center = this.getCenter();
    const dx = tx - Math.floor(center.x / TILE_SIZE);
    const dy = ty - Math.floor(center.y / TILE_SIZE);
    return Math.hypot(dx, dy) <= this.getReach(world);
  }

  overlapsTile(tx, ty) {
    return bodyInTile(this.x, this.y, tx, ty);
  }

  /** Katı blok, içinde bir oyuncu duran kareye konmaz (kendisi ya da başkası). */
  _bodyInWay(item, tx, ty, mod, callbacks) {
    return item.solid && ((!mod?.flyNoClip && this.overlapsTile(tx, ty)) || Boolean(callbacks.playerAt?.(tx, ty)));
  }

  update(dt, ctx) {
    const { world, input, physics, camera, viewW, viewH, particles, effects, atlas, mod, audio, nowSec, callbacks } = ctx;
    if (this.dying) return; // ölüyken hareket ve vuruş yok

    this.hazardCooldown = Math.max(0, this.hazardCooldown - dt);
    physics.stepEntity(this, world, input, dt, particles, mod, audio, callbacks);

    this.punchCooldown = Math.max(0, this.punchCooldown - dt);
    this.placeCooldown = Math.max(0, this.placeCooldown - dt);

    if (this.emoteTimer > 0) {
      this.emoteTimer = Math.max(0, this.emoteTimer - dt);
      if (this.emoteTimer <= 0) this.emote = null;
    }
    this.speech.update(dt);
    this.anim.talking = this.speech.talking;

    this.anim.update(dt, {
      vx: this.vx,
      vy: this.vy,
      onGround: this.onGround,
      inWater: this.inWater,
      onLadder: this.onLadder,
      isFlying: Boolean(mod && mod.flyNoClip),
      emote: this.emote,
      moveSpeedRef: PHYSICS.MOVE_SPEED,
    });

    // Infernal Flame Hair (#142) minik kor partikülleri
    if (this.inventory && this.inventory.equipped.hair === ITEM_ID.FLAME_HAIR && particles && Math.random() < 0.14) {
      particles.spawnDust(this.x + this.w / 2 + (Math.random() - 0.5) * 10, this.y - 6, 1, Math.random() < 0.5 ? '#f97316' : '#fde047');
    }
    // Ancient Relic & Ring ortam parıltıları
    if (this.inventory && particles) {
      const relicId = this.inventory.equipped.relic;
      if (relicId && Math.random() < 0.11) {
        const rDef = getItem(relicId);
        const cols = rDef.trailColors || ['#fef08a'];
        const col = cols[Math.floor(Math.random() * cols.length)];
        particles.spawnDust(this.x + this.w / 2 - this.facing * 14 + (Math.random() - 0.5) * 8, this.y - 12 + (Math.random() - 0.5) * 6, 1, col);
      }
      if (this.inventory.equipped.ring === ITEM_ID.RING_PHANTOM && Math.random() < 0.08) {
        particles.spawnDust(this.x + this.w / 2 + (Math.random() - 0.5) * 12, this.y + 8, 1, '#fef08a');
      }
      if (this.buffs) {
        if (this.buffs.hasFlag('cloverAura') && Math.random() < 0.14) {
          particles.spawnDust(this.x + this.w / 2 + (Math.random() - 0.5) * 18, this.y + Math.random() * 20, 1, '#4ade80');
        }
        if (this.buffs.hasFlag('fireBreath') && Math.random() < 0.12) {
          particles.spawnFlameSparks(this.x + this.w / 2 + this.facing * 9, this.y + 9, 2);
        }
        const bTrail = this.buffs.getTrailColor();
        if (bTrail && Math.abs(this.vx) > 60 && Math.random() < 0.28) {
          particles.spawnDust(this.x + this.w / 2 - this.facing * 8, this.y + this.h - 4, 1, bTrail);
        }
      }
    }
    this._updatePetCompanion(dt, particles);
    this._handleWorldInteraction(world, input, camera, viewW, viewH, particles, effects, atlas, mod, audio, nowSec, callbacks);
  }

  _updatePetCompanion(dt, particles) {
    const petId = this.inventory ? this.inventory.equipped.pet : null;
    if (!petId) return;

    const petDef = getItem(petId);
    const p = this.petState;
    p.bobPhase += dt * 5.2;

    const kind = petDef.petKind || 'fly';
    let targetX = this.x + this.w / 2 - this.facing * 34;
    let targetY = this.y - 10 + Math.sin(p.bobPhase) * 4.5;

    if (kind === 'orbit') {
      // Void Star Wisp: karakterin etrafında akıcı yörünge çizer!
      const orbitAng = p.bobPhase * 0.55;
      targetX = this.x + this.w / 2 + Math.cos(orbitAng) * 26;
      targetY = this.y + 4 + Math.sin(orbitAng * 1.4) * 13;
    } else if (kind === 'hop' || kind === 'slime') {
      const dxPreview = targetX - p.x;
      const moving = Math.abs(dxPreview) > 4;
      const baseFootY = this.y + this.h - 14;
      const hopHeight = kind === 'slime' ? 12 : 9;
      const hopArc = moving || kind === 'slime' ? Math.abs(Math.sin(p.bobPhase * (kind === 'slime' ? 1.5 : 2.2))) * hopHeight : 0;
      targetY = baseFootY - hopArc;
    } else if (kind === 'swim') {
      // Floating Golden Koi: havada suyun içindeymiş gibi kıvrılarak yüzer!
      targetX = this.x + this.w / 2 - this.facing * 34;
      targetY = this.y - 2 + Math.sin(p.bobPhase * 1.1) * 7;
    }

    const dx = targetX - p.x;
    const dy = targetY - p.y;
    const stiffness = kind === 'hop' || kind === 'slime' ? 85 : 58;
    const damping = kind === 'hop' || kind === 'slime' ? 12.5 : 9.2;

    p.vx += dx * stiffness * dt;
    p.vy += dy * stiffness * dt;
    const damp = Math.exp(-damping * dt);
    p.vx *= damp;
    p.vy *= damp;
    p.x += p.vx * dt;
    p.y += p.vy * dt;

    if (Math.hypot(dx, dy) > 280) {
      p.x = targetX;
      p.y = targetY;
      p.vx = 0;
      p.vy = 0;
    }

    p.facing = Math.abs(p.vx) > 12 ? (p.vx >= 0 ? 1 : -1) : this.facing;

    if (particles) {
      p.puffTimer -= dt;
      if ((petId === ITEM_ID.PET_MINI_DRAGON || petId === ITEM_ID.PET_GOLDEN_DRAGON || petId === ITEM_ID.PET_SHADOW_DRAGON || petId === ITEM_ID.PET_FROST_DRAGON) && p.puffTimer <= 0) {
        p.puffTimer = 2.3 + Math.random() * 2.0;
        const cols = petDef.trailColors || ['#f97316', '#fde047'];
        particles.spawnColoredSparks(p.x + p.facing * 12, p.y - 2, cols, 5);
      } else if (petDef.trailColors && Math.random() < 0.11) {
        const col = petDef.trailColors[Math.floor(Math.random() * petDef.trailColors.length)];
        particles.spawnDust(p.x, p.y + 4, 1, col);
      }
    }
  }

  _handleWorldInteraction(world, input, camera, viewW, viewH, particles, effects, atlas, mod, audio, nowSec, callbacks) {
    if (!input.mouse.inside || input.isInputLocked()) return;
    // Sağ ve sol tık aynı işi yapar. pressed: bu adımda basıldı; hızlı tıklama iki adım arasında kaybolmasın
    const pressed = Boolean(input.mouse.leftJustPressed || input.mouse.rightJustPressed);
    if (!input.mouse.leftDown && !input.mouse.rightDown && !pressed) return;

    const worldPos = camera.screenToWorld(input.mouse.screenX, input.mouse.screenY, viewW, viewH);
    const tx = Math.floor(worldPos.x / TILE_SIZE);
    const ty = Math.floor(worldPos.y / TILE_SIZE);
    const center = this.getCenter();
    const selectedId = this.selectedItemId;

    if (selectedId === ITEM_ID.WRENCH && pressed) {
      if (callbacks.onWrenchSelf && callbacks.onWrenchSelf(worldPos.x, worldPos.y)) return;
      if (callbacks.onWrenchPlayer && callbacks.onWrenchPlayer(worldPos.x, worldPos.y)) return;
    }

    const selDefPre = getItem(selectedId);
    if (selDefPre.usable && selDefPre.useKind && selDefPre.useKind !== 'bio_spray' && selDefPre.useKind !== 'fossil_kit' && pressed) {
      if (callbacks.onUseItem) callbacks.onUseItem(selectedId);
      return;
    }
    if (!world.inBounds(tx, ty) || !this.canReachTile(tx, ty, mod, world)) return;

    const targetCx = (tx + 0.5) * TILE_SIZE;
    const targetCy = (ty + 0.5) * TILE_SIZE;
    this.facing = targetCx >= center.x ? 1 : -1;
    this.aimX = worldPos.x;
    this.aimY = worldPos.y;

    const item = getItem(selectedId);

    // İçinde durulan bağlı kapı tıklamayla doğrudan geçirir, başkasının kilitli yerinde de. Kırmak için yan kareden vurulur.
    if (selectedId === ITEM_ID.FIST) {
      if (pressed) this._doorClick = false;
      if (this._doorClick) return; // basılı kalan fare varılan yerdeki kapıya vurmasın
      const own = tx === Math.floor(center.x / TILE_SIZE) && ty === Math.floor(center.y / TILE_SIZE);
      if (own && pressed && isLinkDoor(getItem(world.getFG(tx, ty))) && callbacks.onDoor?.(world.getIndex(tx, ty))) {
        this._doorClick = true;
        return;
      }
      // Başkasının otomatına yumrukla tıklamak da satın alma penceresini açar
      if (pressed && world.getFG(tx, ty) === ITEM_ID.OTOMAT && callbacks.onVend?.(tx, ty)) {
        this._doorClick = true;
        return;
      }
    }

    const placingId = selectedId === ITEM_ID.MAGPLANT_REMOTE
      ? world.magplants.get(this.inventory.linkedMagplant?.tileIndex)?.itemId : selectedId;
    // Dolu kareye hiçbir eşya yeniden denenmez: kol oynamaz, basılı tutunca ileti tekrarlanmaz.
    // Altı boş kareye tohum denemesinde kol hareketi kalır.
    const placing = placingId && (isSeedId(placingId) || [LAYER.FG, LAYER.BG].includes(getItem(placingId).layer));
    // Bir basışta aynı kareye tek ekim yapılır; birleşen ağaca ikinci tohum kendiliğinden gitmez
    if (pressed) this._plantedIdx = -1;
    if (placing && isSeedId(placingId) && this._plantedIdx === world.getIndex(tx, ty)) return;
    const placeError = placing ? world.placeError(tx, ty, placingId) : null;
    if (placeError && placeError !== 'no_support') {
      if (placeError === 'no_recipe' && pressed) {
        callbacks.onNotice?.('Bu iki tohum birbiriyle aşılanamıyor (tarif yok).', 'error');
      }
      return;
    }

    let useOnly = false; // başkasının yerindeki zar gibi oyuncak çalışır ama kırılmaz
    // Ortak dünyada başkasının kilitli yeri değişmez, yumruk yalnız vurur (Wrench kendi penceresinde ayrılır)
    if (callbacks.canEdit && selectedId !== ITEM_ID.WRENCH) {
      const punching = selectedId === ITEM_ID.FIST;
      const toy = punching && /^(dice|roulette|note_block|boombox|magical_bell)$/.test(getItem(world.getFG(tx, ty)).machineType || '');
      // Yumruk basılı tutulurken neden aynı ileti tekrar tekrar yazılmaz
      const editable = callbacks.canEdit(tx, ty, punching ? null : item, toy || (punching && !pressed));
      useOnly = toy && !editable;
      if (!toy && !editable) {
        if (punching) this._punchLocked(tx, ty, targetCx, targetCy, world, particles, audio, callbacks);
        else if (selectedId === ITEM_ID.HAMMER && pressed) {
          this._swingHammer(tx, ty, targetCx, targetCy, callbacks);
        }
        else if (!this.placeCooldown && (item.layer === LAYER.FG || item.layer === LAYER.BG || selectedId === ITEM_ID.MAGPLANT_REMOTE)) {
          this._placeMotion(tx, ty, world, particles, callbacks);
        }
        return;
      }
    }

    // 1. Bio-Growth Spray (#317) -> Büyümekte olan ağaca tıkla: kalan süreyi %50 kısalt!
    if (selectedId === ITEM_ID.CHEM_BIO_SPRAY && pressed) {
      if (callbacks.onBioSprayTree) callbacks.onBioSprayTree(tx, ty);
      return;
    }

    // 2. Excavator Fossil Kit (#344) -> Rock / Dark Stone / Basalt bloğuna tıkla: Polished Dragon Fossil çıkar!
    if (selectedId === ITEM_ID.TOOL_FOSSIL_KIT && pressed) {
      if (callbacks.onFossilKitRock) callbacks.onFossilKitRock(tx, ty);
      return;
    }

    // 3. Tüketilebilir Buff, Yemek, Nano-Thingy, Bilet & Gacha Kutusu -> Seçiliyken tıkla ve kullan!
    if (item.usable && item.useKind && item.useKind !== 'bio_spray' && item.useKind !== 'fossil_kit' && pressed) {
      if (callbacks.onUseItem) callbacks.onUseItem(selectedId);
      return;
    }

    // 4. Balıkçılık: Olta takılıyken (veya seçiliyken) Water bloğuna sol tıkla -> Balıkçılık Refleks Mini Oyunu!
    const handId = this.inventory ? this.inventory.equipped.hand : null;
    const holdingRod =
      handId === ITEM_ID.HAND_BAMBOO_ROD ||
      handId === ITEM_ID.HAND_GOLDEN_ROD ||
      selectedId === ITEM_ID.HAND_BAMBOO_ROD ||
      selectedId === ITEM_ID.HAND_GOLDEN_ROD;
    if (holdingRod && pressed && world.getFG(tx, ty) === ITEM_ID.WATER) {
      const isGoldenRod = handId === ITEM_ID.HAND_GOLDEN_ROD || selectedId === ITEM_ID.HAND_GOLDEN_ROD;
      if (callbacks.onFishWater) callbacks.onFishWater(isGoldenRod, tx, ty);
      return;
    }

    if (selectedId === ITEM_ID.FIST) {
      this._tryPunch(tx, ty, targetCx, targetCy, world, camera, particles, effects, atlas, mod, audio, nowSec, callbacks, useOnly);
      return;
    }

    if (selectedId === ITEM_ID.WRENCH) {
      if (this.placeCooldown > 0) return;
      this.placeCooldown = 0.28;
      if (callbacks.onWrenchTile) callbacks.onWrenchTile(tx, ty);
      return;
    }

    if (selectedId === ITEM_ID.HAMMER) {
      if (!pressed) return; // basılı tutunca aynı blok gidip gelmesin
      this._swingHammer(tx, ty, targetCx, targetCy, callbacks);
      if (callbacks.onHammerTile) callbacks.onHammerTile(tx, ty);
      return;
    }

    if (selectedId === ITEM_ID.MAGPLANT_REMOTE) {
      this._tryMagplantRemotePlace(tx, ty, targetCx, targetCy, world, particles, mod, audio, callbacks);
      return;
    }

    if (isSeedId(selectedId)) {
      if (placeError && pressed) {
        callbacks.onNotice?.('Tohum ekmek için altında zemin veya platform olmalı.', 'error');
      }
      this._tryPlantOrSplice(tx, ty, targetCx, targetCy, selectedId, world, particles, mod, audio, callbacks);
      return;
    }

    if (item.layer === LAYER.FG || item.layer === LAYER.BG) {
      this._tryPlace(tx, ty, targetCx, targetCy, item, world, particles, mod, audio, callbacks);
    }
  }

  /**
   * Tek merkezli görsel vuruş efekti oynatıcı (hem lokal oyuncu hem online uzak oyuncular kullanır!)
   */
  static playVisualPunchEffect(effectId, originX, originY, eyeX, eyeY, targetX, targetY, dir, aimAngle, effects, particles, audio) {
    return; // eşyaya özel vuruş animasyonları kapalı

    if (effectId === 'laser_eyes') {
      effects.addLaser(eyeX, eyeY, targetX, targetY, '#ef4444');
      if (audio) audio.playLaser();
      return;
    }
    if (effectId === 'zeus') {
      effects.addZeusBolt(originX, originY, targetX, targetY);
      effects.addEnergyRing(targetX, targetY, '#fde047', 24);
      if (audio) audio.playLaser();
      return;
    }
    if (effectId === 'rayman') {
      effects.addEnergyRing(targetX, targetY, '#38bdf8', 28);
      return;
    }
    if (effectId === 'katana') {
      effects.addSlash(originX + dir * 2, originY + Math.sin(aimAngle) * 6, dir, aimAngle, '#ffffff', '#e0f2fe', '#38bdf8');
      return;
    }
    if (effectId === 'flame_scythe') {
      effects.addSlash(originX + dir * 3, originY + Math.sin(aimAngle) * 6, dir, aimAngle, '#fef9c3', '#f97316', '#dc2626');
      if (particles) particles.spawnFlameSparks(targetX, targetY, 8);
      return;
    }
    if (effectId === 'dragon_hand') {
      if (particles) particles.spawnFlameSparks(targetX, targetY, 12);
      effects.addEnergyRing(targetX, targetY, '#ef4444', 28);
      return;
    }
    if (effectId === 'caduceus') {
      if (particles) particles.spawnColoredSparks(targetX, targetY, ['#4ade80', '#fde047', '#ffffff'], 8);
      effects.addEnergyRing(targetX, targetY, '#4ade80', 22);
      return;
    }
    if (effectId === 'pickaxe') {
      if (particles) particles.spawnPunchSparks(targetX, targetY, false);
      effects.addEnergyRing(targetX, targetY, '#cbd5e1', 20);
      return;
    }
    if (effectId === 'golden_pickaxe') {
      if (particles) particles.spawnColoredSparks(targetX, targetY, ['#facc15', '#fef08a', '#ffffff'], 10);
      effects.addEnergyRing(targetX, targetY, '#facc15', 24);
      return;
    }
    if (effectId === 'diamond_pickaxe') {
      if (particles) particles.spawnColoredSparks(targetX, targetY, ['#22d3ee', '#e0f2fe', '#fde047'], 12);
      effects.addEnergyRing(targetX, targetY, '#22d3ee', 26);
      return;
    }
    if (effectId === 'frost_scythe') {
      effects.addSlash(originX + dir * 3, originY + Math.sin(aimAngle) * 6, dir, aimAngle, '#ffffff', '#7dd3fc', '#0284c7');
      if (particles) particles.spawnColoredSparks(targetX, targetY, ['#e0f2fe', '#38bdf8', '#ffffff'], 10);
      return;
    }
    if (effectId === 'shadow_katana') {
      effects.addSlash(originX + dir * 2, originY + Math.sin(aimAngle) * 6, dir, aimAngle, '#f3e8ff', '#a855f7', '#18181b');
      if (particles) particles.spawnColoredSparks(targetX, targetY, ['#a855f7', '#581c87', '#e879f9'], 9);
      return;
    }
    if (effectId === 'ice_blade') {
      effects.addSlash(originX + dir * 2, originY + Math.sin(aimAngle) * 6, dir, aimAngle, '#ffffff', '#bae6fd', '#38bdf8');
      if (particles) particles.spawnColoredSparks(targetX, targetY, ['#bae6fd', '#38bdf8', '#ffffff'], 9);
      return;
    }
    if (effectId === 'saber_cyan') {
      effects.addSlash(originX + dir * 3, originY + Math.sin(aimAngle) * 6, dir, aimAngle, '#ffffff', '#67e8f9', '#06b6d4');
      if (particles) particles.spawnGemSpark(targetX, targetY, '#22d3ee');
      if (audio) audio.playLaser();
      return;
    }
    if (effectId === 'saber_purple') {
      effects.addSlash(originX + dir * 3, originY + Math.sin(aimAngle) * 6, dir, aimAngle, '#ffffff', '#d8b4fe', '#7c3aed');
      if (particles) particles.spawnGemSpark(targetX, targetY, '#a855f7');
      if (audio) audio.playLaser();
      return;
    }
    if (effectId === 'excalibur') {
      effects.addSlash(originX + dir * 3, originY + Math.sin(aimAngle) * 6, dir, aimAngle, '#ffffff', '#fef08a', '#eab308');
      if (particles) particles.spawnColoredSparks(targetX, targetY, ['#fef08a', '#facc15', '#ffffff'], 11);
      return;
    }
    if (effectId === 'void_staff') {
      effects.addEnergyOrb(originX, originY, targetX, targetY, '#7c3aed', '#f3e8ff');
      effects.addEnergyRing(targetX, targetY, '#a855f7', 26);
      if (particles) particles.spawnColoredSparks(targetX, targetY, ['#7c3aed', '#c084fc', '#22d3ee'], 10);
      if (audio) audio.playLaser();
      return;
    }
    if (effectId === 'plasma_hammer') {
      effects.addEnergyRing(targetX, targetY, '#22d3ee', 36);
      effects.addEnergyRing(targetX, targetY, '#3b82f6', 22);
      if (particles) particles.spawnColoredSparks(targetX, targetY, ['#22d3ee', '#38bdf8', '#ffffff'], 12);
      return;
    }
    if (effectId === 'frost_hammer') {
      effects.addEnergyRing(targetX, targetY, '#bae6fd', 32);
      if (particles) particles.spawnColoredSparks(targetX, targetY, ['#e0f2fe', '#7dd3fc', '#0284c7'], 12);
      return;
    }
    if (effectId === 'chainsaw') {
      if (particles) particles.spawnColoredSparks(targetX, targetY, ['#facc15', '#f97316', '#cbd5e1'], 8);
      return;
    }
    if (effectId === 'ban_wand') {
      effects.addZeusBolt(originX, originY, targetX, targetY);
      effects.addEnergyRing(targetX, targetY, '#ef4444', 26);
      if (audio) audio.playLaser();
      return;
    }
    if (effectId === 'proton_beam') {
      effects.addLaser(originX, originY, targetX, targetY, '#22c55e');
      effects.addEnergyRing(targetX, targetY, '#4ade80', 22);
      if (audio) audio.playLaser();
      return;
    }
    if (effectId === 'geiger_pulse') {
      effects.addEnergyRing(targetX, targetY, '#facc15', 24);
      if (particles) particles.spawnGemSpark(targetX, targetY, '#22c55e');
      return;
    }
    if (effectId === 'water_splash' || effectId === 'gold_splash') {
      if (particles) particles.spawnColoredSparks(targetX, targetY, effectId === 'gold_splash' ? ['#facc15', '#38bdf8', '#ffffff'] : ['#38bdf8', '#bae6fd', '#ffffff'], 7);
      return;
    }
    const breath = DRAGON_BREATH_STYLES[effectId];
    if (breath) {
      effects.addDragonBreath(originX, originY - 3, targetX, targetY, breath.colors, breath.width);
      effects.addEnergyRing(targetX, targetY, breath.ring, effectId === 'dragon_legend' ? 32 : 24);
      if (particles) particles.spawnColoredSparks(targetX, targetY, breath.colors, effectId === 'dragon_legend' ? 14 : 9);
      if (audio) audio.playDragonBreath(breath.sound);
    }
  }

  _swingHammer(tx, ty, targetCx, targetCy, callbacks) {
    const swing = { style: this._getCurrentSwingStyle(ITEM_ID.HAMMER), aimAngle: this._computeAimAngle(targetCx, targetCy) };
    this.anim.triggerSwing({ ...swing, duration: 0.2 });
    callbacks.onNetworkPunch?.({ tx, ty, swingStyle: swing.style, aimAngle: swing.aimAngle });
  }

  /** Çıplak el veya Nova Gauntlet hedefe uzar. Bulutu vuruşun sonucu belirler. */
  _stretchFist(tx, ty) {
    const hand = this.inventory && this.inventory.equipped.hand;
    if (hand && hand !== ITEM_ID.RAYMAN_FIST) return;
    // Fare karenin neresinde olursa olsun yumruk o karenin ortasına gider
    const x = (tx + 0.5) * TILE_SIZE;
    const y = (ty + 0.5) * TILE_SIZE;
    this.anim.startStretch(x, y);
  }

  /** Değiştirme izni olmayan kareye vuruş: canlandırma ve ses var, hasar yok. */
  _punchLocked(tx, ty, targetX, targetY, world, particles, audio, callbacks) {
    if (this.punchCooldown > 0) return;
    this.punchCooldown = PUNCH_COOLDOWN;
    const aimAngle = this._computeAimAngle(targetX, targetY);
    const swingStyle = this._getCurrentSwingStyle();
    this.punchTargetX = targetX;
    this.punchTargetY = targetY;
    this.anim.triggerSwing({ style: swingStyle, aimAngle, duration: PUNCH_COOLDOWN * 0.96 });
    this._stretchFist(tx, ty);
    if (callbacks.onNetworkPunch) callbacks.onNetworkPunch({ tx, ty, targetX, targetY, aimAngle, swingStyle });
    if (world.getFG(tx, ty) === ITEM_ID.AIR && world.getBG(tx, ty) === ITEM_ID.AIR && !world.getTree(tx, ty)) return;
    if (particles) particles.spawnPunchSparks(targetX, targetY, true);
    if (audio) audio.playPunch(true);
  }

  _tryPunch(tx, ty, targetCx, targetCy, world, camera, particles, effects, atlas, mod, audio, nowSec, callbacks, useOnly = false) {
    if (this.punchCooldown > 0) return;


    // Özel İnteraktif Blok Yumruklama (Dice, Roulette, Note Block, Boombox, Logic Switch)
    const clickedFg = world.getFG(tx, ty);
    const clickedDef = getItem(clickedFg);
    const clickedIdx = world.getIndex(tx, ty);
    // ATM Machine hazır Gem varsa yumruklayınca doğrudan hasat et!
    if (clickedDef.machineType === 'biolab' && world.getBioLabReadyChems(clickedIdx) > 0) {
      if (this.punchCooldown > 0) return;
      this.punchCooldown = 0.28;
      this.anim.triggerSwing({ style: this._getCurrentSwingStyle(), aimAngle: this._computeAimAngle(targetCx, targetCy), duration: 0.20 });
      this._stretchFist(tx, ty);
      if (callbacks.onInteractivePunch) callbacks.onInteractivePunch('biolab', tx, ty, clickedIdx);
      return;
    }

    if (clickedDef.machineType === 'atm' && world.getAtmReadyGems(clickedIdx) > 0) {
      if (this.punchCooldown > 0) return;
      this.punchCooldown = 0.28;
      this.anim.triggerSwing({
        style: this._getCurrentSwingStyle(),
        aimAngle: this._computeAimAngle(targetCx, targetCy),
        duration: 0.20,
      });
      this._stretchFist(tx, ty);
      if (callbacks.onInteractivePunch) {
        callbacks.onInteractivePunch('atm', tx, ty, clickedIdx);
      }
      return;
    }

    // Açılıp kapanan eşya: ilk vuruş onu çalıştırır, hasar vermez. Vurmaya devam edilirse kırılır, biraz beklenirse yeniden çalışır.
    const usable = clickedDef.weatherType || /^(dice|roulette|note_block|boombox|logic_switch|magical_bell|portcullis|television)$/.test(clickedDef.machineType || '');
    if (usable && (useOnly || world.punchUses(clickedIdx, nowSec))) {
      this.punchCooldown = PUNCH_COOLDOWN * 2; // kısa tıklama ikinci vuruşa geçip çatlatmasın
      const swing = { style: this._getCurrentSwingStyle(), aimAngle: this._computeAimAngle(targetCx, targetCy) };
      this.anim.triggerSwing({ ...swing, duration: PUNCH_COOLDOWN * 0.96 });
      this._stretchFist(tx, ty);
      callbacks.onNetworkPunch?.({ tx, ty, targetX: targetCx, targetY: targetCy, aimAngle: swing.aimAngle, swingStyle: swing.style });
      if (clickedDef.weatherType) callbacks.onWeatherPunch?.(clickedDef, tx, ty);
      else callbacks.onInteractivePunch?.(clickedDef.machineType, tx, ty, clickedIdx);
      return;
    }

    const center = this.getCenter();
    const aimAngle = this._computeAimAngle(targetCx, targetCy);
    const swingStyle = this._getCurrentSwingStyle();

    // 1. PASİF MEKANİKLER (TÜM TAKILI EŞYALARDAN İSTİFLENİR — ör. kazma efekti + Focus lazeri!)
    const punchPower = this.getPunchPower();
    const isMultiBreak = this.hasMultiBreak();

    // 2. GÖRSEL VURUŞ EFEKTİ (EN SON TAKILAN KAZANIR — ör. Zeus sonra Focus => sadece Focus lazeri!)
    const activeVisual = this.getActiveVisualPunchEffect();

    const targets = [{ tx, ty }];
    if (isMultiBreak) {
      const dx = targetCx - center.x;
      const dy = targetCy - center.y;
      const stepX = Math.abs(dx) >= Math.abs(dy) ? Math.sign(dx || this.facing) : 0;
      const stepY = Math.abs(dy) > Math.abs(dx) ? Math.sign(dy) : 0;
      for (let i = 1; i <= 2; i++) {
        const ntx = tx + stepX * i;
        const nty = ty + stepY * i;
        if (world.inBounds(ntx, nty) && (!callbacks.canEdit || callbacks.canEdit(ntx, nty, null, true))) targets.push({ tx: ntx, ty: nty });
      }
    }

    this.punchCooldown = PUNCH_COOLDOWN;
    this._punchCounter = (this._punchCounter || 0) + 1;

    // Yüzük & Ancient Relic aktif vuruş efektleri
    const ringFx = this.getRingEffect();
    if (ringFx === 'force' && effects) {
      effects.addEnergyRing(targetCx, targetCy, '#38bdf8', 26);
    } else if (ringFx === 'prism' && particles) {
      particles.spawnColoredSparks(targetCx, targetCy, ['#ef4444', '#facc15', '#22c55e', '#38bdf8', '#a855f7'], 8);
    }
    let stormBonusPower = 0;
    if (this.hasStormEvery5() && this._punchCounter % 5 === 0) {
      stormBonusPower = 2;
      if (effects) effects.addZeusBolt(center.x - this.facing * 14, this.y - 16, targetCx, targetCy);
      if (particles) particles.spawnColoredSparks(targetCx, targetCy, ['#22d3ee', '#fde047', '#ffffff'], 8);
      if (audio) audio.playLaser();
    }
    this.punchTargetX = targetCx;
    this.punchTargetY = targetCy;

    const dir = this.facing;
    const originX = center.x + dir * 20;
    const originY = center.y - 4;
    const eyeX = center.x + dir * 3;
    const eyeY = this.y - 2;

    // 3 Aşamalı Yön Bilinçli Vuruş Animasyonu
    this.anim.triggerSwing({
      style: swingStyle,
      aimAngle,
      duration: PUNCH_COOLDOWN * 0.96,
      onImpact: () => {
        const isSlashVisual =
      activeVisual === 'katana' ||
      activeVisual === 'shadow_katana' ||
      activeVisual === 'flame_scythe' ||
      activeVisual === 'frost_scythe' ||
      activeVisual === 'ice_blade' ||
      activeVisual === 'saber_cyan' ||
      activeVisual === 'saber_purple' ||
      activeVisual === 'excalibur';
    if (isSlashVisual) {
          const cNow = this.getCenter();
          Player.playVisualPunchEffect(
            activeVisual,
            cNow.x + dir * 20,
            cNow.y - 4,
            cNow.x + dir * 3,
            this.y - 2,
            targetCx,
            targetCy,
            dir,
            aimAngle,
            effects,
            particles,
            audio
          );
        }
      },
    });

    this._stretchFist(tx, ty);

    // Anında tetiklenen görsel efekt (en son takılan aktif efekt!)
    const isDelayedSlash =
      activeVisual === 'katana' ||
      activeVisual === 'shadow_katana' ||
      activeVisual === 'flame_scythe' ||
      activeVisual === 'frost_scythe' ||
      activeVisual === 'ice_blade' ||
      activeVisual === 'saber_cyan' ||
      activeVisual === 'saber_purple' ||
      activeVisual === 'excalibur';
    if (activeVisual && !isDelayedSlash) {
      // Multi-break varsa son hedefe kadar uzat (ejderha nefesi / şimşek / lazer her kareye ulaşır)
      const visualTarget = targets[targets.length - 1];
      const vtx = (visualTarget.tx + 0.5) * TILE_SIZE;
      const vty = (visualTarget.ty + 0.5) * TILE_SIZE;
      Player.playVisualPunchEffect(
        activeVisual,
        originX,
        originY,
        eyeX,
        eyeY,
        activeVisual === 'rayman' ? targetCx : vtx,
        activeVisual === 'rayman' ? targetCy : vty,
        dir,
        aimAngle,
        effects,
        particles,
        audio
      );
    }

    let puff = false;
    let broke = 0; // tıklanan karede kırılan eşya
    let anyHit = false;
    let anyBroken = false;
    let anyHarvested = false;
    let anyUnbreakable = false;
    let jammedNotified = false;
    const damaged = []; // [kare, hasar oranı]

    for (const t of targets) {
      const tcx = (t.tx + 0.5) * TILE_SIZE;
      const tcy = (t.ty + 0.5) * TILE_SIZE;

      const eventGemMult = mod && mod.activeEvent === 'gems' ? 2 : 1;
      const gemMult = eventGemMult * this.getGemBonusMult();
      const targetFgDef = getItem(world.getFG(t.tx, t.ty));
      const isWoodTarget =
        Boolean(world.getTree(t.tx, t.ty)) ||
        (targetFgDef.name && /wood|log|pine|jungle|bamboo|oak|birch|sakura|fence|table|chair|bookshelf|crate|barrel/i.test(targetFgDef.name));
      const effectivePower = punchPower + (isWoodTarget ? this.getWoodBonus() : 0) + stormBonusPower;
      // Kırılan kilit envantere döner; yer yoksa hiç hasar almaz
      const kept = targetFgDef.id === ITEM_ID.OTOMAT && callbacks.vendKept?.(t.tx, t.ty); // dolu otomat hasar almaz
      if (kept || targetFgDef.isLock && callbacks.canTakeLock && !callbacks.canTakeLock(targetFgDef, tcx, tcy)) {
        anyHit = true;
        anyUnbreakable = true;
        particles.spawnPunchSparks(tcx, tcy, true);
        continue;
      }
      const result = world.punchTile(t.tx, t.ty, nowSec, {
        oneHit: Boolean(mod && mod.oneHitBreak),
        isMod: this.isMod,
        punchPower: effectivePower,
        dig: this.hasDigEffect(),
        gemMult,
        nowMs: Date.now(),
      });

      if (!result.hit) continue;
      anyHit = true;

      if (result.jammed) {
        if (!jammedNotified && callbacks.onNotice) {
          callbacks.onNotice('Punch Jammer aktif! Yumruk hasarı devre dışı.', 'error');
          jammedNotified = true;
        }
        particles.spawnPunchSparks(tcx, tcy, true);
        continue;
      }

      if (!result.unbreakable && t.tx === tx && t.ty === ty) {
        puff = true;
        if (result.broken || result.brokenTree) broke = result.item.id;
        else particles.spawnPunchPuffs(tcx, tcy);
      }

      // Multi-break karelerinin her birinde aktif görsele uygun halka/kıvılcım
      if (activeVisual === 'rayman' && effects) {
        effects.addEnergyRing(tcx, tcy, '#38bdf8', 26);
      } else if (activeVisual && DRAGON_BREATH_STYLES[activeVisual] && particles) {
        particles.spawnColoredSparks(tcx, tcy, DRAGON_BREATH_STYLES[activeVisual].colors, 5);
      } else if (!activeVisual && swingStyle === 'heavy_axe') {
        particles.spawnPunchSparks(tcx, tcy, false);
        if (effects) effects.addEnergyRing(tcx, tcy, '#cbd5e1', 20);
      }

      if (result.harvested) {
        anyHarvested = true;
        particles.spawnSpliceSparkles(tcx, tcy);
        const growthChance = this.getDoubleHarvestChance();
        if (growthChance > 0 && Math.random() < growthChance) {
          world.spawnItemDrop(result.item.id, 2, tcx, tcy - 6, 0);
          if (effects) effects.addText(tcx, tcy - 24, '2× GROWTH!', '#4ade80', 10);
        }
        if (callbacks.onTreeHarvested) callbacks.onTreeHarvested(result.item, tcx, tcy, result.gemReward);
        if (callbacks.onNetworkTileBreak) callbacks.onNetworkTileBreak(t.tx, t.ty, 'tree');
        continue;
      }

      if (result.brokenTree) {
        anyBroken = true;
        particles.spawnBlockDebris(tcx, tcy, atlas.getBlockPalette(result.item.id), 12);
        if (callbacks.onNetworkTileBreak) callbacks.onNetworkTileBreak(t.tx, t.ty, 'tree');
        continue;
      }

      if (result.unbreakable) {
        anyUnbreakable = true;
        particles.spawnPunchSparks(tcx, tcy, true);
        continue;
      }

      const palette = atlas ? atlas.getBlockPalette(result.item.id) : result.item.color;
      if (result.broken) {
        anyBroken = true;
        particles.spawnBlockDebris(tcx, tcy, palette, 12);
        if (callbacks.onBlockBroken) callbacks.onBlockBroken(result.item, tcx, tcy);
        if (callbacks.onNetworkTileBreak) callbacks.onNetworkTileBreak(t.tx, t.ty, result.layer);
      } else {
        damaged.push([world.getIndex(t.tx, t.ty), result.ratio]);
        particles.spawnBlockDebris(tcx, tcy, palette, 6);
      }
    }

    // Online mod: Diğer oyunculara vuruş animasyonunu ve aktif görsel efekti yayınla
    if (callbacks.onNetworkPunch) {
      callbacks.onNetworkPunch({
        tx,
        ty,
        targetX: targetCx,
        targetY: targetCy,
        aimAngle,
        swingStyle,
        visualEffect: activeVisual,
        puff,
        broke,
      });
    }

    if (!anyHit) return;
    if (damaged.length && callbacks.onNetworkDamage) callbacks.onNetworkDamage(damaged);

    const isDragonSound = Boolean(activeVisual && DRAGON_BREATH_STYLES[activeVisual]);
    if (anyHarvested) {
      if (audio) audio.playHarvest();
      camera.shake(2.2, 0.09);
      if (callbacks.onWorldChanged) callbacks.onWorldChanged();
    } else if (anyBroken) {
      if (audio && !isDragonSound) (activeVisual === 'rayman' || activeVisual === 'zeus') ? audio.playRaymanPunch() : audio.playBreak();
      if (callbacks.onImpact) callbacks.onImpact(0.05);
      if (callbacks.onWorldChanged) callbacks.onWorldChanged();
    } else if (anyUnbreakable) {
      if (audio) audio.playPunch(true);
      if (callbacks.onImpact) callbacks.onImpact(0.035);
    } else {
      if (audio && !isDragonSound) (activeVisual === 'rayman' || activeVisual === 'zeus') ? audio.playRaymanPunch() : audio.playPunch(false);
      if (callbacks.onImpact) callbacks.onImpact(0.022);
    }
  }

  // Başarısız denemede de kol hareket eder. Envanter ve dünya bu işlevde değişmez.
  _placeMotion(tx, ty, world, particles, callbacks, placed = false, seedId = 0, spliced = false) {
    const targetX = (tx + 0.5) * TILE_SIZE;
    const targetY = (ty + 0.5) * TILE_SIZE;
    const aimAngle = this._computeAimAngle(targetX, targetY);
    this.placeCooldown ||= PLACE_COOLDOWN;
    this.punchTargetX = targetX;
    this.punchTargetY = targetY;
    this.anim.triggerSwing({ style: 'bare_fist', aimAngle, duration: 0.15 });
    if (seedId) {
      this._plantedIdx = world.getIndex(tx, ty);
      particles.launchSeed(this, world, tx, ty, seedId, spliced);
    } else {
      this._stretchFist(tx, ty);
      if (placed) particles.spawnPlacePuffs(targetX, targetY);
    }
    callbacks.onNetworkPunch?.({ tx, ty, targetX, targetY, aimAngle, swingStyle: 'bare_fist',
      placed, seedId, spliced, puff: placed && !seedId });
  }

  _tryMagplantRemotePlace(tx, ty, targetCx, targetCy, world, particles, mod, audio, callbacks) {
    if (this.placeCooldown > 0) return;
    const link = this.inventory.linkedMagplant;
    if (!link || link.worldName !== world.name) {
      if (callbacks.onNotice) {
        callbacks.onNotice('Magplant Remote bu dünyadaki bir Magplant 5000\'e bağlı değil! Magplant\'a Wrench yapıp "Get Remote" de.', 'error');
      }
      this.placeCooldown = 0.5;
      return;
    }

    const mag = world.magplants.get(link.tileIndex);
    if (!mag || !mag.itemId || mag.stock <= 0) {
      if (callbacks.onNotice) callbacks.onNotice('Bağlı Magplant 5000 boş!', 'error');
      this.placeCooldown = 0.45;
      return;
    }

    const itemId = mag.itemId;
    const isCreative = Boolean(mod && mod.creativeMode);

    if (isSeedId(itemId)) {
      const blockId = getBlockIdFromSeed(itemId);
      const res = world.plantOrSplice(tx, ty, blockId, Date.now());
      this.placeCooldown = 0.14;
      if (!res.ok) return this._placeMotion(tx, ty, world, particles, callbacks);
      if (!isCreative) mag.stock = Math.max(0, mag.stock - 1);
      this._placeMotion(tx, ty, world, particles, callbacks, true, itemId, res.spliced);
      if (res.spliced) {
        if (audio) audio.playSplice();
        if (callbacks.onSpliceSuccess) callbacks.onSpliceSuccess(res, targetCx, targetCy);
      } else {
        if (audio) audio.playPlant();
      }
      if (callbacks.onNetworkPlant) callbacks.onNetworkPlant(tx, ty, res.resultBlockId, res.tree);
      if (callbacks.onInventoryChanged) callbacks.onInventoryChanged();
      if (callbacks.onWorldChanged) callbacks.onWorldChanged();
      return;
    }

    const item = getItem(itemId);
    if (world.placeError(tx, ty, itemId)) return;
    if (item.layer === LAYER.FG) {
      if (this._bodyInWay(item, tx, ty, mod, callbacks)) return this._placeMotion(tx, ty, world, particles, callbacks);
      world.setFG(tx, ty, item.id);
    } else if (item.layer === LAYER.BG) {
      world.setBG(tx, ty, item.id);
    } else {
      return;
    }

    if (!isCreative) mag.stock = Math.max(0, mag.stock - 1);
    this.placeCooldown = 0.10;
    this._placeMotion(tx, ty, world, particles, callbacks, true);
    if (audio) audio.playPlace();
    if (callbacks.onNetworkTilePlace) callbacks.onNetworkTilePlace(tx, ty, item.layer, item.id);
    if (callbacks.onInventoryChanged) callbacks.onInventoryChanged();
    if (callbacks.onWorldChanged) callbacks.onWorldChanged();
  }

  _tryPlantOrSplice(tx, ty, targetCx, targetCy, seedId, world, particles, mod, audio, callbacks) {
    if (this.placeCooldown > 0) return;
    const isCreative = Boolean(mod && mod.creativeMode);
    if (!isCreative && this.inventory.getCount(seedId) <= 0) return;

    const blockId = getBlockIdFromSeed(seedId);
    const res = world.plantOrSplice(tx, ty, blockId, Date.now());
    this.placeCooldown = 0.22;
    this._placeMotion(tx, ty, world, particles, callbacks, res.ok, res.ok ? seedId : 0, res.spliced);

    if (!res.ok) return;

    if (!isCreative) {
      this.inventory.removeItem(seedId, 1);
      if (callbacks.onInventoryChanged) callbacks.onInventoryChanged();
    }

    if (res.spliced) {
      const smithChance = this.getSpliceDoubleChance();
      if (smithChance > 0 && Math.random() < smithChance) {
        world.spawnItemDrop(getSeedId(res.resultBlockId), 1, targetCx, targetCy - 8, 0);
        particles.spawnColoredSparks(targetCx, targetCy, ['#f97316', '#fde047'], 8);
      }
      if (audio) audio.playSplice();
      if (callbacks.onSpliceSuccess) callbacks.onSpliceSuccess(res, targetCx, targetCy);
    } else {
      if (audio) audio.playPlant();
    }
    if (callbacks.onNetworkPlant) callbacks.onNetworkPlant(tx, ty, res.resultBlockId, res.tree);
    if (callbacks.onWorldChanged) callbacks.onWorldChanged();
  }

  _tryPlace(tx, ty, targetCx, targetCy, item, world, particles, mod, audio, callbacks) {
    if (this.placeCooldown > 0) return;
    const isCreative = Boolean(mod && mod.creativeMode);
    if (!isCreative && this.inventory.getCount(item.id) <= 0) return;
    if (MOD_ONLY.has(item.id) && !this.isMod) {
      this.placeCooldown = 0.38;
      this._placeMotion(tx, ty, world, particles, callbacks);
      if (callbacks.onNotice) callbacks.onNotice(`${item.name} yalnız moderatörler tarafından koyulabilir.`, 'error');
      return;
    }

    if (world.placeError(tx, ty, item.id)) return;
    if (item.layer === LAYER.FG) {
      if (this._bodyInWay(item, tx, ty, mod, callbacks)) return this._placeMotion(tx, ty, world, particles, callbacks);

      if (item.isLock) {
        const owner = this.accountName || this.displayName;
        const lockRes = world.placeLock(tx, ty, item, owner);
        if (!lockRes.ok) {
          this.placeCooldown = 0.38;
          this._placeMotion(tx, ty, world, particles, callbacks);
          if (audio) audio.playPunch(true);
          particles.spawnPunchSparks(targetCx, targetCy, true);
          if (callbacks.onNotice) {
            const ex = lockRes.existing;
            callbacks.onNotice({
              already_world_locked: ex && `Bu dünyada zaten dünya kilidi var: ${getItem(ex.itemId).name} (X:${ex.tx}, Y:${ex.ty}). Önce onu kır.`,
              world_owner: 'Bu dünyaya yalnız dünya sahibi kilit koyabilir.',
              inside_lock: 'Bu kare zaten başka bir kilidin alanında.',
              other_locks: 'Dünyada başka oyuncuların kilidi varken dünya kilidi koyulamaz.',
            }[lockRes.reason], 'error');
          }
          return;
        }
        if (audio) audio.playLock();
        particles.spawnColoredSparks(targetCx, targetCy, [item.color, '#fff4b8', '#ffffff'], 12);
        if (callbacks.onNotice) {
          callbacks.onNotice(
            item.lockWholeWorld
              ? `${item.name} yerleştirildi! Dünya artık ${owner} üzerine kilitli.`
              : world.locks.get(world.getIndex(tx, ty)).area.length > 1
                ? `${item.name} yerleştirildi, ${world.locks.get(world.getIndex(tx, ty)).area.length} kare kilitlendi.`
                : `${item.name} yerleştirildi. Kilitli alanın içinde olduğu için alan büyümedi.`,
            'success'
          );
        }
      } else {
        world.setFG(tx, ty, item.id);
        if (audio) audio.playPlace();
      }
    } else if (item.layer === LAYER.BG) {
      world.setBG(tx, ty, item.id);
      if (audio) audio.playPlace();
    } else {
      return;
    }

    if (!isCreative) {
      const archChance = this.getFreeBuildChance();
      if (archChance > 0 && !item.isLock && Math.random() < archChance) {
        particles.spawnColoredSparks(targetCx, targetCy, ['#c084fc', '#e9d5ff'], 6);
      } else {
        this.inventory.removeItem(item.id, 1);
        if (callbacks.onInventoryChanged) callbacks.onInventoryChanged();
      }
    }

    this.placeCooldown = PLACE_COOLDOWN;
    this._placeMotion(tx, ty, world, particles, callbacks, true);
    if (callbacks.onNetworkTilePlace) callbacks.onNetworkTilePlace(tx, ty, item.layer, item.id);
    if (callbacks.onWorldChanged) callbacks.onWorldChanged();
  }
}
