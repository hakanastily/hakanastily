import { FIXED_DT, MAX_FRAME_DT, TILE_SIZE, ITEM_ID, LAYER, CATEGORY, SORT_GROUP, SORT_GROUP_LABELS, WEATHER, isSeedId } from './core/Constants.js';
import { getItem, getItemTypeMeta, getAllSpawnableItems } from './data/ItemDatabase.js';
import { Input } from './core/Input.js';
import { Camera } from './core/Camera.js';
import { AudioEngine } from './audio/AudioEngine.js';
import { SpriteAtlas } from './graphics/SpriteAtlas.js';
import { CharacterSprites } from './graphics/CharacterSprites.js';
import { PAKET7_BATCH50 } from './data/Paket7Batch50.js';
import { registerPaket7Icons } from './graphics/Paket7Sprites.js';
import { BuffSystem } from './systems/BuffSystem.js';
import { AuthManager } from './systems/AuthManager.js';
import { ParallaxBg } from './graphics/ParallaxBg.js';
import { LightingEngine } from './graphics/LightingEngine.js';
import { Renderer } from './graphics/Renderer.js';
import { World } from './world/World.js';
import { WorldGenerator } from './world/WorldGenerator.js';
import { StorageManager } from './world/StorageManager.js';
import { PhysicsEngine } from './physics/PhysicsEngine.js';
import { ParticleSystem } from './entities/ParticleSystem.js';
import { EffectsManager } from './entities/FloatingText.js';
import { NpcManager } from './entities/NpcManager.js';
import { Player } from './entities/Player.js';
import { Inventory } from './systems/Inventory.js';
import { ModSystem } from './systems/ModSystem.js';
import { ProgressionSystem } from './systems/ProgressionSystem.js';
import { STORE_CATALOG } from './systems/StoreSystem.js';
import { ChatSystem } from './systems/ChatSystem.js';
import { UIManager } from './systems/UIManager.js';
import { MultiplayerClient } from './network/MultiplayerClient.js';
import { VoiceChatManager } from './network/VoiceChatManager.js';

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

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
    this.btnChatExpand = document.getElementById('btn-chat-expand');
    this.btnChatWrite = document.getElementById('btn-chat-write');
    this.chatExpanded = false;

    // Sağ Üst Minimal İkon Çubuğu & Aktif Mod Rozetleri
    this.btnOnline = document.getElementById('btn-online');
    this.btnVoiceQuick = document.getElementById('btn-voice-quick');
    this.onlineModal = document.getElementById('online-modal');
    this.netOverlay = document.getElementById('net-overlay');
    this.onlineStatusText = document.getElementById('online-status-text');
    this.btnOnlineConnect = document.getElementById('btn-online-connect');
    this.btnOnlineDisconnect = document.getElementById('btn-online-disconnect');
    this.onlinePeersList = document.getElementById('online-peers-list');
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
    this.parkourHudEl = document.getElementById('parkour-hud');
    this.pkTimerEl = document.getElementById('pk-timer');
    this.pkBestEl = document.getElementById('pk-best');

    // Chat Input
    this.chatInputBar = document.getElementById('chat-input-bar');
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
    this.invDrawerHeight = 310;
    this.invActiveCat = 'all';
    this._lastClearedSnapshot = null;
    this._undoClearTimer = null;

    // Pause Menu
    this.pauseModal = document.getElementById('pause-modal');
    this.menuWorldNameEl = document.getElementById('menu-world-name');
    this.menuCoordsEl = document.getElementById('menu-coords');
    this.btnMenuResume = document.getElementById('btn-menu-resume');
    this.btnMenuProfile = document.getElementById('btn-menu-profile');
    this.btnMenuRespawn = document.getElementById('btn-menu-respawn');
    this.btnMenuMute = document.getElementById('btn-menu-mute');
    this.btnMenuZoomReset = document.getElementById('btn-menu-zoom-reset');
    this.btnMenuGuide = document.getElementById('btn-menu-guide');
    this.menuAccountNameEl = document.getElementById('menu-account-name');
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
    this.wsForm = document.getElementById('ws-form');
    this.wsInput = document.getElementById('ws-input');
    this.wsCardsEl = document.getElementById('ws-cards');

    this.storeModal = document.getElementById('store-modal');
    this.storeGemCountEl = document.getElementById('store-gem-count');
    this.storeTokenCountEl = document.getElementById('store-token-count');
    this.storeTabsEl = document.getElementById('store-tabs');
    this.storeGridEl = document.getElementById('store-grid');
    this.activeStoreTab = 'locks';

    // Modern Sidebar @Mod Menü
    this.modMenuEl = document.getElementById('mod-menu');
    this.modHeaderEl = document.getElementById('mod-menu-header');
    this.btnModMin = document.getElementById('btn-mod-min');
    this.btnModClose = document.getElementById('btn-mod-close');
    this.modSidebarEl = document.getElementById('mod-sidebar');
    this.modSpawnerCountEl = document.getElementById('mod-spawner-count');
    this.modSearchEl = document.getElementById('mod-search');
    this.modCatPillsEl = document.getElementById('mod-cat-pills');
    this.modItemListEl = document.getElementById('mod-item-list');
    this.modSelectedNameEl = document.getElementById('mod-selected-name');
    this.btnModGive = document.getElementById('btn-mod-give');
    this.btnModDrop = document.getElementById('btn-mod-drop');

    this.chkModCreative = document.getElementById('chk-mod-creative');
    this.chkModOneHit = document.getElementById('chk-mod-onehit');
    this.chkModFly = document.getElementById('chk-mod-fly');
    this.chkModGod = document.getElementById('chk-mod-god');
    this.chkModRange = document.getElementById('chk-mod-range');
    this.chkModInvis = document.getElementById('chk-mod-invis');
    this.chkModMagnet = document.getElementById('chk-mod-magnet');
    this.rngModSpeed = document.getElementById('rng-mod-speed');
    this.valModSpeed = document.getElementById('val-mod-speed');
    this.rngModJump = document.getElementById('rng-mod-jump');
    this.valModJump = document.getElementById('val-mod-jump');
    this.rngModGrav = document.getElementById('rng-mod-grav');
    this.valModGrav = document.getElementById('val-mod-grav');
    this.btnModResetPowers = document.getElementById('btn-mod-reset-powers');

    this.modGemCurrentEl = document.getElementById('mod-gem-current');
    this.modTokCurrentEl = document.getElementById('mod-tok-current');
    this.modCustomGemsEl = document.getElementById('mod-custom-gems');
    this.btnModAddCustomGems = document.getElementById('btn-mod-add-custom-gems');
    this.btnModResetGems = document.getElementById('btn-mod-reset-gems');
    this.btnModTokens = document.getElementById('btn-mod-tokens');
    this.btnModUnlockRecipes = document.getElementById('btn-mod-unlockrecipes');
    this.modNameInput = document.getElementById('mod-name-input');
    this.btnModApplyName = document.getElementById('btn-mod-apply-name');
    this.chkModAt = document.getElementById('chk-mod-at');
    this.chkModDr = document.getElementById('chk-mod-dr');
    this.modLevelInput = document.getElementById('mod-level-input');
    this.btnModSetLevel = document.getElementById('btn-mod-setlevel');
    this.btnModSetPro = document.getElementById('btn-mod-set-pro');
    this.btnModSetDoc = document.getElementById('btn-mod-set-doc');
    this.btnModSetNinja = document.getElementById('btn-mod-set-ninja');
    this.btnModSetDragon = document.getElementById('btn-mod-set-dragon');
    this.btnModGiveDragons = document.getElementById('btn-mod-give-dragons');
    this.btnModGiveCosmetics = document.getElementById('btn-mod-give-cosmetics');

    this.modWarpInput = document.getElementById('mod-warp-input');
    this.btnModWarp = document.getElementById('btn-mod-warp');
    this.btnModGrowAll = document.getElementById('btn-mod-growall');
    this.btnModClearDrops = document.getElementById('btn-mod-cleardrops');
    this.btnModClearWorld = document.getElementById('btn-mod-clearworld');
    this.modSbInput = document.getElementById('mod-sb-input');
    this.btnModSb = document.getElementById('btn-mod-sb');
    this.btnModExport = document.getElementById('btn-mod-export');
    this.btnModImport = document.getElementById('btn-mod-import');
    this.modImportFile = document.getElementById('mod-import-file');

    this.btnModSpawnBot = document.getElementById('btn-mod-spawnbot');
    this.btnModClearBots = document.getElementById('btn-mod-clearbots');
    this.modBotSayInput = document.getElementById('mod-botsay-input');
    this.btnModBotSay = document.getElementById('btn-mod-botsay');
    this.btnModBanWand = document.getElementById('btn-mod-banwand');
    this.modEventGridEl = document.getElementById('mod-event-grid');
    this.modCmdChipsEl = document.getElementById('mod-cmd-chips');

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
    ];

    this.viewW = window.innerWidth;
    this.viewH = window.innerHeight;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);

    // Çekirdek sistemler (60Hz + Offscreen Pixel Atlas)
    this.atlas = new SpriteAtlas();
    this.atlas.build();
    this.charSprites = new CharacterSprites();
    this.charSprites.build();
    this.charSprites.registerCosmeticIcons(this.atlas.icons);
    registerPaket7Icons(this.atlas.icons, PAKET7_BATCH50);
    this.audio = new AudioEngine();
    this.parallax = new ParallaxBg();
    this.lighting = new LightingEngine();
    this.renderer = new Renderer(this.canvas, this.atlas, this.charSprites, this.parallax, this.lighting);
    this.input = new Input(this.canvas);
    this.camera = new Camera();
    this.physics = new PhysicsEngine();
    this.particles = new ParticleSystem();
    this.effects = new EffectsManager();
    this.npcs = new NpcManager();

    this.inventory = new Inventory();
    this.mod = new ModSystem();
    this.progression = new ProgressionSystem();
    this.buffs = new BuffSystem();
    this.auth = new AuthManager();
    this.chat = new ChatSystem(this);
    this.ui = new UIManager(this);
    this.net = new MultiplayerClient(this);
    this.voice = new VoiceChatManager(this);
    this._lastVoiceMeterPct = -1;
    this._lastVoiceBtnKey = '';
    this.gems = 0;
    this.inWorldMenu = false;

    this.allSpawnableItems = getAllSpawnableItems();
    this.modSelectedItemId = ITEM_ID.WORLD_LOCK;
    this.modSpawnCat = 'all';
    this.modSpawnQty = 1;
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
    this._setupDraggableModMenu();
    this._setupSlidingInventoryDrawer();
    this._renderModSpawnerList();
    this.syncModUI();
    this.updateGemsUI(true);
    this.updateProgressionHUD();
    this._handleResize();
    window.addEventListener('resize', () => this._handleResize());
    window.addEventListener('beforeunload', () => this.saveAll(true));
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

    // "Oturumu hatırla" daha önce seçildiyse otomatik kontrol et
    this.auth.tryResumeRememberedSession().then((res) => {
      if (res && res.ok && !this.isAuthenticated) {
        this._completeAuthLogin(res);
      }
    });

    this.accumulator = 0;
    this.lastTime = performance.now();
    this.simTimeSec = 0;
    this.autoSaveTimer = 0;
    this.fpsCounter = 0;
    this.fpsTimer = 0;
    this.currentFps = 60;

    requestAnimationFrame((t) => this._loop(t));
  }


  _showAuthScreen() {
    this.isAuthenticated = false;
    document.body.classList.add('auth-locked');
    this.authScreenEl.classList.remove('hidden');
    this.pauseModal.classList.add('hidden');
    this.worldSelectScreen.classList.add('hidden');
    this.modMenuEl.classList.add('hidden');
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
    const username = res.user.username;
    this.isAuthenticated = true;

    this.online = true; // giriş yapmanın tek yolu sunucu
    this.isMod = res.user.isModerator;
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
    this.menuAccountNameEl.textContent = username;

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
    this.input.modalBlocked = locked;
    if (locked) {
      this.input.clearAll();
      if (this._worldTooltipActive) {
        this._worldTooltipActive = false;
        this.ui.hideTooltip();
      }
    }
  }

  enterWorld(rawName, playSound = true) {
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
    this.player = new Player(this.world.spawnX, this.world.spawnY, this.inventory, this.progression.skinTone);
    this.player.buffs = this.buffs;
    this._applyPlayerIdentity();
    this.particles.clear();
    this.effects = new EffectsManager();
    this.progression.resetParkourRun();
    this.npcs.populateForWorld(this.world);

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
    const botInfo = this.npcs.npcs.length > 0 ? ` (${this.npcs.npcs.length} oyuncu)` : '';
    this.world.recordSecurityEvent(`${this.player.displayName} dünyaya giriş yaptı.`);
    if (this.isAuthenticated) {
      this.chat.addSystem(
        `World ${this.world.name} entered.${lockInfo}${botInfo}${isNew ? ' (Yeni dünya)' : ''}`,
        'system'
      );
    }

    if (this.net && this.net.connected) this.net.joinWorld(this.world.name);
    this.refreshInventoryUI();
    this.saveAll();
  }

  _saveWorldLocal() {
    if (this.world && !this.online && this.isAuthenticated) StorageManager.saveWorld(this.world);
  }

  /** Sunucunun kaydı uygulanmadan önce dünyayı ilk hâline getirir; oyuncu yerinde kalır. */
  freshWorld() {
    this.world = WorldGenerator.generate(this.world.name);
    this.npcs.populateForWorld(this.world);
  }

  /** Ortak dünyada bu kareyi değiştirebilir miyim? Değilse nedenini söyler. */
  canEdit(tx, ty, item = null, quiet = false) {
    if (!this.online) return true;
    const reason = this.net.sync.blockReason(tx, ty, item);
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
    this.player.isModerator = this.isMod && this.mod.showAtBadge;
    this.chatInputPrefix.textContent = `${this.player.displayName}:`;
  }

  exitToWorldSelect() {
    this.saveAll();
    this.inWorldMenu = true;
    if (this.online) this.net.leaveWorld();
    this.setInventoryDrawerOpen(false);
    for (const m of this.blockingModals) m.classList.add('hidden');
    this.modMenuEl.classList.add('hidden');
    this.ui.hideTooltip();
    this.closeChatInput();
    this.wsInput.value = '';
    this._renderWorldSelectCards();
    this.worldSelectScreen.classList.remove('hidden');
    this.syncInputLock();
    setTimeout(() => this.wsInput.focus(), 40);
  }

  _renderWorldSelectCards() {
    const presets = ['START', 'FARM', 'BUYWL', 'PARKOUR'];
    const map = new Map();
    const counts = new Map();
    if (this.online) {
      for (const w of this.net.worlds) {
        counts.set(w.name, w.count);
        map.set(w.name, { name: w.name });
      }
      for (const name of this.visited) map.set(name, { name });
    } else {
      for (const v of StorageManager.getVisitedWorlds()) map.set(v.name, v);
    }
    for (const p of presets) {
      if (!map.has(p)) map.set(p, { name: p, weather: WEATHER.SUNNY, owner: null, isPreset: true });
    }

    this.wsCardsEl.innerHTML = '';
    for (const meta of map.values()) {
      const card = document.createElement('div');
      card.className = 'ws-card';
      const savedTag = this.online
        ? counts.get(meta.name) ? `${counts.get(meta.name)} oyuncu içeride` : presets.includes(meta.name) ? 'Hazır Dünya' : 'Ortak Dünya'
        : StorageManager.hasSavedWorld(meta.name) ? 'Kayıtlı' : 'Hazır Dünya';
      const lockTag = meta.owner ? ` • 🔒 ${meta.owner}` : '';
      const bestMs = this.progression.parkourBestMs[meta.name];
      const bestTag = bestMs ? ` • ⏱ ${ProgressionSystem.formatMs(bestMs)}` : '';
      card.innerHTML = `
        <div class="ws-card-name">${escapeHtml(meta.name)}</div>
        <div class="ws-card-meta">${savedTag}${escapeHtml(lockTag)}${escapeHtml(bestTag)}</div>
      `;
      card.addEventListener('click', () => this.enterWorld(meta.name, true));
      this.wsCardsEl.appendChild(card);
    }
  }

  respawnPlayer(msg = null) {
    if (!this.world || !this.player) return;
    this.player.respawn(this.world.spawnX, this.world.spawnY);
    this.particles.spawnDust(this.player.x + this.player.w / 2, this.player.y + this.player.h / 2, 10, '#bae6fd');
    this.audio.playWarp();
    if (msg) this.chat.addSystem(msg, 'system');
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
    this.modGemCurrentEl.textContent = formatted;
    this.hudTokens.textContent = String(this.progression.growtokens);
    this.storeTokenCountEl.textContent = String(this.progression.growtokens);
    this.modTokCurrentEl.textContent = String(this.progression.growtokens);

    // WL & DL özeti
    const wls = this.inventory.getCount(ITEM_ID.WORLD_LOCK);
    const dls = this.inventory.getCount(ITEM_ID.DIAMOND_LOCK);
    const bgls = this.inventory.getCount(ITEM_ID.BLUE_GEM_LOCK);
    this.hudDlVal.textContent = bgls > 0 ? `${bgls} AL • ${dls} SL+` : `${dls} SL+`;
    this.hudWlVal.textContent = `${wls} RL`;
  }

  updateProgressionHUD() {
    const prog = this.progression;
    const nextXp = prog.getXpForNextLevel();
    const pct = prog.level >= prog.maxLevel ? 100 : Math.min(100, (prog.xp / nextXp) * 100);
    this.hudLevelBadge.textContent = `LV ${prog.level}`;
    this.hudXpFill.style.width = `${pct.toFixed(1)}%`;
    this.hudXpBox.title = `Level ${prog.level} (${prog.xp} / ${nextXp} XP) • Profil & Gardırop için tıkla`;
    this.updateGemsUI();
  }

  updateWorldOwnerBadge() {
    if (!this.world) return;
    const ownerLock = this.world.getWorldOwnerLock();
    if (ownerLock) {
      this.hudWorldOwner.textContent = `🔒 ${ownerLock.owner}`;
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

    // 1. NPC Bot kontrolü
    const npc = this.npcs.findAtWorldPos(wp.x, wp.y, 24);
    if (npc) {
      const key = `npc_${npc.uid}_${npc.speechText}`;
      this._applyDirtyWorldTooltip(key, cx, cy, () => ({
        iconCanvas: this.atlas.getIconCanvas(ITEM_ID.WORLD_LOCK),
        name: npc.name,
        tag: 'TİCARET BOTU',
        tagColor: '#facc15',
        desc: npc.speechText || npc.phrases[0] || 'Aktif Growtopian ticaret botu.',
        hint: 'Wrench ile tıkla: 2 Aşamalı Trade veya Ban',
      }));
      return;
    }

    // 2. Yerdeki eşya / Gem kontrolü
    for (let i = 0; i < this.world.drops.length; i++) {
      const d = this.world.drops[i];
      if (Math.hypot(wp.x - d.x, wp.y - d.y) <= 14) {
        const key = d.type === 'gem' ? `gem_${d.gemValue}` : `drop_${d.itemId}_${d.count}`;
        this._applyDirtyWorldTooltip(key, cx, cy, () => {
          if (d.type === 'gem') {
            return {
              iconCanvas: this.atlas.getGemSprite(d.gemValue),
              name: `${d.gemValue} Gem`,
              tag: 'ELMAS',
              tagColor: '#facc15',
              desc: 'Üstüne yürüyünce mıknatıs gibi toplanır.',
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
      const progPct = Math.round(this.world.getTreeProgress(tree, nowMs) * 100);
      const remSec = Math.ceil(Math.max(0, tree.plantedAtMs + tree.growTimeSec * 1000 - nowMs) / 1000);
      const key = `tree_${idx}_${progPct}_${remSec}`;
      this._applyDirtyWorldTooltip(key, cx, cy, () => {
        const base = getItem(tree.blockId);
        const ready = remSec <= 0;
        return {
          iconCanvas: this.atlas.getTreeStageSprite(tree.blockId, ready ? 3 : progPct < 33 ? 0 : progPct < 66 ? 1 : 2),
          name: `${base.name} Ağacı`,
          tag: ready ? 'HAZIR %100' : `BÜYÜYOR %${progPct}`,
          tagColor: ready ? '#4ade80' : '#38bdf8',
          rarityText: `Rarity ${base.rarity}`,
          desc: ready ? `Hasada hazır! 1–4× ${base.name} + Gem verir.` : `Kalan büyüme süresi: ${remSec} saniye.`,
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
      extraSig = v ? `${v.itemId}_${v.stock}_${v.price}_${v.earnedWLs}` : '0';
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
    }

    const key = `tile_${idx}_${activeId}_${extraSig}`;
    this._applyDirtyWorldTooltip(key, cx, cy, () => {
      const meta = getItemTypeMeta(item);
      let desc = item.desc;
      let hint = item.hint || '';

      if (item.machineType === 'vending') {
        const v = this.world.vendingMachines.get(idx);
        desc = v && v.itemId > 0 && v.stock > 0
          ? `Satışta: ${getItem(v.itemId).name} (${v.stock} stok) • ${v.mode === 'per_wl' ? `${v.price}/1 WL` : `${v.price} WL/Adet`} • Biriken: ${v.earnedWLs} WL`
          : 'Vending Machine boş. Wrench ile stoklayıp fiyat belirle.';
        hint = 'Wrench: Stokla / Satın Al / WL Topla';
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
          ? `Sahibi: ${lk.owner} • ${lk.isPublic ? 'Public' : 'Private'} • ${lk.wholeWorld ? 'Tüm Dünya' : `${lk.radius * 2 + 1}×${lk.radius * 2 + 1} Alan`}`
          : item.desc;
      } else if (activeId === ITEM_ID.TROPHY_STAND) {
        const bestPk = this.progression.parkourBestMs[this.world.name];
        const pkTxt = bestPk ? `${(bestPk / 1000).toFixed(2)} sn` : 'Henüz yok';
        const fishTxt = this.progression.stats.bestFishLb ? `${this.progression.stats.bestFishLb} lb` : 'Henüz yok';
        desc = `🏆 ${this.player.displayName} • Level ${this.progression.level} • Balık Rekoru: ${fishTxt} • Parkur: ${pkTxt}`;
      } else if (activeId === ITEM_ID.PORTCULLIS) {
        const open = this.world.openPortcullises.has(idx);
        desc = `Durum: ${open ? 'AÇIK (İçinden geçilebilir)' : 'KAPALI (Duvar)'} • Sol Tık / Wrench: Aç-Kapa • Sağ Tık: Kır`;
      } else if (activeId === ITEM_ID.TELEVISION) {
        const ch = (this.world.tvChannels.get(idx) || 0) + 1;
        desc = `Aktif Kanal: Kanal ${ch} / 3 • Sol Tık / Wrench: Kanal Değiştir • Sağ Tık: Kır`;
      } else if (item.isSign) {
        const txt = this.world.signs.get(idx);
        desc = txt ? `"${txt}"` : 'Boş tabela.';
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
    if (this.mod.creativeMode) chips.push({ prop: 'creativeMode', label: 'CREATIVE' });
    if (this.mod.oneHitBreak) chips.push({ prop: 'oneHitBreak', label: 'ONE-HIT' });
    if (this.mod.flyNoClip) chips.push({ prop: 'flyNoClip', label: 'FLY' });
    if (this.mod.godMode) chips.push({ prop: 'godMode', label: 'GOD' });
    if (this.mod.infiniteRange) chips.push({ prop: 'infiniteRange', label: '∞ MENZİL' });
    if (this.mod.invisible) chips.push({ prop: 'invisible', label: 'INVIS' });
    if (this.mod.megaMagnet) chips.push({ prop: 'megaMagnet', label: 'MAGNET' });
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

  equipPetByKey(key) {
    const map = {
      dragon: ITEM_ID.PET_MINI_DRAGON,
      golddragon: ITEM_ID.PET_GOLDEN_DRAGON,
      shadowdragon: ITEM_ID.PET_SHADOW_DRAGON,
      frostdragon: ITEM_ID.PET_FROST_DRAGON,
      phoenix: ITEM_ID.PET_PHOENIX_CHICK,
      ghost: ITEM_ID.PET_FLOATING_GHOST,
      ecto: ITEM_ID.PET_ECTO_BUDDY,
      drone: ITEM_ID.PET_CYBER_DRONE,
      cat: ITEM_ID.PET_SHADOW_CAT,
      kitsune: ITEM_ID.PET_BABY_KITSUNE,
      golem: ITEM_ID.PET_CRYSTAL_GOLEM,
      wisp: ITEM_ID.PET_VOID_WISP,
      slime: ITEM_ID.PET_MINI_SLIME,
      astro: ITEM_ID.PET_MINI_ASTRONAUT,
      owl: ITEM_ID.PET_BABY_OWL,
      robodog: ITEM_ID.PET_ROBO_DOG,
      fairy: ITEM_ID.PET_FROST_FAIRY,
      koi: ITEM_ID.PET_GOLDEN_KOI_FLOAT,
    };
    const petId = map[key];
    if (!petId) {
      this.chat.addSystem('Kullanım: /pet [dragon|golddragon|frostdragon|phoenix|ghost|drone|cat]', 'error');
      return;
    }
    if (this.inventory.getCount(petId) <= 0) this.inventory.addItem(petId, 1);
    this.inventory.equipItemDirect(petId);
    const pc = this.player.getCenter();
    this.particles.spawnSpliceSparkles(pc.x - this.player.facing * 24, pc.y - 6);
    this.audio.playConvertLock();
    this.refreshInventoryUI();
    this.saveAll();
    this.chat.addSystem(`[MOD] Pet çağrıldı: ${getItem(petId).name}!`, 'success');
  }

  equipDragonByKey(key) {
    const map = {
      red: ITEM_ID.RED_DRAGON,
      fire: ITEM_ID.RED_DRAGON,
      emerald: ITEM_ID.EMERALD_DRAGON,
      frost: ITEM_ID.FROST_DRAGON,
      ice: ITEM_ID.FROST_DRAGON,
      gold: ITEM_ID.GOLDEN_DRAGON,
      golden: ITEM_ID.GOLDEN_DRAGON,
      shadow: ITEM_ID.SHADOW_DRAGON,
      dark: ITEM_ID.SHADOW_DRAGON,
      legend: ITEM_ID.DRAGON_OF_LEGEND,
    };
    const id = map[key];
    if (!id) {
      this.chat.addSystem('Kullanım: /dragon [red|emerald|frost|gold|shadow|legend]', 'error');
      return;
    }
    if (this.inventory.getCount(id) <= 0) this.inventory.addItem(id, 1);
    this.inventory.equipItemDirect(id);
    const pc = this.player.getCenter();
    this.particles.spawnFlameSparks(pc.x, pc.y, 12);
    this.audio.playDragonBreath(key === 'frost' || key === 'ice' ? 'frost' : key === 'legend' ? 'legend' : 'fire');
    this.refreshInventoryUI();
    this.saveAll();
    this.chat.addSystem(`[MOD] Ejderha kuşanıldı: ${getItem(id).name}!`, 'success');
  }

  updateOnlineUI() {
    const connected = Boolean(this.net && this.net.connected);
    const connecting = Boolean(this.net && this.net.connecting);
    const peerCount = this.net ? this.net.remotePlayers.size : 0;

    this.btnOnline.classList.toggle('is-online', connected);
    this.netOverlay.classList.toggle('hidden', connected || !this.isAuthenticated);
    this.syncInputLock();
    this.btnOnline.dataset.tip = connected
      ? `Online (${peerCount + 1} Oyuncu)`
      : connecting
        ? 'Bağlanıyor...'
        : 'Online & Sesli Sohbet';

    this.onlineStatusText.textContent = connected
      ? `Bağlı (${peerCount + 1} oyuncu bu dünyada)`
      : connecting
        ? 'Sunucuya bağlanılıyor…'
        : 'Bağlı değil';
    this.onlineStatusText.style.color = connected ? '#4ade80' : '#fef08a';

    this.btnOnlineConnect.classList.toggle('hidden', connected || !this.online);
    this.btnOnlineDisconnect.classList.add('hidden');

    if (!connected) {
      this.onlinePeersList.textContent = 'Bağlantı bekleniyor…';
    } else if (peerCount === 0) {
      this.onlinePeersList.textContent = `Sadece sen (${this.player.displayName}) varsın. Arkadaşların ${this.world.name} dünyasına girince burada görünür.`;
    } else {
      const names = Array.from(this.net.remotePlayers.values()).map(
        (rp) => `${escapeHtml(rp.displayName)}${rp.voiceActive ? ' 🎤' : ''}`
      );
      this.onlinePeersList.innerHTML = `${escapeHtml(this.player.displayName)} (Sen), ${names.join(', ')}`;
    }

    // Sesli sohbet butonları
    const vOn = Boolean(this.voice && this.voice.enabled);
    const vMuted = Boolean(this.voice && this.voice.muted);
    this.btnVoiceEnable.textContent = vOn ? '🔴 Sesli Sohbeti Kapat' : '🎤 Sesli Sohbeti Aç';
    this.btnVoiceEnable.classList.toggle('gt-btn-danger', vOn);
    this.btnVoiceEnable.classList.toggle('gt-btn-cyan', !vOn);
    this.btnVoiceMute.classList.toggle('hidden', !vOn);
    this.btnVoiceMute.textContent = vMuted ? '🔇 Mikrofon: Kapalı' : '🔊 Mikrofon: Açık';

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
    this.btnVoiceQuick.textContent = vOn && vMuted ? '🔇' : '🎤';
    this.btnVoiceQuick.dataset.tip = !vOn
      ? 'Sesli Sohbeti Aç'
      : vMuted
        ? 'Mikrofon Kapalı (Açmak için tıkla)'
        : this.voice.pushToTalk
          ? 'Bas-Konuş (V) Aktif • Susturmak için tıkla'
          : 'Mikrofon Açık • Susturmak için tıkla';
  }

  equipPresetSet(kind) {
    const presets = {
      pro: {
        label: 'Mod Pro Seti',
        items: [
          ITEM_ID.GOLDEN_CROWN, ITEM_ID.SPIKY_HAIR_PURPLE, ITEM_ID.FOCUSED_EYES,
          ITEM_ID.MIDNIGHT_PURPLE_HOODIE, ITEM_ID.CARGO_PANTS, ITEM_ID.AIR_ROBINSONS,
          ITEM_ID.ZEUS_LIGHTNING, ITEM_ID.NIGHTMARE_DEVIL_WINGS, ITEM_ID.PET_MINI_DRAGON,
        ],
      },
      doc: {
        label: 'Doktor Seti',
        items: [
          ITEM_ID.GOLDEN_HALO, ITEM_ID.CURTAIN_HAIR, ITEM_ID.SURGICAL_MASK,
          ITEM_ID.DOCTOR_SCRUBS, ITEM_ID.BLUE_JEANS, ITEM_ID.SPEED_BOOTS,
          ITEM_ID.CADUCEUS, ITEM_ID.GOLDEN_ANGEL_WINGS, ITEM_ID.PET_FLOATING_GHOST,
        ],
      },
      ninja: {
        label: 'Ninja / Cyber Seti',
        items: [
          ITEM_ID.SAMURAI_KABUTO, ITEM_ID.CYBER_NEON_HAIR, ITEM_ID.CYBER_VISOR,
          ITEM_ID.CYBERPUNK_ARMOR, ITEM_ID.CARGO_PANTS, ITEM_ID.FIERY_BOOTS,
          ITEM_ID.KATANA, ITEM_ID.COSMIC_CAPE, ITEM_ID.PET_CYBER_DRONE,
        ],
      },
      dragon: {
        label: 'Efsanevi Ejderha Seti',
        items: [
          ITEM_ID.GOLDEN_CROWN, ITEM_ID.FLAME_HAIR, ITEM_ID.FOCUSED_EYES,
          ITEM_ID.MIDNIGHT_PURPLE_HOODIE, ITEM_ID.CARGO_PANTS, ITEM_ID.FIERY_BOOTS,
          ITEM_ID.DRAGON_OF_LEGEND, ITEM_ID.PHOENIX_WINGS, ITEM_ID.PET_GOLDEN_DRAGON,
        ],
      },
    };
    const preset = presets[kind];
    if (!preset) {
      this.chat.addSystem('Kullanım: /set [pro|doc|ninja|dragon]', 'error');
      return;
    }
    for (const id of preset.items) {
      if (this.inventory.getCount(id) <= 0) this.inventory.addItem(id, 1);
      this.inventory.equipItemDirect(id);
    }
    const pc = this.player.getCenter();
    this.particles.spawnDiamondBurst(pc.x, pc.y, '#c084fc');
    this.audio.playLevelUp();
    this.refreshInventoryUI();
    this.saveAll();
    this.chat.addSystem(`[MOD] ${preset.label} giyildi!`, 'success');
  }

  spawnBotNearPlayer() {
    const ptx = Math.floor((this.player.x + this.player.w / 2) / TILE_SIZE);
    const pty = Math.floor((this.player.y + this.player.h / 2) / TILE_SIZE);
    const bot = this.npcs.spawnRandomBot(this.world, ptx + this.player.facing * 2, pty);
    this.particles.spawnDust(bot.x + bot.w / 2, bot.y + bot.h / 2, 10, '#c084fc');
    this.audio.playWarp();
    return bot;
  }

  banNpcWithLightning(npc) {
    if (!npc) return;
    const cx = npc.x + npc.w / 2;
    const cy = npc.y + npc.h / 2;
    this.effects.addLightning(cx, cy);
    this.effects.addText(cx, cy - 22, 'BANNED!', '#ef4444', 12);
    this.particles.spawnBurn(cx, cy);
    this.particles.spawnDiamondBurst(cx, cy, '#ef4444');
    this.camera.shake(6.5, 0.28);
    this.audio.playLightningBan();
    this.npcs.removeNpc(npc.uid);
    this.chat.triggerBanBroadcast(npc.name);
  }

  _updateParkourHUD() {
    if (!this.world) return;
    const best = this.progression.parkourBestMs[this.world.name];
    const show = this.progression.parkourActive || this.world.name === 'PARKOUR' || Boolean(best);
    if (!show) {
      this.parkourHudEl.classList.add('hidden');
      return;
    }
    this.parkourHudEl.classList.remove('hidden');
    this.pkTimerEl.textContent = ProgressionSystem.formatMs(this.progression.parkourElapsedMs);
    this.pkBestEl.textContent = best ? `En İyi: ${ProgressionSystem.formatMs(best)}` : 'En İyi: --';
  }

  saveAll(now = false) {
    if (!this.isAuthenticated || !this.auth.currentUser) return;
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
    };
    if (this.online) this.auth.syncStateToServer({ ...state, visited: this.visited }, now);
    else StorageManager.savePlayerState(state, username);
  }

  // ================== GROWTOPIA TARZI SÜRGÜLÜ LIQUID GLASS ENVANTER ==================
  setInventoryDrawerOpen(open, customHeight = null) {
    this.invDrawerOpen = Boolean(open);
    const maxH = Math.max(230, Math.min(480, Math.floor(window.innerHeight * 0.60)));
    if (customHeight !== null) {
      this.invDrawerHeight = Math.max(120, Math.min(maxH, Math.round(customHeight)));
    } else if (this.invDrawerHeight > maxH) {
      this.invDrawerHeight = maxH;
    }

    this.invSheetEl.classList.toggle('open', this.invDrawerOpen);
    this.invDrawerPanel.style.height = this.invDrawerOpen ? `${this.invDrawerHeight}px` : '0px';
    this.ui.hideTooltip();
    if (this.invDrawerOpen) this.refreshInventoryUI();
    this.syncInputLock();
  }

  _setupSlidingInventoryDrawer() {
    let dragging = false;
    let moved = false;
    let startY = 0;
    let startHeight = 0;
    let currentHeight = 0;

    const getMaxH = () => Math.max(230, Math.min(480, Math.floor(window.innerHeight * 0.60)));

    const onStart = (clientY, target) => {
      if (this.inWorldMenu) return;
      if (target && target.closest('button')) return;
      dragging = true;
      moved = false;
      this._draggingInvDrawer = true;
      startY = clientY;
      startHeight = this.invDrawerOpen ? this.invDrawerHeight : 0;
      currentHeight = startHeight;
      this.invSheetEl.classList.add('dragging');
      this.syncInputLock();
      this.ui.hideTooltip();
    };

    const onMove = (clientY) => {
      if (!dragging) return;
      const dy = startY - clientY; // Yukarı sürükle = aç, aşağı sürükle = kapat
      if (!moved && Math.abs(dy) >= 4) {
        moved = true;
        if (!this.invDrawerOpen) {
          this.invDrawerOpen = true;
          this.refreshInventoryUI();
        }
      }
      if (!moved) return;
      const maxH = getMaxH();
      currentHeight = Math.max(0, Math.min(maxH, startHeight + dy));
      this.invDrawerPanel.style.height = `${Math.round(currentHeight)}px`;
      this.invSheetEl.classList.toggle('open', currentHeight > 12);
    };

    const onEnd = () => {
      if (!dragging) return;
      dragging = false;
      this._draggingInvDrawer = false;
      this.invSheetEl.classList.remove('dragging');
      if (!moved) {
        // Tıklayıp açma yok — sadece tutup yukarı/aşağı sürükleyerek açılır/kapanır!
        this.setInventoryDrawerOpen(startHeight > 0, startHeight > 0 ? startHeight : null);
        return;
      }
      // Bıraktığın yükseklikte serbestçe kalır; en dibe (<65px) çekersen kapanır
      if (currentHeight < 65) {
        this.setInventoryDrawerOpen(false);
      } else {
        this.setInventoryDrawerOpen(true, Math.max(130, currentHeight));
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
      this.chat.addSystem('Envanter zaten boş (sadece Fist ve Wrench var).', 'system');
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
    this.chat.addSystem(`🗑️ Envanter tek tıkla temizlendi (${res.removedTypes} çeşit eşya silindi). Geri almak için "↩ Geri Al" butonuna basabilirsin.`, 'system');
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
    this.chat.addSystem('↩ Silinen envanter geri yüklendi!', 'success');
  }

  _createSlotElement(slot, keyIndex = -1) {
    const item = getItem(slot.itemId);
    const el = document.createElement('div');
    el.className = 'inv-slot';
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
      this.inventory.selectItem(slot.itemId);
      this.refreshInventoryUI();
    });
    el.addEventListener('dblclick', () => {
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

    if (!slot.pinned) {
      const r = item.rarity || 0;
      const strip = document.createElement('span');
      strip.className = 'rarity-strip ' + (
        r >= 90 ? 'rarity-legendary' :
        r >= 40 ? 'rarity-epic' :
        r >= 18 ? 'rarity-rare' :
        r >= 6 ? 'rarity-uncommon' : 'rarity-common'
      );
      el.appendChild(strip);
    }

    return el;
  }

  refreshInventoryUI() {
    const prioritySlots = this.inventory.getSortedSlots('priority');
    this.ui.hideTooltip();
    this.ui.uiHoverActive = false;

    // 1. İnce Hotbar (Sabit Fist + Wrench | Öncelik sırasına göre ilk 8 slot)
    this.hotbarGridEl.innerHTML = '';
    const hotbarSlots = prioritySlots.slice(0, 10);
    const selIdx = prioritySlots.findIndex((s) => s.itemId === this.inventory.selectedItemId);
    if (selIdx >= 10) {
      hotbarSlots[9] = prioritySlots[selIdx];
    }
    hotbarSlots.forEach((slot, i) => {
      if (i === 2) {
        const d = document.createElement('div');
        d.className = 'inv-divider';
        this.hotbarGridEl.appendChild(d);
      }
      this.hotbarGridEl.appendChild(this._createSlotElement(slot, i));
    });

    // 2. Kategori Sayı Rozetlerini Güncelle
    const nonPinned = prioritySlots.filter((s) => !s.pinned);
    const counts = { all: nonPinned.length, lock: 0, block: 0, seed: 0, wearable: 0, profession: 0 };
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

      if (filtered.length === 0) {
        this.invGridEl.innerHTML = '<div style="grid-column:1/-1;text-align:center;color:rgba(226,232,240,0.65);font-size:12px;padding:24px;">Çantada eşya yok.</div>';
      } else {
        const showGroupHeaders = cat === 'all' && !q;
        let lastGroup = -1;
        for (const slot of filtered) {
          if (showGroupHeaders && slot.sortGroup !== lastGroup) {
            lastGroup = slot.sortGroup;
            const hdr = document.createElement('div');
            hdr.className = 'inv-group-header';
            hdr.textContent = SORT_GROUP_LABELS[lastGroup] || 'Diğer';
            this.invGridEl.appendChild(hdr);
          }
          this.invGridEl.appendChild(this._createSlotElement(slot, -1));
        }
      }
    }

    this._updateSelectedItemHUD();
    this.updateGemsUI();
  }

  _updateSelectedItemHUD() {
    const id = this.inventory.selectedItemId;
    const item = getItem(id);
    const meta = getItemTypeMeta(item);
    const count = this.inventory.getCount(id);
    const isPinned = id === ITEM_ID.FIST || id === ITEM_ID.WRENCH;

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
    this.invDetailDesc.textContent = item.desc || 'GrowSandbox eşyası.';

    // Detay panel aksiyon butonları
    this.btnInvEquip.classList.add('hidden');
    this.btnInvUse.classList.add('hidden');
    this.btnInvConvert.classList.add('hidden');
    this.btnInvConvertDown.classList.add('hidden');
    this.btnInvDrop.classList.add('hidden');
    this.btnInvTrash.classList.add('hidden');

    if (!isPinned && count > 0) {
      this.btnInvDrop.classList.remove('hidden');
      this.btnInvTrash.classList.remove('hidden');
      if (item.layer === LAYER.WEARABLE) {
        this.btnInvEquip.classList.remove('hidden');
        this.btnInvEquip.textContent = this.inventory.isEquipped(id) ? 'Çıkar' : 'Giy';
      }
      if (item.usable && item.useKind !== 'bio_spray' && item.useKind !== 'fossil_kit') {
        this.btnInvUse.classList.remove('hidden');
        this.btnInvUse.textContent = item.useKind && item.useKind.startsWith('gacha') ? 'Kutuyu Aç' : 'Kullan';
      }
      if (id === ITEM_ID.WORLD_LOCK && count >= 100) {
        this.btnInvConvert.textContent = '100 RL → 1 SL+';
        this.btnInvConvert.classList.remove('hidden');
      } else if (id === ITEM_ID.DIAMOND_LOCK) {
        if (count >= 100) {
          this.btnInvConvert.textContent = '100 SL+ → 1 AL';
          this.btnInvConvert.classList.remove('hidden');
        }
        this.btnInvConvertDown.textContent = '1 SL+ → 100 RL';
        this.btnInvConvertDown.classList.remove('hidden');
      } else if (id === ITEM_ID.BLUE_GEM_LOCK) {
        this.btnInvConvertDown.textContent = '1 AL → 100 SL+';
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
      this.chat.addSystem(`✨ Buff Aktif: ${item.name} (${item.buff.duration} sn)!`, 'success');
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
      this.chat.addSystem('✨ Nano-Thingy kullanıldı: +2.500 Gem & +350 XP!', 'sb');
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
        this.chat.addSystem(`🎟️ Carnival Ticket Şans Çarkı: +${win.amt} Gem kazandın!`, 'sb');
      } else {
        this.inventory.addItem(win.id, win.cnt);
        this.chat.addSystem(`🎟️ Carnival Ticket Büyük Ödül: ${win.cnt}× ${getItem(win.id).name}!`, 'sb');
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
    this.effects.addText(wx, wy - 6, res.matured ? '🌱 %100 HAZIR!' : `🌱 -%50 (${res.remainingSec}s)`, '#4ade80', 11);
    this.audio.playSplice();
    this.refreshInventoryUI();
    this.saveAll();
    this.chat.addSystem(
      res.matured ? '🌱 Bio-Growth Spray ile ağaç anında olgunlaştı!' : `🌱 Bio-Growth Spray uygulandı! Kalan süre %50 kısaldı (${res.remainingSec} sn).`,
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
    this.effects.addText(wx, wy - 14, '🦴 DRAGON FOSSIL!', '#fef08a', 11);
    this.audio.playLevelUp();
    this.grantXp(60, wx, wy - 26);
    this.refreshInventoryUI();
    this.saveAll();
    this.chat.addSystem('🦴 Kusursuz kazı! Polished Dragon Fossil çıkardın (+60 XP)!', 'sb');
  }

  _openQtyModal(mode) {
    const id = this.inventory.selectedItemId;
    const count = this.inventory.getCount(id);
    if (!Number.isFinite(count) || count <= 0) return;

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

    const removed = this.inventory.removeItem(id, val);
    if (removed > 0) {
      if (this.qtyMode === 'drop') {
        const pc = this.player.getCenter();
        this.world.spawnItemDrop(id, removed, pc.x + this.player.facing * 22, pc.y - 4, this.player.facing);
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
  openStore() {
    this.pauseModal.classList.add('hidden');
    this.setInventoryDrawerOpen(false);
    this.updateGemsUI();
    this._renderStoreGrid();
    this.storeModal.classList.remove('hidden');
    this.syncInputLock();
  }

  _renderStoreGrid() {
    this.storeGridEl.innerHTML = '';
    this.ui.hideTooltip();
    const list = STORE_CATALOG.filter((entry) => entry.tab === this.activeStoreTab);

    for (const entry of list) {
      const card = document.createElement('div');
      card.className = 'store-card';

      const top = document.createElement('div');
      top.className = 'store-card-top';
      const icon = this.atlas.getIconCanvas(entry.iconItemId);
      if (icon) {
        const c = document.createElement('canvas');
        c.width = icon.width;
        c.height = icon.height;
        const cctx = c.getContext('2d');
        cctx.imageSmoothingEnabled = false;
        cctx.drawImage(icon, 0, 0);
        top.appendChild(c);
      }

      const nameEl = document.createElement('div');
      nameEl.className = 'store-card-name';
      nameEl.textContent = entry.name;
      top.appendChild(nameEl);

      const descEl = document.createElement('div');
      descEl.className = 'store-card-desc';
      descEl.textContent = entry.desc;

      const buyBtn = document.createElement('button');
      const isTok = entry.currency === 'tokens';
      buyBtn.className = isTok ? 'gt-btn gt-btn-sm gt-btn-mod' : 'gt-btn gt-btn-sm gt-btn-gold';
      buyBtn.textContent = isTok
        ? `Satın Al (${entry.price} Growtoken)`
        : `Satın Al (${entry.price.toLocaleString('tr-TR')} Gem)`;
      buyBtn.addEventListener('click', () => this._buyStoreItem(entry));

      this.ui.bindItemTooltip(top, entry.iconItemId);
      card.append(top, descEl, buyBtn);
      this.storeGridEl.appendChild(card);
    }
  }

  _buyStoreItem(entry) {
    if (entry.currency === 'tokens') {
      if (this.progression.growtokens < entry.price) {
        this.chat.addSystem(`Yetersiz Growtoken! (${entry.price} Growtoken gerekli)`, 'error');
        return;
      }
      this.progression.growtokens -= entry.price;
    } else {
      if (this.gems < entry.price) {
        this.chat.addSystem(`Yetersiz Gem! ${entry.name} için ${entry.price} Gem gerekli.`, 'error');
        return;
      }
      this.gems -= entry.price;
    }

    for (const r of entry.rewards) this.inventory.addItem(r.itemId, r.count);
    this.audio.playBuy();
    this.updateGemsUI();
    this.refreshInventoryUI();
    this.saveAll();
    this.chat.addSystem(
      `Satın alındı: ${entry.name} (-${entry.price} ${entry.currency === 'tokens' ? 'Growtoken' : 'Gem'})`,
      'success'
    );
  }

  // ================== CHAT & SB UI ==================
  renderChatLog() {
    this.chatMessagesEl.innerHTML = '';
    const list = this.chatExpanded ? this.chat.messages : this.chat.messages.slice(-4);
    for (const m of list) {
      const div = document.createElement('div');
      div.className = `chat-line ${m.type}`;
      if (m.type === 'mod') {
        const cleanSender = m.sender.startsWith('@')
          ? `<span class="at-sign">@</span>${escapeHtml(m.sender.slice(1))}`
          : escapeHtml(m.sender);
        div.innerHTML = `<span class="mod-sender">${cleanSender}:</span> ${escapeHtml(m.text)}`;
      } else if (m.type === 'remote') {
        div.innerHTML = `<span class="remote-sender">${escapeHtml(m.sender)}:</span> ${escapeHtml(m.text)}`;
      } else {
        div.textContent = m.text;
      }
      this.chatMessagesEl.appendChild(div);
    }
    this.chatLogPanel.scrollTop = this.chatLogPanel.scrollHeight;
  }

  updateSBBannerUI() {
    if (!this.chat.sbBanner) {
      this.sbBannerEl.classList.add('hidden');
      this.sbBannerEl.classList.remove('ban-style');
      return;
    }
    const b = this.chat.sbBanner;
    this.sbTagEl.textContent = b.tag || 'SB';
    this.sbTextEl.textContent = b.text;
    this.sbBannerEl.classList.toggle('ban-style', b.style === 'ban');
    this.sbBannerEl.classList.remove('hidden');
  }

  openChatInput(prefill = '') {
    if (this.inWorldMenu || this.input.modalBlocked) return;
    this.chatInputBar.classList.remove('hidden');
    this.chatLogPanel.classList.remove('compact');
    this.chatLogPanel.classList.add('expanded');
    this.renderChatLog();
    this.input.textInputActive = true;
    this.input.clearAll();
    this.chatInput.value = prefill;
    setTimeout(() => this.chatInput.focus(), 10);
  }

  closeChatInput() {
    this.chatInputBar.classList.add('hidden');
    if (!this.chatExpanded) {
      this.chatLogPanel.classList.add('compact');
      this.chatLogPanel.classList.remove('expanded');
      this.renderChatLog();
    }
    this.input.textInputActive = false;
    this.chatInput.blur();
  }

  _sendChatInput() {
    const val = this.chatInput.value;
    this.closeChatInput();
    if (val.trim()) this.chat.handleInput(val);
  }

  // ================== SIDEBAR @MOD MENÜ ==================
  toggleModMenu() {
    if (this.inWorldMenu || !this.isMod) return;
    const isHidden = this.modMenuEl.classList.contains('hidden');
    if (isHidden) {
      this.syncModUI();
      this.modMenuEl.classList.remove('hidden');
    } else {
      this.modMenuEl.classList.add('hidden');
      this.ui.hideTooltip();
    }
  }

  openModTab(tabName) {
    if (!this.isMod) return;
    this.syncModUI();
    this.modMenuEl.classList.remove('hidden');
    this.modMenuEl.classList.remove('minimized');
    this.modSidebarEl.querySelectorAll('.side-tab').forEach((b) => {
      b.classList.toggle('active', b.dataset.modTab === tabName);
    });
    this.modMenuEl.querySelectorAll('.mod-pane').forEach((p) => {
      p.classList.toggle('hidden', p.dataset.pane !== tabName);
    });
  }

  syncModUI() {
    this.chkModCreative.checked = this.mod.creativeMode;
    this.chkModOneHit.checked = this.mod.oneHitBreak;
    this.chkModFly.checked = this.mod.flyNoClip;
    this.chkModGod.checked = this.mod.godMode;
    this.chkModRange.checked = this.mod.infiniteRange;
    this.chkModInvis.checked = this.mod.invisible;
    this.chkModMagnet.checked = this.mod.megaMagnet;
    this.rngModSpeed.value = String(this.mod.speedMult);
    this.valModSpeed.textContent = `${this.mod.speedMult.toFixed(1)}x`;
    this.rngModJump.value = String(this.mod.jumpMult);
    this.valModJump.textContent = `${this.mod.jumpMult.toFixed(1)}x`;
    this.rngModGrav.value = String(this.mod.gravityMult);
    this.valModGrav.textContent = `${this.mod.gravityMult.toFixed(1)}x`;

    this.modNameInput.value = this.mod.customName || 'Mod';
    this.chkModAt.checked = this.mod.showAtBadge;
    this.chkModDr.checked = this.mod.showDrTitle;
    this._applyPlayerIdentity();

    this.modEventGridEl.querySelectorAll('.event-pick-btn').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.event === this.mod.activeEvent);
    });
    this.btnEvent.classList.toggle('event-active', this.mod.activeEvent !== 'normal');

    this.updateGemsUI();
    this._updateSelectedItemHUD();
    this._renderActiveModChips();
  }

  _renderModSpawnerList() {
    const q = this.modSearchEl.value.trim().toLowerCase();
    const cat = this.modSpawnCat;
    const filtered = this.allSpawnableItems.filter((it) => {
      if (cat !== 'all' && it.category !== cat) return false;
      if (q && !it.name.toLowerCase().includes(q) && !(it.key && it.key.toLowerCase().includes(q)) && !String(it.id).includes(q)) return false;
      return true;
    });

    if (this.modSpawnerCountEl) {
      const totalAll = this.allSpawnableItems.length;
      this.modSpawnerCountEl.textContent =
        filtered.length === totalAll
          ? `Toplam ${totalAll} Eşya`
          : `${filtered.length} / ${totalAll} Eşya`;
    }
    this.modItemListEl.innerHTML = '';
    for (const item of filtered) {
      const cell = document.createElement('div');
      cell.className = 'mod-item-cell' + (item.id === this.modSelectedItemId ? ' selected' : '');

      const icon = this.atlas.getIconCanvas(item.id);
      if (icon) {
        const c = document.createElement('canvas');
        c.width = icon.width;
        c.height = icon.height;
        const cctx = c.getContext('2d');
        cctx.imageSmoothingEnabled = false;
        cctx.drawImage(icon, 0, 0);
        cell.appendChild(c);
      }

      const span = document.createElement('span');
      span.textContent = item.name;
      cell.appendChild(span);

      this.ui.bindItemTooltip(cell, item.id);

      cell.addEventListener('click', () => {
        this.modSelectedItemId = item.id;
        this.modSelectedNameEl.textContent = item.name;
        this.modItemListEl.querySelectorAll('.mod-item-cell').forEach((el) => el.classList.remove('selected'));
        cell.classList.add('selected');
      });
      this.modItemListEl.appendChild(cell);
    }

    const sel = getItem(this.modSelectedItemId);
    this.modSelectedNameEl.textContent = sel ? sel.name : '—';
  }

  _exportWorldJSON() {
    if (!this.world) return;
    const data = JSON.stringify(this.world.serialize(), null, 2);
    const blob = new Blob([data], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${this.world.name.toLowerCase()}_world.json`;
    a.click();
    URL.revokeObjectURL(url);
    this.chat.addSystem(`[MOD] Dünya JSON olarak dışa aktarıldı (${this.world.name}).`, 'success');
  }

  _importWorldJSON(file) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (this.online) {
          this.chat.addSystem('Ortak dünyaya dosyadan dünya yüklenemez.', 'error');
          return;
        }
        const loaded = World.deserialize(parsed);
        StorageManager.saveWorld(loaded);
        this.enterWorld(loaded.name, true);
        this.chat.addSystem(`[MOD] Dünya JSON'dan başarıyla yüklendi: ${loaded.name}!`, 'success');
      } catch {
        this.chat.addSystem('Geçersiz JSON dünya dosyası!', 'error');
      }
    };
    reader.readAsText(file);
  }

  _setupDraggableModMenu() {
    let dragging = false;
    let offsetX = 0;
    let offsetY = 0;
    this.modHeaderEl.addEventListener('mousedown', (e) => {
      if (e.target.closest('button')) return;
      dragging = true;
      const rect = this.modMenuEl.getBoundingClientRect();
      offsetX = e.clientX - rect.left;
      offsetY = e.clientY - rect.top;
      this.modMenuEl.style.right = 'auto';
      this.modMenuEl.style.left = `${rect.left}px`;
      this.modMenuEl.style.top = `${rect.top}px`;
    });
    window.addEventListener('mousemove', (e) => {
      if (!dragging) return;
      const nx = Math.max(8, Math.min(window.innerWidth - 120, e.clientX - offsetX));
      const ny = Math.max(8, Math.min(window.innerHeight - 60, e.clientY - offsetY));
      this.modMenuEl.style.left = `${nx}px`;
      this.modMenuEl.style.top = `${ny}px`;
    });
    window.addEventListener('mouseup', () => { dragging = false; });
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

    // 1-9 Hotbar & Tab/I Envanter Çekmecesi
    this.input.onNumberSlot = (idx) => {
      if (this.inWorldMenu) return;
      const slots = this.inventory.getAllSlots();
      if (idx < slots.length) {
        this.inventory.selectItem(slots[idx].itemId);
        this.refreshInventoryUI();
      }
    };
    this.input.onToggleInventory = () => {
      if (!this.isAuthenticated || this.inWorldMenu) return;
      this.setInventoryDrawerOpen(!this.invDrawerOpen);
    };

    this.input.onEnterKey = () => {
      if (!this.inWorldMenu && !this.input.modalBlocked) this.openChatInput();
    };
    this.input.onModMenuKey = () => { if (this.isAuthenticated) this.toggleModMenu(); };

    // ESC: Önce en üstteki açık pencereyi kapat, yoksa Oyun Menüsü
    this.input.onEscapeKey = () => {
      if (!this.isAuthenticated) return;
      if (!this.chatInputBar.classList.contains('hidden')) {
        this.closeChatInput();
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
        this.storeModal,
      ];
      for (const m of closable) {
        if (m && !m.classList.contains('hidden')) {
          this.ui.closeModal(m);
          return;
        }
      }
      if (this.invDrawerOpen) {
        this.setInventoryDrawerOpen(false);
        return;
      }
      if (!this.modMenuEl.classList.contains('hidden')) {
        this.modMenuEl.classList.add('hidden');
        this.ui.hideTooltip();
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
    this.btnChatExpand.addEventListener('click', () => {
      this.chatExpanded = !this.chatExpanded;
      this.chatLogPanel.classList.toggle('compact', !this.chatExpanded);
      this.chatLogPanel.classList.toggle('expanded', this.chatExpanded);
      this.btnChatExpand.textContent = this.chatExpanded ? '▴' : '▾';
      this.renderChatLog();
    });
    this.btnChatWrite.addEventListener('click', () => this.openChatInput());

    // Sağ Üst Minimal İkon Çubuğu
    this.btnOnline.addEventListener('click', () => {
      this.updateOnlineUI();
      this.ui._showModal(this.onlineModal);
    });
    this.btnVoiceQuick.addEventListener('click', async () => {
      if (!this.voice.enabled) {
        await this.voice.enable();
      } else {
        this.voice.toggleMute();
      }
    });
    this.btnOnlineConnect.addEventListener('click', () => {
      if (this.online) this.net.connect();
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
    this.btnMod.addEventListener('click', () => this.toggleModMenu());
    this.btnMenu.addEventListener('click', () => {
      this.pauseModal.classList.toggle('hidden');
      this.syncInputLock();
    });

    // Chat Input
    this.btnChatSend.addEventListener('click', () => this._sendChatInput());
    this.chatInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') { e.preventDefault(); this._sendChatInput(); }
      else if (e.key === 'Escape') { e.preventDefault(); this.closeChatInput(); }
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
      if (id > 2) {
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
    this.btnMenuProfile.addEventListener('click', () => {
      this.pauseModal.classList.add('hidden');
      this.ui.openProfileModal();
    });
    this.btnMenuRespawn.addEventListener('click', () => {
      this.pauseModal.classList.add('hidden');
      this.syncInputLock();
      this.respawnPlayer("White Door'a ışınlandın.");
    });
    this.btnMenuMute.addEventListener('click', () => {
      this.audio.muted = !this.audio.muted;
      this.btnMenuMute.textContent = this.audio.muted ? '🔇 Ses: Kapalı' : '🔊 Ses: Açık';
    });
    this.btnMenuZoomReset.addEventListener('click', () => {
      this.camera.resetZoom();
      this._updateZoomIndicator();
      this.pauseModal.classList.add('hidden');
      this.syncInputLock();
    });
    this.btnMenuGuide.addEventListener('click', () => {
      this.pauseModal.classList.add('hidden');
      this.ui.openGuideModal();
    });
    this.btnMenuExit.addEventListener('click', () => this.exitToWorldSelect());
    this.btnMenuLogout.addEventListener('click', () => this.logoutAccount());

    // World Select
    this.wsInput.addEventListener('input', () => {
      this.wsInput.value = this.wsInput.value.toUpperCase().replace(/[^A-Z0-9_]/g, '');
    });
    this.wsForm.addEventListener('submit', (e) => {
      e.preventDefault();
      this.enterWorld(this.wsInput.value.trim().toUpperCase() || 'START', true);
    });

    // Store Sekmeleri
    this.storeTabsEl.querySelectorAll('.tab-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.activeStoreTab = btn.dataset.storeTab;
        this.storeTabsEl.querySelectorAll('.tab-btn').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        this._renderStoreGrid();
      });
    });

    // Sidebar @Mod Menü Kontrolleri
    this.btnModMin.addEventListener('click', () => {
      this.modMenuEl.classList.toggle('minimized');
      this.ui.hideTooltip();
    });
    this.btnModClose.addEventListener('click', () => {
      this.modMenuEl.classList.add('hidden');
      this.ui.hideTooltip();
    });

    this.modSidebarEl.querySelectorAll('.side-tab').forEach((btn) => {
      btn.addEventListener('click', () => this.openModTab(btn.dataset.modTab));
    });

    // Mod Spawner
    this.modSearchEl.addEventListener('input', () => this._renderModSpawnerList());
    this.modCatPillsEl.querySelectorAll('.pill-tab').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.modSpawnCat = btn.dataset.spCat;
        this.modCatPillsEl.querySelectorAll('.pill-tab').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        this._renderModSpawnerList();
      });
    });
    this.modMenuEl.querySelectorAll('.mod-qty-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.modSpawnQty = parseInt(btn.dataset.qty, 10) || 1;
        this.modMenuEl.querySelectorAll('.mod-qty-btn').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
      });
    });

    this.btnModGive.addEventListener('click', () => {
      const item = getItem(this.modSelectedItemId);
      const added = this.inventory.addItem(item.id, this.modSpawnQty);
      this.audio.playItemPickup();
      this.refreshInventoryUI();
      this.saveAll();
      this.chat.addSystem(`[MOD] Envantere eklendi: ${added}x ${item.name}`, 'success');
    });
    this.btnModDrop.addEventListener('click', () => {
      const item = getItem(this.modSelectedItemId);
      const pc = this.player.getCenter();
      this.world.spawnItemDrop(item.id, this.modSpawnQty, pc.x + this.player.facing * 26, pc.y - 6, this.player.facing);
      this.audio.playPlace();
      this.saveAll();
      this.chat.addSystem(`[MOD] Yere bırakıldı: ${this.modSpawnQty}x ${item.name}`, 'success');
    });

    // Mod Güçler
    const bindToggle = (el, prop, label) => {
      el.addEventListener('change', () => {
        this.mod[prop] = el.checked;
        this.syncModUI();
        this.saveAll();
        this.chat.addSystem(`[MOD] ${label}: ${el.checked ? 'AÇIK' : 'KAPALI'}`, 'system');
      });
    };
    bindToggle(this.chkModCreative, 'creativeMode', 'Creative Mod');
    bindToggle(this.chkModOneHit, 'oneHitBreak', 'One-Hit Break');
    bindToggle(this.chkModFly, 'flyNoClip', 'Fly / NoClip');
    bindToggle(this.chkModGod, 'godMode', 'God Mode');
    bindToggle(this.chkModRange, 'infiniteRange', 'Sınırsız Menzil');
    bindToggle(this.chkModInvis, 'invisible', 'Görünmezlik');
    bindToggle(this.chkModMagnet, 'megaMagnet', 'Mega Mıknatıs');

    this.rngModSpeed.addEventListener('input', () => {
      this.mod.speedMult = parseFloat(this.rngModSpeed.value) || 1.0;
      this.valModSpeed.textContent = `${this.mod.speedMult.toFixed(1)}x`;
      this._renderActiveModChips();
      this.saveAll();
    });
    this.rngModJump.addEventListener('input', () => {
      this.mod.jumpMult = parseFloat(this.rngModJump.value) || 1.0;
      this.valModJump.textContent = `${this.mod.jumpMult.toFixed(1)}x`;
      this._renderActiveModChips();
      this.saveAll();
    });
    this.rngModGrav.addEventListener('input', () => {
      this.mod.gravityMult = parseFloat(this.rngModGrav.value) || 1.0;
      this.valModGrav.textContent = `${this.mod.gravityMult.toFixed(1)}x`;
      this._renderActiveModChips();
      this.saveAll();
    });
    this.btnModResetPowers.addEventListener('click', () => {
      this.mod.resetPowers();
      this.syncModUI();
      this.saveAll();
      this.chat.addSystem('[MOD] Tüm güçler ve çarpanlar varsayılana sıfırlandı.', 'system');
    });

    // Mod Ekonomi & Setler
    this.modMenuEl.querySelectorAll('[data-add-gems]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const amt = parseInt(btn.dataset.addGems, 10) || 0;
        this.addGems(amt);
        this.audio.playGemPickup(100);
        this.chat.addSystem(`[MOD] +${amt.toLocaleString('tr-TR')} Gem eklendi!`, 'success');
      });
    });
    this.btnModAddCustomGems.addEventListener('click', () => {
      const amt = parseInt(this.modCustomGemsEl.value, 10);
      if (!Number.isNaN(amt) && amt !== 0) {
        this.addGems(amt);
        this.audio.playGemPickup(50);
        this.modCustomGemsEl.value = '';
      }
    });
    this.btnModResetGems.addEventListener('click', () => {
      this.gems = 0;
      this.updateGemsUI();
      this.saveAll();
    });
    this.btnModTokens.addEventListener('click', () => {
      this.progression.growtokens += 100;
      this.audio.playConvertLock();
      this.updateGemsUI();
      this.saveAll();
      this.chat.addSystem('[MOD] +100 Growtoken eklendi!', 'success');
    });
    this.btnModUnlockRecipes.addEventListener('click', () => {
      this.progression.unlockAllRecipes();
      this.audio.playSplice();
      this.saveAll();
      this.chat.addSystem('[MOD] Tüm Growpedia tariflerinin kilidi açıldı!', 'success');
    });

    this.modMenuEl.querySelectorAll('[data-give-lock]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = parseInt(btn.dataset.giveLock, 10);
        const qty = parseInt(btn.dataset.giveQty, 10) || 1;
        this.inventory.addItem(id, qty);
        this.audio.playConvertLock();
        this.refreshInventoryUI();
        this.saveAll();
        this.chat.addSystem(`[MOD] +${qty} ${getItem(id).name} eklendi!`, 'success');
      });
    });

    const applyIdentity = () => {
      this.mod.customName = this.modNameInput.value.trim().slice(0, 16) || 'Mod';
      this.mod.showAtBadge = this.chkModAt.checked;
      this.mod.showDrTitle = this.chkModDr.checked;
      this._applyPlayerIdentity();
      this.saveAll();
      this.chat.addSystem(`[MOD] Görünen ad güncellendi: ${this.player.displayName}`, 'success');
    };
    this.btnModApplyName.addEventListener('click', applyIdentity);
    this.chkModAt.addEventListener('change', applyIdentity);
    this.chkModDr.addEventListener('change', applyIdentity);

    this.btnModSetLevel.addEventListener('click', () => {
      const lvl = parseInt(this.modLevelInput.value, 10);
      if (Number.isNaN(lvl) || lvl < 1 || lvl > 125) return;
      this.modLevelInput.value = '';
      this.setPlayerLevel(lvl);
    });

    this.btnModSetPro.addEventListener('click', () => this.equipPresetSet('pro'));
    this.btnModSetDoc.addEventListener('click', () => this.equipPresetSet('doc'));
    this.btnModSetNinja.addEventListener('click', () => this.equipPresetSet('ninja'));
    this.btnModSetDragon.addEventListener('click', () => this.equipPresetSet('dragon'));
    this.btnModGiveDragons.addEventListener('click', () => {
      const dragons = [
        ITEM_ID.RED_DRAGON, ITEM_ID.EMERALD_DRAGON, ITEM_ID.FROST_DRAGON,
        ITEM_ID.GOLDEN_DRAGON, ITEM_ID.SHADOW_DRAGON, ITEM_ID.DRAGON_OF_LEGEND,
        ITEM_ID.PET_MINI_DRAGON, ITEM_ID.PET_GOLDEN_DRAGON, ITEM_ID.PET_FROST_DRAGON,
      ];
      for (const id of dragons) {
        if (this.inventory.getCount(id) <= 0) this.inventory.addItem(id, 1);
      }
      this.audio.playDragonBreath('legend');
      this.refreshInventoryUI();
      this.saveAll();
      this.chat.addSystem('[MOD] Tüm Growtopia Ejderhaları ve Ejderha Petleri envanterine eklendi!', 'success');
    });

    this.btnModGiveCosmetics.addEventListener('click', () => {
      const pack = [
        ITEM_ID.ANGEL_WINGS, ITEM_ID.GOLDEN_ANGEL_WINGS, ITEM_ID.DEVIL_WINGS, ITEM_ID.NIGHTMARE_DEVIL_WINGS,
        ITEM_ID.PHOENIX_WINGS, ITEM_ID.CRIMSON_EAGLE_WINGS, ITEM_ID.JETPACK, ITEM_ID.COSMIC_CAPE, ITEM_ID.ROYAL_CAPE,
        ITEM_ID.SPIKY_HAIR, ITEM_ID.SPIKY_HAIR_WHITE, ITEM_ID.SPIKY_HAIR_PURPLE, ITEM_ID.MESSY_GAMER_HAIR,
        ITEM_ID.LONG_WAVY_HAIR, ITEM_ID.HIGH_PONYTAIL, ITEM_ID.CURTAIN_HAIR, ITEM_ID.TWIN_TAILS,
        ITEM_ID.CLASSIC_GT_HAIR, ITEM_ID.CYBER_NEON_HAIR, ITEM_ID.FLAME_HAIR, ITEM_ID.SAMURAI_TOPKNOT,
        ITEM_ID.HAIR_ANIME_BLACK, ITEM_ID.HAIR_ANIME_CRIMSON, ITEM_ID.HAIR_FROST_CRYSTAL,
        ITEM_ID.HAIR_WOLF_CUT, ITEM_ID.HAIR_MOHAWK, ITEM_ID.HAIR_GALAXY,
        ITEM_ID.HAIR_VAMPIRE, ITEM_ID.HAIR_PASTEL_PINK, ITEM_ID.HAIR_DRAGON_MANE,
        ITEM_ID.ZEUS_LIGHTNING, ITEM_ID.RAYMAN_FIST, ITEM_ID.FLAME_SCYTHE, ITEM_ID.DRAGON_HAND, ITEM_ID.KATANA,
        ITEM_ID.PET_MINI_DRAGON, ITEM_ID.PET_PHOENIX_CHICK, ITEM_ID.PET_FLOATING_GHOST,
        ITEM_ID.PET_CYBER_DRONE, ITEM_ID.PET_SHADOW_CAT,
        ITEM_ID.HAT_DIAMOND_CROWN, ITEM_ID.HAT_DARK_HALO, ITEM_ID.HAT_MECHA_HALO,
        ITEM_ID.HAT_PHANTOM_HOOD, ITEM_ID.HAT_DEVIL_HORNS, ITEM_ID.HAT_ASTRONAUT,
        ITEM_ID.FACE_GLOW_PURPLE, ITEM_ID.FACE_GLOW_CYAN, ITEM_ID.FACE_KITSUNE_MASK, ITEM_ID.FACE_NEON_ONI,
        ITEM_ID.SHIRT_FLAME_ARMOR, ITEM_ID.SHIRT_SAMURAI_ARMOR, ITEM_ID.SHIRT_ROYAL_ROBE,
        ITEM_ID.PANTS_CYBER, ITEM_ID.PANTS_KNIGHT_GREAVES,
        ITEM_ID.WINGS_SHADOW_MONARCH, ITEM_ID.WINGS_EMERALD_DRAGON, ITEM_ID.WINGS_FROST_CRYSTAL,
        ITEM_ID.WINGS_STARLIGHT, ITEM_ID.WINGS_AURORA_FAIRY, ITEM_ID.WINGS_RAINBOW,
        ITEM_ID.WINGS_CYBER_MECH, ITEM_ID.WINGS_VOID, ITEM_ID.WINGS_STEAM,
        ITEM_ID.BACK_CYBER_THRUSTER, ITEM_ID.CAPE_RIFT, ITEM_ID.CAPE_SHADOW_OVERLORD,
        ITEM_ID.HAND_SHADOW_KATANA, ITEM_ID.HAND_VOID_STAFF, ITEM_ID.HAND_PLASMA_HAMMER,
        ITEM_ID.HAND_EXCALIBUR, ITEM_ID.HAND_SPACE_SABER_PURPLE, ITEM_ID.HAND_DIAMOND_PICKAXE,
        ITEM_ID.HAND_UMBRELLA,
        ITEM_ID.RING_FORCE, ITEM_ID.RING_WINDS, ITEM_ID.RING_PHANTOM, ITEM_ID.RING_PRISM, ITEM_ID.RING_SHRINKING, ITEM_ID.RING_NIGHT,
        ITEM_ID.RELIC_RICHES, ITEM_ID.RELIC_GROWTH, ITEM_ID.RELIC_WISDOM, ITEM_ID.RELIC_SHADOWS, ITEM_ID.RELIC_STORMS, ITEM_ID.RELIC_STARS,
        ITEM_ID.PET_SHADOW_DRAGON, ITEM_ID.PET_BABY_KITSUNE, ITEM_ID.PET_VOID_WISP, ITEM_ID.PET_MINI_SLIME, ITEM_ID.PET_GOLDEN_KOI_FLOAT,
        ITEM_ID.SHOES_SHADOW_STEPS, ITEM_ID.SHOES_ROCKET_BOOTS, ITEM_ID.SHOES_SPRING_BOOTS, ITEM_ID.SHOES_CLOUD_WALKERS,
      ];
      for (const id of pack) {
        if (this.inventory.getCount(id) <= 0) this.inventory.addItem(id, 1);
      }
      this.audio.playLevelUp();
      this.refreshInventoryUI();
      this.saveAll();
      this.chat.addSystem('[MOD] Tüm Kanatlar, Saçlar, Silahlar ve 5 Pet eklendi!', 'success');
    });

    // Mod Dünya
    this.modWarpInput.addEventListener('input', () => {
      this.modWarpInput.value = this.modWarpInput.value.toUpperCase().replace(/[^A-Z0-9_]/g, '');
    });
    const doModWarp = () => {
      const dest = this.modWarpInput.value.trim().toUpperCase();
      if (!dest) return;
      this.modWarpInput.value = '';
      this.enterWorld(dest, true);
    };
    this.btnModWarp.addEventListener('click', doModWarp);
    this.modWarpInput.addEventListener('keydown', (e) => { if (e.key === 'Enter') doModWarp(); });

    this.btnModGrowAll.addEventListener('click', () => {
      const n = this.world.growAllTrees();
      this.audio.playSplice();
      this.saveAll();
      this.chat.addSystem(`[MOD] Dünyadaki ${n} ağaç anında büyütüldü!`, 'success');
    });
    this.btnModClearDrops.addEventListener('click', () => {
      const n = this.world.clearDrops();
      this.audio.playBreak();
      this.saveAll();
      this.chat.addSystem(`[MOD] Yerdeki ${n} eşya/gem temizlendi.`, 'system');
    });
    this.btnModClearWorld.addEventListener('click', () => {
      this.world.clearWorld();
      this.audio.playBreak();
      this.updateWorldOwnerBadge();
      this.updateJammerBadge();
      this.saveAll();
      this.chat.addSystem('[MOD] Dünya temizlendi (Bedrock ve White Door korundu).', 'success');
    });

    this.modMenuEl.querySelectorAll('[data-set-weather]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.world.weather = btn.dataset.setWeather;
        this.audio.playLock();
        this.saveAll();
        this.chat.addSystem(`[MOD] Hava durumu: ${this.world.weather.toUpperCase()}`, 'success');
      });
    });

    const doModSB = () => {
      const msg = this.modSbInput.value.trim();
      if (!msg) return;
      this.modSbInput.value = '';
      this.chat.triggerSB(msg);
    };
    this.btnModSb.addEventListener('click', doModSB);
    this.modSbInput.addEventListener('keydown', (e) => { if (e.key === 'Enter') doModSB(); });

    this.btnModExport.addEventListener('click', () => this._exportWorldJSON());
    this.btnModImport.addEventListener('click', () => this.modImportFile.click());
    this.modImportFile.addEventListener('change', (e) => {
      const file = e.target.files && e.target.files[0];
      if (file) this._importWorldJSON(file);
      this.modImportFile.value = '';
    });

    // Mod Bot & Etkinlik
    this.btnModSpawnBot.addEventListener('click', () => {
      const bot = this.spawnBotNearPlayer();
      this.chat.addSystem(`[MOD] Ticaret botu spawn edildi: ${bot.name}`, 'success');
    });
    this.btnModClearBots.addEventListener('click', () => {
      const n = this.npcs.npcs.length;
      this.npcs.clear();
      this.chat.addSystem(`[MOD] ${n} bot temizlendi.`, 'system');
    });
    const doBotSay = () => {
      const txt = this.modBotSayInput.value.trim();
      if (!txt) return;
      this.npcs.makeAllSay(txt);
      this.modBotSayInput.value = '';
    };
    this.btnModBotSay.addEventListener('click', doBotSay);
    this.modBotSayInput.addEventListener('keydown', (e) => { if (e.key === 'Enter') doBotSay(); });

    this.btnModBanWand.addEventListener('click', () => {
      if (this.inventory.getCount(ITEM_ID.BAN_WAND) <= 0) this.inventory.addItem(ITEM_ID.BAN_WAND, 1);
      this.inventory.selectItem(ITEM_ID.BAN_WAND);
      this.audio.playLock();
      this.refreshInventoryUI();
      this.saveAll();
      this.chat.addSystem('[MOD] Ban Wand seçildi! Bir bota tıklayarak şimşekle banla!', 'success');
    });

    this.modEventGridEl.querySelectorAll('.event-pick-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.mod.activeEvent = btn.dataset.event;
        this.syncModUI();
        this.saveAll();
        this.audio.playLock();
        this.chat.addSystem(`[ETKİNLİK] Aktif etkinlik: ${btn.textContent}`, 'sb');
      });
    });

    this.modCmdChipsEl.querySelectorAll('.cmd-chip').forEach((chip) => {
      chip.addEventListener('click', () => {
        const cmd = chip.dataset.cmd;
        if (cmd) this.chat.handleInput(cmd);
      });
    });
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
      this.particles.spawnGemSpark(drop.x, drop.y, colors[drop.gemValue] || '#facc15');
      if (drop.gemValue >= 5) {
        const pc = this.player.getCenter();
        this.effects.addText(pc.x, this.player.y - 12, `+${drop.gemValue} Gem`, colors[drop.gemValue] || '#fef08a', 10);
      }
      return true;
    }

    const added = this.inventory.addItem(drop.itemId, drop.count);
    if (added <= 0) return false;
    drop.count -= added;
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
        this.chat.addSystem(`🧪 Bio-Lab Station'dan ${chems.length} kimyasal hasat edildi!`, 'success');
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
      this.effects.addText(wx, wy - 6, `🎲 ${val}`, '#fef08a', 12);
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
      this.effects.addText(wx, wy - 6, `🎡 ${num} (${col})`, hex, 11);
      this.chat.addSystem(`[${this.player.displayName} rulet çevirdi: ${num} ${col}!]`, 'sb');
      return;
    }

    if (machineType === 'note_block') {
      const nb = this.world.noteBlocks.get(idx) || { pitch: 'C4', inst: 'piano' };
      this.audio.playNote(nb.pitch, nb.inst);
      this.effects.addText(wx, wy - 6, `♪ ${nb.pitch}`, '#c084fc', 12);
      this.particles.spawnGemSpark(wx, wy + 10, '#c084fc');
      return;
    }

    if (machineType === 'boombox') {
      const notes = ['C4', 'E4', 'G4', 'C5'];
      const pick = notes[Math.floor(Math.random() * notes.length)];
      this.audio.playNote(pick, '8bit');
      this.effects.addText(wx, wy - 8, '♫ ♪', '#ec4899', 12);
      this.particles.spawnGemSpark(wx, wy + 10, '#ec4899');
      return;
    }

    if (machineType === 'magical_bell') {
      const notes = ['C5', 'G4', 'A4', 'E4'];
      this.audio.playNote(notes[Math.floor(Math.random() * notes.length)], 'piano');
      this.effects.addText(wx, wy - 8, '🔔 Çın!', '#fef08a', 11);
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
      this.effects.addText(wx, wy - 6, `📺 CH ${nextCh + 1}`, '#38bdf8', 10);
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

  _fixedUpdate(dt) {
    this.simTimeSec += dt;
    this.chat.update(dt);

    if (this.inWorldMenu || !this.isAuthenticated) {
      this.parallax.update(dt);
      this.input.endFixedTick();
      return;
    }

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
      npcs: this.npcs,
      remotePlayers: this.net.remotePlayers,
      nowSec: this.simTimeSec,
      callbacks: {
        onInventoryChanged: () => this.refreshInventoryUI(),
        onWorldChanged: () => {
          this.updateWorldOwnerBadge();
          this.updateJammerBadge();
        },
        onNotice: (text, type) => this.chat.addSystem(text, type),
        onNetworkPunch: (data) => { if (this.net && this.net.connected) this.net.sendPunch(data); },
        canEdit: (tx, ty, item, quiet) => this.canEdit(tx, ty, item, quiet),
        onNetworkTilePlace: () => this.net.sync.flush(),
        onNetworkTileBreak: () => this.net.sync.flush(),
        onNetworkPlant: () => this.net.sync.flush(),
        onWrenchTile: (tx, ty) => this.ui.openWrenchForTile(tx, ty),
        onInteractivePunch: (machineType, tx, ty, idx) => this._handleInteractivePunch(machineType, tx, ty, idx),
        onBioSprayTree: (tx, ty) => this._handleBioSprayTree(tx, ty),
        onFossilKitRock: (tx, ty) => this._handleFossilKitRock(tx, ty),
        onUseItem: (id) => this.useItem(id),
        onFishWater: (isGolden) => this.ui.professions.openFishingMiniGame(isGolden),
        onWeatherPunch: (weatherDef, tx, ty) => {
          if (this.world.weather !== weatherDef.weatherType) {
            this.world.weather = weatherDef.weatherType;
            const wx = (tx + 0.5) * TILE_SIZE;
            const wy = ty * TILE_SIZE;
            this.particles.spawnSpliceSparkles(wx, wy + 12);
            this.effects.addText(wx, wy - 8, weatherDef.name.replace('Weather Machine - ', ''), '#fef08a', 11);
            this.audio.playLock();
            this.chat.addSystem(`Hava durumu değiştirildi: ${weatherDef.name}`, 'success');
            this.saveAll();
          }
        },
        onWrenchSelf: () => this.ui.openProfileModal(),
        onWrenchNpc: (npc) => this.ui.openNpcMiniMenu(npc),
        onBanNpc: (npc) => this.banNpcWithLightning(npc),
        onParkourFlag: (type, tx, ty) => this._handleParkourFlag(type, tx, ty),
        onBlockBroken: (item, x, y) => {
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
        onHazardRespawn: (hazard) => {
          const pc = this.player.getCenter();
          this.particles.spawnBurn(pc.x, pc.y);
          this.audio.playBurn();
          this.camera.shake(4.0, 0.18);

          const cp = this.progression.activeCheckpoint;
          if (cp && cp.worldName === this.world.name) {
            this.player.respawn(cp.tx, cp.ty);
            this.chat.addSystem(
              hazard === 'lava' ? "Lavda yandın! Son Checkpoint'e ışınlandın." : hazard === 'acid' ? "Asit havuzunda eridin! Son Checkpoint'e ışınlandın." : "Dikenlere çarptın! Son Checkpoint'e ışınlandın.",
              'error'
            );
          } else {
            this.player.respawn(this.world.spawnX, this.world.spawnY);
            this.chat.addSystem(
              hazard === 'lava' ? "Lavda yandın! White Door'a ışınlandın." : hazard === 'acid' ? "Asit havuzunda eridin! White Door'a ışınlandın." : "Dikenlere çarptın! White Door'a ışınlandın.",
              'error'
            );
          }
        },
      },
    });

    this.world.update(
      this.simTimeSec,
      dt,
      this.player,
      (drop) => this._onPickupDrop(drop),
      this.particles,
      this.mod.megaMagnet
    );

    this.world.guest = this.online && !this.canEdit(this.world.spawnX, this.world.spawnY, null, true);
    this.npcs.update(dt, this.world, this.online ? null : (buyerName, vend, qty, wlPaid, idx) => {
      const vx = ((idx % this.world.width) + 0.5) * TILE_SIZE;
      const vy = Math.floor(idx / this.world.width) * TILE_SIZE;
      this.effects.addText(vx, vy - 12, `+${wlPaid} WL`, '#fde047', 10);
      this.audio.playBuy();
      this.world.recordSecurityEvent(`${buyerName} Vending'den ${qty}x ${getItem(vend.itemId).name} aldı (+${wlPaid} RL).`);
      this.chat.addSystem(
        `${buyerName}, Vending'den ${qty}x ${getItem(vend.itemId).name} aldı! (+${wlPaid} WL)`,
        'success'
      );
      this.saveAll();
    });

    this.buffs.update(dt);
    this.buffs.renderHUD(this.activeBuffBarEl);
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
    this.camera.update(center.x, center.y, dt, this.viewW, this.viewH, {
      facing: this.player.facing,
      vx: this.player.vx,
      vy: this.player.vy,
    });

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

    this.autoSaveTimer += dt;
    if (this.autoSaveTimer >= 15) {
      this.autoSaveTimer = 0;
      this.saveAll();
    }

    this.input.endFixedTick();
  }

  _loop(now) {
    const rawDt = Math.min(MAX_FRAME_DT, (now - this.lastTime) / 1000);
    this.lastTime = now;
    this.accumulator += rawDt;

    while (this.accumulator >= FIXED_DT) {
      this._fixedUpdate(FIXED_DT);
      this.accumulator -= FIXED_DT;
    }

    this.renderer.render({
      world: this.world,
      remotePlayers: this.net.remotePlayers,
      player: this.player,
      npcs: this.npcs,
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

    this._updateWorldSmartTooltip();
    this._updateZoomIndicator();

    this.fpsCounter++;
    this.fpsTimer += rawDt;
    if (this.fpsTimer >= 0.25) {
      this.currentFps = Math.round(this.fpsCounter / this.fpsTimer);
      this.fpsCounter = 0;
      this.fpsTimer = 0;

      const ptx = Math.floor((this.player.x + this.player.w / 2) / TILE_SIZE);
      const pty = Math.floor((this.player.y + this.player.h / 2) / TILE_SIZE);
      const fpsStr = `${this.currentFps} FPS`;
      const coordStr = `X: ${ptx} Y: ${pty}`;
      if (fpsStr !== this._lastFpsText) {
        this._lastFpsText = fpsStr;
        this.hudFps.textContent = fpsStr;
      }
      if (coordStr !== this._lastCoordsText) {
        this._lastCoordsText = coordStr;
        this.menuCoordsEl.textContent = coordStr;
      }
    }

    requestAnimationFrame((t) => this._loop(t));
  }
}

window.addEventListener('DOMContentLoaded', () => {
  window.__GAME__ = new Game();
});
