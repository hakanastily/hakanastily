// Otomat: stok, fiyat ve kazanç yalnız burada değişir. Eşya aktarımı moderatör hediyelerinin numaralı kutusundan geçer
// (server.js sendGifts); bağlantı kopsa da ne eşya ne World Lock kaybolur ya da çoğalır. Kurallar: src/systems/Vend.js
class Vends {
  /** io: server.js içindeki ortak işlevler. */
  constructor(io) { this.io = io; }

  async handle(client, room, msg) {
    const { io } = this;
    const { idx, act } = msg;
    const say = (error = '') => client.sendJson({ type: 'vend_result', idx, error });
    if (client.vending) return say('Önceki işlem sürüyor.');
    client.vending = true;
    try {
      // İstemci iletiden hemen önce çantasını kaydeder; karar o kayda göre verilir
      say(await io.inTurn(client.key, async () => {
        const inv = await io.inventoryOf(client.key);
        const ledger = await io.loadLedger(client.key);
        const box = await io.loadGifts(client.key);
        // Buradan kutuya yazılana kadar bekleme yok: aynı anda gelen iki alıcı aynı stoğu alamaz
        if (client.closed || client.room !== room) return 'Dünyadan çıkıldı.';
        if (!io.isVend(room, idx)) return 'Otomat artık yok.';
        const vends = room.meta.get('vendingMachines');
        if (io.rules.VEND_MANAGE.has(act) && !io.canManage(room, client, idx)) return 'Bu otomatı sen yönetemezsin.';
        if (act === 'put' && !io.isLocked(room, idx)) return 'Önce burayı kilitle.';
        const res = io.rules.vendAct(vends.get(idx), msg, { items: inv.items, slots: inv.slots });
        if (res.error) return res.error;
        if (!client.mod) {
          // Kilit gibi bedelli eşya ancak defterde karşılığı varsa verilir
          const units = new Map();
          for (const [id, n] of res.items) {
            const unit = io.ledgerUnit(id, Math.abs(n));
            if (unit) units.set(unit[0], (units.get(unit[0]) || 0) + Math.sign(n) * unit[1]);
          }
          for (const [id, n] of units) if (n < 0 && (ledger[id] || 0) < -n) return 'Bu eşyayı veremezsin.';
        }
        vends.set(idx, res.vend);
        room.dirty = true;
        io.broadcast(room, { type: 'cells', cells: [['vendingMachines', idx, res.vend]] });
        if (res.items.length) {
          // Önce eklenenler: para üstü deftere bedelden önce yazılsın
          const gift = { n: box.last + 1, items: res.items.sort((a, b) => b[1] - a[1]), gems: 0, by: '', vend: res.text, booked: false };
          box.last = gift.n;
          box.list.push(gift);
          io.keepGifts(client.key);
          await io.sendGifts(client, [gift]);
        }
        return '';
      }));
    } finally {
      client.vending = false;
    }
  }
}

module.exports = { Vends };
