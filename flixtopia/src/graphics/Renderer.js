import { airLift, drawHero } from './Hero.js';
import { hairRise } from './Hair.js';
import { BlobTiles } from './BlobTiles.js';
import { isFrameBlock, frameTileAt } from './FrameBlock.js';
import { isGemBlock, gemTileAt } from './GemBlock.js';
import { doorTargetText, isLinkDoor } from '../systems/Doors.js';
import { drawCaveWorld } from './CaveBg.js';
import { drawSeam } from './SeamBlend.js';
import { drawLock, drawLockAura, shackleLift, LOCK_FPS } from './LockArt.js';
import { perksOf } from '../systems/Locks.js';
import { isLeaf, drawLeafBg, drawLeafFg } from './WoodLeaf.js';
import { getPixelIcon } from './PixelIcons.js';
import { TILE_SIZE, ITEM_ID, LAYER, isSeedId } from '../core/Constants.js';
import { getItem, growText } from '../data/ItemDatabase.js';
import { drawNameTag, NAME_FONT } from './NameTag.js';
import { titledName, worldNameColor } from '../systems/NameLook.js';
import { mayBuild, worldLockOf } from '../systems/Locks.js';
import { getWeaponGrip } from './CharacterSprites.js';
import { drawEclipseWings } from './EclipseWings.js';
import { drawDeath } from './DeathFx.js';

// Yaprakların üstündeki simge merkezleri, kök merkezine göre.
const TREE_FRUIT = [
  [],
  [[0, -22]],
  [[-6, -21], [6, -21]],
  [[0, -26], [-8, -19], [8, -19]],
  [[-5, -26], [5, -26], [-9, -17], [9, -17]],
];

const SMALL_FONT = '10px "Monocraft", monospace';
const EMBEDDED_BLOCKS = new Set([ITEM_ID.ROCK, ITEM_ID.LAVA]);

export class Renderer {
  constructor(canvas, spriteAtlas, charSprites, parallaxBg, lighting) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d', { alpha: false });
    this.atlas = spriteAtlas;
    this.charSprites = charSprites;
    this.parallax = parallaxBg;
    this.lighting = lighting;

    // Yumuşak süzülen hover seçim çerçevesi (~120ms settle)
    this._reticleX = 0;
    this._reticleY = 0;
    this._reticleInit = false;
  }

  render(state) {
    const {
      world,
      player,
      remotePlayers,
      camera,
      input,
      particles,
      effects,
      progression,
      mod,
      viewW,
      viewH,
      dpr,
      nowSec,
      dt = 1 / 60,
    } = state;

    const ctx = this.ctx;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.imageSmoothingEnabled = false;

    // 1. Katmanlı paralaks gökyüzü, piksel bulutlar & uzak dağlar
    this.parallax.render(ctx, camera, viewW, viewH, world.sky);

    // Kamera dönüşümü (pixel-snap, screenToWorld ile 1:1 eşleşir)
    ctx.save();
    const camX = camera.renderX;
    const camY = camera.renderY;
    // Karo aralarında çizgi oluşmasın: her karo tam sayı cihaz pikseline otursun
    const k = Math.round(TILE_SIZE * camera.zoom * dpr) / TILE_SIZE;
    ctx.translate(Math.round((viewW / 2) * dpr) / dpr, Math.round((viewH / 2) * dpr) / dpr);
    ctx.scale(k / dpr, k / dpr);
    ctx.translate(-Math.round(camX * k) / k, -Math.round(camY * k) / k);

    this._renderOutside(ctx, world, camX, camY, viewW / camera.zoom, viewH / camera.zoom);

    // Strict Viewport Culling (+2 tile pay)
    const halfW = viewW / (2 * camera.zoom);
    const halfH = viewH / (2 * camera.zoom);
    const startX = Math.max(0, Math.floor((camX - halfW) / TILE_SIZE) - 2);
    const endX = Math.min(world.width - 1, Math.ceil((camX + halfW) / TILE_SIZE) + 2);
    const startY = Math.max(0, Math.floor((camY - halfH) / TILE_SIZE) - 2);
    const endY = Math.min(world.height - 1, Math.ceil((camY + halfH) / TILE_SIZE) + 2);

    const viewMinX = startX * TILE_SIZE;
    const viewMaxX = (endX + 1) * TILE_SIZE;
    const viewMinY = startY * TILE_SIZE;
    const viewMaxY = (endY + 1) * TILE_SIZE;

    // 2. Arka Plan (BG) Katmanı (Culled)
    for (let ty = startY; ty <= endY; ty++) {
      for (let tx = startX; tx <= endX; tx++) {
        const bgId = world.getBG(tx, ty);
        if (bgId === ITEM_ID.AIR) continue;
        if (bgId === ITEM_ID.CAVE_BG) {
          drawCaveWorld(ctx, tx, ty, TILE_SIZE, (dx, dy) => world.getBG(tx + dx, ty + dy) === ITEM_ID.CAVE_BG);
          continue;
        }
        if (isLeaf(bgId)) {
          drawLeafBg(ctx, world, tx, ty, tx * TILE_SIZE, ty * TILE_SIZE);
          continue;
        }
        const sp = this.atlas.getTileSprite(bgId, 0, 0);
        if (sp) {
          ctx.drawImage(sp.image, sp.sx, sp.sy, sp.sw, sp.sh, tx * TILE_SIZE, ty * TILE_SIZE, TILE_SIZE, TILE_SIZE);
        }
      }
    }

    // 5. Ön Blok (FG) + Cached Auto-Tile + 80ms Hit Flash & 1-2px Shake + Çatlaklar (Culled)
    const holdingWrench = player.selectedItemId === ITEM_ID.WRENCH;
    const animFrameSlow = Math.floor(nowSec * 3.5);
    const animFrameMed = Math.floor(nowSec * 6.0);

    for (let ty = startY; ty <= endY; ty++) {
      for (let tx = startX; tx <= endX; tx++) {
        const fgId = world.getFG(tx, ty);
        const hitFx = world.getTileHitEffect(tx, ty);
        const ox = hitFx ? hitFx.x : 0;
        const oy = hitFx ? hitFx.y : 0;

        if (fgId !== ITEM_ID.AIR) {
          const px = tx * TILE_SIZE + ox;
          const py = ty * TILE_SIZE + oy;
          const item = getItem(fgId);
          const mask = item.autoTile ? world.getAutoTileMask(tx, ty) : 0;
          const frame =
            fgId === ITEM_ID.TORCH || fgId === ITEM_ID.CHANDELIER
              ? animFrameMed + ((tx + ty) & 1)
              : animFrameSlow;
          const isOpenPortcullis = fgId === ITEM_ID.PORTCULLIS && world.openPortcullises.has(world.getIndex(tx, ty));
          if (isOpenPortcullis) {
            ctx.fillStyle = '#0f172a';
            ctx.fillRect(px, py, TILE_SIZE, 9);
            ctx.fillStyle = '#64748b';
            ctx.fillRect(px + 2, py + 1, TILE_SIZE - 4, 6);
            ctx.fillStyle = '#cbd5e1';
            for (let bx = 4; bx < 30; bx += 6) ctx.fillRect(px + bx, py + 6, 2, 4);
          } else {
            // Toprağa gömülü kayanın yuvarlak köşelerinden boşluk değil toprak görünsün
            if (EMBEDDED_BLOCKS.has(fgId) && this._touchesDirt(world, tx, ty) && !(fgId === ITEM_ID.ROCK && [[0, -1], [1, 0], [0, 1], [-1, 0]].some(([dx, dy]) => world.getFG(tx + dx, ty + dy) === ITEM_ID.AIR))) {
              const under = this.atlas.getTileSprite(ITEM_ID.DIRT, 15, 0);
              ctx.drawImage(under.image, under.sx, under.sy, under.sw, under.sh, px, py, TILE_SIZE, TILE_SIZE);
            }
            const joined = isFrameBlock(fgId) ? frameTileAt : isGemBlock(fgId) ? gemTileAt : null;
            const lock = this.atlas.lockArt.get(fgId);
            const leaf = isLeaf(fgId);
            const sp = joined || lock || leaf || BlobTiles.handles(fgId) ? null : this.atlas.getTileSprite(fgId, mask, frame);
            if (lock) {
              const lockIdx = world.getIndex(tx, ty);
              const lift = world.highlightLockIdx === lockIdx ? shackleLift(world.highlightLockAge) : 0;
              const data = world.locks.get(lockIdx);
              const mine = Boolean(data) && mayBuild(data, player.accountName || player.displayName); // sahibi ve izinliler kemeri aralık görür
              drawLock(ctx, lock, Math.floor(nowSec * LOCK_FPS) + lockIdx * 5, px, py, lift, data?.isPublic, mine);
            } else if (joined) {
              ctx.drawImage(joined(world, fgId, tx, ty), px, py);
            } else if (leaf) {
              drawLeafFg(ctx, world, tx, ty, px, py);
            } else if (!sp && BlobTiles.handles(fgId)) {
              ctx.drawImage(this.atlas.blobTiles.forWorld(world, fgId, tx, ty), px, py);
            } else if (sp) {
              ctx.drawImage(sp.image, sp.sx, sp.sy, sp.sw, sp.sh, px, py, TILE_SIZE, TILE_SIZE);
            }
            drawSeam(ctx, world, fgId, tx, ty, px, py);
          }

          const idx = world.getIndex(tx, ty);
          this._renderAnimatedTileDetails(ctx, world, fgId, idx, px, py, nowSec, holdingWrench, player);

          // 80ms beyaz vuruş parlaması (Hit Flash)
          if (hitFx && hitFx.flash > 0) {
            ctx.fillStyle = `rgba(255, 255, 255, ${(hitFx.flash * 0.42).toFixed(2)})`;
            ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
          }
        }

        const dmgRatio = world.getTileDamageRatio(tx, ty);
        if (dmgRatio > 0) {
          const crackImg = this.atlas.getCrackSprite(dmgRatio);
          if (crackImg) ctx.drawImage(crackImg, tx * TILE_SIZE + ox, ty * TILE_SIZE + oy);
        }
      }
    }

    // 6. 4 Aşamalı Pixel-Art Ağaçlar (Culled)
    const nowMs = Date.now();
    this._renderTrees(ctx, world, startX, endX, startY, endY, nowMs, nowSec, particles.seedFlights);
    for (const [idx, lock] of world.locks) {
      const tx = idx % world.width;
      const ty = Math.floor(idx / world.width);
      if (!perksOf(lock.itemId).aura || tx < startX - 2 || tx > endX + 2 || ty < startY - 2 || ty > endY + 2) continue;
      drawLockAura(ctx, lock.itemId, (tx + 0.5) * TILE_SIZE, (ty + 0.5) * TILE_SIZE, nowSec);
    }
    this._renderLockAreas(ctx, world, nowSec, player, startX, endX, startY, endY);

    // 7. Yerdeki Fiziksel Eşyalar & 3 Kare Parıldayan Gemler (Culled)
    this._renderWorldDrops(ctx, world, nowSec, viewMinX, viewMaxX, viewMinY, viewMaxY);

    // 8. Renkli ışık haleleri
    if (this.lighting) {
      this.lighting.render(ctx, world, startX, endX, startY, endY);
    }

    // 9. Elde koyulabilen eşya varken koyma menzili
    this._renderPlaceRange(ctx, world, player, mod, startX, endX, startY, endY, nowSec);

    // 10. Yakındaki Tabela & Vending Fiyat Balonları (Culled)
    this.labels = [];
    this._renderNearbyWorldBubbles(ctx, world, player, progression);

    // 11. Online Uzak Oyuncular (Gerçek Zamanlı Multiplayer + Petleri + Konuşma Göstergesi)
    const worldLock = worldLockOf(world.locks); // isim rengi: sahip ve izinliler
    if (remotePlayers) {
      for (const rp of remotePlayers.values()) {
        if (rp.x < viewMinX - 48 || rp.x > viewMaxX + 48 || rp.y < viewMinY - 48 || rp.y > viewMaxY + 48) {
          continue;
        }
        this.selfWrench = null;
        this._renderCharacter(
          ctx,
          {
            x: rp.x,
            y: rp.y,
            w: rp.w,
            h: rp.h,
            facing: rp.facing,
            onGround: rp.onGround,
            vy: rp.vy,
            anim: rp.anim,
            emote: rp.emote,
            skinTone: rp.skinTone ?? 0,
            equipped: rp.equipped || {},
            displayName: rp.displayName,
            look: rp.look,
            nameColor: worldNameColor(worldLock, rp.displayName),
            isSpeaking: Boolean(rp.isSpeaking),
            speech: rp.speech,
            invisible: Boolean(rp.invisible),
            dying: rp.dying,
            wrench: holdingWrench,
          },
          nowSec
        );
        rp.wrenchAt = this.selfWrench; // tıklanınca oyuncu kartı açılır (PlayerCard.js)
      }
    }

    this.selfWrench = null;
    // 13. Oyuncu Karakteri (@Mod — Clean AnimationController + Grip-Pivot 3 Aşamalı Vuruş)
    this._renderCharacter(
      ctx,
      {
        x: player.x,
        y: player.y,
        w: player.w,
        h: player.h,
        facing: player.facing,
        onGround: player.onGround,
        vy: player.vy,
        anim: player.anim,
        emote: player.emote,
        skinTone: player.skinTone,
        equipped: player.inventory ? player.inventory.getShownEquipment() : {},
        displayName: player.displayName,
        look: player.look,
        nameColor: worldNameColor(worldLock, player.displayName),
        isSpeaking: Boolean(player.isSpeaking),
        wrench: holdingWrench,
        speech: player.speech,
        eyesOnly: Boolean(mod && mod.invisible), // görünmezken kendinde yalnız gözler
        dying: player.dying,
      },
      nowSec
    );

    // 14. Parçacıklar & Efektler (Strict Viewport Culled)
    particles.render(ctx, viewMinX - 24, viewMaxX + 24, viewMinY - 24, viewMaxY + 24);
    particles.renderSeeds(ctx, this.atlas);
    if (effects) effects.render(ctx, viewMinX, viewMaxX, viewMinY, viewMaxY);

    const transform = this.labels.length ? ctx.getTransform() : null;
    ctx.restore();
    if (transform) this._renderLabels(ctx, transform, state);
  }

  _renderAnimatedTileDetails(ctx, world, fgId, idx, px, py, nowSec, holdingWrench, player = null) {
    if (fgId === ITEM_ID.VENDING_MACHINE || fgId === ITEM_ID.DIGI_VEND) {
      const vend = world.vendingMachines.get(idx);
      if (vend && vend.itemId > 0 && vend.stock > 0) {
        const icon = this.atlas.getIconCanvas(vend.itemId);
        if (icon) {
          ctx.drawImage(icon, 0, 0, TILE_SIZE, TILE_SIZE, px + 8, py + 9, 10, 10);
        }
        ctx.fillStyle = '#4ade80';
        ctx.fillRect(px + 24, py + 10, 2, 2);
      } else {
        ctx.fillStyle = '#ef4444';
        ctx.fillRect(px + 24, py + 10, 2, 2);
      }
      if (vend && vend.earnedWLs > 0) {
        const pulse = 0.5 + 0.5 * Math.sin(nowSec * 7);
        ctx.fillStyle = `rgba(250, 204, 21, ${(0.5 + pulse * 0.5).toFixed(2)})`;
        ctx.fillRect(px + 24, py + 8, 2, 2);
      }
    } else if (fgId === ITEM_ID.DISPLAY_BOX) {
      const disp = world.displayBoxes.get(idx);
      if (disp && disp.itemId > 0) {
        const icon = this.atlas.getIconCanvas(disp.itemId);
        if (icon) {
          const floatY = Math.sin(nowSec * 4 + idx) * 2;
          ctx.drawImage(icon, 0, 0, TILE_SIZE, TILE_SIZE, px + 8, Math.round(py + 5 + floatY), 16, 16);
        }
      }
    } else if (fgId === ITEM_ID.MAGPLANT_5000) {
      const mag = world.magplants.get(idx);
      const pulse = 0.35 + 0.45 * Math.sin(nowSec * 6 + idx);
      ctx.fillStyle = `rgba(74, 222, 128, ${pulse.toFixed(2)})`;
      ctx.fillRect(px + 10, py + 12, 12, 8);
      if (mag && mag.itemId > 0 && mag.stock > 0) {
        const icon = this.atlas.getIconCanvas(mag.itemId);
        if (icon) {
          ctx.drawImage(icon, 0, 0, TILE_SIZE, TILE_SIZE, px + 11, py + 11, 10, 10);
        }
      }
    } else if (fgId === ITEM_ID.GAIAS_BEACON) {
      const bob = Math.sin(nowSec * 4 + idx) * 1.5;
      ctx.fillStyle = 'rgba(134, 239, 172, 0.55)';
      ctx.fillRect(px + 12, Math.round(py + 6 + bob), 8, 6);
    } else if (fgId === ITEM_ID.UNSTABLE_TESSERACT) {
      const pulse = 0.32 + 0.45 * Math.sin(nowSec * 8 + idx);
      ctx.fillStyle = `rgba(147, 197, 253, ${pulse.toFixed(2)})`;
      ctx.fillRect(px + 10, py + 10, 12, 12);
    } else if (fgId === ITEM_ID.PUNCH_JAMMER || fgId === ITEM_ID.SIGNAL_JAMMER || fgId === ITEM_ID.ZOMBIE_JAMMER) {
      const j = world.jammers.get(idx);
      if (j && j.enabled) {
        const blink = Math.sin(nowSec * 10) > 0;
        ctx.fillStyle = blink ? '#ffffff' : fgId === ITEM_ID.PUNCH_JAMMER ? '#ef4444' : fgId === ITEM_ID.ZOMBIE_JAMMER ? '#84cc16' : '#10b981';
        ctx.fillRect(px + 14, py, 4, 3);
      }
    } else if (fgId === ITEM_ID.ATM_MACHINE) {
      const ready = world.getAtmReadyGems(idx);
      if (ready > 0) {
        const pulse = 0.55 + 0.45 * Math.sin(nowSec * 6);
        ctx.fillStyle = `rgba(74, 222, 128, ${pulse.toFixed(2)})`;
        ctx.fillRect(px + 8, py + 7, 16, 6);
        ctx.fillStyle = '#fef08a';
        ctx.fillRect(px + 14, py - 4 + Math.round(Math.sin(nowSec * 5) * 2), 4, 4);
      }
    } else if (fgId === ITEM_ID.TACKLE_BOX) {
      const ready = world.getTackleReadyBaits(idx);
      if (ready > 0) {
        ctx.fillStyle = '#38bdf8';
        ctx.fillRect(px + 14, py - 3 + Math.round(Math.sin(nowSec * 5) * 2), 4, 4);
      }
    } else if (fgId === ITEM_ID.GRAVITY_WELL) {
      const gw = world.gravityWells.get(idx);
      if (gw && gw.enabled) {
        const rad = TILE_SIZE * 4.5;
        const pulse = 0.14 + 0.08 * Math.sin(nowSec * 4);
        ctx.save();
        ctx.strokeStyle = gw.mode === 'reverse'
          ? `rgba(232, 121, 249, ${(pulse * 2.5).toFixed(2)})`
          : `rgba(56, 189, 248, ${(pulse * 2.5).toFixed(2)})`;
        ctx.lineWidth = 1.5;
        ctx.setLineDash([6, 6]);
        ctx.beginPath();
        ctx.arc(px + 16, py + 16, rad, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
    } else if (fgId === ITEM_ID.DICE_BLOCK) {
      const ds = world.diceStates.get(idx);
      if (ds) {
        const val = ds.spinTimer > 0 ? 1 + (Math.floor(nowSec * 24) % 6) : ds.value;
        ctx.fillStyle = '#f8fafc';
        ctx.fillRect(px + 6, py + 6, 20, 20);
        ctx.fillStyle = '#0f172a';
        ctx.font = NAME_FONT;
        ctx.textAlign = 'center';
        ctx.fillText(String(val), px + 16, py + 21);
        ctx.textAlign = 'left';
      }
    } else if (fgId === ITEM_ID.ROULETTE_WHEEL) {
      const rs = world.rouletteStates.get(idx);
      if (rs && rs.spinTimer > 0) {
        const angle = nowSec * 18;
        ctx.fillStyle = '#fef08a';
        ctx.fillRect(px + 15 + Math.round(Math.cos(angle) * 8), py + 15 + Math.round(Math.sin(angle) * 8), 3, 3);
      }
    } else if (fgId === ITEM_ID.LOGIC_SWITCH) {
      const sw = world.switches.get(idx);
      ctx.fillStyle = sw && sw.on ? '#4ade80' : '#ef4444';
      ctx.fillRect(px + 13, py + 5, 6, 4);
    } else if (fgId === ITEM_ID.CONVEYOR_LEFT || fgId === ITEM_ID.CONVEYOR_RIGHT) {
      const shift = Math.floor(nowSec * 22) % 8;
      const off = fgId === ITEM_ID.CONVEYOR_RIGHT ? shift : 7 - shift;
      ctx.fillStyle = fgId === ITEM_ID.CONVEYOR_RIGHT ? 'rgba(250,204,21,0.55)' : 'rgba(56,189,248,0.55)';
      ctx.fillRect(px + 2 + off, py + 3, 4, 2);
      ctx.fillRect(px + 14 + off, py + 3, 4, 2);
    } else if (fgId === ITEM_ID.VENUS_MAW && player) {
      const pc = player.getCenter();
      if (Math.hypot(pc.x - (px + 16), pc.y - (py + 16)) < TILE_SIZE * 2.6) {
        const chomp = Math.sin(nowSec * 11) > 0 ? 1 : 0;
        ctx.fillStyle = '#4c1d95';
        ctx.fillRect(px + 6, py + 7 - chomp, 20, 12 + chomp * 2);
        ctx.fillStyle = '#a855f7';
        ctx.fillRect(px + 8, py + 9 - chomp, 16, 8 + chomp * 2);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(px + 9, py + 8 - chomp, 2, 3);
        ctx.fillRect(px + 15, py + 8 - chomp, 2, 3);
        ctx.fillRect(px + 21, py + 8 - chomp, 2, 3);
      }
    } else if (fgId === ITEM_ID.AQUA_CUBE || fgId === ITEM_ID.FISH_TANK) {
      const by = 22 - (Math.floor(nowSec * 14 + idx * 3) % 16);
      const bx = 8 + ((idx * 7) % 16);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.78)';
      ctx.fillRect(px + bx, py + by, 2, 2);
      // Aqua Showcase Tank içine konulmuş gerçek balık canlı olarak yüzer!
      if (fgId === ITEM_ID.FISH_TANK) {
        const aq = world.aquariums.get(idx);
        if (aq && aq.fishId) {
          const fIcon = this.atlas.getIconCanvas(aq.fishId);
          if (fIcon) {
            const swimX = Math.sin(nowSec * 2.2 + idx) * 6;
            const swimY = Math.cos(nowSec * 3.4 + idx) * 2.5;
            const swimDir = Math.cos(nowSec * 2.2 + idx) >= 0 ? 1 : -1;
            ctx.save();
            ctx.translate(Math.round(px + 16 + swimX), Math.round(py + 15 + swimY));
            ctx.scale(swimDir, 1);
            ctx.drawImage(fIcon, -9, -9, 18, 18);
            ctx.restore();
          }
        }
      }
    } else if (fgId === ITEM_ID.BIO_LAB_STATION) {
      const ready = world.getBioLabReadyChems(idx);
      if (ready > 0) {
        const bob = Math.round(Math.sin(nowSec * 5 + idx) * 2);
        ctx.fillStyle = '#4ade80';
        ctx.fillRect(px + 13, py - 4 + bob, 6, 4);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(px + 14, py - 3 + bob, 2, 2);
      }
    } else if (fgId === ITEM_ID.CYBER_PANEL) {
      const pulse = 0.25 + 0.45 * Math.sin(nowSec * 6 + idx);
      ctx.fillStyle = `rgba(192, 132, 252, ${pulse.toFixed(2)})`;
      ctx.fillRect(px + 4, py + 8, 12, 2);
      ctx.fillRect(px + 16, py + 20, 12, 2);
    } else if (fgId === ITEM_ID.SHADOW_CAULDRON) {
      const fy = 4 + Math.round(Math.sin(nowSec * 9 + idx) * 2);
      ctx.fillStyle = '#c084fc';
      ctx.fillRect(px + 10, py + fy, 4, 4);
      ctx.fillStyle = '#e879f9';
      ctx.fillRect(px + 18, py + fy - 2, 3, 4);
    } else if (fgId === ITEM_ID.FIREPLACE) {
      const f = Math.floor(nowSec * 8 + idx) % 3;
      const h1 = f === 0 ? 11 : f === 1 ? 13 : 9;
      const h2 = f === 0 ? 7 : f === 1 ? 5 : 8;
      ctx.fillStyle = '#0c0a09';
      ctx.fillRect(px + 8, py + 13, 16, 17);
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(px + 10, py + 30 - h1, 12, h1);
      ctx.fillStyle = '#f97316';
      ctx.fillRect(px + 11 + (f - 1), py + 28 - h1, 9, h1 - 1);
      ctx.fillStyle = '#fde047';
      ctx.fillRect(px + 13, py + 29 - h2, 6, h2);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(px + 15, py + 26, 2, 3);
    } else if (fgId === ITEM_ID.TELEVISION) {
      const ch = world.tvChannels.get(idx) || 0;
      const sx = px + 7, sy = py + 12;
      if (ch === 0) {
        const bars = ['#38bdf8', '#facc15', '#4ade80', '#f472b6', '#ef4444'];
        for (let b = 0; b < 5; b++) {
          ctx.fillStyle = bars[(b + Math.floor(nowSec * 2)) % 5];
          ctx.fillRect(sx + b * 3, sy, 3, 9);
        }
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(sx, sy + 9, 14, 3);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(sx + (Math.floor(nowSec * 12) % 10), sy + 10, 4, 1);
      } else if (ch === 1) {
        ctx.fillStyle = '#020617';
        ctx.fillRect(sx, sy, 14, 12);
        const shipX = 2 + Math.floor((Math.sin(nowSec * 4 + idx) + 1) * 4.5);
        ctx.fillStyle = '#4ade80';
        ctx.fillRect(sx + shipX, sy + 9, 4, 2);
        ctx.fillStyle = '#ef4444';
        ctx.fillRect(sx + 2, sy + 2, 3, 2);
        ctx.fillRect(sx + 9, sy + 2, 3, 2);
        const laserY = 8 - (Math.floor(nowSec * 16) % 7);
        ctx.fillStyle = '#fef08a';
        ctx.fillRect(sx + shipX + 1, sy + laserY, 1, 2);
      } else {
        ctx.fillStyle = '#1e1b4b';
        ctx.fillRect(sx, sy, 14, 12);
        for (let x = 0; x < 7; x++) {
          const bh = 2 + Math.floor((Math.sin(nowSec * 9 + x * 1.1) + 1) * 4.5);
          ctx.fillStyle = x % 2 === 0 ? '#22d3ee' : '#e879f9';
          ctx.fillRect(sx + x * 2, sy + 12 - bh, 2, bh);
        }
      }
    } else if (fgId === ITEM_ID.BOOMBOX) {
      const phase = (nowSec * 1.6 + (idx % 7) * 0.3) % 1;
      const ny = Math.round(py + 6 - phase * 18);
      const nx = Math.round(px + 14 + Math.sin(phase * 6.28) * 6);
      ctx.save();
      ctx.globalAlpha = Math.max(0, 1 - phase);
      ctx.font = NAME_FONT;
      ctx.fillStyle = (Math.floor(nowSec * 2 + idx) % 2 === 0) ? '#f472b6' : '#22d3ee';
      ctx.fillText(idx % 2 === 0 ? '♪' : '♫', nx, ny);
      ctx.restore();
    } else if (fgId === ITEM_ID.NEON_SIGN) {
      const colKey = world.neonSignColors.get(idx) || 'cyan';
      const pal = {
        purple: { glow: '#c084fc', text: '#e9d5ff' },
        cyan: { glow: '#22d3ee', text: '#cffafe' },
        pink: { glow: '#f472b6', text: '#fce7f3' },
        gold: { glow: '#facc15', text: '#fef9c3' },
      }[colKey] || { glow: '#22d3ee', text: '#cffafe' };
      const pulse = 0.65 + 0.35 * Math.sin(nowSec * 6 + idx);
      ctx.save();
      ctx.globalAlpha = pulse;
      ctx.fillStyle = pal.glow;
      ctx.fillRect(px + 2, py + 4, 28, 2);
      ctx.fillRect(px + 2, py + 20, 28, 2);
      ctx.fillRect(px + 2, py + 4, 2, 18);
      ctx.fillRect(px + 28, py + 4, 2, 18);
      ctx.fillStyle = pal.text;
      ctx.fillRect(px + 7, py + 9, 18, 2);
      ctx.fillRect(px + 7, py + 14, 13, 2);
      ctx.restore();
    } else if (fgId === ITEM_ID.TREASURE_CHEST) {
      const blink = Math.floor(nowSec * 5 + idx) % 3;
      ctx.fillStyle = '#ffffff';
      if (blink === 0) ctx.fillRect(px + 9, py + 12, 2, 2);
      else if (blink === 1) ctx.fillRect(px + 19, py + 10, 2, 2);
      else ctx.fillRect(px + 14, py + 8, 2, 2);
    }

    if (holdingWrench) {
      const def = getItem(fgId);
      if (def.machineType || def.isLock || def.isSign || isLinkDoor(def) || def.weatherType) {
        const a = 0.45 + 0.45 * Math.sin(nowSec * 7);
        ctx.strokeStyle = `rgba(253, 224, 71, ${a.toFixed(2)})`;
        ctx.lineWidth = 1.5;
        ctx.strokeRect(px + 1, py + 1, TILE_SIZE - 2, TILE_SIZE - 2);
      }
    }
  }

  /** Sınırsız menzilde tüm görünür alanı tara. Dolu ön kareler yalnız duvarda görünür; tohumda yalnız ekilebilir kareler görünür. */
  _renderPlaceRange(ctx, world, player, mod, startX, endX, startY, endY, nowSec = 0) {
    const id = player.selectedItemId;
    const layer = getItem(id).layer;
    const seed = isSeedId(id);
    if (player.dying || !(seed || layer === LAYER.FG || layer === LAYER.BG)) return;
    const pulse = Math.sin(nowSec * Math.PI * 1.5);
    const fill = `rgba(255,255,255,${0.12 + 0.035 * pulse})`;
    const edge = `rgba(255,255,255,${0.55 + 0.12 * pulse})`;
    if (!mod?.infiniteRange) {
      const c = player.getCenter();
      const reach = Math.ceil(player.getReach(world)) + 1;
      const cx = Math.floor(c.x / TILE_SIZE);
      const cy = Math.floor(c.y / TILE_SIZE);
      startX = Math.max(startX, cx - reach);
      endX = Math.min(endX, cx + reach);
      startY = Math.max(startY, cy - reach);
      endY = Math.min(endY, cy + reach);
    }
    for (let ty = startY; ty <= endY; ty++) {
      for (let tx = startX; tx <= endX; tx++) {
        if (!player.canReachTile(tx, ty, mod, world)) continue;
        const x = tx * TILE_SIZE;
        const y = ty * TILE_SIZE;
        const free = !world.placeError(tx, ty, id);
        if (!free && (seed || layer === LAYER.FG)) continue;
        if (free) {
          ctx.fillStyle = fill;
          ctx.fillRect(x + 2, y + 2, TILE_SIZE - 4, TILE_SIZE - 4);
        }
        ctx.fillStyle = free ? edge : 'rgba(255, 255, 255, 0.25)';
        ctx.fillRect(x + 1, y + 1, TILE_SIZE - 2, 1);
        ctx.fillRect(x + 1, y + TILE_SIZE - 2, TILE_SIZE - 2, 1);
        ctx.fillRect(x + 1, y + 2, 1, TILE_SIZE - 4);
        ctx.fillRect(x + TILE_SIZE - 2, y + 2, 1, TILE_SIZE - 4);
      }
    }
  }

  _lockCells = new WeakMap(); // alan dizisi -> kare kümesi

  /** Alan kilitlerinin kareleri hep görünür; yeni koyulan ya da açılan kilitte, elde anahtar veya kilit varken belirginleşir. */
  _renderLockAreas(ctx, world, nowSec, player, startX, endX, startY, endY) {
    if (world.locks.size === 0) return;
    const showAll = player.selectedItemId === ITEM_ID.WRENCH || getItem(player.selectedItemId).isLock;
    const pulse = 0.5 + 0.5 * Math.sin(nowSec * 6);
    for (const [idx, lock] of world.locks.entries()) {
      const isHighlighted = world.highlightLockIdx === idx && world.highlightLockTimer > 0;
      // İstiflenen kilidin alanı yalnız kendi karesidir, ona sürekli çerçeve çizilmez
      if (lock.wholeWorld || !lock.area || (!showAll && !isHighlighted && lock.area.length < 2)) continue;
      let cells = this._lockCells.get(lock.area);
      if (!cells) this._lockCells.set(lock.area, cells = new Set(lock.area));
      const calm = lock.itemId === ITEM_ID.SMALL_LOCK ? '229, 154, 91' : '188, 193, 208'; // Bronze, Silver
      const fill = isHighlighted
        ? `rgba(250, 204, 21, ${(0.14 + pulse * 0.1).toFixed(2)})`
        : showAll ? 'rgba(76, 201, 240, 0.14)' : `rgba(${calm}, 0.06)`;
      const edge = isHighlighted
        ? `rgba(254, 240, 138, ${(0.65 + pulse * 0.35).toFixed(2)})`
        : showAll ? `rgba(76, 201, 240, ${(0.5 + pulse * 0.3).toFixed(2)})` : `rgba(${calm}, 0.6)`;
      for (const i of lock.area) {
        const tx = i % world.width;
        const ty = Math.floor(i / world.width);
        if (tx < startX || tx > endX || ty < startY || ty > endY) continue;
        const x = tx * TILE_SIZE;
        const y = ty * TILE_SIZE;
        ctx.fillStyle = fill;
        ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE);
        ctx.fillStyle = edge;
        if (!cells.has(i - world.width)) ctx.fillRect(x, y, TILE_SIZE, 2);
        if (!cells.has(i + world.width)) ctx.fillRect(x, y + TILE_SIZE - 2, TILE_SIZE, 2);
        if (tx === 0 || !cells.has(i - 1)) ctx.fillRect(x, y, 2, TILE_SIZE);
        if (tx === world.width - 1 || !cells.has(i + 1)) ctx.fillRect(x + TILE_SIZE - 2, y, 2, TILE_SIZE);
      }
    }
  }

  _renderTrees(ctx, world, startX, endX, startY, endY, nowMs, nowSec, seedFlights) {
    for (const [idx, tree] of world.trees.entries()) {
      if (seedFlights.has(idx)) continue;
      const tx = idx % world.width;
      const ty = Math.floor(idx / world.width);
      if (tx < startX || tx > endX || ty < startY || ty > endY) continue;

      const x = tx * TILE_SIZE;
      const y = ty * TILE_SIZE;
      const progress = world.getTreeProgress(tree, nowMs);
      const sprite = this.atlas.getTreeSprite(progress, tree.blockId);
      // Ortak 19 × 20 piksel ızgarasında tüm kökler aynı zemine oturur.
      const height = sprite.height * TILE_SIZE / 20;
      if (progress >= 1) {
        const sway = Math.sin(nowSec * 2.4 + idx * 0.7) * 0.04;
        ctx.save();
        ctx.translate(x + TILE_SIZE / 2, y + TILE_SIZE);
        ctx.rotate(sway);
        ctx.drawImage(sprite, -TILE_SIZE / 2, -height, TILE_SIZE, height);
        const icon = this.atlas.getIconCanvas(tree.blockId);
        if (icon) {
          const count = Math.max(1, Math.min(4, tree.fruitCount | 0));
          const size = count >= 3 ? 6 : 8;
          ctx.fillStyle = 'rgba(254, 240, 138, 0.85)';
          for (const [cx, cy] of TREE_FRUIT[count]) {
            const left = cx - size / 2;
            const top = cy - size / 2;
            ctx.fillRect(left - 1, top - 1, size + 2, size + 2);
            ctx.drawImage(icon, left, top, size, size);
          }
        }
        ctx.restore();
      } else {
        ctx.drawImage(sprite, x, y + TILE_SIZE - height, TILE_SIZE, height);
      }
    }
  }

  _renderWorldDrops(ctx, world, nowSec, viewMinX, viewMaxX, viewMinY, viewMaxY) {
    const occupied = new Map();
    for (let i = 0; i < world.drops.length; i++) {
      const d = world.drops[i];
      if (d.x < viewMinX - 24 || d.x > viewMaxX + 24 || d.y < viewMinY - 24 || d.y > viewMaxY + 24) {
        continue;
      }
      if (world.isBoxShut(Math.floor(d.x / TILE_SIZE), Math.floor(d.y / TILE_SIZE))) continue;
      const bob = Math.sin(nowSec * 5 + d.bobPhase) * 2.2;
      // Aynı karede gem, tohum ve blok birbirini tamamen örtmesin.
      const key = d.y * world.width * TILE_SIZE + d.x;
      const n = occupied.get(key) || 0;
      occupied.set(key, n + 1);
      const dx = Math.round(d.x) + (n ? (n % 2 ? 6 : -6) : 0);
      const dy = Math.round(d.y + bob) - (n ? 5 : 0);

      if (d.type === 'gem') {
        const glintCycle = Math.floor(nowSec * 5 + d.bobPhase * 2) % 8;
        const frame = glintCycle === 0 ? 1 : glintCycle === 1 ? 2 : 0;
        const sp = this.atlas.getGemSprite(d.gemValue, frame);
        if (sp) ctx.drawImage(sp, dx - 8, dy - 8, 16, 16);
      } else {
        const icon = this.atlas.getIconCanvas(d.itemId);
        ctx.fillStyle = 'rgba(15, 23, 42, 0.8)';
        ctx.fillRect(dx - 9, dy - 9, 18, 18);
        ctx.strokeStyle = isSeedId(d.itemId) ? '#4ade80' : '#7dd3fc';
        ctx.lineWidth = 1;
        ctx.strokeRect(dx - 8.5, dy - 8.5, 17, 17);
        if (icon) {
          ctx.drawImage(icon, 0, 0, TILE_SIZE, TILE_SIZE, dx - 7, dy - 7, 14, 14);
        }
        if (d.count > 1) {
          ctx.font = SMALL_FONT;
          ctx.textAlign = 'right';
          ctx.fillStyle = '#000000';
          ctx.fillText(String(d.count), dx + 9, dy + 9);
          ctx.fillStyle = '#fef08a';
          ctx.fillText(String(d.count), dx + 8, dy + 8);
          ctx.textAlign = 'left';
        }
      }
    }
  }

  _renderNearbyWorldBubbles(ctx, world, player, progression = null) {
    const pc = player.getCenter();
    const neonHex = { purple: '#c084fc', cyan: '#22d3ee', pink: '#f472b6', gold: '#facc15' };
    for (const [idx, text] of world.signs.entries()) {
      if (!text) continue;
      const tx = idx % world.width;
      const ty = Math.floor(idx / world.width);
      const sx = (tx + 0.5) * TILE_SIZE;
      const sy = ty * TILE_SIZE;
      if (Math.hypot(pc.x - sx, pc.y - (sy + 16)) < 78) {
        const isNeon = world.fg[idx] === ITEM_ID.NEON_SIGN;
        const color = isNeon ? neonHex[world.neonSignColors.get(idx)] || '#22d3ee' : '#ffcf72';
        this.labels.push({ x: sx, y: sy - 8, text, color, sign: true });
      }
    }

    // Kapının önünde durunca gittiği yer yazar
    const front = world.doors.get(world.getIndex(Math.floor(pc.x / TILE_SIZE), Math.floor(pc.y / TILE_SIZE)));
    const goal = doorTargetText(front, world.name);
    if (goal) this.labels.push({ x: pc.x, y: Math.floor(pc.y / TILE_SIZE) * TILE_SIZE - 8, text: `W: ${goal}`, info: true, color: '#ffcf72' });

    if (progression) {
      const ptx = Math.floor(pc.x / TILE_SIZE);
      const pty = Math.floor(pc.y / TILE_SIZE);
      for (let ty = Math.max(0, pty - 3); ty <= Math.min(world.height - 1, pty + 3); ty++) {
        for (let tx = Math.max(0, ptx - 3); tx <= Math.min(world.width - 1, ptx + 3); tx++) {
          if (world.getFG(tx, ty) === ITEM_ID.TROPHY_STAND) {
            const bestPk = progression.parkourBestMs[world.name];
            const pkTxt = bestPk ? `${(bestPk / 1000).toFixed(2)}s` : '--';
            const fishTxt = progression.stats.bestFishLb ? `${progression.stats.bestFishLb} lb` : '--';
            const label = `${player.displayName} • LV ${progression.level} • Balık: ${fishTxt} • Parkur: ${pkTxt}`;
            this.labels.push({ x: (tx + 0.5) * TILE_SIZE, y: ty * TILE_SIZE - 8, text: label, info: true, color: '#ffcf72' });
          }
        }
      }
    }

    for (const [idx, vend] of world.vendingMachines.entries()) {
      const tx = idx % world.width;
      const ty = Math.floor(idx / world.width);
      const sx = (tx + 0.5) * TILE_SIZE;
      const sy = ty * TILE_SIZE;
      if (Math.hypot(pc.x - sx, pc.y - (sy + 16)) < 72) {
        const label =
          vend.itemId > 0 && vend.stock > 0
            ? vend.mode === 'per_wl'
              ? `${getItem(vend.itemId).name}: ${vend.price}/1 WL (Stok: ${vend.stock})`
              : `${getItem(vend.itemId).name}: ${vend.price} WL/Adet (Stok: ${vend.stock})`
            : 'Vending Machine (Boş • Wrench ile stokla)';
        this.labels.push({ x: sx, y: sy - 8, text: label, info: true, color: '#91ddd1' });
      }
    }
  }

  _renderTargetReticle(ctx, world, player, camera, input, mod, viewW, viewH, nowMs) {
    // Seçim karesi kaldırıldı — sadece ağacın üstüne gelinirse büyüme bilgi balonu gösterilir
    if (!input.mouse.inside || input.isInputLocked()) return;

    const worldPos = camera.screenToWorld(input.mouse.screenX, input.mouse.screenY, viewW, viewH);
    const tx = Math.floor(worldPos.x / TILE_SIZE);
    const ty = Math.floor(worldPos.y / TILE_SIZE);
    if (!world.inBounds(tx, ty)) return;

    const tree = world.getTree(tx, ty);
    if (tree) {
      const x = tx * TILE_SIZE;
      const y = ty * TILE_SIZE;
      const item = getItem(tree.blockId);
      const prog = world.getTreeProgress(tree, nowMs);
      const pct = Math.round(prog * 100);
      const remMs = Math.max(0, tree.plantedAtMs + tree.growTimeSec * 1000 - nowMs);
      const label =
        remMs <= 0
          ? `${item.name} Ağacı (%100 • HAZIR!)`
          : `${item.name} Ağacı (%${pct} • ${growText(Math.ceil(remMs / 1000))})`;
      this.labels.push({ x: x + TILE_SIZE / 2, y: y - 6, text: label, info: true, color: remMs <= 0 ? '#a1dd82' : '#ddd' });
    }
  }

  // Ekran pikselinde yerleştir. Önce kendi konuşmamız, sonra diğer oyuncular ve tabelalar.
  _renderLabels(ctx, matrix, { dpr, viewW: width, viewH: height, player }) {
    const scale = matrix.a / dpr;
    const feet = Math.round((player.y + player.h) * scale + matrix.f / dpr);
    const nameTop = feet - Math.ceil(56 * scale);
    // Sohbet çekmecesi sahnenin üstüne açılır, balonları karakterin altına itmez.
    const safeTop = width < 600 ? 36 : 8;
    const size = Math.max(13, Math.min(17, Math.round(8 * scale)));
    const line = size + 6;
    const placed = [];
    ctx.save();
    ctx.font = size + 'px "Monocraft Isim", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const label of this.labels.reverse()) {
      const cx = Math.round(label.x * scale + matrix.e / dpr);
      const anchor = Math.round(label.y * scale + matrix.f / dpr);
      const icon = label.sign || label.info ? 24 : 0;
      const limit = Math.min(320, width - 44 - icon);
      // Ölçerken en yeni mesajdan başla. Yer daralırsa önce eski mesajlardan vazgeç.
      const messages = label.messages || [label];
      const boxes = [];
      const bottom = Math.min(height - 10, icon ? Math.min(anchor, nameTop - 8) : anchor - 8);
      let total = 0;
      let left = width, right = 0, top = 0;
      for (let i = messages.length - 1; i >= 0; i--) {
        const { text } = messages[i];
        const lines = [];
        let row = '';
        for (const word of text.trim().split(/\s+/)) {
          const next = row ? row + ' ' + word : word;
          if (ctx.measureText(next).width <= limit) {
            row = next;
            continue;
          }
          if (row) lines.push(row);
          row = '';
          for (const char of word) {
            if (row && ctx.measureText(row + char).width > limit) {
              lines.push(row);
              row = '';
            }
            row += char;
          }
        }
        if (row) lines.push(row);
        if (!lines.length) continue;
        const w = Math.ceil(Math.max(...lines.map(s => ctx.measureText(s).width))) + 24 + icon;
        const h = line * lines.length + 16;
        const x = Math.max(10, Math.min(width - w - 10, Math.round(cx - w / 2)));
        const nextHeight = total + (boxes.length ? 6 : 0) + h;
        const nextLeft = Math.min(x, left), nextRight = Math.max(x + w, right);
        const obstacles = placed.filter(b => nextLeft < b.right + 8 && nextRight + 8 > b.left);
        let y = bottom - nextHeight;
        for (const b of obstacles.sort((a, b) => b.top - a.top)) {
          if (y < b.bottom + 10 && y + nextHeight + 10 > b.top) y = b.top - nextHeight - 10;
        }
        if (y < safeTop && (obstacles.length || boxes.length)) break;
        boxes.push({ x, w, h, lines });
        [top, total, left, right] = [y, nextHeight, nextLeft, nextRight];
      }
      if (!boxes.length) continue;
      placed.push({ left, right, top, bottom: top + total });
      let y = top;
      for (let i = boxes.length - 1; i >= 0; i--) {
        const box = boxes[i];
        const tail = i === 0;
        this._drawLabel(ctx, label, box, y, line, icon, cx, tail);
        y += box.h + 6;
      }
    }
    ctx.restore();
  }

  _drawLabel(ctx, label, { x, w, h, lines }, y, line, icon, cx, tail) {
    // Envanter ve sohbet paneliyle aynı kesik köşeler, üst ışık ve koyu kenar.
    const panel = (inset, color, drop = 0) => {
      const a = x + inset, b = y + inset + drop, u = w - 2 * inset, v = h - 2 * inset;
      const r = Math.max(2, 7 - inset);
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.rect(a + r, b, u - 2 * r, v);
      ctx.rect(a + 2, b + 2, u - 4, v - 4);
      ctx.rect(a, b + r, u, v - 2 * r);
      ctx.fill();
    };
    panel(0, 'rgba(0,0,0,.27)', 3);
    panel(0, '#101113');
    panel(2, '#585b60');
    panel(4, '#252628');
    ctx.fillStyle = '#85888d';
    ctx.fillRect(x + 8, y + 2, w - 16, 1);
    const mid = Math.round(y + h / 2);
    if (icon) {
      ctx.fillStyle = label.color;
      if (label.sign) {
        ctx.fillRect(x + 12, mid - 7, 16, 10);
        ctx.fillRect(x + 18, mid + 3, 4, 5);
        ctx.fillStyle = '#252628';
        ctx.fillRect(x + 15, mid - 3, 10, 2);
      } else {
        ctx.fillRect(x + 18, mid - 7, 4, 3);
        ctx.fillRect(x + 18, mid - 2, 4, 8);
        ctx.fillRect(x + 16, mid + 5, 8, 2);
      }
    } else if (tail) {
      // Kuyruk yalnızca oyuncuya en yakın balonda çizilir.
      const tip = Math.max(x + 12, Math.min(cx, x + w - 12));
      for (let i = 0; i < 6; i++) {
        const half = Math.floor(10 - i * 1.5);
        const rowY = y + h - 4 + i * 2;
        ctx.fillStyle = '#101113';
        ctx.fillRect(tip - half, rowY, half * 2, 2);
        ctx.fillStyle = '#585b60';
        ctx.fillRect(tip - half + 2, rowY, half * 2 - 4, 2);
        if (half > 4) {
          ctx.fillStyle = '#252628';
          ctx.fillRect(tip - half + 4, rowY, half * 2 - 8, 2);
        }
      }
    }
    ctx.fillStyle = label.moderator ? '#ebcfff' : '#fafafa';
    lines.forEach((s, i) => ctx.fillText(s, Math.round(x + (w + icon) / 2), y + 9 + (i + 0.5) * line));
  }

  /** Kanat çifti gövdenin iki yanından çıkar; ölçek karakterin pikseliyle aynıdır. */
  _drawWingsSprite(ctx, eq, anim, nowSec, vy) {
    if (eq.wings === ITEM_ID.ECLIPSE_WINGS) {
      drawEclipseWings(ctx, anim, nowSec, vy);
      return;
    }
    const wing = this.charSprites.wings[eq.wings];
    if (!wing) return;
    const half = wing.width / 2;
    const h = wing.height;
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(wing, 0, 0, half, h, -6 - half, -27, half, h);
    ctx.drawImage(wing, half, 0, half, h, 6, -27, half, h);
  }

  /**
   * Karakter Render Motoru (AnimationController tabanlı)
   * Tek merkez pivot + tek aynalama: ctx.translate(cx, bottomY) -> rotate(tilt) -> scale(dir * sx, sy)
   * Katman Sırası:
   *  1. Arka Kanat / Pelerin / Jetpack (48×48)
   *  2. Arka Kol
   *  3. Alt Gövde: Pantolon & Ayakkabı (4 kare yürüme + jump/fall)
   *  4. Üst Gövde: Gömlek / Zırh (32×32)
   *  5. Kafa (32×32, 6 ten rengi)
   *  6. Göz / Yüz İfadesi + Yüz Aksesuarı (32×32 — kafa ile birebir kilitli)
   *  7. Saç (32×32 — kafa ile birebir kilitli)
   *  8. Şapka / Taç / Halo (32×32 — kafa ile birebir kilitli)
   *  9. Ön Kol & El Eşyası (3 Aşamalı Vuruş + El Pivotuna Tam Sabitli Silah)
   * 10. Vuruş Darbe Efekti & Mod Aurası
   */
  /** Uzaktan bakan mod dünyanın dışını da görür: orası düz koyu, dünyanın bittiği yer belli. */
  _renderOutside(ctx, world, camX, camY, w, h) {
    const W = world.width * TILE_SIZE;
    const H = world.height * TILE_SIZE;
    const left = camX - w / 2 - 2;
    const top = camY - h / 2 - 2;
    const right = camX + w / 2 + 2;
    const bottom = camY + h / 2 + 2;
    ctx.fillStyle = '#0d141a';
    if (left < 0) ctx.fillRect(left, top, -left, bottom - top);
    if (right > W) ctx.fillRect(W, top, right - W, bottom - top);
    if (top < 0) ctx.fillRect(left, top, right - left, -top);
    if (bottom > H) ctx.fillRect(left, H, right - left, bottom - H);
  }

  _touchesDirt(world, tx, ty) {
    return (
      world.getFG(tx, ty - 1) === ITEM_ID.DIRT ||
      world.getFG(tx + 1, ty) === ITEM_ID.DIRT ||
      world.getFG(tx, ty + 1) === ITEM_ID.DIRT ||
      world.getFG(tx - 1, ty) === ITEM_ID.DIRT
    );
  }

  /** Yalnız gövde ve kanat, isimsiz ve gölgesiz (ölüm efekti bunu parçalar). */
  drawBody(ctx, ch, cx, bottomY, nowSec) {
    const dir = ch.facing >= 0 ? 1 : -1;
    if (!ch.eyesOnly) {
      ctx.save();
      ctx.scale(dir, 1);
      this._drawWingsSprite(ctx, ch.equipped, ch.anim, nowSec, ch.vy);
      ctx.restore();
    }
    drawHero(ctx, ch, cx, bottomY, dir, 1, this.charSprites, nowSec);
  }

  _renderCharacter(ctx, ch, nowSec) {
    if (ch.dying) {
      drawDeath(ctx, ch.dying);
      return;
    }
    // Kamera gibi ekran pikseline yuvarlanır; dünya pikseline yuvarlanınca karakter yürürken titrer
    const k = ctx.getTransform().a;
    const cx = Math.round((ch.x + ch.w / 2) * k) / k;
    const bottomY = Math.round((ch.y + ch.h) * k) / k;
    const dir = ch.facing >= 0 ? 1 : -1;
    const eq = ch.equipped || {};
    const anim = ch.anim;
    const st = anim.state;

    // Adım döngüsü: bacak karesi, kol salınımı ve gövde sekmesi aynı açıdan beslenir
    const stride = anim.walkPhase * 0.95;
    const walking = st === 'walk' || (st === 'emote' && ch.emote === 'dance');
    const idleBreath = anim.getIdleBreathOffset();
    const danceBob = ch.emote === 'dance' ? -Math.round(Math.abs(Math.sin(anim.walkPhase)) * 3) : 0;
    const walkBob = st === 'walk' ? -Math.round(Math.abs(Math.sin(stride)) * 2) : 0;
    const swimBob = st === 'swim' ? Math.round(Math.sin(anim.swimPhase) * 2) : 0;
    const jumpBob = st === 'jump' ? -1 : 0;
    const bobY = idleBreath + danceBob + walkBob + swimBob + jumpBob;

    const armSwing =
      st === 'walk'
        ? Math.round(Math.cos(stride) * 5)
        : st === 'swim'
          ? Math.round(Math.sin(anim.swimPhase) * 5)
          : 0;

    const swingPose = anim.getSwingPose();

    const ringDef = eq.ring ? getItem(eq.ring) : null;
    // Growtopia oranı: boy 1 blok (32 px), genişlik yaklaşık 0.69 blok (22 px). Poz 26x49 px.
    const charScale = (32 / 49) * (ringDef && ringDef.charScale ? ringDef.charScale : 1);
    const phantomAlpha = ringDef && ringDef.phantomAlpha && ringDef.phantomAlpha < 1 ? ringDef.phantomAlpha : 1;

    ctx.save();
    ctx.translate(cx, bottomY);

    // Ring of Midnight (#258): karanlık mağaralarda / gece havasında karakter etrafına yumuşak gece moru görüş ışığı
    if (!ch.eyesOnly && ringDef && ringDef.nightVisionGlow) {
      const g = ctx.createRadialGradient(0, -16, 4, 0, -16, 92);
      g.addColorStop(0, 'rgba(168, 85, 247, 0.26)');
      g.addColorStop(0.55, 'rgba(109, 40, 217, 0.11)');
      g.addColorStop(1, 'rgba(109, 40, 217, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, -16, 92, 0, Math.PI * 2);
      ctx.fill();
    }

    if (ch.invisible) ctx.globalAlpha = 0.34;
    else if (phantomAlpha < 1) ctx.globalAlpha = phantomAlpha;

    // Zemin gölgesi (ayak altında sabit)
    if (ch.onGround && !ch.eyesOnly) {
      ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
      ctx.fillRect(Math.round(-15 * charScale), -1, Math.round(30 * charScale), 3);
      ctx.fillRect(Math.round(-11 * charScale), 2, Math.round(22 * charScale), 1);
    }

    // Kanat gövdenin arkasında durur
    const heroScale = ringDef?.charScale || 1;
    if (!ch.eyesOnly) {
      ctx.save();
      ctx.scale(dir * heroScale, heroScale);
      ctx.translate(0, bobY);
      this._drawWingsSprite(ctx, eq, anim, nowSec, ch.vy);
      ctx.restore();
    }

    drawHero(ctx, ch, cx, bottomY, dir, heroScale, this.charSprites, nowSec);

    // Emote üst ikonları
    const topAnchorY = -32 - hairRise(eq.hair) + bobY;
    if (ch.emote === 'love') {
      ctx.drawImage(getPixelIcon('heart'), -7, Math.round(topAnchorY - 8 - Math.abs(Math.sin(nowSec * 6)) * 4) - 12);
    } else if (ch.emote === 'mad') {
      ctx.fillStyle = '#ef4444';
      ctx.font = NAME_FONT;
      ctx.textAlign = 'center';
      ctx.fillText('#!?', 14, topAnchorY - 2);
    } else if (ch.emote === 'sleep') {
      ctx.fillStyle = '#bae6fd';
      ctx.font = NAME_FONT;
      ctx.textAlign = 'center';
      ctx.fillText('Zzz', 13, topAnchorY - 4 - ((nowSec * 8) % 8));
    } else if (ch.emote === 'laugh') {
      ctx.fillStyle = '#fde047';
      ctx.font = NAME_FONT;
      ctx.textAlign = 'center';
      ctx.fillText('HAHA!', 0, topAnchorY - 8 - Math.abs(Math.sin(nowSec * 10)) * 3);
    }

    ctx.globalAlpha = 1;

    // İsim Etiketi
    // Nefes ve yürüme sekmesine katılmaz, isim sabit durur
    const nameY = -37 - hairRise(eq.hair) + airLift(ch);
    const nameW = ch.eyesOnly ? 0 : drawNameTag(ctx, titledName(ch.displayName, ch.look), nameY, ch.nameColor, ch.look, nowSec);
    ctx.textAlign = 'center';

    // Sesli Sohbet Konuşuyor Göstergesi (Yeşil parlayan ses dalgaları)
    if (ch.isSpeaking) {
      const sx = Math.round(nameW / 2 + 5);
      const sy = nameY - 6;
      const wave = 0.55 + 0.45 * Math.sin(nowSec * 18);
      ctx.fillStyle = '#14532d';
      ctx.fillRect(sx - 1, sy - 1, 9, 8);
      ctx.fillStyle = '#4ade80';
      ctx.fillRect(sx, sy + 1, 2, 4);
      ctx.fillRect(sx + 2, sy, 2, 6);
      ctx.fillStyle = `rgba(134, 239, 172, ${wave.toFixed(2)})`;
      ctx.fillRect(sx + 5, sy + 1, 1, 4);
      ctx.fillRect(sx + 7, sy, 1, 6);
    }

    // Elde anahtar varken ismin yanında sallanan simge: kendinde profili, başkasında oyuncu kartını açar
    if (ch.wrench) {
      const wx = nameW ? nameW / 2 + (ch.isSpeaking ? 21 : 9) : 0;
      const wy = nameY - 4;
      ctx.save();
      ctx.translate(wx, wy);
      ctx.rotate(Math.sin(nowSec * 4) * 0.3);
      ctx.drawImage(this.atlas.getIconCanvas(ITEM_ID.WRENCH), -6, -6, 12, 12);
      ctx.restore();
      this.selfWrench = { x: cx + wx, y: bottomY + wy };
    }

    if (ch.speech?.messages.length) this.labels.push({
      x: cx, y: bottomY + nameY - 12, messages: ch.speech.messages,
      moderator: ch.isModerator,
    });

    ctx.restore();
  }
}
