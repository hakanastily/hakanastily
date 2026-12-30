const KEY_REMEMBERED_SESSION = 'flixtopia_session_v1';

export class AuthManager {
  constructor() {
    this.currentUser = null; // { username, isModerator, mode: 'server' }
    this.sessionToken = null;
    this.mode = 'server';
    this.onWaiting = null; // sunucu uyanırken bilgi vermek için
    this._saveTimer = 0;
    this._nextState = null;
    this._sending = null; // süren kayıt isteği
    this._waiting = new Set(); // sırasını bekleyen kayıtlar
    this.leaving = false; // sayfa kapanıyor
    this._sid = Math.random().toString(36).slice(2, 12); // bu sekme
    this._n = 0; // kayıt sırası; sunucu geç gelen eskiyi atar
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
      // sunucu yok: giriş yapılamaz
    }
    this.server = '';
    return '';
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
    if (!server) return { status: 0, data: { ok: false, error: 'Sunucuya ulaşılamadı. Biraz sonra tekrar dene.' } };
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
          return { status: res.status, data };
        } catch {
          if (once || Date.now() > until) {
            return { status: 0, data: { ok: false, error: 'Sunucuya ulaşılamadı. Biraz sonra tekrar dene.' } };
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

    const apiRes = await this._postApi('/api/register', { username: cleanName, password });
    if (!apiRes.data || !apiRes.data.ok) {
      return { ok: false, error: apiRes.data?.error || 'Kayıt oluşturulamadı.' };
    }
    return this._accept(apiRes.data, remember);
  }

  _accept(data, remember) {
    this.sessionToken = data.token;
    this.currentUser = { username: data.user.username, isModerator: Boolean(data.user.isModerator), createdAt: data.user.createdAt, mode: 'server' };
    this._persistRemembered(remember);
    return { ok: true, user: this.currentUser, serverState: data.user.state || null, mode: 'server' };
  }

  async login(username, password, remember = false) {
    const check = this.validateCredentials(username, password);
    if (!check.ok) return check;
    const cleanName = check.username;

    const apiRes = await this._postApi('/api/login', { username: cleanName, password });
    if (!apiRes.data || !apiRes.data.ok) {
      return { ok: false, error: apiRes.data?.error || 'Kullanıcı adı veya şifre hatalı!' };
    }
    return this._accept(apiRes.data, remember);
  }

  async tryResumeRememberedSession() {
    try {
      const raw = localStorage.getItem(KEY_REMEMBERED_SESSION);
      if (!raw) return null;
      const saved = JSON.parse(raw);
      if (!saved || !saved.username) return null;

      if (saved.mode === 'server' && saved.token) {
        const res = await this._postApi('/api/me', { token: saved.token });
        if (res.data && res.data.ok) {
          this.sessionToken = saved.token;
          this.currentUser = { username: res.data.user.username, isModerator: Boolean(res.data.user.isModerator), createdAt: res.data.user.createdAt, mode: 'server' };
          return { ok: true, user: this.currentUser, serverState: res.data.user.state || null, mode: 'server' };
        }
        return null;
      }

    } catch {
      // ignore
    }
    return null;
  }

  /** Sık çağrılır; en çok 3 saniyede bir gönderir. now: sayfa kapanıyor ya da çıkılıyor. */
  syncStateToServer(state, now = false, drop = null) {
    if (!this.sessionToken) return;
    this._nextState = state;
    if (now) {
      return this._sendState(drop);
    } else if (!this._saveTimer) {
      this._saveTimer = setTimeout(() => this._sendState(), 3000);
    }
  }

  _sendState(drop = null) {
    clearTimeout(this._saveTimer);
    this._saveTimer = 0;
    if (!this._nextState || !this.sessionToken) return;
    let payload = { token: this.sessionToken, state: this._nextState, drop, sid: this._sid, n: ++this._n };
    this._nextState = null;
    let markSent;
    const sent = new Promise((resolve) => { markSent = resolve; });
    const send = () => {
      markSent();
      return this._postApi('/api/save', payload, true);
    };
    const prev = this._sending;
    let request;
    if (!prev || this.leaving || globalThis.document?.hidden) {
      // Sayfa kapanırken beklenmez; sırada kalan eski kayıtlar yenisinden önce gider
      for (const go of [...this._waiting]) go();
      request = send();
    } else {
      payload = JSON.parse(JSON.stringify(payload)); // beklerken değişmesin
      // Kayıtlar sırayla gitsin: öncekinin yanıtı, gönderildiği andan en çok 5 saniye beklenir
      request = new Promise((resolve) => {
        let timer = 0;
        const go = () => {
          if (!this._waiting.delete(go)) return;
          clearTimeout(timer);
          resolve(send());
        };
        this._waiting.add(go);
        prev.request.then(go, go);
        prev.sent.then(() => {
          if (this._waiting.has(go)) timer = setTimeout(go, 5000);
        });
      });
    }
    const current = { request, sent };
    this._sending = current;
    const done = () => {
      if (this._sending === current) this._sending = null;
    };
    request.then(done, done);
    return request;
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
