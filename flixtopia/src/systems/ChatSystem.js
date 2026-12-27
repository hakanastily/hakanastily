import { findItemByName, getAllSpawnableItems } from '../data/ItemDatabase.js';
import { MAX_STACK } from '../core/Constants.js';
import { worldRules } from './Locks.js';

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

  triggerSB(text) {
    const clean = text.trim();
    if (!clean) return;
    this.sbBanner = {
      style: 'sb',
      tag: 'SB',
      text: `Super-Broadcast from ${this.game.player.displayName} (in ${this.game.world.name}): ${clean}`,
      timer: 8.0,
      maxTimer: 8.0,
    };
    this.addSystem(`>> ${this.sbBanner.text}`, 'sb');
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
    const herkes = ['respawn', 'dance', 'wave', 'mad', 'love', 'cry', 'laugh', 'sleep', 'warp'];

    if (!game.isMod && !herkes.includes(cmd)) {
      this.addSystem(`Komutlar: ${herkes.map((c) => '/' + c).join(', ')}`, 'system');
      return;
    }

    switch (cmd) {
      case 'help': {
        this.addSystem(
          'Komutlar: /respawn, /dance, /wave, /mad, /love, /cry, /laugh, /sleep | Mod: /ver (/give), /al, /gems, /warp, /fly, /onehit, /modlock, /clearworld, /growall, /sb, /level, /set, /test items',
          'system'
        );
        break;
      }
      case 'respawn': {
        game.respawnPlayer("White Door'a ışınlandın.");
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
