import { installPixelIcons, iconHtml, setButtonLabel } from './graphics/PixelIcons.js';
import { setupQuickMenu } from './systems/QuickMenu.js';
import { worldKeyIcon } from './graphics/LockArt.js';
import { fillHudIcons, hudIcon } from './graphics/HudIcons.js';
import { AnimationController } from './entities/AnimationController.js';
import { FIXED_DT, MAX_FRAME_DT, TILE_SIZE, ITEM_ID, LAYER, CATEGORY, SORT_GROUP, MAX_STACK, isSeedId, WEATHER_NAMES } from './core/Constants.js';
import { getItem, getItemTypeMeta, growText, isTool } from './data/ItemDatabase.js';
import { nameCss, worldNameColor } from './systems/NameLook.js';
import { lockAt, perksOf, worldLockOf } from './systems/Locks.js';
import { doorTargetText, findDoor, isLinkDoor, isLinked } from './systems/Doors.js';
import { vendAct, vendHolds } from './systems/Vend.js';
import { Input } from './core/Input.js';
import { Camera } from './core/Camera.js';
import { AudioEngine } from './audio/AudioEngine.js';
import { SpriteAtlas } from './graphics/SpriteAtlas.js';
import { CharacterSprites } from './graphics/CharacterSprites.js';
import { BuffSystem } from './systems/BuffSystem.js';
import { AuthManager } from './systems/AuthManager.js';
import { ParallaxBg } from './graphics/ParallaxBg.js';
import { LightingEngine } from './graphics/LightingEngine.js';
import { hairRise } from './graphics/Hair.js';
import { Renderer } from './graphics/Renderer.js';
import { DEATH_TIME, startDeath, updateDeath } from './graphics/DeathFx.js';
import { WorldGenerator } from './world/WorldGenerator.js';
import { StorageManager } from './world/StorageManager.js';
import { PhysicsEngine } from './physics/PhysicsEngine.js';
import { ParticleSystem } from './entities/ParticleSystem.js';
import { EffectsManager } from './entities/FloatingText.js';
import { Player } from './entities/Player.js';
import { Inventory } from './systems/Inventory.js';
import { hammerTile } from './systems/Hammer.js';
import { ModSystem } from './systems/ModSystem.js';
import { ModMenu } from './systems/ModMenu.js';
import { PlayersWindow } from './systems/PlayersWindow.js';
import { InventoryInspector } from './systems/InventoryInspector.js';
import { PlayerCard } from './systems/PlayerCard.js';
import { TradeWindow } from './systems/TradeWindow.js';
import { ProgressionSystem } from './systems/ProgressionSystem.js';
import { StoreWindow } from './systems/StoreWindow.js';
import { WorldMenu } from './systems/WorldMenu.js';
import { MAX_SLOTS, slotPrice } from './systems/Slots.js';
import { ChatSystem, typingMode } from './systems/ChatSystem.js';
import { UIManager } from './systems/UIManager.js';
import { MultiplayerClient } from './network/MultiplayerClient.js';
import { VoiceChatManager } from './network/VoiceChatManager.js';

// Envanter paneli (css/style.css ile aynı ölçüler): sütun, en çok satır, satır boyu, çerçeve payı, üstteki kemer ve sekme
// En az 2 satır: sağdaki işlem düğmeleri tek satıra sığmaz
const INV_COLS = 12, INV_MIN_ROWS = 2, INV_MAX_ROWS = 5, INV_ROW = 75, INV_PAD = 29, INV_TOP = 123;

const CHAT_MIN_H = 130; // css/style.css .chat-panel ile aynı

// Oyun ekranının ortasındaki uyarı kutuları. Kullanıcı isteğiyle kapalı; açmak için true yap.
const SHOW_TOASTS = false;

class Game {
  constructor() {
    this.canvas = document.getElementById('game-canvas');

    // Sol Üst Durum Kapsülü & Chat
    this.hudWorldName = document.getElementById('hud-world-name');
    this.hudWorldOwner = document.getElementById('hud-world-owner');
    this.hudJammerBadge = document.getElementById('hud-jammer-badge');
    this.hudFps = document.getElementById('hud-fps');
    this.hudXpBox = document.getElementById('hud-xp-box');
    this.hudLevelBadge = document.getElementById('hud-level-badge');
    this.hudXpFill = document.getElementById('hud-xp-fill');
    this.hudGemBox = document.getElementById('hud-gem-box');
    this.hudGemIcon = document.getElementById('hud-gem-icon');
    this.hudTokenIcon = document.getElementById('hud-token-icon');
    this.hudGems = document.getElementById('hud-gems');
    this.hudTokens = document.getElementById('hud-tokens');
    this.hudDlVal = document.getElementById('hud-dl-val');
    this.hudWlVal = document.getElementById('hud-wl-val');

    this.chatLogPanel = document.getElementById('chat-log-panel');
    this.chatMessagesEl = document.getElementById('chat-messages');
    this.chatSheetEl = document.getElementById('hud-chat');
    this.chatDrawerEl = document.getElementById('chat-drawer');
    this.chatOpen = false;
    this.chatHeight = null; // Oyuncu sürgüyü ayarlayana kadar baş üstü mesajlarına yer bırak.

    // Sağ Üst Minimal İkon Çubuğu & Aktif Mod Rozetleri
    this.btnOnline = document.getElementById('btn-online');
    this.btnVoiceQuick = document.getElementById('btn-voice-quick');
    this.onlineModal = document.getElementById('online-modal');
    this.netOverlay = document.getElementById('net-overlay');
    this.btnVoiceEnable = document.getElementById('btn-voice-enable');
    this.btnVoiceMute = document.getElementById('btn-voice-mute');
    this.voiceMeterFill = document.getElementById('voice-meter-fill');
    this.chkVoicePtt = document.getElementById('chk-voice-ptt');
    this.chkVoiceProx = document.getElementById('chk-voice-prox');
    this.chkVoiceTest = document.getElementById('chk-voice-test');
    this.rngVoiceVol = document.getElementById('rng-voice-vol');
    this.valVoiceVol = document.getElementById('val-voice-vol');
    this.btnStore = document.getElementById('btn-store');
    this.btnGrowpedia = document.getElementById('btn-growpedia');
    this.btnQuests = document.getElementById('btn-quests');
    this.btnEvent = document.getElementById('btn-event');
    this.btnMod = document.getElementById('btn-mod');
    this.btnMenu = document.getElementById('btn-menu');
    this.activeModBarEl = document.getElementById('active-mod-bar');

    // Sağ Alt Minimal Zoom Göstergesi
    this.zoomIndicatorEl = document.getElementById('zoom-indicator');

    // SB & Parkour
    this.sbBannerEl = document.getElementById('sb-banner');
    this.sbTagEl = document.getElementById('sb-tag');
    this.sbTextEl = document.getElementById('sb-text');
    this.sbFromEl = document.getElementById('sb-from');
    this.parkourHudEl = document.getElementById('parkour-hud');
    this.pkTimerEl = document.getElementById('pk-timer');
    this.pkBestEl = document.getElementById('pk-best');

    // Chat Input
    this.chatInputPrefix = document.getElementById('chat-input-prefix');
    this.chatInput = document.getElementById('chat-input');
    this.btnChatSend = document.getElementById('btn-chat-send');

    // Growtopia Tarzı Sürgülü Liquid Glass Envanter
    this.invSheetEl = document.getElementById('inventory-sheet');
    this.invDragHandleEl = document.getElementById('inv-drag-handle');
    this.selectedLabelEl = document.getElementById('selected-item-label');
    this.btnInvClearAll = document.getElementById('btn-inv-clear-all');
    this.btnInvUndoClear = document.getElementById('btn-inv-undo-clear');
    this.hotbarStripEl = document.getElementById('hotbar-strip');
    this.hotbarGridEl = document.getElementById('hotbar-grid');
    this.invDrawerPanel = document.getElementById('inventory-drawer-panel');
    this.invCatTabsEl = document.getElementById('inv-cat-tabs');
    this.invSearchEl = document.getElementById('inv-search');
    this.invGridEl = document.getElementById('inventory-grid');
    this.invDetailIcon = document.getElementById('inv-detail-icon');
    this.invDetailName = document.getElementById('inv-detail-name');
    this.invDetailMeta = document.getElementById('inv-detail-meta');
    this.invDetailDesc = document.getElementById('inv-detail-desc');
    this.activeBuffBarEl = document.getElementById('active-buff-bar');
    this.btnInvEquip = document.getElementById('btn-inv-equip');
    this.btnInvUse = document.getElementById('btn-inv-use');
    this.btnInvConvert = document.getElementById('btn-inv-convert');
    this.btnInvConvertDown = document.getElementById('btn-inv-convert-down');
    this.btnInvDrop = document.getElementById('btn-inv-drop');
    this.btnInvTrash = document.getElementById('btn-inv-trash');
    this.btnInvInfo = document.getElementById('btn-inv-info');
    this.invDrawerOpen = false;
    this.invRows = INV_MAX_ROWS; // oyuncunun çekip bıraktığı satır sayısı
    this.invActiveCat = 'all';
    this._lastClearedSnapshot = null;
    this._undoClearTimer = null;

    // Pause Menu
    this.pauseModal = document.getElementById('pause-modal');
    this.menuWorldNameEl = document.getElementById('menu-world-name');
    this.btnMenuResume = document.getElementById('btn-menu-resume');
    this.btnMenuRespawn = document.getElementById('btn-menu-respawn');
    this.btnMenuMute = document.getElementById('btn-menu-mute');
    this.btnMenuGuide = document.getElementById('btn-menu-guide');
    this.btnMenuExit = document.getElementById('btn-menu-exit');
    this.btnMenuLogout = document.getElementById('btn-menu-logout');

    // Zorunlu Giriş / Hesap Oluşturma Ekranı (Flixtopia)
    this.authScreenEl = document.getElementById('auth-screen');
    this.authTabsEl = document.getElementById('auth-tabs');
    this.authFormEl = document.getElementById('auth-form');
    this.authUsernameEl = document.getElementById('auth-username');
    this.authPasswordEl = document.getElementById('auth-password');
    this.authConfirmWrapEl = document.getElementById('auth-confirm-wrap');
    this.authPasswordConfirmEl = document.getElementById('auth-password-confirm');
    this.authRememberEl = document.getElementById('auth-remember');
    this.authErrorEl = document.getElementById('auth-error');
    this.btnAuthSubmit = document.getElementById('btn-auth-submit');
    this.authMode = 'login';
    this.isAuthenticated = false;

    // World Select & Store
    this.worldSelectScreen = document.getElementById('world-select-screen');
    this.welcomeEl = document.getElementById('world-welcome');
    this.toastEl = document.getElementById('toast');

    this.storeModal = document.getElementById('store-modal');
    this.storeGemCountEl = document.getElementById('store-gem-count');

    // Qty Modal
    this.qtyModal = document.getElementById('qty-modal');
    this.qtyModalTitle = document.getElementById('qty-modal-title');
    this.qtyModalDesc = document.getElementById('qty-modal-desc');
    this.qtyModalInput = document.getElementById('qty-modal-input');
    this.btnQtyConfirm = document.getElementById('btn-qty-confirm');
    this.qtyMode = null;

    this.blockingModals = [
      this.authScreenEl,
      this.pauseModal,
      this.worldSelectScreen,
      this.storeModal,
      this.qtyModal,
      this.onlineModal,
      document.getElementById('event-modal'),
      document.getElementById('guide-modal'),
      document.getElementById('wrench-modal'),
      document.getElementById('trade-modal'),
      document.getElementById('profile-modal'),
      document.getElementById('growpedia-modal'),
      document.getElementById('quest-modal'),
      document.getElementById('inspect-modal'),
      document.getElementById('player-modal'),
    ];
    this.walkModals = new Set([document.getElementById('trade-modal'), document.getElementById('player-modal')]);
    // Bunlar açıkken sohbet açılmaz ve dünya yakınlaştırılmaz
    this.quietModals = new Set([this.authScreenEl, this.pauseModal, this.worldSelectScreen, this.qtyModal]);
    this._doorStep = -1; // bu adımda geçilen kapı

    this.viewW = window.innerWidth;
    this.viewH = window.innerHeight;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);

    installPixelIcons();
    fillHudIcons();

    // Çekirdek sistemler (60Hz + Offscreen Pixel Atlas)
    this.atlas = new SpriteAtlas();
    this.atlas.build();
    this.charSprites = new CharacterSprites();
    this.charSprites.build();
    this.charSprites.registerCosmeticIcons(this.atlas.icons);
    this.audio = new AudioEngine();
    this.parallax = new ParallaxBg();
    this.lighting = new LightingEngine();
    this.renderer = new Renderer(this.canvas, this.atlas, this.charSprites, this.parallax, this.lighting);
    this.input = new Input(this.canvas);
    this.camera = new Camera();
    this.physics = new PhysicsEngine();
    this.particles = new ParticleSystem();
    this.effects = new EffectsManager();

    this.inventory = new Inventory();
    this.mod = new ModSystem();
    this.progression = new ProgressionSystem();
    this.buffs = new BuffSystem();
    this.auth = new AuthManager();
    this.chat = new ChatSystem(this);
    this.ui = new UIManager(this);
    this.net = new MultiplayerClient(this);
    this.voice = new VoiceChatManager(this);
    this.players = new PlayersWindow(this);
    this.store = new StoreWindow(this);
    this.worldMenu = new WorldMenu(this);
    this.inspector = new InventoryInspector(this);
    this.playerCard = new PlayerCard(this);
    this.trade = new TradeWindow(this);
    this.modMenu = new ModMenu(this);
    this._lastVoiceMeterPct = -1;
    this._lastVoiceBtnKey = '';
    this.gems = 0;
    this.inWorldMenu = false;
    this.hudPlayerNameEl = document.getElementById('hud-player-name');
    this.invDollNameEl = document.getElementById('inv-doll-name');
    this._dollAnim = new AnimationController();
    this._lastDollMs = 0;
    this.hitStop = 0;
    this._lastStep = 0;
    this._lastHudName = '';

    this._worldTooltipActive = false;
    this._lastWorldTooltipKey = '';
    this._lastTooltipMouseX = -1;
    this._lastTooltipMouseY = -1;
    this._lastZoomText = '';
    this._lastZoomVisible = false;
    this._lastZoomOpacity = '';
    this._lastFpsText = '';
    this._lastCoordsText = '';
    this._lastPkText = '';
    this._displayGems = 0;
    this._lastRenderedGems = -1;

    const gemCtx = this.hudGemIcon.getContext('2d');
    gemCtx.imageSmoothingEnabled = false;
    gemCtx.drawImage(this.atlas.getGemSprite(1), 0, 0);
    const tokCtx = this.hudTokenIcon.getContext('2d');
    tokCtx.imageSmoothingEnabled = false;
    if (this.atlas.growtokenIcon) tokCtx.drawImage(this.atlas.growtokenIcon, 0, 0);

    this._bindUI();
    this._bindAuthUI();
    this._setupSlidingInventoryDrawer();
    this.syncModUI();
    this.updateGemsUI(true);
    this.updateProgressionHUD();
    this._handleResize();
    window.addEventListener('resize', () => this._handleResize());
    window.addEventListener('beforeunload', () => {
      this.auth.leaving = true; // son kayıt sıra beklemez
      this.saveAll(true);
    });
    document.addEventListener('visibilitychange', () => { if (document.hidden) this.saveAll(true); });

    const note = document.getElementById('auth-mode-note');
    this.auth.serverReady.then((server) => {
      note.textContent = server
        ? 'Herkes aynı dünyada. Hesabın ve yaptıkların sunucuda saklanır.'
        : 'Sunucuya ulaşılamıyor.';
    });
    this.auth.onWaiting = (on) => {
      if (this.isAuthenticated) return;
      this.authErrorEl.textContent = 'Sunucu uyanıyor, bir dakikaya kadar sürebilir…';
      this.authErrorEl.classList.toggle('hidden', !on);
    };

    // Arka plan olarak START dünyasını yükle ama giriş yapılana kadar oyunu %100 kilitle!
    document.body.classList.add('auth-locked');
    this.enterWorld('START', false);
    this._showAuthScreen();

    // Test modu (testbaslat.bat): yalnız bu bilgisayarda, ?test=1 ile
    this.testMode =
      ['localhost', '127.0.0.1'].includes(location.hostname) && new URLSearchParams(location.search).has('test');

    // "Oturumu hatırla" daha önce seçildiyse otomatik kontrol et
    if (!this.testMode) {
      this.auth.tryResumeRememberedSession().then((res) => {
        if (res && res.ok && !this.isAuthenticated) {
          this._completeAuthLogin(res);
        }
      });
    }

    this.accumulator = 0;
    this.lastTime = performance.now();
    this.simTimeSec = 0;
    this.autoSaveTimer = 0;
    this.fpsCounter = 0;
    this.fpsTimer = 0;
    this.currentFps = 60;

    if (this.testMode) this._startTestMode();

    requestAnimationFrame((t) => this._loop(t));
    this._runInBackground();
  }

  /** Sunucusuz ve hesapsız giriş; ilerleme yalnız bu tarayıcıda saklanır. */
  _startTestMode() {
    const username = 'testmod';
    this.auth.currentUser = { username, isModerator: true, mode: 'test' };
    this._completeAuthLogin({
      offline: true,
      user: this.auth.currentUser,
      serverState: StorageManager.loadPlayerState(username),
    });

    // Şifresiz admin girişi; hileler kapalı başlar, menüden açılır
    this.mod.resetPowers();
    this.syncModUI();
    this.saveAll();
  }

  _showAuthScreen() {
    this.isAuthenticated = false;
    document.body.classList.add('auth-locked');
    this.authScreenEl.classList.remove('hidden');
    this.pauseModal.classList.add('hidden');
    this.worldSelectScreen.classList.add('hidden');
    this.modMenu.close();
    this.setInventoryDrawerOpen(false);
    this.authErrorEl.classList.add('hidden');
    this.syncInputLock();
    setTimeout(() => this.authUsernameEl.focus(), 50);
  }

  _setAuthMode(mode) {
    this.authMode = mode === 'register' ? 'register' : 'login';
    const isReg = this.authMode === 'register';
    this.authTabsEl.querySelectorAll('.auth-tab').forEach((b) => {
      b.classList.toggle('active', b.dataset.authMode === this.authMode);
    });
    this.authConfirmWrapEl.classList.toggle('hidden', !isReg);
    this.authPasswordConfirmEl.required = isReg;
    this.authPasswordEl.autocomplete = isReg ? 'new-password' : 'current-password';
    this.btnAuthSubmit.textContent = isReg ? 'Hesap Oluştur & Oyna' : 'Giriş Yap & Oyna';
    this.authErrorEl.classList.add('hidden');
  }

  _showAuthError(msg) {
    this.authErrorEl.textContent = msg;
    this.authErrorEl.classList.remove('hidden');
  }

  _bindAuthUI() {
    this.authTabsEl.querySelectorAll('.auth-tab').forEach((btn) => {
      btn.addEventListener('click', () => this._setAuthMode(btn.dataset.authMode));
    });

    this.authFormEl.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (this.btnAuthSubmit.disabled) return;
      this.authErrorEl.classList.add('hidden');

      const username = this.authUsernameEl.value.trim();
      const password = this.authPasswordEl.value;
      const confirm = this.authPasswordConfirmEl.value;
      const remember = this.authRememberEl.checked;

      this.btnAuthSubmit.disabled = true;
      const prevText = this.btnAuthSubmit.textContent;
      this.btnAuthSubmit.textContent = 'Kontrol ediliyor...';

      try {
        const res =
          this.authMode === 'register'
            ? await this.auth.register(username, password, confirm, remember)
            : await this.auth.login(username, password, remember);

        if (!res.ok) {
          this._showAuthError(res.error || 'Giriş başarısız.');
          return;
        }
        this._completeAuthLogin(res);
      } finally {
        this.btnAuthSubmit.disabled = false;
        this.btnAuthSubmit.textContent = prevText;
      }
    });
  }

  _completeAuthLogin(res) {
    this.worldKeys = [];
    const username = res.user.username;
    this.isAuthenticated = true;

    this.online = !res.offline; // test modu dışında giriş yalnız sunucudan
    this.isMod = res.user.isModerator;
    this.camera.fullView = this.isMod;
    const chosenState = res.serverState || null;
    this.visited = (this.online && chosenState && Array.isArray(chosenState.visited)) ? chosenState.visited : [];
    this.btnMod.classList.toggle('hidden', !this.isMod);

    // Hesap durumlarını sıfırla ve bu hesabın verisini yükle
    this.inventory = new Inventory();
    this.mod = new ModSystem();
    this.progression = new ProgressionSystem();
    this.buffs = new BuffSystem();
    this.gems = 0;
    this._displayGems = 0;
    this.giftSeq = chosenState?.gift || 0;

    let initialWorld = 'START';
    if (chosenState) {
      this.gems = Math.max(0, Math.floor(chosenState.gems || 0));
      this._displayGems = this.gems;
      this.inventory.deserialize(chosenState.inventory);
      this.mod.deserialize(chosenState.mod);
      this.progression.deserialize(chosenState.progression);
      if (chosenState.buffs) this.buffs.deserialize(chosenState.buffs);
      if (chosenState.lastWorld) initialWorld = chosenState.lastWorld;
    }

    // Karakter adını giriş yapılan hesap adına ayarla
    this.mod.customName = username;
    if (!this.isMod) {
      this.mod.resetPowers();
      this.mod.showAtBadge = false;
      this.mod.activeEvent = 'normal';
    }

    this.authPasswordEl.value = '';
    this.authPasswordConfirmEl.value = '';
    this.authScreenEl.classList.add('hidden');
    document.body.classList.remove('auth-locked');

    this.syncModUI();
    this.updateGemsUI(true);
    this.updateProgressionHUD();
    this.enterWorld(initialWorld, false);
    this.syncInputLock();

    this.chat.addSystem(`Flixtopia'ya hoş geldin, ${this.player.displayName}!`, 'sb');

    // Online sunucudan giriş yapıldıysa otomatik olarak Online Multiplayer'a bağlan!
    if (this.online && !this.net.connected) {
      this.net.connect();
    }
    this.saveAll();
  }

  forceLogout(reason, forget) {
    this.auth.currentUser = null; // eski hâli kaydetme
    this.logoutAccount(forget);
    this._showAuthError(reason);
  }

  logoutAccount(forget = true) {
    this.saveAll(true);
    if (this.voice && this.voice.enabled) this.voice.disable();
    this.net.disconnect();
    this.auth.logout(forget);
    this.chat.messages = [];
    this.renderChatLog();
    this.authUsernameEl.value = '';
    this.authPasswordEl.value = '';
    this.authPasswordConfirmEl.value = '';
    this._setAuthMode('login');
    this._showAuthScreen();
  }

  syncInputLock() {
    const anyModal = this.blockingModals.some((el) => el && !el.classList.contains('hidden'));
    const locked = anyModal || Boolean(this._draggingInvDrawer) || !this.netOverlay.classList.contains('hidden');
    // Yalnız takas ya da oyuncu kartı açıksa fare kilitlenir, yürüme sürer
    const walk = locked && this.netOverlay.classList.contains('hidden')
      && this.blockingModals.every((el) => !el || el.classList.contains('hidden') || this.walkModals.has(el));
    this.input.modalBlocked = locked;
    this.input.walkBehind = walk;
    // Oyun içi pencerelerde sohbet ve tekerlek çalışır
    const talk = anyModal && this.netOverlay.classList.contains('hidden')
      && this.blockingModals.every((el) => !el || el.classList.contains('hidden') || !this.quietModals.has(el));
    this.input.talkBehind = talk;
    document.body.classList.toggle('win-chat', talk);
    document.body.classList.toggle('win-walk', talk && walk);
    if (locked) {
      if (walk) this.input.releaseMouse();
      else this.input.clearAll();
      if (this._worldTooltipActive) {
        this._worldTooltipActive = false;
        this.ui.hideTooltip();
      }
    }
  }

  /** doorId: varılacak kapının ID’si; boşsa dünyanın girişinde doğulur. */
  enterWorld(rawName, playSound = true, doorId = '') {
    this._arriveDoor = doorId;
    const name = rawName.trim().toUpperCase().replace(/[^A-Z0-9_]/g, '').slice(0, 24) || 'START';
    this._saveWorldLocal();
    this.net.sync.flush();

    // Online dünyanın aslı sunucuda; burada yalnız arazisi üretilir, değişiklikler bağlanınca gelir
    let loaded = this.online ? null : StorageManager.loadWorld(name);
    const isNew = !loaded && !this.online;
    if (!loaded) {
      loaded = WorldGenerator.generate(name);
      if (!this.online && this.isAuthenticated) StorageManager.saveWorld(loaded);
    }
    if (this.online) this.visited = [name, ...this.visited.filter((v) => v !== name)].slice(0, 20);

    this.world = loaded;
    if (this.online) loaded.dropSync = this.net.sync;
    const spawn = this.world.getSpawn();
    this.player = new Player(spawn.tx, spawn.ty, this.inventory, this.progression.skinTone);
    if (!this.online) this._toArrival();
    this.player.buffs = this.buffs;
    this._applyPlayerIdentity();
    this.particles.clear();
    this.effects = new EffectsManager();
    this.progression.resetParkourRun();

    const center = this.player.getCenter();
    this.camera.snapTo(center.x, center.y, this.viewW, this.viewH);

    this.inWorldMenu = false;
    this.worldSelectScreen.classList.add('hidden');
    this.pauseModal.classList.add('hidden');
    this.hudWorldName.textContent = this.world.name;
    this.menuWorldNameEl.textContent = this.world.name;
    this.updateWorldOwnerBadge();
    this.updateJammerBadge();
    this._updateParkourHUD();
    this.syncInputLock();

    if (playSound) this.audio.playWarp();

    const ownerLock = this.world.getWorldOwnerLock();
    const lockInfo = ownerLock ? ` [Kilitli: ${ownerLock.owner}]` : '';
    this.world.recordSecurityEvent(`${this.player.displayName} dünyaya giriş yaptı.`);
    if (this.isAuthenticated) {
      this.chat.addSystem(
        `${this.world.name} dünyasına girdin.${lockInfo}${isNew ? ' (Yeni dünya)' : ''}`,
        'system'
      );
    }

    this._welcomed = false;
    this._spawnPending = this.online;
    this.welcomeEl.classList.add('hidden');
    if (!this.online) this.showWelcome();
    if (this.net && this.net.connected) this.net.joinWorld(this.world.name);
    this.refreshInventoryUI();
    this.saveAll();
  }

  /** Hata ve ret iletisi: sohbet kapalıyken ekranda birkaç saniye görünür. Şimdilik kapalı, ileti yalnız sohbete yazılır. */
  showToast(text) {
    if (!SHOW_TOASTS || this.chatOpen || !this.isAuthenticated || this.inWorldMenu) return;
    this.toastEl.textContent = text;
    this.toastEl.classList.remove('hidden');
    clearTimeout(this._toastTimer);
    this._toastTimer = setTimeout(() => this.toastEl.classList.add('hidden'), 3500);
  }

  /** Dünya kilidindeki karşılama mesajını dünyaya girişte bir kez gösterir. */
  showWelcome() {
    const lock = worldLockOf(this.world.locks);
    const perks = lock && perksOf(lock.itemId);
    if (this._welcomed || !perks?.welcome || !lock.welcome) return;
    this._welcomed = true;
    this.welcomeEl.querySelector('b').textContent = lock.welcome;
    this.welcomeEl.querySelector('small').textContent = `${this.world.name} • ${lock.owner}`;
    this.welcomeEl.classList.toggle('gala', Boolean(perks.gala));
    this.welcomeEl.classList.remove('hidden');
    clearTimeout(this._welcomeTimer);
    this._welcomeTimer = setTimeout(() => this.welcomeEl.classList.add('hidden'), 5000);
    this.chat.addSystem(`${lock.owner}: ${lock.welcome}`, 'sb');
    if (perks.gala) {
      const c = this.player.getCenter();
      this.particles.spawnColoredSparks(c.x, c.y - 10, ['#ffe680', '#ffffff', '#ffc53d', '#cfe6ff'], 36);
      this.audio.playLevelUp();
    }
  }

  /** Dünya yalnız izinlilere açık: dünya seçimine döner ve nedenini yazar. */
  leaveDeniedWorld(name, text = `${name} dünyasına yalnız izinli oyuncular girebilir.`) {
    this.exitToWorldSelect();
    this.worldMenu.note(text);
  }

  /** Moderatör: dünyayı ilk hâline döndürür, kilitler dahil. Online'da sunucu yapar. */
  resetWorld() {
    if (this.online) {
      this.net.send({ type: 'reset_world', worldName: this.world.name });
      return;
    }
    this.closeWindows();
    this.progression.resetParkourRun();
    this.freshWorld();
    this._toSpawn();
    const c = this.player.getCenter();
    this.camera.snapTo(c.x, c.y, this.viewW, this.viewH);
    this.particles.clear();
    this.updateWorldOwnerBadge();
    this.updateJammerBadge();
    this.saveAll();
  }

  _saveWorldLocal() {
    if (this.world && !this.online && this.isAuthenticated) StorageManager.saveWorld(this.world);
  }

  /** Sunucunun kaydı uygulanmadan önce dünyayı ilk hâline getirir; oyuncu yerinde kalır. */
  freshWorld() {
    this.world = WorldGenerator.generate(this.world.name);
  }

  /** Ortak dünyada bu kareyi değiştirebilir miyim? Değilse nedenini söyler. */
  canEdit(tx, ty, item = null, quiet = false) {
    return !this.online || this._allowed(this.net.sync.blockReason(tx, ty, item), quiet);
  }

  /** Bu karedeki tabela, kapı ya da makineyi ayarlayabilir miyim (Locks.js mayManage)? */
  canManage(tx, ty, quiet = false) {
    return !this.online || this._allowed(this.net.sync.manageReason(tx, ty), quiet);
  }

  /** Otomat işlemi. Sonuç sunucudan gelecekse undefined, yoksa hata metni ya da '' döner. */
  async vendAct(msg) {
    if (this.online) {
      // Sunucu çantanın son kaydına göre karar verir
      const saved = await this.saveAll(true);
      if (!saved?.data?.ok || !this.net.connected) return 'Çantan kaydedilemedi, tekrar dene.';
      this.net.send({ type: 'vend', ...msg });
      return undefined;
    }
    const { world, inventory } = this;
    if (msg.act === 'put' && !lockAt(world.locks, msg.idx)) return 'Önce burayı kilitle.';
    const res = vendAct(world.vendingMachines.get(msg.idx), msg, { items: new Map(inventory.items.map((e) => [e.itemId, e.count])), slots: inventory.maxSlots });
    if (res.error) return res.error;
    world.vendingMachines.set(msg.idx, res.vend);
    for (const [id, n] of res.items) if (n < 0) inventory.removeItem(id, -n);
    for (const [id, n] of res.items) if (n > 0) inventory.addItem(id, n, true);
    this.vendDone(res.text);
    this.saveAll();
    return '';
  }

  /** Çanta otomat işlemiyle değişti. */
  vendDone(text) {
    if (text) {
      this.audio.playBuy();
      this.chat.addSystem(text, 'success');
    } else this.audio.playPlace();
    this.refreshInventoryUI();
    this.ui.vendWindow.changed(this.ui.vendWindow.idx);
  }

  _allowed(reason, quiet) {
    if (!reason) return true;
    const now = performance.now();
    if (!quiet && now - (this._lastBlockNote || 0) > 2500) {
      this._lastBlockNote = now;
      this.chat.addSystem(reason, 'error');
    }
    return false;
  }

  ownsLock(lock) {
    return !this.online || this.isMod || lock.owner === this.auth.currentUser.username;
  }

  _applyPlayerIdentity() {
    if (!this.player) return;
    this.player.displayName = this.mod.getFormattedDisplayName();
    this.player.isMod = this.isMod;
    this.player.isModerator = this.isMod && this.mod.showAtBadge;
    this.player.look = this.isMod ? this.mod.nameLook : null;
    this.player.accountName = this.auth.currentUser?.username; // kilitler hesap adına yazılır
    this.chatInputPrefix.textContent = `${this.player.displayName}:`;
  }

  /** Dünya değişince açık kalan pencereleri kapatır. */
  closeWindows() {
    this.trade.cancel();
    for (const m of this.blockingModals) m.classList.add('hidden');
    this.ui.wrenchIdx = -1;
    this.syncInputLock();
  }

  exitToWorldSelect() {
    this.saveAll();
    this.inWorldMenu = true;
    this.hudWorldOwner.classList.add('hidden');
    this.hudWorldOwner.replaceChildren();
    this.hudWorldName.textContent = '';
    if (this.online) this.net.leaveWorld();
    this.setInventoryDrawerOpen(false);
    this.closeWindows();
    this.modMenu.close();
    this.ui.hideTooltip();
    this.closeChat();
    this.welcomeEl.classList.add('hidden');
    this.worldMenu.open();
    this.syncInputLock();
  }

  _toSpawn() {
    const { tx, ty } = this.world.getSpawn();
    this.player.respawn(tx, ty);
  }

  /** Girişte: kapıdan gelindiyse o kapının önüne, yoksa dünyanın girişine. */
  _toArrival() {
    const id = this._arriveDoor;
    this._arriveDoor = '';
    const idx = findDoor(this.world.doors, id);
    if (idx >= 0) {
      this.player.respawn(idx % this.world.width, Math.floor(idx / this.world.width));
      return;
    }
    this._toSpawn();
    if (id) this.chat.addSystem(`${this.world.name} dünyasında ${id} ID’li kapı yok, girişten girdin.`, 'error');
  }

  /** Kapıdan geçer: aynı dünyada öteki kapıya, yoksa hedef dünyaya. */
  useDoor(idx) {
    const { world } = this;
    const door = world.doors.get(idx);
    if (!isLinked(door)) return;
    if (door.targetWorld && door.targetWorld !== world.name) {
      if (this.trade?.data) {
        this.chat.addSystem('Takas sürerken başka dünyaya geçemezsin.', 'error');
        return;
      }
      this.closeWindows();
      this.enterWorld(door.targetWorld, true, door.targetId);
      return;
    }
    const from = this.player.getCenter();
    if (door.targetId) {
      const to = findDoor(world.doors, door.targetId, idx);
      if (to < 0) {
        this.chat.addSystem(`Bu dünyada ${door.targetId} ID’li kapı yok.`, 'error');
        return;
      }
      this.player.respawn(to % world.width, Math.floor(to / world.width));
    } else this._toSpawn();
    const c = this.player.getCenter();
    this.camera.snapTo(c.x, c.y, this.viewW, this.viewH);
    for (const p of [from, c]) this.particles.spawnColoredSparks(p.x, p.y, ['#ffcf72', '#8ec2fc', '#ffffff'], 12);
    this.audio.playWarp();
  }

  /** Online girişte kapının gerçek yeri sunucudan gelince belli olur; oyuncu oraya taşınır. */
  settleSpawn() {
    if (!this._spawnPending) return;
    this._spawnPending = false;
    this._toArrival();
    const c = this.player.getCenter();
    this.camera.snapTo(c.x, c.y, this.viewW, this.viewH);
  }

  /** Efektsiz, hemen kapıya döner (sıfırlanan dünya). */
  respawnPlayer() {
    if (!this.world || !this.player) return;
    this._toSpawn();
    this.reviveFx(this.player);
    this.audio.playWarp();
  }

  /** Oyuncu ölür, efekt bitince yeniden doğar. hazard: öldüren tuzak; yalnız tuzakta son checkpoint'e dönülür. */
  killPlayer(hazard = null) {
    const p = this.player;
    if (!this.world || !p || p.dying) return;
    p.vx = 0;
    p.vy = 0;
    p.dying = startDeath(this.renderer, {
      x: p.x, y: p.y, w: p.w, h: p.h, facing: p.facing, vy: 0, anim: p.anim, emote: p.emote, skinTone: p.skinTone,
      equipped: this.inventory.getShownEquipment(), eyesOnly: Boolean(this.mod.invisible),
    }, this.simTimeSec);
    p.dying.hazard = hazard;
    this.audio.playDeath();
    if (hazard === 'lava' || hazard === 'acid') this.audio.playBurn();
  }

  _updateDeath(dt) {
    const { dying } = this.player;
    if (updateDeath(dying, dt, this.particles)) this.camera.shake(4, 0.18);
    if (dying.t < DEATH_TIME) return;
    const { hazard } = dying;
    const cp = this.progression.activeCheckpoint;
    const atCheckpoint = hazard && cp && cp.worldName === this.world.name;
    if (atCheckpoint) this.player.respawn(cp.tx, cp.ty);
    else this._toSpawn();
    this.reviveFx(this.player);
    this.audio.playWarp();
    if (hazard) {
      const cause = { lava: 'Lavda yandın!', acid: 'Asit havuzunda eridin!' }[hazard] || 'Dikenlere çarptın!';
      this.chat.addSystem(`${cause} ${atCheckpoint ? "Son Checkpoint'te" : 'Kapıda'} yeniden doğdun.`, 'error');
    } else {
      this.chat.addSystem('Yeniden doğdun.', 'system');
    }
  }

  /** Doğma anındaki ışık; uzaktaki oyuncular için de çağrılır. */
  reviveFx(ch) {
    const x = ch.x + ch.w / 2;
    const y = ch.y + ch.h / 2;
    this.particles.spawnDust(x, y, 14, '#bae6fd');
    this.effects.addEnergyRing(x, y, '#e0f2fe', 34);
  }

  addGems(delta) {
    this.gems = Math.max(0, Math.floor(this.gems + delta));
    this.updateGemsUI();
    this.saveAll();
  }

  updateGemsUI(instantHud = false) {
    if (instantHud) this._displayGems = this.gems;
    const formatted = this.gems.toLocaleString('tr-TR');
    if (instantHud) {
      this._lastRenderedGems = this.gems;
      this.hudGems.textContent = formatted;
    }
    this.storeGemCountEl.textContent = formatted;
    this.hudTokens.textContent = String(this.progression.growtokens);

    // WL & DL özeti
    this.hudDlVal.textContent = `${this.inventory.getCount(ITEM_ID.DIAMOND_LOCK)} DL`;
    this.hudWlVal.textContent = `${this.inventory.getCount(ITEM_ID.WORLD_LOCK)} WL`;
  }

  updateProgressionHUD() {
    const prog = this.progression;
    const nextXp = prog.getXpForNextLevel();
    const pct = prog.level >= prog.maxLevel ? 100 : Math.min(100, (prog.xp / nextXp) * 100);
    this.hudLevelBadge.textContent = `LV ${prog.level}`;
    this.hudXpFill.style.width = `${pct.toFixed(1)}%`;
    this.hudXpBox.title = `Level ${prog.level} (${prog.xp} / ${nextXp} XP) • Profil için tıkla`;
    this.updateGemsUI();
  }

  updateWorldOwnerBadge() {
    if (!this.world) return;
    const ownerLock = this.world.getWorldOwnerLock();
    if (ownerLock) {
      setButtonLabel(this.hudWorldOwner, 'lock', ownerLock.owner);
      this.hudWorldOwner.classList.remove('hidden');
    } else {
      this.hudWorldOwner.classList.add('hidden');
    }
  }

  updateJammerBadge() {
    if (!this.world) return;
    const pJam = this.world.isPunchJammed();
    const sJam = this.world.isSignalJammed();
    if (pJam || sJam) {
      const parts = [];
      if (pJam) parts.push('PUNCH JAM');
      if (sJam) parts.push('SIGNAL JAM');
      this.hudJammerBadge.textContent = parts.join(' • ');
      this.hudJammerBadge.classList.remove('hidden');
    } else {
      this.hudJammerBadge.classList.add('hidden');
    }
  }

  // ================== SMART WORLD HOVER TOOLTIP (İMLEÇ YANINDA, SIFIR KALABALIK) ==================
  _updateWorldSmartTooltip() {
    if (this.ui.uiHoverActive) return;

    if (!this.world || !this.player || !this.input.mouse.inside || this.input.isInputLocked() || this.inWorldMenu) {
      if (this._worldTooltipActive) {
        this._worldTooltipActive = false;
        this._lastWorldTooltipKey = '';
        this.ui.hideTooltip();
      }
      return;
    }

    const cx = this.input.mouse.clientX;
    const cy = this.input.mouse.clientY;
    const wp = this.camera.screenToWorld(this.input.mouse.screenX, this.input.mouse.screenY, this.viewW, this.viewH);

    // 2. Yerdeki eşya / Gem kontrolü
    for (let i = 0; i < this.world.drops.length; i++) {
      const d = this.world.drops[i];
      if (Math.hypot(wp.x - d.x, wp.y - d.y) <= 14 && !this.world.isBoxShut(Math.floor(d.x / TILE_SIZE), Math.floor(d.y / TILE_SIZE))) {
        const key = d.type === 'gem' ? `gem_${d.gemValue}` : `drop_${d.itemId}_${d.count}`;
        this._applyDirtyWorldTooltip(key, cx, cy, () => {
          if (d.type === 'gem') {
            return {
              iconCanvas: this.atlas.getGemSprite(d.gemValue),
              name: `${d.gemValue} Gem`,
              tag: 'ELMAS',
              tagColor: '#facc15',
              desc: 'Aynı açık kareye girince toplanır.',
            };
          }
          const item = getItem(d.itemId);
          const meta = getItemTypeMeta(item);
          return {
            iconCanvas: this.atlas.getIconCanvas(d.itemId),
            name: `${d.count}× ${item.name}`,
            tag: meta.label,
            tagColor: meta.color,
            rarityText: item.rarity > 0 && item.rarity < 999 ? `Rarity ${item.rarity}` : '',
            desc: item.desc,
          };
        });
        return;
      }
    }

    // 3. Dünya karesi kontrolü
    const tx = Math.floor(wp.x / TILE_SIZE);
    const ty = Math.floor(wp.y / TILE_SIZE);
    if (!this.world.inBounds(tx, ty)) {
      if (this._worldTooltipActive) {
        this._worldTooltipActive = false;
        this._lastWorldTooltipKey = '';
        this.ui.hideTooltip();
      }
      return;
    }

    const idx = this.world.getIndex(tx, ty);
    const tree = this.world.getTree(tx, ty);
    if (tree) {
      const nowMs = Date.now();
      const progress = this.world.getTreeProgress(tree, nowMs);
      const progPct = Math.round(progress * 100);
      const remSec = Math.ceil(Math.max(0, tree.plantedAtMs + tree.growTimeSec * 1000 - nowMs) / 1000);
      const key = `tree_${idx}_${progPct}_${remSec}`;
      this._applyDirtyWorldTooltip(key, cx, cy, () => {
        const base = getItem(tree.blockId);
        const ready = remSec <= 0;
        return {
          iconCanvas: this.atlas.getTreeSprite(progress, tree.blockId),
          name: `${base.name} Ağacı`,
          tag: ready ? 'HAZIR %100' : `BÜYÜYOR %${progPct}`,
          tagColor: ready ? '#4ade80' : '#38bdf8',
          rarityText: `Rarity ${base.rarity}`,
          desc: ready ? `Hasada hazır! 1–4× ${base.name} + Gem verir.` : `Kalan büyüme süresi: ${growText(remSec)}.`,
          hint: ready ? 'Yumrukla ve hasat et!' : 'Farklı tohumla tıklayıp Splice yapabilirsin.',
        };
      });
      return;
    }

    const fgId = this.world.getFG(tx, ty);
    const bgId = this.world.getBG(tx, ty);
    const activeId = fgId !== ITEM_ID.AIR ? fgId : bgId;
    if (activeId === ITEM_ID.AIR) {
      if (this._worldTooltipActive) {
        this._worldTooltipActive = false;
        this._lastWorldTooltipKey = '';
        this.ui.hideTooltip();
      }
      return;
    }

    const item = getItem(activeId);
    const isRichTile =
      Boolean(item.machineType) ||
      item.isLock ||
      item.isSign ||
      item.isDoor ||
      Boolean(item.parkourType) ||
      Boolean(item.weatherType) ||
      Boolean(item.hazard) ||
      this.player.selectedItemId === ITEM_ID.WRENCH;

    if (!isRichTile) {
      if (this._worldTooltipActive) {
        this._worldTooltipActive = false;
        this._lastWorldTooltipKey = '';
        this.ui.hideTooltip();
      }
      return;
    }

    // Sadece makine stoğu/kilidi değiştiyse veya fare farklı kareye geçtiyse DOM içeriğini yenile!
    let extraSig = '';
    if (item.machineType === 'vending') {
      const v = this.world.vendingMachines.get(idx);
      extraSig = v ? `${v.itemId}_${v.stock}_${v.price}` : '0';
    } else if (activeId === ITEM_ID.MAGPLANT_5000) {
      const m = this.world.magplants.get(idx);
      extraSig = m ? `${m.itemId}_${m.stock}` : '0';
    } else if (activeId === ITEM_ID.GAIAS_BEACON) {
      const g = this.world.gaias.get(idx);
      extraSig = g ? String(g.total) : '0';
    } else if (activeId === ITEM_ID.UNSTABLE_TESSERACT) {
      const u = this.world.uts.get(idx);
      extraSig = u ? String(u.total) : '0';
    } else if (activeId === ITEM_ID.DISPLAY_BOX) {
      const d = this.world.displayBoxes.get(idx);
      extraSig = d ? String(d.itemId) : '0';
    } else if (item.isSign) {
      extraSig = this.world.signs.get(idx) || '';
    } else if (item.isGate) {
      extraSig = String(this.world.lockedGates.has(idx));
    } else if (item.isDoor) {
      extraSig = JSON.stringify(this.world.doors.get(idx) || '');
    }

    const key = `tile_${idx}_${activeId}_${extraSig}`;
    this._applyDirtyWorldTooltip(key, cx, cy, () => {
      const meta = getItemTypeMeta(item);
      let desc = item.desc;
      let hint = item.hint || '';

      if (item.machineType === 'vending') {
        const v = this.world.vendingMachines.get(idx);
        desc = v?.stock > 0 ? `${getItem(v.itemId).name} · tanesi ${v.price} WL · stok ${v.stock}` : 'Boş';
      } else if (activeId === ITEM_ID.MAGPLANT_5000) {
        const m = this.world.magplants.get(idx);
        desc = m && m.itemId > 0 ? `Yüklü: ${getItem(m.itemId).name} (${m.stock} adet)` : 'Magplant 5000 deposu boş.';
        hint = 'Wrench: Stok Yükle & Get Remote';
      } else if (activeId === ITEM_ID.GAIAS_BEACON) {
        const g = this.world.gaias.get(idx);
        desc = `Otomatik tohum toplayıcı • Depo: ${g ? g.total : 0} tohum`;
      } else if (activeId === ITEM_ID.UNSTABLE_TESSERACT) {
        const u = this.world.uts.get(idx);
        desc = `Otomatik blok toplayıcı • Depo: ${u ? u.total : 0} blok`;
      } else if (activeId === ITEM_ID.DISPLAY_BOX) {
        const d = this.world.displayBoxes.get(idx);
        desc = d && d.itemId > 0 ? `Sergilenen: ${getItem(d.itemId).name}` : 'Boş cam vitrin.';
      } else if (item.isLock) {
        const lk = this.world.locks.get(idx);
        desc = lk
          ? `Sahibi: ${lk.owner} • ${lk.isPublic ? 'Herkese açık' : 'Kilitli'} • ${lk.wholeWorld ? 'Bütün dünya' : `${lk.area.length} kare`}`
          : item.desc;
      } else if (activeId === ITEM_ID.TROPHY_STAND) {
        const bestPk = this.progression.parkourBestMs[this.world.name];
        const pkTxt = bestPk ? `${(bestPk / 1000).toFixed(2)} sn` : 'Henüz yok';
        const fishTxt = this.progression.stats.bestFishLb ? `${this.progression.stats.bestFishLb} lb` : 'Henüz yok';
        desc = `${this.player.displayName} • Level ${this.progression.level} • Balık Rekoru: ${fishTxt} • Parkur: ${pkTxt}`;
      } else if (activeId === ITEM_ID.PORTCULLIS) {
        const open = this.world.openPortcullises.has(idx);
        desc = `Durum: ${open ? 'AÇIK (İçinden geçilebilir)' : 'KAPALI (Duvar)'} • Vur / Wrench: Aç-Kapa • Vurmaya devam et: Kır`;
      } else if (activeId === ITEM_ID.TELEVISION) {
        const ch = (this.world.tvChannels.get(idx) || 0) + 1;
        desc = `Aktif Kanal: Kanal ${ch} / 3 • Vur / Wrench: Kanal Değiştir • Vurmaya devam et: Kır`;
      } else if (item.isGate) {
        desc = !this.world.lockedGates.has(idx) ? 'Kilitli değil: herkes geçer.'
          : this.world.gateAllows(idx) ? 'Kilitli: kilitte izni olanlar geçer. Senin iznin var.'
            : 'Kilitli: geçemezsin.';
      } else if (item.isSign) {
        const txt = this.world.signs.get(idx);
        desc = txt ? `"${txt}"` : 'Boş tabela.';
      } else if (isLinkDoor(item)) {
        const door = this.world.doors.get(idx);
        const goal = doorTargetText(door, this.world.name);
        desc = [door?.name, door?.id && 'ID: ' + door.id, goal ? 'Hedef: ' + goal : 'Henüz bir yere bağlı değil'].filter(Boolean).join(' • ');
        hint = goal ? 'Tıkla: Geç • Yandan vur: Kır' : 'Anahtarla tıkla: Bağla';
      }

      return {
        iconCanvas: this.atlas.getIconCanvas(activeId),
        name: item.name,
        tag: meta.label,
        tagColor: meta.color,
        rarityText: item.rarity > 0 && item.rarity < 999 ? `Rarity ${item.rarity}` : '',
        desc,
        hint,
      };
    });
  }

  _applyDirtyWorldTooltip(key, cx, cy, payloadFn) {
    this._worldTooltipActive = true;
    if (this._lastWorldTooltipKey !== key) {
      this._lastWorldTooltipKey = key;
      this._lastTooltipMouseX = cx;
      this._lastTooltipMouseY = cy;
      this.ui.showCustomTooltip({ ...payloadFn(), clientX: cx, clientY: cy });
    } else if (cx !== this._lastTooltipMouseX || cy !== this._lastTooltipMouseY) {
      this._lastTooltipMouseX = cx;
      this._lastTooltipMouseY = cy;
      this.ui._positionTooltip(cx, cy);
    }
  }

  _renderActiveModChips() {
    const chips = [];
    if (this.mod.modMode) chips.push({ prop: 'modMode', label: 'MOD MODU' });
    if (this.mod.creativeMode) chips.push({ prop: 'creativeMode', label: 'CREATIVE' });
    if (this.mod.oneHitBreak) chips.push({ prop: 'oneHitBreak', label: 'ONE-HIT' });
    if (this.mod.flyNoClip) chips.push({ prop: 'flyNoClip', label: 'FLY' });
    if (this.mod.godMode) chips.push({ prop: 'godMode', label: 'GOD' });
    if (this.mod.infiniteRange) chips.push({ prop: 'infiniteRange', label: '∞ MENZİL' });
    if (this.mod.invisible) chips.push({ prop: 'invisible', label: 'INVIS' });
    if (this.mod.speedMult !== 1.0) chips.push({ prop: 'speedMult', label: `HIZ ${this.mod.speedMult.toFixed(1)}x` });
    if (this.mod.jumpMult !== 1.0) chips.push({ prop: 'jumpMult', label: `ZIPLAMA ${this.mod.jumpMult.toFixed(1)}x` });
    if (this.mod.gravityMult !== 1.0) chips.push({ prop: 'gravityMult', label: `GRAV ${this.mod.gravityMult.toFixed(1)}x` });

    this.activeModBarEl.innerHTML = '';
    if (chips.length === 0) {
      this.activeModBarEl.classList.add('hidden');
      return;
    }
    this.activeModBarEl.classList.remove('hidden');
    for (const c of chips) {
      const btn = document.createElement('button');
      btn.className = 'mod-chip';
      btn.title = 'Kapatmak için tıkla';
      btn.textContent = `${c.label} ✕`;
      btn.onclick = () => {
        if (c.prop === 'speedMult' || c.prop === 'jumpMult' || c.prop === 'gravityMult') this.mod[c.prop] = 1.0;
        else this.mod[c.prop] = false;
        this.syncModUI();
        this.saveAll();
      };
      this.activeModBarEl.appendChild(btn);
    }
  }

  grantXp(amount, worldX = null, worldY = null) {
    if (amount <= 0) return;
    const evMult = this.mod.activeEvent === 'harvest' ? 1.25 : 1;
    const xpBonus = this.player && this.player.getXpBonusMult ? this.player.getXpBonusMult() : 1;
    const mult = evMult * xpBonus;
    const totalXp = Math.max(1, Math.round(amount * mult));
    const res = this.progression.addXp(totalXp);
    if (worldX !== null && worldY !== null && totalXp >= 3) {
      this.effects.addText(worldX, worldY - 8, `+${totalXp} XP`, '#86efac', 9);
    }
    if (res.leveledUp) {
      const pc = this.player.getCenter();
      this.progression.growtokens += res.tokenBonus;
      this.gems += res.gemBonus;
      this.effects.addLevelPillar(pc.x, this.player.y + this.player.h);
      this.effects.addText(pc.x, this.player.y - 26, `LEVEL ${res.newLevel}!`, '#fde047', 13);
      this.particles.spawnDiamondBurst(pc.x, pc.y, '#facc15');
      this.audio.playLevelUp();
      this.chat.addSystem(
        `Level ${res.newLevel} oldun! (+${res.gemBonus} Gem, +${res.tokenBonus} Growtoken)`,
        'sb'
      );
    }
    this.updateProgressionHUD();
  }

  setPlayerLevel(lvl) {
    this.progression.setLevel(lvl);
    const pc = this.player.getCenter();
    this.effects.addLevelPillar(pc.x, this.player.y + this.player.h);
    this.audio.playLevelUp();
    this.updateProgressionHUD();
    this.saveAll();
    this.chat.addSystem(`[MOD] Seviyen Level ${this.progression.level} olarak ayarlandı!`, 'success');
  }

  equipPetByKey() {
    this.chat.addSystem('Ekstra petler bu sürümden kaldırıldı.', 'system');
  }

  equipDragonByKey() {
    this.chat.addSystem('Ekstra ejderhalar bu sürümden kaldırıldı.', 'system');
  }

  updateOnlineUI() {
    const connected = Boolean(this.net && this.net.connected);
    const connecting = Boolean(this.net && this.net.connecting);
    const peerCount = this.net ? this.net.remotePlayers.size : 0;

    this.btnOnline.classList.toggle('is-online', connected);
    this.netOverlay.classList.toggle('hidden', connected || !this.isAuthenticated || !this.online); // test modu bağlantı beklemez
    this.syncInputLock();
    this.btnOnline.dataset.tip = connected
      ? `Online (${peerCount + 1} Oyuncu)`
      : connecting
        ? 'Bağlanıyor...'
        : 'Oyuncular';

    this.players.render();

    // Sesli sohbet butonları
    const vOn = Boolean(this.voice && this.voice.enabled);
    const vMuted = Boolean(this.voice && this.voice.muted);
    setButtonLabel(this.btnVoiceEnable, vOn ? 'mic-off' : 'mic', vOn ? 'Sesli sohbeti kapat' : 'Sesli sohbeti aç');
    this.btnVoiceEnable.classList.toggle('gt-btn-danger', vOn);
    this.btnVoiceEnable.classList.toggle('gt-btn-green', !vOn);
    this.btnVoiceMute.classList.toggle('hidden', !vOn);
    setButtonLabel(this.btnVoiceMute, vMuted ? 'mic-off' : 'mic', vMuted ? 'Mikrofon: Kapalı' : 'Mikrofon: Açık');

    this.chkVoicePtt.checked = Boolean(this.voice && this.voice.pushToTalk);
    this.chkVoiceProx.checked = Boolean(this.voice && this.voice.proximityEnabled);
    this.chkVoiceTest.checked = Boolean(this.voice && this.voice.loopbackTest);
    this._syncVoiceDockButton();
  }

  _syncVoiceDockButton() {
    const vOn = Boolean(this.voice && this.voice.enabled);
    const vMuted = Boolean(this.voice && this.voice.muted);
    const vSpk = Boolean(this.voice && this.voice.isSpeaking);
    const key = `${vOn}_${vMuted}_${vSpk}`;
    if (key === this._lastVoiceBtnKey) return;
    this._lastVoiceBtnKey = key;

    this.btnVoiceQuick.classList.toggle('voice-on', vOn && !vMuted && !vSpk);
    this.btnVoiceQuick.classList.toggle('voice-speaking', vOn && !vMuted && vSpk);
    this.btnVoiceQuick.classList.toggle('voice-muted', vOn && vMuted);
    this.btnVoiceQuick.innerHTML = iconHtml(vOn && vMuted ? 'mic-off' : 'mic');
    this.btnVoiceQuick.dataset.tip = !vOn
      ? 'Sesli Sohbeti Aç'
      : vMuted
        ? 'Mikrofon Kapalı (Açmak için tıkla)'
        : this.voice.pushToTalk
          ? 'Bas-Konuş (V) Aktif • Susturmak için tıkla'
          : 'Mikrofon Açık • Susturmak için tıkla';
  }

  equipPresetSet() {
    const items = [
      ITEM_ID.TOP_HAT, ITEM_ID.SPIKY_HAIR, ITEM_ID.COOL_SHADES,
      ITEM_ID.RED_HOODIE, ITEM_ID.BLUE_JEANS, ITEM_ID.AIR_ROBINSONS,
      ITEM_ID.PICKAXE, ITEM_ID.ANGEL_WINGS,
    ];
    for (const id of items) {
      if (this.inventory.getCount(id) <= 0) this.inventory.addItem(id, 1);
      this.inventory.equipItemDirect(id);
    }
    const pc = this.player.getCenter();
    this.particles.spawnDiamondBurst(pc.x, pc.y, '#c084fc');
    this.audio.playLevelUp();
    this.refreshInventoryUI();
    this.saveAll();
    this.chat.addSystem('[MOD] Temel kıyafet seti ve kazma giyildi!', 'success');
  }

  _updateParkourHUD() {
    if (!this.world) return;
    const best = this.progression.parkourBestMs[this.world.name];
    if (!this.progression.parkourActive) {
      this.parkourHudEl.classList.add('hidden');
      return;
    }
    this.parkourHudEl.classList.remove('hidden');
    this.pkTimerEl.textContent = ProgressionSystem.formatMs(this.progression.parkourElapsedMs);
    this.pkBestEl.textContent = best ? `En İyi: ${ProgressionSystem.formatMs(best)}` : 'En İyi: --';
  }

  saveAll(now = false, drop = null, before = null) {
    if (!this.isAuthenticated || !this.auth.currentUser || (this.dropping && !drop)) return;
    this._saveWorldLocal();
    this.net.sync.flush();
    const username = this.auth.currentUser.username;
    const state = {
      gems: this.gems,
      lastWorld: this.world ? this.world.name : 'START',
      inventory: this.inventory.serialize(),
      mod: this.mod.serialize(),
      progression: this.progression.serialize(),
      buffs: this.buffs.serialize(),
      gift: this.giftSeq, // moderatörden gelen son işlemin numarası
    };
    if (before) state.inventory.items = before;
    if (this.online) return this.auth.syncStateToServer({ ...state, visited: this.visited }, now, drop);
    else StorageManager.savePlayerState(state, username);
  }

  // ================== GROWTOPIA TARZI SÜRGÜLÜ LIQUID GLASS ENVANTER ==================
  setInventoryDrawerOpen(open) {
    this.invDrawerOpen = Boolean(open);
    if (open) this.invSheetEl.classList.remove('min');
    this.invSheetEl.classList.toggle('open', this.invDrawerOpen);
    this._layoutInventoryDrawer();
    this.ui.hideTooltip();
    if (this.invDrawerOpen) this.refreshInventoryUI();
    this.syncInputLock();
  }

  /** Araçlar ve slotların kapladığı toplam satır. */
  _invTotalRows() {
    const cells = this.inventory.pinnedTools.length + (this.worldKeys?.length || 0) + Math.max(this.inventory.maxSlots, this.inventory.items.length);
    return Math.ceil(cells / INV_COLS);
  }

  _hudZoom() {
    return parseFloat(getComputedStyle(this.invSheetEl.parentElement).zoom) || 1;
  }

  /** Ekranda en çok kaç satır açılabilir: 5, slotlar kadar ve pencereye sığdığı kadar. */
  _invMaxRows() {
    const fits = Math.floor(((window.innerHeight * 0.95) / this._hudZoom() - INV_TOP - INV_PAD) / INV_ROW);
    return Math.max(INV_MIN_ROWS, Math.min(INV_MAX_ROWS, this._invTotalRows(), fits));
  }

  /** Paneli satır sayısına oturtur; fazlası içeride kaydırılır. */
  _layoutInventoryDrawer() {
    const trading = this.trade?.data;
    const rows = Math.min(trading ? (window.innerHeight < 680 ? 2 : 3) : this.invRows, this._invMaxRows());
    if (trading) {
      this.trade.modal.style.setProperty('--drawer-space', Math.ceil((rows * INV_ROW + INV_PAD) * this._hudZoom()) + 'px');
    }
    this.invSheetEl.style.setProperty('--inv-rows', rows);
    this.invDrawerPanel.style.height = this.invDrawerOpen ? `${rows * INV_ROW + INV_PAD}px` : '0px';
  }

  _setupSlidingInventoryDrawer() {
    let dragging = false;
    let moved = false;
    let startY = 0;
    let lastY = 0;
    let startHeight = 0;
    let currentHeight = 0;
    let zoom = 1;

    window.addEventListener('resize', () => {
      if (!dragging) this._layoutInventoryDrawer();
    });

    const onStart = (clientY, target) => {
      if (this.inWorldMenu) return;
      if (target && target.closest('button:not(#btn-inv-toggle)')) return;
      lastY = clientY;
      dragging = true;
      moved = false;
      this._draggingInvDrawer = true;
      startY = clientY;
      zoom = this._hudZoom();
      startHeight = this.invDrawerOpen ? Math.min(this.invRows, this._invMaxRows()) * INV_ROW + INV_PAD : 0;
      currentHeight = startHeight;
      this.invSheetEl.classList.add('dragging');
      this.syncInputLock();
      this.ui.hideTooltip();
    };

    const onMove = (clientY) => {
      if (!dragging) return;
      lastY = clientY;
      const dy = startY - clientY; // Yukarı sürükle = aç, aşağı sürükle = kapat
      if (!moved && Math.abs(dy) >= 4) {
        moved = true;
        if (!this.invDrawerOpen) {
          this.invDrawerOpen = true;
          this.refreshInventoryUI();
        }
      }
      if (!moved) return;
      // Panel son satırdan yukarı çekilemez
      const maxRows = this._invMaxRows();
      this.invSheetEl.style.setProperty('--inv-rows', maxRows);
      currentHeight = Math.max(0, Math.min(maxRows * INV_ROW + INV_PAD, startHeight + dy / zoom));
      this.invDrawerPanel.style.height = `${Math.round(currentHeight)}px`;
      this.invSheetEl.classList.toggle('open', currentHeight > 12);
    };

    const onEnd = () => {
      if (!dragging) return;
      dragging = false;
      this._draggingInvDrawer = false;
      this.invSheetEl.classList.remove('dragging');
      // Aşağı çekince yalnız ok çubuğu kalır, yukarı çekince geri gelir
      const down = lastY - startY;
      if (startHeight === 0 && down > 20) {
        this.setInventoryDrawerOpen(false);
        this.invSheetEl.classList.add('min');
        return;
      }
      if (down < -4) this.invSheetEl.classList.remove('min');
      if (!moved) {
        // Tıklayıp açma yok — sadece tutup yukarı/aşağı sürükleyerek açılır/kapanır!
        this.setInventoryDrawerOpen(startHeight > 0);
        return;
      }
      // En yakın satıra oturur; en dibe (<65px) çekersen kapanır
      if (currentHeight < 65) {
        this.setInventoryDrawerOpen(false);
      } else {
        const rows = Math.max(INV_MIN_ROWS, Math.round((currentHeight - INV_PAD) / INV_ROW));
        // En üste çekildiyse slot aldıkça panel de uzasın
        this.invRows = rows >= this._invMaxRows() ? INV_MAX_ROWS : rows;
        this.setInventoryDrawerOpen(true);
      }
    };

    this.invDragHandleEl.addEventListener('mousedown', (e) => {
      if (e.button !== 0) return;
      e.preventDefault();
      onStart(e.clientY, e.target);
    });
    window.addEventListener('mousemove', (e) => onMove(e.clientY));
    window.addEventListener('mouseup', onEnd);

    this.invDragHandleEl.addEventListener(
      'touchstart',
      (e) => {
        if (e.touches && e.touches[0]) onStart(e.touches[0].clientY, e.target);
      },
      { passive: true }
    );
    window.addEventListener(
      'touchmove',
      (e) => {
        if (dragging && e.touches && e.touches[0]) {
          e.preventDefault();
          onMove(e.touches[0].clientY);
        }
      },
      { passive: false }
    );
    window.addEventListener('touchend', onEnd);
  }

  clearInventoryOneClick() {
    const res = this.inventory.clearAll();
    if (res.removedTypes <= 0) {
      this.chat.addSystem('Envanter zaten boş (yalnız araçlar var).', 'system');
      return;
    }
    this._lastClearedSnapshot = res.snapshot;
    this.btnInvUndoClear.classList.remove('hidden');
    if (this._undoClearTimer) clearTimeout(this._undoClearTimer);
    this._undoClearTimer = setTimeout(() => {
      this._lastClearedSnapshot = null;
      this.btnInvUndoClear.classList.add('hidden');
    }, 12000);

    this.audio.playBreak();
    this.refreshInventoryUI();
    this.saveAll();
    this.chat.addSystem(`Envanter tek tıkla temizlendi (${res.removedTypes} çeşit eşya silindi). Geri almak için "Geri Al" düğmesine basabilirsin.`, 'system');
  }

  undoClearInventory() {
    if (!this._lastClearedSnapshot) return;
    this.inventory.restoreSnapshot(this._lastClearedSnapshot);
    this._lastClearedSnapshot = null;
    if (this._undoClearTimer) clearTimeout(this._undoClearTimer);
    this._undoClearTimer = null;
    this.btnInvUndoClear.classList.add('hidden');

    this.audio.playItemPickup();
    this.refreshInventoryUI();
    this.saveAll();
    this.chat.addSystem('Silinen envanter geri yüklendi!', 'success');
  }

  _createSlotElement(slot, keyIndex = -1) {
    if (slot.keyId) {
      const el = document.createElement('div');
      el.className = 'inv-slot world-key';
      el.dataset.item = slot.keyId;
      el.dataset.count = '1';
      el.title = slot.name + ' dünya anahtarı';
      const bar = document.createElement('span');
      bar.className = 'cat-bar';
      bar.style.background = getItemTypeMeta(getItem(ITEM_ID.WORLD_LOCK)).color;
      el.append(worldKeyIcon(slot.keyId), bar);
      return el;
    }
    const item = getItem(slot.itemId);
    const el = document.createElement('div');
    el.className = 'inv-slot';
    if (!slot.pinned && keyIndex === -1) {
      el.dataset.item = slot.itemId;
      el.dataset.count = slot.count;
    }
    if (slot.itemId === this.inventory.selectedItemId) el.classList.add('active');
    if (slot.equipped) el.classList.add('equipped');

    if (keyIndex >= 0 && keyIndex < 9) {
      const kb = document.createElement('span');
      kb.className = 'slot-key';
      kb.textContent = String(keyIndex + 1);
      el.appendChild(kb);
    }

    // Giyili eşyada karmaşık yazı yerine sadece şık parlayan yeşil nokta
    if (slot.equipped) {
      const dot = document.createElement('span');
      dot.className = 'slot-eq-dot';
      dot.title = 'Giyili';
      el.appendChild(dot);
    }

    const iconCanvas = this.atlas.getIconCanvas(slot.itemId);
    if (iconCanvas) {
      const clone = document.createElement('canvas');
      clone.width = iconCanvas.width;
      clone.height = iconCanvas.height;
      const cctx = clone.getContext('2d');
      cctx.imageSmoothingEnabled = false;
      cctx.drawImage(iconCanvas, 0, 0);
      el.appendChild(clone);
    }

    if (!slot.pinned) {
      const cnt = document.createElement('span');
      cnt.className = 'slot-count';
      cnt.textContent = String(slot.count);
      el.appendChild(cnt);
    }

    const extraHint =
      item.layer === LAYER.WEARABLE
        ? slot.equipped ? 'Giyili • Çıkarmak için çift tıkla' : 'Giymek için çift tıkla'
        : item.usable && item.useKind !== 'bio_spray' && item.useKind !== 'fossil_kit'
          ? 'Kullanmak için çift tıkla'
          : '';
    this.ui.bindItemTooltip(el, slot.itemId, extraHint);

    el.addEventListener('click', () => {
      if (this.trade?.data) return;
      // keyIndex 0: kemerin araç gözü
      if (keyIndex === 0) this.inventory.toggleTool();
      else this.inventory.selectItem(slot.itemId);
      this.refreshInventoryUI();
    });
    el.addEventListener('dblclick', () => {
      if (this.trade?.data) return;
      if (item.layer === LAYER.WEARABLE) {
        this._toggleEquipSelected();
      } else if (item.usable && item.useKind !== 'bio_spray' && item.useKind !== 'fossil_kit') {
        this.useItem(slot.itemId);
      } else if (
        slot.itemId === ITEM_ID.WORLD_LOCK ||
        slot.itemId === ITEM_ID.DIAMOND_LOCK ||
        slot.itemId === ITEM_ID.BLUE_GEM_LOCK
      ) {
        this._doLockConvert(slot.itemId, 'auto');
      }
    });

    // Alt çizgi eşyanın türünü gösterir (ItemDatabase.js ITEM_KINDS); kırmızı: atılamayan araç
    const bar = document.createElement('span');
    bar.className = 'cat-bar';
    bar.style.background = getItemTypeMeta(item).color;
    el.appendChild(bar);

    return el;
  }

  refreshInventoryUI() {
    const prioritySlots = this.inventory.getSortedSlots('priority');
    this.ui.hideTooltip();
    this.ui.uiHoverActive = false;

    // 1. İnce Hotbar (araçlar tek gözde | Öncelik sırasına göre 5 eşya)
    this.hotbarGridEl.innerHTML = '';
    const hotbarSlots = this.inventory.getHotbarSlots();
    hotbarSlots.forEach((slot, i) => {
      this.hotbarGridEl.appendChild(this._createSlotElement(slot, i));
    });
    // Kemer her zaman 6 gözlüdür; boş gözler de görünür
    for (let i = hotbarSlots.length; i < 6; i++) {
      const empty = document.createElement('div');
      empty.className = 'inv-slot empty';
      this.hotbarGridEl.appendChild(empty);
    }

    // 2. Kategori Sayı Rozetlerini Güncelle
    const nonPinned = prioritySlots.filter((s) => !s.pinned);
    const keys = (this.worldKeys || []).map(keyId => ({ keyId, name: keyId.split(':')[1] }));
    const counts = { all: nonPinned.length + keys.length, lock: keys.length, block: 0, seed: 0, wearable: 0, profession: 0 };
    for (const s of nonPinned) {
      if (s.sortGroup === SORT_GROUP.LOCKS) counts.lock++;
      else if (s.sortGroup === SORT_GROUP.BLOCKS) counts.block++;
      else if (s.sortGroup === SORT_GROUP.SEEDS) counts.seed++;
      else if (s.sortGroup === SORT_GROUP.COSMETICS) counts.wearable++;
      else if (s.sortGroup === SORT_GROUP.PROFESSION) counts.profession++;
    }
    this.invCatTabsEl.querySelectorAll('.inv-tab-cnt').forEach((badge) => {
      const k = badge.dataset.cnt;
      if (k in counts) badge.textContent = String(counts[k]);
    });

    // 3. Sürgülü Çanta Grid'i
    if (this.invDrawerOpen) {
      if (!this._draggingInvDrawer) this._layoutInventoryDrawer();
      const scrolled = this.invGridEl.scrollTop;
      this.invGridEl.innerHTML = '';
      const q = this.invSearchEl.value.trim().toLowerCase();
      const cat = this.invActiveCat;

      const filtered = prioritySlots.filter((slot) => {
        if (slot.pinned) return false;
        const item = getItem(slot.itemId);
        if (q && !item.name.toLowerCase().includes(q) && !(item.key && item.key.toLowerCase().includes(q))) return false;
        if (cat === 'all') return true;
        if (cat === 'lock') return slot.sortGroup === SORT_GROUP.LOCKS;
        if (cat === 'block') return slot.sortGroup === SORT_GROUP.BLOCKS;
        if (cat === 'seed') return slot.sortGroup === SORT_GROUP.SEEDS;
        if (cat === 'wearable') return slot.sortGroup === SORT_GROUP.COSMETICS;
        if (cat === 'profession') return slot.sortGroup === SORT_GROUP.PROFESSION;
        return true;
      });

      // Araçlar arama/kategori ne olursa olsun ilk üç gözde durur
      const visibleKeys = cat === 'all' || cat === 'lock'
        ? keys.filter(k => (k.name + ' dünya anahtarı key').toLowerCase().includes(q)) : [];
      const shown = [...prioritySlots.filter((s) => s.pinned), ...visibleKeys, ...filtered];
      for (const slot of shown) this.invGridEl.appendChild(this._createSlotElement(slot, -1));
      // Boş slotlar da görünür. Son satırın kalanı henüz alınmamış slotlardır, tıklayınca mağaza açılır
      const owned = this.inventory.pinnedTools.length + this.inventory.maxSlots + keys.length;
      const total = this._invTotalRows() * INV_COLS;
      for (let i = shown.length; i < total; i++) {
        const empty = document.createElement('div');
        empty.className = 'inv-slot empty';
        if (!this.trade?.data && i >= owned && this.inventory.maxSlots < MAX_SLOTS) {
          empty.classList.add('locked');
          empty.title = 'Mağazadan slot al';
          empty.addEventListener('click', () => {
            this.openStore('slots');
          });
        }
        this.invGridEl.appendChild(empty);
      }
      this.invGridEl.scrollTop = scrolled;
      if (this.trade?.data) this.trade.markInventory();
    }

    this._updateSelectedItemHUD();
    this.updateGemsUI();
  }

  _updateSelectedItemHUD() {
    const id = this.inventory.selectedItemId;
    const item = getItem(id);
    const meta = getItemTypeMeta(item);
    const count = this.inventory.getCount(id);
    const isPinned = this.inventory.pinnedTools.includes(id);

    let label = item.name;
    if (id === ITEM_ID.MAGPLANT_REMOTE && this.inventory.linkedMagplant && this.world) {
      const link = this.inventory.linkedMagplant;
      const mag = link.worldName === this.world.name ? this.world.magplants.get(link.tileIndex) : null;
      label += mag && mag.itemId ? ` [${getItem(mag.itemId).name}: ${mag.stock}]` : ' [Bağlı Değil]';
    }
    if (!isPinned) {
      label += this.mod.creativeMode ? ' [∞]' : ` ×${count}`;
    }
    this.selectedLabelEl.textContent = label;

    // Sağ detay panelini güncelle
    const dctx = this.invDetailIcon.getContext('2d');
    dctx.clearRect(0, 0, 32, 32);
    dctx.imageSmoothingEnabled = false;
    const ic = this.atlas.getIconCanvas(id);
    if (ic) dctx.drawImage(ic, 0, 0, ic.width, ic.height, 0, 0, 32, 32);

    this.invDetailName.textContent = item.name;
    const rText = item.rarity > 0 && item.rarity < 999 ? ` • Rarity ${item.rarity}` : '';
    const cText = !isPinned ? ` • ${count} Adet` : '';
    this.invDetailMeta.textContent = `${meta.label}${rText}${cText}`;
    this.invDetailDesc.textContent = item.desc || 'Flixtopia eşyası.';

    // Detay panel aksiyon butonları
    this.btnInvEquip.classList.add('hidden');
    this.btnInvUse.classList.add('hidden');
    this.btnInvConvert.classList.add('hidden');
    this.btnInvConvertDown.classList.add('hidden');
    this.btnInvDrop.disabled = true;
    this.btnInvTrash.disabled = true;
    this.btnInvDrop.title = this.btnInvTrash.title = isPinned ? 'Araçlar atılamaz ve silinemez' : '';

    if (!isPinned && count > 0) {
      this.btnInvDrop.disabled = false;
      this.btnInvTrash.disabled = false;
      if (item.layer === LAYER.WEARABLE) {
        this.btnInvEquip.classList.remove('hidden');
        this.btnInvEquip.textContent = this.inventory.isEquipped(id) ? 'Çıkar' : 'Giy';
      }
      if (item.usable && item.useKind !== 'bio_spray' && item.useKind !== 'fossil_kit') {
        this.btnInvUse.classList.remove('hidden');
        this.btnInvUse.textContent = item.useKind && item.useKind.startsWith('gacha') ? 'Kutuyu Aç' : 'Kullan';
      }
      if (id === ITEM_ID.WORLD_LOCK && count >= 100) {
        this.btnInvConvert.textContent = 'WL → DL';
        this.btnInvConvert.title = '100 WL → 1 DL';
        this.btnInvConvert.classList.remove('hidden');
      } else if (id === ITEM_ID.DIAMOND_LOCK) {
        this.btnInvConvertDown.textContent = 'DL → WL';
        this.btnInvConvertDown.title = '1 DL → 100 WL';
        this.btnInvConvertDown.classList.remove('hidden');
      }
    }
  }

  _doLockConvert(itemId, direction = 'auto') {
    const res = this.inventory.convertLockCurrency(itemId, direction);
    if (!res.ok) {
      this.chat.addSystem(res.message, 'error');
      return;
    }
    const pc = this.player.getCenter();
    this.particles.spawnDiamondBurst(pc.x, pc.y, res.color);
    this.effects.addText(pc.x, pc.y - 24, 'CONVERTED!', res.color, 11);
    this.audio.playConvertLock();
    this.chat.addSystem(res.message, 'success');
    this.refreshInventoryUI();
    this.saveAll();
  }

  _toggleEquipSelected() {
    const id = this.inventory.selectedItemId;
    const res = this.inventory.toggleEquip(id);
    if (res.changed) {
      // Bir item giydikten sonra otomatik Fist (Yumruk)'a geç — direkt vurmaya devam edebil!
      if (res.equipped) {
        this.inventory.selectItem(ITEM_ID.FIST);
      }
      this.audio.playPlace();
      this.chat.addSystem(res.equipped ? `${res.item.name} giyildi!` : `${res.item.name} çıkarıldı.`, 'success');
      this.refreshInventoryUI();
      this.saveAll();
    }
  }


  useItem(itemId) {
    const item = getItem(itemId);
    if (!item || !item.usable) return;
    const isCreative = Boolean(this.mod && this.mod.creativeMode);
    if (!isCreative && this.inventory.getCount(itemId) <= 0) {
      this.chat.addSystem(`${item.name} kalmadı!`, 'error');
      return;
    }

    if (item.useKind === 'gacha_mega' || item.useKind === 'gacha_festival') {
      if (!isCreative) this.inventory.removeItem(itemId, 1);
      this.setInventoryDrawerOpen(false);
      this.refreshInventoryUI();
      this.ui.professions.openGachaCrateModal(item.useKind === 'gacha_festival' ? 'festival_chest' : 'mega_mystery');
      return;
    }

    if (item.useKind === 'buff' && item.buff) {
      if (!isCreative) this.inventory.removeItem(itemId, 1);
      this.buffs.applyBuff(item.buff);
      const pc = this.player.getCenter();
      this.particles.spawnSpliceSparkles(pc.x, pc.y - 6);
      this.effects.addText(pc.x, pc.y - 22, `${item.buff.icon} ${item.buff.name}!`, item.buff.color || '#4ade80', 11);
      this.audio.playConvertLock();
      this.buffs.renderHUD(this.activeBuffBarEl);
      this.refreshInventoryUI();
      this.saveAll();
      this.chat.addSystem(`Buff Aktif: ${item.name} (${item.buff.duration} sn)!`, 'success');
      return;
    }

    if (item.useKind === 'nano_thingy') {
      if (!isCreative) this.inventory.removeItem(itemId, 1);
      this.addGems(2500);
      const pc = this.player.getCenter();
      this.grantXp(350, pc.x, pc.y - 18);
      this.particles.spawnDiamondBurst(pc.x, pc.y, '#22d3ee');
      this.audio.playLevelUp();
      this.refreshInventoryUI();
      this.saveAll();
      this.chat.addSystem('Nano-Thingy kullanıldı: +2.500 Gem & +350 XP!', 'sb');
      return;
    }

    if (item.useKind === 'carnival_ticket') {
      if (!isCreative) this.inventory.removeItem(itemId, 1);
      const rewards = [
        { type: 'gems', amt: 500 },
        { type: 'gems', amt: 1200 },
        { type: 'item', id: ITEM_ID.BUFF_LUCKY_CLOVER, cnt: 1 },
        { type: 'item', id: ITEM_ID.BOX_FESTIVAL_CHEST, cnt: 1 },
        { type: 'item', id: ITEM_ID.RING_PRISM, cnt: 1 },
      ];
      const r = Math.random();
      const win = r < 0.08 ? rewards[4] : r < 0.22 ? rewards[3] : r < 0.48 ? rewards[2] : r < 0.78 ? rewards[1] : rewards[0];
      const pc = this.player.getCenter();
      this.particles.spawnSpliceSparkles(pc.x, pc.y);
      this.audio.playLevelUp();
      if (win.type === 'gems') {
        this.addGems(win.amt);
        this.chat.addSystem(`Carnival Ticket Şans Çarkı: +${win.amt} Gem kazandın!`, 'sb');
      } else {
        this.inventory.addItem(win.id, win.cnt);
        this.chat.addSystem(`Carnival Ticket Büyük Ödül: ${win.cnt}× ${getItem(win.id).name}!`, 'sb');
      }
      this.refreshInventoryUI();
      this.saveAll();
    }
  }

  _handleBioSprayTree(tx, ty) {
    const isCreative = Boolean(this.mod && this.mod.creativeMode);
    if (!isCreative && this.inventory.getCount(ITEM_ID.CHEM_BIO_SPRAY) <= 0) return;
    const res = this.world.applyBioSprayToTree(tx, ty, Date.now());
    if (!res.ok) {
      if (res.reason === 'already_ready') this.chat.addSystem('Bu ağaç zaten hasada hazır!', 'system');
      else this.chat.addSystem('Bio-Growth Spray kullanmak için büyümekte olan bir ağaca tıkla.', 'error');
      return;
    }
    if (!isCreative) this.inventory.removeItem(ITEM_ID.CHEM_BIO_SPRAY, 1);
    const wx = (tx + 0.5) * TILE_SIZE;
    const wy = ty * TILE_SIZE;
    this.particles.spawnColoredSparks(wx, wy + 16, ['#4ade80', '#86efac', '#fef08a'], 12);
    this.effects.addText(wx, wy - 6, res.matured ? '%100 HAZIR!' : `-%50 (${res.remainingSec}s)`, '#4ade80', 11);
    this.audio.playSplice();
    this.refreshInventoryUI();
    this.saveAll();
    this.chat.addSystem(
      res.matured ? 'Bio-Growth Spray ile ağaç anında olgunlaştı!' : `Bio-Growth Spray uygulandı! Kalan süre %50 kısaldı (${res.remainingSec} sn).`,
      'success'
    );
  }

  _handleFossilKitRock(tx, ty) {
    const fgId = this.world.getFG(tx, ty);
    if (fgId !== ITEM_ID.ROCK && fgId !== ITEM_ID.DARK_STONE && fgId !== ITEM_ID.BASALT && fgId !== ITEM_ID.MOSSY_STONE) {
      this.chat.addSystem('Excavator Fossil Kit yalnızca Rock / Dark Stone / Basalt bloklarında kullanılır!', 'error');
      return;
    }
    const isCreative = Boolean(this.mod && this.mod.creativeMode);
    if (!isCreative && this.inventory.getCount(ITEM_ID.TOOL_FOSSIL_KIT) <= 0) return;
    if (!isCreative) this.inventory.removeItem(ITEM_ID.TOOL_FOSSIL_KIT, 1);
    this.world.setFG(tx, ty, ITEM_ID.AIR);
    const wx = (tx + 0.5) * TILE_SIZE;
    const wy = (ty + 0.5) * TILE_SIZE;
    this.inventory.addItem(ITEM_ID.FOSSIL_POLISHED, 1);
    this.particles.spawnDiamondBurst(wx, wy, '#fde047');
    this.effects.addText(wx, wy - 14, 'DRAGON FOSSIL!', '#fef08a', 11);
    this.audio.playLevelUp();
    this.grantXp(60, wx, wy - 26);
    this.refreshInventoryUI();
    this.saveAll();
    this.chat.addSystem('Kusursuz kazı! Polished Dragon Fossil çıkardın (+60 XP)!', 'sb');
  }

  /** Önündeki kareye eşya bırakılamıyorsa nedenini söyler. */
  _dropBlocked() {
    const c = this.player.getCenter();
    const { tx, ty } = this.world.dropTile(c.x, c.y, this.player.facing);
    const reason = this.world.dropError(tx, ty);
    if (!reason) return false;
    this.chat.addSystem(reason === 'shut' ? 'Sandığın kapağı kapalı, önce vurup aç.' : 'Önün dolu, buraya eşya bırakamazsın.', 'error');
    this.effects.addText(c.x, c.y - 30, reason === 'shut' ? 'Kapak kapalı' : 'Önün dolu', '#ff9384', 10);
    return true;
  }

  _openQtyModal(mode) {
    const id = this.inventory.selectedItemId;
    const count = this.inventory.getCount(id);
    if (!Number.isFinite(count) || count <= 0) return;
    if (mode === 'drop' && this._dropBlocked()) return;

    const item = getItem(id);
    this.qtyMode = mode;
    this.qtyModalTitle.textContent = mode === 'drop' ? 'Yere Eşya At (Drop)' : 'Eşya Sil (Trash)';
    this.qtyModalDesc.textContent = `${item.name} (Mevcut: ${count} adet)`;
    this.qtyModalInput.min = '1';
    this.qtyModalInput.max = String(count);
    this.qtyModalInput.value = String(count);
    this.qtyModal.classList.remove('hidden');
    this.syncInputLock();
    setTimeout(() => {
      this.qtyModalInput.focus();
      this.qtyModalInput.select();
    }, 30);
  }

  _confirmQtyModal() {
    const id = this.inventory.selectedItemId;
    const maxCount = this.inventory.getCount(id);
    const val = Math.max(1, Math.min(maxCount, parseInt(this.qtyModalInput.value, 10) || 1));
    const item = getItem(id);

    // Pencere açıkken önüne blok konmuş olabilir
    if (this.qtyMode === 'drop' && this._dropBlocked()) {
      this.qtyModal.classList.add('hidden');
      this.syncInputLock();
      return;
    }
    if (this.qtyMode === 'drop' && this.online) {
      if (!this.net.connected || !this.net.sync.ready || !this.net.sync.sharedDrops || this.dropping) {
        this.chat.addSystem('Eşya bırakmak için güncel sunucu bağlantısını bekle.', 'error');
        return;
      }
      if (!maxCount || !this.auth.sessionToken) return;
      this.dropping = true;
      const inventory = this.inventory;
      const before = inventory.serialize().items;
      const count = inventory.removeItem(id, val);
      this.qtyModal.classList.add('hidden');
      this.syncInputLock();
      this.refreshInventoryUI();
      this.net.send({ type: 'state', state: this.net._buildLocalState() });
      this.saveAll(true, { worldName: this.world.name, itemId: id, count }, before).then(res => {
        this.dropping = false;
        if (inventory !== this.inventory) return;
        if (res?.data?.dropped) {
          this.audio.playPlace();
          this.chat.addSystem(count + 'x ' + item.name + ' yere bırakıldı.', 'system');
        } else {
          inventory.addItem(id, count);
          this.refreshInventoryUI();
          this.chat.addSystem('Eşya bırakılamadı.', 'error');
        }
        this.saveAll();
      });
      return;
    }

    const removed = this.inventory.removeItem(id, val);
    if (removed > 0) {
      if (this.qtyMode === 'drop') {
        const pc = this.player.getCenter();
        this.world.spawnItemDrop(id, removed, pc.x + this.player.facing * TILE_SIZE, pc.y, this.player.facing);
        this.audio.playPlace();
        this.chat.addSystem(`${removed}x ${item.name} yere bırakıldı.`, 'system');
      } else {
        this.audio.playBreak();
        this.chat.addSystem(`${removed}x ${item.name} çöpe atıldı (Trash).`, 'system');
      }
      this.refreshInventoryUI();
      this.saveAll();
    }
    this.qtyModal.classList.add('hidden');
    this.syncInputLock();
  }

  // ================== STORE UI ==================
  openStore(tab) {
    this.pauseModal.classList.add('hidden');
    this.setInventoryDrawerOpen(false);
    this.updateGemsUI();
    this.store.open(tab);
  }

  _storePrice(entry) {
    return entry.slots ? slotPrice(this.inventory.maxSlots) : entry.price;
  }

  _buyStoreItem(entry) {
    // Bırakma sürerken kayıt atlanır; sunucu yeni Gem'i görmeden bedel düşmesin
    if (this.dropping) {
      this._storeNotice('Eşya bırakılıyor, birazdan tekrar dene.');
      return;
    }
    const price = this._storePrice(entry);
    const inv = this.inventory;
    const newTypes = new Set((entry.rewards || []).map((r) => r.itemId).filter((id) => inv.getCount(id) <= 0));
    // Çantaya sığmayan eşyanın bedeli alınmaz
    if (inv.items.length + newTypes.size > inv.maxSlots && newTypes.size
      || (entry.rewards || []).some((r) => inv.getCount(r.itemId) + r.count > MAX_STACK)) {
      this._storeNotice(newTypes.size ? 'Çantan dolu! Çanta sekmesinden slot al ya da yer aç.' : 'Bu eşyadan daha fazla taşıyamazsın.');
      return;
    }
    if (entry.slots && inv.maxSlots >= MAX_SLOTS) return;
    if (entry.currency === 'tokens') {
      if (this.progression.growtokens < price) {
        this._storeNotice(`Yetersiz Growtoken! (${price} Growtoken gerekli)`);
        return;
      }
      this.saveAll(true); // yeni kazanılan Gem sunucuda görünsün, yoksa bedeli ödenmemiş sayar
      this.progression.growtokens -= price;
    } else {
      if (this.gems < price) {
        this._storeNotice(`Yetersiz Gem! ${entry.name} için ${price.toLocaleString('tr-TR')} Gem gerekli.`);
        return;
      }
      this.saveAll(true); // yeni kazanılan Gem sunucuda görünsün, yoksa bedeli ödenmemiş sayar
      this.gems -= price;
    }

    if (entry.slots) inv.expandSlots();
    for (const r of entry.rewards || []) inv.addItem(r.itemId, r.count);
    this.audio.playBuy();
    this.updateGemsUI();
    this.refreshInventoryUI();
    this.saveAll(true); // kilit hemen koyulabilir; sunucu bedelini önceden görmeli
    this.chat.addSystem(
      `Satın alındı: ${entry.name} (-${price} ${entry.currency === 'tokens' ? 'Growtoken' : 'Gem'})`,
      'success'
    );
    this.store.render(); // yeni slot sayısı, fiyat ve yetmeyen ürünler
    this.store.note(`Satın alındı: ${entry.name}`, true);
  }

  /** Sohbet varsayılan olarak gizli olduğu için mağaza uyarısı pencerenin içinde de görünür. */
  _storeNotice(text) {
    this.chat.addSystem(text, 'error');
    this.store.note(text);
  }

  /** Kilit kırılabilir mi? Envanterde aynısı ya da boş slot yoksa kırılmaz ve oyuncu uyarılır. */
  canTakeLock(item, x, y) {
    if (this.inventory.canFit(item.id, 1)) {
      if (this.online) this.net.sync.flush(); // yeni konan kilit, kırılmadan önce sunucuya kaydolsun
      return true;
    }
    const now = performance.now();
    if (now - (this._lockFullAt || -3000) >= 3000) {
      this._lockFullAt = now;
      const full = this.inventory.getCount(item.id) > 0;
      this.effects.addText(x, y - 20, full ? 'Daha fazla taşıyamazsın!' : 'Çanta dolu!', '#f87171', 11);
      this.chat.addSystem(full ? `Daha fazla ${item.name} taşıyamazsın, bu yüzden kilit kırılmaz.` : 'Kilidi kırmak için envanterinde boş slot olmalı.', 'error');
    }
    return false;
  }

  /** Kırılan kilidi ya da sunucunun koydurmadığı (rejected) eşyayı doğrudan envantere koyar. */
  returnLock(itemId, rejected = false) {
    if (rejected) this.chat.addSystem(`${getItem(itemId).name} koyulamadı, çantana geri geldi.`, 'error');
    this.inventory.addItem(itemId, 1, true);
    this.inventory.touchHotbar(itemId);
    this.audio.playItemPickup();
    this.effects.addText(this.player.getCenter().x, this.player.y - 12, `+1 ${getItem(itemId).name}`, '#facc15', 10);
    this.refreshInventoryUI();
    this.saveAll();
  }

  /** Boş slot olmadığı için alınamayan eşyada, en çok 3 saniyede bir uyarır. */
  noticeBagFull(itemId) {
    const now = performance.now();
    if (this.inventory.getCount(itemId) > 0 || now - (this._bagFullAt || -3000) < 3000) return;
    this._bagFullAt = now;
    this.effects.addText(this.player.getCenter().x, this.player.y - 12, 'Çanta dolu!', '#f87171', 11);
  }

  // ================== CHAT & SB UI ==================
  renderChatLog() {
    if (!this.chatOpen) return; // açılınca çizilir
    this.chatMessagesEl.innerHTML = '';
    const worldLock = this.world?.getWorldOwnerLock();
    const { displayName, look } = this.player;
    this.chatInputPrefix.style.cssText = nameCss(look) || `color:${worldNameColor(worldLock, displayName)}`;
    for (const m of this.chat.messages) {
      const div = document.createElement('div');
      div.className = `chat-line ${m.type}`;
      if (m.type === 'mod' || m.type === 'remote') {
        const who = document.createElement('span');
        who.style.cssText = nameCss(m.look) || `color:${worldNameColor(worldLock, m.sender)}`;
        who.textContent = `${m.sender}:`;
        div.append(who, ` ${m.text}`);
      } else {
        div.textContent = m.text;
      }
      this.chatMessagesEl.appendChild(div);
    }
  }

  /** Sohbet kapalıyken gelen mesaj, düğmede ve sekmede nokta yakar. */
  markChatUnread() {
    if (!this.chatOpen) document.body.classList.add('chat-unread');
  }

  updateSBBannerUI() {
    if (!this.chat.sbBanner) {
      this.sbBannerEl.classList.add('hidden');
      this.sbBannerEl.classList.remove('ban-style');
      return;
    }
    const b = this.chat.sbBanner;
    this.sbTagEl.textContent = b.tag || 'SB';
    this.sbFromEl.textContent = b.from || '';
    this.sbTextEl.textContent = b.text;
    this.sbBannerEl.classList.toggle('ban-style', b.style === 'ban');
    this.sbBannerEl.classList.remove('hidden');
  }

  /** Paneli indirir; yazı kutusuna geçmez, oyuncu yürümeye devam edebilir. */
  openChat() {
    if (this.inWorldMenu) return;
    this.chatOpen = true;
    this.chatSheetEl.classList.add('open');
    const height = this.chatHeight ?? Math.max(CHAT_MIN_H, Math.min(320, Math.round(this.viewH / 2) - 244));
    this._setChatHeight(height);
    document.body.classList.remove('chat-unread');
    this.renderChatLog();
    this.chatLogPanel.scrollTop = 0; // column-reverse: 0 en yeni mesajdır
  }

  /** --chat-space: açık sohbetin kapladığı yükseklik; açık pencere bu kadar aşağı iner (style.css .win-chat). */
  _setChatHeight(px) {
    this.chatDrawerEl.style.height = `${px}px`;
    document.documentElement.style.setProperty('--chat-space', px ? `min(${px + 29}px, 60vh + 29px)` : '0px');
  }

  openChatInput(prefill = '') {
    if (this.inWorldMenu || (this.input.modalBlocked && !this.input.talkBehind)) return;
    this.openChat();
    if (prefill) this.chatInput.value = prefill;
    this.chatInput.focus({ preventScroll: true });
  }

  /** Bir tuşa basıldı: sohbette kafadan harf fışkırır, özel mesajda telefon tıklar. ch: ben ya da başka oyuncu. */
  typeKey(ch) {
    if (ch.dying) return;
    if (ch.anim.typing === 1) this.particles.spawnTypeLetter(ch);
    if (ch.anim.typing !== 2) return;
    ch.anim.tap();
    const far = ch === this.player ? 0 : Math.hypot(ch.x - this.player.x, ch.y - this.player.y) / (TILE_SIZE * 12);
    if (far < 1) this.audio.playPhoneTap(ch === this.player ? 1 : 0.6 * (1 - far));
  }

  closeChat() {
    this.chatOpen = false;
    this.chatSheetEl.classList.remove('open');
    this._setChatHeight(0);
    this.chatInput.blur();
  }

  /** Boş Enter ve komutlar odağı oyuna verir. Mesajdan sonra yazmaya devam edilir. */
  _sendChatInput() {
    const val = this.chatInput.value.trim();
    this.chatInput.value = '';
    if (!val) return this.chatInput.blur();
    this.chat.handleInput(val);
    this.chatLogPanel.scrollTop = 0;
    if (val.startsWith('/')) this.chatInput.blur();
  }

  /** Alttaki sekme yalnız tutup çekince çalışır (envanterin tersi yönde), tıklama bir şey yapmaz. */
  _setupChatDrawer() {
    const tab = document.getElementById('btn-chat-tab');
    let drag = null;
    tab.addEventListener('mousedown', (e) => e.preventDefault()); // odağı alma
    tab.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 || this.inWorldMenu) return;
      tab.setPointerCapture(e.pointerId);
      drag = { y: e.clientY, from: this.chatOpen ? this.chatDrawerEl.offsetHeight : 0, h: 0, moved: false };
    });
    tab.addEventListener('pointermove', (e) => {
      if (!drag) return;
      const dy = e.clientY - drag.y;
      if (!drag.moved) {
        if (Math.abs(dy) < 4) return;
        drag.moved = true;
        this.openChat();
        this.chatSheetEl.classList.add('dragging');
      }
      drag.h = Math.max(0, Math.min(window.innerHeight * 0.6, drag.from + dy));
      this._setChatHeight(Math.round(drag.h));
    });
    const end = () => {
      if (!drag) return;
      const { moved, h } = drag;
      drag = null;
      this.chatSheetEl.classList.remove('dragging');
      if (!moved) return; // tıklama açıp kapatmaz
      if (h < 65) return this.closeChat();
      this.chatHeight = Math.max(CHAT_MIN_H, Math.round(h));
      this.openChat();
    };
    tab.addEventListener('pointerup', end);
    tab.addEventListener('pointercancel', end);
  }

  // ================== MOD MENÜSÜ ==================
  /** Mod ayarı değişince menüyü, adı, rozetleri ve Gem sayacını tazeler. */
  syncModUI() {
    this.modMenu.sync();
    this._applyPlayerIdentity();
    this.btnEvent.classList.toggle('event-active', this.mod.activeEvent !== 'normal');

    this.updateGemsUI();
    this._updateSelectedItemHUD();
    this._renderActiveModChips();
  }

  /** Açık pencerede tekerlek: altında kaydırılacak liste varsa listeyi, yoksa haritayı büyütüp küçültür. */
  _bindWindowZoom() {
    for (const modal of this.blockingModals) {
      if (!modal || this.quietModals.has(modal)) continue;
      modal.addEventListener('wheel', (e) => {
        for (let el = e.target; el && el !== modal; el = el.parentElement) {
          if (el.scrollHeight > el.clientHeight && /auto|scroll/.test(getComputedStyle(el).overflowY)) return;
        }
        e.preventDefault();
        this.input.onZoomWheel(e.deltaY);
      }, { passive: false });
    }
  }

  // ================== EVENT BAĞLANTILARI ==================
  _bindUI() {
    // Scroll Kamera Zoom & Middle Click / 0 Reset
    this.input.onZoomWheel = (deltaY) => {
      if (this.inWorldMenu) return;
      this.camera.adjustZoom(deltaY);
      this._updateZoomIndicator();
    };
    this.input.onZoomReset = () => {
      if (this.inWorldMenu) return;
      this.camera.resetZoom();
      this._updateZoomIndicator();
    };

    this._bindWindowZoom();

    // Tab: Yumruk/Anahtar, 1-6: kemer, I: envanter çekmecesi
    this.input.onToolKey = () => {
      if (!this.isAuthenticated || this.inWorldMenu) return;
      this.inventory.toggleToolByKey();
      this.refreshInventoryUI();
    };
    this.input.onNumberSlot = (idx) => {
      if (this.inWorldMenu) return;
      // 1 araç gözü, 2–6 kemerde görünen eşyalar
      const slot = idx > 0 ? this.inventory.getHotbarSlots()[idx] : null;
      if (idx === 0) this.inventory.toggleToolByKey();
      else if (slot) this.inventory.selectItem(slot.itemId);
      else return;
      this.refreshInventoryUI();
    };
    this.input.onToggleInventory = () => {
      if (!this.isAuthenticated || this.inWorldMenu || this.trade?.data) return;
      this.setInventoryDrawerOpen(!this.invDrawerOpen);
    };

    this.input.onEnterKey = () => {
      this.openChatInput();
    };
    this.input.onModMenuKey = () => { if (this.isAuthenticated) this.modMenu.toggle(); };

    // ESC: Önce en üstteki açık pencereyi kapat, yoksa Oyun Menüsü
    this.input.onEscapeKey = () => {
      if (!this.isAuthenticated) return;
      if (this.trade?.amount?.open) {
        this.trade._dismiss();
        return;
      }
      // Pencerenin yanında sohbet açıksa önce o kapanır, takas yanlışlıkla iptal olmasın
      if (this.chatOpen && this.input.talkBehind) {
        this.closeChat();
        return;
      }
      const closable = [
        this.qtyModal,
        this.onlineModal,
        document.getElementById('event-modal'),
        document.getElementById('guide-modal'),
        document.getElementById('wrench-modal'),
        document.getElementById('trade-modal'),
        document.getElementById('profile-modal'),
        document.getElementById('growpedia-modal'),
        document.getElementById('quest-modal'),
        document.getElementById('inspect-modal'),
        document.getElementById('player-modal'),
        this.storeModal,
      ];
      for (const m of closable) {
        if (m && !m.classList.contains('hidden')) {
          this.ui.closeModal(m);
          return;
        }
      }
      if (this.chatOpen) {
        this.closeChat();
        return;
      }
      if (this.invDrawerOpen) {
        this.setInventoryDrawerOpen(false);
        return;
      }
      if (this.modMenu.isOpen) {
        this.modMenu.close();
        return;
      }
      if (this.inWorldMenu) return;
      this.pauseModal.classList.toggle('hidden');
      this.syncInputLock();
    };

    document.querySelectorAll('[data-close]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const target = document.getElementById(btn.dataset.close);
        if (target) this.ui.closeModal(target);
      });
    });

    // Sol Üst Durum Kapsülü & Chat Kontrolleri
    this.hudGemBox.addEventListener('click', () => this.openStore());
    this.hudXpBox.addEventListener('click', () => this.ui.openProfileModal());
    document.getElementById('btn-inv-profile').addEventListener('click', () => this.ui.openProfileModal());
    this._setupChatDrawer();

    // Sağ Üst Minimal İkon Çubuğu
    this.btnOnline.addEventListener('click', () => this.players.open());
    this.btnVoiceQuick.addEventListener('click', async () => {
      if (!this.voice.enabled) {
        await this.voice.enable();
      } else {
        this.voice.toggleMute();
      }
    });
    this.btnVoiceEnable.addEventListener('click', async () => {
      if (this.voice.enabled) this.voice.disable();
      else await this.voice.enable();
    });
    this.btnVoiceMute.addEventListener('click', () => this.voice.toggleMute());
    this.chkVoicePtt.addEventListener('change', () => this.voice.setPushToTalk(this.chkVoicePtt.checked));
    this.chkVoiceProx.addEventListener('change', () => {
      this.voice.proximityEnabled = this.chkVoiceProx.checked;
    });
    this.chkVoiceTest.addEventListener('change', () => this.voice.setLoopbackTest(this.chkVoiceTest.checked));
    this.rngVoiceVol.addEventListener('input', () => {
      const pct = parseInt(this.rngVoiceVol.value, 10) || 0;
      this.valVoiceVol.textContent = `${pct}%`;
      this.voice.speakerVolume = pct / 100;
    });
    this.btnStore.addEventListener('click', () => this.openStore());
    this.btnGrowpedia.addEventListener('click', () => this.ui.openGrowpediaModal());
    this.btnQuests.addEventListener('click', () => this.ui.openQuestModal());
    this.btnEvent.addEventListener('click', () => this.ui.openEventModal());
    this.btnMod.addEventListener('click', () => this.modMenu.toggle());
    this.btnMenu.addEventListener('click', () => {
      this.pauseModal.classList.toggle('hidden');
      this.syncInputLock();
    });

    // Chat Input
    this.btnChatSend.addEventListener('mousedown', (e) => e.preventDefault());
    this.btnChatSend.addEventListener('click', () => this._sendChatInput());
    this.chatInput.addEventListener('keydown', (e) => {
      if (e.key !== 'Enter' && e.key !== 'Escape') return;
      e.preventDefault();
      e.stopPropagation(); // Input.js aynı tuşla sohbeti yeniden açmasın
      if (e.repeat || e.isComposing) return;
      if (e.key === 'Enter') this._sendChatInput();
      else this.closeChat();
    });
    this.chatInput.addEventListener('focus', () => this.input.clearAll());
    this.chatInput.addEventListener('input', (e) => {
      const { anim } = this.player;
      anim.setTyping(typingMode(this.chatInput.value));
      if (!anim.typing || (anim.typing === 1 && e.inputType?.startsWith('delete'))) return;
      this.player.typed = (this.player.typed + 1) % 256;
      this.typeKey(this.player);
    });

    // Sürgülü Envanter & Tek Tıkla Temizleme Olayları
    this.btnInvClearAll.addEventListener('click', () => this.clearInventoryOneClick());
    this.btnInvUndoClear.addEventListener('click', () => this.undoClearInventory());
    this.invSearchEl.addEventListener('input', () => this.refreshInventoryUI());
    this.invSearchEl.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === 'Escape') {
        e.preventDefault();
        this.invSearchEl.blur();
      }
    });
    this.invCatTabsEl.querySelectorAll('.pill-tab').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.invActiveCat = btn.dataset.invCat;
        this.invCatTabsEl.querySelectorAll('.pill-tab').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        this.refreshInventoryUI();
      });
    });

    this.btnInvEquip.addEventListener('click', () => this._toggleEquipSelected());
    this.btnInvUse.addEventListener('click', () => this.useItem(this.inventory.selectedItemId));
    this.btnInvConvert.addEventListener('click', () => this._doLockConvert(this.inventory.selectedItemId, 'up'));
    this.btnInvConvertDown.addEventListener('click', () => this._doLockConvert(this.inventory.selectedItemId, 'down'));
    this.btnInvDrop.addEventListener('click', () => this._openQtyModal('drop'));
    this.btnInvTrash.addEventListener('click', () => this._openQtyModal('trash'));
    this.btnInvInfo.addEventListener('click', () => {
      const id = this.inventory.selectedItemId;
      if (!isTool(id)) {
        this.setInventoryDrawerOpen(false);
        this.ui.openGrowpediaModal(isSeedId(id) ? id - 1000 : id);
      } else {
        const it = getItem(id);
        this.chat.addSystem(`[Bilgi] ${it.name}: ${it.desc}`, 'system');
      }
    });

    this.btnQtyConfirm.addEventListener('click', () => this._confirmQtyModal());
    this.qtyModalInput.addEventListener('keydown', (e) => { if (e.key === 'Enter') this._confirmQtyModal(); });

    // Pause Menu
    this.btnMenuResume.addEventListener('click', () => {
      this.pauseModal.classList.add('hidden');
      this.syncInputLock();
    });
    this.btnMenuRespawn.addEventListener('click', () => {
      this.pauseModal.classList.add('hidden');
      this.syncInputLock();
      this.killPlayer();
    });
    this.btnMenuMute.addEventListener('click', () => {
      this.audio.muted = !this.audio.muted;
      this.btnMenuMute.replaceChildren(hudIcon(this.audio.muted ? 'sound-off' : 'sound'), this.audio.muted ? 'Ses: Kapalı' : 'Ses: Açık');
    });
    this.btnMenuGuide.addEventListener('click', () => {
      this.pauseModal.classList.add('hidden');
      this.ui.openGuideModal();
    });
    this.btnMenuExit.addEventListener('click', () => this.exitToWorldSelect());
    this.btnMenuLogout.addEventListener('click', () => this.logoutAccount());

  }

  _updateZoomIndicator() {
    const visible = this.camera.zoomIndicatorTimer > 0;
    if (visible !== this._lastZoomVisible) {
      this._lastZoomVisible = visible;
      this.zoomIndicatorEl.classList.toggle('hidden', !visible);
    }
    if (visible) {
      const txt = `${this.camera.targetZoom.toFixed(2).replace(/\.00$/, '.0')}x`;
      if (txt !== this._lastZoomText) {
        this._lastZoomText = txt;
        this.zoomIndicatorEl.textContent = txt;
      }
      const op = Math.min(1, this.camera.zoomIndicatorTimer / 0.4).toFixed(2);
      if (op !== this._lastZoomOpacity) {
        this._lastZoomOpacity = op;
        this.zoomIndicatorEl.style.opacity = op;
      }
    }
  }

  _handleResize() {
    this.viewW = window.innerWidth;
    this.viewH = window.innerHeight;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (this.camera) this.camera.dpr = this.dpr;
    this.canvas.width = Math.floor(this.viewW * this.dpr);
    this.canvas.height = Math.floor(this.viewH * this.dpr);
    this.canvas.style.width = `${this.viewW}px`;
    this.canvas.style.height = `${this.viewH}px`;
  }

  _onPickupDrop(drop) {
    if (drop.type === 'gem') {
      this.gems += drop.gemValue;
      this.updateGemsUI();
      this.audio.playGemPickup(drop.gemValue);
      const colors = { 1: '#facc15', 5: '#38bdf8', 10: '#ef4444', 50: '#22c55e', 100: '#a855f7' };
      const gem = this.atlas.getDropGem(drop.gemValue);
      this.effects.addPickup(gem, gem.width, drop.x, drop.y, this.player, () => {
        const at = this.player.getCenter();
        this.particles.spawnGemSpark(at.x, at.y, colors[drop.gemValue] || '#facc15');
      });
      if (drop.gemValue >= 5) {
        const pc = this.player.getCenter();
        this.effects.addText(pc.x, this.player.y - 12, `+${drop.gemValue} Gem`, colors[drop.gemValue] || '#fef08a', 10);
      }
      return true;
    }

    const added = this.inventory.addItem(drop.itemId, drop.count);
    if (added <= 0) {
      this.noticeBagFull(drop.itemId);
      return false;
    }
    drop.count -= added;
    this.effects.addPickup(this.atlas.getIconCanvas(drop.itemId), 14, drop.x, drop.y, this.player);
    this.inventory.touchHotbar(drop.itemId);
    this.audio.playItemPickup();
    this.refreshInventoryUI();
    return drop.count <= 0;
  }

  _handleParkourFlag(type, tx, ty) {
    const cx = (tx + 0.5) * TILE_SIZE;
    const cy = ty * TILE_SIZE;

    if (type === 'checkpoint') {
      const cur = this.progression.activeCheckpoint;
      if (!cur || cur.worldName !== this.world.name || cur.tx !== tx || cur.ty !== ty) {
        this.progression.activeCheckpoint = { worldName: this.world.name, tx, ty };
        this.audio.playCheckpoint();
        this.particles.spawnSpliceSparkles(cx, cy + 12);
        this.effects.addText(cx, cy - 8, 'CHECKPOINT!', '#4ade80', 11);
        this.chat.addSystem(`Checkpoint aktif edildi! (${tx}, ${ty})`, 'success');
      }
    } else if (type === 'start') {
      if (!this.progression.parkourActive) {
        this.progression.startParkour();
        this.audio.playCheckpoint();
        this.effects.addText(cx, cy - 8, 'BAŞLADI!', '#38bdf8', 11);
        this._updateParkourHUD();
      }
    } else if (type === 'finish') {
      const res = this.progression.finishParkour(this.world.name);
      if (res) {
        this.audio.playLevelUp();
        this.particles.spawnDiamondBurst(cx, cy + 12, '#facc15');
        this.effects.addText(cx, cy - 10, res.isNewBest ? 'YENİ REKOR!' : 'BİTİŞ!', '#fde047', 12);
        this.grantXp(100, cx, cy - 24);
        this.addGems(200);
        this.chat.addSystem(
          `Parkur tamamlandı! Süre: ${ProgressionSystem.formatMs(res.elapsed)}${res.isNewBest ? ' (YENİ REKOR!)' : ''} (+200 Gem)`,
          'sb'
        );
        this.saveAll();
        this._updateParkourHUD();
      }
    }
  }


  /** Hava makinesi açılır ya da kapanır. */
  switchWeather(def, tx, ty) {
    if (!this.canManage(tx, ty)) return;
    const done = this.world.switchWeather(def.weatherType, (lock) => this.ownsLock(lock));
    if (done === 'lock') {
      this.chat.addSystem('Bu dünyanın havası kilit ayarından seçilmiş. Onu yalnız kilidin sahibi değiştirebilir.', 'error');
      return;
    }
    if (!done) return;
    const wx = (tx + 0.5) * TILE_SIZE;
    this.particles.spawnSpliceSparkles(wx, ty * TILE_SIZE + 12);
    this.effects.addText(wx, ty * TILE_SIZE - 8, WEATHER_NAMES[this.world.sky], '#fef08a', 11);
    this.audio.playLock();
    this.net.sync.flush();
    this.saveAll();
  }

  _handleInteractivePunch(machineType, tx, ty, idx) {
    const wx = (tx + 0.5) * TILE_SIZE;
    const wy = ty * TILE_SIZE;

    if (machineType === 'biolab') {
      const chems = this.world.collectBioLabChems(idx);
      if (chems.length > 0) {
        for (const cid of chems) this.inventory.addItem(cid, 1);
        this.audio.playSplice();
        this.particles.spawnColoredSparks(wx, wy + 12, ['#4ade80', '#22d3ee', '#a855f7'], 10);
        this.effects.addText(wx, wy - 8, `+${chems.length} Kimyasal`, '#4ade80', 11);
        this.refreshInventoryUI();
        this.saveAll();
        this.chat.addSystem(`Bio-Lab Station'dan ${chems.length} kimyasal hasat edildi!`, 'success');
      }
      return;
    }

    if (machineType === 'atm') {
      const amt = this.world.collectAtmGems(idx);
      if (amt > 0) {
        this.addGems(amt);
        this.audio.playGemPickup(100);
        this.particles.spawnDiamondBurst(wx, wy + 12, '#4ade80');
        this.effects.addText(wx, wy - 8, `+${amt} Gem (ATM)`, '#4ade80', 11);
        this.world.recordSecurityEvent(`${this.player.displayName} ATM'den +${amt} Gem hasat etti.`);
        this.chat.addSystem(`ATM Machine'den +${amt} Gem toplandı!`, 'success');
        this.saveAll();
      }
      return;
    }

    if (machineType === 'dice') {
      const val = 1 + Math.floor(Math.random() * 6);
      this.world.diceStates.set(idx, { value: val, spinTimer: 0.75 });
      this.audio.playDiceRoll();
      this.particles.spawnPunchSparks(wx, wy + 16, false);
      this.effects.addText(wx, wy - 6, `${val}`, '#fef08a', 12);
      this.chat.addSystem(`[${this.player.displayName} zar attı: ${val}!]`, 'sb');
      return;
    }

    if (machineType === 'roulette') {
      const num = Math.floor(Math.random() * 37);
      const col = num === 0 ? 'Yeşil' : num % 2 === 0 ? 'Siyah' : 'Kırmızı';
      const hex = num === 0 ? '#4ade80' : num % 2 === 0 ? '#cbd5e1' : '#f87171';
      this.world.rouletteStates.set(idx, { value: num, color: col, spinTimer: 0.9 });
      this.audio.playDiceRoll();
      this.particles.spawnSpliceSparkles(wx, wy + 16);
      this.effects.addText(wx, wy - 6, `${num} (${col})`, hex, 11);
      this.chat.addSystem(`[${this.player.displayName} rulet çevirdi: ${num} ${col}!]`, 'sb');
      return;
    }

    if (machineType === 'note_block') {
      const nb = this.world.noteBlocks.get(idx) || { pitch: 'C4', inst: 'piano' };
      this.audio.playNote(nb.pitch, nb.inst);
      this.effects.addText(wx, wy - 6, `${nb.pitch}`, '#c084fc', 12);
      this.particles.spawnGemSpark(wx, wy + 10, '#c084fc');
      return;
    }

    if (machineType === 'boombox') {
      const notes = ['C4', 'E4', 'G4', 'C5'];
      const pick = notes[Math.floor(Math.random() * notes.length)];
      this.audio.playNote(pick, '8bit');
      this.effects.addText(wx, wy - 8, '', '#ec4899', 12);
      this.particles.spawnGemSpark(wx, wy + 10, '#ec4899');
      return;
    }

    if (machineType === 'magical_bell') {
      const notes = ['C5', 'G4', 'A4', 'E4'];
      this.audio.playNote(notes[Math.floor(Math.random() * notes.length)], 'piano');
      this.effects.addText(wx, wy - 8, 'Çın!', '#fef08a', 11);
      this.particles.spawnGemSpark(wx, wy + 12, '#fde047');
      return;
    }

    if (machineType === 'portcullis') {
      if (this.world.openPortcullises.has(idx)) this.world.openPortcullises.delete(idx);
      else this.world.openPortcullises.add(idx);
      const isOpen = this.world.openPortcullises.has(idx);
      this.audio.playLock();
      this.effects.addText(wx, wy - 6, isOpen ? 'AÇIK' : 'KAPALI', isOpen ? '#4ade80' : '#f87171', 10);
      this.saveAll();
      return;
    }

    if (machineType === 'television') {
      const nextCh = ((this.world.tvChannels.get(idx) || 0) + 1) % 3;
      this.world.tvChannels.set(idx, nextCh);
      const chNames = ['Kanal 1: Renkli Yayın', 'Kanal 2: Uzay Oyunu', 'Kanal 3: Neon Müzik'];
      this.audio.playPlace();
      this.effects.addText(wx, wy - 6, `CH ${nextCh + 1}`, '#38bdf8', 10);
      this.chat.addSystem(`Retro Television → ${chNames[nextCh]}`, 'system');
      this.saveAll();
      return;
    }

    if (machineType === 'logic_switch') {
      const sw = this.world.switches.get(idx) || { on: false };
      sw.on = !sw.on;
      this.world.switches.set(idx, sw);
      this.audio.playPlace();
      this.effects.addText(wx, wy - 6, sw.on ? 'ON' : 'OFF', sw.on ? '#4ade80' : '#f87171', 10);
      this.saveAll();
    }
  }

  _handleHammer(tx, ty) {
    const result = hammerTile(this.world, tx, ty);
    this.audio.playPunch(!result);
    if (!result) return;
    const wx = (tx + 0.5) * TILE_SIZE;
    const wy = (ty + 0.5) * TILE_SIZE;
    const text = { dirt: 'Düz toprak', grass: 'Çimli toprak', snow: 'Karlı toprak', split: 'Ayrıldı', join: 'Birleşir' }[result];
    this.effects.addText(wx, wy - 22, text, '#fde68a', 10);
    this.particles.spawnPunchPuffs(wx, wy);
    this.net.sync.flush();
    this.saveAll();
  }

  _fixedUpdate(dt) {
    this.simTimeSec += dt;
    this.chat.update(dt);

    if (this.inWorldMenu || !this.isAuthenticated) {
      this.parallax.update(dt);
      if (this.isAuthenticated) this.worldMenu.update(dt);
      this.input.endFixedTick();
      return;
    }

    if (this.player.dying) this._updateDeath(dt);
    this.world.setWalker(this.player, this.player.accountName, this.isMod);
    this.player.update(dt, {
      world: this.world,
      input: this.input,
      physics: this.physics,
      camera: this.camera,
      viewW: this.viewW,
      viewH: this.viewH,
      particles: this.particles,
      effects: this.effects,
      atlas: this.atlas,
      mod: this.mod,
      audio: this.audio,
      remotePlayers: this.net.remotePlayers,
      nowSec: this.simTimeSec,
      callbacks: {
        onInventoryChanged: () => this.refreshInventoryUI(),
        onWorldChanged: () => {
          this.updateWorldOwnerBadge();
          this.updateJammerBadge();
        },
        onNotice: (text, type) => this.chat.addSystem(text, type),
        onNetworkDamage: (hits) => this.net.send({ type: 'damage', hits }),
        onNetworkPunch: (data) => { if (this.net && this.net.connected) this.net.sendPunch(data); },
        canEdit: (tx, ty, item, quiet) => this.canEdit(tx, ty, item, quiet),
        playerAt: (tx, ty) => this.net.playerAt(tx, ty),
        onNetworkTilePlace: () => this.net.sync.flush(),
        onNetworkTileBreak: () => this.net.sync.flush(),
        onNetworkPlant: () => this.net.sync.flush(),
        onWrenchTile: (tx, ty) => this.ui.openWrenchForTile(tx, ty),
        onHammerTile: (tx, ty) => this._handleHammer(tx, ty),
        onInteractivePunch: (machineType, tx, ty, idx) => this._handleInteractivePunch(machineType, tx, ty, idx),
        onBioSprayTree: (tx, ty) => this._handleBioSprayTree(tx, ty),
        onFossilKitRock: (tx, ty) => this._handleFossilKitRock(tx, ty),
        onUseItem: (id) => this.useItem(id),
        onFishWater: (isGolden) => this.ui.professions.openFishingMiniGame(isGolden),
        onWeatherPunch: (def, tx, ty) => this.switchWeather(def, tx, ty),
        // Yalnız ismin yanındaki anahtar simgesi profili açar
        onWrenchSelf: (x, y) => {
          const icon = this.renderer.selfWrench;
          if (!icon || Math.hypot(x - icon.x, y - icon.y) > 10) return false;
          this.ui.openProfileModal();
          return true;
        },
        // Dünya, oyuncu adımını bitirmeden değişmesin
        onVend: (tx, ty) => {
          if (this.canManage(tx, ty, true)) return false;
          this.ui.openWrenchForTile(tx, ty);
          return true;
        },
        vendKept: (tx, ty) => vendHolds(this.world.vendingMachines.get(this.world.getIndex(tx, ty)))
          && !this._allowed('Önce otomatın içindekileri ve kazancı al.', false),
        onDoor: (idx) => {
          if (!isLinked(this.world.doors.get(idx))) return false;
          this._doorStep = idx;
          return true;
        },
        onWrenchPlayer: (x, y) => this.playerCard.openAt(x, y),
        onParkourFlag: (type, tx, ty) => this._handleParkourFlag(type, tx, ty),
        canTakeLock: (item, x, y) => this.canTakeLock(item, x, y),
        onBlockBroken: (item, x, y) => {
          if (item.isLock && !this.world.dropSync) this.returnLock(item.id);
          if (item.weatherType) this.world.weatherMachineGone(item.weatherType);
          this.progression.recordAction('break', 1);
          const xp = Math.max(1, Math.round(1 + (item.rarity || 1) * 0.4));
          this.grantXp(xp, x, y);
        },
        onTreeHarvested: (item, x, y, gemReward) => {
          this.progression.recordAction('harvest', 1);
          const xp = Math.max(5, Math.round(5 + (item.rarity || 1) * 2));
          this.grantXp(xp, x, y);
          if (gemReward >= 5) {
            this.effects.addText(x, y - 18, `+${gemReward} Gem`, '#fde047', 10);
          }
        },
        onSpliceSuccess: (res, x, y) => {
          this.progression.recordAction('splice', 1);
          const isNew = this.progression.discoverRecipeByResult(res.parentA, res.parentB, res.resultBlockId);
          const aName = getItem(res.parentA).name;
          const bName = getItem(res.parentB).name;
          const rName = getItem(res.resultBlockId).name;
          if (isNew) {
            this.grantXp(45, x, y - 10);
            this.effects.addText(x, y - 22, 'YENİ TARİF!', '#38bdf8', 11);
            this.chat.addSystem(`Yeni Growpedia tarifi: ${aName} + ${bName} = ${rName}! (+45 XP)`, 'sb');
          } else {
            this.grantXp(10, x, y - 10);
            this.chat.addSystem(`Aşılama: ${aName} + ${bName} → ${rName} Ağacı!`, 'success');
          }
        },
        // Darbe anında oyun birkaç kare donar: yumruk ağırlık kazanır
        onImpact: (sec) => {
          this.hitStop = Math.max(this.hitStop, sec);
        },
        onLand: (impact, slam) => {
          if (impact > 0.45) this.audio.playLand(slam ? 1 : impact * 0.7);
          if (slam && impact > 0.8) {
            this.camera.shake(4.2, 0.2);
            this.hitStop = Math.max(this.hitStop, 0.04);
          } else if (impact > 0.9) {
            this.camera.shake(1.8, 0.1);
          }
        },
        onHazardRespawn: (hazard) => this.killPlayer(hazard),
      },
    });

    if (this._doorStep >= 0) {
      const idx = this._doorStep;
      this._doorStep = -1;
      this.useDoor(idx);
    }

    // Yürürken her iki adımda bir ayak sesi ve toz
    const step = Math.floor((this.player.anim.walkPhase * 0.95) / Math.PI);
    if (this.player.onGround && Math.abs(this.player.vx) > 60 && step !== this._lastStep) {
      this.audio.playStep();
      this.particles.spawnDust(this.player.x + this.player.w / 2 - this.player.facing * 8, this.player.y + this.player.h, 2, '#c4ab88');
    }
    this._lastStep = step;

    this.world.swingGates(dt, [this.player, ...[...this.net.remotePlayers.values()].filter((p) => !p.invisible && !p.dying)]);
    this.world.update(
      this.simTimeSec,
      dt,
      this.player,
      (drop) => this._onPickupDrop(drop),
      this.particles
    );

    this.world.guest = this.online && !this.canEdit(this.world.spawnX, this.world.spawnY, null, true);
    this.buffs.update(dt);
    this.buffs.renderHUD(this.activeBuffBarEl);
    this.player.anim.setTyping(document.activeElement === this.chatInput && !this.player.dying ? typingMode(this.chatInput.value) : 0);
    this.net.update(dt);
    this.voice.update();
    this._syncVoiceDockButton();
    if (!this.onlineModal.classList.contains('hidden')) {
      const pct = Math.round(this.voice.micLevel * 100);
      if (pct !== this._lastVoiceMeterPct) {
        this._lastVoiceMeterPct = pct;
        this.voiceMeterFill.style.width = `${pct}%`;
      }
    }
    this.particles.update(dt);
    this.effects.update(dt);
    this.parallax.update(dt);

    if (this.progression.parkourActive) {
      this.progression.updateParkour();
      const pkStr = ProgressionSystem.formatMs(this.progression.parkourElapsedMs);
      if (pkStr !== this._lastPkText) {
        this._lastPkText = pkStr;
        this.pkTimerEl.textContent = pkStr;
      }
    }

    const center = this.player.getCenter();
    this.camera.dpr = this.dpr;
    this.camera.update(center.x, center.y, dt, this.viewW, this.viewH);

    // Akıcı Rolling Gem Sayacı (sadece tamsayı değer değişince DOM güncellenir!)
    if (Math.abs(this.gems - this._displayGems) > 0.4) {
      this._displayGems += (this.gems - this._displayGems) * (1 - Math.exp(-11 * dt));
    } else {
      this._displayGems = this.gems;
    }
    const roundedGems = Math.round(this._displayGems);
    if (roundedGems !== this._lastRenderedGems) {
      this._lastRenderedGems = roundedGems;
      this.hudGems.textContent = roundedGems.toLocaleString('tr-TR');
    }

    this.progression.stats.playSec += dt;
    this.autoSaveTimer += dt;
    if (this.autoSaveTimer >= 15) {
      this.autoSaveTimer = 0;
      this.saveAll();
    }

    this.input.endFixedTick();
  }

  /** Sayfadaki canlı karakter önizlemeleri: HUD portresi, çanta, profil ve giriş ekranı. */
  _renderDolls(now) {
    if (now - this._lastDollMs < 66) return;
    const dt = Math.min(0.2, (now - this._lastDollMs) / 1000);
    this._lastDollMs = now;
    this._dollAnim.update(dt, { onGround: true, vx: 0, vy: 0 });
    const look = this.player.look;
    const name = this.player.displayName || ''; // unvan yalnız kafanın üstünde yazar
    const css = nameCss(look) || `color:${worldNameColor(this.world?.getWorldOwnerLock(), this.player.displayName)}`;
    if (name + css !== this._lastHudName) {
      this._lastHudName = name + css;
      this.hudPlayerNameEl.style.cssText = css;
      this.hudPlayerNameEl.textContent = name;
      this.invDollNameEl.textContent = name;
    }
    for (const el of document.querySelectorAll('canvas[data-doll]')) {
      if (el.offsetParent === null && !el.closest('#auth-screen')) continue;
      const peer = el.dataset.doll === 'peer' ? this.playerCard.peer : null; // oyuncu kartındaki karakter
      if (el.dataset.doll === 'peer' && !peer) continue;
      const ctx = el.getContext('2d');
      ctx.imageSmoothingEnabled = false;
      ctx.clearRect(0, 0, el.width, el.height);
      const portrait = el.dataset.doll === 'portrait';
      const equipped = peer ? peer.equipped : this.inventory.equipped;
      const hairRoom = 34 + hairRise(equipped.hair); // küçük çerçevede saç kesileceğine ayaklar biraz aşağı iner
      ctx.save();
      const zoom = Number(el.dataset.zoom) || 1; // tuval ekrandakinden büyükse çizim keskin kalır
      ctx.scale(zoom, zoom);
      ctx.translate(Math.floor(el.width / zoom / 2) - (portrait ? 2 : 0), portrait ? 45 : Math.max(el.height / zoom - 4, hairRoom));
      this.renderer._renderCharacter(
        ctx,
        {
          x: -12, y: -28, w: 24, h: 28,
          facing: 1,
          onGround: !portrait,
          vy: 0,
          anim: this._dollAnim,
          emote: null,
          skinTone: peer ? peer.skinTone : this.player.skinTone,
          equipped,
          displayName: '',
        },
        this.simTimeSec
      );
      ctx.restore();
    }
  }

  /**
   * Gizli sekmede tarayıcı çizim döngüsünü durdurur; oyuncu yine de düşmeli ve durumu gitmeli.
   * Sayfa zamanlayıcıları gizliyken seyrekleştiği için saat bir worker'dan gelir.
   */
  _runInBackground() {
    const url = URL.createObjectURL(new Blob(['setInterval(() => postMessage(0), 100)'], { type: 'text/javascript' }));
    this._backgroundClock = new Worker(url);
    this._backgroundClock.onmessage = () => {
      if (!document.hidden) return;
      const now = performance.now();
      // Bilgisayar uykudan uyanınca bütün süreyi birden oynatma
      this.accumulator += Math.min(1, Math.max(0, now - this.lastTime) / 1000);
      this.lastTime = now;
      this._runSteps();
    };
  }

  _runSteps() {
    while (this.accumulator >= FIXED_DT) {
      this._fixedUpdate(FIXED_DT);
      this.accumulator -= FIXED_DT;
    }
  }

  _loop(now) {
    this.modMenu.drawPreview(now / 1000);
    const rawDt = Math.min(MAX_FRAME_DT, Math.max(0, now - this.lastTime) / 1000);
    this.lastTime = now;
    const frozen = Math.min(this.hitStop, rawDt);
    this.hitStop -= frozen;
    this.accumulator += rawDt - frozen;

    this._runSteps();

    // Giriş ve dünya seçme ekranı tam ekrandır, arkada dünya çizilmez
    if (this.isAuthenticated && !this.inWorldMenu) this.renderer.render({
      world: this.world,
      remotePlayers: this.net.remotePlayers,
      player: this.player,
      camera: this.camera,
      input: this.input,
      particles: this.particles,
      effects: this.effects,
      progression: this.progression,
      mod: this.mod,
      viewW: this.viewW,
      viewH: this.viewH,
      dpr: this.dpr,
      nowSec: this.simTimeSec,
      dt: rawDt,
    });

    this._updateZoomIndicator();
    this._renderDolls(now);

    this.fpsCounter++;
    this.fpsTimer += rawDt;
    if (this.fpsTimer >= 0.25) {
      this.currentFps = Math.round(this.fpsCounter / this.fpsTimer);
      this.fpsCounter = 0;
      this.fpsTimer = 0;

      const fpsStr = `${this.currentFps} FPS`;
      if (fpsStr !== this._lastFpsText) {
        this._lastFpsText = fpsStr;
        this.hudFps.textContent = fpsStr;
      }
    }

    requestAnimationFrame((t) => this._loop(t));
  }
}

window.addEventListener('DOMContentLoaded', () => {
  window.__GAME__ = new Game();
  setupQuickMenu(window.__GAME__);
});
