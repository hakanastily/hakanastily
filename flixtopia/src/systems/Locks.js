import { ITEM_ID, WEATHER_NAMES } from '../core/Constants.js';

/**
 * Growtopia tarzı kilit kuralları. İstemci ve sunucu aynı kodu kullanır; tarayıcı nesnesi kullanma.
 * Kilit: { itemId, owner, isPublic, wholeWorld, ignoreAir, access: [ad], applied, area: [kare indeksi] }
 *  - Alan kilidi kendine en yakın bitişik kareleri alır (Small 10, Huge 200). Alanlar üst üste binmez.
 *    Oyuncu kendi alanının içine istediği kadar alan kilidi dizer; içeride duran kilit yalnız kendi karesini alır, alan büyümez.
 *  - Alan kilidinin karesinde o kilit geçerlidir, kalan her yerde dünya kilidi.
 */
export const MAX_ACCESS = 20;
export const WELCOME_MAX = 80;

/**
 * Kilit kademeleri, ucuzdan pahalıya. World Lock yalnız kilitler; her pahalı kilit öncekinin bütün
 * özelliklerini taşır ve bir yenisini ekler. price: Gem, access: izin listesinin boyu.
 * Fiyatlar server/hile.js PRICES ile aynı olmalı. Diamond 100 World Lock eder: mağazadan alınır ya da çevrilir.
 */
const PERK_STEPS = [
  [ITEM_ID.SMALL_LOCK, 50, 20],
  [ITEM_ID.HUGE_LOCK, 500, 20],
  [ITEM_ID.WORLD_LOCK, 2000, 20],
  [ITEM_ID.RUBY_LOCK, 3000, 30],
  [ITEM_ID.RAINBOW_LOCK, 5000, 40, 'sky', 'Dünyanın havasını seçme'],
  [ITEM_ID.AMETHYST_LOCK, 8000, 50, 'welcome', 'Karşılama mesajı'],
  [ITEM_ID.STAR_LOCK, 12000, 60, 'aura', 'Kilidin çevresinde aura'],
  [ITEM_ID.OPAL_LOCK, 18000, 80, 'light', 'Çevresini aydınlatır'],
  [ITEM_ID.OBSIDIAN_LOCK, 25000, 100, 'gala', 'Girişte yıldızlı karşılama'],
  [ITEM_ID.DRAGON_LOCK, 35000, 120, 'privacy', 'Yalnız izinliler girebilir'],
  [ITEM_ID.DIAMOND_LOCK, 200000, 150],
];
export const LOCK_PERKS = {};
{
  const has = {};
  const labels = [];
  for (const [id, price, access, perk, label] of PERK_STEPS) {
    if (perk) { has[perk] = true; labels.push(label); }
    LOCK_PERKS[id] = { price, access, added: label || '', labels: [...labels], ...has };
  }
}
export const perksOf = (itemId) => LOCK_PERKS[itemId] || { price: 0, access: MAX_ACCESS, added: '', labels: [] };

/** Kilidin kademesine açık ek ayarlar; istemciden gelen değerler burada süzülür. */
export function cleanLockExtras(raw, itemId) {
  const perks = perksOf(itemId);
  const out = {};
  if (perks.welcome) out.welcome = String(raw?.welcome || '').replace(/[\u0000-\u001f<>]/g, ' ').trim().slice(0, WELCOME_MAX);
  if (perks.sky) out.sky = typeof raw?.sky === 'string' && Object.hasOwn(WEATHER_NAMES, raw.sky) ? raw.sky : '';
  if (perks.privacy) out.isPrivate = Boolean(raw?.isPrivate);
  return out;
}

/** Oyuncu bu dünyaya girebilir mi? Yalnız dünya kilidinin gizlilik ayarı engeller. */
export function mayEnter(locks, name) {
  const lock = worldLockOf(locks);
  return !lock?.isPrivate || !perksOf(lock.itemId).privacy || mayBuild({ ...lock, isPublic: false }, name);
}

export const cleanName = (n) => String(n || '').replace(/^(Dr\. )?@?/, '').trim();

/** Erişim listesini geçerli, tekrarsız adlara indirir. */
export function cleanAccess(list, owner, max = MAX_ACCESS) {
  const out = [];
  const seen = new Set([cleanName(owner).toLowerCase()]);
  for (const raw of Array.isArray(list) ? list : []) {
    const name = cleanName(raw);
    if (!/^[A-Za-z0-9_]{3,16}$/.test(name) || seen.has(name.toLowerCase())) continue;
    seen.add(name.toLowerCase());
    out.push(name);
    if (out.length === max) break;
  }
  return out;
}

export const PRESET_WORLDS = new Set(['START', 'FARM', 'BUYWL', 'PARKOUR']);

/**
 * Oyuncuların dünyada yapabildikleri; moderatör mod menüsünden değiştirir, moderatöre uygulanmaz.
 * lock: kilit koyma, build: blok koyup kırma. saved yoksa yalnız hazır dünyada kilit kapalıdır.
 */
export function worldRules(name, saved) {
  return { lock: saved?.lock ?? !PRESET_WORLDS.has(name), build: saved?.build ?? true };
}

export function areaLockAt(locks, idx) {
  // Başka kilidin alanında duran kilidin kendi karesinde kendisi geçerlidir
  const own = locks.get(idx);
  if (own && !own.wholeWorld) return own;
  for (const [at, lock] of locks) {
    if (!lock.wholeWorld && (at === idx || lock.area?.includes(idx))) return lock;
  }
  return null;
}

export function worldLockOf(locks) {
  for (const lock of locks.values()) if (lock.wholeWorld) return lock;
  return null;
}

/** Bu karede sözü geçen kilit: alan kilidi dünya kilidinden önce gelir, yalnız onun izin listesi sayılır. */
export const lockAt = (locks, idx) => areaLockAt(locks, idx) || worldLockOf(locks);

/** Oyuncu bu kilidin altında blok koyup kırabilir mi? */
export function mayBuild(lock, name) {
  if (!lock || lock.isPublic || lock.owner === name) return true;
  const me = String(name).toLowerCase();
  return (lock.access || []).some((n) => n.toLowerCase() === me);
}

/**
 * Anahtarla ayarlanan eşyayı (tabela, kapı, geçit, hava makinesi) oyuncu yönetebilir mi? Karede sözü geçen kilidin (lockAt)
 * sahibi veya izinlisi yönetir; alan kilidinin içinde dünya kilidindeki izin sayılmaz. Herkese açık kilit blok koydurur,
 * ayar yaptırmaz. Kilit yoksa herkes yönetir. Kilidin kendi ayarları bunun dışındadır, yalnız sahibinindir.
 */
export function mayManage(locks, idx, name) {
  const lock = lockAt(locks, idx);
  return !lock || mayBuild({ ...lock, isPublic: false }, name);
}

/** Yeni kilit buraya koyulabilir mi? Koyulamazsa nedenini döner. */
export function lockPlaceError(locks, idx, wholeWorld, name) {
  const whole = worldLockOf(locks);
  if (whole && whole.owner !== name) return 'world_owner';
  if (whole && wholeWorld) return 'already_world_locked';
  const around = areaLockAt(locks, idx);
  if (around && (wholeWorld || around.owner !== name)) return 'inside_lock';
  if (wholeWorld) for (const l of locks.values()) if (l.owner !== name) return 'other_locks';
  return null;
}

/**
 * Alan kilidinin karelerini seçer: kilitten başlar, bitişik karelerin en yakınını ekler.
 * grid: { width, height, fgAt(i), isEmpty(i) }. ignoreAir açıksa boş kareler atlanır.
 * Başka alanın içinde duran kilit yalnız kendi karesini alır.
 * Alan yeniden hesaplanırken eski alanın içine dizilmiş 1 karelik kilitler onu bölmez.
 */
export function lockArea(grid, locks, idx, size, ignoreAir = false) {
  const { width, height } = grid;
  const mine = locks.get(idx)?.area;
  const taken = new Set();
  for (const [at, l] of locks) {
    if (at === idx || l.wholeWorld) continue;
    if (l.area?.includes(idx)) return [idx];
    if (mine?.includes(at) && l.area?.length === 1) continue;
    taken.add(at);
    for (const i of l.area || []) taken.add(i);
  }
  const cx = idx % width;
  const cy = Math.floor(idx / width);
  const seen = new Set([idx]);
  const queue = [[0, idx]];
  const area = [];
  while (queue.length && area.length < size) {
    let best = 0;
    for (let k = 1; k < queue.length; k++) {
      if (queue[k][0] < queue[best][0] || (queue[k][0] === queue[best][0] && queue[k][1] < queue[best][1])) best = k;
    }
    const [, i] = queue.splice(best, 1)[0];
    area.push(i);
    const x = i % width;
    const y = Math.floor(i / width);
    for (const [nx, ny] of [[x, y - 1], [x + 1, y], [x, y + 1], [x - 1, y]]) {
      if (nx < 0 || ny < 0 || nx >= width || ny >= height) continue;
      const n = ny * width + nx;
      if (seen.has(n)) continue;
      seen.add(n);
      const fg = grid.fgAt(n);
      if (taken.has(n) || fg === ITEM_ID.BEDROCK || fg === ITEM_ID.WHITE_DOOR) continue;
      if (ignoreAir && grid.isEmpty(n)) continue;
      queue.push([(nx - cx) ** 2 + (ny - cy) ** 2, n]);
    }
  }
  return area;
}
