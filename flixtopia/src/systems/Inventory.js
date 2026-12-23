import { ITEM_ID, MAX_STACK, LAYER, EQUIP_SLOTS } from '../core/Constants.js';
import { getItem, getItemSortMeta } from '../data/ItemDatabase.js';

export class Inventory {
  constructor() {
    this.pinnedTools = [ITEM_ID.FIST, ITEM_ID.WRENCH];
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
    this.maxSlots = 80;
  }


  /**
   * Kesin Öncelik Sıralı Envanter Listesi:
   *  - Fist & Wrench (pinned, her zaman 0 ve 1)
   *  - Grup 1: Kilitler (AL -> SL+ -> RL -> HL -> BL -> SL)
   *  - Grup 2: Bloklar & Makineler
   *  - Grup 3: Tohumlar
   *  - Grup 4: Kozmetik & Pet (önce GİYİLİ olanlar!)
   *  - Grup 5: Meslek / Yem / Özel
   */
  getSortedSlots(sortMode = 'priority') {
    const pinned = [
      { itemId: ITEM_ID.FIST, count: Infinity, pinned: true, sortGroup: 0, sortOrder: 0 },
      { itemId: ITEM_ID.WRENCH, count: Infinity, pinned: true, sortGroup: 0, sortOrder: 1 },
    ];
    const dynamic = this.items.map((entry) => {
      const equipped = this.isEquipped(entry.itemId);
      const meta = getItemSortMeta(entry.itemId, equipped);
      const def = getItem(entry.itemId);
      return {
        itemId: entry.itemId,
        count: entry.count,
        pinned: false,
        equipped,
        sortGroup: meta.group,
        sortOrder: meta.order,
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
      dynamic.sort((a, b) => (a.sortGroup - b.sortGroup) || (a.sortOrder - b.sortOrder));
    }

    return [...pinned, ...dynamic];
  }

  getAllSlots() {
    return this.getSortedSlots('priority');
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

  canFit(itemId, amount) {
    if (amount <= 0) return true;
    const existing = this.items.find((e) => e.itemId === itemId);
    if (existing) return existing.count + amount <= MAX_STACK;
    return this.items.length < this.maxSlots && amount <= MAX_STACK;
  }

  addItem(itemId, amount = 1) {
    if (amount <= 0 || this.pinnedTools.includes(itemId) || itemId === ITEM_ID.AIR) {
      return 0;
    }

    const existing = this.items.find((e) => e.itemId === itemId);
    if (existing) {
      const space = MAX_STACK - existing.count;
      const added = Math.min(space, amount);
      existing.count += added;
      return added;
    }

    if (this.items.length >= this.maxSlots) {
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
        message: '100 World Lock → 1 Diamond Lock (DL) dönüştürüldü!',
      };
    }

    if (itemId === ITEM_ID.DIAMOND_LOCK) {
      const dlCount = this.getCount(ITEM_ID.DIAMOND_LOCK);
      if (direction === 'up' || (direction === 'auto' && dlCount >= 100)) {
        if (dlCount < 100) {
          return { ok: false, message: '1 Blue Gem Lock için en az 100 Diamond Lock gerekli.' };
        }
        if (!this.canFit(ITEM_ID.BLUE_GEM_LOCK, 1)) {
          return { ok: false, message: 'Envanterde Blue Gem Lock için yer yok!' };
        }
        this.removeItem(ITEM_ID.DIAMOND_LOCK, 100);
        this.addItem(ITEM_ID.BLUE_GEM_LOCK, 1);
        return {
          ok: true,
          color: '#2563eb',
          message: '100 Diamond Lock → 1 Blue Gem Lock (BGL) dönüştürüldü!',
        };
      }
      if (dlCount < 1) return { ok: false, message: 'Yeterli Diamond Lock yok.' };
      if (!this.canFit(ITEM_ID.WORLD_LOCK, 100)) {
        return { ok: false, message: '100 WL için envanterde boş alan yok (maks 200 stack)!' };
      }
      this.removeItem(ITEM_ID.DIAMOND_LOCK, 1);
      this.addItem(ITEM_ID.WORLD_LOCK, 100);
      return {
        ok: true,
        color: '#facc15',
        message: '1 Diamond Lock → 100 World Lock (WL) parçalandı!',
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
      equipped: { ...this.equipped },
      equipOrder: { ...this.equipOrder },
      equipSeq: this.equipSeq,
      linkedMagplant: this.linkedMagplant,
      selectedItemId: this.selectedItemId,
    };
  }

  deserialize(data) {
    if (!data) return;
    this.items = Array.isArray(data.items)
      ? data.items
          .filter((e) => e && e.itemId > 2 && e.count > 0)
          .map((e) => ({ itemId: e.itemId, count: Math.min(MAX_STACK, e.count) }))
      : [];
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
        if (data.equipped[s]) {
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
    this.selectItem(data.selectedItemId || ITEM_ID.FIST);
  }
}
