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
const { promisify } = require('util');

const scrypt = promisify(crypto.scrypt);
const PORT = Number(process.env.PORT) || 8080;
const ROOT_DIR = path.resolve(__dirname, '..');
const DATA_DIR = process.env.VERI_KLASORU || path.join(__dirname, 'veri');
const MODS = new Set(
  String(process.env.MODS || '').split(',').map((s) => s.trim().toLowerCase()).filter(Boolean)
);
const TOKEN_MS = 30 * 24 * 3600 * 1000;

// Oyunun dünya ölçüleri (src/core/Constants.js ile aynı)
const W = 100;
const H = 60;
const BEDROCK_Y = 54;
const HAZIR_DUNYALAR = new Set(['START', 'FARM', 'BUYWL', 'PARKOUR']);
const META = [
  'locks', 'signs', 'doors', 'vendingMachines', 'magplants', 'gaias', 'uts', 'displayBoxes',
  'donationBoxes', 'mannequins', 'jammers', 'atms', 'tackleBoxes', 'gravityWells', 'teleporters',
  'storageChests', 'securityCameras', 'bulletinBoards', 'noteBlocks', 'switches',
  'openPortcullises', 'tvChannels', 'neonSignColors', 'bioLabs', 'aquariums',
];
const META_SET = new Set(META);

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
  return { username: acc.username, isModerator: isMod(key), state: raw ? JSON.parse(raw) : null };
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
  if (Array.isArray(v)) return v.slice(0, 120).map((x) => clean(x, depth + 1));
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
  const dr = String(s.displayName || '').startsWith('Dr. ') ? 'Dr. ' : '';
  return {
    displayName: `${dr}${at}${client.username}`,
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
    emote: typeof s.emote === 'string' ? s.emote.replace(/[^a-z_]/gi, '').slice(0, 20) : null,
    equipped,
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
    f: Array.from(room.f),
    b: Array.from(room.b),
    t: Array.from(room.t),
    meta,
    weather: room.weather,
  });
}

async function getRoom(name) {
  let room = rooms.get(name);
  if (!room) {
    room = {
      name, clients: new Set(), f: new Map(), b: new Map(), t: new Map(),
      meta: new Map(META.map((m) => [m, new Map()])), weather: null,
      dirty: false, ready: false, emptySince: Date.now(), loading: null,
    };
    rooms.set(name, room);
    room.loading = (async () => {
      const raw = await dbGet(`world:${name}`);
      if (raw) {
        const d = JSON.parse(raw);
        room.f = new Map(d.f || []);
        room.b = new Map(d.b || []);
        room.t = new Map(d.t || []);
        for (const [m, list] of Object.entries(d.meta || {})) if (META_SET.has(m)) room.meta.set(m, new Map(list));
        room.weather = d.weather || null;
      }
      room.ready = true;
    })().catch((err) => {
      rooms.delete(name);
      throw err;
    });
  }
  await room.loading;
  return room;
}

function roomCells(room) {
  const cells = [];
  for (const [i, v] of room.f) cells.push(['f', i, v]);
  for (const [i, v] of room.b) cells.push(['b', i, v]);
  for (const [i, v] of room.t) cells.push(['t', i, v]);
  for (const [name, map] of room.meta) for (const [i, v] of map) cells.push([name, i, v]);
  if (room.weather) cells.push(['w', 0, room.weather]);
  return cells;
}

function canEdit(room, client, idx) {
  if (client.mod) return true;
  if (room.name === 'PARKOUR') return false;
  const x = idx % W;
  const y = Math.floor(idx / W);
  let whole = null;
  let mine = false;
  let other = false;
  for (const [li, l] of room.meta.get('locks')) {
    if (l.wholeWorld) { whole = l; continue; }
    if (Math.abs((li % W) - x) > l.radius || Math.abs(Math.floor(li / W) - y) > l.radius) continue;
    if (l.owner === client.username) mine = true;
    else if (!l.isPublic) other = true;
  }
  if (mine) return true;
  if (other) return false;
  return !whole || whole.isPublic || whole.owner === client.username;
}

const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

// Kilitli yerde misafirin yapabildikleri: satın almak, bağış bırakmak, panoya not asmak.
function guestMetaOk(name, old, val) {
  if (name === 'securityCameras') return true;
  if (!old || !val) return false;
  if (name === 'vendingMachines') {
    if (old.itemId !== val.itemId || old.mode !== val.mode || old.price !== val.price) return false;
    const qty = old.mode === 'per_wl' ? old.price : 1;
    const cost = old.mode === 'per_wl' ? 1 : old.price;
    const k = (val.earnedWLs - old.earnedWLs) / cost;
    return Number.isInteger(k) && k >= 0 && val.stock >= 0 && old.stock - val.stock === k * qty;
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

/** Tek kareyi uygular. Döner: yayılacak hücre, ya da null (reddedildi). */
function applyCell(room, client, kind, idx, raw) {
  if (kind === 'w') {
    if (typeof raw !== 'string' || !/^[a-z0-9_]{1,40}$/i.test(raw)) return null;
    if (!client.mod) {
      for (const l of room.meta.get('locks').values()) {
        if (l.wholeWorld && !l.isPublic && l.owner !== client.username) return null;
      }
    }
    room.weather = raw;
    return ['w', 0, raw];
  }
  if (!Number.isInteger(idx) || idx < 0 || idx >= W * H) return null;
  const allowed = canEdit(room, client, idx);

  if (kind === 'f' || kind === 'b') {
    if (!allowed || !Number.isInteger(raw) || raw < 0 || raw > 65535) return null;
    if (kind === 'f' && !client.mod && Math.floor(idx / W) >= BEDROCK_Y) return null;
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
    room.t.set(idx, tree);
    return ['t', idx, tree];
  }
  if (!META_SET.has(kind)) return null;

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
      val = { ...old, isPublic: Boolean(val.isPublic) };
    } else {
      if (HAZIR_DUNYALAR.has(room.name) && !client.mod) return null;
      if (val.wholeWorld) for (const l of map.values()) if (l.wholeWorld) return null;
      val = {
        itemId: num(val.itemId, 0, 65535),
        owner: client.username,
        isPublic: Boolean(val.isPublic),
        radius: num(val.radius, 0, 12),
        wholeWorld: Boolean(val.wholeWorld),
      };
    }
  }
  map.set(idx, val);
  return [kind, idx, val];
}

function currentCell(room, kind, idx) {
  if (kind === 'w') return ['w', 0, room.weather];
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

function leaveRoom(client) {
  const room = client.room;
  client.joinSeq += 1;
  if (!room) return;
  client.room = null;
  room.clients.delete(client);
  if (!room.clients.size) room.emptySince = Date.now();
  broadcast(room, { type: 'player_left', id: client.id, name: client.playerState && client.playerState.displayName });
}

async function handleJoin(client, msg) {
  leaveRoom(client);
  const seq = client.joinSeq;
  if (!client.username) {
    const acc = await accountFromToken(msg.token);
    if (!acc) {
      client.sendJson({ type: 'auth_failed' });
      return;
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
  }
  const room = await getRoom(cleanWorldName(msg.worldName));
  if (client.closed || client.joinSeq !== seq) return;
  client.room = room;
  client.playerState = cleanState(msg.state, client);
  const players = Array.from(room.clients, (c) => ({ id: c.id, state: c.playerState }));
  room.clients.add(client);
  client.sendJson({ type: 'world_joined', selfId: client.id, worldName: room.name, players, cells: roomCells(room) });
  broadcast(room, { type: 'player_joined', id: client.id, state: client.playerState }, client);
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
  if (!client.username) return;

  if (msg.type === 'worlds') {
    const list = [];
    for (const r of rooms.values()) if (r.clients.size) list.push({ name: r.name, count: r.clients.size });
    list.sort((a, b) => b.count - a.count);
    client.sendJson({ type: 'worlds', worlds: list.slice(0, 40), total: clients.size });
    return;
  }
  if (msg.type === 'leave_world') {
    leaveRoom(client);
    return;
  }
  const room = client.room;
  if (!room) return;

  switch (msg.type) {
    case 'state':
      client.playerState = cleanState(msg.state, client);
      broadcast(room, { type: 'player_state', id: client.id, state: client.playerState }, client);
      break;

    case 'chat': {
      const text = String(msg.text || '').replace(/[<>]/g, '').trim().slice(0, 140);
      const now = Date.now();
      client.chatTimes = client.chatTimes.filter((t) => now - t < 5000);
      if (!text || client.chatTimes.length >= 6) return;
      client.chatTimes.push(now);
      broadcast(room, {
        type: 'chat', id: client.id, sender: client.playerState.displayName,
        isModerator: client.playerState.isModerator, text,
      }, client);
      break;
    }

    case 'punch':
      broadcast(room, { type: 'player_punch', id: client.id, data: clean(msg.data) }, client);
      break;

    case 'cells': {
      if (!Array.isArray(msg.cells)) return;
      const list = msg.cells.slice(0, 2000).filter((c) => Array.isArray(c) && typeof c[0] === 'string');
      const ok = [];
      const bad = [];
      const affordable = client.spend(list.length);
      for (const [kind, idx, val] of list) {
        const done = affordable ? applyCell(room, client, kind, idx, val) : null;
        if (done) ok.push(done);
        else if (kind === 'w' || (Number.isInteger(idx) && idx >= 0 && idx < W * H)) bad.push(currentCell(room, kind, idx));
      }
      if (ok.length) {
        room.dirty = true;
        broadcast(room, { type: 'cells', cells: ok }, client);
      }
      if (bad.length) client.sendJson({ type: 'cells', cells: bad, rejected: true });
      break;
    }

    case 'rtc_offer':
    case 'rtc_answer':
    case 'rtc_ice': {
      const target = clients.get(msg.targetId);
      if (!target || target.room !== room || !msg.payload || typeof msg.payload !== 'object') break;
      if (JSON.stringify(msg.payload).length > 24000) break;
      target.sendJson({ type: msg.type, fromId: client.id, payload: msg.payload });
      break;
    }

    case 'voice_state':
      client.playerState.isSpeaking = Boolean(msg.speaking);
      client.playerState.voiceActive = Boolean(msg.voiceActive);
      broadcast(room, {
        type: 'voice_state', id: client.id, speaking: Boolean(msg.speaking), voiceActive: Boolean(msg.voiceActive),
      }, client);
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
};

// İzinli origin kontrolü: çerez kullanılmasa da yabancı sitelerin API/WebSocket erişimini engeller.
const ALLOWED_ORIGINS = new Set(['https://hakanastily.com', 'https://www.hakanastily.com']);
function isAllowedOrigin(req) {
  const origin = String(req.headers.origin || '');
  if (!origin) return true;
  if (ALLOWED_ORIGINS.has(origin)) return true;
  const hostHeader = String(req.headers.host || '');
  if (hostHeader && (origin === `https://${hostHeader}` || origin === `http://${hostHeader}`)) return true;
  const host = hostHeader.split(':')[0];
  if ((host === 'localhost' || host === '127.0.0.1') && /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)) return true;
  return false;
}
function corsHeaders(req) {
  const origin = String(req.headers.origin || '');
  const base = {
    'Vary': 'Origin',
    'X-Content-Type-Options': 'nosniff',
  };
  if (origin && isAllowedOrigin(req)) {
    return {
      ...base,
      'Access-Control-Allow-Origin': origin,
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
      'Access-Control-Max-Age': '86400',
    };
  }
  return base;
}

function sendJson(res, status, obj, req) {
  res.writeHead(status, { ...(req ? corsHeaders(req) : { 'X-Content-Type-Options': 'nosniff' }), 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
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

async function handleApi(req, res, urlPath) {
  if (req.headers.origin && !isAllowedOrigin(req)) {
    sendJson(res, 403, { ok: false, error: 'İzin verilmeyen kaynak.' }, req);
    return;
  }
  let body;
  try {
    body = await readBody(req);
  } catch {
    sendJson(res, 400, { ok: false, error: 'Geçersiz istek.' }, req);
    return;
  }
  const ip = clientIp(req);

  if (urlPath === '/api/register') {
    const username = String(body.username || '').trim();
    const password = String(body.password || '');
    const key = username.toLowerCase();
    if (!/^[A-Za-z0-9_]{3,16}$/.test(username)) {
      sendJson(res, 400, { ok: false, error: 'Kullanıcı adı 3–16 karakter (harf, rakam veya _) olmalı.' }, req);
      return;
    }
    if (password.length < 6 || password.length > 64) {
      sendJson(res, 400, { ok: false, error: 'Şifre en az 6 karakter olmalı.' }, req);
      return;
    }
    if (tooMany(`reg:${ip}`, 12, 3600 * 1000)) {
      sendJson(res, 429, { ok: false, error: 'Çok fazla hesap açıldı, biraz sonra tekrar dene.' }, req);
      return;
    }
    if (registering.has(key) || (await getAccount(key))) {
      sendJson(res, 409, { ok: false, error: 'Bu kullanıcı adı zaten alınmış!' }, req);
      return;
    }
    registering.add(key);
    try {
      const salt = crypto.randomBytes(16).toString('hex');
      const acc = { username, salt, hash: await hashPassword(password, salt), createdAt: Date.now() };
      await rawSet([[`acc:${key}`, JSON.stringify(acc)]]);
      accounts.set(key, acc);
      sendJson(res, 201, { ok: true, token: await createToken(key), user: await publicUser(key, acc) }, req);
    } finally {
      registering.delete(key);
    }
    return;
  }

  if (urlPath === '/api/login') {
    const key = String(body.username || '').trim().toLowerCase();
    if (tooMany(`ip:${ip}`, 60, 600 * 1000) || tooMany(`login:${key}`, 12, 600 * 1000)) {
      sendJson(res, 429, { ok: false, error: 'Çok fazla deneme yapıldı, 10 dakika sonra tekrar dene.' }, req);
      return;
    }
    const acc = /^[a-z0-9_]{3,16}$/.test(key) ? await getAccount(key) : null;
    const got = Buffer.from(await hashPassword(String(body.password || '').slice(0, 64), acc ? acc.salt : 'yok'), 'hex');
    if (!acc || !crypto.timingSafeEqual(got, Buffer.from(acc.hash, 'hex'))) {
      sendJson(res, 401, { ok: false, error: 'Kullanıcı adı veya şifre hatalı!' }, req);
      return;
    }
    attempts.delete(`login:${key}`);
    sendJson(res, 200, { ok: true, token: await createToken(key), user: await publicUser(key, acc) }, req);
    return;
  }

  const acc = await accountFromToken(body.token);
  if (!acc) {
    sendJson(res, 401, { ok: false, error: 'Oturum süresi doldu.' }, req);
    return;
  }
  const key = acc.username.toLowerCase();
  if (urlPath === '/api/me') {
    sendJson(res, 200, { ok: true, user: await publicUser(key, acc) }, req);
    return;
  }
  if (urlPath === '/api/save') {
    if (body.state && typeof body.state === 'object' && !Array.isArray(body.state)) {
      const cleaned = clean(body.state);
      const serialized = JSON.stringify({ ...(cleaned && typeof cleaned === 'object' ? cleaned : {}), savedAt: Date.now() });
      if (serialized.length > 256000) {
        sendJson(res, 413, { ok: false, error: 'Kayıt çok büyük.' }, req);
        return;
      }
      pending.set(`state:${key}`, serialized);
    }
    sendJson(res, 200, { ok: true }, req);
    return;
  }
  sendJson(res, 404, { ok: false, error: 'Yok.' }, req);
}

const server = http.createServer((req, res) => {
  const urlPath = (req.url || '/').split('?')[0];

  if (req.method === 'OPTIONS') {
    res.writeHead(204, corsHeaders(req));
    res.end();
    return;
  }
  if (urlPath === '/health') {
    sendJson(res, 200, { ok: true, game: 'Flixtopia', oyuncu: clients.size, kayit: TURSO ? 'turso' : 'dosya' }, req);
    return;
  }
  if (urlPath.startsWith('/api/') && req.method === 'POST') {
    handleApi(req, res, urlPath).catch((err) => {
      console.warn('[Flixtopia]', urlPath, err.message);
      if (!res.headersSent) sendJson(res, 500, { ok: false, error: 'Sunucu şu an cevap veremiyor, tekrar dene.' }, req);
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
  fs.stat(full, (err, stat) => {
    if (err || !stat.isFile()) {
      res.writeHead(404);
      res.end('Not Found');
      return;
    }
    res.writeHead(200, {
      'Content-Type': MIME[path.extname(full).toLowerCase()] || 'application/octet-stream',
      'Cache-Control': 'no-cache',
      'X-Content-Type-Options': 'nosniff',
    });
    fs.createReadStream(full).pipe(res);
  });
});

const ipConns = new Map();
server.on('upgrade', (req, socket, head) => {
  const key = req.headers['sec-websocket-key'];
  const ip = clientIp(req);
  const ipCount = ipConns.get(ip) || 0;
  if (!key || (req.url || '').split('?')[0] !== '/ws' || clients.size >= 300 || ipCount >= 12 || !isAllowedOrigin(req)) {
    socket.destroy();
    return;
  }
  ipConns.set(ip, ipCount + 1);
  const accept = crypto.createHash('sha1').update(key + WS_GUID).digest('base64');
  socket.write(
    `HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ${accept}\r\n\r\n`
  );
  socket.setNoDelay(true);

  const client = new WsClient(nextClientId++, socket);
  clients.set(client.id, client);
  const cleanup = () => {
    if (client.closed) return;
    client.closed = true;
    const left = (ipConns.get(ip) || 1) - 1;
    if (left <= 0) ipConns.delete(ip); else ipConns.set(ip, left);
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
