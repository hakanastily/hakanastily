// hakanastily.com hesap sunucusu (Vercel + Turso). GitHub'daki yeri: api/hesap.mjs
// Vercel'de gerekenler: Turso veritabanı ve gizli değişkenler ADMIN_PASS ile PEPPER (uzun rastgele yazı).
// Şifreler bu dosyada YAZMAZ. Veritabanında yalnızca geri çevrilemeyen özetleri durur.
const SITES = ['https://hakanastily.com', 'https://www.hakanastily.com'];
const ADMINS = ['Hakan', 'hakanastily', 'hakanflix', 'admin', 'owner'];
const GAMES = ['okey', 'flixpoly', 'pisti', 'uno', 'blackjack', 'kizmabirader', 'adamasmaca', 'ciz', 'vampirkoylu', 'dnd', 'satranc', 'mayin', 'rulet', 'slot'];
// Tier listesi: aynı tierdeki her şey aynı fiyattır. skin.js içindeki TIERS ile aynı kalmalı
const TIERS = {
  S: { price: 3000, uno: 'ejderates aysihri galaksi', pisti: 'ejderinci karakabuto perikanadi neonkanat', rack: 'ejdernar karaoni ayisigi', table: 'ejdernar karaoni ayisigi', kboard: 'karaoni aysihri', kbase: 'karaoni aysihri', fpawn: 'ejder anka gezegen', dice: 'yildiztozu cehennem prizma' },
  A: { price: 2000, uno: 'superkahraman yesimtasi neondevre altindeko pistbeyi', pisti: 'tilkimaske ahtapot gecekahramani kuzeybuz aykanat', rack: 'neonsehir kahramanlar garaj buharli', table: 'neonsehir kahramanlar garaj buharli', kboard: 'celikmecha neonarena cizgiroman', kbase: 'celikmecha neonarena cizgiroman', fpawn: 'robot ahtapot donme', dice: 'kanay simsek kralaltin' },
  B: { price: 1300, uno: 'fiyonklukedi spreyduvar dalgali gunbatimi', pisti: 'gunestarot pirincsaat ormandostu pembekedi geceyarisi zumrutdeko', rack: 'spreyduvar kedifiyonk mordamar altincatlak kapadokya bogaz', table: 'spreyduvar kedifiyonk mordamar altincatlak hali', kboard: 'pistgaraj pembekedi ormanyolu', kbase: 'pistgaraj pembekedi ormanyolu', fpawn: 'kedi baykus lale fener', dice: 'zehir ametist mermer' },
  C: { price: 800, uno: 'pikselmacera retrohalka geometri pamukbulut', pisti: 'bordokanat safirsarma sokakzinciri', rack: 'tel sedef telkari ebru mermer iznik', table: 'konak mehtap deko ebru', kboard: 'pikselkale sokakduvar', kbase: 'pikselkale sokakduvar', fpawn: 'simit cay balon', dice: 'bakir orman gece' }
};
const ITEMS = {}; for (const { price, ...kinds } of Object.values(TIERS)) for (const k in kinds) kinds[k].split(' ').forEach(id => { ITEMS[k + ':' + id] = price; });
// Satıştan kalkan eşyalar: alan varsa ilk girişinde parası geri verilir
const GONE = {
  'uno:vintage': 750, 'uno:retro': 750, 'uno:bauhaus': 750, 'uno:isvicre': 750, 'uno:duvar': 750, 'uno:gecemoru': 1200, 'uno:pop': 1200, 'uno:manga': 1200, 'uno:dalga': 1200, 'uno:joystick': 1200, 'uno:vapor': 1800, 'uno:mermer': 1800, 'uno:neon': 1800, 'uno:sakura': 1800, 'uno:deko': 1800, 'uno:malakit': 1800, 'uno:cyber': 2800, 'uno:aurora': 2800, 'uno:nova': 2800,
  'pisti:bordo': 750, 'pisti:klasik': 750, 'pisti:safir': 750, 'pisti:gece': 750, 'pisti:zumrut': 750, 'pisti:geometri': 1200, 'pisti:pirinc': 1200, 'pisti:kelebek': 1200, 'pisti:kedi': 1200, 'pisti:boya': 1200, 'pisti:viking': 1800, 'pisti:kanat': 1800, 'pisti:tarot': 1800, 'pisti:lapis': 1800, 'pisti:kraken': 1800, 'pisti:tilki': 1800, 'pisti:ejder': 2800,
  'kboard:fiyonk': 1900, 'kboard:minik': 1900, 'kboard:orman': 1900, 'kboard:sokak': 1900, 'kboard:kale': 1900, 'kboard:sihir': 3000,
  'kbase:fiyonk': 1200, 'kbase:minik': 1200, 'kbase:orman': 1200, 'kbase:sokak': 1200, 'kbase:kale': 1200, 'kbase:sihir': 1800,
  'rack:boya': 1800, 'rack:abanoz': 2200, 'rack:tezhip': 2200, 'rack:simsek': 2200,
  'table:abanoz': 1800, 'table:simsek': 1800, 'table:boya': 1800, 'table:tezhip': 2200,
  'uno:graffiti': 1200, 'uno:piksel': 1200, 'uno:bulut': 1200, 'uno:yaris': 1200, 'uno:sehir': 1200, 'uno:ates': 1800, 'uno:fiyonk': 1800, 'uno:rgb': 2800, 'uno:ejder': 2800, 'uno:sihir': 2800,
  'pisti:zincir': 1200, 'pisti:sokak': 1200, 'pisti:takim': 1200, 'pisti:minik': 1200, 'pisti:mecha': 1800, 'pisti:fiyonk': 1800, 'pisti:orman': 1800, 'pisti:kitsune': 2800, 'pisti:samuray': 2800, 'pisti:sihir': 2800,
  'kboard:yaris': 1900, 'kboard:krallik': 1900, 'kboard:mecha': 3000, 'kboard:oni': 3000, 'kboard:rgb': 3000,
  'kbase:yaris': 1200, 'kbase:krallik': 1200, 'kbase:mecha': 1800, 'kbase:oni': 1800, 'kbase:rgb': 1800,
  'rack:duvar': 1800, 'rack:sehir': 1800, 'rack:fiyonk': 1800, 'rack:sihir': 2800, 'rack:oni': 2800, 'rack:ejder': 2800,
  'table:duvar': 1800, 'table:sehir': 1800, 'table:fiyonk': 1800, 'table:sihir': 2800, 'table:oni': 2800, 'table:ejder': 2800
};
const START = 100, DAILY = 25, DAY_CAP = 300, IMPORT_CAP = 500, GAP = 40, SESSION_DAYS = 90;

const enc = new TextEncoder(), hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join(''), rnd = n => hex(crypto.getRandomValues(new Uint8Array(n)));
const lower = s => String(s).toLocaleLowerCase('en').replace(/ı/g, 'i').replace(/i̇/g, 'i');
const sha = async t => hex(await crypto.subtle.digest('SHA-256', enc.encode(t)));
async function hmac(key, t) { const k = await crypto.subtle.importKey('raw', enc.encode(key), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']); return hex(await crypto.subtle.sign('HMAC', k, enc.encode(t))); }
async function passHash(env, pass, salt) { // önce gizli anahtarla karıştır, sonra yavaş özet al
  const k = await crypto.subtle.importKey('raw', enc.encode(await hmac(env.PEPPER, pass)), 'PBKDF2', false, ['deriveBits']);
  return hex(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: enc.encode(salt), iterations: 210000 }, k, 256));
}
const same = (a, b) => { a = String(a); b = String(b); let d = a.length ^ b.length; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i % (b.length || 1)); return d === 0; };
const now = () => Math.floor(Date.now() / 1000), today = () => new Date(Date.now() + 3 * 36e5).toISOString().slice(0, 10); // Türkiye günü
class Bad extends Error { constructor(m, s = 400) { super(m); this.s = s; } }
const int = (v, a, b) => { v = Math.floor(Number(v)); return Number.isFinite(v) ? Math.max(a, Math.min(b, v)) : a; };
const parse = (t, d) => { try { const v = JSON.parse(t); return v && typeof v === 'object' ? v : d; } catch (e) { return d; } };

// ---- Veritabanı: Turso'ya düz HTTP ile bağlanır, ek paket gerekmez ----
const cell = c => (c.type === 'null' ? null : c.type === 'integer' ? Number(c.value) : c.value), arg = v => (v == null ? { type: 'null' } : typeof v === 'number' ? { type: 'integer', value: String(Math.trunc(v)) } : { type: 'text', value: String(v) });
function turso(url, key) {
  const go = async L => {
    const q = await fetch(url.replace(/^libsql:/, 'https:').replace(/\/+$/, '') + '/v2/pipeline', { method: 'POST', headers: { 'Content-Type': 'application/json', ...(key ? { Authorization: 'Bearer ' + key } : {}) }, body: JSON.stringify({ requests: [...L.map(s => ({ type: 'execute', stmt: { sql: s.q, args: s.a.map(arg) } })), { type: 'close' }] }), signal: AbortSignal.timeout(9000) });
    if (!q.ok) throw new Error('Turso ' + q.status + ' ' + (await q.text()).slice(0, 200));
    return (await q.json()).results.slice(0, L.length).map(x => { if (x.type !== 'ok') throw new Error('Turso: ' + (x.error && x.error.message)); const R = x.response.result; return R.rows.map(w => Object.fromEntries(R.cols.map((c, i) => [c.name, cell(w[i])]))); });
  };
  const st = (q, a = []) => ({ q, a, bind: (...b) => st(q, b), first: async () => (await go([{ q, a }]))[0][0] || null, all: async () => ({ results: (await go([{ q, a }]))[0] }), run: () => go([{ q, a }]) });
  return { prepare: q => st(q), batch: go };
}
let env0;
function ayar() { // Vercel, veritabanı değişkenlerinin başına ek koyabilir; o yüzden adın sonuna bakılır
  if (env0) return env0; const E = process.env, f = n => { const k = Object.keys(E).find(k => k === n) || Object.keys(E).find(k => k.endsWith('_' + n)); return k && E[k] ? E[k].trim() : ''; }, u = f('TURSO_DATABASE_URL');
  return env0 = { DB: u ? turso(u, f('TURSO_AUTH_TOKEN')) : null, PEPPER: E.PEPPER, ADMIN_PASS: E.ADMIN_PASS };
}

let ready;
const setup = env => ready || (ready = env.DB.batch([
  `CREATE TABLE IF NOT EXISTS users (id INTEGER PRIMARY KEY, name TEXT NOT NULL, lname TEXT NOT NULL UNIQUE, hash TEXT NOT NULL, salt TEXT NOT NULL, role TEXT NOT NULL DEFAULT 'user', coins INTEGER NOT NULL DEFAULT 0, stats TEXT NOT NULL DEFAULT '{}', prefs TEXT NOT NULL DEFAULT '{}', owned TEXT NOT NULL DEFAULT '[]', created INTEGER NOT NULL, seen INTEGER NOT NULL, gift TEXT NOT NULL DEFAULT '', day TEXT NOT NULL DEFAULT '', dayc INTEGER NOT NULL DEFAULT 0, lastres INTEGER NOT NULL DEFAULT 0, ban INTEGER NOT NULL DEFAULT 0)`,
  `CREATE TABLE IF NOT EXISTS sessions (th TEXT PRIMARY KEY, uid INTEGER NOT NULL, exp INTEGER NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS tries (k TEXT PRIMARY KEY, n INTEGER NOT NULL, t INTEGER NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS photos (uid INTEGER PRIMARY KEY, id TEXT NOT NULL UNIQUE, img TEXT NOT NULL, t INTEGER NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS fx (uid INTEGER PRIMARY KEY, title TEXT NOT NULL DEFAULT '', tt INTEGER NOT NULL DEFAULT 0, lt INTEGER NOT NULL DEFAULT 0, page TEXT NOT NULL DEFAULT '', pt INTEGER NOT NULL DEFAULT 0)`,
  `CREATE TABLE IF NOT EXISTS meta (k TEXT PRIMARY KEY, v TEXT NOT NULL, t INTEGER NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS lvl (uid INTEGER PRIMARY KEY, xp INTEGER NOT NULL DEFAULT 0)`,
  `CREATE TABLE IF NOT EXISTS odalar (k TEXT PRIMARY KEY, t INTEGER NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS lobi (k TEXT PRIMARY KEY, g TEXT NOT NULL, h TEXT NOT NULL, ad TEXT NOT NULL, n INTEGER NOT NULL, m INTEGER NOT NULL, kl INTEGER NOT NULL, ac INTEGER NOT NULL, bs INTEGER NOT NULL, t INTEGER NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS mutes (uid INTEGER PRIMARY KEY, t INTEGER NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS posts (id INTEGER PRIMARY KEY, uid INTEGER NOT NULL, txt TEXT NOT NULL, img TEXT NOT NULL DEFAULT '', t INTEGER NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS pimgs (id TEXT PRIMARY KEY, img TEXT NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS likes (pid INTEGER NOT NULL, uid INTEGER NOT NULL, PRIMARY KEY (pid, uid))`,
  `CREATE TABLE IF NOT EXISTS coms (id INTEGER PRIMARY KEY, pid INTEGER NOT NULL, uid INTEGER NOT NULL, txt TEXT NOT NULL, t INTEGER NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS dnd (code TEXT PRIMARY KEY, uid INTEGER NOT NULL, dm TEXT NOT NULL DEFAULT '', mem TEXT NOT NULL DEFAULT '[]', title TEXT NOT NULL, data TEXT NOT NULL, n INTEGER NOT NULL, t INTEGER NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS dndk (code TEXT PRIMARY KEY, h TEXT NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS duyurular (id INTEGER PRIMARY KEY, uid INTEGER NOT NULL, title TEXT NOT NULL DEFAULT '', txt TEXT NOT NULL, pin INTEGER NOT NULL DEFAULT 0, t INTEGER NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS dms (id INTEGER PRIMARY KEY, a INTEGER NOT NULL, b INTEGER NOT NULL, s INTEGER NOT NULL, txt TEXT NOT NULL, t INTEGER NOT NULL, r INTEGER NOT NULL DEFAULT 0)`,
  `CREATE TABLE IF NOT EXISTS mines (uid INTEGER PRIMARY KEY, bet INTEGER NOT NULL, n INTEGER NOT NULL, bombs TEXT NOT NULL, open TEXT NOT NULL DEFAULT '[]', t INTEGER NOT NULL)`,
  `CREATE INDEX IF NOT EXISTS coms_pid ON coms (pid)`, `CREATE INDEX IF NOT EXISTS posts_uid ON posts (uid)`,
  `CREATE INDEX IF NOT EXISTS dms_pair ON dms (a, b, id)`, `CREATE INDEX IF NOT EXISTS dms_a ON dms (a, id)`, `CREATE INDEX IF NOT EXISTS dms_b ON dms (b, id)`
].map(q => env.DB.prepare(q))).catch(e => { ready = null; throw e; }));

const pub = u => ({ name: u.name, role: u.role, coins: u.coins, stats: parse(u.stats, {}), prefs: parse(u.prefs, {}), owned: parse(u.owned, []), created: u.created, gift: u.gift !== today() });
async function limit(env, key, max, win) { // aynı yerden art arda deneme sınırı
  const k = await hmac(env.PEPPER, key), t = now();
  const r = await env.DB.prepare(`INSERT INTO tries (k, n, t) VALUES (?1, 1, ?2) ON CONFLICT(k) DO UPDATE SET n = CASE WHEN ?2 - t > ?3 THEN 1 ELSE n + 1 END, t = CASE WHEN ?2 - t > ?3 THEN ?2 ELSE t END RETURNING n`).bind(k, t, win).first();
  if (r.n > max) throw new Bad('Çok fazla deneme oldu. Biraz bekleyip tekrar dene.', 429);
  return k;
}
async function openSession(env, uid) { const tok = rnd(32); await env.DB.prepare('INSERT INTO sessions (th, uid, exp) VALUES (?, ?, ?)').bind(await sha(tok), uid, now() + SESSION_DAYS * 86400).run(); return tok; }
async function who(req, env) {
  const m = /^Bearer ([0-9a-f]{64})$/.exec(req.headers.get('Authorization') || ''); if (!m) throw new Bad('Oturum açman gerekiyor.', 401);
  const th = await sha(m[1]), u = await env.DB.prepare('SELECT u.* FROM sessions s JOIN users u ON u.id = s.uid WHERE s.th = ? AND s.exp > ?').bind(th, now()).first();
  if (!u) throw new Bad('Oturumun kapanmış, tekrar gir.', 401); if (u.ban) throw Object.assign(new Bad('Bu hesap yasaklandı.', 403), { ban: 1 }); u.th = th; return refund(env, u);
}
async function refund(env, u) {
  const own = parse(u.owned, []), L = Array.isArray(own) ? own.filter(k => Object.hasOwn(GONE, k)) : []; if (!L.length) return u;
  const r = await env.DB.prepare('UPDATE users SET coins = coins + ?1, owned = ?2 WHERE id = ?3 AND owned = ?4 RETURNING *').bind(L.reduce((a, k) => a + GONE[k], 0), JSON.stringify(own.filter(k => !L.includes(k))), u.id, u.owned).first();
  return r ? { ...r, th: u.th } : u;
}
// Seviye: 1. seviyeden 2.ye 100 puan, sonraki her seviye 50 puan daha uzun
const xpAt = L => 100 * (L - 1) + 25 * (L - 1) * (L - 2), levelOf = xp => { let L = 1; while (L < 500 && xpAt(L + 1) <= xp) L++; return L; }, UPCOIN = 25;
// Kişinin görünüşü. vf yazısı oyunlarda dolaşır: rol~fotoğraf~seviye~susturuldu mu~ad
const vfOf = u => [u.role, u.ph || '', levelOf(u.xp || 0), u.mt > now() ? 'M' : '', u.name].join('~');
async function look(env, u) {
  const x = await env.DB.prepare('SELECT (SELECT id FROM photos WHERE uid = ?1) ph, (SELECT xp FROM lvl WHERE uid = ?1) xp, (SELECT t FROM mutes WHERE uid = ?1) mt').bind(u.id).first(), xp = x.xp || 0;
  return { ph: x.ph || '', xp, level: levelOf(xp), mute: x.mt > now() ? x.mt : 0, vf: vfOf({ ...u, ...x }) };
}
const CARD = "json_extract(u.prefs, '$.avatar') av, u.id uid, u.name, u.role, (SELECT id FROM photos WHERE uid = u.id) ph, (SELECT xp FROM lvl WHERE uid = u.id) xp, (SELECT t FROM mutes WHERE uid = u.id) mt";
const setMeta = (env, k, v) => env.DB.prepare('INSERT INTO meta (k, v, t) VALUES (?1, ?2, ?3) ON CONFLICT(k) DO UPDATE SET v = ?2, t = ?3').bind(k, v, now()).run();
const PAGES = ['okey', 'oyun', 'pisti', 'uno', 'blackjack', 'kizmabirader', 'adamasmaca', 'ciz', 'vampirkoylu', 'dnd', 'satranc', 'mayin', 'rulet', 'slot'];
const closed = async env => { const x = await env.DB.prepare("SELECT v FROM meta WHERE k = 'kapali'").first(), L = x ? parse(x.v, []) : []; return Array.isArray(L) ? L.filter(k => PAGES.includes(k)) : []; };
const clean = (s, n) => String(s || '').replace(/[<>~\u0000-\u001f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);
async function target(env, id) { const u = await env.DB.prepare('SELECT u.*, COALESCE(f.pt, 0) pt FROM users u LEFT JOIN fx f ON f.uid = u.id WHERE u.id = ?').bind(int(id, 0, 1e12)).first(); if (!u) throw new Bad('Kullanıcı bulunamadı.', 404); return u; }
const maybe = async (req, env) => { try { return await who(req, env); } catch (e) { return null; } };
async function talker(req, env) { const u = await who(req, env), m = await env.DB.prepare('SELECT t FROM mutes WHERE uid = ? AND t > ?').bind(u.id, now()).first(); if (m) throw new Bad('Susturuldun, şu an yazamazsın.', 403); return u; }
const jpeg = (s, max) => { const m = /^data:image\/jpeg;base64,([A-Za-z0-9+/]+={0,2})$/.exec(String(s)); if (!m || m[1].length > max || !m[1].startsWith('/9j/')) throw new Bad('Bu fotoğraf kullanılamadı, başka bir tane dene.'); return m[1]; };
const lines = (s, n) => String(s || '').replace(/[\u0000-\u0009\u000b-\u001f]/g, ' ').replace(/ {3,}/g, '  ').replace(/\n{3,}/g, '\n\n').trim().slice(0, n);
const POST = `SELECT p.id, p.txt, p.img, p.t, ${CARD}, (SELECT COUNT(*) FROM likes WHERE pid = p.id) lk, (SELECT COUNT(*) FROM coms WHERE pid = p.id) cm, (SELECT COUNT(*) FROM likes WHERE pid = p.id AND uid = ?1) me FROM posts p JOIN users u ON u.id = p.uid AND u.ban = 0`;
const postOut = (x, me) => ({ id: x.id, txt: x.txt, img: x.img, t: x.t, name: x.name, av: x.av || '', vf: vfOf(x), lk: x.lk, cm: x.cm, me: !!x.me, own: !!me && (me.id === x.uid || me.role === 'admin') });
const dndCode = c => /^[a-z0-9]{5}$/.test(String(c)), dndKey = k => typeof k === 'string' && /^[a-z0-9]{10}$/.test(k), dndHash = (env, c, k) => hmac(env.PEPPER, 'dnd' + c + k);
const admin = u => { if (u.role !== 'admin') throw new Bad('Bu bölüm yalnızca yöneticiler için.', 403); };
const goodPass = p => { if (typeof p !== 'string' || p.length < 6 || p.length > 72) throw new Bad('Şifre en az 6, en çok 72 karakter olmalı.'); return p; };
function cleanPrefs(p) { // yalnızca bilinen ayarlar, küçük boyutta
  const o = {}, H = /^#[0-9a-f]{6}$/i, th = t => t && H.test(t.bg) && H.test(t.accent) && H.test(t.accent2) ? { mode: t.mode === 'original' ? 'original' : 'custom', bg: t.bg, accent: t.accent, accent2: t.accent2 } : null; if (!p || typeof p !== 'object') return o;
  if (th(p.theme)) o.theme = th(p.theme); if (Array.isArray(p.presets)) o.presets = p.presets.slice(0, 12).filter(x => x && th(x)).map(x => ({ ...th(x), name: String(x.name || 'Temam').slice(0, 18) }));
  if (Array.isArray(p.quick)) o.quick = p.quick.slice(0, 12).map(x => String(x).slice(0, 60)); if (p.nick) o.nick = String(p.nick).slice(0, 14); if (typeof p.bio === 'string') o.bio = lines(p.bio, 120); if (p.avatar) o.avatar = String(p.avatar).slice(0, 12); if (typeof p.skin === 'string') o.skin = p.skin.slice(0, 20);
  if (p.skins && typeof p.skins === 'object') { const q = {}; for (const k of ['uno', 'pisti', 'kboard', 'kbase', 'fpawn', 'dice']) if (/^[a-z]{1,20}$/.test(p.skins[k])) q[k] = p.skins[k]; o.skins = q; } return o;
}
function calcElo(r, opp, res, played) {
  const cur = int(r || 1000, 100, 3200), op = int(opp || 1000, 100, 3200);
  const s = res === 1 || res === 0.5 || res === 0 ? res : null;
  if (s === null) return null;
  const k = played < 20 ? 32 : cur >= 2200 ? 16 : 24;
  const exp = 1 / (1 + Math.pow(10, (op - cur) / 400));
  const next = int(Math.round(cur + k * (s - exp)), 100, 3200);
  return { prev: cur, next, delta: next - cur };
}
function addStat(st, game, win, amt, eloOpt) {
  const g = st[game] || (st[game] = { p: 0, w: 0, c: 0 });
  if (game === 'satranc' && eloOpt && typeof eloOpt === 'object') {
    const e = calcElo(g.elo || 1000, eloOpt.opp, +eloOpt.res, g.p || 0);
    if (e) { g.elo = e.next; g.eloPeak = Math.max(g.eloPeak || 1000, e.next); }
  }
  g.p++; if (win) g.w++; g.c += amt; g.t = now(); return st;
}

const MIN_BET = 5, MAX_BET = 50000, MAX_PAY = 5000000;
const RUL_RED = new Set([1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36]);
function randInt(max) {
  const lim = Math.floor(0x100000000 / max) * max, buf = new Uint32Array(1);
  do { crypto.getRandomValues(buf); } while (buf[0] >= lim);
  return buf[0] % max;
}
function minesMult(m, k) {
  if (k <= 0) return 1;
  let p = 1;
  for (let i = 0; i < k; i++) p *= (25 - i) / (25 - m - i);
  return Math.max(1.01, Math.floor(p * 0.97 * 100) / 100);
}

const SLOT_STRIP = [0,0,0,0,0,0,0,0, 1,1,1,1,1,1,1, 2,2,2,2,2,2, 3,3,3,3,3, 4,4,4, 5,5, 6]; // 0:🍒 1:🍋 2:🔔 3:🍀 4:💎 5:7️⃣ 6:👑
const SLOT_PAY = [3, 5, 7, 10, 15, 25, 50];
function slotPayout(r) {
  const [a, b, c] = r;
  if (a === b && b === c) return SLOT_PAY[a];
  if (a === b || b === c || a === c) {
    const pair = a === b ? a : b === c ? b : a;
    if (pair === 0 || pair >= 4) return 1.5;
  }
  return 0;
}

const API = {
  // Açık odaların listesi: oda sahibi yazar ve tazeler, şifrenin kendisi hiç gönderilmez, yalnız kilitli olduğu yazılır
  async 'lobi/yaz'(req, env, d, ip) {
    const g = String(d.g), c = String(d.c), h = String(d.h || ''); if (!PAGES.includes(g) || !/^[a-z0-9]{3,12}$/.test(c) || !/^[0-9a-f]{24}$/.test(h)) throw new Bad('Oda yazılamadı.');
    await limit(env, 'lobi:' + ip, 2500, 3600); const k = g + ':' + c, H = await hmac(env.PEPPER, 'lobi' + k + h), V = [clean(d.ad, 28) || 'Oda', int(d.n, 0, 20), int(d.m, 1, 20), d.kl ? 1 : 0, d.ac ? 1 : 0, d.bs ? 1 : 0, now()];
    if (await env.DB.prepare('UPDATE lobi SET ad = ?1, n = ?2, m = ?3, kl = ?4, ac = ?5, bs = ?6, t = ?7 WHERE k = ?8 AND h = ?9 RETURNING k').bind(...V, k, H).first()) return { ok: 1 };
    await limit(env, 'lobiyeni:' + ip, 90, 3600); await env.DB.prepare('DELETE FROM lobi WHERE t < ?').bind(now() - 3600).run();
    const r = await env.DB.prepare('INSERT INTO lobi (ad, n, m, kl, ac, bs, t, k, h, g) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10) ON CONFLICT(k) DO UPDATE SET ad = ?1, n = ?2, m = ?3, kl = ?4, ac = ?5, bs = ?6, t = ?7, h = ?9 WHERE t < ?7 - 100 RETURNING k').bind(...V, k, H, g).first(); if (!r) throw new Bad('Bu oda başka yerde açık.', 409); return { ok: 1 };
  },
  async 'lobi/sil'(req, env, d) { const k = String(d.g) + ':' + String(d.c); await env.DB.prepare('DELETE FROM lobi WHERE k = ? AND h = ?').bind(k, await hmac(env.PEPPER, 'lobi' + k + String(d.h || ''))).run(); return { ok: 1 }; },
  async 'lobi/list'(req, env, d) { const r = await env.DB.prepare('SELECT k, ad, n, m, kl, ac, bs FROM lobi WHERE g = ? AND t > ? ORDER BY ac DESC, bs, t DESC LIMIT 40').bind(String(d.g), now() - 130).all(); return { odalar: (r.results || []).map(({ k, ...x }) => ({ c: k.split(':')[1], ...x })) }; },
  async oda(req, env, d, ip) { // biten odalar: oyunlar yazar, "Devam eden oyunların" listesi sorar
    const L = (Array.isArray(d.k) ? d.k : []).slice(0, 9).map(String).filter(k => /^[a-z]{2,12}:[a-z0-9]{3,12}$/.test(k) && PAGES.includes(k.split(':')[0])); if (!L.length) return { son: [] };
    await limit(env, (d.son ? 'odason:' : 'oda:') + ip, d.son ? 40 : 200, 600);
    if (d.son) { await env.DB.batch([...L.map(k => env.DB.prepare('INSERT INTO odalar (k, t) VALUES (?1, ?2) ON CONFLICT(k) DO UPDATE SET t = ?2').bind(k, now())), env.DB.prepare('DELETE FROM odalar WHERE t < ?').bind(now() - 172800)]); return { son: L }; }
    const r = await env.DB.prepare(`SELECT k FROM odalar WHERE k IN (${L.map(() => '?').join(',')})`).bind(...L).all(); return { son: (r.results || []).map(x => x.k) };
  },
  async register(req, env, d, ip) {
    const name = String(d.name || '').trim(); if (!/^[A-Za-z0-9_çğıöşüÇĞİÖŞÜ]{3,14}$/.test(name)) throw new Bad('Kullanıcı adı 3–14 karakter olmalı; harf, rakam ve alt çizgi kullanabilirsin.');
    goodPass(d.pass); if (ADMINS.some(a => lower(a) === lower(name))) throw new Bad('Bu kullanıcı adı alınmış.', 409); await limit(env, 'reg:' + ip, 6, 3600);
    const salt = rnd(16), hash = await passHash(env, d.pass, salt), g = d.guest || {}, st = {};
    GAMES.forEach(k => { const x = g.stats && g.stats[k]; if (x) { st[k] = { p: int(x.p, 0, 500), w: int(x.w, 0, int(x.p, 0, 500)), c: int(x.c, 0, 5000), t: now() }; if (k === 'satranc' && x.elo !== undefined) { st[k].elo = int(x.elo, 100, 3200); st[k].eloPeak = Math.max(st[k].elo, int(x.eloPeak || st[k].elo, 100, 3200)); } } });
    const back = Array.isArray(g.owned) ? [...new Set(g.owned)].reduce((a, k) => a + (Object.hasOwn(ITEMS, k) ? ITEMS[k] : Object.hasOwn(GONE, k) ? GONE[k] : 0), 0) : 0; // misafirken alınan eşya hesaba geçmez, parası sınır içinde geri gelir
    const r = await env.DB.prepare('INSERT INTO users (name, lname, hash, salt, coins, stats, prefs, owned, created, seen, gift, day, dayc) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?) ON CONFLICT(lname) DO NOTHING RETURNING *').bind(name, lower(name), hash, salt, int(int(g.coins ?? START, 0, IMPORT_CAP) + back, 0, IMPORT_CAP), JSON.stringify(st), JSON.stringify(cleanPrefs(g.prefs)), '[]', now(), now(), g.giftToday ? today() : '', today(), int(g.dayc, 0, DAY_CAP)).first(); // misafirken bugün kazandığı, günlük sınırdan düşer
    if (!r) throw new Bad('Bu kullanıcı adı alınmış.', 409); const gx = int(g.xp, 0, 1000); if (gx) await env.DB.prepare('INSERT INTO lvl (uid, xp) VALUES (?, ?)').bind(r.id, gx).run(); return { token: await openSession(env, r.id), me: pub(r), look: await look(env, r) };
  },
  async login(req, env, d, ip) {
    const name = String(d.name || '').trim().slice(0, 20), pass = String(d.pass || '').slice(0, 72), ln = lower(name), k2 = await limit(env, 'u:' + ln + '|' + ip, 8, 900); await limit(env, 'ip:' + ip, 60, 900); await limit(env, 'uall:' + ln, 1500, 3600);
    let u = await env.DB.prepare('SELECT * FROM users WHERE lname = ?').bind(ln).first(); const adm = ADMINS.find(a => lower(a) === ln);
    if (!u && adm && env.ADMIN_PASS && same(pass, env.ADMIN_PASS)) { const salt = rnd(16); u = await env.DB.prepare(`INSERT INTO users (name, lname, hash, salt, role, coins, created, seen) VALUES (?,?,?,?,'admin',10000,?,?) ON CONFLICT(lname) DO UPDATE SET seen = excluded.seen RETURNING *`).bind(adm, ln, await passHash(env, pass, salt), salt, now(), now()).first(); }
    const h = await passHash(env, pass, u ? u.salt : 'bos'); if (!u || !same(h, u.hash)) throw new Bad('Kullanıcı adı ya da şifre yanlış.', 401); if (u.ban) throw Object.assign(new Bad('Bu hesap yasaklandı.', 403), { ban: 1 });
    await env.DB.batch([env.DB.prepare('DELETE FROM tries WHERE k = ?').bind(k2), env.DB.prepare('DELETE FROM sessions WHERE exp < ?').bind(now()), env.DB.prepare('DELETE FROM tries WHERE t < ?').bind(now() - 172800), env.DB.prepare('UPDATE users SET seen = ? WHERE id = ?').bind(now(), u.id)]); return { token: await openSession(env, u.id), me: pub(u), look: await look(env, u) };
  },
  async logout(req, env) { const u = await who(req, env); await env.DB.prepare('DELETE FROM sessions WHERE th = ?').bind(u.th).run(); return { ok: 1 }; },
  async me(req, env) { const u = await who(req, env); return { me: pub(u), look: await look(env, u) }; },
  // Sayfa arada bir sorar: bana bir şey var mı? Yönetici paneli açıkken daha sık sorulur.
  async pull(req, env, d) {
    const u = await who(req, env), t = now(), page = /^[a-z]{1,20}$/.test(d.page) ? d.page : '';
    const [m, lk, , un, an] = await Promise.all([
      env.DB.prepare("SELECT k, v, t FROM meta WHERE k IN ('duyuru', 'kapali')").all(),
      look(env, u),
      env.DB.prepare('INSERT INTO fx (uid, page, pt) VALUES (?1, ?2, ?3) ON CONFLICT(uid) DO UPDATE SET page = ?2, pt = ?3 WHERE page <> ?2 OR pt < ?3 - 35').bind(u.id, page, t).run(),
      env.DB.prepare('SELECT COUNT(*) n FROM dms WHERE (a = ?1 OR b = ?1) AND s <> ?1 AND r = 0').bind(u.id).first(),
      env.DB.prepare('SELECT COALESCE(MAX(id), 0) n FROM duyurular').first()
    ]);
    const M = Object.fromEntries(m.results.map(x => [x.k, x])), say = M.duyuru && M.duyuru.t > int(d.since, 0, 1e11) && M.duyuru.t > t - 300 ? { t: M.duyuru.t, v: M.duyuru.v } : null;
    return { me: pub(u), look: lk, say, off: M.kapali ? parse(M.kapali.v, []) : [], dm: un ? un.n : 0, ann: an ? an.n : 0 };
  },
  async photo(req, env, d) { // tarayıcı küçültüp yollar; burada türü ve boyutu yeniden denetlenir
    const u = await who(req, env); if (!d.img) { await env.DB.prepare('DELETE FROM photos WHERE uid = ?').bind(u.id).run(); return { look: await look(env, u) }; } await limit(env, 'ph:' + u.id, 12, 3600);
    const im = jpeg(d.img, 48000);
    await env.DB.prepare('INSERT INTO photos (uid, id, img, t) VALUES (?1, ?2, ?3, ?4) ON CONFLICT(uid) DO UPDATE SET id = ?2, img = ?3, t = ?4').bind(u.id, rnd(10), im, now()).run(); return { look: await look(env, u) };
  },
  async drop(req, env, d) { // eşya silme; coin iadesi yalnız yöneticiye
    const u = await who(req, env), own = parse(u.owned, []), L = d.all ? own : own.filter(k => k === d.item); if (!L.length) throw new Bad('Bu eşya sende yok.', 404); const back = u.role === 'admin' ? L.reduce((a, k) => a + (ITEMS[k] || 0), 0) : 0;
    const r = await env.DB.prepare('UPDATE users SET owned = ?1, coins = coins + ?2 WHERE id = ?3 AND owned = ?4 RETURNING *').bind(JSON.stringify(own.filter(k => !L.includes(k))), back, u.id, u.owned).first(); if (!r) throw new Bad('Tekrar dene.', 409); return { me: pub(r), back };
  },
  async password(req, env, d, ip) {
    const u = await who(req, env); await limit(env, 'pw:' + u.id, 8, 900); if (!same(await passHash(env, String(d.old || ''), u.salt), u.hash)) throw new Bad('Şu anki şifren yanlış.', 401); goodPass(d.pass); const salt = rnd(16);
    await env.DB.batch([env.DB.prepare('UPDATE users SET hash = ?, salt = ? WHERE id = ?').bind(await passHash(env, d.pass, salt), salt, u.id), env.DB.prepare('DELETE FROM sessions WHERE uid = ? AND th <> ?').bind(u.id, u.th)]); return { ok: 1 };
  },
  async save(req, env, d) { const u = await who(req, env), p = { ...parse(u.prefs, {}), ...cleanPrefs(d.prefs) }; await env.DB.prepare('UPDATE users SET prefs = ? WHERE id = ?').bind(JSON.stringify(p), u.id).run(); return { ok: 1 }; },
  async daily(req, env) { const u = await who(req, env), r = await env.DB.prepare('UPDATE users SET coins = coins + ?1, gift = ?2 WHERE id = ?3 AND gift <> ?2 RETURNING *').bind(DAILY, today(), u.id).first(); if (!r) throw new Bad('Bugünkü hediyeni aldın, yarın yine gel.', 409); return { got: DAILY, me: pub(r) }; },
  async result(req, env, d) { // ödülü sayfa değil sunucu hesaplar; art arda ve günlük sınır var
    const u = await who(req, env), game = String(d.game); if (!GAMES.includes(game)) throw new Bad('Bilinmeyen oyun.'); const t = now(), day = today(), win = !!d.win, hum = int(d.humans, 1, 12), base = (win ? 25 : 10) * (hum > 1 ? 2 : 1), used = u.day === day ? u.dayc : 0;
    if (t - u.lastres < GAP) return { got: 0, me: pub(u) }; const got = Math.max(0, Math.min(base, DAY_CAP - used));
    const r = await env.DB.prepare('UPDATE users SET coins = coins + ?1, stats = ?2, day = ?3, dayc = ?4, lastres = ?5, seen = ?5 WHERE id = ?6 AND lastres = ?7 RETURNING *').bind(got, JSON.stringify(addStat(parse(u.stats, {}), game, win, got, game === 'satranc' ? d.elo : null)), day, used + got, t, u.id, u.lastres).first(); if (!r) return { got: 0, me: pub(u) };
    let gx = Math.round((win ? 45 : 20) * (hum > 1 ? 1.5 : 1)); try { await limit(env, 'xp:' + u.id, 60, 86400); } catch (e) { gx = 0; }
    const x = await env.DB.prepare('INSERT INTO lvl (uid, xp) VALUES (?1, ?2) ON CONFLICT(uid) DO UPDATE SET xp = xp + ?2 RETURNING xp').bind(u.id, gx).first(), L = levelOf(x.xp), up = L - levelOf(x.xp - gx); let q = r;
    if (up > 0) q = await env.DB.prepare('UPDATE users SET coins = coins + ? WHERE id = ? RETURNING *').bind(up * UPCOIN, u.id).first(); return { got, xp: gx, up: up > 0 ? L : 0, bonus: up > 0 ? up * UPCOIN : 0, me: pub(q), look: await look(env, u) };
  },
  async buy(req, env, d) {
    const u = await who(req, env), k = String(d.item), price = Object.hasOwn(ITEMS, k) ? ITEMS[k] : 0, own = parse(u.owned, []); if (!price) throw new Bad('Böyle bir ürün yok.'); if (own.includes(k)) return { me: pub(u) };
    const r = await env.DB.prepare('UPDATE users SET coins = coins - ?1, owned = ?2 WHERE id = ?3 AND coins >= ?1 AND owned = ?4 RETURNING *').bind(price, JSON.stringify([...own, k]), u.id, u.owned).first(); if (!r) throw new Bad('FlixCoin yetmiyor.', 409); return { me: pub(r) };
  },
  // ---------- akış ----------
  async feed(req, env, d) { const u = await maybe(req, env), b = int(d.before, 0, 1e12) || 1e12, n = d.name ? lower(String(d.name).slice(0, 20)) : ''; const r = await env.DB.prepare(POST + (n ? ' WHERE p.id < ?2 AND u.lname = ?3' : ' WHERE p.id < ?2') + ' ORDER BY p.id DESC LIMIT 15').bind(...[u ? u.id : 0, b, ...(n ? [n] : [])]).all(); return { posts: r.results.map(x => postOut(x, u)), more: r.results.length === 15 }; },
  async post(req, env, d) {
    const u = await talker(req, env), txt = lines(d.txt, 400), img = d.img ? jpeg(d.img, 260000) : ''; if (!txt && !img) throw new Bad('Bir şey yaz ya da fotoğraf ekle.'); await limit(env, 'post:' + u.id, 12, 3600); let id = ''; if (img) { id = rnd(10); await env.DB.prepare('INSERT INTO pimgs (id, img) VALUES (?, ?)').bind(id, img).run(); }
    const p = await env.DB.prepare('INSERT INTO posts (uid, txt, img, t) VALUES (?, ?, ?, ?) RETURNING id').bind(u.id, txt, id, now()).first(); return { post: postOut(await env.DB.prepare(POST + ' WHERE p.id = ?2').bind(u.id, p.id).first(), u) };
  },
  async like(req, env, d) { const u = await who(req, env), id = int(d.id, 0, 1e12); await limit(env, 'like:' + u.id, 200, 3600); if (d.on) await env.DB.prepare('INSERT INTO likes (pid, uid) SELECT id, ?2 FROM posts WHERE id = ?1 ON CONFLICT DO NOTHING').bind(id, u.id).run(); else await env.DB.prepare('DELETE FROM likes WHERE pid = ? AND uid = ?').bind(id, u.id).run(); return { lk: (await env.DB.prepare('SELECT COUNT(*) n FROM likes WHERE pid = ?').bind(id).first()).n }; },
  async coms(req, env, d) { const u = await maybe(req, env), r = await env.DB.prepare(`SELECT c.id, c.txt, c.t, ${CARD} FROM coms c JOIN users u ON u.id = c.uid AND u.ban = 0 WHERE c.pid = ? ORDER BY c.id LIMIT 100`).bind(int(d.id, 0, 1e12)).all(); return { coms: r.results.map(x => ({ id: x.id, txt: x.txt, t: x.t, name: x.name, av: x.av || '', vf: vfOf(x), own: !!u && (u.id === x.uid || u.role === 'admin') })) }; },
  async com(req, env, d) { const u = await talker(req, env), txt = lines(d.txt, 240), id = int(d.id, 0, 1e12); if (!txt) throw new Bad('Yorumunu yaz.'); await limit(env, 'com:' + u.id, 40, 3600); const r = await env.DB.prepare('INSERT INTO coms (pid, uid, txt, t) SELECT id, ?2, ?3, ?4 FROM posts WHERE id = ?1 RETURNING id').bind(id, u.id, txt, now()).first(); if (!r) throw new Bad('Bu gönderi silinmiş.', 404); return { ok: 1 }; },
  async delpost(req, env, d) {
    const u = await who(req, env), p = await env.DB.prepare('SELECT * FROM posts WHERE id = ?').bind(int(d.id, 0, 1e12)).first(); if (!p) return { ok: 1 }; if (p.uid !== u.id && u.role !== 'admin') throw new Bad('Bunu silemezsin.', 403);
    await env.DB.batch([env.DB.prepare('DELETE FROM posts WHERE id = ?').bind(p.id), env.DB.prepare('DELETE FROM likes WHERE pid = ?').bind(p.id), env.DB.prepare('DELETE FROM coms WHERE pid = ?').bind(p.id), env.DB.prepare('DELETE FROM pimgs WHERE id = ?').bind(p.img)]); return { ok: 1 };
  },
  async delcom(req, env, d) { const u = await who(req, env); await env.DB.prepare('DELETE FROM coms WHERE id = ?1 AND (uid = ?2 OR ?3 = 1)').bind(int(d.id, 0, 1e12), u.id, u.role === 'admin' ? 1 : 0).run(); return { ok: 1 }; },
  async profile(req, env, d) { // herkese açık profil: coin ve ayarlar gösterilmez
    const v = await maybe(req, env), x = await env.DB.prepare(`SELECT ${CARD}, u.stats, u.prefs, u.created, u.ban, (SELECT pt FROM fx WHERE uid = u.id) pt, (SELECT page FROM fx WHERE uid = u.id) page, (SELECT COUNT(*) FROM posts WHERE uid = u.id) np FROM users u WHERE u.lname = ?`).bind(lower(String(d.name || '').slice(0, 20))).first(); if (!x || (x.ban && !(v && v.role === 'admin'))) throw new Bad('Böyle bir üye yok.', 404);
    const xp = x.xp || 0, L = levelOf(xp), P = parse(x.prefs, {}); return { id: v && v.role === 'admin' ? x.uid : 0, name: x.name, role: x.role, vf: vfOf(x), av: P.avatar || '', bio: P.bio || '', stats: parse(x.stats, {}), created: x.created, on: x.pt > now() - 60, page: x.pt > now() - 60 ? x.page : '', posts: x.np, xp, level: L, from: xpAt(L), to: xpAt(L + 1), mute: x.mt > now(), ban: !!x.ban };
  },
  // ---------- DnD maceraları: yönetici silene kadar durur. Kuran ve DM kaydeder, oyuncular yalnız listede görür ----------
  // Oturum açmayan DM kendi DM koduyla kaydeder ve açar. Kodun yalnız özeti saklanır.
  async 'dnd/list'(req, env, d, ip) {
    const u = await maybe(req, env), K = (Array.isArray(d.k) ? d.k : []).slice(0, 20).filter(x => Array.isArray(x) && dndCode(x[0]) && dndKey(x[1])); if (!u && !K.length) return { games: [] }; if (!u) await limit(env, 'dndl:' + ip, 300, 3600);
    const ln = u ? lower(u.name) : '', A = !!u && u.role === 'admin', L = u ? (await env.DB.prepare(`SELECT d.code, d.title, d.t, d.n, d.uid, d.dm, instr(d.mem, ?2) > 0 mem, u.name by FROM dnd d LEFT JOIN users u ON u.id = d.uid WHERE ?3 = 1 OR d.uid = ?1 OR d.dm = ?4 OR instr(d.mem, ?2) > 0 ORDER BY d.t DESC LIMIT 100`).bind(u.id, JSON.stringify(ln), A ? 1 : 0, ln).all()).results : [], G = L.map(x => { const can = x.uid === u.id || x.dm === ln; return { code: x.code, title: x.title, t: x.t, n: x.n, by: x.by || '', can: can ? 1 : 0, mem: can || x.mem ? 1 : 0, adm: A ? 1 : 0 }; });
    for (const [c, k] of K) { const o = G.find(x => x.code === c); if (o && o.can) continue; const x = await env.DB.prepare('SELECT d.code, d.title, d.t, d.n, k.h, u.name by FROM dnd d JOIN dndk k ON k.code = d.code LEFT JOIN users u ON u.id = d.uid WHERE d.code = ?').bind(c).first(); if (!x || !same(x.h, await dndHash(env, c, k))) continue; if (o) { o.can = o.mem = 1; } else G.push({ code: x.code, title: x.title, t: x.t, n: x.n, by: x.by || '', can: 1, mem: 1, adm: A ? 1 : 0 }); }
    return { games: G };
  },
  async 'dnd/save'(req, env, d, ip) {
    const u = await maybe(req, env), key = dndKey(d.key) ? d.key : ''; if (!u && !key) throw new Bad('Oturum açman gerekiyor.', 401); const code = String(d.code), data = String(d.data || ''), title = clean(d.title, 28) || 'Macera', n = int(d.n, 1, 1e9); if (!dndCode(code) || !parse(data, {}).S) throw new Bad('Macera kaydedilemedi.'); await limit(env, 'dnd:' + (u ? u.id : ip), 2500, 3600);
    const ln = u ? lower(u.name) : '', L = [...new Set((Array.isArray(d.mem) ? d.mem : []).slice(0, 12).map(x => lower(String(x).slice(0, 20))))], dm = d.dm ? lower(String(d.dm).slice(0, 20)) : '', h = key ? await dndHash(env, code, key) : '', x = await env.DB.prepare('SELECT d.uid, d.dm, d.n, k.h FROM dnd d LEFT JOIN dndk k ON k.code = d.code WHERE d.code = ?').bind(code).first(), setKey = () => env.DB.prepare('INSERT INTO dndk (code, h) VALUES (?1, ?2) ON CONFLICT(code) DO UPDATE SET h = ?2').bind(code, h).run();
    if (!x) {
      if (!d.neu) throw new Bad('Bu macera silinmiş.', 404); if (u) { if ((await env.DB.prepare('SELECT COUNT(*) n FROM dnd WHERE uid = ?').bind(u.id).first()).n >= 30) throw new Bad('En çok 30 macera saklanabilir.', 403); } else { await limit(env, 'dndnew:' + ip, 15, 86400); await limit(env, 'dndnew:hepsi', 400, 86400); }
      const r = await env.DB.prepare('INSERT INTO dnd (code, uid, dm, mem, title, data, n, t) VALUES (?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT(code) DO NOTHING RETURNING n').bind(code, u ? u.id : 0, dm, JSON.stringify(L), title, data, n, now()).first(); if (!r) throw new Bad('Daha yeni bir kayıt var.', 409); if (h) await setKey(); return { ok: 1 };
    }
    const acc = !!u && (x.uid === u.id || x.dm === ln), byKey = !!h && !!x.h && same(x.h, h); if (!acc && !byKey) throw new Bad('Bu macerayı kaydedemezsin.', 403);
    const r = await env.DB.prepare('UPDATE dnd SET dm = ?1, mem = ?2, title = ?3, data = ?4, n = ?5, t = ?6, uid = CASE WHEN uid = 0 THEN ?8 ELSE uid END WHERE code = ?7 AND n < ?5 RETURNING n').bind(dm, JSON.stringify(L), title, data, n, now(), code, u ? u.id : 0).first(); if (!r) throw new Bad('Daha yeni bir kayıt var.', 409); if (acc && h && !byKey) await setKey(); return { ok: 1 };
  },
  async 'dnd/load'(req, env, d, ip) {
    const u = await maybe(req, env), code = String(d.code), key = dndKey(d.key) ? d.key : ''; if (!u && !key) throw new Bad('Oturum açman gerekiyor.', 401); await limit(env, 'dndo:' + ip, 60, 600);
    const x = await env.DB.prepare('SELECT d.*, k.h FROM dnd d LEFT JOIN dndk k ON k.code = d.code WHERE d.code = ?').bind(code).first(); if (!x) throw new Bad('Bu macera silinmiş.', 404); if (!(u && (x.uid === u.id || x.dm === lower(u.name))) && !(key && x.h && same(x.h, await dndHash(env, code, key)))) throw new Bad('Bu macerayı yalnız DM açabilir.', 403); return { data: x.data, n: x.n };
  },
  async 'dnd/del'(req, env, d) { admin(await who(req, env)); const c = String(d.code); await env.DB.prepare('DELETE FROM dnd WHERE code = ?').bind(c).run(); await env.DB.prepare('DELETE FROM dndk WHERE code = ?').bind(c).run(); return { ok: 1 }; },
  // Oyun içi tik: imza yalnız o oda için geçerlidir, başkası başka odada kullanamaz
  async proof(req, env, d) { const u = await who(req, env), b = [u.name, u.role, String(d.room || '').slice(0, 24), now() + 21600].join('|'); return { pf: b + '|' + await hmac(env.PEPPER, 'pf' + b) }; },
  async verify(req, env, d, ip) { await limit(env, 'ver:' + ip, 120, 600); const p = String(d.pf || '').slice(0, 200).split('|'), sig = p.pop(), b = p.join('|'); if (p.length !== 4 || !same(sig, await hmac(env.PEPPER, 'pf' + b)) || p[2] !== String(d.room) || +p[3] < now()) return { ok: 0 }; const u = await env.DB.prepare('SELECT id, name, role, ban FROM users WHERE lname = ?').bind(lower(p[0])).first(); if (!u || u.ban) return { ok: 0 }; return { ok: 1, name: p[0], role: (await look(env, u)).vf }; },
  async 'admin/users'(req, env, d) { admin(await who(req, env)); const T = now(), q = '%' + lower(d.q || '').replace(/[%_\\]/g, '\\$&') + '%', r = await env.DB.prepare(`SELECT u.id, u.name, u.role, u.coins, u.created, u.seen, u.ban, u.stats, u.owned, p.id ph, COALESCE(f.pt, 0) pt, f.page, l.xp, m.t mt FROM users u LEFT JOIN fx f ON f.uid = u.id LEFT JOIN photos p ON p.uid = u.id LEFT JOIN lvl l ON l.uid = u.id LEFT JOIN mutes m ON m.uid = u.id WHERE u.lname LIKE ? ESCAPE '\\' ORDER BY MAX(u.seen, COALESCE(f.pt, 0)) DESC LIMIT 60`).bind(q).all(), c = await env.DB.prepare('SELECT COUNT(*) n, SUM(coins) c FROM users').first(); return { total: c.n, coins: c.c, users: r.results.map(u => { const s = Object.values(parse(u.stats, {})); return { ...u, stats: undefined, owned: undefined, vf: vfOf(u), level: levelOf(u.xp || 0), mute: u.mt > T ? u.mt : 0, on: u.pt > T - 60, seen: Math.max(u.seen, u.pt), games: s.reduce((a, x) => a + x.p, 0) }; }) }; },
  async 'admin/coins'(req, env, d) { admin(await who(req, env)); const a = int(d.amount, -100000, 100000), r = await env.DB.prepare('UPDATE users SET coins = MAX(0, coins + ?) WHERE id = ? RETURNING coins').bind(a, int(d.id, 0, 1e12)).first(); if (!r) throw new Bad('Kullanıcı bulunamadı.', 404); return r; },
  async 'admin/ban'(req, env, d) { admin(await who(req, env)); const r = await env.DB.prepare(`UPDATE users SET ban = ? WHERE id = ? AND role <> 'admin' RETURNING id, ban`).bind(d.ban ? 1 : 0, int(d.id, 0, 1e12)).first(); if (!r) throw new Bad('Yönetici hesabı kapatılamaz.', 403); return r; },
  async 'admin/level'(req, env, d) { admin(await who(req, env)); const u = await target(env, d.id), L = int(d.level, 1, 500); await env.DB.prepare('INSERT INTO lvl (uid, xp) VALUES (?1, ?2) ON CONFLICT(uid) DO UPDATE SET xp = ?2').bind(u.id, xpAt(L)).run(); return { level: L }; },
  async 'admin/mute'(req, env, d) { admin(await who(req, env)); const u = await target(env, d.id); if (u.role === 'admin') throw new Bad('Yönetici susturulamaz.', 403); const m = int(d.min, -1, 525600), t = m === 0 ? 0 : m < 0 ? now() + 315360000 : now() + m * 60; await env.DB.prepare('INSERT INTO mutes (uid, t) VALUES (?1, ?2) ON CONFLICT(uid) DO UPDATE SET t = ?2').bind(u.id, t).run(); return { mute: t }; },
  async 'admin/game'(req, env, d) { admin(await who(req, env)); const k = String(d.k); if (!PAGES.includes(k)) throw new Bad('Böyle bir oyun yok.'); const L = (await closed(env)).filter(x => x !== k); if (!d.on) L.push(k); await setMeta(env, 'kapali', JSON.stringify(L)); return { off: L }; },
  async 'admin/say'(req, env, d) { admin(await who(req, env)); const v = clean(d.v, 140); if (!v) throw new Bad('Duyuruyu yaz.'); await setMeta(env, 'duyuru', v); return { ok: 1 }; },
  // ---------- kalıcı site duyuruları ----------
  async 'duyuru/list'(req, env) {
    const r = await env.DB.prepare(`SELECT d.id, d.title, d.txt, d.pin, d.t, ${CARD} FROM duyurular d JOIN users u ON u.id = d.uid ORDER BY d.pin DESC, d.id DESC LIMIT 50`).all();
    return { items: (r.results || []).map(x => ({ id: x.id, title: x.title, txt: x.txt, pin: !!x.pin, t: x.t, name: x.name, av: x.av || '', vf: vfOf(x) })) };
  },
  async 'admin/duyuru'(req, env, d) {
    const u = await who(req, env); admin(u);
    const title = clean(d.title, 80), txt = lines(d.txt, 1200), pin = d.pin ? 1 : 0;
    if (!txt) throw new Bad('Duyuru metnini yaz.');
    const t = now(), p = await env.DB.prepare('INSERT INTO duyurular (uid, title, txt, pin, t) VALUES (?, ?, ?, ?, ?) RETURNING id').bind(u.id, title, txt, pin, t).first();
    const lk = await look(env, u);
    return { item: { id: p.id, title, txt, pin: !!pin, t, name: u.name, av: parse(u.prefs, {}).avatar || '', vf: lk.vf } };
  },
  async 'admin/duyuru/pin'(req, env, d) {
    admin(await who(req, env));
    await env.DB.prepare('UPDATE duyurular SET pin = ? WHERE id = ?').bind(d.pin ? 1 : 0, int(d.id, 0, 1e12)).run();
    return { ok: 1 };
  },
  async 'admin/duyuru/del'(req, env, d) {
    admin(await who(req, env));
    await env.DB.prepare('DELETE FROM duyurular WHERE id = ?').bind(int(d.id, 0, 1e12)).run();
    return { ok: 1 };
  },
  // ---------- özel sohbet (DM) ----------
  async 'dm/find'(req, env, d) {
    const u = await who(req, env); await limit(env, 'dmf:' + u.id, 60, 600);
    const T = now(), q = '%' + lower(String(d.q || '').slice(0, 20)).replace(/[%_\\]/g, '\\$&') + '%';
    const r = await env.DB.prepare(`SELECT ${CARD}, COALESCE(f.pt, 0) pt FROM users u LEFT JOIN fx f ON f.uid = u.id WHERE u.ban = 0 AND u.id <> ?1 AND u.lname LIKE ?2 ESCAPE '\\' ORDER BY MAX(u.seen, COALESCE(f.pt, 0)) DESC LIMIT 12`).bind(u.id, q).all();
    return { users: (r.results || []).map(x => ({ name: x.name, av: x.av || '', vf: vfOf(x), on: x.pt > T - 60 })) };
  },
  async 'dm/list'(req, env) {
    const u = await who(req, env), T = now();
    const r = await env.DB.prepare(`SELECT x.pid, x.lid, x.un, m.txt, m.t, m.s, ${CARD}, COALESCE(f.pt, 0) pt FROM (SELECT CASE WHEN a = ?1 THEN b ELSE a END pid, MAX(id) lid, SUM(CASE WHEN s <> ?1 AND r = 0 THEN 1 ELSE 0 END) un FROM dms WHERE a = ?1 OR b = ?1 GROUP BY pid) x JOIN dms m ON m.id = x.lid JOIN users u ON u.id = x.pid AND u.ban = 0 LEFT JOIN fx f ON f.uid = u.id ORDER BY m.id DESC LIMIT 40`).bind(u.id).all();
    return { chats: (r.results || []).map(x => ({ name: x.name, av: x.av || '', vf: vfOf(x), on: x.pt > T - 60, txt: x.txt, t: x.t, mine: x.s === u.id, un: x.un || 0 })) };
  },
  async 'dm/get'(req, env, d) {
    const u = await who(req, env), T = now();
    const peer = await env.DB.prepare(`SELECT ${CARD}, u.ban, COALESCE(f.pt, 0) pt FROM users u LEFT JOIN fx f ON f.uid = u.id WHERE u.lname = ?`).bind(lower(String(d.name || '').slice(0, 20))).first();
    if (!peer || peer.ban) throw new Bad('Böyle bir üye yok.', 404);
    if (peer.uid === u.id) throw new Bad('Kendine mesaj gönderemezsin.');
    const a = Math.min(u.id, peer.uid), b = Math.max(u.id, peer.uid), bef = int(d.before, 0, 1e12) || 1e12;
    if (!d.before) await env.DB.prepare('UPDATE dms SET r = 1 WHERE a = ?1 AND b = ?2 AND s = ?3 AND r = 0').bind(a, b, peer.uid).run();
    const r = await env.DB.prepare('SELECT id, s, txt, t, r FROM dms WHERE a = ?1 AND b = ?2 AND id < ?3 ORDER BY id DESC LIMIT 40').bind(a, b, bef).all();
    const rows = r.results || [];
    return { peer: { name: peer.name, av: peer.av || '', vf: vfOf(peer), on: peer.pt > T - 60 }, msgs: rows.slice().reverse().map(x => ({ id: x.id, mine: x.s === u.id, txt: x.txt, t: x.t, r: !!x.r, own: x.s === u.id || u.role === 'admin' })), more: rows.length === 40 };
  },
  async 'dm/send'(req, env, d) {
    const u = await talker(req, env); await limit(env, 'dm:' + u.id, 60, 600);
    const peer = await env.DB.prepare('SELECT id, name, ban FROM users WHERE lname = ?').bind(lower(String(d.name || '').slice(0, 20))).first();
    if (!peer || peer.ban) throw new Bad('Böyle bir üye yok.', 404);
    if (peer.id === u.id) throw new Bad('Kendine mesaj gönderemezsin.');
    const txt = lines(d.txt, 500); if (!txt) throw new Bad('Mesajını yaz.');
    const a = Math.min(u.id, peer.id), b = Math.max(u.id, peer.id), t = now();
    const m = await env.DB.prepare('INSERT INTO dms (a, b, s, txt, t, r) VALUES (?, ?, ?, ?, ?, 0) RETURNING id').bind(a, b, u.id, txt, t).first();
    return { msg: { id: m.id, mine: true, txt, t, r: false, own: true } };
  },
  async 'dm/del'(req, env, d) {
    const u = await who(req, env);
    await env.DB.prepare('DELETE FROM dms WHERE id = ?1 AND (s = ?2 OR ?3 = 1)').bind(int(d.id, 0, 1e12), u.id, u.role === 'admin' ? 1 : 0).run();
    return { ok: 1 };
  },
  // ---------- mayın tarlası (FlixCoin) ----------
  async 'mines/state'(req, env) {
    const u = await who(req, env), r = await env.DB.prepare('SELECT bet, n, open FROM mines WHERE uid = ?').bind(u.id).first();
    if (!r) return { active: null };
    const open = parse(r.open, []), mult = minesMult(r.n, open.length), nextMult = open.length < 25 - r.n ? minesMult(r.n, open.length + 1) : mult;
    return { active: { bet: r.bet, n: r.n, open, mult, nextMult, win: open.length ? Math.min(MAX_PAY, Math.floor(r.bet * mult)) : 0 } };
  },
  async 'mines/start'(req, env, d) {
    const u = await who(req, env); await limit(env, 'mines:' + u.id, 120, 600);
    const rawBet = Math.floor(Number(d.bet)); if (!Number.isFinite(rawBet) || rawBet < MIN_BET) throw new Bad('En az 5 FlixCoin yatırabilirsin.');
    const bet = Math.min(MAX_BET, rawBet), n = int(d.n, 1, 24);
    if (await env.DB.prepare('SELECT uid FROM mines WHERE uid = ?').bind(u.id).first()) throw new Bad('Devam eden bir oyun var, önce onu bitir.', 409);
    const r = await env.DB.prepare('UPDATE users SET coins = coins - ?1, seen = ?2 WHERE id = ?3 AND coins >= ?1 RETURNING *').bind(bet, now(), u.id).first();
    if (!r) throw new Bad('FlixCoin yetmiyor.', 409);
    const pool = Array.from({ length: 25 }, (_, i) => i);
    for (let i = 24; i > 0; i--) { const j = randInt(i + 1); const tmp = pool[i]; pool[i] = pool[j]; pool[j] = tmp; }
    const bombs = pool.slice(0, n);
    const ins = await env.DB.prepare("INSERT INTO mines (uid, bet, n, bombs, open, t) VALUES (?, ?, ?, ?, '[]', ?) ON CONFLICT(uid) DO NOTHING RETURNING uid").bind(u.id, bet, n, JSON.stringify(bombs), now()).first();
    if (!ins) {
      await env.DB.prepare('UPDATE users SET coins = coins + ?1 WHERE id = ?2').bind(bet, u.id).run();
      throw new Bad('Devam eden bir oyun var, önce onu bitir.', 409);
    }
    return { me: pub(r), active: { bet, n, open: [], mult: 1, nextMult: minesMult(n, 1), win: 0 } };
  },
  async 'mines/pick'(req, env, d) {
    const u = await who(req, env), idx = Math.floor(Number(d.idx));
    if (!Number.isInteger(idx) || idx < 0 || idx > 24) throw new Bad('Geçersiz kare.');
    const row = await env.DB.prepare('SELECT * FROM mines WHERE uid = ?').bind(u.id).first();
    if (!row) throw new Bad('Aktif oyun yok.', 404);
    const bombs = parse(row.bombs, []), open = parse(row.open, []);
    if (open.includes(idx)) {
      const mult = minesMult(row.n, open.length);
      return { status: 'safe', idx, open, mult, nextMult: open.length < 25 - row.n ? minesMult(row.n, open.length + 1) : mult, win: Math.min(MAX_PAY, Math.floor(row.bet * mult)) };
    }
    if (bombs.includes(idx)) {
      const del = await env.DB.prepare('DELETE FROM mines WHERE uid = ?1 AND open = ?2 RETURNING uid').bind(u.id, row.open).first();
      if (!del) throw new Bad('Tekrar dene.', 409);
      const u2 = await env.DB.prepare('UPDATE users SET stats = ?1, seen = ?2 WHERE id = ?3 RETURNING *').bind(JSON.stringify(addStat(parse(u.stats, {}), 'mayin', false, 0)), now(), u.id).first();
      return { status: 'boom', idx, bombs, open, me: pub(u2) };
    }
    const nextOpen = [...open, idx], mult = minesMult(row.n, nextOpen.length), winAmt = Math.min(MAX_PAY, Math.floor(row.bet * mult));
    if (nextOpen.length >= 25 - row.n) {
      const del = await env.DB.prepare('DELETE FROM mines WHERE uid = ?1 AND open = ?2 RETURNING uid').bind(u.id, row.open).first();
      if (!del) throw new Bad('Tekrar dene.', 409);
      const u2 = await env.DB.prepare('UPDATE users SET coins = coins + ?1, stats = ?2, seen = ?3 WHERE id = ?4 RETURNING *').bind(winAmt, JSON.stringify(addStat(parse(u.stats, {}), 'mayin', true, Math.max(0, winAmt - row.bet))), now(), u.id).first();
      return { status: 'won', idx, open: nextOpen, bombs, mult, win: winAmt, me: pub(u2) };
    }
    const upd = await env.DB.prepare('UPDATE mines SET open = ?1, t = ?2 WHERE uid = ?3 AND open = ?4 RETURNING uid').bind(JSON.stringify(nextOpen), now(), u.id, row.open).first();
    if (!upd) throw new Bad('Tekrar dene.', 409);
    return { status: 'safe', idx, open: nextOpen, mult, nextMult: minesMult(row.n, nextOpen.length + 1), win: winAmt };
  },
  async 'mines/cashout'(req, env) {
    const u = await who(req, env), row = await env.DB.prepare('SELECT * FROM mines WHERE uid = ?').bind(u.id).first();
    if (!row) throw new Bad('Aktif oyun yok.', 404);
    const bombs = parse(row.bombs, []), open = parse(row.open, []);
    if (open.length < 1) throw new Bad('Parayı çekmek için en az 1 güvenli kare aç.');
    const mult = minesMult(row.n, open.length), winAmt = Math.min(MAX_PAY, Math.floor(row.bet * mult));
    const del = await env.DB.prepare('DELETE FROM mines WHERE uid = ?1 AND open = ?2 RETURNING uid').bind(u.id, row.open).first();
    if (!del) throw new Bad('Tekrar dene.', 409);
    const u2 = await env.DB.prepare('UPDATE users SET coins = coins + ?1, stats = ?2, seen = ?3 WHERE id = ?4 RETURNING *').bind(winAmt, JSON.stringify(addStat(parse(u.stats, {}), 'mayin', true, Math.max(0, winAmt - row.bet))), now(), u.id).first();
    return { status: 'cashout', bombs, open, mult, win: winAmt, me: pub(u2) };
  },
  // ---------- rulet (FlixCoin) ----------
  async 'roulette/spin'(req, env, d) {
    const u = await who(req, env); await limit(env, 'rul:' + u.id, 120, 600);
    const rawBet = Math.floor(Number(d.bet)); if (!Number.isFinite(rawBet) || rawBet < MIN_BET) throw new Bad('En az 5 FlixCoin yatırabilirsin.');
    const bet = Math.min(MAX_BET, rawBet), kind = String(d.kind || '');
    if (!['red', 'black', 'green', 'even', 'odd', 'low', 'high', 'd1', 'd2', 'd3', 'num'].includes(kind)) throw new Bad('Geçersiz bahis türü.');
    let pickNum = -1;
    if (kind === 'num') {
      pickNum = Math.floor(Number(d.num));
      if (!Number.isInteger(pickNum) || pickNum < 0 || pickNum > 36) throw new Bad('0–36 arası bir sayı seç.');
    }
    const r = await env.DB.prepare('UPDATE users SET coins = coins - ?1, seen = ?2 WHERE id = ?3 AND coins >= ?1 RETURNING *').bind(bet, now(), u.id).first();
    if (!r) throw new Bad('FlixCoin yetmiyor.', 409);
    const num = randInt(37), color = num === 0 ? 'green' : RUL_RED.has(num) ? 'red' : 'black';
    let mult = 0;
    if (kind === 'red') mult = color === 'red' ? 2 : 0;
    else if (kind === 'black') mult = color === 'black' ? 2 : 0;
    else if (kind === 'green') mult = num === 0 ? 36 : 0;
    else if (kind === 'even') mult = num > 0 && num % 2 === 0 ? 2 : 0;
    else if (kind === 'odd') mult = num % 2 === 1 ? 2 : 0;
    else if (kind === 'low') mult = num >= 1 && num <= 18 ? 2 : 0;
    else if (kind === 'high') mult = num >= 19 && num <= 36 ? 2 : 0;
    else if (kind === 'd1') mult = num >= 1 && num <= 12 ? 3 : 0;
    else if (kind === 'd2') mult = num >= 13 && num <= 24 ? 3 : 0;
    else if (kind === 'd3') mult = num >= 25 && num <= 36 ? 3 : 0;
    else if (kind === 'num') mult = num === pickNum ? 36 : 0;
    const winAmt = Math.min(MAX_PAY, bet * mult);
    const nextStats = JSON.stringify(addStat(parse(r.stats, {}), 'rulet', winAmt > 0, Math.max(0, winAmt - bet)));
    const u2 = await env.DB.prepare('UPDATE users SET coins = coins + ?1, stats = ?2 WHERE id = ?3 RETURNING *').bind(winAmt, nextStats, u.id).first();
    return { num, color, mult, win: winAmt, bet, me: pub(u2) };
  },
  // ---------- slot makinesi (FlixCoin) ----------
  async 'slot/spin'(req, env, d) {
    const u = await who(req, env); await limit(env, 'slot:' + u.id, 150, 600);
    const rawBet = Math.floor(Number(d.bet)); if (!Number.isFinite(rawBet) || rawBet < MIN_BET) throw new Bad('En az 5 FlixCoin yatırabilirsin.');
    const bet = Math.min(MAX_BET, rawBet);
    const r = await env.DB.prepare('UPDATE users SET coins = coins - ?1, seen = ?2 WHERE id = ?3 AND coins >= ?1 RETURNING *').bind(bet, now(), u.id).first();
    if (!r) throw new Bad('FlixCoin yetmiyor.', 409);
    const reels = [SLOT_STRIP[randInt(SLOT_STRIP.length)], SLOT_STRIP[randInt(SLOT_STRIP.length)], SLOT_STRIP[randInt(SLOT_STRIP.length)]];
    const mult = slotPayout(reels);
    const winAmt = Math.min(MAX_PAY, Math.floor(bet * mult));
    const nextStats = JSON.stringify(addStat(parse(r.stats, {}), 'slot', winAmt > 0, Math.max(0, winAmt - bet)));
    const u2 = await env.DB.prepare('UPDATE users SET coins = coins + ?1, stats = ?2 WHERE id = ?3 RETURNING *').bind(winAmt, nextStats, u.id).first();
    return { reels, mult, win: winAmt, bet, me: pub(u2) };
  },
  async 'admin/photo'(req, env, d) { admin(await who(req, env)); await env.DB.prepare('DELETE FROM photos WHERE uid = ?').bind(int(d.id, 0, 1e12)).run(); return { ok: 1 }; },
  async 'admin/reset'(req, env, d) { admin(await who(req, env)); goodPass(d.pass); const salt = rnd(16), r = await env.DB.prepare(`UPDATE users SET hash = ?, salt = ? WHERE id = ? AND role <> 'admin' RETURNING id`).bind(await passHash(env, d.pass, salt), salt, int(d.id, 0, 1e12)).first(); if (!r) throw new Bad('Yönetici şifresi buradan değişmez.', 403); await env.DB.prepare('DELETE FROM sessions WHERE uid = ?').bind(r.id).run(); return { ok: 1 }; }
};
export default {
  async fetch(req) {
    const env = ayar(), U = new URL(req.url), host = (req.headers.get('host') || '').split(':')[0], isLocalHost = host === 'localhost' || host === '127.0.0.1', o = req.headers.get('Origin') || '', ok = SITES.includes(o) || (!!o && o === 'https://' + req.headers.get('host')) || (isLocalHost && /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(o)), H = { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', Vary: 'Origin', 'X-Content-Type-Options': 'nosniff', ...(ok ? { 'Access-Control-Allow-Origin': o, 'Access-Control-Allow-Headers': 'Authorization, Content-Type', 'Access-Control-Allow-Methods': 'POST', 'Access-Control-Max-Age': '86400' } : {}) }, out = (b, s = 200) => new Response(JSON.stringify(b), { status: s, headers: H });
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: H }); const path = (U.searchParams.get('p') || '').replace(/^\/(api\/)?/, '');
    const f = new URL(req.url).searchParams.get('foto'); if (req.method === 'GET' && f !== null) { const no = () => new Response('', { status: 404, headers: { 'Cache-Control': 'no-store' } }); if (!/^[0-9a-f]{20}$/.test(f) || !env.DB) return no(); try { await setup(env); const x = await env.DB.prepare('SELECT img FROM photos WHERE id = ?1 UNION ALL SELECT img FROM pimgs WHERE id = ?1').bind(f).first(); if (!x) return no(); return new Response(Uint8Array.from(atob(x.img), c => c.charCodeAt(0)), { headers: { 'Content-Type': 'image/jpeg', 'Cache-Control': 'public, max-age=86400, s-maxage=3600', 'X-Content-Type-Options': 'nosniff' } }); } catch (e) { console.error(e); return no(); } }
    if (req.method === 'GET' && new URL(req.url).searchParams.get('durum') !== null) { try { if (!env.DB) return out({ off: [], ann: 0 }); await setup(env); const an = await env.DB.prepare('SELECT COALESCE(MAX(id), 0) n FROM duyurular').first(); return out({ off: await closed(env), ann: an ? an.n : 0 }); } catch (e) { console.error(e); return out({ off: [], ann: 0 }); } }
    if (req.method === 'GET') { let db = !!env.DB; if (db) try { await setup(env); } catch (e) { console.error(e); db = false; } return out({ ok: 1, hazir: !!(db && env.PEPPER && env.ADMIN_PASS) }); }
    if (req.method !== 'POST' || !Object.hasOwn(API, path)) return out({ err: 'Bulunamadı.' }, 404); if (!ok) return out({ err: 'Bu adresten kullanılamaz.' }, 403); if (!env.DB || !env.PEPPER) return out({ err: 'Sunucu kurulumu eksik.' }, 503);
    try { const body = await req.text(); if (body.length > (path === 'post' ? 290000 : path === 'photo' ? 60000 : path === 'dnd/save' ? 240000 : 20000)) throw new Bad('İstek çok büyük.', 413); await setup(env); const ip = (req.headers.get('x-vercel-forwarded-for') || req.headers.get('x-real-ip') || (req.headers.get('x-forwarded-for') || '').split(',')[0] || '').trim() || 'yerel'; return out(await API[path](req, env, parse(body, {}), ip)); }
    catch (e) { if (e instanceof Bad) return out({ err: e.message, ban: e.ban }, e.s); console.error(e); return out({ err: 'Sunucuda bir sorun oldu, tekrar dene.' }, 500); }
  }
};
