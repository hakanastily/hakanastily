// Arkadaş listeleri: veritabanında friends:<ad>, her oyuncuda arkadaşlar, gelen ve giden istekler.
const MAX_FRIENDS = 100;
const MAX_REQUESTS = 50;

const toMap = (names) => new Map((names || []).map((n) => [n.toLowerCase(), n]));

class Friends {
  /** get(anahtar) kaydı okur, set(anahtar, metin) yazma kuyruğuna ekler. */
  constructor(get, set) {
    this.get = get;
    this.set = set;
    this.cache = new Map();
  }

  async load(key) {
    if (!this.cache.has(key)) {
      const raw = await this.get(`friends:${key}`);
      if (!this.cache.has(key)) {
        const d = raw ? JSON.parse(raw) : {};
        this.cache.set(key, { friends: toMap(d.f), requests: toMap(d.in), sent: toMap(d.out) });
      }
    }
    return this.cache.get(key);
  }

  _save(...keys) {
    for (const key of keys) {
      const l = this.cache.get(key);
      this.set(`friends:${key}`, JSON.stringify({
        f: [...l.friends.values()], in: [...l.requests.values()], out: [...l.sent.values()],
      }));
    }
  }

  /** İşlemi iki tarafın listesine birden uygular. Döner: { ok, text, notify } (notify: karşı tarafa yazı). */
  async act(type, me, other) {
    const a = me.toLowerCase();
    const b = other.toLowerCase();
    if (a === b) return { ok: false, text: 'Kendini ekleyemezsin.' };
    const [mine, theirs] = await Promise.all([this.load(a), this.load(b)]);
    // Buradan sonrası beklemesiz: iki istek birbirinin arasına giremez
    if (type === 'friend_remove') {
      const was = mine.friends.has(b);
      for (const m of [mine.friends, mine.requests, mine.sent]) m.delete(b);
      for (const m of [theirs.friends, theirs.requests, theirs.sent]) m.delete(a);
      this._save(a, b);
      return { ok: true, text: was ? `${other} listenden çıkarıldı.` : 'İstek silindi.' };
    }
    if (mine.friends.has(b)) return { ok: false, text: `${other} zaten arkadaşın.` };
    const accept = mine.requests.has(b); // karşılıklı istek de kabul sayılır
    if (type === 'friend_accept' && !accept) return { ok: false, text: 'Bu istek artık yok.' };
    if (accept) {
      if (mine.friends.size >= MAX_FRIENDS) return { ok: false, text: 'Arkadaş listen dolu.' };
      if (theirs.friends.size >= MAX_FRIENDS) return { ok: false, text: `${other} listesini doldurmuş.` };
      mine.requests.delete(b);
      mine.sent.delete(b);
      theirs.sent.delete(a);
      theirs.requests.delete(a);
      mine.friends.set(b, other);
      theirs.friends.set(a, me);
      this._save(a, b);
      return { ok: true, text: `${other} artık arkadaşın.`, notify: `${me} arkadaşlık isteğini kabul etti.` };
    }
    if (mine.sent.has(b)) return { ok: false, text: `${other} isteğini henüz yanıtlamadı.` };
    if (mine.sent.size >= MAX_REQUESTS) return { ok: false, text: 'Bekleyen isteğin çok fazla.' };
    if (theirs.requests.size >= MAX_REQUESTS) return { ok: false, text: `${other} şu an istek alamıyor.` };
    mine.sent.set(b, other);
    theirs.requests.set(a, me);
    this._save(a, b);
    return { ok: true, text: `${other} oyuncusuna istek yollandı.`, notify: `${me} seni arkadaş eklemek istiyor.` };
  }
}

module.exports = { Friends, MAX_FRIENDS, MAX_REQUESTS };
