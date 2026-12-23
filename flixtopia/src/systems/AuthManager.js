const KEY_LOCAL_ACCOUNTS = 'flixtopia_accounts_v1';
const KEY_REMEMBERED_SESSION = 'flixtopia_session_v1';

/**
 * Saf JS deterministik özet (crypto.subtle yalnızca HTTPS/localhost'ta olduğu için
 * LAN IP üzerinden HTTP'de de sorunsuz çalışması için hafif tuzlu hash).
 */
function localHash(password, salt) {
  const str = `${salt}::flixtopia::${password}`;
  let h1 = 0xdeadbeef ^ str.length;
  let h2 = 0x41c6ce57 ^ str.length;
  for (let i = 0; i < str.length; i++) {
    const ch = str.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (h2 >>> 0).toString(16).padStart(8, '0') + (h1 >>> 0).toString(16).padStart(8, '0');
}

function makeSalt() {
  return `${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
}

export class AuthManager {
  constructor() {
    this.currentUser = null; // { username, isModerator, mode: 'server'|'local' }
    this.sessionToken = null;
    this.mode = 'local'; // 'server' | 'local'
    this.onWaiting = null; // sunucu uyanırken bilgi vermek için
    this._saveTimer = 0;
    this._nextState = null;
    this.serverReady = this._findServer(); // Promise<adres | ''>
  }

  /** Ayardaki sunucu; yoksa sayfayı açan sunucu Flixtopia mı diye bakar. */
  async _findServer() {
    const set = String(window.FLIXTOPIA_SUNUCU || '').trim().replace(/\/+$/, '');
    if (set) {
      fetch(`${set}/health`).catch(() => {}); // uyuyorsa şimdiden uyansın
      this.server = set;
      return set;
    }
    try {
      const res = await fetch('./health', { cache: 'no-store' });
      const data = await res.json();
      if (data && data.game === 'Flixtopia') {
        this.server = location.origin;
        return this.server;
      }
    } catch {
      // sunucu yok: tek kişilik
    }
    this.server = '';
    return '';
  }

  _loadLocalAccounts() {
    try {
      const raw = localStorage.getItem(KEY_LOCAL_ACCOUNTS);
      const obj = raw ? JSON.parse(raw) : {};
      return obj && typeof obj === 'object' ? obj : {};
    } catch {
      return {};
    }
  }

  _saveLocalAccounts(map) {
    try {
      localStorage.setItem(KEY_LOCAL_ACCOUNTS, JSON.stringify(map));
    } catch {
      // ignore quota
    }
  }

  validateCredentials(username, password, confirmPassword = null) {
    const clean = String(username || '').trim();
    if (!/^[A-Za-z0-9_]{3,16}$/.test(clean)) {
      return { ok: false, error: 'Kullanıcı adı 3–16 karakter (sadece harf, rakam ve _) olmalıdır.' };
    }
    if (confirmPassword !== null && String(password || '').length < 6) {
      return { ok: false, error: 'Şifre en az 6 karakter olmalıdır.' };
    }
    if (confirmPassword !== null && password !== confirmPassword) {
      return { ok: false, error: 'Şifreler birbiriyle eşleşmiyor!' };
    }
    return { ok: true, username: clean };
  }

  async _postApi(endpoint, payload, once = false) {
    const server = await this.serverReady;
    if (!server) return { networkFallback: true };
    const body = JSON.stringify(payload);
    const until = Date.now() + 100000;
    const slow = setTimeout(() => this.onWaiting && this.onWaiting(true), 2500);
    try {
      for (;;) {
        try {
          // text/plain: tarayıcı ön istek atmasın
          const res = await fetch(server + endpoint, {
            method: 'POST',
            headers: { 'Content-Type': 'text/plain' },
            body,
            keepalive: once && body.length < 60000,
          });
          const data = await res.json();
          return { networkFallback: false, status: res.status, data };
        } catch {
          if (once || Date.now() > until) {
            return { networkFallback: false, status: 0, data: { ok: false, error: 'Sunucuya ulaşılamadı. Biraz sonra tekrar dene.' } };
          }
          await new Promise((r) => setTimeout(r, 2500));
        }
      }
    } finally {
      clearTimeout(slow);
      if (this.onWaiting) this.onWaiting(false);
    }
  }

  async register(username, password, confirmPassword, remember = false) {
    const check = this.validateCredentials(username, password, confirmPassword);
    if (!check.ok) return check;
    const cleanName = check.username;
    const key = cleanName.toLowerCase();

    // 1. Önce Online Flixtopia sunucusunu dene (Render / Node.js)
    const apiRes = await this._postApi('/api/register', { username: cleanName, password });
    if (!apiRes.networkFallback) {
      if (!apiRes.data || !apiRes.data.ok) {
        return { ok: false, error: apiRes.data?.error || 'Kayıt oluşturulamadı.' };
      }
      this.mode = 'server';
      this.sessionToken = apiRes.data.token;
      this.currentUser = { username: apiRes.data.user.username, isModerator: Boolean(apiRes.data.user.isModerator), mode: 'server' };
      this._persistRemembered(remember);
      return { ok: true, user: this.currentUser, serverState: apiRes.data.user.state || null, mode: 'server' };
    }

    // 2. Yerel / Çevrimdışı Python sunucu modu
    const localMap = this._loadLocalAccounts();
    if (localMap[key]) {
      return { ok: false, error: 'Bu kullanıcı adı bu tarayıcıda zaten kayıtlı!' };
    }
    const salt = makeSalt();
    localMap[key] = {
      username: cleanName,
      salt,
      hash: localHash(password, salt),
      createdAt: Date.now(),
      isModerator: true,
    };
    this._saveLocalAccounts(localMap);

    this.mode = 'local';
    this.sessionToken = `local_${key}`;
    this.currentUser = { username: cleanName, isModerator: true, mode: 'local' };
    this._persistRemembered(remember);
    return { ok: true, user: this.currentUser, serverState: null, mode: 'local' };
  }

  async login(username, password, remember = false) {
    const check = this.validateCredentials(username, password);
    if (!check.ok) return check;
    const cleanName = check.username;
    const key = cleanName.toLowerCase();

    // 1. Önce Online Flixtopia sunucusunu dene
    const apiRes = await this._postApi('/api/login', { username: cleanName, password });
    if (!apiRes.networkFallback) {
      if (apiRes.data && apiRes.data.ok) {
        this.mode = 'server';
        this.sessionToken = apiRes.data.token;
        this.currentUser = { username: apiRes.data.user.username, isModerator: Boolean(apiRes.data.user.isModerator), mode: 'server' };
        this._persistRemembered(remember);
        return { ok: true, user: this.currentUser, serverState: apiRes.data.user.state || null, mode: 'server' };
      }
      return { ok: false, error: apiRes.data?.error || 'Kullanıcı adı veya şifre hatalı!' };
    }

    // 2. Yerel / Çevrimdışı mod
    const localMap = this._loadLocalAccounts();
    const acc = localMap[key];
    if (!acc || localHash(password, acc.salt) !== acc.hash) {
      return { ok: false, error: 'Kullanıcı adı veya şifre hatalı!' };
    }

    this.mode = 'local';
    this.sessionToken = `local_${key}`;
    this.currentUser = { username: acc.username, isModerator: Boolean(acc.isModerator), mode: 'local' };
    this._persistRemembered(remember);
    return { ok: true, user: this.currentUser, serverState: null, mode: 'local' };
  }

  async tryResumeRememberedSession() {
    try {
      const raw = localStorage.getItem(KEY_REMEMBERED_SESSION);
      if (!raw) return null;
      const saved = JSON.parse(raw);
      if (!saved || !saved.username) return null;

      if (saved.mode === 'server' && saved.token) {
        const res = await this._postApi('/api/me', { token: saved.token });
        if (!res.networkFallback && res.data && res.data.ok) {
          this.mode = 'server';
          this.sessionToken = saved.token;
          this.currentUser = { username: res.data.user.username, isModerator: Boolean(res.data.user.isModerator), mode: 'server' };
          return { ok: true, user: this.currentUser, serverState: res.data.user.state || null, mode: 'server' };
        }
        return null;
      }

      if (saved.mode === 'local') {
        const map = this._loadLocalAccounts();
        const acc = map[saved.username.toLowerCase()];
        if (acc) {
          this.mode = 'local';
          this.sessionToken = `local_${saved.username.toLowerCase()}`;
          this.currentUser = { username: acc.username, isModerator: Boolean(acc.isModerator), mode: 'local' };
          return { ok: true, user: this.currentUser, serverState: null, mode: 'local' };
        }
      }
    } catch {
      // ignore
    }
    return null;
  }

  /** Sık çağrılır; en çok 3 saniyede bir gönderir. now: sayfa kapanıyor ya da çıkılıyor. */
  syncStateToServer(state, now = false) {
    if (this.mode !== 'server' || !this.sessionToken) return;
    this._nextState = state;
    if (now) {
      this._sendState();
    } else if (!this._saveTimer) {
      this._saveTimer = setTimeout(() => this._sendState(), 3000);
    }
  }

  _sendState() {
    clearTimeout(this._saveTimer);
    this._saveTimer = 0;
    if (!this._nextState || !this.sessionToken) return;
    const state = this._nextState;
    this._nextState = null;
    this._postApi('/api/save', { token: this.sessionToken, state }, true);
  }

  _persistRemembered(remember) {
    try {
      if (remember && this.currentUser) {
        localStorage.setItem(
          KEY_REMEMBERED_SESSION,
          JSON.stringify({
            username: this.currentUser.username,
            mode: this.mode,
            token: this.sessionToken,
          })
        );
      } else {
        localStorage.removeItem(KEY_REMEMBERED_SESSION);
      }
    } catch {
      // ignore
    }
  }

  logout(forget = true) {
    clearTimeout(this._saveTimer);
    this._saveTimer = 0;
    this._nextState = null;
    this.currentUser = null;
    this.sessionToken = null;
    if (!forget) return;
    try {
      localStorage.removeItem(KEY_REMEMBERED_SESSION);
    } catch {
      // ignore
    }
  }
}
