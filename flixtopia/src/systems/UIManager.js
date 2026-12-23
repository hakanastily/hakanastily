import {
  ITEM_ID,
  LAYER,
  MAX_MACHINE_STOCK,
  SKIN_TONES,
  EQUIP_SLOTS,
  isSeedId,
  getSeedId,
} from '../core/Constants.js';
import { getItem, getItemTypeMeta, getAllSpawnableItems } from '../data/ItemDatabase.js';
import { SPLICING_RECIPES, getRecipesForResult, getRecipesUsingIngredient } from '../data/SplicingRecipes.js';
import { CHEM_RECIPES_LIVE, COOK_RECIPES_LIVE } from '../data/Paket7Batch50.js';
import { ProfessionMiniGames } from './ProfessionMiniGames.js';
import {
  CHEM_RECIPES,
  COOK_RECIPES,
  ROLE_SYSTEM,
  RELIC_DB,
  EVENTS_CALENDAR,
  ACHIEVEMENTS_DB,
} from '../data/RemixRegistry.js';
import { NpcManager } from '../entities/NpcManager.js';

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

const SLOT_LABELS = {
  hat: 'Şapka',
  hair: 'Saç',
  face: 'Yüz/Göz',
  shirt: 'Gömlek',
  pants: 'Pantolon',
  shoes: 'Ayakkabı',
  hand: 'El',
  wings: 'Kanat',
  ring: 'Yüzük',
  relic: 'Relic',
  pet: 'Pet',
};

export class UIManager {
  constructor(game) {
    this.game = game;
    this.professions = new ProfessionMiniGames(game, this);

    this.wrenchModal = document.getElementById('wrench-modal');
    this.wrenchTitle = document.getElementById('wrench-modal-title');
    this.wrenchBody = document.getElementById('wrench-modal-body');

    this.tradeModal = document.getElementById('trade-modal');
    this.tradeTitle = document.getElementById('trade-modal-title');
    this.tradeBody = document.getElementById('trade-modal-body');

    this.profileModal = document.getElementById('profile-modal');
    this.profileBody = document.getElementById('profile-modal-body');

    this.growpediaModal = document.getElementById('growpedia-modal');
    this.growpediaProgress = document.getElementById('growpedia-progress');
    this.growpediaBody = document.getElementById('growpedia-modal-body');

    this.questModal = document.getElementById('quest-modal');
    this.questBody = document.getElementById('quest-modal-body');

    this.guideModal = document.getElementById('guide-modal');
    this.eventModal = document.getElementById('event-modal');
    this.eventModalBody = document.getElementById('event-modal-body');

    // Zengin Hover Tooltip elemanları
    this.tooltipEl = document.getElementById('gt-tooltip');
    this.ttIcon = document.getElementById('tt-icon');
    this.ttName = document.getElementById('tt-name');
    this.ttType = document.getElementById('tt-type');
    this.ttRarity = document.getElementById('tt-rarity');
    this.ttValue = document.getElementById('tt-value');
    this.ttDesc = document.getElementById('tt-desc');
    this.ttHint = document.getElementById('tt-hint');

    this._tradeState = null;
    this._codexTab = 'items';
    this._codexSelectedItemId = null;
    this._growpediaFilter = 'all';
    this._growpediaQuery = '';
  }

  _makeIconClone(itemId) {
    const src = this.game.atlas.getIconCanvas(itemId);
    const c = document.createElement('canvas');
    c.width = 32;
    c.height = 32;
    if (src) {
      const ctx = c.getContext('2d');
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(src, 0, 0, src.width, src.height, 0, 0, 32, 32);
    }
    return c;
  }

  // ================== ZENGİN EŞYA HOVER TOOLTIP ==================
  bindItemTooltip(el, itemId, extraHint = '') {
    if (!el || !itemId) return;
    el.addEventListener('mouseenter', (e) => {
      this.uiHoverActive = true;
      this.showItemTooltip(itemId, e.clientX, e.clientY, extraHint);
    });
    el.addEventListener('mousemove', (e) => {
      this._positionTooltip(e.clientX, e.clientY);
    });
    el.addEventListener('mouseleave', () => {
      this.uiHoverActive = false;
      this.hideTooltip();
    });
  }

  showItemTooltip(itemId, clientX, clientY, extraHint = '') {
    const item = getItem(itemId);
    if (!item || item.id === ITEM_ID.AIR) return;

    const icon = this.game.atlas.getIconCanvas(itemId);
    const ctx = this.ttIcon.getContext('2d');
    ctx.clearRect(0, 0, 32, 32);
    ctx.imageSmoothingEnabled = false;
    if (icon) ctx.drawImage(icon, 0, 0, icon.width, icon.height, 0, 0, 32, 32);

    const meta = getItemTypeMeta(item);
    this.ttName.textContent = item.name;
    this.ttType.textContent = meta.label;
    this.ttType.style.borderColor = meta.color;
    this.ttType.style.color = meta.color;

    if (item.rarity > 0 && item.rarity < 999) {
      this.ttRarity.textContent = `Rarity ${item.rarity}`;
      this.ttRarity.classList.remove('hidden');
    } else {
      this.ttRarity.classList.add('hidden');
    }

    if (item.wlValue > 0) {
      const wlText =
        item.wlValue >= 1
          ? `~${item.wlValue} WL`
          : `~${Math.max(1, Math.round(1 / item.wlValue))}/1 WL`;
      this.ttValue.textContent = wlText;
      this.ttValue.classList.remove('hidden');
    } else {
      this.ttValue.classList.add('hidden');
    }

    this.ttDesc.textContent = item.desc || 'GrowSandbox eşyası.';

    const hintText = extraHint || item.hint || '';
    if (hintText) {
      this.ttHint.textContent = `💡 ${hintText}`;
      this.ttHint.classList.remove('hidden');
    } else {
      this.ttHint.classList.add('hidden');
    }

    this.tooltipEl.classList.remove('hidden');
    this._positionTooltip(clientX, clientY);
  }

  _positionTooltip(clientX, clientY) {
    if (this.tooltipEl.classList.contains('hidden')) return;
    const pad = 14;
    const w = this.tooltipEl.offsetWidth || 270;
    const h = this.tooltipEl.offsetHeight || 110;
    let left = clientX + pad;
    let top = clientY - h - 10;
    if (left + w > window.innerWidth - 10) left = clientX - w - pad;
    if (left < 8) left = 8;
    if (top < 8) top = clientY + 18;
    if (top + h > window.innerHeight - 8) top = window.innerHeight - h - 8;
    this.tooltipEl.style.left = `${Math.round(left)}px`;
    this.tooltipEl.style.top = `${Math.round(top)}px`;
  }

  hideTooltip() {
    this.tooltipEl.classList.add('hidden');
  }

  showCustomTooltip({ iconCanvas, name, tag, tagColor = '#5ed2ff', rarityText = '', valueText = '', desc = '', hint = '', clientX, clientY }) {
    const ctx = this.ttIcon.getContext('2d');
    ctx.clearRect(0, 0, 32, 32);
    ctx.imageSmoothingEnabled = false;
    if (iconCanvas) ctx.drawImage(iconCanvas, 0, 0, iconCanvas.width, iconCanvas.height, 0, 0, 32, 32);

    this.ttName.textContent = name;
    this.ttType.textContent = tag;
    this.ttType.style.borderColor = tagColor;
    this.ttType.style.color = tagColor;

    if (rarityText) {
      this.ttRarity.textContent = rarityText;
      this.ttRarity.classList.remove('hidden');
    } else {
      this.ttRarity.classList.add('hidden');
    }

    if (valueText) {
      this.ttValue.textContent = valueText;
      this.ttValue.classList.remove('hidden');
    } else {
      this.ttValue.classList.add('hidden');
    }

    this.ttDesc.textContent = desc;
    if (hint) {
      this.ttHint.textContent = `💡 ${hint}`;
      this.ttHint.classList.remove('hidden');
    } else {
      this.ttHint.classList.add('hidden');
    }

    this.tooltipEl.classList.remove('hidden');
    this._positionTooltip(clientX, clientY);
  }

  openEventModal() {
    const ev = this.game.mod.activeEvent || 'normal';
    const meta = {
      normal: {
        title: 'Normal Sezon',
        desc: 'Standart GrowSandbox ekonomisi ve drop oranları aktif.',
        bonus: '',
      },
      gems: {
        title: '💎 Double Gem Hour (2x Gem)',
        desc: 'Kırılan tüm bloklardan ve hasat edilen ağaçlardan 2 KAT Gem düşer!',
        bonus: 'Aktif Bonus: 2× Gem Kazancı',
      },
      harvest: {
        title: '🌾 Harvest Fest',
        desc: 'Ağaç hasat dönemi! Çiftçilik ve Splicing için mükemmel zaman.',
        bonus: 'Aktif Bonus: Ağaç hasadında ekstra XP (+%25)',
      },
      carnival: {
        title: '🎪 Carnival Day',
        desc: 'Karnaval atmosferi aktif! Parça 4 ile tam Carnival dünyası & yüzükler geliyor.',
        bonus: 'Aktif Bonus: Ticaret ve görevlerde şenlik bonusu',
      },
    }[ev] || { title: 'Normal Sezon', desc: '', bonus: '' };

    this.eventModalBody.innerHTML = `
      <div class="info-box">
        <div style="font-size:15px;font-weight:800;color:#fef08a;margin-bottom:4px;">${meta.title}</div>
        <div style="margin-bottom:6px;">${meta.desc}</div>
        <div style="color:#4ade80;font-weight:700;">${meta.bonus}</div>
      </div>
      ${this.game.isMod ? '<button id="btn-event-open-mod" class="gt-btn gt-btn-mod full-w">⚡ @MOD Etkinlik Seçiciyi Aç</button>' : ''}
    `;
    this._showModal(this.eventModal);
    const btn = document.getElementById('btn-event-open-mod');
    if (btn) {
      btn.onclick = () => {
        this.closeModal(this.eventModal);
        this.game.openModTab('bots');
      };
    }
  }


  _showModal(modalEl) {
    this.hideTooltip();
    modalEl.classList.remove('hidden');
    this.game.syncInputLock();
  }

  closeModal(modalEl) {
    if (this.professions) this.professions.stopTimers();
    this.hideTooltip();
    modalEl.classList.add('hidden');
    if (modalEl === this.tradeModal) this._tradeState = null;
    this.game.syncInputLock();
  }

  openGuideModal() {
    this._showModal(this.guideModal);
  }

  // ================== WRENCH ANA YÖNLENDİRİCİ ==================
  closeWrench() {
    this.wrenchIdx = -1;
    if (!this.wrenchModal.classList.contains('hidden')) {
      this.closeModal(this.wrenchModal);
      this.game.chat.addSystem('Bunu az önce başka bir oyuncu değiştirdi, yeniden aç.', 'system');
    }
  }

  openWrenchForTile(tx, ty) {
    const game = this.game;
    const world = game.world;
    const idx = world.getIndex(tx, ty);
    const fgId = world.getFG(tx, ty);
    if (fgId === ITEM_ID.AIR) return;
    const item = getItem(fgId);
    this.wrenchIdx = idx;

    // Başkasının kilitli yerinde yalnız müşteri/misafir işleri açık
    this.guest = !game.canEdit(tx, ty, null, true);
    if (this.guest && !item.isLock && !['vending', 'donation', 'bulletin_board', 'note_block', 'trophy', 'combiner', 'oven', 'surgery'].includes(item.machineType)) {
      game.canEdit(tx, ty);
      return;
    }
    if (this.guest && item.machineType === 'note_block') {
      game._handleInteractivePunch('note_block', tx, ty, idx);
      return;
    }

    if (item.weatherType) {
      world.weather = item.weatherType;
      game.audio.playLock();
      game.chat.addSystem(`Hava durumu değiştirildi: ${item.name}`, 'success');
      game.saveAll();
      return;
    }

    if (item.machineType === 'vending') { this._openVendingModal(idx); return; }
    if (item.machineType === 'magplant') { this._openMagplantModal(idx); return; }
    if (item.machineType === 'gaia') { this._openCollectorModal(idx, 'gaia'); return; }
    if (item.machineType === 'ut') { this._openCollectorModal(idx, 'ut'); return; }
    if (item.machineType === 'display') { this._openDisplayBoxModal(idx); return; }
    if (item.machineType === 'donation') { this._openDonationBoxModal(idx); return; }
    if (item.machineType === 'mannequin') { this._openMannequinModal(idx); return; }
    if (item.machineType === 'punch_jammer' || item.machineType === 'signal_jammer' || item.machineType === 'zombie_jammer') {
      this._openJammerModal(idx, item);
      return;
    }
    if (item.machineType === 'atm') { this._openAtmModal(idx); return; }
    if (item.machineType === 'tackle') { this._openTackleModal(idx); return; }
    if (item.machineType === 'gravity_well') { this._openGravityWellModal(idx); return; }
    if (item.machineType === 'teleporter') { this._openTeleporterModal(idx); return; }
    if (item.machineType === 'storage_chest') { this._openStorageChestModal(idx); return; }
    if (item.machineType === 'security_camera') { this._openSecurityCameraModal(idx); return; }
    if (item.machineType === 'bulletin_board') { this._openBulletinBoardModal(idx); return; }
    if (item.machineType === 'note_block') { this._openNoteBlockModal(idx); return; }
    if (item.machineType === 'trophy') { this._openTrophyModal(); return; }
    if (item.machineType === 'portcullis') {
      if (world.openPortcullises.has(idx)) world.openPortcullises.delete(idx);
      else world.openPortcullises.add(idx);
      game.audio.playLock();
      game.saveAll();
      game.chat.addSystem(`Portcullis ${world.openPortcullises.has(idx) ? 'AÇILDI (içinden geçilebilir)' : 'KAPANDI'}.`, 'success');
      return;
    }
    if (item.machineType === 'television') {
      const nextCh = ((world.tvChannels.get(idx) || 0) + 1) % 3;
      world.tvChannels.set(idx, nextCh);
      game.audio.playPlace();
      game.saveAll();
      game.chat.addSystem(`Retro Television → Kanal ${nextCh + 1}`, 'system');
      return;
    }
    if (item.machineType === 'biolab') { this.professions.openBioLabModal(idx); return; }
    if (item.machineType === 'combiner') { this.professions.openChemCombinerModal(); return; }
    if (item.machineType === 'oven') { this.professions.openOvenModal(); return; }
    if (item.machineType === 'surgery') { this.professions.openSurgeryModal(fgId === ITEM_ID.MED_BOT); return; }
    if (item.machineType === 'aquarium') { this.professions.openAquariumModal(idx); return; }
    if (
      item.machineType === 'starship' ||
      item.machineType === 'charger' ||
      item.machineType === 'cauldron' ||
      item.machineType === 'laser_gate'
    ) {
      this._openStationPreviewModal(item);
      return;
    }
    if (item.isSign) { this._openSignModal(idx); return; }
    if (item.isLock) {
      world.highlightLock(idx);
      this._openLockModal(idx, item);
      return;
    }
    if (item.isDoor && fgId !== ITEM_ID.WHITE_DOOR) {
      this._openDoorModal(idx, item);
      return;
    }
  }

  // ================== 1. VENDING MACHINE ==================
  _openVendingModal(idx) {
    const game = this.game;
    const world = game.world;
    if (!world.vendingMachines.has(idx)) {
      world.vendingMachines.set(idx, { itemId: 0, stock: 0, mode: 'per_wl', price: 20, earnedWLs: 0 });
    }
    const vend = world.vendingMachines.get(idx);

    const render = () => {
      this.wrenchTitle.textContent = this.guest ? 'Vending Machine' : 'Vending Machine Yönetimi';
      this.wrenchBody.innerHTML = '';

      const itemDef = vend.itemId ? getItem(vend.itemId) : null;
      const statusBox = document.createElement('div');
      statusBox.className = 'info-box';
      statusBox.innerHTML = `
        <div>Satılan Eşya: <b>${itemDef ? escapeHtml(itemDef.name) : 'Boş'}</b></div>
        <div>Stok: <b>${vend.stock} / ${MAX_MACHINE_STOCK}</b> &bull; Biriken Gelir: <b>${vend.earnedWLs} WL</b></div>
        <div>Fiyat: <b>${vend.mode === 'per_wl' ? `${vend.price} Adet = 1 WL` : `1 Adet = ${vend.price} WL`}</b></div>
      `;
      this.wrenchBody.appendChild(statusBox);

      const priceRow = document.createElement('div');
      priceRow.className = 'mod-row';
      priceRow.innerHTML = `
        <select id="vend-mode" class="gt-select">
          <option value="per_wl" ${vend.mode === 'per_wl' ? 'selected' : ''}>X Adet = 1 WL</option>
          <option value="wl_each" ${vend.mode === 'wl_each' ? 'selected' : ''}>1 Adet = X WL</option>
        </select>
        <input id="vend-price" type="number" min="1" max="5000" value="${vend.price}" class="gt-input" style="max-width:110px;" />
        <button id="vend-save-price" class="gt-btn gt-btn-sm">Fiyat Kaydet</button>
      `;
      if (!this.guest) this.wrenchBody.appendChild(priceRow);

      const actionRow = document.createElement('div');
      actionRow.className = 'mod-row';
      actionRow.innerHTML = `
        <button id="vend-collect" class="gt-btn gt-btn-gold flex-1">Collect WLs (${vend.earnedWLs} WL)</button>
        <button id="vend-withdraw" class="gt-btn flex-1">Stoku Çek</button>
      `;
      if (!this.guest) this.wrenchBody.appendChild(actionRow);

      if (vend.itemId > 0 && vend.stock > 0) {
        const buyBtn = document.createElement('button');
        buyBtn.className = 'gt-btn gt-btn-green full-w';
        buyBtn.textContent =
          vend.mode === 'per_wl'
            ? `Müşteri Olarak Satın Al (${vend.price}x ${itemDef.name} → 1 WL)`
            : `Müşteri Olarak Satın Al (1x ${itemDef.name} → ${vend.price} WL)`;
        buyBtn.onclick = () => {
          const costWL = vend.mode === 'per_wl' ? 1 : vend.price;
          const qty = vend.mode === 'per_wl' ? vend.price : 1;
          if (vend.stock < qty) {
            game.chat.addSystem('Vending Machine stoğu yetersiz!', 'error');
            return;
          }
          if (!game.inventory.spendWLs(costWL)) {
            game.chat.addSystem(`Yetersiz World Lock! (${costWL} WL gerekli)`, 'error');
            return;
          }
          vend.stock -= qty;
          vend.earnedWLs += costWL;
          game.inventory.addItem(vend.itemId, qty);
          game.audio.playBuy();
          game.refreshInventoryUI();
          game.saveAll();
          game.chat.addSystem(`Vending'den ${qty}x ${itemDef.name} satın alındı!`, 'success');
          render();
        };
        this.wrenchBody.appendChild(buyBtn);
      }

      if (this.guest) return;
      const titleEl = document.createElement('div');
      titleEl.className = 'mod-section-title';
      titleEl.textContent = 'Envanterden Stokla (Maks 5.000)';
      this.wrenchBody.appendChild(titleEl);

      const list = document.createElement('div');
      list.className = 'machine-list';
      const invItems = game.inventory.items.filter(
        (e) =>
          e.itemId !== ITEM_ID.MAGPLANT_REMOTE &&
          e.itemId !== ITEM_ID.BAN_WAND &&
          (vend.itemId === 0 || vend.stock === 0 || vend.itemId === e.itemId)
      );

      if (invItems.length === 0) {
        list.innerHTML = '<div class="menu-subinfo">Stoklanabilir uygun eşya yok (farklı eşya için önce mevcut stoku çekin).</div>';
      } else {
        for (const entry of invItems) {
          const def = getItem(entry.itemId);
          const row = document.createElement('div');
          row.className = 'machine-item-row';
          const left = document.createElement('div');
          left.className = 'machine-item-left';
          left.appendChild(this._makeIconClone(entry.itemId));
          const span = document.createElement('span');
          span.textContent = `${def.name} (${entry.count})`;
          left.appendChild(span);
          this.bindItemTooltip(left, entry.itemId);

          const btn = document.createElement('button');
          btn.className = 'gt-btn gt-btn-sm gt-btn-cyan';
          btn.textContent = `Hepsini Stokla (+${entry.count})`;
          btn.onclick = () => {
            const space = MAX_MACHINE_STOCK - (vend.itemId === entry.itemId ? vend.stock : 0);
            const move = Math.min(space, entry.count);
            if (move <= 0) return;
            vend.itemId = entry.itemId;
            vend.stock += move;
            game.inventory.removeItem(entry.itemId, move);
            game.audio.playPlace();
            game.refreshInventoryUI();
            game.saveAll();
            render();
          };
          row.append(left, btn);
          list.appendChild(row);
        }
      }
      this.wrenchBody.appendChild(list);

      document.getElementById('vend-save-price').onclick = () => {
        vend.mode = document.getElementById('vend-mode').value;
        vend.price = Math.max(1, Math.min(5000, parseInt(document.getElementById('vend-price').value, 10) || 1));
        game.audio.playPlace();
        game.saveAll();
        game.chat.addSystem('Vending Machine fiyatı güncellendi.', 'success');
        render();
      };
      document.getElementById('vend-collect').onclick = () => {
        if (vend.earnedWLs <= 0) return;
        const collected = game.inventory.addWLs(vend.earnedWLs);
        vend.earnedWLs -= collected;
        if (collected > 0) {
          game.audio.playConvertLock();
          game.refreshInventoryUI();
          game.saveAll();
          game.chat.addSystem(`Vending Machine'den ${collected} WL gelir toplandı!`, 'success');
        } else {
          game.chat.addSystem('Envanterde yer yok!', 'error');
        }
        render();
      };
      document.getElementById('vend-withdraw').onclick = () => {
        if (vend.itemId <= 0 || vend.stock <= 0) return;
        const added = game.inventory.addItem(vend.itemId, vend.stock);
        vend.stock -= added;
        if (vend.stock <= 0) vend.itemId = 0;
        game.audio.playItemPickup();
        game.refreshInventoryUI();
        game.saveAll();
        render();
      };
    };

    render();
    this._showModal(this.wrenchModal);
  }

  // ================== 2. MAGPLANT 5000 ==================
  _openMagplantModal(idx) {
    const game = this.game;
    const world = game.world;
    if (!world.magplants.has(idx)) world.magplants.set(idx, { itemId: 0, stock: 0 });
    const mag = world.magplants.get(idx);

    const render = () => {
      this.wrenchTitle.textContent = 'Magplant 5000 Kontrol Paneli';
      this.wrenchBody.innerHTML = '';

      const itemDef = mag.itemId ? getItem(mag.itemId) : null;
      const box = document.createElement('div');
      box.className = 'info-box';
      box.innerHTML = `
        <div>Yüklü Eşya: <b>${itemDef ? escapeHtml(itemDef.name) : 'Boş'}</b></div>
        <div>Depo: <b>${mag.stock} / ${MAX_MACHINE_STOCK}</b></div>
        <div>Remote seçiliyken tıkladığın yere doğrudan buradan blok/tohum koyulur!</div>
      `;
      this.wrenchBody.appendChild(box);

      const actRow = document.createElement('div');
      actRow.className = 'mod-row';
      const btnRemote = document.createElement('button');
      btnRemote.className = 'gt-btn gt-btn-gold flex-1';
      btnRemote.textContent = '📡 Get Remote (Bağla & Al)';
      btnRemote.onclick = () => {
        if (game.inventory.getCount(ITEM_ID.MAGPLANT_REMOTE) <= 0) {
          game.inventory.addItem(ITEM_ID.MAGPLANT_REMOTE, 1);
        }
        game.inventory.linkedMagplant = { worldName: world.name, tileIndex: idx };
        game.inventory.selectItem(ITEM_ID.MAGPLANT_REMOTE);
        game.audio.playLock();
        game.refreshInventoryUI();
        game.saveAll();
        game.chat.addSystem('Magplant 5000 Remote envanterine bağlandı ve seçildi!', 'success');
        this.closeModal(this.wrenchModal);
      };

      const btnWithdraw = document.createElement('button');
      btnWithdraw.className = 'gt-btn flex-1';
      btnWithdraw.textContent = 'Depodan Çek';
      btnWithdraw.onclick = () => {
        if (!mag.itemId || mag.stock <= 0) return;
        const added = game.inventory.addItem(mag.itemId, mag.stock);
        mag.stock -= added;
        if (mag.stock <= 0) mag.itemId = 0;
        game.audio.playItemPickup();
        game.refreshInventoryUI();
        game.saveAll();
        render();
      };

      actRow.append(btnRemote, btnWithdraw);
      this.wrenchBody.appendChild(actRow);

      const titleEl = document.createElement('div');
      titleEl.className = 'mod-section-title';
      titleEl.textContent = 'Envanterden Blok veya Tohum Yükle';
      this.wrenchBody.appendChild(titleEl);

      const list = document.createElement('div');
      list.className = 'machine-list';
      const candidates = game.inventory.items.filter((e) => {
        const d = getItem(e.itemId);
        const placeable = isSeedId(e.itemId) || d.layer === LAYER.FG || d.layer === LAYER.BG;
        return placeable && !d.isLock && (mag.itemId === 0 || mag.stock === 0 || mag.itemId === e.itemId);
      });

      if (candidates.length === 0) {
        list.innerHTML = '<div class="menu-subinfo">Yüklenebilir blok/tohum bulunamadı.</div>';
      } else {
        for (const entry of candidates) {
          const def = getItem(entry.itemId);
          const row = document.createElement('div');
          row.className = 'machine-item-row';
          const left = document.createElement('div');
          left.className = 'machine-item-left';
          left.appendChild(this._makeIconClone(entry.itemId));
          const sp = document.createElement('span');
          sp.textContent = `${def.name} (${entry.count})`;
          left.appendChild(sp);
          this.bindItemTooltip(left, entry.itemId);

          const btn = document.createElement('button');
          btn.className = 'gt-btn gt-btn-sm gt-btn-cyan';
          btn.textContent = `Yükle (+${entry.count})`;
          btn.onclick = () => {
            const space = MAX_MACHINE_STOCK - (mag.itemId === entry.itemId ? mag.stock : 0);
            const move = Math.min(space, entry.count);
            if (move <= 0) return;
            mag.itemId = entry.itemId;
            mag.stock += move;
            game.inventory.removeItem(entry.itemId, move);
            game.audio.playPlace();
            game.refreshInventoryUI();
            game.saveAll();
            render();
          };
          row.append(left, btn);
          list.appendChild(row);
        }
      }
      this.wrenchBody.appendChild(list);
    };

    render();
    this._showModal(this.wrenchModal);
  }

  // ================== 3. GAIA & UT ==================
  _openCollectorModal(idx, type) {
    const game = this.game;
    const map = type === 'gaia' ? game.world.gaias : game.world.uts;
    if (!map.has(idx)) map.set(idx, { items: {}, total: 0 });
    const data = map.get(idx);

    const render = () => {
      this.wrenchTitle.textContent =
        type === 'gaia' ? "Gaia's Beacon (Otomatik Tohum Toplayıcı)" : 'Unstable Tesseract (Otomatik Blok Toplayıcı)';
      this.wrenchBody.innerHTML = '';

      const info = document.createElement('div');
      info.className = 'info-box';
      info.innerHTML = `
        <div>Durum: <b>AKTİF</b> — Dünyaya düşen tüm ${type === 'gaia' ? 'tohumları' : 'blokları'} otomatik toplar.</div>
        <div>Toplam Depolanan: <b>${data.total} / ${MAX_MACHINE_STOCK}</b></div>
      `;
      this.wrenchBody.appendChild(info);

      const entries = Object.entries(data.items).filter(([, c]) => c > 0);
      if (entries.length > 0) {
        const allBtn = document.createElement('button');
        allBtn.className = 'gt-btn gt-btn-gold full-w';
        allBtn.textContent = 'Tümünü Envantere Çek';
        allBtn.onclick = () => {
          for (const [idStr, cnt] of entries) {
            const id = Number(idStr);
            const added = game.inventory.addItem(id, cnt);
            data.items[idStr] -= added;
            data.total = Math.max(0, data.total - added);
            if (data.items[idStr] <= 0) delete data.items[idStr];
          }
          game.audio.playItemPickup();
          game.refreshInventoryUI();
          game.saveAll();
          render();
        };
        this.wrenchBody.appendChild(allBtn);
      }

      const list = document.createElement('div');
      list.className = 'machine-list';
      if (entries.length === 0) {
        list.innerHTML = '<div class="menu-subinfo">Henüz toplanmış eşya yok.</div>';
      } else {
        for (const [idStr, cnt] of entries) {
          const id = Number(idStr);
          const def = getItem(id);
          const row = document.createElement('div');
          row.className = 'machine-item-row';
          const left = document.createElement('div');
          left.className = 'machine-item-left';
          left.appendChild(this._makeIconClone(id));
          const sp = document.createElement('span');
          sp.textContent = `${def.name} ×${cnt}`;
          left.appendChild(sp);
          this.bindItemTooltip(left, id);

          const btn = document.createElement('button');
          btn.className = 'gt-btn gt-btn-sm';
          btn.textContent = 'Al';
          btn.onclick = () => {
            const added = game.inventory.addItem(id, cnt);
            data.items[idStr] -= added;
            data.total = Math.max(0, data.total - added);
            if (data.items[idStr] <= 0) delete data.items[idStr];
            game.audio.playItemPickup();
            game.refreshInventoryUI();
            game.saveAll();
            render();
          };
          row.append(left, btn);
          list.appendChild(row);
        }
      }
      this.wrenchBody.appendChild(list);
    };

    render();
    this._showModal(this.wrenchModal);
  }

  // ================== 4. DISPLAY BOX ==================
  _openDisplayBoxModal(idx) {
    const game = this.game;
    if (!game.world.displayBoxes.has(idx)) game.world.displayBoxes.set(idx, { itemId: 0 });
    const disp = game.world.displayBoxes.get(idx);

    const render = () => {
      this.wrenchTitle.textContent = 'Display Box (Cam Vitrin)';
      this.wrenchBody.innerHTML = '';

      if (disp.itemId > 0) {
        const def = getItem(disp.itemId);
        const box = document.createElement('div');
        box.className = 'info-box';
        box.innerHTML = `Sergilenen Eşya: <b>${escapeHtml(def.name)}</b>`;
        this.wrenchBody.appendChild(box);

        const btnTake = document.createElement('button');
        btnTake.className = 'gt-btn gt-btn-gold full-w';
        btnTake.textContent = `${def.name} Eşyasını Geri Al`;
        btnTake.onclick = () => {
          if (game.inventory.addItem(disp.itemId, 1) > 0) {
            disp.itemId = 0;
            game.audio.playItemPickup();
            game.refreshInventoryUI();
            game.saveAll();
            render();
          } else {
            game.chat.addSystem('Envanter dolu!', 'error');
          }
        };
        this.wrenchBody.appendChild(btnTake);
      } else {
        const list = document.createElement('div');
        list.className = 'machine-list';
        if (game.inventory.items.length === 0) {
          list.innerHTML = '<div class="menu-subinfo">Envanterinde sergilenecek eşya yok.</div>';
        } else {
          for (const entry of game.inventory.items) {
            const def = getItem(entry.itemId);
            const row = document.createElement('div');
            row.className = 'machine-item-row';
            const left = document.createElement('div');
            left.className = 'machine-item-left';
            left.appendChild(this._makeIconClone(entry.itemId));
            const sp = document.createElement('span');
            sp.textContent = `${def.name} (${entry.count})`;
            left.appendChild(sp);
            this.bindItemTooltip(left, entry.itemId);

            const btn = document.createElement('button');
            btn.className = 'gt-btn gt-btn-sm gt-btn-cyan';
            btn.textContent = 'Sergile (1)';
            btn.onclick = () => {
              game.inventory.removeItem(entry.itemId, 1);
              disp.itemId = entry.itemId;
              game.audio.playPlace();
              game.refreshInventoryUI();
              game.saveAll();
              render();
            };
            row.append(left, btn);
            list.appendChild(row);
          }
        }
        this.wrenchBody.appendChild(list);
      }
    };

    render();
    this._showModal(this.wrenchModal);
  }

  // ================== 5. DONATION BOX ==================
  _openDonationBoxModal(idx) {
    const game = this.game;
    if (!game.world.donationBoxes.has(idx)) game.world.donationBoxes.set(idx, { items: [] });
    const don = game.world.donationBoxes.get(idx);

    const render = () => {
      this.wrenchTitle.textContent = 'Donation Box (Bağış Kutusu)';
      this.wrenchBody.innerHTML = '';

      const title1 = document.createElement('div');
      title1.className = 'mod-section-title';
      title1.textContent = `Kutudaki Bağışlar (${don.items.length})`;
      this.wrenchBody.appendChild(title1);

      const boxList = document.createElement('div');
      boxList.className = 'machine-list';
      if (don.items.length === 0) {
        boxList.innerHTML = '<div class="menu-subinfo">Kutu şu an boş.</div>';
      } else {
        don.items.forEach((d, i) => {
          const def = getItem(d.itemId);
          const row = document.createElement('div');
          row.className = 'machine-item-row';
          const left = document.createElement('div');
          left.className = 'machine-item-left';
          left.appendChild(this._makeIconClone(d.itemId));
          const sp = document.createElement('span');
          sp.textContent = `${d.count}x ${def.name} (${d.donor})`;
          left.appendChild(sp);
          this.bindItemTooltip(left, d.itemId);

          const btn = document.createElement('button');
          btn.className = 'gt-btn gt-btn-sm gt-btn-gold';
          btn.textContent = 'Al';
          btn.onclick = () => {
            const added = game.inventory.addItem(d.itemId, d.count);
            d.count -= added;
            if (d.count <= 0) don.items.splice(i, 1);
            game.audio.playItemPickup();
            game.refreshInventoryUI();
            game.saveAll();
            render();
          };
          row.append(left);
          if (!this.guest) row.append(btn);
          boxList.appendChild(row);
        });
      }
      this.wrenchBody.appendChild(boxList);

      const title2 = document.createElement('div');
      title2.className = 'mod-section-title';
      title2.textContent = 'Bağış Bırak';
      this.wrenchBody.appendChild(title2);

      const invList = document.createElement('div');
      invList.className = 'machine-list';
      for (const entry of game.inventory.items) {
        const def = getItem(entry.itemId);
        const row = document.createElement('div');
        row.className = 'machine-item-row';
        const left = document.createElement('div');
        left.className = 'machine-item-left';
        left.appendChild(this._makeIconClone(entry.itemId));
        const sp = document.createElement('span');
        sp.textContent = `${def.name} (${entry.count})`;
        left.appendChild(sp);
        this.bindItemTooltip(left, entry.itemId);

        const btn = document.createElement('button');
        btn.className = 'gt-btn gt-btn-sm';
        btn.textContent = '1 Bağışla';
        btn.onclick = () => {
          game.inventory.removeItem(entry.itemId, 1);
          don.items.push({ itemId: entry.itemId, count: 1, donor: game.player.displayName });
          game.audio.playPlace();
          game.refreshInventoryUI();
          game.saveAll();
          render();
        };
        row.append(left, btn);
        invList.appendChild(row);
      }
      this.wrenchBody.appendChild(invList);
    };

    render();
    this._showModal(this.wrenchModal);
  }

  // ================== 6. MANNEQUIN ==================
  _openMannequinModal(idx) {
    const game = this.game;
    if (!game.world.mannequins.has(idx)) game.world.mannequins.set(idx, { equipped: {} });
    const man = game.world.mannequins.get(idx);

    const render = () => {
      this.wrenchTitle.textContent = 'Mannequin (Manken & Kıyafet Seti)';
      this.wrenchBody.innerHTML = '';

      const swapBtn = document.createElement('button');
      swapBtn.className = 'gt-btn gt-btn-gold full-w';
      swapBtn.textContent = '👕 Swap Outfit (Tüm Kıyafet Setini Değiştir)';
      swapBtn.onclick = () => {
        const playerEq = game.inventory.equipped;
        const manEq = man.equipped || {};
        for (const slot of EQUIP_SLOTS) {
          const pItem = playerEq[slot] || null;
          const mItem = manEq[slot] || null;
          if (pItem === mItem) continue;
          if (pItem) game.inventory.removeItem(pItem, 1);
          if (mItem) {
            game.inventory.addItem(mItem, 1);
            game.inventory.equipItemDirect(mItem);
          } else {
            game.inventory.unequipSlot(slot);
          }
          manEq[slot] = pItem;
        }
        man.equipped = manEq;
        game.audio.playConvertLock();
        game.refreshInventoryUI();
        game.saveAll();
        game.chat.addSystem('Manken ile tüm kıyafet setin yer değiştirildi!', 'success');
        render();
      };
      this.wrenchBody.appendChild(swapBtn);

      const grid = document.createElement('div');
      grid.className = 'wardrobe-grid';
      for (const slot of EQUIP_SLOTS) {
        const itemId = man.equipped[slot];
        const cell = document.createElement('div');
        cell.className = 'wardrobe-slot';
        const lbl = document.createElement('div');
        lbl.className = 'wardrobe-slot-label';
        lbl.textContent = SLOT_LABELS[slot];
        cell.appendChild(lbl);
        if (itemId) {
          cell.appendChild(this._makeIconClone(itemId));
          const nm = document.createElement('div');
          nm.className = 'wardrobe-slot-item';
          nm.textContent = getItem(itemId).name;
          cell.appendChild(nm);
          this.bindItemTooltip(cell, itemId);
        } else {
          const empty = document.createElement('div');
          empty.className = 'wardrobe-slot-item';
          empty.style.color = '#64748b';
          empty.textContent = 'Boş';
          cell.appendChild(empty);
        }
        grid.appendChild(cell);
      }
      this.wrenchBody.appendChild(grid);
    };

    render();
    this._showModal(this.wrenchModal);
  }

  // ================== 7. JAMMERS / SIGN / LOCK / DOOR ==================
  _openJammerModal(idx, item) {
    const game = this.game;
    const j = game.world.jammers.get(idx) || { type: item.machineType, enabled: true };
    this.wrenchTitle.textContent = `${item.name} Ayarları`;
    this.wrenchBody.innerHTML = `
      <div class="info-box">
        ${
          item.machineType === 'punch_jammer'
            ? '<b>Punch Jammer:</b> Aktifken dünyadaki yumruk hasarını kapatır.'
            : item.machineType === 'zombie_jammer'
              ? '<b>Zombie Jammer:</b> Aktifken dünyayı salgın ve gölge yaratık istilalarından korur.'
              : '<b>Signal Jammer:</b> Aktifken dünyadaki sinyal/broadcast seslerini susturur.'
        }
      </div>
      <label class="mod-toggle">
        <span>Jammer Aktif</span>
        <input id="wrench-jammer-chk" type="checkbox" ${j.enabled ? 'checked' : ''} />
      </label>
      <button id="wrench-jammer-save" class="gt-btn gt-btn-gold">Kaydet</button>
    `;
    this._showModal(this.wrenchModal);
    document.getElementById('wrench-jammer-save').onclick = () => {
      j.enabled = document.getElementById('wrench-jammer-chk').checked;
      game.world.jammers.set(idx, j);
      game.audio.playLock();
      game.updateJammerBadge();
      game.saveAll();
      this.closeModal(this.wrenchModal);
    };
  }

  _openSignModal(idx) {
    const game = this.game;
    const isNeon = game.world.fg[idx] === ITEM_ID.NEON_SIGN;
    const current = game.world.signs.get(idx) || '';
    const curColor = game.world.neonSignColors.get(idx) || 'cyan';
    this.wrenchTitle.textContent = isNeon ? 'Custom Neon Sign Düzenle' : 'Tabela Düzenle (Sign)';
    this.wrenchBody.innerHTML = `
      <div class="menu-subinfo">${isNeon ? 'Parlayan neon tabela yazısı ve rengini seçin:' : 'Yaklaşınca görünecek tabela yazısını girin:'}</div>
      <input id="wrench-sign-input" type="text" maxlength="110" class="gt-input" value="${escapeHtml(current)}" />
      ${isNeon ? `
        <select id="wrench-neon-color" class="gt-select">
          <option value="purple" ${curColor === 'purple' ? 'selected' : ''}>🟣 Neon Mor</option>
          <option value="cyan" ${curColor === 'cyan' ? 'selected' : ''}>🔵 Neon Turkuaz</option>
          <option value="pink" ${curColor === 'pink' ? 'selected' : ''}>🌸 Neon Pembe</option>
          <option value="gold" ${curColor === 'gold' ? 'selected' : ''}>✨ Neon Altın</option>
        </select>
      ` : ''}
      <button id="wrench-sign-save" class="gt-btn gt-btn-gold">Kaydet</button>
    `;
    this._showModal(this.wrenchModal);
    const inp = document.getElementById('wrench-sign-input');
    setTimeout(() => inp.focus(), 30);
    document.getElementById('wrench-sign-save').onclick = () => {
      const txt = inp.value.trim();
      if (txt) game.world.signs.set(idx, txt);
      else game.world.signs.delete(idx);
      if (isNeon) {
        const colSel = document.getElementById('wrench-neon-color');
        if (colSel) game.world.neonSignColors.set(idx, colSel.value);
      }
      game.audio.playPlace();
      game.saveAll();
      this.closeModal(this.wrenchModal);
    };
  }

  _openLockModal(idx, item) {
    const game = this.game;
    const lock = game.world.locks.get(idx) || {
      itemId: item.id,
      owner: game.player.displayName,
      isPublic: false,
      radius: item.lockRadius,
      wholeWorld: item.lockWholeWorld,
    };
    this.wrenchTitle.textContent = `${item.name} Ayarları`;
    this.wrenchBody.innerHTML = `
      <div class="info-box">
        <div>Sahibi: <span class="mod-name-inline">${escapeHtml(lock.owner)}</span></div>
        <div>Koruma Alanı: <b>${lock.wholeWorld ? 'Tüm Dünya' : `${lock.radius * 2 + 1}×${lock.radius * 2 + 1} Kare`}</b></div>
      </div>
      <label class="mod-toggle">
        <span>Herkese Açık (Public)</span>
        <input id="wrench-lock-public" type="checkbox" ${lock.isPublic ? 'checked' : ''} />
      </label>
      <button id="wrench-lock-save" class="gt-btn gt-btn-gold">Ayarları Kaydet</button>
    `;
    this._showModal(this.wrenchModal);
    if (!game.ownsLock(lock)) {
      document.getElementById('wrench-lock-public').disabled = true;
      document.getElementById('wrench-lock-save').remove();
      return;
    }
    document.getElementById('wrench-lock-save').onclick = () => {
      lock.isPublic = document.getElementById('wrench-lock-public').checked;
      game.world.locks.set(idx, lock);
      game.audio.playLock();
      game.saveAll();
      this.closeModal(this.wrenchModal);
    };
  }

  _openDoorModal(idx, item) {
    const game = this.game;
    const door = game.world.doors.get(idx) || { targetWorld: '', label: '' };
    this.wrenchTitle.textContent = `${item.name} Bağlantısı`;
    this.wrenchBody.innerHTML = `
      <div class="menu-subinfo">Hedef dünya adını yazın:</div>
      <input id="wrench-door-target" type="text" maxlength="24" class="gt-input" placeholder="HEDEF DÜNYA (örn: PARKOUR)" value="${escapeHtml(door.targetWorld)}" />
      <div class="mod-row">
        <button id="wrench-door-save" class="gt-btn gt-btn-gold flex-1">Kaydet</button>
        <button id="wrench-door-enter" class="gt-btn flex-1">Kapıdan Gir</button>
      </div>
    `;
    this._showModal(this.wrenchModal);
    const inp = document.getElementById('wrench-door-target');
    document.getElementById('wrench-door-save').onclick = () => {
      const dest = inp.value.trim().toUpperCase().replace(/[^A-Z0-9_]/g, '');
      game.world.doors.set(idx, { targetWorld: dest, label: dest });
      game.audio.playPlace();
      game.saveAll();
      this.closeModal(this.wrenchModal);
    };
    document.getElementById('wrench-door-enter').onclick = () => {
      const dest = inp.value.trim().toUpperCase().replace(/[^A-Z0-9_]/g, '');
      this.closeModal(this.wrenchModal);
      if (dest) game.enterWorld(dest, true);
    };
  }


  // ================== FAZ 1 YENİ MAKİNE & MANTIK MODALLARI ==================
  _openAtmModal(idx) {
    const game = this.game;
    const world = game.world;
    if (!world.atms.has(idx)) world.atms.set(idx, { lastCollectMs: Date.now() });

    const render = () => {
      const ready = world.getAtmReadyGems(idx);
      const atm = world.atms.get(idx);
      const remSec = ready >= 100 ? 0 : Math.max(1, 20 - (Math.floor((Date.now() - atm.lastCollectMs) / 1000) % 20));
      this.wrenchTitle.textContent = 'ATM Machine (Otomatik Gem Üretici)';
      this.wrenchBody.innerHTML = `
        <div class="info-box">
          <div>Biriken Gem: <b style="color:#4ade80;font-size:16px;">${ready} / 100 Gem</b></div>
          <div style="margin-top:4px;">Üretim Hızı: <b>1 Gem / 20 saniye</b> ${ready < 100 ? `(Sonraki: ${remSec} sn)` : '(DOLU!)'}</div>
        </div>
        <button id="atm-btn-collect" class="gt-btn gt-btn-gold full-w" ${ready <= 0 ? 'disabled' : ''}>💎 ${ready} Gem Topla</button>
      `;
      document.getElementById('atm-btn-collect').onclick = () => {
        const amt = world.collectAtmGems(idx);
        if (amt > 0) {
          game.addGems(amt);
          game.audio.playGemPickup(100);
          const pc = game.player.getCenter();
          game.effects.addText(pc.x, pc.y - 20, `+${amt} Gem (ATM)`, '#4ade80', 11);
          world.recordSecurityEvent(`${game.player.displayName} ATM'den +${amt} Gem çekti.`);
          game.chat.addSystem(`ATM Machine'den +${amt} Gem toplandı!`, 'success');
          game.saveAll();
          render();
        }
      };
    };
    render();
    this._showModal(this.wrenchModal);
  }

  _openTackleModal(idx) {
    const game = this.game;
    const world = game.world;
    if (!world.tackleBoxes.has(idx)) world.tackleBoxes.set(idx, { lastCollectMs: Date.now() });

    const render = () => {
      const ready = world.getTackleReadyBaits(idx);
      this.wrenchTitle.textContent = 'Tackle Box (Otomatik Balık Yemi)';
      this.wrenchBody.innerHTML = `
        <div class="info-box">
          <div>Hazır Yem Sayısı: <b style="color:#38bdf8;font-size:15px;">${ready} / 20 Yem</b></div>
          <div style="margin-top:4px;">Üretim: Her <b>45 saniyede</b> Wiggly Worm, Shiny Lure veya Glow Bait üretir.</div>
        </div>
        <button id="tackle-btn-collect" class="gt-btn gt-btn-cyan full-w" ${ready <= 0 ? 'disabled' : ''}>🎣 ${ready} Yem Topla</button>
      `;
      document.getElementById('tackle-btn-collect').onclick = () => {
        const baits = world.collectTackleBaits(idx);
        if (baits.length > 0) {
          const counts = {};
          for (const b of baits) {
            game.inventory.addItem(b, 1);
            counts[b] = (counts[b] || 0) + 1;
          }
          const summary = Object.entries(counts).map(([id, c]) => `${c}x ${getItem(Number(id)).name}`).join(', ');
          game.audio.playItemPickup();
          game.refreshInventoryUI();
          game.saveAll();
          game.chat.addSystem(`Tackle Box'tan toplandı: ${summary}`, 'success');
          render();
        }
      };
    };
    render();
    this._showModal(this.wrenchModal);
  }

  _openGravityWellModal(idx) {
    const game = this.game;
    const world = game.world;
    if (!world.gravityWells.has(idx)) world.gravityWells.set(idx, { mode: 'low', enabled: true });
    const gw = world.gravityWells.get(idx);

    this.wrenchTitle.textContent = 'Gravity Well (Yerçekimi Alanı)';
    this.wrenchBody.innerHTML = `
      <div class="info-box">4.5 blok yarıçapında yerçekimini değiştirir.</div>
      <label class="mod-toggle"><span>Alan Aktif</span><input id="gw-enabled" type="checkbox" ${gw.enabled ? 'checked' : ''} /></label>
      <div class="mod-row">
        <select id="gw-mode" class="gt-select flex-1">
          <option value="low" ${gw.mode === 'low' ? 'selected' : ''}>Düşük Yerçekimi (%50 — Ay Yürüyüşü)</option>
          <option value="reverse" ${gw.mode === 'reverse' ? 'selected' : ''}>Ters Yerçekimi (-0.65x — Tavana Yükselme)</option>
        </select>
      </div>
      <button id="gw-save" class="gt-btn gt-btn-gold full-w">Kaydet</button>
    `;
    this._showModal(this.wrenchModal);
    document.getElementById('gw-save').onclick = () => {
      gw.enabled = document.getElementById('gw-enabled').checked;
      gw.mode = document.getElementById('gw-mode').value;
      world.gravityWells.set(idx, gw);
      game.audio.playLock();
      game.saveAll();
      this.closeModal(this.wrenchModal);
    };
  }

  _openTeleporterModal(idx) {
    const game = this.game;
    const world = game.world;
    if (!world.teleporters.has(idx)) world.teleporters.set(idx, { channel: 'A1' });
    const tp = world.teleporters.get(idx);

    this.wrenchTitle.textContent = 'Teleporter Pad Kanalı';
    this.wrenchBody.innerHTML = `
      <div class="info-box">Aynı Kanal ID'sine sahip 2 Teleporter Pad birbirine bağlanır. Üstünde <b>W/Yukarı</b> basarak ışınlanabilirsin.</div>
      <input id="tp-channel" type="text" maxlength="12" class="gt-input" value="${escapeHtml(tp.channel)}" placeholder="KANAL ID (örn: A1)" />
      <div class="mod-row">
        <button id="tp-save" class="gt-btn gt-btn-gold flex-1">Kanalı Kaydet</button>
        <button id="tp-warp" class="gt-btn gt-btn-cyan flex-1">Şimdi Işınlan</button>
      </div>
    `;
    this._showModal(this.wrenchModal);
    const inp = document.getElementById('tp-channel');
    document.getElementById('tp-save').onclick = () => {
      tp.channel = inp.value.trim().toUpperCase().replace(/[^A-Z0-9_]/g, '') || 'A1';
      world.teleporters.set(idx, tp);
      game.audio.playPlace();
      game.saveAll();
      this.closeModal(this.wrenchModal);
    };
    document.getElementById('tp-warp').onclick = () => {
      tp.channel = inp.value.trim().toUpperCase().replace(/[^A-Z0-9_]/g, '') || 'A1';
      world.teleporters.set(idx, tp);
      const dest = world.findLinkedTeleporter(idx);
      this.closeModal(this.wrenchModal);
      if (!dest) {
        game.chat.addSystem(`"${tp.channel}" kanalında eşleşen başka Teleporter Pad bulunamadı!`, 'error');
        return;
      }
      game.player.respawn(dest.tx, dest.ty);
      game.audio.playWarp();
      game.particles.spawnDiamondBurst(game.player.x + 10, game.player.y + 14, '#22d3ee');
    };
  }

  _openStorageChestModal(idx) {
    const game = this.game;
    const world = game.world;
    if (!world.storageChests.has(idx)) world.storageChests.set(idx, { items: [] });
    const chest = world.storageChests.get(idx);

    const render = () => {
      this.wrenchTitle.textContent = `Storage Chest (${chest.items.length} / 16 Slot)`;
      this.wrenchBody.innerHTML = '';

      const t1 = document.createElement('div');
      t1.className = 'mod-sec-lbl';
      t1.textContent = 'Sandıktaki Eşyalar (Almak için tıkla)';
      this.wrenchBody.appendChild(t1);

      const cList = document.createElement('div');
      cList.className = 'machine-list';
      if (chest.items.length === 0) {
        cList.innerHTML = '<div class="menu-subinfo">Sandık boş. Aşağıdan eşya bırakabilirsin.</div>';
      } else {
        chest.items.forEach((entry, i) => {
          const def = getItem(entry.itemId);
          const row = document.createElement('div');
          row.className = 'machine-item-row';
          const left = document.createElement('div');
          left.className = 'machine-item-left';
          left.appendChild(this._makeIconClone(entry.itemId));
          const sp = document.createElement('span');
          sp.textContent = `${def.name} ×${entry.count}`;
          left.appendChild(sp);
          const btn = document.createElement('button');
          btn.className = 'gt-btn gt-btn-sm gt-btn-gold';
          btn.textContent = 'Envantere Al';
          btn.onclick = () => {
            const added = game.inventory.addItem(entry.itemId, entry.count);
            entry.count -= added;
            if (entry.count <= 0) chest.items.splice(i, 1);
            game.audio.playItemPickup();
            game.refreshInventoryUI();
            game.saveAll();
            render();
          };
          row.append(left, btn);
          cList.appendChild(row);
        });
      }
      this.wrenchBody.appendChild(cList);

      const t2 = document.createElement('div');
      t2.className = 'mod-sec-lbl';
      t2.textContent = 'Envanterden Sandığa Koy';
      this.wrenchBody.appendChild(t2);

      const iList = document.createElement('div');
      iList.className = 'machine-list';
      for (const entry of game.inventory.items) {
        const def = getItem(entry.itemId);
        const row = document.createElement('div');
        row.className = 'machine-item-row';
        const left = document.createElement('div');
        left.className = 'machine-item-left';
        left.appendChild(this._makeIconClone(entry.itemId));
        const sp = document.createElement('span');
        sp.textContent = `${def.name} (${entry.count})`;
        left.appendChild(sp);
        const btn = document.createElement('button');
        btn.className = 'gt-btn gt-btn-sm gt-btn-cyan';
        btn.textContent = 'Depola';
        btn.onclick = () => {
          const existing = chest.items.find((c) => c.itemId === entry.itemId);
          if (!existing && chest.items.length >= 16) {
            game.chat.addSystem('Sandık dolu (maks 16 slot)!', 'error');
            return;
          }
          const move = existing ? Math.min(200 - existing.count, entry.count) : Math.min(200, entry.count);
          if (move <= 0) return;
          if (existing) existing.count += move;
          else chest.items.push({ itemId: entry.itemId, count: move });
          game.inventory.removeItem(entry.itemId, move);
          game.audio.playPlace();
          game.refreshInventoryUI();
          game.saveAll();
          render();
        };
        row.append(left, btn);
        iList.appendChild(row);
      }
      this.wrenchBody.appendChild(iList);
    };
    render();
    this._showModal(this.wrenchModal);
  }

  _openSecurityCameraModal(idx) {
    const game = this.game;
    const world = game.world;
    if (!world.securityCameras.has(idx)) world.securityCameras.set(idx, { logs: [] });
    const cam = world.securityCameras.get(idx);

    const render = () => {
      this.wrenchTitle.textContent = `Security Camera Kayıtları (${cam.logs.length})`;
      this.wrenchBody.innerHTML = '';
      const list = document.createElement('div');
      list.className = 'machine-list';
      if (cam.logs.length === 0) {
        list.innerHTML = '<div class="menu-subinfo">Henüz kaydedilmiş güvenlik olayı yok.</div>';
      } else {
        for (const entry of cam.logs) {
          const row = document.createElement('div');
          row.className = 'info-box';
          row.style.padding = '6px 9px';
          row.innerHTML = `<b style="color:#5ed2ff;">[${escapeHtml(entry.time)}]</b> ${escapeHtml(entry.text)}`;
          list.appendChild(row);
        }
      }
      this.wrenchBody.appendChild(list);

      const clr = document.createElement('button');
      clr.className = 'gt-btn gt-btn-sm gt-btn-danger full-w';
      clr.textContent = 'Kayıtları Temizle';
      clr.onclick = () => {
        cam.logs = [];
        game.saveAll();
        render();
      };
      this.wrenchBody.appendChild(clr);
    };
    render();
    this._showModal(this.wrenchModal);
  }

  _openBulletinBoardModal(idx) {
    const game = this.game;
    const world = game.world;
    if (!world.bulletinBoards.has(idx)) world.bulletinBoards.set(idx, { notes: [] });
    const board = world.bulletinBoards.get(idx);

    const render = () => {
      this.wrenchTitle.textContent = `Bulletin Board (${board.notes.length} / 10 Mesaj)`;
      this.wrenchBody.innerHTML = '';

      const list = document.createElement('div');
      list.className = 'machine-list';
      if (board.notes.length === 0) {
        list.innerHTML = '<div class="menu-subinfo">Panoda henüz not yok. İlk mesajı sen bırak!</div>';
      } else {
        board.notes.forEach((n, i) => {
          const row = document.createElement('div');
          row.className = 'machine-item-row';
          row.innerHTML = `<div><b style="color:#fef08a;">${escapeHtml(n.author)}</b>: ${escapeHtml(n.text)}</div>`;
          const del = document.createElement('button');
          del.className = 'gt-btn gt-btn-sm gt-btn-danger';
          del.textContent = 'Sil';
          del.onclick = () => {
            board.notes.splice(i, 1);
            game.saveAll();
            render();
          };
          if (!this.guest) row.appendChild(del);
          list.appendChild(row);
        });
      }
      this.wrenchBody.appendChild(list);

      const postRow = document.createElement('div');
      postRow.className = 'mod-row';
      postRow.innerHTML = `
        <input id="board-note-input" type="text" maxlength="90" class="gt-input gt-input-sm flex-1" placeholder="Panoya not yaz..." />
        <button id="board-note-post" class="gt-btn gt-btn-sm gt-btn-gold">As</button>
      `;
      this.wrenchBody.appendChild(postRow);
      document.getElementById('board-note-post').onclick = () => {
        const txt = document.getElementById('board-note-input').value.trim();
        if (!txt) return;
        board.notes.unshift({ author: game.player.displayName, text: txt, time: Date.now() });
        if (board.notes.length > 10) board.notes.length = 10;
        game.audio.playPlace();
        game.saveAll();
        render();
      };
    };
    render();
    this._showModal(this.wrenchModal);
  }

  _openNoteBlockModal(idx) {
    const game = this.game;
    const world = game.world;
    if (!world.noteBlocks.has(idx)) world.noteBlocks.set(idx, { pitch: 'C4', inst: 'piano' });
    const nb = world.noteBlocks.get(idx);
    const pitches = ['C4', 'D4', 'E4', 'F4', 'G4', 'A4', 'B4', 'C5'];

    this.wrenchTitle.textContent = 'Note Block (Müzik Bloğu)';
    this.wrenchBody.innerHTML = `
      <div class="mod-row">
        <select id="nb-pitch" class="gt-select flex-1">
          ${pitches.map((p) => `<option value="${p}" ${nb.pitch === p ? 'selected' : ''}>Nota: ${p}</option>`).join('')}
        </select>
        <select id="nb-inst" class="gt-select flex-1">
          <option value="piano" ${nb.inst === 'piano' ? 'selected' : ''}>Piyano</option>
          <option value="8bit" ${nb.inst === '8bit' ? 'selected' : ''}>8-Bit Chiptune</option>
          <option value="bass" ${nb.inst === 'bass' ? 'selected' : ''}>Bas</option>
        </select>
      </div>
      <div class="mod-row">
        <button id="nb-test" class="gt-btn gt-btn-cyan flex-1">♪ Çal (Test)</button>
        <button id="nb-save" class="gt-btn gt-btn-gold flex-1">Kaydet</button>
      </div>
    `;
    this._showModal(this.wrenchModal);
    document.getElementById('nb-test').onclick = () => {
      game.audio.playNote(document.getElementById('nb-pitch').value, document.getElementById('nb-inst').value);
    };
    document.getElementById('nb-save').onclick = () => {
      nb.pitch = document.getElementById('nb-pitch').value;
      nb.inst = document.getElementById('nb-inst').value;
      world.noteBlocks.set(idx, nb);
      game.audio.playNote(nb.pitch, nb.inst);
      game.saveAll();
      this.closeModal(this.wrenchModal);
    };
  }


  _openStationPreviewModal(item) {
    this.wrenchTitle.textContent = item.name;
    this.wrenchBody.innerHTML = `
      <div class="info-box">
        <div style="font-size:14px;font-weight:800;color:#fef08a;margin-bottom:5px;">${escapeHtml(item.name)}</div>
        <div>${escapeHtml(item.desc)}</div>
        <div style="margin-top:7px;color:#5ed2ff;font-size:11px;">Durum: <b>Dünyaya yerleştirildi &amp; hazır!</b> (Paket 4 tarif/meslek güncellemesiyle tam etkileşimli mini oyun açılacak)</div>
      </div>
    `;
    this._showModal(this.wrenchModal);
  }

  _openTrophyModal() {
    const game = this.game;
    const prog = game.progression;
    const bestPk = prog.parkourBestMs[game.world.name];
    const pct = Math.round((prog.discoveredRecipes.size / Math.max(1, SPLICING_RECIPES.length)) * 100);
    this.wrenchTitle.textContent = 'Trophy Pedestal (Rekor Sergisi)';
    this.wrenchBody.innerHTML = `
      <div class="info-box">
        <div>Sahibi: <span class="mod-name-inline">${escapeHtml(game.player.displayName)}</span> (Level <b>${prog.level}</b>)</div>
        <div>Kırılan Blok: <b>${prog.stats.blocksBroken}</b> &bull; Hasat: <b>${prog.stats.treesHarvested}</b></div>
        <div>Codex Keşfi: <b>%${pct}</b> (${prog.discoveredRecipes.size}/${SPLICING_RECIPES.length} Tarif)</div>
        <div>Balık Rekoru: <b>${prog.stats.bestFishLb ? `${prog.stats.bestFishLb} lb` : 'Henüz yok'}</b> &bull; Parkur Rekoru: <b>${bestPk ? `${(bestPk / 1000).toFixed(2)} sn` : 'Henüz yok'}</b></div>
      </div>
    `;
    this._showModal(this.wrenchModal);
  }

  // ================== 8. NPC MINI MENU & 2 AŞAMALI TRADE ==================
  openNpcMiniMenu(npc) {
    const game = this.game;
    this.wrenchTitle.textContent = `Growtopian: ${npc.name}`;
    this.wrenchBody.innerHTML = `
      <div class="info-box">
        <div>Oyuncu: <b>${escapeHtml(npc.name)}</b> (Aktif Ticaret Botu)</div>
        <div>Son Sözü: <i>"${escapeHtml(npc.speechText || npc.phrases[0])}"</i></div>
      </div>
      <button id="npc-btn-trade" class="gt-btn gt-btn-green full-w">🤝 Trade (Takas Başlat)</button>
      <button id="npc-btn-ban" class="gt-btn gt-btn-danger full-w">⚡ Mod Ban (730 Gün Banla)</button>
    `;
    this._showModal(this.wrenchModal);

    document.getElementById('npc-btn-trade').onclick = () => {
      this.closeModal(this.wrenchModal);
      this.openTradeWindow(npc);
    };
    document.getElementById('npc-btn-ban').onclick = () => {
      this.closeModal(this.wrenchModal);
      game.banNpcWithLightning(npc);
    };
  }

  openTradeWindow(npc) {
    this._tradeState = {
      npc,
      playerSlots: [null, null, null, null],
      npcSlots: [null, null, null, null],
      phase: 1,
    };
    this._renderTradeWindow();
    this._showModal(this.tradeModal);
  }

  _recomputeNpcTradeOffer() {
    const st = this._tradeState;
    if (!st) return;
    const offer = NpcManager.computeCounterOffer(st.npc, st.playerSlots);
    st.npcSlots = [null, null, null, null];
    offer.slice(0, 4).forEach((entry, i) => { st.npcSlots[i] = entry; });
    st.phase = 1;
  }

  _renderTradeWindow() {
    const game = this.game;
    const st = this._tradeState;
    if (!st) return;

    this.hideTooltip();
    this.tradeTitle.textContent = `TRADE — ${game.player.displayName} ↔ ${st.npc.name}`;
    this.tradeBody.innerHTML = '';

    const cols = document.createElement('div');
    cols.className = 'trade-columns';

    const leftSide = document.createElement('div');
    leftSide.className = 'trade-side' + (st.phase === 2 ? ' accepted' : '');
    leftSide.innerHTML = `<div class="trade-side-title"><span>${escapeHtml(game.player.displayName)}</span><span>${st.phase === 2 ? '✓ ACCEPTED' : 'Teklifin'}</span></div>`;
    const pGrid = document.createElement('div');
    pGrid.className = 'trade-slots';

    st.playerSlots.forEach((slot, idx) => {
      const box = document.createElement('div');
      box.className = 'trade-slot';
      if (slot) {
        box.appendChild(this._makeIconClone(slot.itemId));
        const cnt = document.createElement('span');
        cnt.className = 'slot-count';
        cnt.textContent = String(slot.count);
        box.appendChild(cnt);
        this.bindItemTooltip(box, slot.itemId, 'Kaldırmak için tıkla');
        box.onclick = () => {
          st.playerSlots[idx] = null;
          this._recomputeNpcTradeOffer();
          this._renderTradeWindow();
        };
      }
      pGrid.appendChild(box);
    });
    leftSide.appendChild(pGrid);

    const rightSide = document.createElement('div');
    rightSide.className = 'trade-side' + (st.phase === 2 ? ' accepted' : '');
    rightSide.innerHTML = `<div class="trade-side-title"><span>${escapeHtml(st.npc.name)}</span><span>${st.phase === 2 ? '✓ ACCEPTED' : 'Karşı Teklif'}</span></div>`;
    const nGrid = document.createElement('div');
    nGrid.className = 'trade-slots';

    st.npcSlots.forEach((slot) => {
      const box = document.createElement('div');
      box.className = 'trade-slot';
      if (slot) {
        box.appendChild(this._makeIconClone(slot.itemId));
        const cnt = document.createElement('span');
        cnt.className = 'slot-count';
        cnt.textContent = String(slot.count);
        box.appendChild(cnt);
        this.bindItemTooltip(box, slot.itemId, `${st.npc.name} teklifi`);
      }
      nGrid.appendChild(box);
    });
    rightSide.appendChild(nGrid);

    cols.append(leftSide, rightSide);
    this.tradeBody.appendChild(cols);

    const pickTitle = document.createElement('div');
    pickTitle.className = 'mod-section-title';
    pickTitle.textContent = 'Envanterinden Takasa Eşya Ekle (Tıkla = Ekle)';
    this.tradeBody.appendChild(pickTitle);

    const picker = document.createElement('div');
    picker.className = 'trade-picker';
    const tradable = game.inventory.items.filter(
      (e) => e.itemId !== ITEM_ID.MAGPLANT_REMOTE && e.itemId !== ITEM_ID.BAN_WAND
    );

    if (tradable.length === 0) {
      picker.innerHTML = '<div class="menu-subinfo">Envanterinde takas edilecek eşya yok.</div>';
    } else {
      for (const entry of tradable) {
        const alreadyOffered = st.playerSlots.reduce(
          (sum, s) => (s && s.itemId === entry.itemId ? sum + s.count : sum),
          0
        );
        const remaining = entry.count - alreadyOffered;
        if (remaining <= 0) continue;

        const btn = document.createElement('div');
        btn.className = 'inv-slot';
        btn.appendChild(this._makeIconClone(entry.itemId));
        const cnt = document.createElement('span');
        cnt.className = 'slot-count';
        cnt.textContent = String(remaining);
        btn.appendChild(cnt);
        this.bindItemTooltip(btn, entry.itemId, `Takasa eklemek için tıkla (Mevcut: ${remaining})`);

        btn.onclick = () => {
          const existingSlot = st.playerSlots.find((s) => s && s.itemId === entry.itemId);
          const addAmt = Math.min(remaining, remaining >= 50 ? 50 : remaining >= 10 ? 10 : remaining);
          if (existingSlot) {
            existingSlot.count += addAmt;
          } else {
            const emptyIdx = st.playerSlots.findIndex((s) => !s);
            if (emptyIdx === -1) return;
            st.playerSlots[emptyIdx] = { itemId: entry.itemId, count: addAmt };
          }
          this._recomputeNpcTradeOffer();
          this._renderTradeWindow();
        };
        picker.appendChild(btn);
      }
    }
    this.tradeBody.appendChild(picker);

    const hasPlayerOffer = st.playerSlots.some((s) => s && s.count > 0);
    const hasNpcOffer = st.npcSlots.some((s) => s && s.count > 0);
    const footRow = document.createElement('div');
    footRow.className = 'mod-row';

    if (st.phase === 1) {
      const acceptBtn = document.createElement('button');
      acceptBtn.className = 'gt-btn gt-btn-gold flex-1';
      acceptBtn.disabled = !hasPlayerOffer || !hasNpcOffer;
      acceptBtn.textContent = '1. Aşama: Accept (Teklifi Onayla)';
      acceptBtn.onclick = () => {
        st.phase = 2;
        game.audio.playPlace();
        this._renderTradeWindow();
      };
      footRow.appendChild(acceptBtn);
    } else {
      const doBtn = document.createElement('button');
      doBtn.className = 'gt-btn gt-btn-green flex-1';
      doBtn.textContent = '✓ 2. Aşama: Do The Trade! (Takası Tamamla)';
      doBtn.onclick = () => this._executeTrade();
      footRow.appendChild(doBtn);
    }

    const cancelBtn = document.createElement('button');
    cancelBtn.className = 'gt-btn gt-btn-danger';
    cancelBtn.textContent = 'İptal';
    cancelBtn.onclick = () => this.closeModal(this.tradeModal);
    footRow.appendChild(cancelBtn);
    this.tradeBody.appendChild(footRow);
  }

  _executeTrade() {
    const game = this.game;
    const st = this._tradeState;
    if (!st) return;

    for (const s of st.playerSlots) {
      if (!s) continue;
      if (game.inventory.getCount(s.itemId) < s.count) {
        game.chat.addSystem('Takas iptal edildi: Envanterde yeterli eşya kalmadı!', 'error');
        this.closeModal(this.tradeModal);
        return;
      }
    }
    for (const s of st.playerSlots) {
      if (s) game.inventory.removeItem(s.itemId, s.count);
    }

    const receivedLabels = [];
    for (const s of st.npcSlots) {
      if (!s) continue;
      game.inventory.addItem(s.itemId, s.count);
      receivedLabels.push(`${s.count}x ${getItem(s.itemId).name}`);
    }

    const pc = game.player.getCenter();
    game.particles.spawnSpliceSparkles(pc.x, pc.y);
    game.effects.addText(pc.x, pc.y - 26, 'TRADE COMPLETE!', '#4ade80', 11);
    game.audio.playTradeSuccess();
    game.progression.recordAction('trade', 1);
    game.grantXp(25, pc.x, pc.y - 12);

    st.npc.speechText = 'Teşekkürler, güzel takastı!';
    st.npc.speechTimer = 4.5;
    game.chat.addSystem(`${st.npc.name} ile takas tamamlandı! Kazanılan: ${receivedLabels.join(', ')}`, 'success');

    this.closeModal(this.tradeModal);
    game.refreshInventoryUI();
    game.saveAll();
  }

  // ================== 9. PROFİL & GARDIROP ==================
  openProfileModal() {
    const game = this.game;
    const prog = game.progression;

    const render = () => {
      this.hideTooltip();
      this.profileBody.innerHTML = '';
      const nextXp = prog.getXpForNextLevel();

      const stats = document.createElement('div');
      stats.className = 'profile-stats-grid';
      const activeVisItem = game.inventory.getLatestVisualPunchEffectItem();
      const power = game.player.getPunchPower();
      const multi = game.player.hasMultiBreak() ? ' + 3-Blok' : '';
      stats.innerHTML = `
        <div class="info-box">Oyuncu: <span class="mod-name-inline">${escapeHtml(game.player.displayName)}</span><br/>Seviye: <b>Level ${prog.level}</b> (${prog.xp}/${nextXp} XP)</div>
        <div class="info-box">Aktif Vuruş Efekti: <b>${activeVisItem ? escapeHtml(activeVisItem.name) : 'Standart Yumruk'}</b><br/>Kırma Gücü: <b>${power}x Hız${multi}</b></div>
        <div class="info-box">Kırılan Blok: <b>${prog.stats.blocksBroken}</b> &bull; Hasat: <b>${prog.stats.treesHarvested}</b></div>
        <div class="info-box">Growtoken: <b>${prog.growtokens}</b> &bull; Tarif: <b>${prog.discoveredRecipes.size}/${SPLICING_RECIPES.length}</b></div>
      `;
      this.profileBody.appendChild(stats);

      const skinTitle = document.createElement('div');
      skinTitle.className = 'mod-section-title';
      skinTitle.textContent = 'Ten Rengi Seçici (6 Klasik Ton)';
      this.profileBody.appendChild(skinTitle);

      const swatchRow = document.createElement('div');
      swatchRow.className = 'skin-swatch-row';
      for (const tone of SKIN_TONES) {
        const sw = document.createElement('div');
        sw.className = 'skin-swatch' + (prog.skinTone === tone.id ? ' active' : '');
        sw.style.background = tone.base;
        sw.title = tone.name;
        sw.onclick = () => {
          prog.skinTone = tone.id;
          game.player.skinTone = tone.id;
          game.audio.playPlace();
          game.saveAll();
          render();
        };
        swatchRow.appendChild(sw);
      }
      this.profileBody.appendChild(swatchRow);

      const wardTitle = document.createElement('div');
      wardTitle.className = 'mod-section-title';
      wardTitle.textContent = 'Takılı Kozmetikler (Çıkarmak için slota tıkla)';
      this.profileBody.appendChild(wardTitle);

      const grid = document.createElement('div');
      grid.className = 'wardrobe-grid';
      for (const slot of EQUIP_SLOTS) {
        const itemId = game.inventory.equipped[slot];
        const cell = document.createElement('div');
        cell.className = 'wardrobe-slot';
        const lbl = document.createElement('div');
        lbl.className = 'wardrobe-slot-label';
        lbl.textContent = SLOT_LABELS[slot];
        cell.appendChild(lbl);

        if (itemId) {
          cell.appendChild(this._makeIconClone(itemId));
          const nm = document.createElement('div');
          nm.className = 'wardrobe-slot-item';
          nm.textContent = getItem(itemId).name;
          cell.appendChild(nm);
          this.bindItemTooltip(cell, itemId, 'Çıkarmak için tıkla');
          cell.onclick = () => {
            game.inventory.unequipSlot(slot);
            game.audio.playPlace();
            game.refreshInventoryUI();
            game.saveAll();
            render();
          };
        } else {
          const em = document.createElement('div');
          em.className = 'wardrobe-slot-item';
          em.style.color = '#64748b';
          em.textContent = 'Boş';
          cell.appendChild(em);
        }
        grid.appendChild(cell);
      }
      this.profileBody.appendChild(grid);
    };

    render();
    this._showModal(this.profileModal);
  }

  // ================== 10. TAM OYUN İÇİ WIKI ANSİKLOPEDİSİ (CODEX) ==================
  openGrowpediaModal(initialItemId = null) {
    if (initialItemId) {
      this._codexTab = 'items';
      this._codexSelectedItemId = initialItemId;
    }
    const game = this.game;
    const prog = game.progression;
    const allItems = getAllSpawnableItems().filter((it) => !it.isSeed);

    const render = () => {
      this.hideTooltip();
      const totalRec = SPLICING_RECIPES.length;
      const pct = Math.round((prog.discoveredRecipes.size / Math.max(1, totalRec)) * 100);
      this.growpediaProgress.textContent = `%${pct} Keşfedildi (${prog.discoveredRecipes.size}/${totalRec})`;
      this.growpediaBody.innerHTML = '';

      // 6 Wiki Sekmesi
      const tabBar = document.createElement('div');
      tabBar.className = 'pill-tabs wrap-pills';
      tabBar.style.marginBottom = '10px';
      const tabs = [
        ['items', `📦 Eşyalar (${allItems.length})`],
        ['splice', `🌱 Aşılama (${totalRec})`],
        ['chem', '🧪 Kimya & Yemek'],
        ['roles', '🎓 Meslekler'],
        ['events', '🎉 Festivaller & Relics'],
        ['ach', '🏆 Başarımlar'],
      ];
      for (const [key, lbl] of tabs) {
        const b = document.createElement('button');
        b.className = 'pill-tab' + (this._codexTab === key ? ' active' : '');
        b.textContent = lbl;
        b.onclick = () => {
          this._codexTab = key;
          render();
        };
        tabBar.appendChild(b);
      }
      this.growpediaBody.appendChild(tabBar);

      // TAB 1: EŞYALAR & BLOKLAR (64×64 Detay + Ebeveynler + Çocuklar)
      if (this._codexTab === 'items') {
        const bar = document.createElement('div');
        bar.className = 'mod-row';
        bar.style.marginBottom = '8px';
        bar.innerHTML = `<input id="gp-search" type="text" class="gt-input gt-input-sm flex-1" placeholder="180+ eşya, blok, farmable, ejderha, makine ara..." value="${escapeHtml(this._growpediaQuery)}" />`;
        this.growpediaBody.appendChild(bar);

        const q = this._growpediaQuery.trim().toLowerCase();
        const filtered = allItems.filter((it) => !q || it.name.toLowerCase().includes(q) || (it.key && it.key.toLowerCase().includes(q)) || (it.desc || '').toLowerCase().includes(q));

        const layout = document.createElement('div');
        layout.className = 'codex-split';

        const grid = document.createElement('div');
        grid.className = 'codex-item-grid';

        if (!this._codexSelectedItemId || !filtered.some((x) => x.id === this._codexSelectedItemId)) {
          if (filtered.length > 0) this._codexSelectedItemId = filtered[0].id;
        }

        for (const it of filtered) {
          const cell = document.createElement('div');
          cell.className = 'mod-item-cell' + (it.id === this._codexSelectedItemId ? ' selected' : '');
          cell.appendChild(this._makeIconClone(it.id));
          const sp = document.createElement('span');
          sp.textContent = it.name;
          cell.appendChild(sp);
          cell.onclick = () => {
            this._codexSelectedItemId = it.id;
            render();
          };
          grid.appendChild(cell);
        }

        // Sağ 64×64 Detay Kartı (Ebeveynler & Çocuklar Tıklanabilir!)
        const detail = document.createElement('div');
        detail.className = 'codex-detail-pane';
        const sel = this._codexSelectedItemId ? getItem(this._codexSelectedItemId) : null;
        if (sel) {
          const meta = getItemTypeMeta(sel);
          const top = document.createElement('div');
          top.className = 'codex-detail-head';
          const bigIcon = this._makeIconClone(sel.id);
          bigIcon.className = 'codex-icon-64';
          top.appendChild(bigIcon);
          const info = document.createElement('div');
          info.innerHTML = `
            <div style="font-size:15px;font-weight:900;color:#fef08a;">${escapeHtml(sel.name)}</div>
            <div style="font-size:11px;color:${meta.color};font-weight:800;margin-top:2px;">${meta.label} &bull; Tier ${sel.tier || 1} &bull; Rarity ${sel.rarity}</div>
            <div style="font-size:11px;color:#94a3b8;margin-top:2px;">${sel.farmable ? `Büyüme: ${sel.growTime} sn &bull; Gem: %${Math.round((sel.gemChance || 0) * 100)}` : 'Özel / Store / Makine Eşyası'}</div>
          `;
          top.appendChild(info);
          detail.appendChild(top);

          const desc = document.createElement('div');
          desc.className = 'info-box';
          desc.textContent = sel.desc || 'GrowSandbox eşyası.';
          detail.appendChild(desc);

          // EBEVEYNLER (Parents)
          const parents = getRecipesForResult(sel.id);
          const pTitle = document.createElement('div');
          pTitle.className = 'mod-sec-lbl';
          pTitle.textContent = `Ebeveynler (Üretim Tarifleri: ${parents.length})`;
          detail.appendChild(pTitle);

          if (parents.length === 0) {
            const em = document.createElement('div');
            em.style.fontSize = '11px';
            em.style.color = '#94a3b8';
            em.textContent = sel.rarity <= 3 ? 'Dünyadan doğal olarak kazılarak bulunur.' : 'Store, Etkinlik veya Mod Spawner üzerinden elde edilir.';
            detail.appendChild(em);
          } else {
            for (const [aId, bId] of parents) {
              const row = document.createElement('div');
              row.className = 'codex-link-row';
              const aBtn = document.createElement('button');
              aBtn.className = 'cmd-chip';
              aBtn.textContent = `${getItem(aId).name} Seed`;
              aBtn.onclick = () => { this._codexSelectedItemId = aId; render(); };
              const bBtn = document.createElement('button');
              bBtn.className = 'cmd-chip';
              bBtn.textContent = `${getItem(bId).name} Seed`;
              bBtn.onclick = () => { this._codexSelectedItemId = bId; render(); };
              row.append(aBtn, document.createTextNode(' + '), bBtn);
              detail.appendChild(row);
            }
          }

          // ÇOCUKLAR (Children)
          const children = getRecipesUsingIngredient(sel.id);
          const cTitle = document.createElement('div');
          cTitle.className = 'mod-sec-lbl';
          cTitle.textContent = `Çocuklar (Kullanıldığı Tarifler: ${children.length})`;
          detail.appendChild(cTitle);

          if (children.length === 0) {
            const em = document.createElement('div');
            em.style.fontSize = '11px';
            em.style.color = '#94a3b8';
            em.textContent = 'Başka bir Splicing tarifinde bileşen olarak kullanılmaz.';
            detail.appendChild(em);
          } else {
            const cWrap = document.createElement('div');
            cWrap.className = 'cmd-chips';
            for (const [aId, bId, rId] of children.slice(0, 12)) {
              const partner = aId === sel.id ? bId : aId;
              const chip = document.createElement('button');
              chip.className = 'cmd-chip';
              chip.textContent = `+ ${getItem(partner).name} → ${getItem(rId).name}`;
              chip.onclick = () => { this._codexSelectedItemId = rId; render(); };
              cWrap.appendChild(chip);
            }
            detail.appendChild(cWrap);
          }
        }

        layout.append(grid, detail);
        this.growpediaBody.appendChild(layout);

        const searchInp = document.getElementById('gp-search');
        searchInp.oninput = () => {
          this._growpediaQuery = searchInp.value;
          render();
          const nextInp = document.getElementById('gp-search');
          nextInp.focus();
          nextInp.setSelectionRange(nextInp.value.length, nextInp.value.length);
        };
        return;
      }

      // TAB 2: AŞILAMA AĞACI (161 TARİF)
      if (this._codexTab === 'splice') {
        const bar = document.createElement('div');
        bar.className = 'mod-row';
        bar.innerHTML = `
          <input id="gp-search" type="text" class="gt-input gt-input-sm flex-1" placeholder="Tarif veya blok adı ara..." value="${escapeHtml(this._growpediaQuery)}" />
          <select id="gp-filter" class="gt-select" style="max-width:140px;">
            <option value="all" ${this._growpediaFilter === 'all' ? 'selected' : ''}>Tümü (${totalRec})</option>
            <option value="unlocked" ${this._growpediaFilter === 'unlocked' ? 'selected' : ''}>Açılanlar</option>
            <option value="locked" ${this._growpediaFilter === 'locked' ? 'selected' : ''}>Kilitli (???)</option>
          </select>
        `;
        this.growpediaBody.appendChild(bar);

        const grid = document.createElement('div');
        grid.className = 'growpedia-grid';
        const q = this._growpediaQuery.trim().toLowerCase();

        SPLICING_RECIPES.forEach(([aId, bId, resId], idx) => {
          const unlocked = prog.discoveredRecipes.has(idx);
          if (this._growpediaFilter === 'unlocked' && !unlocked) return;
          if (this._growpediaFilter === 'locked' && unlocked) return;

          const aItem = getItem(aId);
          const bItem = getItem(bId);
          const rItem = getItem(resId);
          if (q) {
            if (!unlocked) return;
            const hay = `${aItem.name} ${bItem.name} ${rItem.name}`.toLowerCase();
            if (!hay.includes(q)) return;
          }

          const card = document.createElement('div');
          card.className = 'recipe-card ' + (unlocked ? 'unlocked' : 'locked');
          if (unlocked) {
            card.style.cursor = 'pointer';
            const pA = document.createElement('div');
            pA.className = 'recipe-part';
            pA.appendChild(this._makeIconClone(getSeedId(aId)));
            pA.appendChild(document.createTextNode(aItem.name));

            const pB = document.createElement('div');
            pB.className = 'recipe-part';
            pB.appendChild(this._makeIconClone(getSeedId(bId)));
            pB.appendChild(document.createTextNode(bItem.name));

            const pR = document.createElement('div');
            pR.className = 'recipe-part';
            pR.appendChild(this._makeIconClone(resId));
            const rName = document.createElement('b');
            rName.style.color = '#86efac';
            rName.textContent = rItem.name;
            pR.appendChild(rName);

            card.append(pA, document.createTextNode('+'), pB, document.createTextNode('='), pR);
            card.onclick = () => {
              this._codexTab = 'items';
              this._codexSelectedItemId = resId;
              render();
            };
          } else {
            card.innerHTML = `<span style="color:#94a3b8;">??? Seed + ??? Seed = <b>???</b> (Aşılayarak keşfet!)</span>`;
          }
          grid.appendChild(card);
        });
        this.growpediaBody.appendChild(grid);

        const searchInp = document.getElementById('gp-search');
        searchInp.oninput = () => {
          this._growpediaQuery = searchInp.value;
          render();
          const nextInp = document.getElementById('gp-search');
          nextInp.focus();
          nextInp.setSelectionRange(nextInp.value.length, nextInp.value.length);
        };
        document.getElementById('gp-filter').onchange = (e) => {
          this._growpediaFilter = e.target.value;
          render();
        };
        return;
      }

      // TAB 3: CANLI 10 KİMYA & 6 YEMEK TARİFİ
      if (this._codexTab === 'chem') {
        const wrap = document.createElement('div');
        wrap.className = 'menu-stack';
        const h1 = document.createElement('div');
        h1.className = 'mod-sec-lbl';
        h1.textContent = `🧪 Chemical Combiner Tarifleri (${CHEM_RECIPES_LIVE.length} Aktif Tarif)`;
        wrap.appendChild(h1);

        for (const r of CHEM_RECIPES_LIVE) {
          const outDef = getItem(r.outputId);
          const row = document.createElement('div');
          row.className = 'recipe-card unlocked';
          const left = document.createElement('div');
          left.className = 'recipe-part';
          r.inputs.forEach((inId, idx) => {
            if (idx > 0) left.appendChild(document.createTextNode(' + '));
            left.appendChild(this._makeIconClone(inId));
            left.appendChild(document.createTextNode(getItem(inId).name.replace(' Chemical', '')));
          });
          const right = document.createElement('div');
          right.className = 'recipe-part';
          right.appendChild(this._makeIconClone(r.outputId));
          const b = document.createElement('b');
          b.style.color = '#4ade80';
          b.textContent = r.label;
          right.appendChild(b);
          row.title = outDef.desc;
          row.append(left, document.createTextNode(' = '), right);
          wrap.appendChild(row);
        }

        const h2 = document.createElement('div');
        h2.className = 'mod-sec-lbl';
        h2.style.marginTop = '8px';
        h2.textContent = `🍳 Home Oven Aşçılık Tarifleri (${COOK_RECIPES_LIVE.length} Aktif Tarif)`;
        wrap.appendChild(h2);

        for (const r of COOK_RECIPES_LIVE) {
          const outDef = getItem(r.outputId);
          const row = document.createElement('div');
          row.className = 'recipe-card unlocked';
          const left = document.createElement('div');
          left.className = 'recipe-part';
          r.inputs.forEach((inId, idx) => {
            if (idx > 0) left.appendChild(document.createTextNode(' + '));
            left.appendChild(this._makeIconClone(inId));
            left.appendChild(document.createTextNode(getItem(inId).name.split(' ')[0]));
          });
          const heatBadge = document.createElement('span');
          heatBadge.style.cssText = 'color:#fde047;margin-left:5px;font-weight:700;';
          heatBadge.textContent = `[${r.heatLabel}]`;
          left.appendChild(heatBadge);

          const right = document.createElement('div');
          right.className = 'recipe-part';
          right.appendChild(this._makeIconClone(r.outputId));
          const b = document.createElement('b');
          b.style.color = '#fef08a';
          b.textContent = outDef.name;
          right.appendChild(b);
          row.title = outDef.desc;
          row.append(left, document.createTextNode(' = '), right);
          wrap.appendChild(row);
        }

        this.growpediaBody.appendChild(wrap);
        return;
      }

      // TAB 4: MESLEKLER & ROLLER
      if (this._codexTab === 'roles') {
        const grid = document.createElement('div');
        grid.className = 'guide-grid';
        for (const role of ROLE_SYSTEM) {
          const card = document.createElement('div');
          card.className = 'info-box';
          card.innerHTML = `
            <div style="font-size:13.5px;font-weight:900;color:#fef08a;">${escapeHtml(role.name)}</div>
            <div style="font-size:11px;color:#5ed2ff;margin:3px 0;">Unvan: <b>${escapeHtml(role.title)}</b> &bull; Maks Seviye: ${role.maxLv} &bull; ${escapeHtml(role.status)}</div>
            <div style="font-size:11.5px;color:#cbd5e1;">${escapeHtml(role.perk)}</div>
          `;
          grid.appendChild(card);
        }
        this.growpediaBody.appendChild(grid);
        return;
      }

      // TAB 5: FESTİVALLER & ANCIENT RELICS
      if (this._codexTab === 'events') {
        const wrap = document.createElement('div');
        wrap.className = 'menu-stack';
        const h1 = document.createElement('div');
        h1.className = 'mod-sec-lbl';
        h1.textContent = '🎉 8 Sezonluk Festival Takvimi';
        wrap.appendChild(h1);
        const grid = document.createElement('div');
        grid.className = 'guide-grid';
        for (const ev of EVENTS_CALENDAR) {
          const c = document.createElement('div');
          c.className = 'info-box';
          c.innerHTML = `<b>${ev.icon} ${escapeHtml(ev.name)}</b><div style="color:#cbd5e1;margin-top:3px;">${escapeHtml(ev.desc)}</div>`;
          grid.appendChild(c);
        }
        wrap.appendChild(grid);
        const h2 = document.createElement('div');
        h2.className = 'mod-sec-lbl';
        h2.textContent = '✨ Ancient Relics (Omuz Eserleri — Faz 4)';
        wrap.appendChild(h2);
        const rGrid = document.createElement('div');
        rGrid.className = 'guide-grid';
        for (const rel of RELIC_DB) {
          const c = document.createElement('div');
          c.className = 'info-box';
          c.innerHTML = `<b style="color:${rel.color};">${escapeHtml(rel.name)}</b><div style="color:#cbd5e1;margin-top:3px;">${escapeHtml(rel.desc)}</div>`;
          rGrid.appendChild(c);
        }
        wrap.appendChild(rGrid);
        this.growpediaBody.appendChild(wrap);
        return;
      }

      // TAB 6: BAŞARIMLAR (CANLI KONTROL)
      if (this._codexTab === 'ach') {
        const grid = document.createElement('div');
        grid.className = 'guide-grid';
        for (const a of ACHIEVEMENTS_DB) {
          const done = Boolean(a.check && a.check(game));
          const c = document.createElement('div');
          c.className = 'info-box';
          c.style.borderColor = done ? 'rgba(74, 222, 128, 0.7)' : 'rgba(94, 210, 255, 0.22)';
          c.innerHTML = `
            <div style="display:flex;justify-content:space-between;align-items:center;">
              <b style="color:${done ? '#4ade80' : '#fef08a'};">${done ? '✓ ' : '🔒 '}${escapeHtml(a.name)}</b>
              <span style="font-size:10px;color:#5ed2ff;">${escapeHtml(a.reward)}</span>
            </div>
            <div style="color:#cbd5e1;margin-top:4px;">${escapeHtml(a.desc)}</div>
          `;
          grid.appendChild(c);
        }
        this.growpediaBody.appendChild(grid);
      }
    };

    render();
    this._showModal(this.growpediaModal);
  }

  // ================== 11. GÜNLÜK GÖREVLER ==================
  openQuestModal() {
    const game = this.game;
    const prog = game.progression;
    prog._ensureDailyQuests();

    const render = () => {
      this.questBody.innerHTML = '';
      const head = document.createElement('div');
      head.className = 'info-box';
      head.innerHTML = `Tarih: <b>${prog.questDate}</b> &bull; Görevleri tamamlayarak <b>Growtoken</b> ve <b>Gem</b> kazan!`;
      this.questBody.appendChild(head);

      for (const q of prog.dailyQuests) {
        const card = document.createElement('div');
        card.className = 'quest-card' + (q.completed ? ' done' : '');

        const currentCount = q.type === 'deliver' ? game.inventory.getCount(q.itemId) : q.progress;
        const canClaim = !q.completed && currentCount >= q.target;

        card.innerHTML = `
          <div class="quest-title">${escapeHtml(q.label)}</div>
          <div class="quest-meta">
            <span>İlerleme: <b>${Math.min(currentCount, q.target)} / ${q.target}</b></span>
            <span>Ödül: <b>+${q.tokenReward} Growtoken, +${q.gemReward} Gem</b></span>
          </div>
        `;

        const btn = document.createElement('button');
        btn.className = q.completed ? 'gt-btn gt-btn-sm' : 'gt-btn gt-btn-gold';
        btn.disabled = q.completed || !canClaim;
        btn.textContent = q.completed
          ? '✓ Tamamlandı'
          : q.type === 'deliver'
            ? canClaim
              ? 'Eşyaları Teslim Et & Ödülü Al'
              : `Envanterde ${q.target} Adet Gerekli`
            : canClaim
              ? 'Ödülü Topla!'
              : 'Devam Ediyor...';

        btn.onclick = () => {
          if (q.completed || !canClaim) return;
          if (q.type === 'deliver') {
            if (game.inventory.getCount(q.itemId) < q.target) return;
            game.inventory.removeItem(q.itemId, q.target);
          }
          q.completed = true;
          prog.growtokens += q.tokenReward;
          game.addGems(q.gemReward);
          const pc = game.player.getCenter();
          game.grantXp(80, pc.x, pc.y - 14);
          game.audio.playLevelUp();
          game.particles.spawnDiamondBurst(pc.x, pc.y, '#facc15');
          game.chat.addSystem(
            `Günlük Görev tamamlandı: ${q.label} (+${q.tokenReward} Growtoken, +${q.gemReward} Gem)!`,
            'success'
          );
          game.refreshInventoryUI();
          game.updateProgressionHUD();
          game.saveAll();
          render();
        };

        card.appendChild(btn);
        this.questBody.appendChild(card);
      }
    };

    render();
    this._showModal(this.questModal);
  }
}
