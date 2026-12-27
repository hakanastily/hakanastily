import { ITEM_ID, MAX_STACK, LAYER, EQUIP_SLOTS } from '../core/Constants.js';
import { getItem, compareItems, isTool, isWearable, ITEM_KINDS, getItemKind, TOOL_IDS } from '../data/ItemDatabase.js';
import { START_SLOTS, SLOT_STEP, MAX_SLOTS, savedSlots } from './Slots.js';

export class Inventory {
  constructor() {
    this.pinnedTools = [...TOOL_IDS];
    this.items = [];
    this.equipped = {};
    this.equipOrder = {};
    this.equipSeq = 0;
    for (const s of EQUIP_SLOTS) {
      this.equipped[s] = null;
      this.equipOrder[s] = 0;
    }

    // Magplant Remote bağlı makine koordinatı: { worldName, tileIndex } | null
    this.linkedMagplant = null;

    this.selectedItemId = ITEM_ID.FIST;
    this.maxSlots = START_SLOTS; // araçlar dışındaki slotlar, mağazadan artar
    this.hotbar = []; // 2–6. gözlerdeki eşya ID'leri
    this.recent = []; // son dokunulan eşyalar, en yenisi sonda
  }


  /**
   * Envanter listesi: önce Yumruk, Anahtar ve Çekiç, sonra ItemDatabase.js ITEM_KINDS sırasıyla türler.
   * Kıyafetlerde giyili olan öne gelir.
   */
  getSortedSlots(sortMode = 'priority') {
    const pinned = this.pinnedTools.map((itemId) => ({ itemId, count: Infinity, pinned: true, sortGroup: 0 }));
    const dynamic = this.items.map((entry) => {
      const equipped = this.isEquipped(entry.itemId);
      const def = getItem(entry.itemId);
      return {
        itemId: entry.itemId,
        count: entry.count,
        pinned: false,
        equipped,
        def,
        sortGroup: ITEM_KINDS[getItemKind(def)].group,
        rarity: def.rarity || 0,
        name: def.name || '',
      };
    });

    if (sortMode === 'rarity') {
      dynamic.sort((a, b) => (b.rarity - a.rarity) || (a.sortGroup - b.sortGroup) || a.name.localeCompare(b.name));
    } else if (sortMode === 'count') {
      dynamic.sort((a, b) => (b.count - a.count) || (a.sortGroup - b.sortGroup) || a.name.localeCompare(b.name));
    } else if (sortMode === 'az') {
      dynamic.sort((a, b) => a.name.localeCompare(b.name));
    } else {
      dynamic.sort((a, b) => (a.sortGroup - b.sortGroup) || (b.equipped - a.equipped) || compareItems(a.def, b.def));
    }

    return [...pinned, ...dynamic];
  }

  getAllSlots() {
    return this.getSortedSlots('priority');
  }

  /**
   * Kısayol kemeri: 1. göz seçili araç (Yumruk, Anahtar ya da Çekiç), kalan 5 göz normal eşyalar. Giyilebilir eşya kemere çıkmaz.
   * Gözlerin yeri sabittir; biten eşyanın yerini öncelik sırasındaki ilk eşya doldurur.
   */
  getHotbarSlots() {
    const all = this.getAllSlots();
    const tools = all.filter((s) => s.pinned);
    const rest = all.filter((s) => !s.pinned && !isWearable(getItem(s.itemId)));
    const owned = new Map(rest.map((s) => [s.itemId, s]));
    const spare = rest.map((s) => s.itemId).filter((id) => !this.hotbar.includes(id));
    this.hotbar = Array.from({ length: 5 }, (_, i) => (owned.has(this.hotbar[i]) ? this.hotbar[i] : spare.shift()))
      .filter(Boolean);
    return [tools.find((s) => s.itemId === this.selectedItemId) || tools[0], ...this.hotbar.map((id) => owned.get(id))];
  }

  /** Yerden alınan ya da seçilen eşyayı kemere getirir; en uzun süredir dokunulmayanın yerine geçer. */
  touchHotbar(itemId) {
    if (isTool(itemId) || isWearable(getItem(itemId)) || this.getCount(itemId) <= 0) return;
    this.recent = [...this.recent.filter((id) => id !== itemId), itemId];
    // Önce boş gözler dolsun; yeni alınan eşya buraya kendiliğinden girebilir
    this.getHotbarSlots();
    if (this.hotbar.includes(itemId)) return;
    let oldest = -1;
    this.hotbar.forEach((id, i) => {
      if (id === this.selectedItemId) return;
      if (oldest < 0 || this.recent.indexOf(id) <= this.recent.indexOf(this.hotbar[oldest])) oldest = i;
    });
    this.hotbar[oldest] = itemId;
  }

  /** Tab ve 1 tuşu: Yumruk ile Anahtar arasında geçer, elde başka şey varsa Yumruk. Çekiç yalnız fareyle seçilir. */
  toggleToolByKey() {
    this.selectedItemId = this.selectedItemId === ITEM_ID.FIST ? ITEM_ID.WRENCH : ITEM_ID.FIST;
  }

  /** 1. göze tıklayınca sıradaki araç: Yumruk, Anahtar, Çekiç. Elde eşya varsa Yumruk. */
  toggleTool() {
    const at = this.pinnedTools.indexOf(this.selectedItemId);
    this.selectedItemId = this.pinnedTools[(at + 1) % this.pinnedTools.length];
  }

  /** Karakterin üzerinde görünenler: çekiç seçiliyse elde o durur. */
  getShownEquipment() {
    return this.selectedItemId === ITEM_ID.HAMMER ? { ...this.equipped, hand: ITEM_ID.HAMMER } : this.equipped;
  }

  getCount(itemId) {
    if (this.pinnedTools.includes(itemId)) return Infinity;
    const entry = this.items.find((e) => e.itemId === itemId);
    return entry ? entry.count : 0;
  }

  isEquipped(itemId) {
    const item = getItem(itemId);
    if (!item.equipSlot) return false;
    return this.equipped[item.equipSlot] === itemId;
  }

  equipItemDirect(itemId) {
    const item = getItem(itemId);
    if (item.layer !== LAYER.WEARABLE || !item.equipSlot) return false;
    const slot = item.equipSlot;
    this.equipped[slot] = itemId;
    this.equipOrder[slot] = ++this.equipSeq;
    return true;
  }

  toggleEquip(itemId) {
    const item = getItem(itemId);
    if (item.layer !== LAYER.WEARABLE || !item.equipSlot) return { changed: false };
    if (this.getCount(itemId) <= 0) return { changed: false };

    const slot = item.equipSlot;
    if (this.equipped[slot] === itemId) {
      this.equipped[slot] = null;
      this.equipOrder[slot] = 0;
      return { changed: true, equipped: false, item };
    }
    this.equipped[slot] = itemId;
    this.equipOrder[slot] = ++this.equipSeq;
    return { changed: true, equipped: true, item };
  }

  unequipSlot(slotName) {
    if (!EQUIP_SLOTS.includes(slotName) || !this.equipped[slotName]) return false;
    this.equipped[slotName] = null;
    this.equipOrder[slotName] = 0;
    return true;
  }

  /**
   * En son takılan görsel vuruş efektli eşyayı döndürür (ör. Zeus + Focused Eyes takılıysa
   * en son hangisi takıldıysa onun görsel efekti geçerli olur).
   */
  getLatestVisualPunchEffectItem() {
    let bestItem = null;
    let bestOrder = -1;
    for (const slot of EQUIP_SLOTS) {
      const id = this.equipped[slot];
      if (!id) continue;
      const def = getItem(id);
      if (!def.punchEffectId) continue;
      const ord = this.equipOrder[slot] || 0;
      if (ord >= bestOrder) {
        bestOrder = ord;
        bestItem = def;
      }
    }
    return bestItem;
  }

  /** Mağazadan alınan genişletme; en çok MAX_SLOTS. */
  expandSlots() {
    if (this.maxSlots >= MAX_SLOTS) return false;
    this.maxSlots += SLOT_STEP;
    return true;
  }

  /** /test items: her eşyadan en az amount adet verir, gerekirse çantayı genişletir. */
  fillForTest(items, amount) {
    let types = 0;
    for (const { id } of items) {
      const have = this.getCount(id);
      if (!have) while (this.items.length >= this.maxSlots && this.expandSlots());
      if (have < amount) this.addItem(id, amount - have);
      if (this.getCount(id) >= amount) types++;
    }
    return { types, missed: items.length - types };
  }

  canFit(itemId, amount) {
    if (amount <= 0) return true;
    const existing = this.items.find((e) => e.itemId === itemId);
    if (existing) return existing.count + amount <= MAX_STACK;
    return this.items.length < this.maxSlots && amount <= MAX_STACK;
  }

  /** force: slot dolu olsa da ekler (sunucunun geri verdiği kilit kaybolmasın). */
  addItem(itemId, amount = 1, force = false) {
    if (amount <= 0 || this.pinnedTools.includes(itemId) || itemId === ITEM_ID.AIR) {
      return 0;
    }
    if (getItem(itemId).id === ITEM_ID.AIR) {
      return 0;
    }

    const existing = this.items.find((e) => e.itemId === itemId);
    if (existing) {
      const space = MAX_STACK - existing.count;
      const added = Math.min(space, amount);
      existing.count += added;
      return added;
    }

    if (this.items.length >= this.maxSlots && !force) {
      return 0;
    }

    const added = Math.min(MAX_STACK, amount);
    this.items.push({ itemId, count: added });
    return added;
  }

  removeItem(itemId, amount = 1) {
    if (amount <= 0 || this.pinnedTools.includes(itemId)) return 0;
    const idx = this.items.findIndex((e) => e.itemId === itemId);
    if (idx === -1) return 0;

    const entry = this.items[idx];
    const removed = Math.min(entry.count, amount);
    entry.count -= removed;

    if (entry.count <= 0) {
      this.items.splice(idx, 1);
      const def = getItem(itemId);
      if (def.equipSlot && this.equipped[def.equipSlot] === itemId) {
        this.equipped[def.equipSlot] = null;
        this.equipOrder[def.equipSlot] = 0;
      }
      if (this.selectedItemId === itemId) {
        this.selectedItemId = ITEM_ID.FIST;
      }
    }
    return removed;
  }


  /**
   * Envanteri tek tıkla temizler (sabit Fist & Wrench korunur).
   * Geri alma (Undo) için önceki durumun kopyasını döndürür.
   */
  clearAll() {
    const removedTypes = this.items.length;
    if (removedTypes === 0) return { removedTypes: 0, snapshot: null };

    const snapshot = {
      items: this.items.map((e) => ({ itemId: e.itemId, count: e.count })),
      equipped: { ...this.equipped },
      equipOrder: { ...this.equipOrder },
      equipSeq: this.equipSeq,
      linkedMagplant: this.linkedMagplant ? { ...this.linkedMagplant } : null,
    };

    this.items = [];
    for (const s of EQUIP_SLOTS) {
      this.equipped[s] = null;
      this.equipOrder[s] = 0;
    }
    this.equipSeq = 0;
    this.linkedMagplant = null;
    this.selectedItemId = ITEM_ID.FIST;

    return { removedTypes, snapshot };
  }

  restoreSnapshot(snapshot) {
    if (!snapshot || !Array.isArray(snapshot.items)) return false;
    this.items = snapshot.items.map((e) => ({ itemId: e.itemId, count: e.count }));
    for (const s of EQUIP_SLOTS) {
      this.equipped[s] = snapshot.equipped ? (snapshot.equipped[s] || null) : null;
      this.equipOrder[s] = snapshot.equipOrder ? (snapshot.equipOrder[s] || 0) : 0;
    }
    this.equipSeq = snapshot.equipSeq || 0;
    this.linkedMagplant = snapshot.linkedMagplant ? { ...snapshot.linkedMagplant } : null;
    this.selectedItemId = ITEM_ID.FIST;
    return true;
  }

  selectItem(itemId) {
    if (this.pinnedTools.includes(itemId) || this.getCount(itemId) > 0) {
      this.selectedItemId = itemId;
      this.touchHotbar(itemId);
      return true;
    }
    this.selectedItemId = ITEM_ID.FIST;
    return false;
  }

  convertLockCurrency(itemId, direction = 'auto') {
    if (itemId === ITEM_ID.WORLD_LOCK && (direction === 'auto' || direction === 'up')) {
      if (this.getCount(ITEM_ID.WORLD_LOCK) < 100) {
        return { ok: false, message: '1 Diamond Lock için en az 100 World Lock gerekli.' };
      }
      if (!this.canFit(ITEM_ID.DIAMOND_LOCK, 1)) {
        return { ok: false, message: 'Envanterde Diamond Lock için yer yok!' };
      }
      this.removeItem(ITEM_ID.WORLD_LOCK, 100);
      this.addItem(ITEM_ID.DIAMOND_LOCK, 1);
      return {
        ok: true,
        color: '#38bdf8',
        message: '100 World Lock → 1 Diamond Lock dönüştürüldü!',
      };
    }

    if (itemId === ITEM_ID.DIAMOND_LOCK) {
      const dlCount = this.getCount(ITEM_ID.DIAMOND_LOCK);
      if (dlCount < 1) return { ok: false, message: 'Yeterli Diamond Lock yok.' };
      if (!this.canFit(ITEM_ID.WORLD_LOCK, 100)) {
        return { ok: false, message: '100 WL için envanterde boş alan yok (maks 200 stack)!' };
      }
      this.removeItem(ITEM_ID.DIAMOND_LOCK, 1);
      this.addItem(ITEM_ID.WORLD_LOCK, 100);
      return {
        ok: true,
        color: '#facc15',
        message: '1 Diamond Lock → 100 World Lock parçalandı!',
      };
    }

    if (itemId === ITEM_ID.BLUE_GEM_LOCK) {
      if (this.getCount(ITEM_ID.BLUE_GEM_LOCK) < 1) {
        return { ok: false, message: 'Yeterli Blue Gem Lock yok.' };
      }
      if (!this.canFit(ITEM_ID.DIAMOND_LOCK, 100)) {
        return { ok: false, message: '100 DL için envanterde boş alan yok (maks 200 stack)!' };
      }
      this.removeItem(ITEM_ID.BLUE_GEM_LOCK, 1);
      this.addItem(ITEM_ID.DIAMOND_LOCK, 100);
      return {
        ok: true,
        color: '#38bdf8',
        message: '1 Blue Gem Lock → 100 Diamond Lock (DL) parçalandı!',
      };
    }

    return { ok: false, message: 'Bu eşya dönüştürülemez.' };
  }

  getTotalWLValue() {
    return (
      this.getCount(ITEM_ID.WORLD_LOCK) +
      this.getCount(ITEM_ID.DIAMOND_LOCK) * 100 +
      this.getCount(ITEM_ID.BLUE_GEM_LOCK) * 10000
    );
  }

  addWLs(amount) {
    let rem = Math.floor(amount);
    if (rem <= 0) return 0;
    let addedTotal = 0;
    while (rem >= 100 && this.canFit(ITEM_ID.DIAMOND_LOCK, 1)) {
      this.addItem(ITEM_ID.DIAMOND_LOCK, 1);
      rem -= 100;
      addedTotal += 100;
    }
    if (rem > 0) {
      const a = this.addItem(ITEM_ID.WORLD_LOCK, rem);
      addedTotal += a;
    }
    return addedTotal;
  }

  spendWLs(amount) {
    const need = Math.floor(amount);
    if (need <= 0) return true;
    if (this.getTotalWLValue() < need) return false;
    let rem = need;

    const wl = this.getCount(ITEM_ID.WORLD_LOCK);
    const takeWl = Math.min(wl, rem);
    if (takeWl > 0) {
      this.removeItem(ITEM_ID.WORLD_LOCK, takeWl);
      rem -= takeWl;
    }

    while (rem > 0 && this.getCount(ITEM_ID.DIAMOND_LOCK) > 0) {
      this.removeItem(ITEM_ID.DIAMOND_LOCK, 1);
      if (rem >= 100) {
        rem -= 100;
      } else {
        const change = 100 - rem;
        this.addItem(ITEM_ID.WORLD_LOCK, change);
        rem = 0;
      }
    }

    while (rem > 0 && this.getCount(ITEM_ID.BLUE_GEM_LOCK) > 0) {
      this.removeItem(ITEM_ID.BLUE_GEM_LOCK, 1);
      if (rem >= 10000) {
        rem -= 10000;
      } else {
        const change = 10000 - rem;
        this.addWLs(change);
        rem = 0;
      }
    }
    return true;
  }

  serialize() {
    return {
      items: this.items.map((e) => ({ itemId: e.itemId, count: e.count })),
      slots: this.maxSlots,
      equipped: { ...this.equipped },
      equipOrder: { ...this.equipOrder },
      equipSeq: this.equipSeq,
      linkedMagplant: this.linkedMagplant,
      selectedItemId: this.selectedItemId,
      hotbar: [...this.hotbar],
      recent: [...this.recent],
    };
  }

  deserialize(data) {
    if (!data) return;
    this.items = Array.isArray(data.items)
      ? data.items
          .filter((e) => e && e.itemId > 2 && !isTool(e.itemId) && e.count > 0 && getItem(e.itemId).id !== ITEM_ID.AIR)
          .map((e) => ({ itemId: e.itemId, count: Math.min(MAX_STACK, e.count) }))
      : [];
    this.maxSlots = savedSlots(data);
    const nextEq = {};
    const nextOrd = {};
    let maxOrd = 0;
    for (const s of EQUIP_SLOTS) {
      nextEq[s] = null;
      nextOrd[s] = 0;
    }
    if (data.equipped && typeof data.equipped === 'object') {
      let fallbackOrd = 1;
      for (const s of EQUIP_SLOTS) {
        if (data.equipped[s] && getItem(data.equipped[s]).id !== ITEM_ID.AIR) {
          nextEq[s] = data.equipped[s];
          const savedOrd = data.equipOrder && Number(data.equipOrder[s]) ? Number(data.equipOrder[s]) : fallbackOrd++;
          nextOrd[s] = savedOrd;
          if (savedOrd > maxOrd) maxOrd = savedOrd;
        }
      }
    }
    this.equipped = nextEq;
    this.equipOrder = nextOrd;
    this.equipSeq = Math.max(maxOrd, Number(data.equipSeq) || 0);
    this.linkedMagplant = data.linkedMagplant || null;
    this.hotbar = Array.isArray(data.hotbar) ? [...new Set(data.hotbar)].slice(0, 5) : [];
    this.recent = Array.isArray(data.recent) ? data.recent.filter((id) => this.getCount(id) > 0) : [];
    this.selectItem(data.selectedItemId || ITEM_ID.FIST);
  }
}
