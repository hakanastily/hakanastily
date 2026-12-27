import { ITEM_ID } from '../core/Constants.js';
import { getItem } from '../data/ItemDatabase.js';
const CHEM_RECIPES_LIVE = [];
const COOK_RECIPES_LIVE = [];
const GACHA_DROPS = { mega_mystery: [], festival_chest: [] };
const matchChemRecipe = () => null;
const matchCookRecipe = () => null;

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export class ProfessionMiniGames {
  constructor(game, ui) {
    this.game = game;
    this.ui = ui;
    this._activeInterval = null;
  }

  stopTimers() {
    if (this._activeInterval) {
      clearInterval(this._activeInterval);
      this._activeInterval = null;
    }
  }

  _icon(itemId, size = 28) {
    const c = this.ui._makeIconClone(itemId);
    c.style.width = `${size}px`;
    c.style.height = `${size}px`;
    return c;
  }

  // ==================== 1. BIO-LAB STATION (5 RENK KİMYASAL ÜRETİCİ) ====================
  openBioLabModal(idx) {
    if (window.FLIXTOPIA_KAPALI) {
      this.game.chat.addSystem('Bu özellik şimdilik kapalı.', 'error');
      return;
    }
    this.stopTimers();
    const game = this.game;
    const world = game.world;
    if (!world.bioLabs.has(idx)) world.bioLabs.set(idx, { lastCollectMs: Date.now() });

    const render = () => {
      const ready = world.getBioLabReadyChems(idx);
      const st = world.bioLabs.get(idx);
      const rem = ready >= 15 ? 0 : Math.max(1, 30 - (Math.floor((Date.now() - st.lastCollectMs) / 1000) % 30));

      this.ui.wrenchTitle.textContent = 'Bio-Lab Station (Kimyasal Üretici)';
      this.ui.wrenchBody.innerHTML = `
        <div class="info-box">
          <div>Hazır Kimyasal: <b style="color:#4ade80;font-size:22px;">${ready} / 15 Tüp</b></div>
          <div style="margin-top:4px;">Her <b>30 saniyede</b> rastgele Green, Red, Yellow, Blue veya nadir Mysterious Purple Chemical üretir ${ready < 15 ? `(Sonraki: ${rem} sn)` : '(DOLU!)'}.</div>
        </div>
        <button id="biolab-btn-collect" class="gt-btn gt-btn-green full-w" ${ready <= 0 ? 'disabled' : ''}>${ready} Kimyasal Topla</button>
      `;
      document.getElementById('biolab-btn-collect').onclick = () => {
        const chems = world.collectBioLabChems(idx);
        if (chems.length > 0) {
          const counts = {};
          for (const cid of chems) {
            game.inventory.addItem(cid, 1);
            counts[cid] = (counts[cid] || 0) + 1;
          }
          const summary = Object.entries(counts).map(([id, c]) => `${c}× ${getItem(Number(id)).name}`).join(', ');
          game.audio.playSplice();
          game.refreshInventoryUI();
          game.saveAll();
          game.chat.addSystem(`Bio-Lab'dan toplandı: ${summary}`, 'success');
          render();
        }
      };
    };
    render();
    this.ui._showModal(this.ui.wrenchModal);
  }

  // ==================== 2. CHEMICAL COMBINER (10 ÇALIŞAN KİMYA TARİFİ) ====================
  openChemCombinerModal() {
    if (window.FLIXTOPIA_KAPALI) {
      this.game.chat.addSystem('Bu özellik şimdilik kapalı.', 'error');
      return;
    }
    this.stopTimers();
    const game = this.game;
    const slots = [0, 0, 0];

    const getAvailableChems = () => {
      const used = {};
      for (const s of slots) if (s) used[s] = (used[s] || 0) + 1;
      return game.inventory.items
        .filter((e) => getItem(e.itemId).isChem)
        .map((e) => ({ itemId: e.itemId, avail: Math.max(0, e.count - (used[e.itemId] || 0)), total: e.count }));
    };

    const render = () => {
      const match = matchChemRecipe(slots);
      this.ui.wrenchTitle.textContent = 'Chemical Combiner (10 Kimya Tarifi)';
      this.ui.wrenchBody.innerHTML = '';

      // Üst 3 Slot + Sonuç Önizlemesi
      const topBox = document.createElement('div');
      topBox.className = 'info-box';
      const slotRow = document.createElement('div');
      slotRow.className = 'chem-slot-row';

      slots.forEach((id, i) => {
        const btn = document.createElement('button');
        btn.className = 'chem-slot-btn' + (id ? ' filled' : '');
        btn.title = id ? 'Çıkarmak için tıkla' : `Slot ${i + 1}`;
        if (id) {
          btn.appendChild(this._icon(id, 30));
          const lbl = document.createElement('span');
          lbl.textContent = getItem(id).name.replace(' Chemical', '');
          btn.appendChild(lbl);
        } else {
          btn.innerHTML = `<span style="font-size:22px;opacity:0.45;">+</span><span>Slot ${i + 1}</span>`;
        }
        btn.onclick = () => {
          slots[i] = 0;
          render();
        };
        slotRow.appendChild(btn);
      });

      const arrow = document.createElement('div');
      arrow.style.cssText = 'font-size:22px;color:#ffd76a;';
      arrow.textContent = '→';
      slotRow.appendChild(arrow);

      const resBox = document.createElement('div');
      resBox.className = 'chem-slot-btn chem-result' + (match ? ' ready' : '');
      if (match) {
        resBox.appendChild(this._icon(match.outputId, 30));
        const lbl = document.createElement('span');
        lbl.style.color = '#4ade80';
        lbl.textContent = match.label;
        resBox.appendChild(lbl);
      } else {
        resBox.innerHTML = '<span style="font-size:22px;opacity:0.5;">?</span><span>Tarif Yok</span>';
      }
      slotRow.appendChild(resBox);
      topBox.appendChild(slotRow);

      const craftBtn = document.createElement('button');
      craftBtn.className = 'gt-btn gt-btn-gold full-w';
      craftBtn.style.marginTop = '8px';
      craftBtn.disabled = !match;
      craftBtn.textContent = match ? `Sentezle: ${match.label}` : '3 Kimyasal Yerleştir (Tarif Eşleşmedi)';
      craftBtn.onclick = () => {
        if (!match) return;
        const needed = {};
        for (const s of slots) needed[s] = (needed[s] || 0) + 1;
        for (const [idStr, req] of Object.entries(needed)) {
          if (game.inventory.getCount(Number(idStr)) < req) {
            game.chat.addSystem('Yetersiz kimyasal!', 'error');
            return;
          }
        }
        for (const [idStr, req] of Object.entries(needed)) {
          game.inventory.removeItem(Number(idStr), req);
        }
        game.inventory.addItem(match.outputId, match.outputCount);
        const pc = game.player.getCenter();
        game.particles.spawnSpliceSparkles(pc.x, pc.y);
        game.audio.playSplice();
        game.grantXp(25, pc.x, pc.y - 16);
        game.refreshInventoryUI();
        game.saveAll();
        game.chat.addSystem(`Kimya Sentezi Başarılı: ${match.label}!`, 'success');
        slots[0] = 0; slots[1] = 0; slots[2] = 0;
        render();
      };
      topBox.appendChild(craftBtn);
      this.ui.wrenchBody.appendChild(topBox);

      // Envanterdeki Kimyasallar
      const avail = getAvailableChems();
      const t1 = document.createElement('div');
      t1.className = 'mod-sec-lbl';
      t1.textContent = 'Envanterindeki Kimyasal & Kristaller (Eklemek için tıkla)';
      this.ui.wrenchBody.appendChild(t1);

      const picker = document.createElement('div');
      picker.className = 'trade-picker';
      if (avail.length === 0) {
        picker.innerHTML = '<div style="font-size:19px;color:#a9b5bd;padding:6px;">Kimyasalın yok! Bio-Lab Station kur veya Store / @Mod Spawner\'dan al.</div>';
      } else {
        for (const entry of avail) {
          const item = getItem(entry.itemId);
          const chip = document.createElement('button');
          chip.className = 'gt-btn gt-btn-sm';
          chip.style.cssText = 'display:inline-flex;align-items:center;gap:5px;padding:3px 7px;';
          chip.disabled = entry.avail <= 0;
          chip.appendChild(this._icon(entry.itemId, 20));
          const sp = document.createElement('span');
          sp.textContent = `${item.name.replace(' Chemical', '')} (${entry.avail})`;
          chip.appendChild(sp);
          chip.onclick = () => {
            const emptyIdx = slots.indexOf(0);
            if (emptyIdx === -1) return;
            slots[emptyIdx] = entry.itemId;
            render();
          };
          picker.appendChild(chip);
        }
      }
      this.ui.wrenchBody.appendChild(picker);

      // Hızlı Tarif Rehberi (Tıkla -> Otomatik Yerleştir)
      const t2 = document.createElement('div');
      t2.className = 'mod-sec-lbl';
      t2.textContent = '10 Kimya Tarifi (Hızlı Doldurmak için Tıkla)';
      this.ui.wrenchBody.appendChild(t2);

      const rList = document.createElement('div');
      rList.className = 'machine-list';
      rList.style.maxHeight = '160px';
      for (const r of CHEM_RECIPES_LIVE) {
        const reqCounts = {};
        for (const id of r.inputs) reqCounts[id] = (reqCounts[id] || 0) + 1;
        const canFill = Object.entries(reqCounts).every(([id, c]) => game.inventory.getCount(Number(id)) >= c);
        const row = document.createElement('div');
        row.className = 'machine-item-row';
        const left = document.createElement('div');
        left.className = 'machine-item-left';
        left.appendChild(this._icon(r.outputId, 22));
        const txt = document.createElement('span');
        txt.innerHTML = `<b style="color:#ffd76a;">${escapeHtml(r.label)}</b> <small style="color:#a9b5bd;">(${r.inputs.map((x) => getItem(x).name.replace(' Chemical', '')).join(' + ')})</small>`;
        left.appendChild(txt);
        const fillBtn = document.createElement('button');
        fillBtn.className = 'gt-btn gt-btn-sm ' + (canFill ? 'gt-btn-cyan' : '');
        fillBtn.disabled = !canFill;
        fillBtn.textContent = 'Yerleştir';
        fillBtn.onclick = () => {
          slots[0] = r.inputs[0];
          slots[1] = r.inputs[1];
          slots[2] = r.inputs[2];
          render();
        };
        row.append(left, fillBtn);
        rList.appendChild(row);
      }
      this.ui.wrenchBody.appendChild(rList);
    };

    render();
    this.ui._showModal(this.ui.wrenchModal);
  }

  // ==================== 3. HOME OVEN — GERÇEK ZAMANLI AŞÇILIK MİNİ OYUNU (6 TARİF) ====================
  openOvenModal() {
    if (window.FLIXTOPIA_KAPALI) {
      this.game.chat.addSystem('Bu özellik şimdilik kapalı.', 'error');
      return;
    }
    this.stopTimers();
    const game = this.game;
    let heat = 'medium';
    const pot = [];
    let cooking = false;
    let progress = 0;

    const render = () => {
      const match = matchCookRecipe(pot, heat);
      this.ui.wrenchTitle.textContent = 'Home Oven (Aşçılık Mini Oyunu)';
      this.ui.wrenchBody.innerHTML = '';

      // Isı Seçici
      const heatRow = document.createElement('div');
      heatRow.className = 'mod-row';
      for (const [k, lbl] of [['low', 'Düşük Ateş'], ['medium', 'Orta Ateş'], ['high', 'Yüksek Ateş']]) {
        const b = document.createElement('button');
        b.className = 'gt-btn gt-btn-sm flex-1 ' + (heat === k ? 'gt-btn-gold' : '');
        b.disabled = cooking;
        b.textContent = lbl;
        b.onclick = () => { heat = k; render(); };
        heatRow.appendChild(b);
      }
      this.ui.wrenchBody.appendChild(heatRow);

      // Tencere & Gerçek Zamanlı Pişirme Barı
      const potBox = document.createElement('div');
      potBox.className = 'info-box';
      const potItemsRow = document.createElement('div');
      potItemsRow.className = 'chem-slot-row';
      for (let i = 0; i < 3; i++) {
        const id = pot[i] || 0;
        const btn = document.createElement('button');
        btn.className = 'chem-slot-btn' + (id ? ' filled' : '');
        btn.disabled = cooking;
        if (id) {
          btn.appendChild(this._icon(id, 28));
          const sp = document.createElement('span');
          sp.textContent = getItem(id).name.split(' ')[0];
          btn.appendChild(sp);
          btn.onclick = () => { pot.splice(i, 1); render(); };
        } else {
          btn.innerHTML = '<span style="opacity:0.45;">+</span><span>Malzeme</span>';
        }
        potItemsRow.appendChild(btn);
      }
      potBox.appendChild(potItemsRow);

      const statusLine = document.createElement('div');
      statusLine.id = 'oven-status-line';
      statusLine.style.cssText = 'margin-top:8px;font-size:19px;text-align:center;color:#ffd76a;';
      statusLine.textContent = match
        ? `Tarif Hazır: ${getItem(match.outputId).name} (${match.heatLabel})`
        : 'Tencereye uygun malzemeleri at ve ısıyı seç.';
      potBox.appendChild(statusLine);

      if (cooking) {
        const track = document.createElement('div');
        track.className = 'cook-track';
        track.innerHTML = `<div class="cook-sweet-zone"></div><div id="oven-prog-fill" class="cook-fill" style="width:${progress.toFixed(1)}%;"></div>`;
        potBox.appendChild(track);
      }

      const actionBtn = document.createElement('button');
      actionBtn.className = 'gt-btn full-w ' + (cooking ? 'gt-btn-green' : 'gt-btn-gold');
      actionBtn.style.marginTop = '8px';
      actionBtn.disabled = !cooking && !match;
      actionBtn.textContent = cooking ? 'FINISH (Yeşil Bölgede Servis Et!)' : 'Pişirmeye Başla';
      actionBtn.onclick = () => {
        if (!cooking) {
          if (!match) return;
          // Malzemeleri harca
          const need = {};
          for (const id of pot) need[id] = (need[id] || 0) + 1;
          for (const [idStr, req] of Object.entries(need)) {
            if (game.inventory.getCount(Number(idStr)) < req) {
              game.chat.addSystem('Yetersiz malzeme!', 'error');
              return;
            }
          }
          for (const [idStr, req] of Object.entries(need)) game.inventory.removeItem(Number(idStr), req);
          game.refreshInventoryUI();
          cooking = true;
          progress = 0;
          render();
          const speed = heat === 'high' ? 2.8 : heat === 'medium' ? 2.2 : 1.7;
          this._activeInterval = setInterval(() => {
            progress += speed;
            const fill = document.getElementById('oven-prog-fill');
            if (fill) fill.style.width = `${Math.min(100, progress).toFixed(1)}%`;
            if (progress >= 100) {
              this.stopTimers();
              cooking = false;
              pot.length = 0;
              game.audio.playBurn();
              game.chat.addSystem('Yemek yandı! Yeşil bölgede (%60–%92) Finish butonuna basmalısın.', 'error');
              render();
            }
          }, 50);
        } else {
          this.stopTimers();
          cooking = false;
          const m = match;
          pot.length = 0;
          if (progress >= 58 && progress <= 95 && m) {
            game.inventory.addItem(m.outputId, m.outputCount);
            const pc = game.player.getCenter();
            game.particles.spawnSpliceSparkles(pc.x, pc.y);
            game.audio.playLevelUp();
            game.grantXp(40, pc.x, pc.y - 16);
            game.refreshInventoryUI();
            game.saveAll();
            game.chat.addSystem(`Mükemmel Pişirme! ${getItem(m.outputId).name} hazır!`, 'success');
          } else {
            game.audio.playPunch(true);
            game.chat.addSystem('Yemek tam pişmeden ocaktan alındı! Yeşil bölgeyi bekle (%60–%92).', 'error');
          }
          render();
        }
      };
      potBox.appendChild(actionBtn);
      this.ui.wrenchBody.appendChild(potBox);

      // Envanter Malzeme Seçici
      if (!cooking) {
        const used = {};
        for (const id of pot) used[id] = (used[id] || 0) + 1;
        const ings = game.inventory.items.filter((e) => {
          const d = getItem(e.itemId);
          return d.isIngredient || e.itemId === ITEM_ID.CHEM_GREEN;
        });

        const picker = document.createElement('div');
        picker.className = 'trade-picker';
        if (ings.length === 0) {
          picker.innerHTML = '<div style="font-size:19px;color:#a9b5bd;padding:4px;">Yemek malzemen yok! Store → Meslek &amp; Kutu veya @Mod Spawner\'dan al.</div>';
        } else {
          for (const e of ings) {
            const avail = Math.max(0, e.count - (used[e.itemId] || 0));
            const b = document.createElement('button');
            b.className = 'gt-btn gt-btn-sm';
            b.style.cssText = 'display:inline-flex;align-items:center;gap:4px;padding:3px 7px;';
            b.disabled = avail <= 0 || pot.length >= 3;
            b.appendChild(this._icon(e.itemId, 20));
            const sp = document.createElement('span');
            sp.textContent = `${getItem(e.itemId).name} (${avail})`;
            b.appendChild(sp);
            b.onclick = () => { pot.push(e.itemId); render(); };
            picker.appendChild(b);
          }
        }
        this.ui.wrenchBody.appendChild(picker);

        // 6 Yemek Tarifi Rehberi (Hızlı Doldur)
        const rList = document.createElement('div');
        rList.className = 'machine-list';
        rList.style.maxHeight = '145px';
        for (const r of COOK_RECIPES_LIVE) {
          const hasMain = r.inputs.every((id) => game.inventory.getCount(id) >= 1);
          const hasAlt = r.altInputs ? r.altInputs.every((id) => game.inventory.getCount(id) >= 1) : false;
          const row = document.createElement('div');
          row.className = 'machine-item-row';
          const left = document.createElement('div');
          left.className = 'machine-item-left';
          left.appendChild(this._icon(r.outputId, 22));
          const txt = document.createElement('span');
          txt.innerHTML = `<b style="color:#ffd76a;">${escapeHtml(getItem(r.outputId).name)}</b> <small style="color:#a9b5bd;">[${r.heatLabel}] ${r.inputs.map((x) => getItem(x).name.split(' ')[0]).join(' + ')}</small>`;
          left.appendChild(txt);
          const fillBtn = document.createElement('button');
          fillBtn.className = 'gt-btn gt-btn-sm ' + (hasMain || hasAlt ? 'gt-btn-cyan' : '');
          fillBtn.disabled = !(hasMain || hasAlt);
          fillBtn.textContent = 'Hazırla';
          fillBtn.onclick = () => {
            heat = r.heat;
            pot.length = 0;
            const useSet = hasMain ? r.inputs : r.altInputs;
            for (const id of useSet) pot.push(id);
            render();
          };
          row.append(left, fillBtn);
          rList.appendChild(row);
        }
        this.ui.wrenchBody.appendChild(rList);
      }
    };

    render();
    this.ui._showModal(this.ui.wrenchModal);
  }

  // ==================== 4. CERRAHİ (SURGERY) MİNİ OYUNU (Hospital Bed / Med-Bot) ====================
  openSurgeryModal(isMedBot = false) {
    if (window.FLIXTOPIA_KAPALI) {
      this.game.chat.addSystem('Bu özellik şimdilik kapalı.', 'error');
      return;
    }
    this.stopTimers();
    const game = this.game;

    const cases = [
      { title: 'Kırık Kemik & Enfeksiyon', broken: 1, infection: 1, fever: 39.2, bleed: 0, blurry: false },
      { title: 'Kritik Kalp & İç Kanama', broken: 0, infection: 1, fever: 38.6, bleed: 1, blurry: true },
      { title: 'Ağır Kırık & Yüksek Ateş', broken: 2, infection: 1, fever: 39.8, bleed: 1, blurry: false },
    ];
    const picked = cases[Math.floor(Math.random() * cases.length)];

    const pat = {
      title: picked.title,
      asleep: false,
      incisions: 0,
      needIncisions: 2,
      diagnosed: false,
      pulse: 86,
      fever: picked.fever,
      bleed: picked.bleed,
      broken: picked.broken,
      infection: picked.infection,
      blurry: picked.blurry,
      log: 'Hasta ameliyata hazır! Önce Anesthetic ile uyut, sonra Scalpel ile kesi aç.',
      done: false,
    };

    const tools = [
      { id: ITEM_ID.SURG_ANESTHETIC, key: 'anesthetic', tip: 'Uyutur' },
      { id: ITEM_ID.SURG_SCALPEL, key: 'scalpel', tip: 'Kesi Açar' },
      { id: ITEM_ID.SURG_SPONGE, key: 'sponge', tip: 'Temizler' },
      { id: ITEM_ID.SURG_STITCHES, key: 'stitches', tip: 'Diker/Kapatır' },
      { id: ITEM_ID.SURG_ANTIBIOTICS, key: 'antibiotics', tip: 'Ateş/Enfeksiyon' },
      { id: ITEM_ID.SURG_ANTISEPTIC, key: 'antiseptic', tip: 'Mikrop Durdur' },
      { id: ITEM_ID.SURG_DEFIBRILLATOR, key: 'defib', tip: 'Nabız Kurtar' },
      { id: ITEM_ID.SURG_LAB_KIT, key: 'lab_kit', tip: 'Teşhis' },
      { id: ITEM_ID.SURG_SPLINT, key: 'splint', tip: 'Kırık Onar' },
    ];

    const useTool = (t) => {
      if (pat.done) return;
      if (!isMedBot && !game.mod.creativeMode) {
        if (game.inventory.getCount(t.id) <= 0) {
          pat.log = `Envanterde ${getItem(t.id).name} kalmadı! (Med-Bot ücretsiz pratik verir)`;
          render();
          return;
        }
        game.inventory.removeItem(t.id, 1);
        game.refreshInventoryUI();
      }

      if (t.key === 'anesthetic') {
        pat.asleep = true;
        pat.pulse = Math.max(45, pat.pulse - 8);
        pat.log = 'Hasta uyutuldu! Artık güvenle Scalpel kullanabilirsin.';
      } else if (t.key === 'sponge') {
        pat.blurry = false;
        pat.log = 'Görüş alanı temizlendi!';
      } else if (t.key === 'lab_kit') {
        pat.diagnosed = true;
        pat.log = `Teşhis tamamlandı: ${pat.title}!`;
      } else if (t.key === 'defib') {
        pat.pulse = 88;
        pat.log = 'Elektroşok başarılı! Nabız normale döndü (88 BPM).';
      } else if (t.key === 'antibiotics') {
        pat.fever = Math.max(36.8, Number((pat.fever - 1.5).toFixed(1)));
        pat.infection = Math.max(0, pat.infection - 1);
        pat.log = 'Antibiyotik verildi — ateş ve enfeksiyon düştü!';
      } else if (t.key === 'antiseptic') {
        pat.infection = Math.max(0, pat.infection - 1);
        pat.log = 'Antiseptik uygulandı — mikrop yayılımı durdu!';
      } else if (t.key === 'scalpel') {
        if (!pat.asleep) {
          pat.pulse -= 32;
          pat.bleed++;
          pat.log = 'Hasta uyanıkken kesi açtın! Nabız düştü, önce Anesthetic kullan!';
        } else {
          pat.incisions++;
          if (Math.random() < 0.45) pat.blurry = true;
          if (Math.random() < 0.35) pat.pulse = Math.max(25, pat.pulse - 22);
          pat.log = `Kesi açıldı (${pat.incisions}/${pat.needIncisions}). Sorunları tedavi edip Stitches ile kapat!`;
        }
      } else if (t.key === 'splint') {
        if (pat.incisions < 1) {
          pat.log = 'Kemiğe ulaşmak için önce Scalpel ile kesi açmalısın!';
        } else if (pat.broken > 0) {
          pat.broken--;
          pat.log = 'Kırık kemik başarıyla sabitlendi!';
        } else {
          pat.log = 'ℹ️ Kırık kemik kalmadı.';
        }
      } else if (t.key === 'stitches') {
        if (pat.bleed > 0) {
          pat.bleed--;
          pat.log = 'Kanama durduruldu!';
        } else if (pat.incisions > 0) {
          pat.incisions--;
          pat.log = pat.incisions === 0 ? 'Son kesi kapatıldı!' : `Kesi dikildi (kalan: ${pat.incisions}).`;
        }
      }

      // Başarısızlık veya Başarı Kontrolü
      if (pat.pulse <= 0) {
        pat.done = true;
        game.audio.playBurn();
        pat.log = 'Malpractice! Hastanın nabzı durdu. Tekrar dene!';
        game.chat.addSystem('Ameliyat başarısız oldu (Malpractice).', 'error');
      } else if (
        pat.incisions === 0 &&
        pat.broken === 0 &&
        pat.infection === 0 &&
        pat.bleed === 0 &&
        pat.fever <= 37.5 &&
        pat.asleep &&
        t.key === 'stitches'
      ) {
        pat.done = true;
        game.progression.stats.surgeriesWon = (game.progression.stats.surgeriesWon || 0) + 1;
        const wins = game.progression.stats.surgeriesWon;
        const lootPool = [
          ITEM_ID.SURG_STITCHES,
          ITEM_ID.CADUCEUS,
          ITEM_ID.SURG_NANO_THINGY,
        ];
        const roll = Math.random();
        const rewardId = roll < 0.14 ? ITEM_ID.SURG_NANO_THINGY : roll < 0.30 ? ITEM_ID.CADUCEUS : lootPool[Math.floor(Math.random() * 3)];
        game.inventory.addItem(rewardId, 1);
        game.grantXp(85, game.player.x, game.player.y - 16);
        game.audio.playLevelUp();

        let drNote = '';
        if (wins >= 10 && !game.mod.showDrTitle) {
          game.mod.showDrTitle = true;
          game.syncModUI();
        }
        game.refreshInventoryUI();
        game.saveAll();
        pat.log = `AMELİYAT BAŞARILI! Ödül: ${getItem(rewardId).name} (+85 XP). Toplam: ${wins}.${drNote}`;
        game.chat.addSystem(`Ameliyat Başarılı! Ödül: ${getItem(rewardId).name}${drNote}`, 'sb');
      }
      render();
    };

    const render = () => {
      this.ui.wrenchTitle.textContent = isMedBot ? 'Med-Bot (Ücretsiz Cerrahi Pratiği)' : 'Hospital Bed (Cerrahi Mini Oyunu)';
      this.ui.wrenchBody.innerHTML = '';

      const mon = document.createElement('div');
      mon.className = 'info-box' + (pat.blurry ? ' surg-blur' : '');
      mon.innerHTML = `
        <div style="display:flex;justify-content:space-between;margin-bottom:5px;">
          <b>Vaka: ${escapeHtml(pat.title)}</b>
          <b style="color:${pat.asleep ? '#4ade80' : '#facc15'};">${pat.asleep ? 'UYUYOR' : 'UYANIK'}</b>
        </div>
        <div class="surg-vitals-grid">
          <span>Nabız: <b style="color:${pat.pulse < 45 ? '#ef4444' : '#4ade80'};">${pat.pulse} BPM</b></span>
          <span>Ateş: <b style="color:${pat.fever > 37.5 ? '#f97316' : '#4ade80'};">${pat.fever}°C</b></span>
          <span>Kesik: <b>${pat.incisions}</b></span>
          <span>Kanama: <b style="color:${pat.bleed > 0 ? '#ef4444' : '#4ade80'};">${pat.bleed}</b></span>
          <span>Kırık: <b style="color:${pat.broken > 0 ? '#facc15' : '#4ade80'};">${pat.broken}</b></span>
          <span>Enfeksiyon: <b style="color:${pat.infection > 0 ? '#f43f5e' : '#4ade80'};">${pat.infection}</b></span>
        </div>
        <div style="margin-top:6px;padding-top:5px;border-top:1px solid #53616b;color:#dfe7eb;font-size:19px;">${escapeHtml(pat.log)}</div>
      `;
      this.ui.wrenchBody.appendChild(mon);

      const grid = document.createElement('div');
      grid.className = 'surg-tool-grid';
      for (const t of tools) {
        const cnt = isMedBot || game.mod.creativeMode ? '∞' : game.inventory.getCount(t.id);
        const btn = document.createElement('button');
        btn.className = 'surg-tool-btn';
        btn.disabled = pat.done || (!isMedBot && !game.mod.creativeMode && cnt <= 0);
        btn.appendChild(this._icon(t.id, 28));
        const nm = document.createElement('b');
        nm.textContent = getItem(t.id).name.replace('Surgical ', '');
        const sub = document.createElement('small');
        sub.textContent = `${t.tip} (${cnt})`;
        btn.append(nm, sub);
        btn.onclick = () => useTool(t);
        grid.appendChild(btn);
      }
      this.ui.wrenchBody.appendChild(grid);

      if (pat.done) {
        const again = document.createElement('button');
        again.className = 'gt-btn gt-btn-gold full-w';
        again.textContent = 'Yeni Hasta Al';
        again.onclick = () => this.openSurgeryModal(isMedBot);
        this.ui.wrenchBody.appendChild(again);
      }
    };

    render();
    this.ui._showModal(this.ui.wrenchModal);
  }

  // ==================== 5. AQUA SHOWCASE TANK (CANLI YÜZEN BALIK SERGİSİ) ====================
  openAquariumModal(idx) {
    this.stopTimers();
    const game = this.game;
    const world = game.world;
    if (!world.aquariums.has(idx)) world.aquariums.set(idx, { fishId: 0, weightLb: 0 });

    const render = () => {
      const aq = world.aquariums.get(idx);
      const curFish = aq.fishId ? getItem(aq.fishId) : null;
      this.ui.wrenchTitle.textContent = 'Aqua Showcase Tank (Canlı Akvaryum)';
      this.ui.wrenchBody.innerHTML = '';

      const box = document.createElement('div');
      box.className = 'info-box';
      box.innerHTML = curFish
        ? `İçindeki Balık: <b style="color:#38bdf8;">${escapeHtml(curFish.name)}</b>`
        : 'Akvaryum boş. Aşağıdan yakaladığın bir balığı koy, canlı yüzsün!';
      this.ui.wrenchBody.appendChild(box);

      if (curFish) {
        const take = document.createElement('button');
        take.className = 'gt-btn gt-btn-gold full-w';
        take.textContent = `${curFish.name} Balığını Geri Al`;
        take.onclick = () => {
          game.inventory.addItem(aq.fishId, 1);
          aq.fishId = 0;
          game.audio.playItemPickup();
          game.refreshInventoryUI();
          game.saveAll();
          render();
        };
        this.ui.wrenchBody.appendChild(take);
      }

      const list = document.createElement('div');
      list.className = 'machine-list';
      const fishes = game.inventory.items.filter((e) => getItem(e.itemId).isFish);
      if (fishes.length === 0) {
        list.innerHTML = '<div class="menu-subinfo">Envanterinde balık yok! Olta takıp Water bloğuna tıklayarak balık yakala.</div>';
      } else {
        for (const f of fishes) {
          const def = getItem(f.itemId);
          const row = document.createElement('div');
          row.className = 'machine-item-row';
          const left = document.createElement('div');
          left.className = 'machine-item-left';
          left.appendChild(this._icon(f.itemId, 24));
          const sp = document.createElement('span');
          sp.textContent = `${def.name} (${f.count})`;
          left.appendChild(sp);
          const putBtn = document.createElement('button');
          putBtn.className = 'gt-btn gt-btn-sm gt-btn-cyan';
          putBtn.textContent = 'Akvaryuma Koy';
          putBtn.onclick = () => {
            if (aq.fishId) game.inventory.addItem(aq.fishId, 1);
            game.inventory.removeItem(f.itemId, 1);
            aq.fishId = f.itemId;
            game.audio.playPlace();
            game.refreshInventoryUI();
            game.saveAll();
            render();
          };
          row.append(left, putBtn);
          list.appendChild(row);
        }
      }
      this.ui.wrenchBody.appendChild(list);
    };

    render();
    this.ui._showModal(this.ui.wrenchModal);
  }

  // ==================== 6. BALIKÇILIK REFLEKS ÇEKME MİNİ OYUNU ====================
  openFishingMiniGame(isGoldenRod = false) {
    if (window.FLIXTOPIA_KAPALI) {
      this.game.chat.addSystem('Bu özellik şimdilik kapalı.', 'error');
      return;
    }
    this.stopTimers();
    const game = this.game;

    // En yüksek mevcut yemi bul ve tüket (yem yoksa uyarı ver)
    const baitOrder = [ITEM_ID.BAIT_GLOW, ITEM_ID.BAIT_SHINY, ITEM_ID.BAIT_WORM];
    let usedBaitId = 0;
    for (const bid of baitOrder) {
      if (game.inventory.getCount(bid) > 0) {
        usedBaitId = bid;
        break;
      }
    }
    if (!usedBaitId && !game.mod.creativeMode) {
      game.chat.addSystem('Balık tutmak için yem gerekli (Wiggly Worm / Shiny Lure / Uranium Lure)! Tackle Box veya Store\'dan al.', 'error');
      return;
    }
    if (usedBaitId && !game.mod.creativeMode) {
      game.inventory.removeItem(usedBaitId, 1);
      game.refreshInventoryUI();
    }
    const baitTier = usedBaitId ? getItem(usedBaitId).baitTier || 1 : 2;

    let pos = 10;
    let dir = 1;
    let finished = false;
    const speed = 3.2;

    this.ui.wrenchTitle.textContent = isGoldenRod ? 'Golden Fishing Rod — Balık Geldi!' : 'Balıkçılık — Refleks Çekme Barı!';
    this.ui.wrenchBody.innerHTML = `
      <div class="info-box" style="text-align:center;">
        <div style="font-size:22px;color:#ef4444;">SU SIÇRADI — BALIK TAKILDI!</div>
        <div style="font-size:19px;color:#c8d1d6;margin-top:3px;">İmleç yeşil bölgeye gelince <b>ÇEK!</b> butonuna bas.</div>
        <div class="fish-bar-track">
          <div class="fish-green-zone"></div>
          <div id="fish-cursor" class="fish-cursor" style="left:10%;"></div>
        </div>
        <div id="fish-result-line" style="margin-top:8px;font-size:19px;color:#ffd76a;"></div>
      </div>
      <button id="fish-btn-reel" class="gt-btn gt-btn-gold full-w">ŞİMDİ ÇEK!</button>
    `;
    this.ui._showModal(this.ui.wrenchModal);

    this._activeInterval = setInterval(() => {
      pos += dir * speed;
      if (pos >= 96) { pos = 96; dir = -1; }
      if (pos <= 4) { pos = 4; dir = 1; }
      const cur = document.getElementById('fish-cursor');
      if (cur) cur.style.left = `${pos}%`;
    }, 24);

    document.getElementById('fish-btn-reel').onclick = () => {
      if (finished) {
        this.ui.closeModal(this.ui.wrenchModal);
        return;
      }
      finished = true;
      this.stopTimers();
      const resEl = document.getElementById('fish-result-line');
      const btn = document.getElementById('fish-btn-reel');

      if (pos >= 36 && pos <= 64) {
        // Nadir balık olasılığı: Olta + Yem + Sushi Buff
        const sushiMult = game.buffs ? game.buffs.getMaxBonus('fishLuck', 1) : 1;
        const luckScore = (isGoldenRod ? 2.0 : 1.0) * baitTier * sushiMult * Math.random();
        let fishId = ITEM_ID.FISH_BASS;
        if (luckScore > 3.2) fishId = ITEM_ID.FISH_ORCA;
        else if (luckScore > 2.2) fishId = ITEM_ID.FISH_GOLDEN_KOI;
        else if (luckScore > 1.35) fishId = ITEM_ID.FISH_TUNA;
        else if (luckScore > 0.75) fishId = ITEM_ID.FISH_CATFISH;

        const fDef = getItem(fishId);
        const [minW, maxW] = fDef.fishWeight || [10, 40];
        const weight = Math.round(minW + Math.random() * (maxW - minW));
        const prevBest = game.progression.stats.bestFishLb || 0;
        const isRecord = weight > prevBest;
        if (isRecord) game.progression.stats.bestFishLb = weight;

        game.inventory.addItem(fishId, 1);
        const pc = game.player.getCenter();
        game.particles.spawnSpliceSparkles(pc.x, pc.y - 10);
        game.audio.playLevelUp();
        game.grantXp(fishId === ITEM_ID.FISH_ORCA ? 120 : fishId === ITEM_ID.FISH_GOLDEN_KOI ? 80 : 35, pc.x, pc.y - 18);
        game.refreshInventoryUI();
        game.saveAll();

        resEl.style.color = '#4ade80';
        resEl.textContent = `YAKALANDI: ${fDef.name} (${weight} lb)${isRecord ? ' — YENİ REKOR!' : ''}`;
        btn.textContent = 'Tamam';
        game.chat.addSystem(`${fDef.name} (${weight} lb) yakaladın!${isRecord ? ' (YENİ BALIK REKORU!)' : ''}`, 'sb');
      } else {
        game.audio.playPunch(true);
        resEl.style.color = '#f87171';
        resEl.textContent = 'Balık oltadan kaçtı! Yeşil bölgede basmalısın.';
        btn.textContent = 'Kapat';
      }
    };
  }

  // ==================== 7. ANİMASYONLU GACHA / FESTİVAL KUTUSU AÇILIŞI ====================
  openGachaCrateModal(kind = 'mega_mystery') {
    this.stopTimers();
    const game = this.game;
    const isFestival = kind === 'festival_chest';
    const pool = isFestival ? GACHA_DROPS.festival_chest : GACHA_DROPS.mega_mystery;
    const winner = pool[Math.floor(Math.random() * pool.length)];
    const qty = winner.minCount
      ? winner.minCount + Math.floor(Math.random() * (winner.maxCount - winner.minCount + 1))
      : winner.count || 1;
    const bonusGems = isFestival ? 1000 + Math.floor(Math.random() * 4001) : 0;

    this.ui.wrenchTitle.textContent = isFestival ? 'Grand Festival Chest Açılıyor!' : 'Mega Mystery Crate Açılıyor!';
    this.ui.wrenchBody.innerHTML = `
      <div class="gacha-stage">
        <div id="gacha-tier-tag" class="gacha-tier-tag">KUTU DÖNÜYOR...</div>
        <div id="gacha-icon-slot" class="gacha-icon-slot"></div>
        <div id="gacha-item-name" class="gacha-item-name">???</div>
        <div id="gacha-sub-text" class="gacha-sub-text">Şansın belirleniyor...</div>
      </div>
      <button id="gacha-btn-ok" class="gt-btn gt-btn-gold full-w hidden">Ödülü Al &amp; Kapat</button>
    `;
    this.ui._showModal(this.ui.wrenchModal);

    const slotEl = document.getElementById('gacha-icon-slot');
    const nameEl = document.getElementById('gacha-item-name');
    const tierEl = document.getElementById('gacha-tier-tag');
    const subEl = document.getElementById('gacha-sub-text');
    const okBtn = document.getElementById('gacha-btn-ok');

    let step = 0;
    const totalSteps = 18;
    const runTick = () => {
      const pick = step < totalSteps ? pool[step % pool.length] : winner;
      const def = getItem(pick.itemId);
      slotEl.innerHTML = '';
      slotEl.appendChild(this._icon(pick.itemId, 64));
      nameEl.textContent = step < totalSteps ? def.name : `${qty > 1 ? `${qty}× ` : ''}${def.name}`;

      if (step < totalSteps) {
        game.audio.playDiceRoll();
        step++;
        const delay = 55 + step * 11;
        this._activeInterval = setTimeout(runTick, delay);
      } else {
        this._activeInterval = null;
        slotEl.classList.add('gacha-won');
        tierEl.textContent = `${winner.tier || 'EFSANEVİ'} ÖDÜL! `;
        tierEl.style.color = '#fde047';
        subEl.textContent = bonusGems > 0
          ? `Envanterine eklendi + ${bonusGems.toLocaleString('tr-TR')} Bonus Gem!`
          : 'Envanterine eklendi!';

        game.inventory.addItem(winner.itemId, qty);
        if (bonusGems > 0) game.addGems(bonusGems);
        const pc = game.player.getCenter();
        game.particles.spawnDiamondBurst(pc.x, pc.y, isFestival ? '#ef4444' : '#a855f7');
        game.particles.spawnSpliceSparkles(pc.x, pc.y - 10);
        game.audio.playLevelUp();
        game.refreshInventoryUI();
        game.saveAll();

        const msg = bonusGems > 0
          ? `Grand Festival Chest: ${qty}× ${def.name} + ${bonusGems.toLocaleString('tr-TR')} Gem!`
          : `Mega Mystery Crate: ${qty}× ${def.name} (${winner.tier})!`;
        game.chat.addSystem(msg, 'sb');

        okBtn.classList.remove('hidden');
        okBtn.onclick = () => this.ui.closeModal(this.ui.wrenchModal);
      }
    };

    runTick();
  }
}
