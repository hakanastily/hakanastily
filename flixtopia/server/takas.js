/**
 * Oyuncular arası takas. İki taraf aynı dünyada en çok 4 çeşit eşya koyar, ikisi de kabul edince sunucu değiştirir.
 * Eşya doğrudan kayda yazılmaz: iki tarafın numaralı hediye kutusuna aynı anda girer (server.js loadGifts),
 * bağlantı kopsa da kaybolmaz ve iki kez işlenmez.
 */
const MAX_OFFER = 4;
const SAVE_WAIT_MS = 6000; // iki tarafın son kaydı en çok bu kadar beklenir

class Trades {
  /** io: canSee, hidden, tooMany, inTurn, inventoryOf, loadLedger, loadGifts, keepGifts, sendGifts, ledgerUnit, validItem, itemName, maxStack */
  constructor(io) {
    this.io = io;
  }

  handle(client, msg) {
    const t = client.trade;
    switch (msg.type) {
      case 'trade_ask': return this.ask(client, msg.id);
      case 'trade_offer': return t && this.offer(t, client, msg.items);
      case 'trade_accept': return t && this.accept(t, client, msg);
      case 'trade_cancel': return t && this.cancel(t, client);
      case 'trade_saved':
        if (t?.busy && msg.ver === t.ver) t.saved.add(client);
    }
  }

  /** Karşı taraf da istemişse takas açılır, yoksa ona haber gider. */
  ask(client, id) {
    const { io } = this;
    const no = (text) => client.sendJson({ type: 'trade_end', text });
    const other = [...client.room.clients].find((c) => c.id === id && c !== client);
    if (!other || !io.canSee(client, other)) return no('Bu oyuncu artık bu dünyada değil.');
    if (io.hidden(client)) return no('Görünmezken takas yapamazsın.');
    if (client.trade?.busy) return undefined;
    if (io.tooMany(`takas:${client.key}`, 20, 60000)) return no('Biraz yavaş, bir dakika sonra tekrar dene.');

    const theirs = other.trade;
    if (theirs && !theirs.open && theirs.b === client) {
      if (client.trade) this.end(client.trade);
      theirs.open = true;
      client.trade = theirs;
      return this.push(theirs);
    }
    if (theirs?.open) return no(`${other.username} şu an takas yapıyor.`);
    if (client.trade) this.end(client.trade);
    // b, isteği kabul edene kadar bu takasa bağlı değildir
    const t = { a: client, b: other, open: false, ver: 1, offers: new Map([[client, []], [other, []]]), ok: new Set(), saved: new Set(), busy: false, ended: false };
    client.trade = t;
    this.push(t);
    other.sendJson({ type: 'trade_invite', id: client.id, on: true });
    return undefined;
  }

  offer(t, client, raw) {
    if (t.busy) return;
    const items = [];
    for (const e of Array.isArray(raw) ? raw.slice(0, MAX_OFFER) : []) {
      if (Array.isArray(e) && typeof e[0] === 'string' && !this.io.validKey(client, e[0], e[1])) {
        return this.end(t, 'Dünya anahtarı geçersiz. Takas iptal edildi.');
      }
      if (Array.isArray(e) && (typeof e[0] === 'string' || this.io.validItem(e[0], e[1])) && !items.some(([id]) => id === e[0])) items.push([e[0], e[1]]);
    }
    t.offers.set(client, items);
    this.changed(t);
  }

  /** Teklif değişince iki tarafın onayı da düşer; eski sürüme verilen onay sayılmaz. */
  changed(t, note) {
    t.ver += 1;
    t.ok.clear();
    this.push(t, note);
  }

  accept(t, client, { ver, on }) {
    if (t.busy || !t.open) return;
    const empty = [...t.offers.values()].every((list) => !list.length);
    if (!on || ver !== t.ver || empty) t.ok.delete(client);
    else t.ok.add(client);
    if (t.ok.size < 2) return this.push(t);
    return this.finish(t).catch((err) => {
      console.warn('[Flixtopia] Takas:', err.message);
      t.busy = false;
      if (!t.ended) this.changed(t, 'Şu an yapılamadı, tekrar dene.');
    });
  }

  cancel(t, client) {
    if (!t.busy) this.end(t, `${client.username} takası iptal etti.`, client);
  }

  /** Dünyadan çıkan, kopan ya da görünmez olan oyuncu. */
  drop(client) {
    const text = `${client.username} ayrıldı, takas iptal oldu.`;
    if (client.trade) this.end(client.trade, text, client);
    for (const c of client.room?.clients || []) if (c.trade?.b === client) this.end(c.trade, text);
  }

  end(t, text = '', by = null, ok = false) {
    if (t.ended) return;
    t.ended = true;
    for (const c of [t.a, t.b]) {
      if (c.trade !== t) continue;
      c.trade = null;
      c.sendJson({ type: 'trade_end', text: c === by ? '' : text, ok });
    }
    if (!t.open) t.b.sendJson({ type: 'trade_invite', id: t.a.id, on: false });
  }

  push(t, note = '') {
    for (const [me, other] of [[t.a, t.b], [t.b, t.a]]) {
      if (me.trade !== t) continue;
      me.sendJson({
        type: 'trade', id: other.id, name: other.username, open: t.open, ver: t.ver, busy: t.busy, note,
        mine: t.offers.get(me), theirs: t.offers.get(other), myOk: t.ok.has(me), theirOk: t.ok.has(other),
      });
    }
  }

  /** Teklif verilebilir ve sığarsa boş, değilse nedeni. */
  problem(giver, gives, takes, inv, ledger) {
    const { io } = this;
    const units = new Map(); // defterde tutulan eşyalar: 1 Diamond Lock = 100 World Lock
    const after = new Map([...inv.items].filter(([, n]) => n > 0));
    for (const [id, n] of gives) {
      if ((after.get(id) || 0) < n) return `${giver.username} oyuncusunda yeterli ${io.itemName(id)} yok.`;
      after.set(id, after.get(id) - n);
      if (!after.get(id)) after.delete(id);
      const unit = io.ledgerUnit(id, n);
      if (unit) units.set(unit[0], (units.get(unit[0]) || 0) + unit[1]);
    }
    if (!giver.mod) {
      for (const [id, n] of units) if ((ledger[id] || 0) < n) return `${giver.username} bu eşyayı veremez.`;
    }
    for (const [id, n] of takes) {
      after.set(id, (after.get(id) || 0) + n);
      if (after.get(id) > io.maxStack()) return `${giver.username} oyuncusunda ${io.itemName(id)} ${io.maxStack()} adedi aşar.`;
    }
    if (takes.length && after.size > inv.slots) return `${giver.username} oyuncusunun çantasında yer yok.`;
    return '';
  }

  async finish(t) {
    const { io } = this;
    const { a, b } = t;
    t.busy = true;
    t.saved.clear();
    this.push(t);
    // Karar, iki tarafın takas açıkken yolladığı son kayda göre verilir
    for (const c of [a, b]) c.sendJson({ type: 'trade_save', ver: t.ver });
    for (let waited = 0; t.saved.size < 2 && !t.ended && waited < SAVE_WAIT_MS; waited += 40) await new Promise((r) => setTimeout(r, 40));
    if (t.ended) return;

    // Kilit sırası hep aynı: ters yönde iki takas birbirini bekletmez
    const [first, second] = [a.key, b.key].sort();
    const why = t.saved.size < 2 ? 'Çantalar kaydedilemedi, tekrar deneyin.' : await io.inTurn(first, () => io.inTurn(second, async () => {
      const [invA, invB] = [await io.inventoryOf(a.key), await io.inventoryOf(b.key)];
      const [ledgerA, ledgerB] = [await io.loadLedger(a.key), await io.loadLedger(b.key)];
      const [boxA, boxB] = [await io.loadGifts(a.key), await io.loadGifts(b.key)];
      if (t.ended) return '';
      const keys = [];
      for (const [from, to] of [[a, b], [b, a]]) {
        for (const [id] of t.offers.get(from)) {
          if (typeof id === 'string') keys.push({ from, to, id, room: await io.getRoom(id.split(':')[1]) });
        }
      }
      if (t.ended) return '';
      const [giveA, giveB] = [a, b].map(c => t.offers.get(c).filter(([id]) => typeof id === 'number'));
      const problem = this.problem(a, giveA, giveB, invA, ledgerA) || this.problem(b, giveB, giveA, invB, ledgerB);
      if (problem) return problem;
      // Buradan kutulara yazılana kadar bekleme yok: ya iki taraf da değişir ya hiçbiri
      if (keys.length && !io.transferKeys(keys)) return 'Dünya kilidi değişti. Anahtarı tekliften çıkar.';
      const gifts = [[a, b, boxA, giveA, giveB], [b, a, boxB, giveB, giveA]].map(([me, other, box, gives, takes]) => {
        const net = new Map(gives.map(([id, n]) => [id, -n]));
        for (const [id, n] of takes) net.set(id, (net.get(id) || 0) + n);
        const gift = { n: box.last + 1, items: [...net].filter(([, n]) => n), gems: 0, by: other.username, trade: true, booked: false };
        box.last = gift.n;
        box.list.push(gift);
        io.keepGifts(me.key);
        return [me, gift];
      });
      this.end(t, 'Takas tamamlandı.', null, true); // bundan sonra çıkan oyuncu takası bozamaz
      for (const { room } of keys) io.checkPrivacy(room);
      for (const [me, gift] of gifts) await io.sendGifts(me, [gift]);
      return '';
    }));
    if (t.ended) return;
    t.busy = false;
    this.changed(t, why);
  }
}

module.exports = { Trades };
