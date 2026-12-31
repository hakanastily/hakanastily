import { ITEM_ID, SKIN_TONES } from '../core/Constants.js';
import { SPLICING_RECIPES } from '../data/SplicingRecipes.js';

function getTodayKey() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function hashDate(str) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

const DELIVER_POOL = [
  { itemId: ITEM_ID.DIRT, count: 35, label: '35 Dirt Bloğu Teslim Et', gemReward: 250, tokenReward: 3 },
  { itemId: ITEM_ID.ROCK, count: 20, label: '20 Rock Bloğu Teslim Et', gemReward: 350, tokenReward: 3 },
  { itemId: ITEM_ID.LAVA, count: 15, label: '15 Lava Bloğu Teslim Et', gemReward: 450, tokenReward: 4 },
  { itemId: ITEM_ID.CAVE_BG, count: 25, label: '25 Cave Background Teslim Et', gemReward: 300, tokenReward: 3 },
];

const ACTION_POOL = [
  { metric: 'harvest', target: 10, label: '10 Ağaç Hasat Et', gemReward: 450, tokenReward: 4 },
  { metric: 'break', target: 40, label: '40 Blok Kır', gemReward: 300, tokenReward: 3 },
  { metric: 'splice', target: 3, label: '3 Kez Aşılama (Splice) Yap', gemReward: 550, tokenReward: 5 },
];

export class ProgressionSystem {
  constructor() {
    this.level = 1;
    this.xp = 0;
    this.maxLevel = 125;
    this.growtokens = 0;
    this.skinTone = 0;

    this.stats = {
      blocksBroken: 0,
      treesHarvested: 0,
      tradesCompleted: 0,
      playSec: 0, // dünyada geçen süre (main.js _fixedUpdate)
    };

    // Keşfedilen tarif indeksleri (SPLICING_RECIPES array indeksi)
    this.discoveredRecipes = new Set();

    // Günlük görev durumu
    this.questDate = '';
    this.dailyQuests = [];
    this._ensureDailyQuests();

    // Parkur en iyi süreleri (worldName -> ms)
    this.parkourBestMs = {};

    // Aktif parkur koşusu (runtime)
    this.parkourActive = false;
    this.parkourStartMs = 0;
    this.parkourElapsedMs = 0;
    this.activeCheckpoint = null; // { worldName, tx, ty }
  }

  getXpForNextLevel(lvl = this.level) {
    return Math.floor(60 + lvl * lvl * 18 + lvl * 25);
  }

  addXp(amount) {
    if (amount <= 0 || this.level >= this.maxLevel) {
      return { leveledUp: false, levelsGained: 0, newLevel: this.level };
    }
    this.xp += Math.floor(amount);
    let levelsGained = 0;
    while (this.level < this.maxLevel) {
      const need = this.getXpForNextLevel(this.level);
      if (this.xp >= need) {
        this.xp -= need;
        this.level += 1;
        levelsGained += 1;
      } else {
        break;
      }
    }
    if (this.level >= this.maxLevel) {
      this.xp = 0;
    }
    return {
      leveledUp: levelsGained > 0,
      levelsGained,
      newLevel: this.level,
      gemBonus: levelsGained * 150,
      tokenBonus: levelsGained * 2,
    };
  }

  setLevel(targetLevel) {
    this.level = Math.max(1, Math.min(this.maxLevel, Math.floor(targetLevel) || 1));
    this.xp = 0;
  }

  discoverRecipeByResult(aBlockId, bBlockId, resultBlockId) {
    const idx = SPLICING_RECIPES.findIndex(
      ([a, b, res]) =>
        res === resultBlockId &&
        ((a === aBlockId && b === bBlockId) || (a === bBlockId && b === aBlockId))
    );
    if (idx === -1) return false;
    if (this.discoveredRecipes.has(idx)) return false;
    this.discoveredRecipes.add(idx);
    return true;
  }

  unlockAllRecipes() {
    for (let i = 0; i < SPLICING_RECIPES.length; i++) {
      this.discoveredRecipes.add(i);
    }
  }

  _ensureDailyQuests() {
    const today = getTodayKey();
    if (this.questDate === today && this.dailyQuests.length === 2) return;
    this.questDate = today;
    const h = hashDate(today);
    const q1 = DELIVER_POOL[h % DELIVER_POOL.length];
    const q2 = ACTION_POOL[(h >>> 4) % ACTION_POOL.length];
    this.dailyQuests = [
      {
        id: 'daily_deliver',
        type: 'deliver',
        itemId: q1.itemId,
        target: q1.count,
        progress: 0,
        label: q1.label,
        gemReward: q1.gemReward,
        tokenReward: q1.tokenReward,
        completed: false,
      },
      {
        id: 'daily_action',
        type: 'action',
        metric: q2.metric,
        target: q2.target,
        progress: 0,
        label: q2.label,
        gemReward: q2.gemReward,
        tokenReward: q2.tokenReward,
        completed: false,
      },
    ];
  }

  recordAction(metric, amount = 1) {
    this._ensureDailyQuests();
    if (metric === 'break') this.stats.blocksBroken += amount;
    if (metric === 'harvest') this.stats.treesHarvested += amount;
    if (metric === 'trade') this.stats.tradesCompleted += amount;

    for (const q of this.dailyQuests) {
      if (q.type === 'action' && !q.completed && q.metric === metric) {
        q.progress = Math.min(q.target, (q.progress || 0) + amount);
      }
    }
  }

  // Parkur kronometresi
  startParkour() {
    this.parkourActive = true;
    this.parkourStartMs = performance.now();
    this.parkourElapsedMs = 0;
  }

  updateParkour() {
    if (this.parkourActive) {
      this.parkourElapsedMs = performance.now() - this.parkourStartMs;
    }
  }

  finishParkour(worldName) {
    if (!this.parkourActive) return null;
    this.parkourActive = false;
    const elapsed = Math.max(1, Math.round(performance.now() - this.parkourStartMs));
    this.parkourElapsedMs = elapsed;
    const prevBest = this.parkourBestMs[worldName];
    const isNewBest = !prevBest || elapsed < prevBest;
    if (isNewBest) {
      this.parkourBestMs[worldName] = elapsed;
    }
    return { elapsed, isNewBest, best: this.parkourBestMs[worldName] };
  }

  resetParkourRun() {
    this.parkourActive = false;
    this.parkourElapsedMs = 0;
    this.activeCheckpoint = null;
  }

  static formatMs(ms) {
    const total = Math.max(0, Math.floor(ms));
    const mins = Math.floor(total / 60000);
    const secs = Math.floor((total % 60000) / 1000);
    const milli = total % 1000;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}.${String(milli).padStart(3, '0')}`;
  }

  serialize() {
    return {
      level: this.level,
      xp: this.xp,
      growtokens: this.growtokens,
      skinTone: this.skinTone,
      stats: { ...this.stats },
      discoveredRecipes: Array.from(this.discoveredRecipes),
      questDate: this.questDate,
      dailyQuests: this.dailyQuests,
      parkourBestMs: { ...this.parkourBestMs },
    };
  }

  deserialize(data) {
    if (!data) {
      this._ensureDailyQuests();
      return;
    }
    this.level = Math.max(1, Math.min(this.maxLevel, Number(data.level) || 1));
    this.xp = Math.max(0, Number(data.xp) || 0);
    this.growtokens = Math.max(0, Math.floor(Number(data.growtokens) || 0));
    this.skinTone = Math.max(0, Math.min(SKIN_TONES.length - 1, Number(data.skinTone) || 0));
    if (data.stats && typeof data.stats === 'object') {
      this.stats = {
        blocksBroken: Number(data.stats.blocksBroken) || 0,
        treesHarvested: Number(data.stats.treesHarvested) || 0,
        tradesCompleted: Number(data.stats.tradesCompleted) || 0,
        playSec: Math.max(0, Number(data.stats.playSec) || 0),
      };
    }
    if (Array.isArray(data.discoveredRecipes)) {
      // Eski kayıtlarda artık olmayan tariflerin sırası kalmış olabilir
      this.discoveredRecipes = new Set(data.discoveredRecipes.filter((i) => i < SPLICING_RECIPES.length));
    }
    if (data.questDate && Array.isArray(data.dailyQuests) && data.dailyQuests.length === 2) {
      this.questDate = data.questDate;
      this.dailyQuests = data.dailyQuests;
    }
    if (data.parkourBestMs && typeof data.parkourBestMs === 'object') {
      this.parkourBestMs = { ...data.parkourBestMs };
    }
    this._ensureDailyQuests();
  }
}
