import { bodyInTile } from '../world/World.js';
import { ITEM_ID } from '../core/Constants.js';
import { PHYSICS } from '../core/Constants.js';
import { getItem } from '../data/ItemDatabase.js';
import { AnimationController } from '../entities/AnimationController.js';
import { Player, SpeechBubbles } from '../entities/Player.js';
import { startDeath, updateDeath } from '../graphics/DeathFx.js';
import { WorldSync } from './WorldSync.js';

export class MultiplayerClient {
  constructor(game) {
    this.game = game;
    this.ws = null;
    this.connected = false;
    this.connecting = false;
    this.selfId = null;
    this.sync = new WorldSync(game);
    this.wanted = false; // hesap online: bağlantı koparsa kendisi yeniden bağlanır
    this.worlds = [];
    this._retry = 0;
    this._retryTimer = 0;
    this._syncTimer = 0;
    window.addEventListener('online', () => this._reconnectNow());
    document.addEventListener('visibilitychange', () => { if (!document.hidden) this._reconnectNow(); });

    // peerId -> RemotePlayer object
    this.remotePlayers = new Map();
    this._stateSendTimer = 0;
  }

  connect() {
    this.wanted = true;
    clearTimeout(this._retryTimer);
    if (this.ws) this._drop();
    this.connecting = true;
    this.game.updateOnlineUI();

    let ws;
    try {
      ws = new WebSocket(`${this.game.auth.server.replace(/^http/, 'ws')}/ws`);
    } catch {
      this._later();
      return;
    }
    this.ws = ws;

    ws.onopen = () => {
      if (this.ws !== ws) return;
      this.connected = true;
      this.connecting = false;
      if (!this.game.inWorldMenu) this.joinWorld(this.game.world.name);
      else this.askWorlds();
      this.game.updateOnlineUI();
    };
    ws.onmessage = (evt) => {
      if (this.ws !== ws) return;
      let msg;
      try {
        msg = JSON.parse(evt.data);
      } catch {
        return;
      }
      this._handleMessage(msg);
    };
    ws.onclose = () => {
      if (this.ws !== ws) return;
      if (this.connected) this.game.chat.addSystem('Bağlantı koptu, yeniden bağlanılıyor…', 'error');
      this._drop();
      this._later();
    };
  }

  _later() {
    if (!this.wanted) return;
    this.connecting = true;
    this.game.updateOnlineUI();
    clearTimeout(this._retryTimer);
    this._retryTimer = setTimeout(() => this.connect(), Math.min(15000, 1000 * 2 ** this._retry++));
  }

  _reconnectNow() {
    if (this.wanted && !this.ws) {
      this._retry = 0;
      this.connect();
    }
  }

  _drop() {
    const old = this.ws;
    this.ws = null;
    if (old) {
      try {
        old.close();
      } catch {
        // ignore
      }
    }
    this.connected = false;
    this.selfId = null;
    this.game.trade?.reset();
    this._clearWorldKey();
    this.sync.reset();
    this.remotePlayers.clear();
    if (this.game.voice) this.game.voice.closeAllPeers();
  }

  disconnect() {
    this.sync.flush();
    this.wanted = false;
    this.connecting = false;
    this._retry = 0;
    clearTimeout(this._retryTimer);
    this._drop();
    this.game.updateOnlineUI();
  }

  _clearWorldKey() {
    if (!this.game.worldKeys?.length) return;
    this.game.worldKeys = [];
    this.game.refreshInventoryUI?.();
  }

  leaveWorld() {
    this.pull = null;
    this._clearWorldKey();
    this.sync.flush();
    this.sync.reset();
    this.remotePlayers.clear();
    if (this.game.voice) this.game.voice.closeAllPeers();
    this.send({ type: 'leave_world' });
    this.askWorlds();
  }

  askWorlds() {
    const token = this.game.auth.sessionToken;
    this.send({ type: 'worlds', token });
    this.send({ type: 'my_worlds', token });
  }

  send(obj) {
    if (!this.connected || !this.ws || this.ws.readyState !== WebSocket.OPEN) return;
    try {
      this.ws.send(JSON.stringify(obj));
    } catch {
      // ignore
    }
  }

  _buildLocalState() {
    const p = this.game.player;
    if (!p) return null;
    return {
      displayName: p.displayName,
      look: p.look,
      isModerator: p.isModerator,
      skinTone: p.skinTone,
      x: Math.floor(p.x),
      y: Math.floor(p.y),
      vx: Math.round(p.vx),
      vy: Math.round(p.vy),
      facing: p.facing,
      onGround: p.onGround,
      inWater: p.inWater,
      isFlying: Boolean(this.game.mod && this.game.mod.flyNoClip),
      invisible: Boolean(this.game.mod && this.game.mod.invisible),
      modMode: Boolean(this.game.mod && this.game.mod.modMode),
      emote: p.dying ? 'dead' : p.emote, // ölümü diğer oyuncular buradan görür
      equipped: { ...this.game.inventory.getShownEquipment() },
      typing: p.anim?.typing || 0, // ne yazdığı değil, yalnız yazdığı ve tuş sayısı gider
      typed: p.typed || 0,
      isSpeaking: Boolean(p.isSpeaking),
      voiceActive: Boolean(this.game.voice && this.game.voice.enabled),
    };
  }

  joinWorld(worldName) {
    this._clearWorldKey();
    this.pull = null; // yarım kalan çekilme sonraki girişi etkilemesin
    this.sync.reset();
    this.remotePlayers.clear();
    if (this.game.voice) this.game.voice.closeAllPeers();
    if (!this.connected) return;
    this.send({
      type: 'join_world',
      token: this.game.auth.sessionToken,
      worldName,
      state: this._buildLocalState(),
    });
  }

  sendChat(text) {
    this.send({ type: 'chat', text });
    if (this.game.mod?.invisible) this.game.chat.addSystem('Görünmezsin, mesajını yalnız modlar görür.');
  }

  sendSB(text) {
    this.send({ type: 'sb', text });
  }

  sendPunch(data) {
    this.send({ type: 'punch', data });
  }

  sendVoiceState(speaking, voiceActive) {
    this.send({ type: 'voice_state', speaking, voiceActive });
  }

  sendRtcSignal(type, targetId, payload) {
    this.send({ type, targetId, payload });
  }

  /** Bu karede başka bir oyuncu duruyor mu? Sunucudan gelen son konuma bakar. */
  playerAt(tx, ty) {
    for (const rp of this.remotePlayers.values()) {
      if (!rp.dying && !rp.invisible && bodyInTile(rp.targetX, rp.targetY, tx, ty, 2)) return true;
    }
    return false;
  }

  _createRemotePlayer(id, st) {
    const anim = new AnimationController();
    anim.setTyping(st?.typing || 0);
    return {
      id,
      typed: st?.typed ?? 0,
      displayName: st?.displayName || `Oyuncu#${id}`,
      look: st?.look || null,
      isModerator: Boolean(st?.isModerator),
      skinTone: st?.skinTone ?? 0,
      w: PHYSICS.PLAYER_WIDTH,
      h: PHYSICS.PLAYER_HEIGHT,
      x: st?.x ?? 1600,
      y: st?.y ?? 700,
      targetX: st?.x ?? 1600,
      targetY: st?.y ?? 700,
      vx: st?.vx ?? 0,
      vy: st?.vy ?? 0,
      facing: st?.facing ?? 1,
      onGround: st?.onGround ?? true,
      inWater: Boolean(st?.inWater),
      isFlying: Boolean(st?.isFlying),
      invisible: Boolean(st?.invisible),
      emote: st?.emote === 'dead' ? null : st?.emote || null,
      dying: null,
      equipped: { ...(st?.equipped || {}) },
      isSpeaking: Boolean(st?.isSpeaking),
      voiceActive: Boolean(st?.voiceActive),
      speech: new SpeechBubbles(),
      anim,
      petState: { x: (st?.x ?? 1600) - 24, y: (st?.y ?? 700) - 6, facing: 1 },
    };
  }

  _applyRemoteState(rp, st) {
    if (!st) return;
    rp.displayName = st.displayName || rp.displayName;
    rp.look = st.look || null;
    rp.isModerator = Boolean(st.isModerator);
    rp.skinTone = st.skinTone ?? rp.skinTone;
    rp.targetX = st.x ?? rp.targetX;
    rp.targetY = st.y ?? rp.targetY;
    rp.vx = st.vx ?? 0;
    rp.vy = st.vy ?? 0;
    rp.facing = st.facing ?? rp.facing;
    rp.onGround = st.onGround ?? rp.onGround;
    rp.inWater = Boolean(st.inWater);
    rp.isFlying = Boolean(st.isFlying);
    rp.invisible = Boolean(st.invisible);
    rp.anim.setTyping(st.typing || 0);
    const keys = ((st.typed ?? rp.typed) - rp.typed + 256) % 256;
    rp.typed = st.typed ?? rp.typed;
    for (let i = 0; i < Math.min(3, keys); i++) this.game.typeKey(rp);
    if (st.equipped) rp.equipped = { ...st.equipped };
    const dead = st.emote === 'dead';
    rp.emote = dead ? null : st.emote || null;
    if (dead && !rp.dying) {
      rp.dying = startDeath(this.game.renderer, rp, this.game.simTimeSec);
    } else if (!dead && rp.dying) {
      rp.dying = null;
      rp.x = rp.targetX; // doğduğu yerde belirir, oraya kaymaz
      rp.y = rp.targetY;
      this.game.reviveFx(rp);
    }
    if (typeof st.isSpeaking === 'boolean') rp.isSpeaking = st.isSpeaking;
    if (typeof st.voiceActive === 'boolean') rp.voiceActive = st.voiceActive;
  }

  _handleMessage(msg) {
    const game = this.game;

    switch (msg.type) {
      case 'world_joined': {
        if (game.inWorldMenu) break; // giriş bitmeden dünyadan çıkıldı
        this.selfId = msg.selfId;
        game.trade?.invites.clear();
        this.remotePlayers.clear();
        for (const p of msg.players || []) {
          const rp = this._createRemotePlayer(p.id, p.state);
          this.remotePlayers.set(p.id, rp);
        }
        this._retry = 0;
        if (!game.world || game.world.name !== msg.worldName) break;
        // Kopup dönünce eldeki dünya eskimiş olabilir: temizinden kur
        game.freshWorld();
        this.sync.begin(game.world, msg.cells || [], msg.drops);
        game.updateWorldOwnerBadge();
        game.updateJammerBadge();
        const pull = this.pull;
        this.pull = null;
        if (msg.reset) {
          game.closeWindows(); // eski dünyanın kutusundan eşya alınmasın
          game.progression.resetParkourRun();
          game.modMenu.sync();
          game.respawnPlayer(); // sıfırlanan dünyada eski yer bloğun içinde kalabilir
        } else if (pull && pull.worldName === msg.worldName) {
          game._spawnPending = false;
          this._placeSelf(pull);
        } else {
          game.settleSpawn();
        }
        game.showWelcome();
        if (!msg.reset && msg.players && msg.players.length > 0) {
          game.chat.addSystem(`[ONLINE] Bu dünyada ${msg.players.length} başka oyuncu var!`, 'success');
          if (game.voice && game.voice.enabled) {
            for (const p of msg.players) {
              game.voice.initiatePeer(p.id);
            }
          }
        }
        game.updateOnlineUI();
        this.send({ type: 'friends' });
        break;
      }

      case 'friends':
        game.players?.setData(msg);
        game.playerCard?.render();
        break;

      case 'friend_note':
        game.players?.note(msg.text, msg.ok);
        game.playerCard?.note(msg.text, msg.ok);
        if (msg.push) game.chat.addSystem(msg.text, 'success');
        break;

      case 'player_joined': {
        const rp = this._createRemotePlayer(msg.id, msg.state);
        this.remotePlayers.set(msg.id, rp);
        game.chat.addSystem(`[ONLINE] ${rp.displayName} dünyaya katıldı.`, 'success');
        game.audio.playItemPickup();
        game.updateOnlineUI();
        // Yeni gelenle WebRTC ses bağlantısını tek taraflı (küçük ID başlatır) kur
        if (game.voice && game.voice.enabled && this.selfId < msg.id) {
          game.voice.initiatePeer(msg.id);
        }
        break;
      }

      case 'player_left': {
        this.remotePlayers.delete(msg.id);
        game.playerCard?.left(msg.id);
        game.trade?.invites.delete(msg.id);
        if (game.voice) game.voice.removePeer(msg.id);
        game.chat.addSystem(`[ONLINE] ${msg.name || 'Bir oyuncu'} dünyadan ayrıldı.`, 'system');
        game.updateOnlineUI();
        break;
      }

      case 'player_state': {
        let rp = this.remotePlayers.get(msg.id);
        if (!rp) {
          rp = this._createRemotePlayer(msg.id, msg.state);
          this.remotePlayers.set(msg.id, rp);
        } else {
          this._applyRemoteState(rp, msg.state);
        }
        break;
      }

      case 'chat': {
        const rp = this.remotePlayers.get(msg.id);
        rp?.speech.add(msg.text);
        game.chat.addRemoteChat(msg.sender, msg.text, msg.isModerator, msg.look);
        break;
      }

      case 'msg':
        game.chat.addPrivate(msg.name, msg.text, Boolean(msg.out));
        break;

      case 'sb':
        game.chat.showSB(msg.sender, msg.world, msg.text);
        break;

      case 'player_punch': {
        const rp = this.remotePlayers.get(msg.id);
        const d = msg.data;
        if (rp && d) {
          rp.anim.triggerSwing({
            style: d.swingStyle || 'bare_fist',
            aimAngle: d.aimAngle || 0,
            duration: 0.20,
          });
          const hand = rp.equipped && rp.equipped.hand;
          if (Number.isFinite(d.targetX) && Number.isFinite(d.targetY)) {
            if (!d.seedId && (!hand || hand === ITEM_ID.RAYMAN_FIST)) rp.anim.startStretch(d.targetX, d.targetY);
            if (d.puff === true && d.placed) game.particles.spawnPlacePuffs(d.targetX, d.targetY);
            else if (d.puff === true && Number.isInteger(d.broke) && d.broke > 0) {
              game.particles.spawnBlockDebris(d.targetX, d.targetY, game.atlas.getBlockPalette(d.broke), 12);
            } else if (d.puff === true) game.particles.spawnPunchPuffs(d.targetX, d.targetY);
            if (d.placed && Number.isInteger(d.seedId) && getItem(d.seedId).isSeed &&
                Number.isInteger(d.tx) && Number.isInteger(d.ty) && game.world.inBounds(d.tx, d.ty)) {
              game.particles.launchSeed(rp, game.world, d.tx, d.ty, d.seedId, d.spliced);
            }
          }
          if (d.visualEffect) {
            const cx = rp.x + rp.w / 2;
            const cy = rp.y + rp.h / 2;
            Player.playVisualPunchEffect(
              d.visualEffect,
              cx + rp.facing * 20,
              cy - 2,
              cx + rp.facing * 3,
              rp.y - 2,
              d.targetX,
              d.targetY,
              rp.facing,
              d.aimAngle || 0,
              game.effects,
              game.particles,
              null
            );
          }
        }
        break;
      }

      case 'damage':
        if (this.sync.ready) for (const [idx, ratio] of msg.hits) game.world.showDamage(idx, ratio, game.simTimeSec);
        break;

      case 'lock_returned':
        game.returnLock(msg.itemId, msg.rejected);
        break;

      case 'drop_change':
      case 'drop_result':
        this.sync.receiveDrop(msg);
        break;

      case 'cells':
        this.sync.receive(msg.cells || []);
        break;

      case 'world_keys':
        if (game.inWorldMenu || (msg.worldName && game.world?.name !== msg.worldName)) break;
        game.worldKeys = msg.keys;
        game.refreshInventoryUI?.();
        break;

      case 'my_worlds':
        game.ui.profile.setWorlds(msg.worlds || []);
        game.worldMenu?.setMine(msg.worlds || []);
        break;

      case 'worlds':
        this.worlds = msg.worlds || [];
        this.onlineTotal = msg.total || 0;
        this._retry = 0;
        if (game.inWorldMenu) game.worldMenu.render();
        break;

      case 'join_denied':
        if (game.world?.name === msg.worldName && !game.inWorldMenu) {
          game.leaveDeniedWorld(msg.worldName, msg.reason === 'ban' ? `${msg.worldName} dünyasında banlısın.` : undefined);
        }
        break;

      case 'removed':
        if (game.world?.name === msg.worldName && !game.inWorldMenu) {
          const text = msg.reason === 'ban' ? `${msg.worldName} dünyasında banlısın.` : `${msg.worldName} dünyasından atıldın.`;
          game.leaveDeniedWorld(msg.worldName, text);
          game.chat.addSystem(text, 'error');
        }
        break;

      case 'notice':
        game.chat.addSystem(msg.text, msg.ok ? 'success' : 'error');
        game.inspector?.note(msg.text, msg.ok);
        game.players?.note(msg.text, msg.ok);
        if (game.playerCard?.isOpen) game.playerCard.note(msg.text, msg.ok);
        break;

      case 'pulled':
        if (game.inWorldMenu) break;
        if (game.world?.name === msg.worldName && !game.inWorldMenu && this.sync.ready) {
          this._placeSelf(msg);
        } else {
          game.closeWindows();
          game.enterWorld(msg.worldName, true);
          this.pull = { worldName: msg.worldName, x: msg.x, y: msg.y };
        }
        game.chat.addSystem(`${msg.by} seni yanına çekti.`, 'system');
        break;

      case 'player_card':
        game.playerCard.setData(msg);
        break;

      case 'trade':
        if (!game.inWorldMenu) game.trade.setData(msg);
        break;

      case 'trade_invite':
        game.trade.invite(msg.id, msg.on);
        break;

      case 'trade_end':
        game.trade.end(msg.text, msg.ok);
        break;

      case 'trade_save':
        // Yere bırakma sürerken kayıt gitmez; sunucu yanıt gelmeyince takası onaylatmaz
        if (!game.dropping) game.saveAll(true)?.then((res) => { if (res?.data?.ok) this.send({ type: 'trade_saved', ver: msg.ver }); });
        break;

      case 'vend_result':
        game.ui.vendWindow.result(msg.idx, msg.error);
        break;

      case 'save_now':
        game.saveAll(true);
        break;

      case 'inv_change':
        this._applyInventoryChange(msg);
        break;

      case 'inv':
        if (!game.inWorldMenu) game.inspector?.setData(msg);
        break;

      case 'kicked':
        game.forceLogout('Hesabın başka bir yerde açıldı.', false);
        break;

      case 'auth_failed':
        game.forceLogout('Oturumun süresi doldu, tekrar giriş yap.', true);
        break;

      case 'voice_state': {
        const rp = this.remotePlayers.get(msg.id);
        if (rp) {
          rp.isSpeaking = Boolean(msg.speaking);
          rp.voiceActive = Boolean(msg.voiceActive);
        }
        break;
      }

      case 'rtc_offer':
        if (game.voice) game.voice.handleOffer(msg.fromId, msg.payload);
        break;
      case 'rtc_answer':
        if (game.voice) game.voice.handleAnswer(msg.fromId, msg.payload);
        break;
      case 'rtc_ice':
        if (game.voice) game.voice.handleIce(msg.fromId, msg.payload);
        break;
    }
  }

  /** Moderatörün ya da dünya sahibinin çektiği yere geçer. */
  _placeSelf({ x, y }) {
    const game = this.game;
    Object.assign(game.player, { x, y, vx: 0, vy: 0, dying: null });
    const c = game.player.getCenter();
    game.camera.snapTo(c.x, c.y, game.viewW, game.viewH);
  }

  /** Moderatörün verdiği ya da aldığı eşya ve Gem, tamamlanan takas. */
  _applyInventoryChange(msg) {
    const game = this.game;
    if (msg.n <= game.giftSeq) return game.saveAll(true); // zaten uygulandı, sunucu kaydını bekliyor
    game.giftSeq = msg.n;
    const given = [];
    let taken = false;
    for (const [id, delta] of msg.items || []) {
      if (delta > 0) {
        game.inventory.addItem(id, delta, true);
        game.inventory.touchHotbar(id);
        given.push(`${delta} ${getItem(id).name}`);
      } else {
        game.inventory.removeItem(id, -delta);
        taken = true;
      }
    }
    if (msg.gems) {
      game.gems = Math.max(0, game.gems + msg.gems);
      game.updateGemsUI();
      if (msg.gems > 0) given.push(`${msg.gems} Gem`);
      else taken = true;
    }
    if (msg.vend !== undefined) {
      game.vendDone(msg.vend);
      game.saveAll(true);
      return;
    }
    game.refreshInventoryUI();
    if (msg.trade) {
      game.progression.recordAction('trade', 1);
      game.saveAll(true);
      game.chat.addSystem(`${msg.by} ile takas tamamlandı. ${given.length ? `Aldığın: ${given.join(', ')}.` : 'Karşılığında eşya almadın.'}`, 'success');
      return;
    }
    game.saveAll(true);
    for (const what of given) game.chat.addSystem(`Bir moderatör sana ${what} verdi.`, 'success');
    if (taken) game.chat.addSystem('Bir moderatör envanterini değiştirdi.', 'system');
  }

  update(dt) {
    // 1. Uzak oyuncuları 60 FPS yumuşak interpolasyon + AnimationController ile güncelle
    const lerp = 1 - Math.exp(-15 * dt);
    for (const rp of this.remotePlayers.values()) {
      if (rp.dying) {
        updateDeath(rp.dying, dt, this.game.particles);
        continue;
      }
      if (Math.hypot(rp.targetX - rp.x, rp.targetY - rp.y) > 220) {
        rp.x = rp.targetX;
        rp.y = rp.targetY;
      } else {
        rp.x += (rp.targetX - rp.x) * lerp;
        rp.y += (rp.targetY - rp.y) * lerp;
      }
      rp.speech.update(dt);
      rp.anim.talking = rp.speech.talking;
      rp.anim.update(dt, {
        vx: rp.vx,
        vy: rp.vy,
        onGround: rp.onGround,
        inWater: rp.inWater,
        isFlying: rp.isFlying,
        emote: rp.emote,
        moveSpeedRef: PHYSICS.MOVE_SPEED,
      });

      // Uzak oyuncunun Pet takibi
      const pTargetX = rp.x + rp.w / 2 - rp.facing * 34;
      const pTargetY = rp.y - 4 + Math.sin(rp.anim.time * 5) * 4;
      rp.petState.x += (pTargetX - rp.petState.x) * (1 - Math.exp(-7 * dt));
      rp.petState.y += (pTargetY - rp.petState.y) * (1 - Math.exp(-7 * dt));
      rp.petState.facing = rp.facing;
    }

    this._syncTimer += dt;
    if (this._syncTimer >= 0.25) {
      this._syncTimer = 0;
      this.sync.flush();
    }

    // 2. Kendi durumumuzu 20Hz ile sunucuya gönder
    if (this.connected && this.game.player && !this.game.inWorldMenu) {
      this._stateSendTimer += dt;
      if (this._stateSendTimer >= 0.05) {
        this._stateSendTimer = 0;
        this.send({ type: 'state', state: this._buildLocalState() });
        const hidden = Boolean(this.game.mod?.invisible);
        // Yeniden görününce ses bağlantısını kur (büyük ID'liler kendileri başlatır)
        if (this._wasHidden && !hidden && this.game.voice?.enabled) {
          for (const id of this.remotePlayers.keys()) if (id < this.selfId) this.game.voice.initiatePeer(id);
        }
        this._wasHidden = hidden;
      }
    }
  }
}
