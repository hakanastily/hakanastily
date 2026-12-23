import { TILE_SIZE, ITEM_ID, LAYER, isSeedId } from '../core/Constants.js';
import { getItem } from '../data/ItemDatabase.js';
import { getWeaponGrip } from './CharacterSprites.js';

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
      npcs,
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
    this.parallax.render(ctx, camera, viewW, viewH, world.weather);

    // Kamera dönüşümü (pixel-snap, screenToWorld ile 1:1 eşleşir)
    ctx.save();
    const camX = camera.renderX;
    const camY = camera.renderY;
    ctx.translate(Math.round(viewW / 2), Math.round(viewH / 2));
    ctx.scale(camera.zoom, camera.zoom);
    ctx.translate(-camX, -camY);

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
        const sp = this.atlas.getTileSprite(bgId, 0, 0);
        if (sp) {
          ctx.drawImage(sp.image, sp.sx, sp.sy, sp.sw, sp.sh, tx * TILE_SIZE, ty * TILE_SIZE, TILE_SIZE, TILE_SIZE);
        }
      }
    }

    // 3. Kilit Alanı Görselleştirme (Culled)
    this._renderLockAreas(ctx, world, nowSec, viewMinX, viewMaxX, viewMinY, viewMaxY);

    // 4. Klasik Growtopia Blok Derinlik Gölgeleri (Culled)
    ctx.fillStyle = 'rgba(0, 0, 0, 0.30)';
    for (let ty = startY; ty <= endY; ty++) {
      for (let tx = startX; tx <= endX; tx++) {
        const fgId = world.getFG(tx, ty);
        if (fgId === ITEM_ID.AIR) continue;
        const item = getItem(fgId);
        if (!item.castsShadow) continue;
        if (item.oneWay) {
          ctx.fillRect(tx * TILE_SIZE + 4, ty * TILE_SIZE + 5, TILE_SIZE, 10);
        } else {
          ctx.fillRect(tx * TILE_SIZE + 4, ty * TILE_SIZE + 5, TILE_SIZE, TILE_SIZE);
        }
      }
    }

    // 5. Ön Blok (FG) + Cached Auto-Tile + 80ms Hit Flash & 1-2px Shake + Çatlaklar (Culled)
    const activeCp = progression ? progression.activeCheckpoint : null;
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
          const isActiveCp =
            fgId === ITEM_ID.CHECKPOINT &&
            activeCp &&
            activeCp.worldName === world.name &&
            activeCp.tx === tx &&
            activeCp.ty === ty;

          if (isActiveCp && this.atlas.checkpointActiveSprite) {
            ctx.drawImage(this.atlas.checkpointActiveSprite, px, py);
          } else {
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
              const sp = this.atlas.getTileSprite(fgId, mask, frame);
              if (sp) {
                ctx.drawImage(sp.image, sp.sx, sp.sy, sp.sw, sp.sh, px, py, TILE_SIZE, TILE_SIZE);
              }
            }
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
    this._renderTrees(ctx, world, startX, endX, startY, endY, nowMs, nowSec);

    // 7. Yerdeki Fiziksel Eşyalar & 3 Kare Parıldayan Gemler (Culled)
    this._renderWorldDrops(ctx, world, nowSec, viewMinX, viewMaxX, viewMinY, viewMaxY);

    // 8. Dirty-Flag Cached 2D Lightmap (Sadece 2 drawImage çağrısı!)
    if (this.lighting) {
      this.lighting.render(ctx, world, startX, endX, startY, endY);
    }

    // 9. Hedef Blok Seçim Çerçevesi
    this._renderTargetReticle(ctx, world, player, camera, input, mod, viewW, viewH, nowMs, dt);

    // 10. Yakındaki Tabela & Vending Fiyat Balonları (Culled)
    this._renderNearbyWorldBubbles(ctx, world, player, progression);

    // 11. Otonom NPC Botlar (Culled + Clean AnimationController)
    if (npcs) {
      for (const npc of npcs.npcs) {
        if (npc.x < viewMinX - 48 || npc.x > viewMaxX + 48 || npc.y < viewMinY - 48 || npc.y > viewMaxY + 48) {
          continue;
        }
        this._renderChibiCharacter(
          ctx,
          {
            x: npc.x,
            y: npc.y,
            w: npc.w,
            h: npc.h,
            facing: npc.facing,
            onGround: npc.onGround,
            vy: npc.vy,
            anim: npc.anim,
            emote: npc.emote,
            skinTone: npc.skinTone ?? 0,
            equipped: npc.equipped || {},
            displayName: npc.name,
            isModerator: false,
            showWrenchPrompt: holdingWrench ? 'TRADE' : null,
            speechText: npc.speechText,
            invisible: false,
          },
          nowSec
        );
      }
    }

    // 11B. Online Uzak Oyuncular (Gerçek Zamanlı Multiplayer + Petleri + Konuşma Göstergesi)
    if (remotePlayers) {
      for (const rp of remotePlayers.values()) {
        if (rp.x < viewMinX - 48 || rp.x > viewMaxX + 48 || rp.y < viewMinY - 48 || rp.y > viewMaxY + 48) {
          continue;
        }
        if (rp.equipped && rp.equipped.pet) {
          this._renderPetSprite(ctx, rp.equipped.pet, rp.petState, nowSec);
        }
        this._renderChibiCharacter(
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
            isModerator: rp.isModerator,
            isOnlinePeer: true,
            isSpeaking: Boolean(rp.isSpeaking),
            showWrenchPrompt: null,
            speechText: rp.speechText,
            invisible: Boolean(rp.invisible),
          },
          nowSec
        );
      }
    }

    // 12. Oyuncunun Animasyonlu 32×32 Evcil Hayvanı (Pet)
    this._renderPlayerPet(ctx, player, nowSec);

    // 13. Oyuncu Karakteri (@Mod — Clean AnimationController + Grip-Pivot 3 Aşamalı Vuruş)
    this._renderChibiCharacter(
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
        equipped: player.inventory ? player.inventory.equipped : {},
        displayName: player.displayName,
        isModerator: player.isModerator,
        isSpeaking: Boolean(player.isSpeaking),
        showWrenchPrompt: holdingWrench ? 'PROFİL' : null,
        speechText: player.speechText,
        invisible: Boolean(mod && mod.invisible),
      },
      nowSec
    );

    // 14. Parçacıklar & Efektler (Strict Viewport Culled)
    particles.render(ctx, viewMinX - 24, viewMaxX + 24, viewMinY - 24, viewMaxY + 24);
    if (effects) effects.render(ctx, viewMinX, viewMaxX, viewMinY, viewMaxY);

    ctx.restore();
  }

  _renderPlayerPet(ctx, player, nowSec) {
    const petId = player.inventory ? player.inventory.equipped.pet : null;
    if (!petId) return;
    this._renderPetSprite(ctx, petId, player.petState, nowSec);
  }

  _renderPetSprite(ctx, petId, p, nowSec) {
    const sprite = this.charSprites.getPetCanvas(petId, nowSec);
    if (!sprite || !p) return;
    const px = Math.round(p.x);
    const py = Math.round(p.y);

    ctx.save();
    ctx.translate(px, py);
    if (petId === ITEM_ID.PET_FLOATING_GHOST || petId === ITEM_ID.PET_ECTO_BUDDY) {
      ctx.globalAlpha = 0.78 + 0.14 * Math.sin(nowSec * 5);
    }
    if (petId === ITEM_ID.PET_CYBER_DRONE) {
      const a = 0.25 + 0.18 * Math.sin(nowSec * 8);
      ctx.fillStyle = `rgba(34, 211, 238, ${a.toFixed(2)})`;
      ctx.fillRect(-8, 4, 16, 10);
    } else if (petId === ITEM_ID.PET_VOID_WISP) {
      const a = 0.24 + 0.14 * Math.sin(nowSec * 7);
      ctx.fillStyle = `rgba(168, 85, 247, ${a.toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(0, 0, 14, 0, Math.PI * 2);
      ctx.fill();
    }

    let sx = p.facing >= 0 ? 1 : -1;
    let sy = 1;
    if (petId === ITEM_ID.PET_MINI_SLIME) {
      const sq = Math.sin(nowSec * 7.5);
      sx *= 1 - sq * 0.14;
      sy = 1 + sq * 0.14;
    } else if (petId === ITEM_ID.PET_GOLDEN_KOI_FLOAT) {
      ctx.rotate(Math.sin(nowSec * 5.5) * 0.18);
    }
    ctx.scale(sx, sy);
    ctx.drawImage(sprite, -14, -14, 28, 28);
    ctx.restore();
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
    } else if (fgId === ITEM_ID.MANNEQUIN) {
      const man = world.mannequins.get(idx);
      if (man && man.equipped) {
        this._renderMannequinOutfit(ctx, px + 16, py + 28, man.equipped, nowSec);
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
        ctx.font = 'bold 14px monospace';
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
      ctx.font = 'bold 10px sans-serif';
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
      if (def.machineType || def.isLock || def.isSign || (def.isDoor && fgId !== ITEM_ID.WHITE_DOOR) || def.weatherType) {
        const a = 0.45 + 0.45 * Math.sin(nowSec * 7);
        ctx.strokeStyle = `rgba(253, 224, 71, ${a.toFixed(2)})`;
        ctx.lineWidth = 1.5;
        ctx.strokeRect(px + 1, py + 1, TILE_SIZE - 2, TILE_SIZE - 2);
      }
    }
  }

  _renderLockAreas(ctx, world, nowSec, viewMinX, viewMaxX, viewMinY, viewMaxY) {
    if (world.locks.size === 0) return;
    const pulse = 0.5 + 0.5 * Math.sin(nowSec * 6);
    for (const [idx, lock] of world.locks.entries()) {
      if (lock.wholeWorld || !lock.radius) continue;
      const tx = idx % world.width;
      const ty = Math.floor(idx / world.width);
      const r = lock.radius;
      const x = (tx - r) * TILE_SIZE;
      const y = (ty - r) * TILE_SIZE;
      const size = (r * 2 + 1) * TILE_SIZE;
      if (x + size < viewMinX || x > viewMaxX || y + size < viewMinY || y > viewMaxY) continue;

      const isHighlighted = world.highlightLockIdx === idx && world.highlightLockTimer > 0;
      ctx.save();
      ctx.fillStyle = isHighlighted
        ? `rgba(250, 204, 21, ${(0.08 + pulse * 0.1).toFixed(2)})`
        : 'rgba(76, 201, 240, 0.06)';
      ctx.strokeStyle = isHighlighted
        ? `rgba(254, 240, 138, ${(0.65 + pulse * 0.35).toFixed(2)})`
        : `rgba(76, 201, 240, ${(0.38 + pulse * 0.28).toFixed(2)})`;
      ctx.lineWidth = isHighlighted ? 2.5 : 1.5;
      ctx.setLineDash([5, 4]);
      ctx.fillRect(x, y, size, size);
      ctx.strokeRect(x + 1, y + 1, size - 2, size - 2);
      ctx.restore();
    }
  }

  _renderMannequinOutfit(ctx, cx, bottomY, eq, nowSec) {
    ctx.save();
    ctx.translate(cx, bottomY);
    ctx.scale(0.65, 0.65);
    this._drawWingsSprite(ctx, eq, true, 0, null, nowSec);
    if (eq.shirt) {
      const tc = this.charSprites.getTorsoCanvas(eq.shirt, nowSec);
      if (tc) ctx.drawImage(tc, -16, -28);
    }
    if (eq.hair) {
      const hc = this.charSprites.getHairCanvas(eq.hair, nowSec);
      if (hc) ctx.drawImage(hc, -16, -42);
    }
    if (eq.hat) {
      const hatC = this.charSprites.getHatCanvas(eq.hat, nowSec);
      if (hatC) ctx.drawImage(hatC, -16, -42);
    }
    ctx.restore();
  }

  _renderTrees(ctx, world, startX, endX, startY, endY, nowMs, nowSec) {
    for (const [idx, tree] of world.trees.entries()) {
      const tx = idx % world.width;
      const ty = Math.floor(idx / world.width);
      if (tx < startX || tx > endX || ty < startY || ty > endY) continue;

      const x = tx * TILE_SIZE;
      const y = ty * TILE_SIZE;
      const progress = world.getTreeProgress(tree, nowMs);
      const ready = progress >= 1;
      const stage = ready ? 3 : progress < 0.33 ? 0 : progress < 0.66 ? 1 : 2;

      const sprite = this.atlas.getTreeStageSprite(tree.blockId, stage);
      if (sprite) {
        if (ready) {
          const sway = Math.sin(nowSec * 2.4 + idx * 0.7) * 0.04;
          ctx.save();
          ctx.translate(x + 16, y + 32);
          ctx.rotate(sway);
          ctx.drawImage(sprite, -16, -32);
          ctx.restore();
        } else {
          ctx.drawImage(sprite, x, y);
        }
      }

      if (ready) {
        const pulse = Math.sin(nowSec * 6 + idx) * 1.2;
        const icon = this.atlas.getIconCanvas(tree.blockId);
        const fruitPositions = [
          [x + 6, y + 5 + pulse],
          [x + 18, y + 4 - pulse],
          [x + 12, y + 11 + pulse * 0.7],
        ];
        const count = Math.min(3, tree.fruitCount || 2);
        for (let f = 0; f < count; f++) {
          const [fx, fy] = fruitPositions[f];
          ctx.fillStyle = 'rgba(254, 240, 138, 0.85)';
          ctx.fillRect(Math.round(fx - 1), Math.round(fy - 1), 10, 10);
          if (icon) {
            ctx.drawImage(icon, 0, 0, TILE_SIZE, TILE_SIZE, Math.round(fx), Math.round(fy), 8, 8);
          }
        }
      } else {
        ctx.fillStyle = 'rgba(0, 0, 0, 0.75)';
        ctx.fillRect(x + 4, y + 29, 24, 3);
        ctx.fillStyle = '#4ade80';
        ctx.fillRect(x + 5, y + 30, Math.round(22 * progress), 1);
      }
    }
  }

  _renderWorldDrops(ctx, world, nowSec, viewMinX, viewMaxX, viewMinY, viewMaxY) {
    for (let i = 0; i < world.drops.length; i++) {
      const d = world.drops[i];
      if (d.x < viewMinX - 24 || d.x > viewMaxX + 24 || d.y < viewMinY - 24 || d.y > viewMaxY + 24) {
        continue;
      }
      const bob = Math.sin(nowSec * 5 + d.bobPhase) * 2.2;
      const dx = Math.round(d.x);
      const dy = Math.round(d.y + bob);

      ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
      ctx.fillRect(dx - 6, Math.round(d.y + 6), 12, 3);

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
          ctx.font = 'bold 8px sans-serif';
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
        if (isNeon) {
          const nc = neonHex[world.neonSignColors.get(idx) || 'cyan'] || '#22d3ee';
          this._drawBubble(ctx, sx, sy - 8, text, 'rgba(11, 14, 28, 0.95)', nc, nc);
        } else {
          this._drawBubble(ctx, sx, sy - 8, text, 'rgba(38, 24, 12, 0.94)', '#eab308', '#fef3c7');
        }
      }
    }

    if (progression) {
      const ptx = Math.floor(pc.x / TILE_SIZE);
      const pty = Math.floor(pc.y / TILE_SIZE);
      for (let ty = Math.max(0, pty - 3); ty <= Math.min(world.height - 1, pty + 3); ty++) {
        for (let tx = Math.max(0, ptx - 3); tx <= Math.min(world.width - 1, ptx + 3); tx++) {
          if (world.getFG(tx, ty) === ITEM_ID.TROPHY_STAND) {
            const bestPk = progression.parkourBestMs[world.name];
            const pkTxt = bestPk ? `${(bestPk / 1000).toFixed(2)}s` : '--';
            const fishTxt = progression.stats.bestFishLb ? `${progression.stats.bestFishLb} lb` : '--';
            const label = `🏆 ${player.displayName} • LV ${progression.level} • Balık: ${fishTxt} • Parkur: ${pkTxt}`;
            this._drawBubble(ctx, (tx + 0.5) * TILE_SIZE, ty * TILE_SIZE - 8, label, 'rgba(20, 14, 34, 0.94)', '#facc15', '#fef08a');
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
        this._drawBubble(ctx, sx, sy - 8, label, 'rgba(7, 45, 76, 0.94)', '#38bdf8', '#fef08a');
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
          : `${item.name} Ağacı (%${pct} • ${Math.ceil(remMs / 1000)} sn)`;
      this._drawBubble(ctx, x + TILE_SIZE / 2, y - 6, label, 'rgba(10, 36, 64, 0.94)', '#4cc9f0', remMs <= 0 ? '#86efac' : '#e0f2fe');
    }
  }

  _drawBubble(ctx, cx, bottomY, text, bg, border, fg) {
    ctx.save();
    ctx.font = 'bold 9px "Trebuchet MS", sans-serif';
    const maxW = 195;
    const words = text.split(' ');
    const lines = [];
    let current = '';
    for (const w of words) {
      const test = current ? `${current} ${w}` : w;
      if (ctx.measureText(test).width > maxW && current) {
        lines.push(current);
        current = w;
      } else {
        current = test;
      }
    }
    if (current) lines.push(current);

    let boxW = 0;
    for (const l of lines) boxW = Math.max(boxW, ctx.measureText(l).width);
    boxW = Math.ceil(boxW + 12);
    const lineH = 11;
    const boxH = lines.length * lineH + 8;

    const bx = Math.round(cx - boxW / 2);
    const by = Math.round(bottomY - boxH - 4);

    ctx.fillStyle = bg;
    ctx.strokeStyle = border;
    ctx.lineWidth = 1.5;
    ctx.fillRect(bx, by, boxW, boxH);
    ctx.strokeRect(bx, by, boxW, boxH);
    ctx.fillStyle = bg;
    ctx.fillRect(Math.round(cx - 3), by + boxH, 6, 3);

    ctx.fillStyle = fg;
    ctx.textAlign = 'center';
    for (let i = 0; i < lines.length; i++) {
      ctx.fillText(lines[i], Math.round(cx), by + 11 + i * lineH);
    }
    ctx.restore();
  }

  _drawWingsSprite(ctx, eq, onGround, vy, anim, nowSec) {
    const wingsId = eq.wings;
    if (!wingsId || !this.charSprites.wings[wingsId]) return;
    const frames = this.charSprites.wings[wingsId];
    const def = getItem(wingsId);

    if (def.wingKind === 'jetpack' || wingsId === ITEM_ID.JETPACK || wingsId === ITEM_ID.BACK_CYBER_THRUSTER) {
      const boost = !onGround && vy < 20 ? 1 : 0;
      ctx.drawImage(frames[boost] || frames[0], -24, -36);
      return;
    }

    if (
      def.wingKind === 'cape' ||
      wingsId === ITEM_ID.COSMIC_CAPE ||
      wingsId === ITEM_ID.ROYAL_CAPE ||
      wingsId === ITEM_ID.MOD_CAPE
    ) {
      const f = anim ? anim.getCapeFrameIndex(frames.length) : Math.floor(nowSec * 4) % frames.length;
      ctx.drawImage(frames[f], -24, -36);
      return;
    }

    const frameIdx = anim
      ? anim.getWingFrameIndex(frames.length, onGround)
      : Math.sin(nowSec * 3.2) > 0.35 ? 1 : 0;
    ctx.drawImage(frames[frameIdx], -24, -38);
  }

  /**
   * Bug-Free Unified Pivot Chibi Karakter Render Motoru (AnimationController tabanlı)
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
  _renderChibiCharacter(ctx, ch, nowSec) {
    const cx = Math.round(ch.x + ch.w / 2);
    const bottomY = Math.round(ch.y + ch.h);
    const dir = ch.facing >= 0 ? 1 : -1;
    const eq = ch.equipped || {};
    const anim = ch.anim;
    const st = anim.state;

    // Gövde dikey sekme & 1px doğal Idle nefes alma salınımı (tüm üst katmanlar aynı bobY'ye kilitli!)
    const idleBreath = anim.getIdleBreathOffset();
    const danceBob = ch.emote === 'dance' ? -Math.round(Math.abs(Math.sin(anim.walkPhase)) * 3) : 0;
    const walkBob = st === 'walk' ? -Math.round(Math.abs(Math.sin(anim.walkPhase)) * 1.5) : 0;
    const swimBob = st === 'swim' ? Math.round(Math.sin(anim.swimPhase) * 2) : 0;
    const jumpBob = st === 'jump' ? -1 : 0;
    const bobY = idleBreath + danceBob + walkBob + swimBob + jumpBob;

    const armSwing =
      st === 'walk'
        ? Math.round(Math.sin(anim.walkPhase) * 2.5)
        : st === 'swim'
          ? Math.round(Math.sin(anim.swimPhase) * 3)
          : 0;

    const swingPose = anim.getSwingPose();

    const ringDef = eq.ring ? getItem(eq.ring) : null;
    const charScale = ringDef && ringDef.charScale ? ringDef.charScale : 1;
    const phantomAlpha = ringDef && ringDef.phantomAlpha && ringDef.phantomAlpha < 1 ? ringDef.phantomAlpha : 1;

    ctx.save();
    ctx.translate(cx, bottomY);

    // Ring of Midnight (#258): karanlık mağaralarda / gece havasında karakter etrafına yumuşak gece moru görüş ışığı
    if (ringDef && ringDef.nightVisionGlow) {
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
    if (ch.onGround) {
      ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
      ctx.fillRect(Math.round(-10 * charScale), -1, Math.round(20 * charScale), 3);
    }

    // TEK MERKEZ PİVOT + AYNAMA + SQUASH & STRETCH + RING OF SHRINKING + TILT
    ctx.save();
    if (anim.tilt !== 0) ctx.rotate(anim.tilt);
    ctx.scale(dir * anim.scaleX * charScale, anim.scaleY * charScale);

    // 0. ANCIENT RELIC (48×48 OMUZ ESERİ — arka omzun hemen üstünde sinüzoidal süzülür!)
    if (eq.relic) {
      const relicSprite = this.charSprites.getRelicCanvas(eq.relic, nowSec);
      if (relicSprite) {
        const relicBob = Math.round(Math.sin(nowSec * 3.8) * 3);
        ctx.drawImage(relicSprite, -34, -52 + bobY + relicBob, 34, 34);
      }
    }

    // 1. ARKA KANAT / PELERİN / JETPACK (48×48)
    ctx.save();
    ctx.translate(0, bobY);
    this._drawWingsSprite(ctx, eq, ch.onGround, ch.vy || 0, anim, nowSec);
    ctx.restore();

    // 2. ARKA KOL (Karşıt kol salınımı)
    const backFist = this.charSprites.getFist(ch.skinTone, false);
    ctx.drawImage(backFist, -12 - armSwing, -18 + bobY);

    // 3. ALT GÖVDE: BACAKLAR, PANTOLON & AYAKKABI
    const legSet = this.charSprites.getLegSet(eq.pants, eq.shoes);
    let legSprite = legSet.idle;
    if (st === 'jump' || st === 'fly') {
      legSprite = legSet.jump;
    } else if (st === 'fall') {
      legSprite = legSet.fall;
    } else if (st === 'walk' || (st === 'emote' && ch.emote === 'dance')) {
      legSprite = legSet.walk[anim.getLegFrameIndex()];
    } else if (st === 'swim') {
      legSprite = legSet.walk[Math.floor(anim.swimPhase) % 4];
    }
    ctx.drawImage(legSprite, -16, -11 + swimBob);

    // 4. ÜST GÖVDE: GÖMLEK / ZIRH (32×32)
    const torsoSprite = this.charSprites.getTorsoCanvas(eq.shirt, anim.time);
    ctx.drawImage(torsoSprite, -16, -28 + bobY);

    // 5. KAFA + GÖZ + YÜZ + SAÇ + ŞAPKA (Hepsi AYNI headBaseY koordinatına kilitli!)
    const headBaseY = -42 + bobY;
    const headSprite = this.charSprites.getHead(ch.skinTone);
    ctx.drawImage(headSprite, -16, headBaseY);

    // 6. GÖZLER & YÜZ İFADESİ
    let exprKey = 'normal';
    if (ch.emote === 'mad') exprKey = 'mad';
    else if (ch.emote === 'love') exprKey = 'love';
    else if (ch.emote === 'cry') exprKey = 'cry';
    else if (ch.emote === 'laugh') exprKey = 'laugh';
    else if (ch.emote === 'sleep') exprKey = 'sleep';
    else if (swingPose.active) exprKey = 'focus';
    else if (anim.isBlinking) exprKey = 'blink';
    const eyeSprite = this.charSprites.eyes[exprKey] || this.charSprites.eyes.normal;
    ctx.drawImage(eyeSprite, -16, headBaseY);

    if (eq.face) {
      const faceSprite = this.charSprites.getFaceCanvas(eq.face, anim.time);
      if (faceSprite) ctx.drawImage(faceSprite, -16, headBaseY);
    }

    // 7. SAÇ (32×32 — kafa konturuna milimetrik sabitli)
    const hairSprite = this.charSprites.getHairCanvas(eq.hair, anim.hairWavePhase * 0.25);
    if (hairSprite) ctx.drawImage(hairSprite, -16, headBaseY);

    // 8. ŞAPKA / TAÇ / HALO (32×32 — kafa konturuna milimetrik sabitli)
    if (eq.hat) {
      const hatSprite = this.charSprites.getHatCanvas(eq.hat, anim.time);
      if (hatSprite) {
        const isHalo =
          eq.hat === ITEM_ID.GOLDEN_HALO ||
          eq.hat === ITEM_ID.HAT_DARK_HALO ||
          eq.hat === ITEM_ID.HAT_MECHA_HALO;
        const haloOffset = isHalo ? -2 + Math.round(Math.sin(anim.time * 5) * 1.5) : 0;
        ctx.drawImage(hatSprite, -16, headBaseY - 1 + haloOffset);
      }
    }

    // 9. ÖN KOL & EL EŞYASI (Bağımsız Üst Gövde 3 Aşamalı Vuruş + El Pivotuna Tam Sabitleme!)
    const isWaving = ch.emote === 'wave' && !swingPose.active;
    const handX = 3 + (swingPose.active ? swingPose.extendX : armSwing);
    const handY = isWaving
      ? -26 + Math.round(Math.sin(anim.time * 18) * 3) + bobY
      : -17 + bobY + (swingPose.active ? swingPose.offsetY : 0);

    // El merkez pivotu (yumruk 12×12 olduğu için merkez: handX + 6, handY + 6)
    const pivotX = handX + 6;
    const pivotY = handY + 6;

    const handId = eq.hand;
    if (handId && handId !== ITEM_ID.RAYMAN_FIST && this.charSprites.handItems[handId]) {
      const toolImg = this.charSprites.handItems[handId];
      const grip = getWeaponGrip(handId) || { gripX: 8, gripY: 24, scale: 0.8, restAngle: -0.15 };
      const drawW = Math.round(toolImg.width * grip.scale);
      const drawH = Math.round(toolImg.height * grip.scale);
      const totalAngle = grip.restAngle + (swingPose.active ? swingPose.weaponAngle : 0);

      const buzzX = handId === ITEM_ID.HAND_CHAINSAW && swingPose.active ? Math.round(Math.sin(nowSec * 65) * 1.5) : 0;
      const buzzY = handId === ITEM_ID.HAND_CHAINSAW && swingPose.active ? Math.round(Math.cos(nowSec * 55) * 1.5) : 0;
      ctx.save();
      ctx.translate(pivotX + buzzX, pivotY + buzzY);
      ctx.rotate(totalAngle);
      if (handId === ITEM_ID.HAND_SPACE_SABER_CYAN || handId === ITEM_ID.HAND_SPACE_SABER_PURPLE) {
        ctx.fillStyle = handId === ITEM_ID.HAND_SPACE_SABER_CYAN ? 'rgba(34,211,238,0.22)' : 'rgba(168,85,247,0.24)';
        ctx.fillRect(0, -Math.round(grip.gripY * grip.scale), drawW, Math.round(drawH * 0.72));
      }
      ctx.drawImage(toolImg, -Math.round(grip.gripX * grip.scale), -Math.round(grip.gripY * grip.scale), drawW, drawH);
      ctx.restore();
    }

    // Ön Yumruk (Silah sapının üstünde el kavrama hissi!)
    const frontFist = this.charSprites.getFist(ch.skinTone, handId === ITEM_ID.RAYMAN_FIST);
    ctx.drawImage(frontFist, handX, handY);

    // 10. VURUŞ ANINDAKİ EL DARBE HALKASI (Impact Flash)
    if (swingPose.impactFlash) {
      ctx.fillStyle = handId === ITEM_ID.RAYMAN_FIST ? '#38bdf8' : '#fef08a';
      ctx.fillRect(handX + 10, handY + 2, 3, 7);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(handX + 11, handY + 4, 2, 3);
    }

    ctx.restore(); // Tek merkez pivot & aynalama sonu

    // YÜZÜK PARILTI AURASI (Phantom Ring altın parıltısı / Prism Ring gökkuşağı)
    if (eq.ring === ITEM_ID.RING_PHANTOM) {
      const ang = nowSec * 3.5;
      ctx.fillStyle = 'rgba(254, 240, 138, 0.85)';
      ctx.fillRect(Math.round(Math.cos(ang) * 12), Math.round(-16 + Math.sin(ang) * 8), 2, 2);
      ctx.fillStyle = 'rgba(250, 204, 21, 0.75)';
      ctx.fillRect(Math.round(Math.cos(ang + Math.PI) * 12), Math.round(-16 + Math.sin(ang + Math.PI) * 8), 2, 2);
    } else if (eq.ring === ITEM_ID.RING_PRISM) {
      const rCols = ['#ef4444', '#facc15', '#22c55e', '#38bdf8', '#a855f7'];
      const ang = nowSec * 4.2;
      ctx.fillStyle = rCols[Math.floor(nowSec * 6) % rCols.length];
      ctx.fillRect(Math.round(Math.cos(ang) * 13), Math.round(-15 + Math.sin(ang) * 9), 2, 2);
    }

    // MOD AURASI (@Mod parıltı pikselleri)
    if (ch.isModerator && !ch.invisible) {
      for (let i = 0; i < 3; i++) {
        const ang = nowSec * 2.4 + i * ((Math.PI * 2) / 3);
        const ax = Math.round(Math.cos(ang) * 14);
        const ay = Math.round(-17 + Math.sin(ang * 1.4) * 11);
        ctx.fillStyle = i % 2 === 0 ? 'rgba(192, 132, 252, 0.85)' : 'rgba(56, 189, 248, 0.85)';
        ctx.fillRect(ax, ay, 2, 2);
      }
    }

    // Emote üst ikonları
    const topAnchorY = -36 + bobY;
    if (ch.emote === 'love') {
      ctx.fillStyle = '#f43f5e';
      ctx.font = 'bold 11px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('❤', 0, topAnchorY - 8 - Math.abs(Math.sin(nowSec * 6)) * 4);
    } else if (ch.emote === 'mad') {
      ctx.fillStyle = '#ef4444';
      ctx.font = 'bold 10px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('💢', 12, topAnchorY + 1);
    } else if (ch.emote === 'sleep') {
      ctx.fillStyle = '#bae6fd';
      ctx.font = 'bold 9px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Zzz', 13, topAnchorY - 4 - ((nowSec * 8) % 8));
    } else if (ch.emote === 'laugh') {
      ctx.fillStyle = '#fde047';
      ctx.font = 'bold 9px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('HAHA!', 0, topAnchorY - 8 - Math.abs(Math.sin(nowSec * 10)) * 3);
    }

    ctx.globalAlpha = 1;

    // İsim Etiketi
    const nameY = topAnchorY - (eq.hat ? 10 : 3);
    ctx.font = 'bold 9px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(0, 0, 0, 0.88)';
    ctx.fillText(ch.displayName, 1, nameY + 1);
    if (ch.isModerator) {
      ctx.fillStyle = '#c084fc';
      ctx.fillText(ch.displayName, 0, nameY);
      const fullW = ctx.measureText(ch.displayName).width;
      ctx.textAlign = 'left';
      ctx.fillStyle = '#38bdf8';
      ctx.fillText('@', -fullW / 2, nameY);
      ctx.textAlign = 'center';
    } else {
      ctx.fillStyle = ch.isOnlinePeer ? '#7dd3fc' : '#fef08a';
      ctx.fillText(ch.displayName, 0, nameY);
    }

    // Sesli Sohbet Konuşuyor Göstergesi (Yeşil parlayan ses dalgaları)
    if (ch.isSpeaking) {
      const tw = ctx.measureText(ch.displayName).width;
      const sx = Math.round(tw / 2 + 5);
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

    if (ch.showWrenchPrompt) {
      const tag = `[Wrench: ${ch.showWrenchPrompt}]`;
      ctx.font = 'bold 7px sans-serif';
      const tw = ctx.measureText(tag).width + 6;
      ctx.fillStyle = 'rgba(10, 36, 64, 0.92)';
      ctx.fillRect(Math.round(-tw / 2), nameY - 18, Math.round(tw), 10);
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 1;
      ctx.strokeRect(Math.round(-tw / 2), nameY - 18, Math.round(tw), 10);
      ctx.fillStyle = '#fde047';
      ctx.fillText(tag, 0, nameY - 10);
    }

    if (ch.speechText) {
      this._drawBubble(
        ctx,
        0,
        nameY - (ch.showWrenchPrompt ? 22 : 10),
        ch.speechText,
        ch.isModerator ? 'rgba(10, 36, 64, 0.94)' : 'rgba(15, 23, 42, 0.92)',
        ch.isModerator ? '#7dd3fc' : '#facc15',
        '#ffffff'
      );
    }

    ctx.restore();
  }
}
