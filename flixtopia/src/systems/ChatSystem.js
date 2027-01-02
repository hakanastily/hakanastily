import { findItemByName, getAllSpawnableItems, isTool } from '../data/ItemDatabase.js';
import { MAX_STACK } from '../core/Constants.js';
import { worldRules } from './Locks.js';

/**
 * /mgive'in kalanı: oyuncu, eşya (ID ya da ad) ve adet; tırnak isteğe bağlı.
 * Döner: { name, itemId, count }; yazım yanlışsa null, eşya yoksa { name, missing }.
 */
export function parseGive(text) {
  const words = [...String(text || '').matchAll(/"([^"]*)"|(\S+)/g)].map((m) => ({ text: m[1] ?? m[2], quoted: m[1] !== undefined }));
  const name = (words.shift()?.text || '').replace(/^@/, '');
  if (!/^[A-Za-z0-9_]{3,16}$/.test(name)) return null;
  let count = 1;
  const last = words[words.length - 1];
  // Tek sayı eşyanın ID'sidir; ancak önünde eşya varsa adettir
  if (words.length >= 2 && !last.quoted && /^\d+$/.test(last.text)) {
    count = Math.max(1, Math.min(MAX_STACK, Number(words.pop().text)));
  }
  const query = words.map((w) => w.text).join(' ').trim();
  if (!query) return null;
  const item = findItemByName(query);
  return item?.id > 0 && !isTool(item.id) ? { name, itemId: item.id, count } : { name, missing: query };
}

/** /msg "oyuncu" mesaj; tırnak isteğe bağlı. Döner: { name, text } ya da null. */
export function parseMsg(raw) {
  const m = /^\/msg\s+(?:["“”]([^"“”]*)["“”]|(\S+))\s+(\S[\s\S]*)$/i.exec(String(raw || '').trim());
  const name = (m?.[1] ?? m?.[2] ?? '').trim().replace(/^@/, '');
  return /^[A-Za-z0-9_]{3,16}$/.test(name) ? { name, text: m[3] } : null;
}

/** Yazı kutusundaki metne göre karakterin ne yaptığı: 0 hiçbir şey, 1 sohbete yazıyor, 2 telefondan özel mesaj yazıyor. */
export function typingMode(value) {
  const text = String(value || '').trimStart();
  if (!text) return 0;
  return text[0] !== '/' ? 1 : /^\/msg(\s|$)/i.test(text) ? 2 : 0;
}

const ADMIN = ['kick', 'ban', 'unban', 'bans', 'pull'];

export class ChatSystem {
  constructor(game) {
    this.game = game;
    this.messages = [];
    this.maxMessages = 90;
    this.sbBanner = null;
  }

  addSystem(text, type = 'system') {
    this.messages.push({
      type, // 'system' | 'mod' | 'sb' | 'ban' | 'error' | 'success'
      text,
      time: Date.now(),
    });
    if (this.messages.length > this.maxMessages) {
      this.messages.shift();
    }
    this.game.renderChatLog();
    if (type === 'error') this.game.showToast(text); // sohbet kapalıyken de okunsun
  }

  addRemoteChat(sender, text, isModerator = false, look = null) {
    this.messages.push({
      look,
      type: isModerator ? 'mod' : 'remote',
      sender,
      text,
      time: Date.now(),
    });
    if (this.messages.length > this.maxMessages) this.messages.shift();
    this.game.renderChatLog();
    this.game.markChatUnread();
  }

  /** Özel mesaj; out: gönderen benim. Metin yalnız iki kişiye gider. */
  addPrivate(name, text, out) {
    this.messages.push({ type: 'pm', text: out ? `[Telefon] Sen, ${name} için: ${text}` : `[Telefon] ${name}: ${text}`, time: Date.now() });
    if (this.messages.length > this.maxMessages) this.messages.shift();
    this.game.renderChatLog();
    if (out) return this.game.audio.playPhoneSend();
    this.game.markChatUnread();
    this.game.audio.playPhoneMessage();
  }

  addModChat(text) {
    this.messages.push({
      look: this.game.player.look,
      type: this.game.player.isModerator ? 'mod' : 'remote',
      sender: this.game.player.displayName,
      text,
      time: Date.now(),
    });
    if (this.messages.length > this.maxMessages) {
      this.messages.shift();
    }
    this.game.renderChatLog();
  }

  /** Moderatörün duyurusu. Onlineda sunucu, gönderen dahil bütün dünyalardaki oyunculara yollar. */
  triggerSB(text) {
    const clean = text.trim();
    if (!clean || !this.game.isMod) return;
    if (this.game.net?.connected) this.game.net.sendSB(clean);
    else this.showSB(this.game.player.displayName, this.game.world.name, clean);
  }

  showSB(sender, world, clean) {
    this.sbBanner = {
      style: 'sb',
      tag: 'SB',
      from: world ? `${sender} • ${world}` : sender,
      text: clean,
      timer: 8.0,
      maxTimer: 8.0,
    };
    this.addSystem(`>> SB ${this.sbBanner.from}: ${clean}`, 'sb');
    if (!this.game.world.isSignalJammed()) {
      this.game.audio.playSB();
    }
    this.game.updateSBBannerUI();
  }

  triggerBanBroadcast(botName) {
    const msg = `>> ${botName} has been BANNED from Growtopia for 730 days! <<`;
    this.sbBanner = {
      style: 'ban',
      tag: 'BAN',
      text: msg,
      timer: 6.5,
      maxTimer: 6.5,
    };
    this.addSystem(msg, 'ban');
    this.game.updateSBBannerUI();
  }

  update(dt) {
    if (this.sbBanner) {
      this.sbBanner.timer -= dt;
      if (this.sbBanner.timer <= 0) {
        this.sbBanner = null;
        this.game.updateSBBannerUI();
      }
    }
  }

  handleInput(rawText) {
    const text = rawText.trim();
    if (!text) return;
    if (text.startsWith('/')) {
      this._handleCommand(text);
      return;
    }
    this.addModChat(text);
    this.game.player.say(text);
    if (this.game.net && this.game.net.connected) {
      this.game.net.sendChat(text);
    }
  }

  _handleCommand(raw) {
    const parts = raw.slice(1).trim().split(/\s+/);
    const cmd = (parts[0] || '').toLowerCase();
    const args = parts.slice(1);
    const game = this.game;
    const herkes = ['msg', 'respawn', 'dance', 'wave', 'mad', 'love', 'cry', 'laugh', 'sleep', 'warp', ...ADMIN];

    if (!game.isMod && !herkes.includes(cmd)) {
      this.addSystem(`Komutlar: ${herkes.map((c) => '/' + c).join(', ')}`, 'system');
      return;
    }

    // Yetkiyi sunucu denetler; burada yalnız iletilir
    const online = Boolean(game.online && game.net?.connected);
    if (!online && [...ADMIN, 'msg', 'mban', 'mpull', 'mgive', 'inv'].includes(cmd)) {
      this.addSystem('Bu komut yalnız online oyunda çalışır.', 'error');
      return;
    }

    switch (cmd) {
      case 'help': {
        this.addSystem(
          'Komutlar: /msg "arkadaş" mesaj, /respawn, /dance, /wave, /mad, /love, /cry, /laugh, /sleep | Dünya sahibi: /kick, /ban, /unban, /bans, /pull | Mod: /mban tam_ad, /mpull tam_ad, /mod, /mgive, /inv, /resetworld, /ver (/give), /al, /gems, /warp, /fly, /onehit, /modlock, /clearworld, /growall, /sb, /level, /set, /test items',
          'system'
        );
        break;
      }
      case 'msg': {
        const msg = parseMsg(raw);
        if (!msg) {
          this.addSystem('Kullanım: /msg "arkadaşının adı" mesaj', 'error');
          return;
        }
        game.net.send({ type: 'msg', ...msg });
        break;
      }
      case 'bans': {
        game.net.send({ type: 'bans' });
        break;
      }
      case 'mban':
      case 'mpull':
      case 'kick':
      case 'ban':
      case 'unban':
      case 'pull': {
        const name = (args[0] || '').replace(/["@]/g, '');
        if (!name || args.length !== 1) {
          this.addSystem(`Kullanım: /${cmd} ${cmd === 'mban' || cmd === 'mpull' ? 'tam_ad' : 'oyuncu'}`, 'error');
          return;
        }
        game.net.send({ type: cmd, name });
        break;
      }
      case 'mod': {
        game.mod.modMode = !game.mod.modMode;
        game.syncModUI();
        game.saveAll();
        this.addSystem(`Mod modu: ${game.mod.modMode ? 'AÇIK' : 'KAPALI'}`, 'success');
        break;
      }
      case 'resetworld': {
        // Geri dönüşü yok: aynı dünyada 15 saniye içinde ikinci kez yazılınca sıfırlar. Adı yazmak da onaydır.
        const { name } = game.world;
        const typed = (args[0] || '').toUpperCase();
        const sure = typed === name || (!typed && this._resetAsk?.name === name && Date.now() - this._resetAsk.at < 15000);
        this._resetAsk = null;
        if (!sure) {
          this._resetAsk = { name, at: Date.now() };
          this.addSystem(`${name} ilk hâline döner, kilitler dahil her şey silinir. Eminsen 15 saniye içinde yeniden /resetworld yaz.`, 'error');
          return;
        }
        game.resetWorld();
        if (!game.online) this.addSystem('Dünya sıfırlandı.', 'success');
        break;
      }
      case 'mgive': {
        const give = parseGive(raw.replace(/^\/\s*\S+/, ''));
        if (!give) {
          this.addSystem('Kullanım: /mgive oyuncu "eşya adı ya da ID" [adet]', 'error');
          return;
        }
        if (give.missing) {
          this.addSystem(`Verilebilecek böyle bir eşya yok: "${give.missing}"`, 'error');
          return;
        }
        game.net.send({ type: 'inv_edit', name: give.name, itemId: give.itemId, delta: give.count });
        break;
      }
      case 'inv': {
        const name = (args[0] || '').replace(/["@]/g, '');
        if (!name) {
          this.addSystem('Kullanım: /inv oyuncu', 'error');
          return;
        }
        game.inspector.open(name);
        break;
      }
      case 'respawn': {
        game.killPlayer();
        break;
      }
      case 'dance':
      case 'wave':
      case 'mad':
      case 'love':
      case 'cry':
      case 'laugh':
      case 'sleep': {
        game.player.triggerEmote(cmd);
        const labels = {
          dance: 'dans ediyor!',
          wave: 'el sallıyor!',
          mad: 'sinirlendi!',
          love: 'kalp gönderiyor!',
          cry: 'ağlıyor... :(',
          laugh: 'kahkaha atıyor! HAHA!',
          sleep: 'uyukluyor... Zzz',
        };
        this.addSystem(`${game.player.displayName} ${labels[cmd]}`, 'system');
        break;
      }
      case 'pet': {
        const key = (args[0] || '').toLowerCase();
        game.equipPetByKey(key);
        break;
      }
      case 'dragon': {
        const key = (args[0] || 'red').toLowerCase();
        game.equipDragonByKey(key);
        break;
      }
      case 'set': {
        const key = (args[0] || '').toLowerCase();
        game.equipPresetSet(key || 'pro');
        break;
      }
      case 'al': {
        const hasAmount = args.length >= 2 && /^\d+$/.test(args[args.length - 1]);
        const query = (hasAmount ? args.slice(0, -1) : args).join(' ');
        const item = query ? findItemByName(query) : null;
        if (!item) {
          this.addSystem('Kullanım: /al [id veya ad] [adet]  (adet yazılmazsa hepsi alınır)', 'error');
          return;
        }
        const have = game.inventory.getCount(item.id);
        if (!have) {
          this.addSystem(`Envanterinde ${item.name} (#${item.id}) yok.`, 'error');
          return;
        }
        const taken = hasAmount ? Math.min(have, Number(args[args.length - 1])) : have;
        game.inventory.removeItem(item.id, taken);
        game.refreshInventoryUI();
        game.saveAll();
        this.addSystem(`${taken}x ${item.name} (#${item.id}) envanterinden alındı.`, 'success');
        break;
      }
      case 'ver':
      case 'give': {
        if (args.length === 0) {
          this.addSystem('Kullanım: /ver [id veya ad] [adet]', 'error');
          return;
        }
        let amount = 1;
        let queryParts = [...args];
        const lastNum = parseInt(args[args.length - 1], 10);
        if (!Number.isNaN(lastNum) && args.length >= 2) {
          amount = Math.max(1, Math.min(MAX_STACK, lastNum));
          queryParts = args.slice(0, -1);
        }
        const item = findItemByName(queryParts.join(' '));
        if (!item) {
          this.addSystem(`Eşya bulunamadı: "${queryParts.join(' ')}"`, 'error');
          return;
        }
        const added = game.inventory.addItem(item.id, amount);
        game.refreshInventoryUI();
        game.saveAll();
        this.addSystem(`${added}x ${item.name} (#${item.id}) envanterine eklendi.`, 'success');
        break;
      }
      case 'test': {
        if ((args[0] || '').toLowerCase() !== 'items') {
          this.addSystem('Kullanım: /test items [adet]', 'error');
          return;
        }
        const amount = Math.max(1, Math.min(MAX_STACK, parseInt(args[1], 10) || MAX_STACK));
        const { types, missed } = game.inventory.fillForTest(getAllSpawnableItems(), amount);
        game.refreshInventoryUI();
        game.saveAll();
        this.addSystem(`${types} çeşit eşya çantanda (en az ${amount} adet).${missed ? ` ${missed} çeşit sığmadı.` : ''}`, missed ? 'error' : 'success');
        break;
      }
      case 'gems': {
        const val = parseInt(args[0], 10);
        if (Number.isNaN(val)) {
          this.addSystem('Kullanım: /gems [miktar]', 'error');
          return;
        }
        game.addGems(val);
        this.addSystem(`Gem güncellendi: ${val >= 0 ? '+' : ''}${val} (Toplam: ${game.gems.toLocaleString('tr-TR')})`, 'success');
        break;
      }
      case 'warp': {
        const target = (args[0] || '').trim().toUpperCase();
        if (!target) {
          this.addSystem('Kullanım: /warp [dünya adı]', 'error');
          return;
        }
        game.enterWorld(target);
        break;
      }
      case 'fly':
      case 'noclip': {
        game.mod.flyNoClip = !game.mod.flyNoClip;
        game.syncModUI();
        game.saveAll();
        this.addSystem(`Fly / NoClip: ${game.mod.flyNoClip ? 'AÇIK' : 'KAPALI'}`, 'success');
        break;
      }
      case 'onehit': {
        game.mod.oneHitBreak = !game.mod.oneHitBreak;
        game.syncModUI();
        game.saveAll();
        this.addSystem(`One-Hit Break: ${game.mod.oneHitBreak ? 'AÇIK' : 'KAPALI'}`, 'success');
        break;
      }
      case 'modlock': {
        const { sync } = game.net;
        if (!sync.ready) {
          this.addSystem('/modlock yalnız online dünyada çalışır.', 'error');
          return;
        }
        // Kapalıysa yeniden yazınca açılır; hazır dünyada kilit koyma yine kapalı kalır
        const lock = worldRules(game.world.name, game.world.rules).build;
        sync.setRules(lock ? { lock: false, build: false } : { ...worldRules(game.world.name, null), build: true });
        game.modMenu.sync();
        this.addSystem(lock
          ? `${game.world.name} mod kilidinde: modlar dışında kimse kilit ve blok koyamaz, kıramaz. Açmak için yine /modlock yaz.`
          : `${game.world.name} mod kilidi kalktı.`, 'success');
        break;
      }
      case 'growall': {
        const n = game.world.growAllTrees();
        game.saveAll();
        this.addSystem(`Dünyadaki ${n} ağaç anında büyütüldü!`, 'success');
        break;
      }
      case 'clearworld': {
        game.world.clearWorld();
        game.saveAll();
        this.addSystem('Dünya temizlendi (Bedrock ve White Door korundu).', 'success');
        break;
      }
      case 'sb': {
        const msg = args.join(' ');
        if (!msg) {
          this.addSystem('Kullanım: /sb [duyuru mesajı]', 'error');
          return;
        }
        this.triggerSB(msg);
        break;
      }

      case 'level': {
        const lvl = parseInt(args[0], 10);
        if (Number.isNaN(lvl) || lvl < 1 || lvl > 125) {
          this.addSystem('Kullanım: /level [1-125]', 'error');
          return;
        }
        game.setPlayerLevel(lvl);
        break;
      }

      case 'unlockrecipes': {
        game.progression.unlockAllRecipes();
        game.saveAll();
        this.addSystem('[MOD] Tüm Growpedia tariflerinin kilidi açıldı!', 'success');
        break;
      }
      default: {
        this.addSystem(`Bilinmeyen komut: /${cmd} (Yardım için /help yazın)`, 'error');
      }
    }
  }
}
