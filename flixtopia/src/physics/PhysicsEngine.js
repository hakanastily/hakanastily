import { TILE_SIZE, WORLD_WIDTH, WORLD_HEIGHT, PHYSICS, ITEM_ID } from '../core/Constants.js';
import { getItem } from '../data/ItemDatabase.js';
import { isLinkDoor } from '../systems/Doors.js';

export class PhysicsEngine {
  stepEntity(entity, world, input, dt, particles, mod, audio, callbacks = {}) {
    if (entity.speedBoostTimer > 0) entity.speedBoostTimer = Math.max(0, entity.speedBoostTimer - dt);
    const padBonus = entity.speedBoostTimer > 0 ? 0.55 : 0;
    const nightSpeedBonus = entity.isNightBoostActive && entity.isNightBoostActive(world) ? 0.20 : 0;
    const bootBonus = (entity.getSpeedBonus ? entity.getSpeedBonus() : 0) + padBonus + nightSpeedBonus;
    const speedMult = (mod ? mod.speedMult : 1) * (1 + bootBonus);
    const jumpBonus = entity.getJumpBonus ? entity.getJumpBonus() : 0;
    const jumpMult = (mod ? mod.jumpMult : 1) * (1 + jumpBonus);
    const wellMult = world.getGravityModifierAt ? world.getGravityModifierAt(entity.x + entity.w / 2, entity.y + entity.h / 2) : 1;
    const relicGrav = entity.getGravityScale ? entity.getGravityScale() : 1;
    const gravMult = (mod ? (mod.gravityMult || 1) : 1) * wellMult * relicGrav;
    const wingsId = entity.inventory ? entity.inventory.equipped.wings : null;

    // Bağlı kapının önünde W ya da yukarı ok: geçiş adımın sonunda yapılır (main.js useDoor)
    if (callbacks.onDoor && input.wasUpPressed()) {
      const tx = Math.floor((entity.x + entity.w / 2) / TILE_SIZE);
      const ty = Math.floor((entity.y + entity.h / 2) / TILE_SIZE);
      if (isLinkDoor(getItem(world.getFG(tx, ty))) && callbacks.onDoor(world.getIndex(tx, ty))) return;
    }

    // 1. Mod Fly / NoClip modu (yöne göre hafif yatma / tilt)
    if (mod && mod.flyNoClip) {
      const dx = (input.isRight() ? 1 : 0) - (input.isLeft() ? 1 : 0);
      const dy = (input.isDown() ? 1 : 0) - (input.isUp() || input.isJumpHeld() ? 1 : 0);
      if (dx !== 0) entity.facing = dx;
      const len = Math.hypot(dx, dy) || 1;
      const flySpeed = PHYSICS.FLY_SPEED * speedMult;
      entity.vx = (dx / len) * flySpeed;
      entity.vy = (dy / len) * flySpeed;
      entity.x += entity.vx * dt;
      entity.y += entity.vy * dt;
      entity.onGround = false;
      entity.inWater = false;
      entity.doubleJumpUsed = false;
      if (entity.anim) entity.anim.targetTilt = dx * 0.16;
      this._clampToWorld(entity);
      this._checkParkourFlags(entity, world, callbacks);
      return;
    }

    const wasOnGround = entity.onGround;
    const preVy = entity.vy;

    const cx = entity.x + entity.w / 2;
    const cy = entity.y + entity.h / 2;
    const centerTileX = Math.floor(cx / TILE_SIZE);
    const centerTileY = Math.floor(cy / TILE_SIZE);
    const footTileY = Math.floor((entity.y + entity.h + 2) / TILE_SIZE);

    const centerItem = getItem(world.getFG(centerTileX, centerTileY));
    const footItem = getItem(world.getFG(centerTileX, footTileY));

    const inWater = centerItem.hazard === 'water';
    const onLadder = centerItem.hazard === 'ladder';
    entity.inWater = inWater;
    entity.onLadder = onLadder;
    const rawOnIce = entity.onGround && footItem.hazard === 'ice';
    const onIce = rawOnIce && !(entity.hasIceControl && entity.hasIceControl());
    const iceSpeedMult = rawOnIce && entity.getIceSpeedBonus ? 1 + entity.getIceSpeedBonus() : 1;

    // Teleporter Pad: Üstünde W/Yukarı basınca bağlı kanaldaki diğer Teleporter'a anında ışınlan!
    if (centerItem.machineType === 'teleporter' && input.wasJumpPressed() && !entity._tpCooldown) {
      const tpIdx = world.getIndex(centerTileX, centerTileY);
      const dest = world.findLinkedTeleporter(tpIdx);
      if (dest) {
        entity.x = dest.tx * TILE_SIZE + (TILE_SIZE - entity.w) / 2;
        entity.y = dest.ty * TILE_SIZE + (TILE_SIZE - entity.h);
        entity.vx = 0;
        entity.vy = 0;
        entity._tpCooldown = 0.45;
        if (audio) audio.playWarp();
        if (particles) {
          particles.spawnDiamondBurst(cx, cy, '#22d3ee');
          particles.spawnDiamondBurst((dest.tx + 0.5) * TILE_SIZE, (dest.ty + 0.5) * TILE_SIZE, '#c084fc');
        }
        return;
      }
    }
    if (entity._tpCooldown > 0) entity._tpCooldown = Math.max(0, entity._tpCooldown - dt);

    // Suda ritmik yüzme baloncukları
    if (inWater && particles && Math.random() < 0.16) {
      particles.spawnBubbles(cx, entity.y + 8, 1);
    }

    // 2. Yatay hareket
    const moveDir = (input.isRight() ? 1 : 0) - (input.isLeft() ? 1 : 0);
    const waterMult = entity.getWaterSpeedMult ? entity.getWaterSpeedMult() : 1;
    const maxSpeed = PHYSICS.MOVE_SPEED * speedMult * iceSpeedMult * (inWater ? Math.min(1.5, 0.68 * waterMult) : 1);

    if (moveDir !== 0) {
      entity.facing = moveDir;
      const airBonus = entity.getAirControlBonus ? entity.getAirControlBonus() : 0;
      const accel = onIce
        ? PHYSICS.ICE_ACCEL
        : entity.onGround
          ? PHYSICS.GROUND_ACCEL
          : PHYSICS.AIR_ACCEL * (1 + airBonus);
      entity.vx += moveDir * accel * speedMult * dt;
      if (Math.abs(entity.vx) > maxSpeed) {
        entity.vx = moveDir * maxSpeed;
      }

      // Koşarken ayak ucundan minik toz pikselleri (hız botu / normal koşu)
      if (entity.onGround && particles) {
        const sCols = entity.getShoeTrailColors ? entity.getShoeTrailColors() : null;
        if (entity.hasFireTrail && entity.hasFireTrail() && Math.random() < 0.34) {
          particles.spawnFlameSparks(entity.x + entity.w / 2 - moveDir * 7, entity.y + entity.h - 2, 2);
        } else if (sCols && Math.random() < 0.32) {
          const col = sCols[Math.floor(Math.random() * sCols.length)];
          particles.spawnDust(entity.x + entity.w / 2 - moveDir * 8, entity.y + entity.h, 1, col);
        } else if (Math.abs(entity.vx) > 130 && Math.random() < 0.12) {
          particles.spawnDust(entity.x + entity.w / 2 - moveDir * 6, entity.y + entity.h, 1, 'rgba(226, 232, 240, 0.55)');
        }
        if (entity.getRingEffect && entity.getRingEffect() === 'velocity' && Math.random() < 0.35) {
          particles.spawnDust(entity.x + entity.w / 2 - moveDir * 10, entity.y + entity.h - 8, 1, '#38bdf8');
        }
      } else if (!entity.onGround && particles) {
        const rf = entity.getRingEffect ? entity.getRingEffect() : null;
        if (rf === 'winds' && Math.random() < 0.25) {
          particles.spawnDust(entity.x + entity.w / 2 - moveDir * 9, entity.y + entity.h * 0.6, 1, '#ffffff');
        } else if (inWater && rf === 'water' && Math.random() < 0.28) {
          particles.spawnBubbles(cx, entity.y + entity.h - 4, 1);
        }
      }
    } else {
      const decel = onIce
        ? PHYSICS.ICE_DECEL
        : entity.onGround
          ? PHYSICS.GROUND_DECEL
          : PHYSICS.AIR_DECEL;
      if (Math.abs(entity.vx) <= decel * dt) {
        entity.vx = 0;
      } else {
        entity.vx -= Math.sign(entity.vx) * decel * dt;
      }
    }

    // Jetpack veya havada hafif hareket yönü yatması (tilt)
    if (!entity.onGround && ((wingsId === ITEM_ID.JETPACK || wingsId === ITEM_ID.BACK_CYBER_THRUSTER) || Math.abs(entity.vx) > 80)) {
      if (entity.anim) entity.anim.targetTilt = Math.sign(entity.vx) * ((wingsId === ITEM_ID.JETPACK || wingsId === ITEM_ID.BACK_CYBER_THRUSTER) ? 0.14 : 0.06);
    } else {
      if (entity.anim) entity.anim.targetTilt = 0;
    }

    // 3. Coyote Time, Jump Buffer, Yüzme & Double Jump + Squash & Stretch
    if (entity.onGround) {
      entity.coyoteTimer = PHYSICS.COYOTE_TIME;
      entity.doubleJumpUsed = false;
      entity.rocketFuel = 0.48;
    } else {
      entity.coyoteTimer = Math.max(0, entity.coyoteTimer - dt);
    }

    const jumpPressed = input.wasJumpPressed();
    if (jumpPressed) {
      entity.jumpBufferTimer = PHYSICS.JUMP_BUFFER_TIME;
    } else {
      entity.jumpBufferTimer = Math.max(0, entity.jumpBufferTimer - dt);
    }

    if (inWater && input.isJumpHeld()) {
      entity.vy = Math.max(entity.vy - 950 * dt, PHYSICS.WATER_SWIM_VELOCITY * jumpMult);
      entity.onGround = false;
      if (particles && Math.random() < 0.25) particles.spawnBubbles(cx, entity.y + entity.h - 4, 1);
    } else if (entity.jumpBufferTimer > 0 && entity.coyoteTimer > 0) {
      entity.vy = PHYSICS.JUMP_VELOCITY * jumpMult;
      entity.onGround = false;
      entity.coyoteTimer = 0;
      entity.jumpBufferTimer = 0;
      // Zıplarken dikey esneme (Squash & Stretch)
      if (entity.anim) entity.anim.triggerSquashStretch(0.92, 1.10);
      if (audio) audio.playJump(false);
      if (particles) {
        particles.spawnDust(entity.x + entity.w / 2, entity.y + entity.h, 5);
        if (wingsId === ITEM_ID.ANGEL_WINGS) {
          particles.spawnFeathers(entity.x + entity.w / 2, entity.y + 10, 2);
        }
        if (entity.getRingEffect && entity.getRingEffect() === 'prism') {
          particles.spawnColoredSparks(entity.x + entity.w / 2, entity.y + entity.h, ['#ef4444', '#facc15', '#22c55e', '#38bdf8', '#a855f7'], 6);
        }
        if (entity.hasSpringJumpFx && entity.hasSpringJumpFx()) {
          particles.spawnColoredSparks(entity.x + entity.w / 2, entity.y + entity.h, ['#cbd5e1', '#f87171', '#ffffff'], 6);
        }
      }
    } else if (jumpPressed && !entity.onGround && entity.hasDoubleJump() && !entity.doubleJumpUsed) {
      entity.vy = PHYSICS.DOUBLE_JUMP_VELOCITY * jumpMult;
      entity.doubleJumpUsed = true;
      entity.jumpBufferTimer = 0;
      if (entity.anim) entity.anim.triggerSquashStretch(0.90, 1.12);
      if (audio) audio.playJump(true);
      if (particles) {
        const wDef = wingsId ? getItem(wingsId) : null;
        if (wingsId === ITEM_ID.ANGEL_WINGS) {
          particles.spawnFeathers(entity.x + entity.w / 2, entity.y + 10, 5);
        } else if (wingsId === ITEM_ID.GOLDEN_ANGEL_WINGS) {
          particles.spawnFeathers(entity.x + entity.w / 2, entity.y + 10, 3);
          particles.spawnGemSpark(entity.x + entity.w / 2, entity.y + 10, '#fde047');
        } else if ((wingsId === ITEM_ID.JETPACK || wingsId === ITEM_ID.BACK_CYBER_THRUSTER)) {
          particles.spawnJetpackExhaust(entity.x + entity.w / 2, entity.y + entity.h - 2);
        } else if (wDef && wDef.trailColors && wDef.trailColors.length > 0) {
          particles.spawnColoredSparks(entity.x + entity.w / 2, entity.y + 12, wDef.trailColors, 7);
        } else {
          particles.spawnGemSpark(entity.x + entity.w / 2, entity.y + 12, '#fde047');
        }
      }
    }

    // Jetpack & Cyber Thruster: Havada Zıplama tuşuna basılı tutunca süzülme/yükselme itişi!
    const wingsDef = wingsId ? getItem(wingsId) : null;
    if (!entity.onGround && !inWater && input.isJumpHeld()) {
      if (wingsDef && wingsDef.jetpackBoost) {
        const maxRise = wingsId === ITEM_ID.BACK_CYBER_THRUSTER ? -270 : -220;
        entity.vy = Math.max(maxRise, entity.vy - 1550 * dt);
        if (particles && Math.random() < 0.55) {
          if (wingsId === ITEM_ID.BACK_CYBER_THRUSTER) {
            particles.spawnColoredSparks(entity.x + entity.w / 2, entity.y + entity.h - 2, ['#22d3ee', '#c084fc', '#ffffff'], 2);
          } else {
            particles.spawnJetpackExhaust(entity.x + entity.w / 2, entity.y + entity.h - 2);
          }
        }
      } else if (entity.hasRocketBoots && entity.hasRocketBoots() && entity.rocketFuel > 0) {
        entity.rocketFuel = Math.max(0, entity.rocketFuel - dt);
        entity.vy = Math.max(-290, entity.vy - 1500 * dt);
        if (particles && Math.random() < 0.6) {
          particles.spawnColoredSparks(entity.x + entity.w / 2, entity.y + entity.h, ['#f97316', '#fde047', '#ffffff'], 2);
        }
      } else if (entity.vy > 85 && entity.hasSlowFall && entity.hasSlowFall()) {
        // Golden Angel, Shadow Monarch, Aurora Fairy Wings & Midnight Parasol Umbrella -> Zarif Yavaş Düşme!
        entity.vy = Math.min(entity.vy, 95);
        if (particles && Math.random() < 0.18) {
          const cols = (wingsDef && wingsDef.trailColors) || ['#c084fc', '#e9d5ff'];
          particles.spawnDust(entity.x + entity.w / 2, entity.y + 12, 1, cols[0]);
        }
      }
    }

    // Havada tüm kanat & pelerinlerin kendi renginde partikül izi
    if (!entity.onGround && particles && wingsDef && wingsDef.trailColors && !wingsDef.noAirTrail) {
      if (Math.random() < 0.24) {
        const col = wingsDef.trailColors[Math.floor(Math.random() * wingsDef.trailColors.length)];
        particles.spawnDust(entity.x + entity.w / 2, entity.y + 12, 1, col);
      }
    }

    // Conveyor Belt & Speed Pad yatay itişi
    if (entity.onGround) {
      if (footItem.hazard === 'conveyor_left') entity.x -= 105 * dt;
      else if (footItem.hazard === 'conveyor_right') entity.x += 105 * dt;
    }
    if (centerItem.hazard === 'speed_pad') {
      entity.speedBoostTimer = 3.0;
      const boostDir = moveDir !== 0 ? moveDir : entity.facing;
      entity.vx = boostDir * Math.max(Math.abs(entity.vx), 390 * speedMult);
      if (particles && Math.random() < 0.45) particles.spawnDust(cx, entity.y + entity.h, 1, '#22d3ee');
    }

    // 4. Merdiven Tırmanma veya Yerçekimi (Gravity Well ters/düşük yerçekimi destekli!)
    if (onLadder) {
      const climbDir = (input.isDown() ? 1 : 0) - (input.isUp() || input.isJumpHeld() ? 1 : 0);
      entity.vy = climbDir * PHYSICS.CLIMB_SPEED;
      entity.doubleJumpUsed = false;
    } else {
      const grav = (inWater ? PHYSICS.WATER_GRAVITY : PHYSICS.GRAVITY) * gravMult;
      const maxFall = (inWater ? PHYSICS.WATER_MAX_FALL : PHYSICS.MAX_FALL_SPEED) * Math.max(0.45, Math.abs(gravMult));
      // Havada S: yere çakılma. Normal düşüş hızından sert iner.
      entity.slamming = !entity.onGround && !inWater && grav > 0 && input.isDown() && entity.vy > -120;
      const pull = entity.slamming ? 2.6 : 1;
      const cap = entity.slamming ? maxFall * 1.3 : maxFall;
      entity.vy = Math.max(-maxFall, Math.min(cap, entity.vy + grav * pull * dt));
    }

    // 5. X çarpışma
    entity.x += entity.vx * dt;
    this._resolveHorizontal(entity, world);

    // 6. Y çarpışma
    const prevBottom = entity.y + entity.h;
    entity.y += entity.vy * dt;
    entity.onGround = false;
    this._resolveVertical(entity, world, prevBottom, input.isDown());

    // Yüksekten yere inişte Squash & Stretch ezilmesi + 4-6 zemin toz partikülü
    if (!wasOnGround && entity.onGround) {
      const impact = Math.min(1, Math.max(0.3, preVy / 420));
      if (entity.anim) entity.anim.triggerSquashStretch(1 + 0.12 * impact, 1 - 0.10 * impact);
      if (particles) {
        const n = impact > 0.6 ? 6 : 3;
        particles.spawnDust(entity.x + 2, entity.y + entity.h, n, '#c4ab88');
        particles.spawnDust(entity.x + entity.w - 2, entity.y + entity.h, n, '#8d6e64');
      }
      if (callbacks.onLand) callbacks.onLand(impact, Boolean(entity.slamming));
    }

    // 7. Parkur bayrakları ve tehlikeler
    this._checkParkourFlags(entity, world, callbacks);
    this._checkHazards(entity, world, mod, particles, audio, callbacks, jumpMult);

    this._clampToWorld(entity);
  }

  _checkParkourFlags(entity, world, callbacks) {
    if (!callbacks.onParkourFlag) return;
    const leftT = Math.floor((entity.x + 2) / TILE_SIZE);
    const rightT = Math.floor((entity.x + entity.w - 2) / TILE_SIZE);
    const topT = Math.floor((entity.y + 2) / TILE_SIZE);
    const botT = Math.floor((entity.y + entity.h - 2) / TILE_SIZE);

    for (let ty = topT; ty <= botT; ty++) {
      for (let tx = leftT; tx <= rightT; tx++) {
        const it = getItem(world.getFG(tx, ty));
        if (it.parkourType) callbacks.onParkourFlag(it.parkourType, tx, ty);
      }
    }
  }

  _checkHazards(entity, world, mod, particles, audio, callbacks, jumpMult) {
    const eps = 2;
    const leftT = Math.floor((entity.x + eps) / TILE_SIZE);
    const rightT = Math.floor((entity.x + entity.w - eps) / TILE_SIZE);
    const topT = Math.floor((entity.y + eps) / TILE_SIZE);
    const botT = Math.floor((entity.y + entity.h - eps) / TILE_SIZE);
    const footT = Math.floor((entity.y + entity.h + 2) / TILE_SIZE);

    for (let tx = leftT; tx <= rightT; tx++) {
      const belowItem = getItem(world.getFG(tx, footT));
      const overlapItem = getItem(world.getFG(tx, botT));
      const isDirBounce = belowItem.hazard === 'directional_bounce' || overlapItem.hazard === 'directional_bounce';
      const isTramp = belowItem.hazard === 'trampoline' || overlapItem.hazard === 'trampoline';
      const isBouncer = belowItem.hazard === 'bouncer' || overlapItem.hazard === 'bouncer';
      if ((isDirBounce || isTramp || isBouncer) && (entity.onGround || entity.vy >= 0)) {
        entity.vy = (isTramp ? PHYSICS.TRAMPOLINE_VELOCITY : PHYSICS.BOUNCER_VELOCITY) * jumpMult;
        if (isDirBounce) {
          entity.vx = (entity.facing >= 0 ? 1 : -1) * 390;
        }
        entity.onGround = false;
        entity.doubleJumpUsed = false;
        if (entity.anim) entity.anim.triggerSquashStretch(0.84, 1.18);
        if (audio) audio.playBounce();
        if (particles) particles.spawnPunchSparks(entity.x + entity.w / 2, entity.y + entity.h, false);
        return;
      }
    }

    if (mod && mod.godMode) return;
    if (entity.hazardCooldown > 0) return;

    let hitHazard = null;
    for (let ty = topT; ty <= footT; ty++) {
      for (let tx = leftT; tx <= rightT; tx++) {
        const it = getItem(world.getFG(tx, ty));
        if (it.hazard === 'lava' && ty >= botT && !(entity.isLavaImmune && entity.isLavaImmune())) { hitHazard = 'lava'; break; }
        if (it.hazard === 'spike' && ty <= botT) { hitHazard = 'spike'; break; }
        if (it.hazard === 'acid' && ty <= botT) { hitHazard = 'acid'; break; }
      }
      if (hitHazard) break;
    }

    if (hitHazard && callbacks.onHazardRespawn) {
      entity.hazardCooldown = 0.7;
      callbacks.onHazardRespawn(hitHazard);
    }
  }

  _resolveHorizontal(entity, world) {
    if (entity.vx === 0) return;
    const eps = 0.01;
    const topTile = Math.floor((entity.y + eps) / TILE_SIZE);
    const bottomTile = Math.floor((entity.y + entity.h - eps) / TILE_SIZE);

    if (entity.vx > 0) {
      const rightTile = Math.floor((entity.x + entity.w) / TILE_SIZE);
      for (let ty = topTile; ty <= bottomTile; ty++) {
        if (world.isSolid(rightTile, ty)) {
          entity.x = rightTile * TILE_SIZE - entity.w - eps;
          entity.vx = 0;
          break;
        }
      }
    } else {
      const leftTile = Math.floor(entity.x / TILE_SIZE);
      for (let ty = topTile; ty <= bottomTile; ty++) {
        if (world.isSolid(leftTile, ty)) {
          entity.x = (leftTile + 1) * TILE_SIZE + eps;
          entity.vx = 0;
          break;
        }
      }
    }
  }

  _resolveVertical(entity, world, prevBottom, dropThrough) {
    const eps = 0.01;
    const leftTile = Math.floor((entity.x + eps) / TILE_SIZE);
    const rightTile = Math.floor((entity.x + entity.w - eps) / TILE_SIZE);

    if (entity.vy >= 0) {
      const bottomTile = Math.floor((entity.y + entity.h) / TILE_SIZE);
      for (let tx = leftTile; tx <= rightTile; tx++) {
        const solid = world.isSolid(tx, bottomTile);
        const oneWay = world.isOneWay(tx, bottomTile);
        const tileTop = bottomTile * TILE_SIZE;
        if (solid) {
          entity.y = tileTop - entity.h;
          entity.vy = 0;
          entity.onGround = true;
          break;
        } else if (oneWay && !dropThrough && prevBottom <= tileTop + 3) {
          entity.y = tileTop - entity.h;
          entity.vy = 0;
          entity.onGround = true;
          break;
        }
      }
    } else {
      const topTile = Math.floor(entity.y / TILE_SIZE);
      for (let tx = leftTile; tx <= rightTile; tx++) {
        if (world.isSolid(tx, topTile)) {
          entity.y = (topTile + 1) * TILE_SIZE + eps;
          entity.vy = 0;
          break;
        }
      }
    }
  }

  _clampToWorld(entity) {
    const maxWorldX = WORLD_WIDTH * TILE_SIZE - entity.w;
    const maxWorldY = WORLD_HEIGHT * TILE_SIZE - entity.h;
    if (entity.x < 0) { entity.x = 0; entity.vx = 0; }
    else if (entity.x > maxWorldX) { entity.x = maxWorldX; entity.vx = 0; }
    if (entity.y < 0) { entity.y = 0; entity.vy = 0; }
    else if (entity.y > maxWorldY) { entity.y = maxWorldY; entity.vy = 0; entity.onGround = true; }
  }
}
