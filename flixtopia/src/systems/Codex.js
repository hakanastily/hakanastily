// Kodeks: eşyalar, tohum birleştirme tarifleri ve başarımlar. Liste sırası ve türler ItemDatabase.js'ten gelir.
import { ITEM_ID, getSeedId } from '../core/Constants.js';
import { TOOL_IDS, getAllSpawnableItems, getItem, getItemKind, getItemTypeMeta, growText, isTool } from '../data/ItemDatabase.js';
import { SPLICING_RECIPES, getRecipesForResult, getRecipesUsingIngredient } from '../data/SplicingRecipes.js';
import { hiddenInCodex } from '../world/World.js';
import { STORE_CATALOG } from './StoreSystem.js';

const KIND_NAMES = {
  all: 'Tümü', tool: 'Araç', lock: 'Kilit', block: 'Blok', bg: 'Duvar', machine: 'Makine', weather: 'Hava',
  seed: 'Tohum', wearable: 'Kıyafet', pet: 'Pet', profession: 'Meslek',
};
const RECIPE_FILTERS = { all: 'Tümü', open: 'Bulunan', locked: 'Bulunmayan' };
// Dünya üretiminde kendiliğinden bulunanlar
const NATURAL = new Set([ITEM_ID.DIRT, ITEM_ID.ROCK, ITEM_ID.LAVA, ITEM_ID.CAVE_BG]);
const ACHIEVEMENTS = [
  ['İlk Kazma', '100 blok kır', 100, (p) => p.stats.blocksBroken],
  ['İlk 1000 Blok', '1.000 blok kır', 1000, (p) => p.stats.blocksBroken],
  ['Çiftçi Adayı', '25 ağaç hasat et', 25, (p) => p.stats.treesHarvested],
  ['Yükselen Yıldız', '10. seviyeye ulaş', 10, (p) => p.level],
];
const $ = (id) => document.getElementById(id);
const low = (s) => String(s || '').toLocaleLowerCase('tr');

function make(tag, cls, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text) e.textContent = text;
  return e;
}

export class Codex {
  constructor(game, ui) {
    this.game = game;
    this.ui = ui;
    this.modal = $('growpedia-modal');
    this.body = $('codex-body');
    this.search = $('codex-search');
    this.chips = $('codex-chips');
    this.tab = 'items';
    this.kind = 'all';
    this.recipeFilter = 'all';
    this.selected = null;
    this.tabs = [...$('codex-tabs').querySelectorAll('.tab-btn')];
    for (const b of this.tabs) b.addEventListener('click', () => this.showTab(b.dataset.codexTab));
    this.search.addEventListener('input', () => this.render());
  }

  /** itemId verilirse o eşyanın sayfası açılır. */
  open(itemId = null) {
    const { isMod } = this.game;
    this.items = [...TOOL_IDS.map(getItem), ...getAllSpawnableItems()].filter((it) => isMod || !hiddenInCodex(it));
    this.search.value = '';
    this.kind = 'all';
    if (itemId) this.selected = itemId;
    this.showTab(itemId ? 'items' : this.tab);
    this.ui._showModal(this.modal);
    this.body.querySelector('.selected')?.scrollIntoView({ block: 'nearest' });
  }

  showTab(tab) {
    this.tab = tab;
    for (const b of this.tabs) b.classList.toggle('active', b.dataset.codexTab === tab);
    $('codex-bar').classList.toggle('hidden', tab === 'goals');
    this.search.value = '';
    this.search.placeholder = tab === 'recipes' ? 'Tarif ara' : 'Eşya ara';
    this.render();
  }

  render() {
    const { discoveredRecipes } = this.game.progression;
    $('growpedia-progress').textContent = `Tarif ${discoveredRecipes.size}/${SPLICING_RECIPES.length}`;
    this.ui.hideTooltip();
    this.body.textContent = '';
    this.body.className = `codex-body codex-${this.tab}`;
    if (this.tab === 'items') this._renderItems();
    else if (this.tab === 'recipes') this._renderRecipes();
    else this._renderGoals();
  }

  _chips(options, active, onPick) {
    this.chips.replaceChildren(...Object.entries(options).map(([id, label]) => {
      const b = make('button', `pill-tab${id === active ? ' active' : ''}`, label);
      b.addEventListener('click', () => { onPick(id); this.render(); });
      return b;
    }));
  }

  // ---------- Eşyalar ----------
  _renderItems() {
    const present = new Set(this.items.map(getItemKind));
    this._chips(Object.fromEntries(Object.entries(KIND_NAMES).filter(([id]) => id === 'all' || present.has(id))), this.kind, (id) => { this.kind = id; });
    const q = low(this.search.value.trim()).replace('#', '');
    const list = this.items.filter((it) => (this.kind === 'all' || getItemKind(it) === this.kind)
      && (!q || String(it.id) === q || low(it.name).includes(q) || low(it.key).includes(q) || low(it.desc).includes(q)));
    if (!list.some((it) => it.id === this.selected)) this.selected = list[0]?.id ?? null;

    const grid = make('div', 'codex-grid');
    for (const it of list) {
      const cell = make('button', 'codex-cell');
      cell.dataset.item = it.id;
      cell.style.setProperty('--cat', getItemTypeMeta(it).color);
      cell.append(this.ui._makeIconClone(it.id), make('span', '', it.name.replace(/ \(.*?\)/, '').replace(/ Seed$/, '')));
      cell.addEventListener('click', () => this._select(it.id));
      grid.append(cell);
    }
    if (!list.length) grid.append(make('div', 'empty-note', 'Eşya bulunamadı.'));
    this.detail = make('div', 'codex-detail');
    this.body.append(grid, this.detail);
    this._select(this.selected);
  }

  /** Başka bir eşyaya bağlantı; arama ya da tür süzgeci onu gizliyorsa kaldırılır. */
  _goTo(id) {
    this.selected = id;
    if (this.tab !== 'items' || !this.body.querySelector(`[data-item="${id}"]`)) {
      this.kind = 'all';
      this.showTab('items');
    } else this._select(id);
    this.body.querySelector('.selected')?.scrollIntoView({ block: 'nearest' });
  }

  _select(id) {
    this.selected = id;
    for (const c of this.body.querySelectorAll('.codex-cell')) c.classList.toggle('selected', Number(c.dataset.item) === id);
    this.detail.textContent = '';
    this.detail.scrollTop = 0;
    if (id === null) return;
    const it = getItem(id);
    const meta = getItemTypeMeta(it);
    const base = it.isSeed ? it.blockId : id;

    const head = make('div', 'codex-head');
    const icon = make('div', 'shop-detail-icon');
    icon.style.setProperty('--card', meta.color);
    const art = this.ui._makeIconClone(id);
    art.className = 'shop-art';
    icon.append(art);
    const title = make('div');
    const kind = make('span', 'codex-kind', KIND_NAMES[getItemKind(it)]);
    kind.style.setProperty('--cat', meta.color);
    title.append(make('b', '', it.name), kind);
    head.append(icon, title);
    this.detail.append(head, make('p', '', it.desc || ''));

    const facts = make('dl');
    const fact = (label, value) => facts.append(make('dt', '', label), make('dd', '', value));
    fact('Eşya no', `#${id}`);
    if (!isTool(id)) {
      fact('Nadirlik', String(it.rarity));
      fact('Büyüme', growText(getItem(base).growTime));
      if (it.farmable) fact('Gem şansı', `%${Math.round((it.gemChance || 0) * 100)}`);
    }
    this.detail.append(facts);

    this._section('Nasıl bulunur');
    const from = getRecipesForResult(base);
    for (const [a, b] of from) this.detail.append(this._recipeLinks([getSeedId(a), getSeedId(b)], [a, b]));
    const source = this._source(it);
    if (source || !from.length) this.detail.append(make('p', '', source || 'Şimdilik yalnız moderatörden gelir.'));

    const uses = getRecipesUsingIngredient(base);
    if (!uses.length) return;
    this._section('Tohumu neye yarar');
    for (const [a, b, result] of uses) {
      const other = a === base ? b : a;
      this.detail.append(this._recipeLinks([getSeedId(other), result], [other, result], '='));
    }
  }

  _source(it) {
    if (isTool(it.id)) return 'Herkeste baştan vardır.';
    if (it.isSeed) return hiddenInCodex(it) ? '' : 'Bloğunu kırınca ya da ağacını hasat edince düşebilir.';
    const offer = STORE_CATALOG.find((e) => e.rewards?.some((r) => r.itemId === it.id));
    if (offer) return `Mağazada ${offer.price.toLocaleString('tr-TR')} Gem.`;
    return NATURAL.has(it.id) ? 'Dünyayı kazarken bulunur.' : '';
  }

  _section(text) {
    this.detail.append(make('h4', '', text));
  }

  _recipeLinks([iconA, iconB], [idA, idB], sign = '+') {
    const row = make('div', 'codex-links');
    if (sign === '=') row.append('+');
    row.append(this._link(iconA, idA), sign, this._link(iconB, idB));
    return row;
  }

  _link(iconId, targetId) {
    const b = make('button', 'codex-link');
    b.append(this.ui._makeIconClone(iconId), getItem(targetId).name);
    b.addEventListener('click', () => this._goTo(targetId));
    return b;
  }

  // ---------- Tarifler ----------
  _renderRecipes() {
    this._chips(RECIPE_FILTERS, this.recipeFilter, (id) => { this.recipeFilter = id; });
    const { discoveredRecipes } = this.game.progression;
    const q = low(this.search.value.trim());
    const slot = (iconId, name) => {
      const s = make('span', 'codex-part');
      s.append(iconId ? this.ui._makeIconClone(iconId) : make('i', '', '?'), make('small', '', name));
      return s;
    };
    SPLICING_RECIPES.forEach(([a, b, result], i) => {
      const open = discoveredRecipes.has(i);
      if (this.recipeFilter !== 'all' && (this.recipeFilter === 'open') !== open) return;
      if (q && !(open && [a, b, result].some((id) => low(getItem(id).name).includes(q)))) return;
      const card = make('button', `codex-recipe${open ? ' open' : ''}`);
      if (open) {
        card.append(slot(getSeedId(a), getItem(a).name), '+', slot(getSeedId(b), getItem(b).name), '=', slot(result, getItem(result).name));
        card.addEventListener('click', () => this._goTo(result));
      } else {
        card.disabled = true;
        card.append(slot(0, 'Tohum'), '+', slot(0, 'Tohum'), '=', slot(0, 'Bulunmadı'));
      }
      this.body.append(card);
    });
    if (!this.body.childElementCount) this.body.append(make('div', 'empty-note', 'Tarif bulunamadı.'));
  }

  // ---------- Başarımlar ----------
  _renderGoals() {
    for (const [name, desc, goal, value] of ACHIEVEMENTS) {
      const now = Math.min(goal, value(this.game.progression) || 0);
      const card = make('div', `codex-goal${now >= goal ? ' done' : ''}`);
      const bar = make('div', 'goal-bar');
      bar.append(make('i'));
      bar.firstChild.style.width = `${(now / goal) * 100}%`;
      card.append(make('b', '', name), make('span', '', now >= goal ? 'Tamam' : `${now.toLocaleString('tr-TR')} / ${goal.toLocaleString('tr-TR')}`), make('small', '', desc), bar);
      this.body.append(card);
    }
  }
}
