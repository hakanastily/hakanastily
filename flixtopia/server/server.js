/**
 * Flixtopia sunucusu: hesaplar, kalıcı ortak dünyalar, sohbet ve ses sinyali.
 * Çalıştırma: node server/server.js   (npm install gerekmez)
 *
 * Ortam değişkenleri (hiçbiri koda yazılmaz, Render > Environment'a girilir):
 *   TURSO_DATABASE_URL, TURSO_AUTH_TOKEN  Kalıcı kayıt. Yoksa server/veri/ klasörüne yazar.
 *   MODS                                  Moderatör kullanıcı adları, virgülle.
 */
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const zlib = require('zlib');
const { SEED_OFFSET, isPriced, ledgerUnit, limitState, checkItems, savedSlots } = require('./hile');
const { Friends } = require('./arkadas');
const { Trades } = require('./takas');
const { Vends } = require('./otomat');
const { promisify } = require('util');

const scrypt = promisify(crypto.scrypt);
const PORT = Number(process.env.PORT) || 8080;
const ROOT_DIR = path.resolve(__dirname, '..');
const DATA_DIR = process.env.VERI_KLASORU || path.join(__dirname, 'veri');
const MODS = new Set(
  [process.env.RENDER ? '' : 'admin1', ...String(process.env.MODS || '').split(',')]
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean)
);
const TOKEN_MS = 30 * 24 * 3600 * 1000;

// Oyunun dünya ölçüleri (src/core/Constants.js ile aynı)
const W = 100;
const H = 60;
const BEDROCK_Y = 54;
const META = [
  'locks', 'signs', 'doors', 'vendingMachines', 'magplants', 'gaias', 'uts', 'displayBoxes',
  'donationBoxes', 'mannequins', 'jammers', 'atms', 'tackleBoxes', 'gravityWells', 'teleporters',
  'storageChests', 'securityCameras', 'bulletinBoards', 'noteBlocks', 'switches',
  'openPortcullises', 'tvChannels', 'neonSignColors', 'bioLabs', 'aquariums', 'hammered', 'grassed', 'snowed', 'openLids', 'lockedGates',
];
const META_SET = new Set(META);
// Blok koyup kırma izniyle değişenler; kalan kare bilgileri anahtar ayarıdır ve canManage ister
const BUILD_META = new Set(['locks', 'hammered', 'grassed', 'snowed', 'openLids', 'switches']);

// ==================== KAYIT (Turso ya da dosya) ====================
const TURSO_URL = String(process.env.TURSO_DATABASE_URL || '').trim().replace(/^libsql:/, 'https:').replace(/\/+$/, '');
const TURSO_TOKEN = String(process.env.TURSO_AUTH_TOKEN || '').trim();
const TURSO = Boolean(TURSO_URL);

async function tursoRun(statements) {
  const requests = statements.map(([sql, args = []]) => ({
    type: 'execute',
    stmt: {
      sql,
      args: args.map((a) =>
        typeof a === 'number' ? { type: 'integer', value: String(a) } : { type: 'text', value: String(a) }
      ),
    },
  }));
  requests.push({ type: 'close' });
  const res = await fetch(`${TURSO_URL}/v2/pipeline`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${TURSO_TOKEN}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ requests }),
    signal: AbortSignal.timeout(15000),
  });
  if (!res.ok) throw new Error(`Veritabanı ${res.status}`);
  const out = await res.json();
  for (const r of out.results || []) {
    if (r.type === 'error') throw new Error(`Veritabanı: ${r.error && r.error.message}`);
  }
  return out.results;
}

let tableReady = null;
function ensureTable() {
  if (!tableReady) {
    tableReady = tursoRun([
      ['CREATE TABLE IF NOT EXISTS flixtopia_kayit (k TEXT PRIMARY KEY, v TEXT NOT NULL, t INTEGER)'],
    ]).catch((err) => {
      tableReady = null;
      throw err;
    });
  }
  return tableReady;
}

const fileFor = (k) => path.join(DATA_DIR, `${k.replace(/[^A-Za-z0-9_-]/g, '-')}.json`);

async function rawGet(k) {
  if (TURSO) {
    await ensureTable();
    const res = await tursoRun([['SELECT v FROM flixtopia_kayit WHERE k = ?', [k]]]);
    const rows = res[0].response.result.rows;
    return rows.length ? rows[0][0].value : null;
  }
  try {
    return await fs.promises.readFile(fileFor(k), 'utf8');
  } catch (err) {
    if (err.code === 'ENOENT') return null;
    throw err;
  }
}

async function rawSet(entries) {
  if (TURSO) {
    await ensureTable();
    await tursoRun(
      entries.map(([k, v]) => [
        'INSERT INTO flixtopia_kayit (k, v, t) VALUES (?, ?, ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v, t = excluded.t',
        [k, v, Date.now()],
      ])
    );
    return;
  }
  await fs.promises.mkdir(DATA_DIR, { recursive: true });
  for (const [k, v] of entries) {
    const tmp = `${fileFor(k)}.tmp`;
    await fs.promises.writeFile(tmp, v, 'utf8');
    await fs.promises.rename(tmp, fileFor(k));
  }
}

// Yazmalar önce bellekte birikir, birkaç saniyede bir toplu yazılır.
const pending = new Map();
let inflight = new Map();
let flushing = null;

async function dbGet(k) {
  if (pending.has(k)) return pending.get(k);
  if (inflight.has(k)) return inflight.get(k);
  return rawGet(k);
}

function flush() {
  if (flushing) return flushing;
  for (const room of rooms.values()) {
    if (room.dirty && room.ready) {
      room.dirty = false;
      pending.set(`world:${room.name}`, serializeRoom(room));
      noteWorldLock(room);
    }
  }
  if (!pending.size) return Promise.resolve();
  inflight = new Map(pending);
  pending.clear();
  flushing = rawSet(Array.from(inflight))
    .catch((err) => {
      console.warn('[Flixtopia] Kayıt yazılamadı, yeniden denenecek:', err.message);
      for (const [k, v] of inflight) if (!pending.has(k)) pending.set(k, v);
    })
    .finally(() => {
      inflight = new Map();
      flushing = null;
    });
  return flushing;
}

// ==================== EŞYA DEFTERİ (veritabanında ledger:<ad>) ====================
const ledgers = new Map();

async function loadLedger(key) {
  if (!ledgers.has(key)) {
    const raw = await dbGet(`ledger:${key}`);
    if (!ledgers.has(key)) ledgers.set(key, raw ? JSON.parse(raw) : {});
  }
  return ledgers.get(key);
}

function credit(key, itemId, n) {
  loadLedger(key)
    .then((l) => {
      l[itemId] = (l[itemId] || 0) + n;
      pending.set(`ledger:${key}`, JSON.stringify(l));
    })
    .catch((err) => console.warn('[Flixtopia] Defter yazılamadı:', err.message));
}

/** Mağaza eşyasını deftere işler; satılmayan eşyalar deftere girmez. */
function creditItem(key, itemId, n) {
  const unit = ledgerUnit(itemId, n);
  if (unit) credit(key, unit[0], unit[1]);
}

// ==================== HESAPLAR ====================
const accounts = new Map(); // küçük harf ad -> { username, salt, hash, createdAt }
const registering = new Set();

let secretPromise = null;
function getSecret() {
  if (!secretPromise) {
    secretPromise = (async () => {
      let s = await rawGet('secret');
      if (!s) {
        s = crypto.randomBytes(32).toString('hex');
        await rawSet([['secret', s]]);
      }
      return s;
    })().catch((err) => {
      secretPromise = null;
      throw err;
    });
  }
  return secretPromise;
}

async function sign(text) {
  return crypto.createHmac('sha256', await getSecret()).update(text).digest('hex');
}

async function createToken(key) {
  const body = `${key}.${Date.now() + TOKEN_MS}`;
  return `${body}.${await sign(body)}`;
}

async function accountFromToken(token) {
  const parts = String(token || '').split('.');
  if (parts.length !== 3 || !(Number(parts[1]) > Date.now())) return null;
  const good = Buffer.from(await sign(`${parts[0]}.${parts[1]}`));
  const got = Buffer.from(parts[2]);
  if (good.length !== got.length || !crypto.timingSafeEqual(good, got)) return null;
  return getAccount(parts[0]);
}

async function getAccount(key) {
  if (accounts.has(key)) return accounts.get(key);
  const raw = await dbGet(`acc:${key}`);
  if (!raw) return null;
  const acc = JSON.parse(raw);
  accounts.set(key, acc);
  return acc;
}

const hashPassword = async (password, salt) => (await scrypt(password, salt, 32)).toString('hex');
const isMod = (key) => MODS.has(key);

async function publicUser(key, acc) {
  const raw = await dbGet(`state:${key}`);
  return { username: acc.username, isModerator: isMod(key), createdAt: acc.createdAt || 0, state: raw ? JSON.parse(raw) : null };
}

// Basit deneme sınırı
const attempts = new Map();
function tooMany(name, limit, windowMs) {
  const now = Date.now();
  let a = attempts.get(name);
  if (!a || a.until < now) {
    a = { n: 0, until: now + windowMs };
    attempts.set(name, a);
  }
  a.n += 1;
  return a.n > limit;
}
setInterval(() => {
  const now = Date.now();
  for (const [k, a] of attempts) if (a.until < now) attempts.delete(k);
}, 60000).unref();

const clientIp = (req) =>
  String(req.headers['x-forwarded-for'] || req.socket.remoteAddress || '').split(',')[0].trim();

// ==================== TEMİZLİK ====================
// Oyunculardan gelen her veri: derinlik ve boy sınırı, metinlerde < > yok.
function clean(v, depth = 0) {
  if (v === null || typeof v === 'boolean') return v;
  if (typeof v === 'number') return Number.isFinite(v) ? v : 0;
  if (typeof v === 'string') return v.replace(/[<>]/g, '').slice(0, 400);
  if (typeof v !== 'object' || depth > 5) return null;
  if (Array.isArray(v)) return v.slice(0, 600).map((x) => clean(x, depth + 1)); // en büyük liste: 500 slotluk envanter
  const out = {};
  for (const k of Object.keys(v).slice(0, 400)) {
    if (/^[A-Za-z0-9_]{1,40}$/.test(k) && k !== '__proto__') out[k] = clean(v[k], depth + 1);
  }
  return out;
}

const num = (v, min, max, def = 0) => (Number.isFinite(v) ? Math.max(min, Math.min(max, v)) : def);

function cleanState(st, client) {
  const s = st && typeof st === 'object' ? st : {};
  const equipped = {};
  if (s.equipped && typeof s.equipped === 'object') {
    for (const k of Object.keys(s.equipped).slice(0, 20)) {
      if (/^[a-z_0-9]{1,20}$/i.test(k)) equipped[k] = s.equipped[k] ? num(s.equipped[k], 0, 65535) : null;
    }
  }
  const at = client.mod && s.isModerator ? '@' : '';
  return {
    displayName: `${at}${client.username}`,
    look: client.mod ? NameLook.cleanLook(s.look) : null, // renk, efekt ve unvan yalnız moderatörde
    isModerator: Boolean(client.mod && s.isModerator),
    skinTone: num(s.skinTone, 0, 50),
    x: num(s.x, -200, W * 32 + 200, 1600),
    y: num(s.y, -2000, H * 32 + 200, 720),
    vx: num(s.vx, -5000, 5000),
    vy: num(s.vy, -5000, 5000),
    facing: s.facing === -1 ? -1 : 1,
    onGround: Boolean(s.onGround),
    inWater: Boolean(s.inWater),
    isFlying: Boolean(client.mod && s.isFlying),
    invisible: Boolean(client.mod && s.invisible),
    modMode: Boolean(client.mod && s.modMode),
    emote: typeof s.emote === 'string' ? s.emote.replace(/[^a-z_]/gi, '').slice(0, 20) : null,
    equipped,
    typing: Math.floor(num(s.typing, 0, 2)),
    typed: Math.floor(num(s.typed, 0, 255)),
    isSpeaking: Boolean(s.isSpeaking),
    voiceActive: Boolean(s.voiceActive),
  };
}

// ==================== DÜNYALAR ====================
// Dünya adı her tarayıcıda aynı araziyi üretir; sunucu yalnız değişen kareleri tutar.
const rooms = new Map();

const cleanWorldName = (n) => String(n || '').toUpperCase().replace(/[^A-Z0-9_]/g, '').slice(0, 24) || 'START';

function serializeRoom(room) {
  const meta = {};
  for (const [name, map] of room.meta) if (map.size) meta[name] = Array.from(map);
  return JSON.stringify({
    v: 1,
    drops: room.drops.snapshot(),
    f: Array.from(room.f),
    b: Array.from(room.b),
    t: Array.from(room.t),
    meta,
    weather: room.weather,
    rules: room.rules,
    bans: [...room.bans],
  });
}

// Ortak ES modülleri ilk dünya açılırken yüklenir
let Locks = null;
let Doors = null;
let Vend = null;
let NameLook = null;
let getItem = null;
let OTOMAT = 0;
let hasSeed = null;
let MOD_ONLY = null;
let bodyInTile = null;
let BLOCK_META = null; // yalnız kendi bloğunun üstünde durabilen kayıtlar
let RoomDrops = null;
let isTool = null;
let MAX_STACK = 200;
let DEFAULT_WEATHER = '';

async function getRoom(name) {
  let room = rooms.get(name);
  if (!room) {
    room = {
      name, clients: new Set(), f: new Map(), b: new Map(), t: new Map(),
      meta: new Map(META.map((m) => [m, new Map()])), weather: null, rules: null,
      bans: new Map(), // küçük harf ad -> { name, by, mod }
      dirty: false, ready: false, emptySince: Date.now(), loading: null,
    };
    rooms.set(name, room);
    room.loading = (async () => {
      ({ RoomDrops } = await import('./drops.mjs'));
      Locks = await import('../src/systems/Locks.js');
      Doors = await import('../src/systems/Doors.js');
      Vend = await import('../src/systems/Vend.js');
      NameLook = await import('../src/systems/NameLook.js');
      ({ getItem, hasSeed, isTool } = await import('../src/data/ItemDatabase.js'));
  ({ MOD_ONLY, bodyInTile } = await import('../src/world/World.js'));
      const constants = await import('../src/core/Constants.js');
      const { ITEM_ID } = constants;
      ({ MAX_STACK, DEFAULT_WEATHER } = constants);
      BLOCK_META = { displayBoxes: ITEM_ID.DISPLAY_BOX };
      OTOMAT = ITEM_ID.OTOMAT;
      let savedDrops = [];
      const raw = await dbGet(`world:${name}`);
      if (raw) {
        const d = JSON.parse(raw);
        savedDrops = d.drops || [];
        room.f = new Map(d.f || []);
        room.b = new Map(d.b || []);
        room.t = new Map(d.t || []);
        for (const [m, list] of Object.entries(d.meta || {})) if (META_SET.has(m)) room.meta.set(m, new Map(list));
        room.weather = d.weather || null;
        room.rules = d.rules || null;
        room.bans = new Map(d.bans || []);
      }
      room.drops = new RoomDrops(room, savedDrops, broadcast);
      room.ready = true;
    })().catch((err) => {
      rooms.delete(name);
      throw err;
    });
  }
  await room.loading;
  return room;
}

// Dünya adı -> { owner, itemId } ya da null. Oyuncunun kilitli dünyaları profilinde görünür.
const worldLocks = new Map();
const lockSummary = (locks) => {
  const lock = Locks.worldLockOf(new Map(locks || []));
  return lock ? { owner: lock.owner, itemId: lock.itemId } : null;
};
const noteWorldLock = (room) => worldLocks.set(room.name, lockSummary(room.meta.get('locks')));

let worldScan = null;
/** Kayıttaki bütün dünyaları sunucu açıldıktan sonra bir kez okur; değişenleri flush günceller. */
function scanWorldLocks() {
  worldScan ||= (async () => {
    // Bu arada değişen dünyanın bilgisi daha yenidir, üstüne yazılmaz
    const add = (name, locks) => { if (!worldLocks.has(name)) worldLocks.set(name, lockSummary(locks)); };
    if (TURSO) {
      await ensureTable();
      const res = await tursoRun([["SELECT substr(k, 7), json_extract(v, '$.meta.locks') FROM flixtopia_kayit WHERE k LIKE 'world:%'"]]);
      for (const [name, locks] of res[0].response.result.rows) add(name.value, locks.value ? JSON.parse(locks.value) : null);
      return;
    }
    const files = await fs.promises.readdir(DATA_DIR).catch(() => []);
    for (const f of files) {
      const name = /^world-([A-Z0-9_]+)\.json$/.exec(f)?.[1];
      if (name) add(name, JSON.parse(await fs.promises.readFile(path.join(DATA_DIR, f), 'utf8')).meta?.locks);
    }
  })().catch((err) => {
    worldScan = null;
    throw err;
  });
  return worldScan;
}

async function sendMyWorlds(client) {
  await scanWorldLocks();
  for (const room of rooms.values()) if (room.ready) noteWorldLock(room);
  const worlds = [];
  for (const [name, lock] of worldLocks) if (lock?.owner === client.username) worlds.push({ name, itemId: lock.itemId });
  client.sendJson({ type: 'my_worlds', worlds: worlds.sort((a, b) => a.name.localeCompare(b.name)).slice(0, 200) });
}

function roomCells(room) {
  const cells = [];
  for (const [i, v] of room.f) cells.push(['f', i, v]);
  for (const [i, v] of room.b) cells.push(['b', i, v]);
  for (const [i, v] of room.t) cells.push(['t', i, v]);
  for (const [name, map] of room.meta) for (const [i, v] of map) cells.push([name, i, v]);
  if (room.weather) cells.push(['w', 0, room.weather]);
  if (room.rules) cells.push(['r', 0, room.rules]);
  return cells;
}

function canEdit(room, client, idx) {
  if (client.mod) return true;
  if (!Locks.worldRules(room.name, room.rules).build) return false;
  return Locks.mayBuild(Locks.lockAt(room.meta.get('locks'), idx), client.username);
}

/** Tabela, kapı, geçit ve makine ayarı: kareyi ya da dünyayı kapsayan kilitte izni olan yapar. */
function canManage(room, client, idx) {
  if (client.mod) return true;
  return Locks.worldRules(room.name, room.rules).build && Locks.mayManage(room.meta.get('locks'), idx, client.username);
}

// Kilidin karelerini istemci değil sunucu belirler
function roomLockArea(room, idx, item, ignoreAir) {
  if (item.lockWholeWorld) return [];
  const base = room.drops.base;
  const fgAt = (i) => (room.f.has(i) ? room.f.get(i) : base.fg[i]);
  const bgAt = (i) => (room.b.has(i) ? room.b.get(i) : base.bg[i]);
  const grid = { width: W, height: H, fgAt, isEmpty: (i) => !fgAt(i) && !bgAt(i) && !room.t.has(i) };
  return Locks.lockArea(grid, room.meta.get('locks'), idx, item.lockSize, ignoreAir);
}

const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

/** Karede otomat var mı? Kaydı yalnız server/otomat.js yazar. */
const isVend = (room, idx) => Number.isInteger(idx) && room.f.get(idx) === OTOMAT;

// Kilitli yerde misafirin yapabildikleri: bağış bırakmak, panoya not asmak.
function guestMetaOk(name, old, val) {
  if (!old || !val) return false;
  // Misafir yalnız var olan kameranın başına yeni kayıt ekleyebilir
  if (name === 'securityCameras') {
    const o = old.logs || [];
    const n = val.logs || [];
    for (let d = 0; d <= n.length && d <= 10; d++) {
      const rest = n.slice(d);
      if (same(rest, o.slice(0, rest.length)) && (rest.length === o.length || n.length === 40)) return true;
    }
    return false;
  }
  if (name === 'donationBoxes') {
    const o = old.items || [];
    const n = val.items || [];
    return n.length >= o.length && same(n.slice(0, o.length), o);
  }
  if (name === 'bulletinBoards') {
    const o = old.notes || [];
    const n = val.notes || [];
    for (let d = 0; d <= n.length && d <= 10; d++) {
      const rest = n.slice(d);
      if (same(rest, o.slice(0, rest.length)) && (rest.length === o.length || n.length === 10)) return true;
    }
  }
  return false;
}

/**
 * Katı blok başka oyuncunun içinde durduğu kareye mi konuyor? Moderatör toplu işlem yapabildiği için sınanmaz.
 * Görünmez moderatörün yeri belli olmasın diye o sayılmaz. İstemciden 2 piksel daha hoşgörülüdür.
 */
function onPlayer(room, client, idx, id) {
  if (client.mod || !Number.isInteger(idx) || idx < 0 || idx >= W * H) return false;
  if (!Number.isInteger(id) || MOD_ONLY.has(id) || !getItem(id).solid) return false;
  if (getItem(room.f.has(idx) ? room.f.get(idx) : room.drops.base.fg[idx]).solid) return false;
  for (const c of room.clients) {
    const p = c.playerState;
    if (c !== client && p && !hidden(c) && p.emote !== 'dead' && bodyInTile(p.x, p.y, idx % W, Math.floor(idx / W), 4)) return true;
  }
  return false;
}

/** Tek kareyi uygular. Döner: yayılacak hücre, ya da null (reddedildi). */
function applyCell(room, client, kind, idx, raw) {
  if (kind === 'w') {
    if (typeof raw !== 'string' || !/^[a-z0-9_]{1,40}$/i.test(raw)) return null;
    if (!client.mod) {
      const locks = room.meta.get('locks');
      const member = Locks.mayBuild(Locks.worldLockOf(locks), client.username) || [...locks.values()].some((l) => Locks.mayBuild(l, client.username));
      // Hava ancak dünyada duran, oyuncunun yönetebildiği bir makineyle açılır ve kapanır
      const machines = (type) => (type ? [...room.f] : []).filter(([, id]) => getItem(id).weatherType === type).map(([i]) => i);
      const running = machines(room.weather);
      const mine = (list) => list.some((i) => canManage(room, client, i));
      if (!(raw === DEFAULT_WEATHER ? (!running.length && member) || mine(running) || mine(machines(raw)) : mine(machines(raw)))) return null;
    }
    room.weather = raw;
    return ['w', 0, raw];
  }
  if (kind === 'r') {
    if (!client.mod || !raw || typeof raw !== 'object') return null;
    room.rules = { lock: Boolean(raw.lock), build: Boolean(raw.build) };
    return ['r', 0, room.rules];
  }
  if (!Number.isInteger(idx) || idx < 0 || idx >= W * H) return null;
  if (kind === 'vendingMachines') return null;
  // İçinde eşya ya da kazanç olan otomatı moderatör de kıramaz
  if (kind === 'f' && raw !== OTOMAT && isVend(room, idx) && Vend.vendHolds(room.meta.get('vendingMachines').get(idx))) return null;
  const allowed = META_SET.has(kind) && !BUILD_META.has(kind) ? canManage(room, client, idx) : canEdit(room, client, idx);
  // Kilit karesini yalnız sahibi ya da moderatör değiştirebilir
  const lock = room.meta.get('locks').get(idx);
  if (lock && !client.mod && lock.owner !== client.username) {
    if (kind === 'locks' || (kind === 'f' && room.f.get(idx) !== raw)) return null;
  }

  if (kind === 'f' || kind === 'b') {
    if (!allowed || !Number.isInteger(raw) || raw < 0 || raw > 65535) return null;
    if (kind === 'f' && !client.mod && Math.floor(idx / W) >= BEDROCK_Y) return null;
    // Bedrock ve beyaz kapıyı yalnız moderatör koyar ve kırar
    if (kind === 'f' && !client.mod && (MOD_ONLY.has(raw) || MOD_ONLY.has(room.drops.base.fg[idx]))) return null;
    // Hava makinesinin bedeli kilitteki gibi konunca defterden düşer, kırılınca alana geri yazılır (drops.mjs transfer)
    if (kind === 'f' && !client.mod && room.f.get(idx) !== raw && getItem(raw).weatherType) {
      const ledger = ledgers.get(client.key);
      if (!(ledger?.[raw] > 0)) return null;
      ledger[raw] -= 1;
      pending.set(`ledger:${client.key}`, JSON.stringify(ledger));
    }
    if (kind === 'f' && room.f.get(idx) !== raw) for (const map of room.meta.values()) map.delete(idx);
    room[kind].set(idx, raw);
    return [kind, idx, raw];
  }
  if (kind === 't') {
    if (!allowed) return null;
    if (!raw) {
      room.t.delete(idx);
      return ['t', idx, null];
    }
    const tree = {
      blockId: num(raw.blockId, 0, 65535),
      plantedAtMs: num(raw.plantedAtMs, 0, Date.now() + 60000, Date.now()),
      growTimeSec: num(raw.growTimeSec, 1, 1e7, 30),
      fruitCount: num(raw.fruitCount, 1, 4, 1),
      hits: 0,
    };
    const def = getItem(tree.blockId);
    if (def.id !== tree.blockId || !hasSeed(def)) return null;
    // Kilit gibi bedelli eşyanın ağacı: tohum defterden düşer, süreyi ve ürünü sunucu belirler
    if (!client.mod && isPriced(tree.blockId)) {
      const was = room.t.get(idx);
      if (was) return was.blockId === tree.blockId ? ['t', idx, was] : null;
      const ledger = ledgers.get(client.key);
      const seedId = tree.blockId + SEED_OFFSET;
      if (!(ledger?.[seedId] > 0)) return null;
      ledger[seedId] -= 1;
      pending.set(`ledger:${client.key}`, JSON.stringify(ledger));
      Object.assign(tree, { plantedAtMs: Date.now(), growTimeSec: def.growTime, fruitCount: 1 + Math.floor(Math.random() * 4) });
    }
    room.t.set(idx, tree);
    return ['t', idx, tree];
  }
  if (!META_SET.has(kind)) return null;
  // Makine kaydı ancak o blok gerçekten karedeyse ve eşya etkinse yazılır; silmek serbest
  const block = BLOCK_META[kind];
  if (block && !client.mod && raw !== null && raw !== undefined) {
    const fg = room.f.has(idx) ? room.f.get(idx) : room.drops.base.fg[idx];
    if (fg !== block || getItem(block).id !== block) return null;
  }
  // Açık kapak ancak kapaklı bir kapta durur
  if (kind === 'openLids' && raw && getItem(room.f.has(idx) ? room.f.get(idx) : room.drops.base.fg[idx]).dropBox !== 'lid') return null;

  if (kind === 'lockedGates' && raw && !getItem(room.f.has(idx) ? room.f.get(idx) : room.drops.base.fg[idx]).isGate) return null;

  const map = room.meta.get(kind);
  const old = map.get(idx);
  if (raw === null || raw === undefined) {
    if (!allowed) return null;
    map.delete(idx);
    return [kind, idx, null];
  }
  let val = clean(raw);
  if (JSON.stringify(val).length > 12000) return null;
  if (!allowed && !guestMetaOk(kind, old, val)) return null;
  if (kind === 'locks') {
    if (old) {
      if (old.owner !== client.username && !client.mod) return null;
      const ignoreAir = Boolean(val.ignoreAir);
      const applied = num(val.applied, 0, 1e9);
      const reapply = ignoreAir !== old.ignoreAir || applied !== old.applied;
      val = {
        ...old,
        isPublic: Boolean(val.isPublic),
        ignoreAir,
        access: Locks.cleanAccess(val.access, old.owner, Locks.perksOf(old.itemId).access),
        ...Locks.cleanLockExtras(val, old.itemId),
        applied,
        area: reapply ? roomLockArea(room, idx, getItem(old.itemId), ignoreAir) : old.area,
      };
    } else {
      const item = getItem(room.f.get(idx) || 0);
      if (!item.isLock) return null;
      if (!client.mod && !Locks.worldRules(room.name, room.rules).lock) return null;
      if (Locks.lockPlaceError(map, idx, item.lockWholeWorld, client.username)) return null;
      // Kilidin bedeli defterden hemen düşer (aynı paketteki ikinci kilit de bunu görür); kırılınca geri yazılır
      if (!client.mod) {
        const unit = ledgerUnit(item.id, 1);
        const ledger = ledgers.get(client.key);
        if (!unit || !(ledger?.[unit[0]] >= unit[1])) return null;
        ledger[unit[0]] -= unit[1];
        pending.set(`ledger:${client.key}`, JSON.stringify(ledger));
      }
      val = {
        itemId: item.id,
        owner: client.username,
        isPublic: false,
        wholeWorld: item.lockWholeWorld,
        ignoreAir: false,
        access: [],
        applied: 0,
        area: roomLockArea(room, idx, item, false),
      };
    }
  }
  // Kapı bağı yalnız ayarlanabilen kapıda durur, alanları temizlenir
  if (kind === 'doors') {
    if (!Doors.isLinkDoor(getItem(room.f.has(idx) ? room.f.get(idx) : room.drops.base.fg[idx]))) return null;
    val = Doors.cleanDoor(val);
    if (Doors.doorError(map, idx, val, room.name)) return null;
  }
  if (kind === 'lockedGates') val = true;
  map.set(idx, val);
  if (kind === 'locks' && val.isPrivate) removeUninvited(room);
  // Sahip yeniden kilitleyince eski banları da geri gelir
  if (kind === 'locks' && !old && val.wholeWorld) {
    for (const c of Array.from(room.clients)) if (isBanned(room, c.key) && !guarded(c)) removeFromRoom(c, 'ban');
  }
  return [kind, idx, val];
}

/** Dünya gizliyse içeride kalan izinsizleri çıkarır. */
function removeUninvited(room) {
  const locks = room.meta.get('locks');
  for (const c of Array.from(room.clients)) {
    if (c.mod || Locks.mayEnter(locks, c.username)) continue;
    c.sendJson({ type: 'join_denied', worldName: room.name });
    leaveRoom(c);
  }
}

function currentCell(room, kind, idx) {
  if (kind === 'w') return ['w', 0, room.weather];
  if (kind === 'r') return ['r', 0, room.rules];
  if (kind === 'f' || kind === 'b') return [kind, idx, room[kind].has(idx) ? room[kind].get(idx) : null];
  if (kind === 't') return ['t', idx, room.t.get(idx) || null];
  return [kind, idx, META_SET.has(kind) && room.meta.get(kind).has(idx) ? room.meta.get(kind).get(idx) : null];
}

// ==================== WEBSOCKET (RFC 6455) ====================
const WS_GUID = '258EAFA5-E914-47DA-95CA-C5AB0DC85B11';
const MAX_MESSAGE = 1024 * 1024;

function encodeWsFrame(payload, opcode = 0x1) {
  const len = payload.length;
  let header;
  if (len < 126) {
    header = Buffer.from([0x80 | opcode, len]);
  } else if (len < 65536) {
    header = Buffer.alloc(4);
    header[0] = 0x80 | opcode;
    header[1] = 126;
    header.writeUInt16BE(len, 2);
  } else {
    header = Buffer.alloc(10);
    header[0] = 0x80 | opcode;
    header[1] = 127;
    header.writeUInt32BE(len, 6);
  }
  return Buffer.concat([header, payload]);
}

class WsClient {
  constructor(id, socket) {
    this.id = id;
    this.socket = socket;
    this.buffer = Buffer.alloc(0);
    this.parts = [];
    this.partsLen = 0;
    this.closed = false;
    this.lastSeen = Date.now();
    this.username = null;
    this.key = null;
    this.mod = false;
    this.room = null;
    this.joinSeq = 0;
    this.playerState = null;
    this.trade = null; // süren takas (takas.js)
    this.budget = 600;
    this.budgetAt = Date.now();
    this.chatTimes = [];
  }

  sendJson(obj) {
    this.sendRaw(encodeWsFrame(Buffer.from(JSON.stringify(obj), 'utf8')));
  }

  sendRaw(frame) {
    if (this.closed || this.socket.destroyed) return;
    if (this.socket.writableLength > 8 * 1024 * 1024) {
      this.close();
      return;
    }
    this.socket.write(frame);
  }

  close() {
    if (this.closed) return;
    this.closed = true;
    this.socket.end();
    setTimeout(() => this.socket.destroy(), 2000).unref();
  }

  spend(n) {
    const now = Date.now();
    const rate = this.mod ? 20000 : 150;
    const cap = this.mod ? 40000 : 900;
    this.budget = Math.min(cap, this.budget + ((now - this.budgetAt) / 1000) * rate);
    this.budgetAt = now;
    if (this.budget < n) return false;
    this.budget -= n;
    return true;
  }

  feed(chunk, onMessage) {
    this.lastSeen = Date.now();
    this.buffer = this.buffer.length ? Buffer.concat([this.buffer, chunk]) : chunk;
    while (this.buffer.length >= 2 && !this.closed) {
      const fin = (this.buffer[0] & 0x80) !== 0;
      const opcode = this.buffer[0] & 0x0f;
      const masked = (this.buffer[1] & 0x80) !== 0;
      let len = this.buffer[1] & 0x7f;
      let offset = 2;
      if (len === 126) {
        if (this.buffer.length < 4) return;
        len = this.buffer.readUInt16BE(2);
        offset = 4;
      } else if (len === 127) {
        if (this.buffer.length < 10) return;
        len = this.buffer.readUInt32BE(2) ? Infinity : this.buffer.readUInt32BE(6);
        offset = 10;
      }
      if (!masked || len + this.partsLen > MAX_MESSAGE) {
        this.close();
        return;
      }
      const total = offset + 4 + len;
      if (this.buffer.length < total) return;
      const mask = this.buffer.subarray(offset, offset + 4);
      const payload = Buffer.from(this.buffer.subarray(offset + 4, total));
      for (let i = 0; i < len; i++) payload[i] ^= mask[i & 3];
      this.buffer = this.buffer.subarray(total);

      if (opcode === 0x8) {
        this.close();
        return;
      }
      if (opcode === 0x9) {
        this.sendRaw(encodeWsFrame(payload, 0xa));
        continue;
      }
      if (opcode !== 0x1 && opcode !== 0x0) continue;
      this.parts.push(payload);
      this.partsLen += len;
      if (!fin) continue;
      const text = Buffer.concat(this.parts).toString('utf8');
      this.parts = [];
      this.partsLen = 0;
      let msg = null;
      try {
        msg = JSON.parse(text);
      } catch {
        continue;
      }
      onMessage(msg);
    }
  }
}

let nextClientId = 1;
const clients = new Map();

function broadcast(room, obj, except = null) {
  if (!room.clients.size) return;
  const frame = encodeWsFrame(Buffer.from(JSON.stringify(obj), 'utf8'));
  for (const c of room.clients) if (c !== except) c.sendRaw(frame);
}

// Görünmez moderatörü yalnız kendisi ve diğer moderatörler görür
const hidden = (client) => Boolean(client.mod && client.playerState && client.playerState.invisible);
const canSee = (viewer, client) => viewer === client || viewer.mod || !hidden(client);

function broadcastFrom(client, room, obj) {
  if (!room.clients.size) return;
  const frame = encodeWsFrame(Buffer.from(JSON.stringify(obj), 'utf8'));
  for (const c of room.clients) if (c !== client && canSee(c, client)) c.sendRaw(frame);
}

function leaveRoom(client) {
  const room = client.room;
  client.joinSeq += 1;
  if (!room) return;
  trades.drop(client);
  if (client.worldKey) clearKey(client);
  client.room = null;
  room.clients.delete(client);
  if (!room.clients.size) room.emptySince = Date.now();
  broadcastFrom(client, room, { type: 'player_left', id: client.id, name: client.playerState && client.playerState.displayName });
}

/** Bağlantının hesabını belirler; dünyaya girmeden de çalışır (dünya seçme ekranı). */
async function identify(client, token) {
  if (client.username) return true;
  const acc = await accountFromToken(token);
  if (client.username) return true;
  if (!acc) {
    client.sendJson({ type: 'auth_failed' });
    return false;
  }
  client.username = acc.username;
  client.key = acc.username.toLowerCase();
  client.mod = isMod(client.key);
  // Aynı hesap tek yerde açık kalır
  for (const other of clients.values()) {
    if (other !== client && other.key === client.key) {
      other.sendJson({ type: 'kicked' });
      leaveRoom(other);
      other.close();
    }
  }
  return true;
}

async function handleJoin(client, msg) {
  leaveRoom(client);
  const seq = client.joinSeq;
  if (!(await identify(client, msg.token))) return;
  await loadLedger(client.key);
  await inTurn(client.key, async () => sendGifts(client, (await loadGifts(client.key)).list));
  const room = await getRoom(cleanWorldName(msg.worldName));
  if (client.closed || client.joinSeq !== seq) return;
  if (!client.mod && !Locks.mayEnter(room.meta.get('locks'), client.username)) {
    client.sendJson({ type: 'join_denied', worldName: room.name });
    return;
  }
  const state = cleanState(msg.state, client);
  const pulled = client.pullPass?.room === room && client.pullPass.until > Date.now();
  client.pullPass = null;
  if (!pulled && isBanned(room, client.key) && !guarded({ mod: client.mod, playerState: state })) {
    client.sendJson({ type: 'join_denied', worldName: room.name, reason: 'ban' });
    return;
  }
  client.room = room;
  client.pulledEntry = pulled;
  client.playerState = state;
  room.clients.add(client);
  sendWorld(client, room);
  broadcastFrom(client, room, { type: 'player_joined', id: client.id, state: client.playerState });
}

function sendWorld(client, room, extra = {}) {
  const players = Array.from(room.clients).filter((c) => c !== client && canSee(client, c)).map((c) => ({ id: c.id, state: c.playerState }));
  client.sendJson({ type: 'world_joined', selfId: client.id, worldName: room.name, players, cells: roomCells(room), drops: room.drops.snapshot(), ...extra });
}

// ==================== YÖNETİM: at, banla, çek, sıfırla, envanter ====================
const MAX_BANS = 200;
const MAX_GEM_EDIT = 10000000;

const worldOwner = (room) => Locks.worldLockOf(room.meta.get('locks'))?.owner;
const isOwner = (room, client) => worldOwner(room) === client.username;
// Mod modu açık (ya da görünmez) moderatör atılamaz, banlanamaz, banlı olduğu yere girer
const guarded = (c) => Boolean(c.mod && c.playerState && (c.playerState.modMode || c.playerState.invisible));
// Sahibin banı, kilit el değiştirince ya da kırılınca kendiliğinden geçersizdir
const activeBan = (room, ban) => Boolean(ban && (ban.mod || worldOwner(room) === ban.by));
const isBanned = (room, key) => activeBan(room, room.bans.get(key));
const findOnline = (key) => Array.from(clients.values()).find((c) => c.key === key && !c.closed);
const actor = (client) => (hidden(client) ? 'Bir moderatör' : client.playerState.displayName);

/** Dünyadan atar; istemci dünya seçimine döner. */
function removeFromRoom(target, reason, by) {
  target.sendJson({ type: 'removed', worldName: target.room.name, reason, by });
  leaveRoom(target);
}

// ---------- Envanter ----------
// Moderatörün verdiği ve aldığı sırayla numaralanır; oyuncunun kaydı o numarayı taşıyana kadar burada bekler.
// Bağlantı koparsa girişte yeniden yollanır, istemci gördüğü numarayı ikinci kez uygulamaz.
const giftBoxes = new Map(); // gifts:<ad> -> { last, list: [{ n, items, gems, by, booked }] }

async function readJson(k) {
  const raw = await dbGet(k);
  return raw ? JSON.parse(raw) : null;
}

async function loadGifts(key) {
  if (!giftBoxes.has(key)) {
    const box = (await readJson(`gifts:${key}`)) || { last: 0, list: [] };
    if (!giftBoxes.has(key)) giftBoxes.set(key, box);
  }
  return giftBoxes.get(key);
}
const keepGifts = (key) => pending.set(`gifts:${key}`, JSON.stringify(giftBoxes.get(key)));

/** Deftere bir kez işler ve istemciye yollar. inTurn(key) içinde çağrılır. */
async function sendGifts(target, list) {
  if (target.closed || !list.length) return;
  const ledger = await loadLedger(target.key);
  for (const g of list) {
    if (!g.booked && !target.mod) {
      for (const [id, delta] of g.items) {
        const unit = ledgerUnit(id, Math.abs(delta));
        if (unit) ledger[unit[0]] = Math.max(0, (ledger[unit[0]] || 0) + Math.sign(delta) * unit[1]);
      }
    }
    g.booked = true;
    target.sendJson({ type: 'inv_change', n: g.n, items: g.items, gems: g.gems, by: g.by, trade: g.trade, vend: g.vend });
  }
  pending.set(`ledger:${target.key}`, JSON.stringify(ledger));
  keepGifts(target.key);
}

/** Farkı kayıtlı duruma ekler. */
function addGift(state, { items, gems }) {
  state.gems = Math.max(0, (state.gems || 0) + gems);
  state.inventory = { ...state.inventory, items: (state.inventory?.items || []).filter(Boolean) };
  for (const [itemId, delta] of items) {
    const e = state.inventory.items.find((x) => x.itemId === itemId);
    const count = Math.max(0, Math.min(MAX_STACK, (e?.count || 0) + delta));
    if (e) e.count = count;
    else state.inventory.items.push({ itemId, count });
  }
}

/** Oyuncunun kaydına geçmiş olanları kutudan çıkarır ve önceki kayda işler: hız ve bedel denetimi bunları kazanç saymaz. */
async function settleGifts(key, prev, state) {
  const box = await loadGifts(key);
  // Henüz yollanmamış işlem onaylanamaz; yoksa deftere işlenmeden silinirdi
  const waiting = box.list.find((g) => !g.booked);
  state.gift = num(state.gift, 0, waiting ? waiting.n - 1 : box.last);
  const done = box.list.filter((g) => g.n <= state.gift);
  if (!done.length) return;
  for (const g of done) addGift(prev, g);
  box.list = box.list.filter((g) => g.n > state.gift);
  keepGifts(key);
}

/** Kayıtlı envanter ve üstüne henüz kayda geçmemiş farklar. */
async function inventoryOf(key) {
  const state = (await readJson(`state:${key}`)) || {};
  const slots = savedSlots(state.inventory);
  for (const g of (await loadGifts(key)).list) addGift(state, g);
  const items = new Map();
  for (const e of state.inventory?.items || []) if (e) items.set(e.itemId, (items.get(e.itemId) || 0) + e.count);
  return {
    gems: state.gems || 0,
    slots,
    items,
    equipped: state.inventory?.equipped || {},
  };
}

async function handleInventory(client, msg, acc) {
  const key = acc.username.toLowerCase();
  const say = (text, ok = false) => client.sendJson({ type: 'notice', text, ok });
  const inMenu = () => findOnline(key)?.room === null;
  if (inMenu()) return say('Oyuncu dünya seçiminde.');
  /** Çevrimiçi oyuncunun son hâli kayda geçsin. */
  const fresh = async (ms) => {
    const online = findOnline(key);
    if (!online) return;
    online.sendJson({ type: 'save_now' });
    await new Promise((r) => setTimeout(r, ms));
  };
  if (msg.type === 'inv_view') {
    await fresh(700);
    const inv = await inTurn(key, () => inventoryOf(key));
    if (inMenu() || !client.room) return say('İşlem sırasında dünyadan çıkıldı.');
    client.sendJson({
      type: 'inv', name: acc.username, online: Boolean(findOnline(key)), gems: inv.gems, slots: inv.slots,
      items: Array.from(inv.items, ([itemId, count]) => ({ itemId, count })).filter((e) => e.count > 0),
      equipped: inv.equipped,
    });
    return;
  }

  const gemEdit = msg.gems !== undefined;
  const amount = gemEdit ? msg.gems : msg.delta;
  const max = gemEdit ? MAX_GEM_EDIT : MAX_STACK;
  const id = msg.itemId;
  if (!Number.isInteger(amount) || !amount || Math.abs(amount) > max) return say('Geçersiz miktar.');
  if (!gemEdit && !(Number.isInteger(id) && id > 0 && getItem(id).id === id && !isTool(id))) return say('Böyle bir eşya verilemez.');
  const what = gemEdit ? 'Gem' : getItem(id).name;
  const by = actor(client);
  await fresh(400);
  await inTurn(key, async () => {
    const inv = await inventoryOf(key);
    const have = gemEdit ? inv.gems : inv.items.get(id) || 0;
    const applied = amount < 0 ? -Math.min(-amount, have) : gemEdit ? amount : Math.min(amount, MAX_STACK - have);
    if (applied <= 0 && amount > 0) return say(`${acc.username} oyuncusunda bu eşyadan en fazla ${MAX_STACK} olabilir.`);
    if (!applied) return say(`${acc.username} oyuncusunda ${what} yok.`);
    const box = await loadGifts(key);
    if (inMenu() || !client.room) return say('İşlem sırasında dünyadan çıkıldı.');
    const target = findOnline(key);
    const gift = { n: box.last + 1, items: gemEdit ? [] : [[id, applied]], gems: gemEdit ? applied : 0, by, booked: false };
    box.last = gift.n;
    box.list.push(gift);
    keepGifts(key);
    if (target) await sendGifts(target, [gift]);
    const later = target ? '' : ' (girince işlenecek)';
    say(`${acc.username} ${applied > 0 ? 'oyuncusuna' : 'oyuncusundan'} ${Math.abs(applied)} ${what} ${applied > 0 ? 'verildi' : 'alındı'}${later}.`, true);
  });
}

// Kart ve oyuncu listesi bağlantı kimliğini gönderir. Kısaltma yalnız sohbet komutları içindir.
function localTarget(room, client, key, id) {
  const visible = [...room.clients].filter(c => !c.closed && canSee(client, c));
  if (id !== undefined) return visible.find(c => c.id === id);
  const exact = visible.find(c => c.key === key);
  if (exact) return exact;
  const matches = visible.filter(c => c !== client && c.key.includes(key));
  const rank = c => (c.key.startsWith(key) ? 0 : 100) + c.key.length;
  matches.sort((a, b) => rank(a) - rank(b));
  if (matches.length > 1 && rank(matches[0]) === rank(matches[1])) return null;
  return matches[0];
}

async function handleAdmin(client, room, msg) {
  const say = (text, ok = false) => client.sendJson({ type: 'notice', text, ok });
  const announce = (text, except = null) => broadcast(room, { type: 'notice', text, ok: true }, except);
  if (!client.mod && tooMany(`yonet:${client.key}`, 30, 60000)) return say('Biraz yavaş, bir dakika sonra tekrar dene.');
  const modOnly = ['mban', 'mpull', 'reset_world', 'inv_view', 'inv_edit'].includes(msg.type);
  const allowed = () => client.room === room && (client.mod || (!modOnly && isOwner(room, client)));
  if (!allowed()) return say(modOnly ? 'Bu yalnız moderatörlere açık.' : 'Bunu yalnız dünya sahibi yapabilir.');

  if (msg.type === 'bans') {
    const names = [...room.bans.values()].filter((b) => activeBan(room, b)).map((b) => b.name);
    return say(names.length ? `${room.name} banlıları: ${names.join(', ')}` : `${room.name} dünyasında banlı oyuncu yok.`, true);
  }

  if (msg.type === 'reset_world') {
    if (msg.worldName !== room.name) return;
    for (const map of [room.f, room.b, room.t, ...room.meta.values()]) map.clear();
    updateKeys(room);
    room.weather = null;
    room.drops = new RoomDrops(room, [], broadcast);
    room.dirty = true;
    for (const c of room.clients) sendWorld(c, room, { reset: true });
    return announce(`${room.name} dünyası ${actor(client)} tarafından sıfırlandı.`);
  }

  const name = String(msg.name || '').trim().replace(/^@/, '');
  const local = ['kick', 'pull', 'ban'].includes(msg.type);
  const validName = local ? msg.id !== undefined || /^[A-Za-z0-9_]{1,16}$/.test(name) : /^[A-Za-z0-9_]{3,16}$/.test(name);
  if (!validName) {
    return say('Geçersiz oyuncu adı.');
  }
  // Yerel komutta hesap kayıtlarına başvurulmaz.
  const match = local ? localTarget(room, client, name.toLowerCase(), msg.id) : undefined;
  if (match === null) return say('Birden fazla eşleşme var. Daha uzun bir ad yaz.');
  if (local && !match) return say('Bu dünyada böyle bir oyuncu yok.');
  const key = match?.key || name.toLowerCase();

  if (msg.type === 'kick' || msg.type === 'pull' || msg.type === 'mpull') {
    const anywhere = msg.type === 'mpull';
    const target = anywhere ? findOnline(key) : match;
    if (!target?.room || !canSee(client, target)) return say('Bu oyuncu bir dünyada değil.');
    if (target === client) return say(msg.type === 'kick' ? 'Kendini atamazsın.' : 'Kendini çekemezsin.');
    if (guarded(target) && (!client.mod || msg.type === 'kick')) return say('Mod modu açık, işlemez.');
    if (msg.type === 'kick') {
      removeFromRoom(target, 'kick', actor(client));
      return announce(`${target.username}, ${actor(client)} tarafından dünyadan atıldı.`);
    }
    if (target.room !== room && !guarded(target)
      && !target.mod && !Locks.mayEnter(room.meta.get('locks'), target.username)) {
      return say('Bu oyuncu bu dünyaya giremez.');
    }
    const { x, y } = client.playerState;
    if (anywhere && target.room !== room && isBanned(room, key)) {
      target.pullPass = { room, until: Date.now() + 15000 };
    }
    target.sendJson({ type: 'pulled', worldName: room.name, x, y, by: actor(client) });
    return say(`${target.username} yanına çekildi.`, true);
  }

  if (msg.type === 'inv_view' || msg.type === 'inv_edit') {
    const acc = await getAccount(key);
    if (!allowed()) return;
    if (!acc) return say('Bu adda bir oyuncu yok.');
    return handleInventory(client, msg, acc);
  }

  if (msg.type === 'unban') {
    const ban = room.bans.get(key);
    if (!activeBan(room, ban)) return say('Bu oyuncu banlı değil.');
    if (ban.mod && !client.mod) return say('Bu banı yalnız moderatör kaldırır.');
    room.bans.delete(key);
    room.dirty = true;
    return announce(`${ban.name} adlı oyuncunun banı ${actor(client)} tarafından kaldırıldı.`);
  }

  const acc = match || await getAccount(key);
  if (!allowed()) return;
  if (!acc) return say('Bu adda bir oyuncu yok.');
  if (key === client.key) return say('Kendini banlayamazsın.');
  const target = match || findOnline(key);
  if (target && !target.room) return say('Oyuncu dünya seçiminde.');
  const spared = Boolean(target && guarded(target));
  if (spared && canSee(client, target)) return say('Mod modu açık, işlemez.');
  if (!room.bans.has(key) && room.bans.size >= MAX_BANS) {
    for (const [k, b] of room.bans) if (!activeBan(room, b)) room.bans.delete(k);
    if (room.bans.size >= MAX_BANS) return say('Ban listesi dolu.');
  }
  // Moderatörün banını dünya sahibi ezip zayıflatamaz
  if (client.mod || !room.bans.get(key)?.mod) room.bans.set(key, { name: acc.username, by: client.username, mod: client.mod });
  room.dirty = true;
  // Görünmez moderatör etkilenmez ve ileti almaz; banlayan bunu anlayamaz
  if (!spared && target?.room === room) removeFromRoom(target, 'ban', actor(client));
  announce(`${acc.username}, ${actor(client)} tarafından banlandı.`, spared ? target : null);
}

// ==================== OYUNCU KARTI VE TAKAS ====================
// Sembol, ayar değişikliklerinde kilitle taşınır ama JSON kaydına ve diğer oyunculara gitmez.
const keyStamp = Symbol('worldKey');

function clearKey(client) {
  client.worldKey = null;
  if (!client.closed) client.sendJson({ type: 'world_keys', keys: [] });
}

function updateKeys(room) {
  noteWorldLock(room);
  for (const c of room.clients) {
    if (c.worldKey && !validKey(c, c.worldKey.id, 1)) clearKey(c);
  }
}

function takeKey(room, client, idx) {
  const lock = room.meta.get('locks').get(idx);
  if (!lock?.wholeWorld || lock.owner !== client.username || room.f.get(idx) !== lock.itemId) return;
  if (!client.worldKey) {
    const id = 'key:' + room.name + ':' + lock.itemId + ':' + crypto.randomBytes(12).toString('hex');
    lock[keyStamp] = id;
    client.worldKey = { id, idx };
  }
  client.sendJson({ type: 'world_keys', keys: [client.worldKey.id], worldName: room.name });
  client.sendJson({ type: 'notice', text: 'Dünya anahtarı çantanda. Dünyadan çıkınca geri alınır.', ok: true });
}

function validKey(client, id, n) {
  if (!client.room || !client.worldKey || client.worldKey.id !== id || n !== 1) return false;
  const idx = client.worldKey.idx;
  const lock = client.room.meta.get('locks').get(idx);
  return lock?.wholeWorld && lock.owner === client.username && lock[keyStamp] === id && client.room.f.get(idx) === lock.itemId;
}

// Bir dünyada tek dünya kilidi olabilir. Ödeme öncesinde iki taraf da hâlâ burada olmalı.
function transferKeys(entries) {
  if (entries.length !== 1) return false;
  const [{ room, id, from, to }] = entries;
  if (!room || from.room !== room || to.room !== room || !validKey(from, id, 1)) return false;
  const idx = from.worldKey.idx;
  const lock = room.meta.get('locks').get(idx);
  delete lock[keyStamp];
  delete lock.keyId; // Önceki sürümün kayıtları
  Object.assign(lock, { owner: to.username, access: [], isPublic: false });
  room.dirty = true;
  updateKeys(room);
  broadcast(room, { type: 'cells', cells: [['locks', idx, lock]] });
  return true;
}

const trades = new Trades({
  validKey, transferKeys, checkPrivacy: removeUninvited,
  canSee, hidden, tooMany, inTurn, inventoryOf, loadLedger, loadGifts, keepGifts, sendGifts, ledgerUnit,
  validItem: (id, n) => Number.isInteger(id) && id > 0 && getItem(id).id === id && !isTool(id) && Number.isInteger(n) && n > 0 && n <= MAX_STACK,
  itemName: (id) => getItem(id).name.replace(/ \(.*/, ''),
  maxStack: () => MAX_STACK,
});

const vends = new Vends({
  inTurn, inventoryOf, loadLedger, loadGifts, keepGifts, sendGifts, ledgerUnit, broadcast, canManage, isVend,
  isLocked: (room, idx) => Boolean(Locks.lockAt(room.meta.get('locks'), idx)),
  get rules() { return Vend; },
});

/** Anahtarla tıklanan oyuncunun herkese açık bilgileri. */
async function sendPlayerCard(client, id) {
  const target = [...client.room.clients].find((c) => c.id === id);
  if (!target || !canSee(client, target) || !client.spend(5)) return;
  const [acc, state] = [await getAccount(target.key), await readJson(`state:${target.key}`)];
  const prog = state?.progression || {};
  client.sendJson({
    type: 'player_card', id, name: target.username, createdAt: acc?.createdAt || 0,
    level: Math.floor(num(prog.level, 1, 125, 1)), playSec: Math.floor(num(prog.stats?.playSec, 0, 1e10)),
  });
}

// ==================== ARKADAŞLAR ====================
const friends = new Friends(dbGet, (k, v) => pending.set(k, v));

async function sendFriends(client) {
  const list = await friends.load(client.key);
  const online = new Map();
  for (const c of clients.values()) if (c.key && !c.closed && canSee(client, c)) online.set(c.key, c.room ? c.room.name : '');
  client.sendJson({
    type: 'friends',
    friends: Array.from(list.friends, ([key, name]) => ({ name, online: online.has(key), world: online.get(key) || '' })),
    requests: [...list.requests.values()],
    sent: [...list.sent.values()],
  });
}

async function handleFriends(client, msg) {
  if (msg.type !== 'friends') {
    const name = String(msg.name || '').trim();
    const note = (text, ok = false) => client.sendJson({ type: 'friend_note', text, ok });
    if (tooMany(`friend:${client.key}`, 30, 60000)) return note('Biraz yavaş, bir dakika sonra tekrar dene.');
    const acc = /^[A-Za-z0-9_]{3,16}$/.test(name) ? await getAccount(name.toLowerCase()) : null;
    if (!acc) return note('Bu adda bir oyuncu yok.');
    const res = await friends.act(msg.type, client.username, acc.username);
    note(res.text, res.ok);
    const key = acc.username.toLowerCase();
    const other = res.ok && Array.from(clients.values()).find((c) => c.key === key && !c.closed);
    if (other) {
      if (res.notify) other.sendJson({ type: 'friend_note', text: res.notify, ok: true, push: true });
      await sendFriends(other);
    }
  }
  await sendFriends(client);
}

/** Özel mesaj: yalnız arkadaşa, hangi dünyada olursa olsun. Saklanmaz, içeriği başka kimseye gitmez. */
async function handlePrivate(client, msg) {
  const say = (text) => client.sendJson({ type: 'notice', text, ok: false });
  const text = String(msg.text || '').replace(/[<>]/g, '').trim().slice(0, 140);
  const key = String(msg.name || '').trim().toLowerCase();
  if (!text || !key) return;
  const now = Date.now();
  client.chatTimes = client.chatTimes.filter((t) => now - t < 5000);
  if (client.chatTimes.length >= 6) return say('Biraz yavaş, mesajın gitmedi.');
  client.chatTimes.push(now);
  const name = (await friends.load(client.key)).friends.get(key);
  if (!name) return say('Yalnız arkadaş listendeki oyunculara mesaj gönderebilirsin.');
  const target = Array.from(clients.values()).find((c) => c.key === key && !c.closed && canSee(client, c));
  if (!target) return say(`${name} şu an çevrimdışı, mesajın gitmedi.`);
  target.sendJson({ type: 'msg', name: client.username, text });
  client.sendJson({ type: 'msg', name, text, out: true });
}

function handleMessage(client, msg) {
  if (!msg || typeof msg.type !== 'string') return;
  if (msg.type === 'join_world') {
    handleJoin(client, msg).catch((err) => {
      console.warn('[Flixtopia] Dünya açılamadı:', err.message);
      client.sendJson({ type: 'join_error' });
      client.close();
    });
    return;
  }
  // Süren giriş de iptal olsun diye hesap denetiminden önce
  if (msg.type === 'leave_world') {
    client.pullPass = null;
    leaveRoom(client);
    return;
  }
  if (!client.username) {
    // Dünya seçerken kopan bağlantı dünyaya girmeden geri gelir
    if (msg.token && (msg.type === 'worlds' || msg.type === 'my_worlds')) {
      identify(client, msg.token).then((ok) => { if (ok && !client.closed) handleMessage(client, msg); })
        .catch((err) => console.warn('[Flixtopia] Hesap:', err.message));
    }
    return;
  }

  if (['friends', 'friend_add', 'friend_accept', 'friend_remove'].includes(msg.type)) {
    handleFriends(client, msg).catch((err) => {
      console.warn('[Flixtopia] Arkadaş listesi:', err.message);
      client.sendJson({ type: 'friend_note', text: 'Şu an yapılamadı, tekrar dene.', ok: false });
    });
    return;
  }
  if (msg.type === 'msg') {
    handlePrivate(client, msg).catch((err) => {
      console.warn('[Flixtopia] Özel mesaj:', err.message);
      client.sendJson({ type: 'notice', text: 'Mesajın gitmedi, tekrar dene.', ok: false });
    });
    return;
  }
  if (msg.type === 'my_worlds') {
    sendMyWorlds(client).catch((err) => {
      console.warn('[Flixtopia] Dünya listesi:', err.message);
      client.sendJson({ type: 'my_worlds', worlds: [] });
    });
    return;
  }
  if (msg.type === 'worlds') {
    const list = [];
    for (const r of rooms.values()) {
      const count = Array.from(r.clients).filter((c) => canSee(client, c)).length;
      if (count) list.push({ name: r.name, count });
    }
    list.sort((a, b) => b.count - a.count);
    client.sendJson({ type: 'worlds', worlds: list.slice(0, 40), total: Array.from(clients.values()).filter((c) => canSee(client, c)).length });
    return;
  }
  const room = client.room;
  if (!room) return;

  switch (msg.type) {
    case 'world_key_take':
      if (client.spend(2)) takeKey(room, client, msg.idx);
      break;
    case 'player_card':
      sendPlayerCard(client, msg.id).catch((err) => console.warn('[Flixtopia] Oyuncu kartı:', err.message));
      break;

    case 'trade_ask':
    case 'trade_offer':
    case 'trade_accept':
    case 'trade_cancel':
    case 'trade_saved':
      if (client.spend(1)) trades.handle(client, msg);
      break;

    case 'vend':
      if (client.spend(5)) {
        vends.handle(client, room, msg).catch((err) => {
          console.warn('[Flixtopia] Otomat:', err.message);
          client.sendJson({ type: 'vend_result', idx: msg.idx, error: 'Şu an yapılamadı, tekrar dene.' });
        });
      } else client.sendJson({ type: 'vend_result', idx: msg.idx, error: 'Biraz yavaş, tekrar dene.' });
      break;

    case 'mpull':
    case 'mban':
    case 'kick':
    case 'ban':
    case 'unban':
    case 'bans':
    case 'pull':
    case 'reset_world':
    case 'inv_view':
    case 'inv_edit':
      handleAdmin(client, room, msg).catch((err) => {
        console.warn('[Flixtopia] Yönetim:', err.message);
        client.sendJson({ type: 'notice', text: 'Şu an yapılamadı, tekrar dene.', ok: false });
      });
      break;

    case 'state': {
      const was = hidden(client);
      const next = cleanState(msg.state, client);
      // Banlı olduğu dünyada mod modunu kapatan moderatör çıkarılır (eski hâliyle, iz bırakmadan)
      if (client.mod && !client.pulledEntry && !guarded({ mod: true, playerState: next }) && isBanned(room, client.key)) {
        removeFromRoom(client, 'ban');
        break;
      }
      client.playerState = next;
      const state = client.playerState;
      if (was !== hidden(client)) {
        if (!was) trades.drop(client);
        // Diğer oyunculara dünyadan ayrılmış ya da yeni girmiş gibi görünür
        for (const c of room.clients) {
          if (c.mod || c === client) continue;
          c.sendJson(was ? { type: 'player_joined', id: client.id, state } : { type: 'player_left', id: client.id, name: state.displayName });
        }
      }
      broadcastFrom(client, room, { type: 'player_state', id: client.id, state });
      break;
    }

    case 'chat': {
      const text = String(msg.text || '').replace(/[<>]/g, '').trim().slice(0, 140);
      const now = Date.now();
      client.chatTimes = client.chatTimes.filter((t) => now - t < 5000);
      if (!text || client.chatTimes.length >= 6) return;
      client.chatTimes.push(now);
      broadcastFrom(client, room, {
        type: 'chat', id: client.id, sender: client.playerState.displayName,
        isModerator: client.playerState.isModerator, look: client.playerState.look, text,
      });
      break;
    }

    // Duyuru (SB): yalnız moderatör gönderir, bütün dünyalardaki oyunculara gider
    case 'sb': {
      const text = String(msg.text || '').replace(/[<>]/g, '').trim().slice(0, 200);
      const now = Date.now();
      client.chatTimes = client.chatTimes.filter((t) => now - t < 5000);
      if (!client.mod || !text || client.chatTimes.length >= 6) return;
      client.chatTimes.push(now);
      // Görünmez moderatörün hangi dünyada olduğu yazılmaz
      const sb = { type: 'sb', sender: client.playerState.displayName, world: hidden(client) ? '' : room.name, text };
      for (const r of rooms.values()) broadcast(r, sb);
      break;
    }

    case 'punch':
      broadcastFrom(client, room, { type: 'player_punch', id: client.id, data: clean(msg.data) });
      break;

    case 'damage': {
      const hits = (Array.isArray(msg.hits) ? msg.hits.slice(0, 25) : []).filter((h) => Array.isArray(h)
        && Number.isInteger(h[0]) && h[0] >= 0 && h[0] < W * H && h[1] > 0 && h[1] <= 1 && canEdit(room, client, h[0]));
      if (hits.length) broadcastFrom(client, room, { type: 'damage', hits: hits.map((h) => [h[0], Number(h[1])]) });
      break;
    }

    case 'take_drop': {
      const got = room.drops.take(client, msg);
      if (got?.type === 'item' && (got.transfer || getItem(got.itemId).isLock)) creditItem(client.key, got.itemId, got.count);
      break;
    }
    case 'mod_drop':
      if (client.mod) room.drops.manual(client, msg.itemId, msg.count);
      break;
    case 'clear_drops':
      if (client.mod) room.drops.clear();
      break;

    case 'cells': {
      if (!Array.isArray(msg.cells)) return;
      const list = msg.cells.slice(0, 2000).filter((c) => Array.isArray(c) && typeof c[0] === 'string');
      const ok = [];
      const bad = [];
      const sources = new Map();
      const locked = new Set(); // kilit kaydı kabul edilen kareler
      const refused = new Set(); // kilit kaydı reddedilen kareler
      const affordable = client.spend(list.length);
      const blocked = []; // oyuncunun üstüne konmak istenen bloklar ve konamayan hava makineleri, çantaya döner
      const before = new Map(); // kilit bloğu konmadan hemen önceki kare: blok ve üstündeki kayıtlar
      for (const [kind, idx, val] of list) {
        if (kind === 'f' && Number.isInteger(val) && getItem(val).isLock && !before.has(idx)) {
          before.set(idx, { f: room.f.get(idx), okAt: ok.length, meta: META.filter((m) => room.meta.get(m).has(idx)).map((m) => [m, room.meta.get(m).get(idx)]) });
        }
        const source = Number.isInteger(idx) ? room.drops.source(kind, idx) : null;
        const inBody = affordable && kind === 'f' && onPlayer(room, client, idx, val);
        if (inBody && !getItem(val).isLock) blocked.push(val); // kilidi aşağıdaki kilit denetimi geri verir
        const done = affordable && !inBody ? applyCell(room, client, kind, idx, val) : null;
        if (!done && kind === 'f' && Number.isInteger(val) && getItem(val).weatherType) blocked.push(val);
        if (kind === 'locks' && val) (done ? locked : refused).add(idx);
        if (done) {
          ok.push(done);
          sources.set(done, source);
          // Kilidin sahibini ve karelerini, kapının temizlenmiş bağını sunucu belirler; farklıysa gönderene de bildir
          if (done[2] && (kind === 'locks' || kind === 'doors' || (kind === 't' && isPriced(done[2].blockId))) && !same(done[2], val)) bad.push(done);
        }
        else if (kind === 'w' || (Number.isInteger(idx) && idx >= 0 && idx < W * H)) {
          bad.push(currentCell(room, kind, idx));
          // Blok geri gelince üstündeki bilgi de (kilit sahibi, tabela yazısı) geri gelsin
          if (kind === 'f') for (const [name, map] of room.meta) if (map.has(idx)) bad.push([name, idx, map.get(idx)]);
        }
      }
      // Kilit reddedildiyse aynı pakette konan kilit bloğunu da geri al
      for (const [kind, idx, val] of list) {
        if (kind !== 'locks' || !val || room.meta.get('locks').has(idx)) continue;
        const was = before.get(idx);
        if (!was || !ok.some((c, i) => i >= was.okAt && c[0] === 'f' && c[1] === idx)) continue;
        // Kilit bloğu ve sonrası geri alınır; aynı paketteki önceki kırma yayınlanır
        for (let i = ok.length - 1; i >= was.okAt; i--) if (ok[i][1] === idx && (ok[i][0] === 'f' || META_SET.has(ok[i][0]))) ok.splice(i, 1);
        if (was.f === undefined) room.f.delete(idx);
        else room.f.set(idx, was.f); // kazılmış kare doğal bloğa dönmez
        for (const map of room.meta.values()) map.delete(idx);
        bad.push(currentCell(room, 'f', idx));
        for (const [name, value] of was.meta) {
          room.meta.get(name).set(idx, value);
          bad.push([name, idx, value]);
        }
      }
      if (ok.length) {
        room.dirty = true;
        if (ok.some(([kind]) => kind === 'locks' || kind === 'f')) updateKeys(room);
        broadcast(room, { type: 'cells', cells: ok }, client);
        room.drops.cells(ok, sources, msg.loot, (itemId) => {
          creditItem(client.key, itemId, 1);
          client.sendJson({ type: 'lock_returned', itemId });
        });
      }
      if (bad.length) client.sendJson({ type: 'cells', cells: bad, rejected: true });
      for (const itemId of blocked) client.sendJson({ type: 'lock_returned', itemId, rejected: true });
      // Konamayan kilit çantaya döner; defterden düşmediği için deftere de yazılmaz
      const lockBlocks = new Map(list.filter(([kind, , val]) => kind === 'f' && Number.isInteger(val) && getItem(val).isLock)
        .map(([, idx, val]) => [idx, val]));
      for (const idx of refused) {
        if (!locked.has(idx) && lockBlocks.has(idx)) client.sendJson({ type: 'lock_returned', itemId: lockBlocks.get(idx), rejected: true });
      }
      break;
    }

    case 'rtc_offer':
    case 'rtc_answer':
    case 'rtc_ice': {
      const target = clients.get(msg.targetId);
      if (target && target.room === room && canSee(target, client) && canSee(client, target)) target.sendJson({ type: msg.type, fromId: client.id, payload: msg.payload });
      break;
    }

    case 'voice_state':
      client.playerState.isSpeaking = Boolean(msg.speaking);
      client.playerState.voiceActive = Boolean(msg.voiceActive);
      broadcastFrom(client, room, {
        type: 'voice_state', id: client.id, speaking: Boolean(msg.speaking), voiceActive: Boolean(msg.voiceActive),
      });
      break;
  }
}

// ==================== HTTP ====================
const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
};

const fileCache = new Map(); // yol -> { mtime, raw, gz, etag }

async function serveFile(req, res, full) {
  const stat = await fs.promises.stat(full);
  if (!stat.isFile()) throw new Error('dosya değil');
  let c = fileCache.get(full);
  if (!c || c.mtime !== stat.mtimeMs) {
    const raw = await fs.promises.readFile(full);
    const gz = /\.(html|js|css)$/.test(full) ? zlib.gzipSync(raw) : null;
    c = { mtime: stat.mtimeMs, raw, gz, etag: `"${crypto.createHash('sha1').update(raw).digest('hex')}"` };
    fileCache.set(full, c);
  }
  const headers = { 'Cache-Control': 'no-cache', ETag: c.etag, Vary: 'Accept-Encoding' };
  if (req.headers['if-none-match'] === c.etag) {
    res.writeHead(304, headers);
    res.end();
    return;
  }
  const useGz = c.gz && /\bgzip\b/.test(req.headers['accept-encoding'] || '');
  if (useGz) headers['Content-Encoding'] = 'gzip';
  headers['Content-Type'] = MIME[path.extname(full).toLowerCase()] || 'application/octet-stream';
  res.writeHead(200, headers);
  res.end(useGz ? c.gz : c.raw);
}

// Site başka adreste olduğu için dış erişim açık; çerez kullanılmaz, kimlik yalnız token'dadır.
const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
  'Access-Control-Max-Age': '86400',
};

function sendJson(res, status, obj) {
  res.writeHead(status, { ...CORS, 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(obj));
}

function readBody(req, max = 512 * 1024) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on('data', (c) => {
      size += c.length;
      if (size > max) {
        reject(new Error('too large'));
        req.destroy();
        return;
      }
      chunks.push(c);
    });
    req.on('end', () => {
      try {
        const v = JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}');
        resolve(v && typeof v === 'object' ? v : {});
      } catch (err) {
        reject(err);
      }
    });
    req.on('error', reject);
  });
}

// Aynı hesabın kayıtları sırayla işlenir: iki istek aynı Gem'i iki kez harcayamaz
const saving = new Map();
function inTurn(key, job) {
  const run = (saving.get(key) || Promise.resolve()).then(job);
  const tail = run.catch(() => {}).then(() => {
    if (saving.get(key) === tail) saving.delete(key);
  });
  saving.set(key, tail);
  return run;
}

// Sekme başına son kayıt sırası: ağda geç kalan eski kayıt yenisinin üstüne yazmaz
const lastSave = new Map();
function isStale(key, { sid, n }) {
  if (typeof sid !== 'string' || !sid || sid.length > 40 || !Number.isSafeInteger(n)) return false; // eski istemci
  const last = lastSave.get(key);
  if (last && last.sid === sid && n < last.n) return true;
  lastSave.delete(key);
  lastSave.set(key, { sid, n });
  if (lastSave.size > 5000) lastSave.delete(lastSave.keys().next().value);
  return false;
}

async function saveState(key, body) {
  let dropped = false;
  if (isStale(key, body)) return dropped;
  if (body.state && typeof body.state === 'object') {
    let state = clean(body.state);
    const prev = (await readJson(`state:${key}`)) || {};
    await settleGifts(key, prev, state);
    if (!isMod(key)) {
      const ledger = await loadLedger(key);
      state = checkItems(ledger, prev, limitState(key, prev, state));
      pending.set(`ledger:${key}`, JSON.stringify(ledger));
    }
    if (body.drop && Array.isArray(state.inventory?.items)) {
      const { worldName, itemId, count } = body.drop;
      const room = rooms.get(worldName);
      const client = room && Array.from(room.clients).find(c => c.key === key);
      if (client) {
        dropped = room.drops.manual(client, itemId, count, state.inventory);
        if (dropped && !client.mod) creditItem(key, itemId, -count);
      }
    }
    pending.set(`state:${key}`, JSON.stringify({ ...state, savedAt: Date.now() }));
  }
  return dropped;
}

async function handleApi(req, res, urlPath) {
  let body;
  try {
    body = await readBody(req);
  } catch {
    sendJson(res, 400, { ok: false, error: 'Geçersiz istek.' });
    return;
  }
  const ip = clientIp(req);

  if (urlPath === '/api/register') {
    const username = String(body.username || '').trim();
    const password = String(body.password || '');
    const key = username.toLowerCase();
    if (!/^[A-Za-z0-9_]{3,16}$/.test(username)) {
      sendJson(res, 400, { ok: false, error: 'Kullanıcı adı 3–16 karakter (harf, rakam veya _) olmalı.' });
      return;
    }
    if (password.length < 6 || password.length > 64) {
      sendJson(res, 400, { ok: false, error: 'Şifre en az 6 karakter olmalı.' });
      return;
    }
    if (tooMany(`reg:${ip}`, 12, 3600 * 1000) || tooMany('reg:toplam', 200, 3600 * 1000)) {
      sendJson(res, 429, { ok: false, error: 'Çok fazla hesap açıldı, biraz sonra tekrar dene.' });
      return;
    }
    if (registering.has(key) || (await getAccount(key))) {
      sendJson(res, 409, { ok: false, error: 'Bu kullanıcı adı zaten alınmış!' });
      return;
    }
    registering.add(key);
    try {
      const salt = crypto.randomBytes(16).toString('hex');
      const acc = { username, salt, hash: await hashPassword(password, salt), createdAt: Date.now() };
      await rawSet([[`acc:${key}`, JSON.stringify(acc)]]);
      accounts.set(key, acc);
      sendJson(res, 201, { ok: true, token: await createToken(key), user: await publicUser(key, acc) });
    } finally {
      registering.delete(key);
    }
    return;
  }

  if (urlPath === '/api/login') {
    const key = String(body.username || '').trim().toLowerCase();
    if (tooMany(`ip:${ip}`, 60, 600 * 1000) || tooMany(`login:${key}`, 12, 600 * 1000)) {
      sendJson(res, 429, { ok: false, error: 'Çok fazla deneme yapıldı, 10 dakika sonra tekrar dene.' });
      return;
    }
    const acc = /^[a-z0-9_]{3,16}$/.test(key) ? await getAccount(key) : null;
    const got = Buffer.from(await hashPassword(String(body.password || '').slice(0, 64), acc ? acc.salt : 'yok'), 'hex');
    if (!acc || !crypto.timingSafeEqual(got, Buffer.from(acc.hash, 'hex'))) {
      sendJson(res, 401, { ok: false, error: 'Kullanıcı adı veya şifre hatalı!' });
      return;
    }
    attempts.delete(`login:${key}`);
    sendJson(res, 200, { ok: true, token: await createToken(key), user: await publicUser(key, acc) });
    return;
  }

  const acc = await accountFromToken(body.token);
  if (!acc) {
    sendJson(res, 401, { ok: false, error: 'Oturum süresi doldu.' });
    return;
  }
  const key = acc.username.toLowerCase();
  if (urlPath === '/api/me') {
    sendJson(res, 200, { ok: true, user: await publicUser(key, acc) });
    return;
  }
  if (urlPath === '/api/save') {
    const dropped = await inTurn(key, () => saveState(key, body));
    sendJson(res, 200, { ok: true, dropped });
    return;
  }
  sendJson(res, 404, { ok: false, error: 'Yok.' });
}

const server = http.createServer((req, res) => {
  const urlPath = (req.url || '/').split('?')[0];

  if (req.method === 'OPTIONS') {
    res.writeHead(204, CORS);
    res.end();
    return;
  }
  if (urlPath === '/health') {
    sendJson(res, 200, { ok: true, game: 'Flixtopia', oyuncu: clients.size, kayit: TURSO ? 'turso' : 'dosya' });
    return;
  }
  if (urlPath.startsWith('/api/') && req.method === 'POST') {
    handleApi(req, res, urlPath).catch((err) => {
      console.warn('[Flixtopia]', urlPath, err.message);
      if (!res.headersSent) sendJson(res, 500, { ok: false, error: 'Sunucu şu an cevap veremiyor, tekrar dene.' });
    });
    return;
  }

  // Oyunun kendi dosyaları (yalnız gerekli olanlar)
  const file = urlPath === '/' ? '/index.html' : path.posix.normalize(urlPath);
  if (!/^\/(index\.html|ayar\.js|(src|css)\/[A-Za-z0-9_/.-]+)$/.test(file) || file.includes('..')) {
    res.writeHead(404);
    res.end('Not Found');
    return;
  }
  const full = path.join(ROOT_DIR, file);
  serveFile(req, res, full).catch(() => {
    res.writeHead(404);
    res.end('Not Found');
  });
});

server.on('upgrade', (req, socket, head) => {
  const key = req.headers['sec-websocket-key'];
  if (!key || (req.url || '').split('?')[0] !== '/ws' || clients.size >= 300) {
    socket.destroy();
    return;
  }
  const accept = crypto.createHash('sha1').update(key + WS_GUID).digest('base64');
  socket.write(
    `HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ${accept}\r\n\r\n`
  );
  socket.setNoDelay(true);

  const client = new WsClient(nextClientId++, socket);
  clients.set(client.id, client);
  const cleanup = () => {
    client.closed = true;
    leaveRoom(client);
    clients.delete(client.id);
  };
  const onMessage = (msg) => {
    try {
      handleMessage(client, msg);
    } catch (err) {
      console.warn('[Flixtopia] Mesaj işlenemedi:', err.message);
    }
  };
  socket.on('data', (chunk) => client.feed(chunk, onMessage));
  socket.on('close', cleanup);
  socket.on('error', cleanup);
  if (head && head.length) client.feed(head, onMessage);
});

// Kopan bağlantıları ayıkla
setInterval(() => {
  const now = Date.now();
  for (const c of clients.values()) {
    if (now - c.lastSeen > 75000) c.socket.destroy();
    else c.sendRaw(encodeWsFrame(Buffer.alloc(0), 0x9));
  }
}, 25000).unref();

setInterval(() => {
  for (const room of rooms.values()) if (room.ready && room.clients.size) room.drops.machines();
}, 300).unref();

// Kaydet; bir dakikadır boş dünyayı bellekten çıkar (kayıtta durur)
setInterval(() => {
  flush().then(() => {
    const now = Date.now();
    for (const [name, room] of rooms) {
      if (room.ready && !room.clients.size && !room.dirty && now - room.emptySince > 60000 && !pending.has(`world:${name}`)) {
        rooms.delete(name);
      }
    }
  });
}, 5000).unref();

let stopping = false;
async function shutdown() {
  if (stopping) return;
  stopping = true;
  for (let i = 0; i < 5; i++) {
    await flush();
    if (!pending.size && !Array.from(rooms.values()).some((r) => r.dirty)) break;
    await new Promise((r) => setTimeout(r, 1000));
  }
  process.exit(0);
}
process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);

server.listen(PORT, '0.0.0.0', () => {
  console.log(`Flixtopia sunucusu açık: ${PORT} (kayıt: ${TURSO ? 'Turso' : 'dosya'})`);
  if (!TURSO && process.env.RENDER) {
    console.warn('UYARI: TURSO_DATABASE_URL yok. Render diski geçicidir, hesaplar ve dünyalar silinir!');
  }
});
