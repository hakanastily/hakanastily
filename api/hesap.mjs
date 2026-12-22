// hakanastily.com hesap sunucusu (Vercel + Turso). GitHub'daki yeri: api/hesap.mjs
// Vercel'de gerekenler: Turso veritabanı ve gizli değişkenler ADMIN_PASS ile PEPPER (uzun rastgele yazı).
// Şifreler bu dosyada YAZMAZ. Veritabanında yalnızca geri çevrilemeyen özetleri durur.
const SITES = ['https://hakanastily.com', 'https://www.hakanastily.com'];
const ADMINS = ['Hakan', 'hakanastily', 'hakanflix', 'admin', 'owner'];
const GAMES = ['okey', 'flixpoly', 'pisti', 'uno', 'blackjack', 'kizmabirader', 'adamasmaca', 'ciz', 'vampirkoylu'];
const ITEMS = { 'rack:tel': 60, 'rack:sedef': 100, 'rack:telkari': 130, 'rack:ebru': 150, 'rack:mermer': 170, 'rack:iznik': 200, 'rack:bogaz': 240, 'rack:kapadokya': 280, 'table:konak': 80, 'table:mehtap': 100, 'table:deko': 120, 'table:ebru': 140, 'table:hali': 180 };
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
  `CREATE TABLE IF NOT EXISTS tries (k TEXT PRIMARY KEY, n INTEGER NOT NULL, t INTEGER NOT NULL)`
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
  if (!u) throw new Bad('Oturumun kapanmış, tekrar gir.', 401); if (u.ban) throw new Bad('Bu hesap kapatılmış.', 403); u.th = th; return u;
}
const admin = u => { if (u.role !== 'admin') throw new Bad('Bu bölüm yalnızca yöneticiler için.', 403); };
const goodPass = p => { if (typeof p !== 'string' || p.length < 6 || p.length > 72) throw new Bad('Şifre en az 6, en çok 72 karakter olmalı.'); return p; };
function cleanPrefs(p) { // yalnızca bilinen ayarlar, küçük boyutta
  const o = {}, H = /^#[0-9a-f]{6}$/i, th = t => t && H.test(t.bg) && H.test(t.accent) && H.test(t.accent2) ? { mode: t.mode === 'original' ? 'original' : 'custom', bg: t.bg, accent: t.accent, accent2: t.accent2 } : null; if (!p || typeof p !== 'object') return o;
  if (th(p.theme)) o.theme = th(p.theme); if (Array.isArray(p.presets)) o.presets = p.presets.slice(0, 12).filter(x => x && th(x)).map(x => ({ ...th(x), name: String(x.name || 'Temam').slice(0, 18) }));
  if (Array.isArray(p.quick)) o.quick = p.quick.slice(0, 12).map(x => String(x).slice(0, 60)); if (p.nick) o.nick = String(p.nick).slice(0, 14); if (p.avatar) o.avatar = String(p.avatar).slice(0, 12); if (typeof p.skin === 'string') o.skin = p.skin.slice(0, 20); return o;
}
function addStat(st, game, win, amt) { const g = st[game] || (st[game] = { p: 0, w: 0, c: 0 }); g.p++; if (win) g.w++; g.c += amt; g.t = now(); return st; }

const API = {
  async register(req, env, d, ip) {
    const name = String(d.name || '').trim(); if (!/^[A-Za-z0-9_çğıöşüÇĞİÖŞÜ]{3,14}$/.test(name)) throw new Bad('Kullanıcı adı 3–14 karakter olmalı; harf, rakam ve alt çizgi kullanabilirsin.');
    goodPass(d.pass); if (ADMINS.some(a => lower(a) === lower(name))) throw new Bad('Bu kullanıcı adı alınmış.', 409); await limit(env, 'reg:' + ip, 6, 3600);
    const salt = rnd(16), hash = await passHash(env, d.pass, salt), g = d.guest || {}, st = {};
    GAMES.forEach(k => { const x = g.stats && g.stats[k]; if (x) st[k] = { p: int(x.p, 0, 500), w: int(x.w, 0, int(x.p, 0, 500)), c: int(x.c, 0, 5000), t: now() }; });
    const owned = Array.isArray(g.owned) ? [...new Set(g.owned)].filter(k => ITEMS[k]) : [];
    const r = await env.DB.prepare('INSERT INTO users (name, lname, hash, salt, coins, stats, prefs, owned, created, seen, gift) VALUES (?,?,?,?,?,?,?,?,?,?,?) ON CONFLICT(lname) DO NOTHING RETURNING *').bind(name, lower(name), hash, salt, int(g.coins ?? START, 0, IMPORT_CAP), JSON.stringify(st), JSON.stringify(cleanPrefs(g.prefs)), JSON.stringify(owned), now(), now(), g.giftToday ? today() : '').first();
    if (!r) throw new Bad('Bu kullanıcı adı alınmış.', 409); return { token: await openSession(env, r.id), me: pub(r) };
  },
  async login(req, env, d, ip) {
    const name = String(d.name || '').trim().slice(0, 20), pass = String(d.pass || '').slice(0, 72), ln = lower(name), k1 = await limit(env, 'ip:' + ip, 25, 900), k2 = await limit(env, 'u:' + ln + ip, 8, 900); await limit(env, 'uall:' + ln, 60, 3600);
    let u = await env.DB.prepare('SELECT * FROM users WHERE lname = ?').bind(ln).first(); const adm = ADMINS.find(a => lower(a) === ln);
    if (!u && adm && env.ADMIN_PASS && same(pass, env.ADMIN_PASS)) { const salt = rnd(16); u = await env.DB.prepare(`INSERT INTO users (name, lname, hash, salt, role, coins, created, seen) VALUES (?,?,?,?,'admin',10000,?,?) ON CONFLICT(lname) DO UPDATE SET seen = excluded.seen RETURNING *`).bind(adm, ln, await passHash(env, pass, salt), salt, now(), now()).first(); }
    const h = await passHash(env, pass, u ? u.salt : 'bos'); if (!u || !same(h, u.hash)) throw new Bad('Kullanıcı adı ya da şifre yanlış.', 401); if (u.ban) throw new Bad('Bu hesap kapatılmış.', 403);
    await env.DB.batch([env.DB.prepare('DELETE FROM tries WHERE k = ?').bind(k2), env.DB.prepare('DELETE FROM sessions WHERE exp < ?').bind(now()), env.DB.prepare('UPDATE users SET seen = ? WHERE id = ?').bind(now(), u.id)]); return { token: await openSession(env, u.id), me: pub(u) };
  },
  async logout(req, env) { const u = await who(req, env); await env.DB.prepare('DELETE FROM sessions WHERE th = ?').bind(u.th).run(); return { ok: 1 }; },
  async me(req, env) { return { me: pub(await who(req, env)) }; },
  async password(req, env, d, ip) {
    const u = await who(req, env); await limit(env, 'pw:' + u.id, 8, 900); if (!same(await passHash(env, String(d.old || ''), u.salt), u.hash)) throw new Bad('Şu anki şifren yanlış.', 401); goodPass(d.pass); const salt = rnd(16);
    await env.DB.batch([env.DB.prepare('UPDATE users SET hash = ?, salt = ? WHERE id = ?').bind(await passHash(env, d.pass, salt), salt, u.id), env.DB.prepare('DELETE FROM sessions WHERE uid = ? AND th <> ?').bind(u.id, u.th)]); return { ok: 1 };
  },
  async save(req, env, d) { const u = await who(req, env), p = { ...parse(u.prefs, {}), ...cleanPrefs(d.prefs) }; await env.DB.prepare('UPDATE users SET prefs = ? WHERE id = ?').bind(JSON.stringify(p), u.id).run(); return { ok: 1 }; },
  async daily(req, env) { const u = await who(req, env), r = await env.DB.prepare('UPDATE users SET coins = coins + ?1, gift = ?2 WHERE id = ?3 AND gift <> ?2 RETURNING *').bind(DAILY, today(), u.id).first(); if (!r) throw new Bad('Bugünkü hediyeni aldın, yarın yine gel.', 409); return { got: DAILY, me: pub(r) }; },
  async result(req, env, d) { // ödülü sayfa değil sunucu hesaplar; art arda ve günlük sınır var
    const u = await who(req, env), game = String(d.game); if (!GAMES.includes(game)) throw new Bad('Bilinmeyen oyun.'); const t = now(), day = today(), win = !!d.win, hum = int(d.humans, 1, 12), base = (win ? 25 : 10) * (hum > 1 ? 2 : 1), used = u.day === day ? u.dayc : 0;
    if (t - u.lastres < GAP) return { got: 0, me: pub(u) }; const got = Math.max(0, Math.min(base, DAY_CAP - used));
    const r = await env.DB.prepare('UPDATE users SET coins = coins + ?1, stats = ?2, day = ?3, dayc = ?4, lastres = ?5, seen = ?5 WHERE id = ?6 AND lastres = ?7 RETURNING *').bind(got, JSON.stringify(addStat(parse(u.stats, {}), game, win, got)), day, used + got, t, u.id, u.lastres).first(); return r ? { got, me: pub(r) } : { got: 0, me: pub(u) };
  },
  async buy(req, env, d) {
    const u = await who(req, env), k = String(d.item), price = ITEMS[k], own = parse(u.owned, []); if (!price) throw new Bad('Böyle bir ürün yok.'); if (own.includes(k)) return { me: pub(u) };
    const r = await env.DB.prepare('UPDATE users SET coins = coins - ?1, owned = ?2 WHERE id = ?3 AND coins >= ?1 AND owned = ?4 RETURNING *').bind(price, JSON.stringify([...own, k]), u.id, u.owned).first(); if (!r) throw new Bad('FlixCoin yetmiyor.', 409); return { me: pub(r) };
  },
  // Oyun içi tik: imza yalnız o oda için geçerlidir, başkası başka odada kullanamaz
  async proof(req, env, d) { const u = await who(req, env), b = [u.name, u.role, String(d.room || '').slice(0, 24), now() + 21600].join('|'); return { pf: b + '|' + await hmac(env.PEPPER, 'pf' + b) }; },
  async verify(req, env, d) { const p = String(d.pf || '').slice(0, 200).split('|'), sig = p.pop(), b = p.join('|'); if (p.length !== 4 || !same(sig, await hmac(env.PEPPER, 'pf' + b)) || p[2] !== String(d.room) || +p[3] < now()) return { ok: 0 }; return { ok: 1, name: p[0], role: p[1] }; },
  async 'admin/users'(req, env, d) { admin(await who(req, env)); const q = '%' + lower(d.q || '').replace(/[%_\\]/g, '\\$&') + '%', r = await env.DB.prepare(`SELECT id, name, role, coins, created, seen, ban, stats FROM users WHERE lname LIKE ? ESCAPE '\\' ORDER BY seen DESC LIMIT 60`).bind(q).all(), c = await env.DB.prepare('SELECT COUNT(*) n, SUM(coins) c FROM users').first(); return { total: c.n, coins: c.c, users: r.results.map(u => { const s = Object.values(parse(u.stats, {})); return { ...u, stats: undefined, games: s.reduce((a, x) => a + x.p, 0) }; }) }; },
  async 'admin/coins'(req, env, d) { admin(await who(req, env)); const a = int(d.amount, -100000, 100000), r = await env.DB.prepare('UPDATE users SET coins = MAX(0, coins + ?) WHERE id = ? RETURNING coins').bind(a, int(d.id, 0, 1e12)).first(); if (!r) throw new Bad('Kullanıcı bulunamadı.', 404); return r; },
  async 'admin/ban'(req, env, d) { admin(await who(req, env)); const r = await env.DB.prepare(`UPDATE users SET ban = ? WHERE id = ? AND role <> 'admin' RETURNING id, ban`).bind(d.ban ? 1 : 0, int(d.id, 0, 1e12)).first(); if (!r) throw new Bad('Yönetici hesabı kapatılamaz.', 403); if (r.ban) await env.DB.prepare('DELETE FROM sessions WHERE uid = ?').bind(r.id).run(); return r; },
  async 'admin/reset'(req, env, d) { admin(await who(req, env)); goodPass(d.pass); const salt = rnd(16), r = await env.DB.prepare(`UPDATE users SET hash = ?, salt = ? WHERE id = ? AND role <> 'admin' RETURNING id`).bind(await passHash(env, d.pass, salt), salt, int(d.id, 0, 1e12)).first(); if (!r) throw new Bad('Yönetici şifresi buradan değişmez.', 403); await env.DB.prepare('DELETE FROM sessions WHERE uid = ?').bind(r.id).run(); return { ok: 1 }; }
};
export default {
  async fetch(req) {
    const env = ayar(), U = new URL(req.url), o = req.headers.get('Origin') || '', ok = SITES.includes(o) || (!!o && o === 'https://' + req.headers.get('host')) || /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(o), H = { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', Vary: 'Origin', 'X-Content-Type-Options': 'nosniff', ...(ok ? { 'Access-Control-Allow-Origin': o, 'Access-Control-Allow-Headers': 'Authorization, Content-Type', 'Access-Control-Allow-Methods': 'POST', 'Access-Control-Max-Age': '86400' } : {}) }, out = (b, s = 200) => new Response(JSON.stringify(b), { status: s, headers: H });
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: H }); const path = (U.searchParams.get('p') || '').replace(/^\/(api\/)?/, '');
    if (req.method === 'GET') { let db = !!env.DB; if (db) try { await setup(env); } catch (e) { console.error(e); db = false; } return out({ ok: 1, hazir: !!(db && env.PEPPER && env.ADMIN_PASS), eksik: [!env.DB ? 'VERITABANI' : !db && 'VERITABANINA BAGLANILAMADI', !env.PEPPER && 'PEPPER', !env.ADMIN_PASS && 'ADMIN_PASS'].filter(Boolean) }); }
    if (req.method !== 'POST' || !Object.hasOwn(API, path)) return out({ err: 'Bulunamadı.' }, 404); if (!ok) return out({ err: 'Bu adresten kullanılamaz.' }, 403); if (!env.DB || !env.PEPPER) return out({ err: 'Sunucu kurulumu eksik.' }, 503);
    try { const body = await req.text(); if (body.length > 20000) throw new Bad('İstek çok büyük.', 413); await setup(env); return out(await API[path](req, env, parse(body, {}), req.headers.get('x-real-ip') || 'yerel')); }
    catch (e) { if (e instanceof Bad) return out({ err: e.message }, e.s); console.error(e); return out({ err: 'Sunucuda bir sorun oldu, tekrar dene.' }, 500); }
  }
};
