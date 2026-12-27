// hakanastily.com ortak dosyası: tema, FlixCoin, hesap, sohbet, cam görünüm. Bütün sayfalar bunu kullanır.
// Hesap sunucusu: GitHub'daki api/hesap.mjs dosyası (Vercel çalıştırır). Buraya dokunmana gerek yok.
const FLIX_API = '/api/hesap?p=';

(() => {
  const W = window, D = document, R = D.documentElement, id = x => D.getElementById(x), api = (W.FLIX_API_TEST || FLIX_API).replace(/\/+$/, '');
  const get = (k, d) => { try { const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } }, set = (k, v) => { try { v === null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  const esc = t => String(t ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])), calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches, nf = n => Math.round(n).toLocaleString('tr-TR');
  const toast = t => (typeof showToast === 'function' ? showToast(t) : console.log(t)), snd = (...a) => { try { if (typeof SFX !== 'undefined') a.forEach(([f, d, v, w]) => SFX.tone(f, d, 'sine', v, w)); } catch (e) {} }, tap = () => snd([640, 0.04, 0.05, 0]);
  const fall = (el, kf, o) => (el && el.animate && !calm() ? el.animate(kf, o) : null), today = () => new Date(Date.now() + 108e5).toISOString().slice(0, 10);

  // ==================== STİL ====================
  const css = D.createElement('style'); css.textContent = `
  .fx-btn { position: relative; flex-shrink: 0; } .fx-btn[hidden] { display: none !important; }
  .fx-coin { display: inline-flex; align-items: center; gap: 7px; height: 36px; padding: 0 12px 0 5px; border-radius: 99px; border: 1px solid rgba(252, 211, 77, 0.38); background: linear-gradient(155deg, rgba(255, 255, 255, 0.13), rgba(252, 211, 77, 0.07) 60%), rgba(0, 0, 0, 0.35); box-shadow: inset 0 1px 1px rgba(255, 255, 255, 0.22); color: #fde68a; font-weight: 800; font-size: 0.82rem; line-height: 1; font-family: inherit; font-variant-numeric: tabular-nums; cursor: pointer; white-space: nowrap; transition: transform 0.35s cubic-bezier(0.3, 1.4, 0.45, 1), border-color 0.2s; flex-shrink: 0; } .fx-coin:hover { border-color: #fcd34d; transform: translateY(-1px); } .fx-coin:active { transform: scale(0.94); }
  .fxc { --s: 26px; position: relative; display: inline-block; width: var(--s); height: var(--s); flex-shrink: 0; vertical-align: middle; } .fxc svg { position: absolute; inset: 0; width: 100%; height: 100%; display: block; }
  .fxc.d3 canvas { position: absolute; inset: 0; width: 100%; height: 100%; display: block; }
  .fx-prof .d { position: absolute; right: -3px; bottom: -3px; display: grid; } .fx-prof .av { font-size: 1.02rem; line-height: 1; }
  .fx-ph { width: 100%; height: 100%; object-fit: cover; border-radius: 50%; display: block; pointer-events: none; } .fx-phs .fx-ph { width: 1.5em; height: 1.5em; display: inline-block; vertical-align: -0.4em; }
  .fx-id { display: inline-flex; align-items: center; vertical-align: middle; flex-shrink: 0; pointer-events: auto; } .fx-id[data-u] { cursor: pointer; } .fx-lv { font-style: normal; font-weight: 800; font-size: 0.66em; line-height: 1; padding: 0.28em 0.5em; margin-left: 0.4em; border-radius: 99px; color: #fff; background: hsl(var(--h) 62% 36%); border: 1px solid hsl(var(--h) 80% 68% / 0.65); font-variant-numeric: tabular-nums; } .fx-mu { font-style: normal; font-size: 0.8em; margin-left: 0.25em; }
  .chat-author, .p-name, .p-av, .seat .face { cursor: default; } :is(.seat, .p-card, .room-seat, .player-plate):has([data-u]) :is(.face, .who, .p-name, .p-av, .av), .chat-author:has([data-u]) { cursor: pointer; pointer-events: auto; }
  .fx-prof .av .fx-ph { width: 24px; height: 24px; } .room-seat .av .fx-ph { width: 30px; height: 30px; } .p-av .fx-ph { width: 26px; height: 26px; } .vvotes .fx-ph { width: 18px; height: 18px; } .hp b .fx-ph { width: 1.5em; height: 1.5em; margin: 0 auto; } .bigav > .fx-ph { width: 100%; height: 100%; }
  .fx-oda { display: flex; flex-direction: column; gap: 8px; } .fx-sec { display: grid; grid-template-columns: 1fr 1fr; gap: 4px; padding: 4px; border-radius: 14px; background: rgba(0, 0, 0, 0.28); border: 1px solid rgba(255, 255, 255, 0.1); } .fx-sec button { height: 34px; border: 0; border-radius: 10px; background: none; color: inherit; opacity: 0.65; font: 700 0.8rem/1 inherit; font-family: inherit; cursor: pointer; transition: background 0.25s, opacity 0.25s; } .fx-sec .on { background: rgba(255, 255, 255, 0.15); box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.2); opacity: 1; }
  .fx-yok { display: none !important; } .fx-kur { display: grid; grid-template-columns: 1fr 1fr; gap: 9px; } .fx-kur > .btn.btn { width: 100%; min-width: 0; min-height: 50px; margin: 0; padding: 10px 8px; font-size: 1rem; }
  .fx-odas { display: flex; flex-direction: column; gap: 10px; padding: 13px; border-radius: 18px; border: 1.5px solid color-mix(in srgb, var(--accent2, #c084fc) 55%, transparent); background: linear-gradient(160deg, color-mix(in srgb, var(--accent2, #c084fc) 20%, transparent), rgba(255, 255, 255, 0.03) 70%); box-shadow: 0 10px 30px rgba(0, 0, 0, 0.35), inset 0 1px 0 rgba(255, 255, 255, 0.16); } .fx-odas[hidden], .fx-oda [hidden] { display: none !important; }
  .fx-odas > span { display: flex; align-items: center; gap: 9px; font-size: 1rem; font-weight: 800; } .fx-odas > span::before { content: ''; width: 9px; height: 9px; border-radius: 50%; background: #64748b; } .fx-odas.var > span::before { background: #34d399; animation: fxNab 1.8s infinite; } .fx-odas > span b { margin-left: auto; min-width: 26px; padding: 3px 8px; border-radius: 99px; background: rgba(255, 255, 255, 0.14); font-size: 0.8rem; text-align: center; } @keyframes fxNab { 0% { box-shadow: 0 0 0 0 rgba(52, 211, 153, 0.6); } 70%, 100% { box-shadow: 0 0 0 9px rgba(52, 211, 153, 0); } } @media (prefers-reduced-motion: reduce) { .fx-odas.var > span::before { animation: none; } }
  .fx-odl { display: flex; flex-direction: column; gap: 7px; max-height: 236px; overflow-y: auto; } .fx-odl > small { opacity: 0.6; font-size: 0.84rem; padding: 2px 0; }
  .fx-od { display: grid; grid-template-columns: auto 1fr auto auto; align-items: center; gap: 2px 11px; min-height: 58px; padding: 8px 9px 8px 13px; border-radius: 14px; border: 1px solid rgba(255, 255, 255, 0.16); background: linear-gradient(155deg, rgba(255, 255, 255, 0.15), rgba(255, 255, 255, 0.05)); color: inherit; font-family: inherit; text-align: left; cursor: pointer; flex-shrink: 0; transition: background 0.2s, transform 0.2s, border-color 0.2s; } .fx-od:hover:not(:disabled) { background: rgba(255, 255, 255, 0.2); border-color: color-mix(in srgb, var(--accent2, #c084fc) 80%, transparent); transform: translateY(-1px); } .fx-od:disabled { opacity: 0.5; cursor: default; } .fx-od i { font-style: normal; font-size: 1.25rem; grid-row: span 2; } .fx-od b { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 0.98rem; } .fx-od small { grid-column: 2; grid-row: 2; font-size: 0.76rem; opacity: 0.75; } .fx-od em { grid-row: 1 / 3; grid-column: 3; font-style: normal; font-weight: 800; font-size: 0.95rem; font-variant-numeric: tabular-nums; } .fx-od u { grid-row: 1 / 3; grid-column: 4; text-decoration: none; padding: 9px 13px; border-radius: 11px; background: color-mix(in srgb, var(--accent2, #c084fc) 38%, rgba(0, 0, 0, 0.5)); color: #fff; font-weight: 800; font-size: 0.82rem; }
  #fxPwM { position: fixed; inset: 0; z-index: 9400; display: grid; place-items: center; padding: 18px; background: rgba(0, 0, 0, 0.5); color: #f3f4f6; } #fxPwM form { width: min(340px, 100%); display: flex; flex-direction: column; gap: 11px; padding: 20px; border-radius: 20px; border: 1px solid rgba(255, 255, 255, 0.2); background: linear-gradient(155deg, rgba(255, 255, 255, 0.15), rgba(255, 255, 255, 0.05)), rgba(18, 14, 28, 0.72); backdrop-filter: blur(16px); -webkit-backdrop-filter: blur(16px); box-shadow: 0 24px 60px rgba(0, 0, 0, 0.5); } #fxPwM h2 { margin: 0; font-size: 1.05rem; } #fxPwM p { margin: 0; min-height: 1.1em; font-size: 0.8rem; color: #fca5a5; } #fxPwM input { font-size: 16px; } #fxPwM .fx-two { margin: 0; }
  .fx-two { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin-top: 10px; } #fxAdm { font-size: 0.95rem; }
  .fx-tr { position: fixed; inset: 0; z-index: 9300; pointer-events: none; overflow: hidden; } .fx-tr.rn span { position: absolute; top: 0; will-change: transform; color: #fff; } .fx-tr .sp { position: absolute; transform-origin: 50% 40%; filter: drop-shadow(0 6px 9px rgba(0, 0, 0, 0.45)); } .fx-tr .sp svg { width: 100%; height: 100%; display: block; } .fx-off { position: fixed; inset: 0; z-index: 9350; background: #000; display: flex; flex-direction: column; gap: 9px; align-items: center; justify-content: center; text-align: center; padding: 24px; color: #e5e7eb; } .fx-off b { font-size: 1.15rem; } .fx-off span { color: #9ca3af; font-size: 0.85rem; font-variant-numeric: tabular-nums; }
  #fxAM { position: fixed; inset: 0; z-index: 9500; display: grid; grid-template-columns: minmax(0, 1fr); place-items: center; padding: 14px; background: rgba(0, 0, 0, 0.5); opacity: 0; visibility: hidden; transition: opacity 0.18s, visibility 0.18s; } #fxAM.open { opacity: 1; visibility: visible; } #fxAM > div { position: relative; width: 430px; max-width: 100%; max-height: calc(100dvh - 28px); overflow-y: auto; padding: 20px; border-radius: 24px; color: #fff; background: linear-gradient(155deg, rgba(255, 255, 255, 0.12), rgba(255, 255, 255, 0.03) 42%), rgba(var(--bg-rgb), 0.96); border: 1px solid rgba(255, 255, 255, 0.22); box-shadow: 0 30px 80px rgba(0, 0, 0, 0.65); transform: scale(0.88) translateY(14px); transition: transform 0.4s cubic-bezier(0.3, 1.35, 0.45, 1); } #fxAM.open > div { transform: none; } #fxAM h2 { margin: 0; font-size: 1.1rem; font-weight: 800; } #fxAM h3 { margin: 17px 0 8px; font-size: 0.82rem; font-weight: 700; color: #cbd5e1; } #fxAM p { color: #b6c0d0; font-size: 0.86rem; margin: 12px 0 0; } #fxAM .x { position: absolute; top: 14px; right: 14px; width: 30px; height: 30px; border: 0; border-radius: 50%; background: rgba(255, 255, 255, 0.1); color: #fff; cursor: pointer; }
  #fxAM .pp { display: flex; flex-wrap: wrap; gap: 6px; } #fxAM .pp > * { display: inline-flex; align-items: center; gap: 5px; min-height: 36px; padding: 0 13px; border-radius: 99px; border: 1px solid rgba(255, 255, 255, 0.16); background: rgba(255, 255, 255, 0.05); color: #dfe4ec; font-family: inherit; font-size: 0.8rem; font-weight: 600; cursor: pointer; } #fxAM .pp > .on { background: rgba(var(--accent-rgb), 0.6); border-color: var(--accent2); color: #fff; } #fxAM .pp input { width: 88px; border: 0; background: none; color: inherit; font: inherit; outline: none; -moz-appearance: textfield; } #fxAM .ac { display: grid; grid-template-columns: repeat(3, 1fr); gap: 7px; } #fxAM .ac .fx-b { flex-direction: column; gap: 4px; padding: 11px 4px; font-size: 0.76rem; } #fxAM .ac i { font-style: normal; font-size: 1.35rem; } #fxAM .st { width: 100%; margin-top: 8px; padding: 10px; } #fxAM form { display: flex; gap: 8px; align-items: stretch; } #fxAM textarea { flex: 1; min-width: 0; resize: none; font-family: inherit; } #fxAM form .fx-b { padding: 0 14px; } #fxAM a.fx-b { display: flex; justify-content: center; margin-top: 10px; padding: 10px; text-decoration: none; }
  #fxCard { position: fixed; inset: 0; z-index: 9600; display: grid; place-items: center; padding: 16px; background: rgba(0, 0, 0, 0.5); opacity: 0; visibility: hidden; transition: opacity 0.18s, visibility 0.18s; } #fxCard.open { opacity: 1; visibility: visible; } #fxCard > div { position: relative; width: 300px; max-width: 100%; padding: 20px; border-radius: 24px; color: #fff; background: linear-gradient(155deg, rgba(255, 255, 255, 0.13), rgba(255, 255, 255, 0.03) 42%), rgba(var(--bg-rgb), 0.95); border: 1px solid rgba(255, 255, 255, 0.22); box-shadow: 0 30px 80px rgba(0, 0, 0, 0.65), inset 0 1px 1px rgba(255, 255, 255, 0.3); transform: scale(0.86) translateY(14px); transition: transform 0.42s cubic-bezier(0.3, 1.4, 0.45, 1); } #fxCard.open > div { transform: none; }
  #fxCard .x, #fxActive .x { width: 28px; height: 28px; border: 0; border-radius: 50%; background: rgba(255, 255, 255, 0.1); color: #fff; font-size: 0.72rem; cursor: pointer; flex-shrink: 0; } #fxCard .x { position: absolute; top: 12px; right: 12px; } #fxCard .ld { padding: 34px 10px; text-align: center; color: #cbd5e1; } #fxCard .tp { display: flex; align-items: center; gap: 13px; padding-right: 26px; } #fxCard .pf { position: relative; width: 62px; height: 62px; display: grid; place-items: center; border-radius: 50%; font-size: 1.9rem; background: rgba(var(--accent-rgb), 0.3); border: 2px solid var(--accent2); flex-shrink: 0; } #fxCard .pf u { position: absolute; right: 1px; bottom: 1px; width: 14px; height: 14px; border-radius: 50%; background: #34d399; border: 3px solid rgb(var(--bg-rgb)); } #fxCard .tp b { display: flex; align-items: center; font-size: 1.12rem; overflow-wrap: anywhere; } #fxCard small { color: #b6c0d0; font-size: 0.75rem; } #fxCard p { margin: 13px 0 0; font-size: 0.85rem; line-height: 1.45; color: #e2e8f0; overflow-wrap: anywhere; }
  .lb { display: flex; justify-content: space-between; align-items: baseline; flex-wrap: wrap; margin-top: 15px; font-size: 0.84rem; } .lb > i { flex: 0 0 100%; height: 7px; margin-top: 6px; border-radius: 99px; background: rgba(255, 255, 255, 0.12); overflow: hidden; } .lb u { display: block; height: 100%; border-radius: 99px; background: linear-gradient(90deg, hsl(var(--h) 70% 48%), hsl(var(--h) 85% 68%)); transition: width 0.6s; } #fxCard .st { display: grid; grid-template-columns: repeat(3, 1fr); gap: 7px; margin: 15px 0 10px; text-align: center; } #fxCard .st div { padding: 9px 4px; border-radius: 13px; background: rgba(255, 255, 255, 0.06); } #fxCard .st :is(b, small) { display: block; } #fxCard .fv { display: block; margin-bottom: 10px; } #fxCard a.fx-b { display: flex; justify-content: center; padding: 11px; margin-top: 4px; text-decoration: none; }
  .fx-up { position: fixed; inset: 0; z-index: 9400; display: grid; place-items: center; pointer-events: none; } .fx-up div { display: grid; place-items: center; gap: 2px; width: 190px; height: 190px; align-content: center; border-radius: 50%; color: #fff; background: radial-gradient(circle at 35% 28%, hsl(var(--h) 75% 58%), hsl(var(--h) 65% 24%)); border: 4px solid hsl(var(--h) 90% 76%); box-shadow: 0 0 70px hsl(var(--h) 80% 55% / 0.6); } .fx-up b { font-size: 4rem; font-weight: 900; line-height: 1; } .fx-up small { font-weight: 700; } .fx-up span { color: #fde68a; font-weight: 800; font-size: 0.85rem; }
  #fxActive { position: fixed; right: 16px; bottom: 16px; z-index: 390; width: 290px; max-width: calc(100vw - 24px); border-radius: 20px; color: #fff; background: linear-gradient(155deg, rgba(255, 255, 255, 0.12), rgba(255, 255, 255, 0.03) 42%), rgba(var(--bg-rgb), 0.94); border: 1px solid rgba(255, 255, 255, 0.2); box-shadow: 0 22px 55px rgba(0, 0, 0, 0.6), inset 0 1px 1px rgba(255, 255, 255, 0.28); overflow: hidden; } #fxActive .hd { display: flex; align-items: center; justify-content: space-between; width: 100%; padding: 12px 15px; border: 0; background: none; color: inherit; font-family: inherit; font-size: 0.84rem; cursor: pointer; } #fxActive .hd i { font-style: normal; font-weight: 800; font-size: 0.72rem; padding: 2px 8px; border-radius: 99px; background: rgba(var(--accent-rgb), 0.7); } #fxActive .ls { display: grid; gap: 6px; padding: 0 10px 10px; } #fxActive .it { display: flex; align-items: center; gap: 8px; padding: 9px 9px 9px 12px; border-radius: 14px; background: rgba(255, 255, 255, 0.06); } #fxActive .it > div { flex: 1; min-width: 0; } #fxActive .it :is(b, small) { display: block; font-size: 0.83rem; } #fxActive .it small { color: #b6c0d0; font-size: 0.72rem; } #fxActive .fx-b { padding: 7px 14px; font-size: 0.76rem; } #fxActive.min { width: auto; } #fxActive.min .ls { display: none; } #fxActive.min .hd { gap: 10px; }
  .fxw { display: grid; gap: 14px; } .fxw .tw:empty { display: none; } .fxw :is(.wr, .po) { padding: 16px; border-radius: 22px; background: linear-gradient(155deg, rgba(255, 255, 255, 0.09), rgba(255, 255, 255, 0.025) 45%), rgba(var(--bg-rgb), 0.72); border: 1px solid rgba(255, 255, 255, 0.13); } .fxw .ls { display: grid; gap: 14px; } .fxw form.wr { display: flex; gap: 12px; } .fxw form.wr > div { flex: 1; min-width: 0; } .fxw textarea { width: 100%; min-height: 62px; resize: none; font-family: inherit; font-size: 0.93rem; line-height: 1.45; } .fxw .gs { display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap; } .fxw .gs p { margin: 0; color: #d5dbe6; font-size: 0.88rem; } .fxw .gs a { padding: 10px 16px; text-decoration: none; display: inline-flex; } .fxw .br { display: flex; justify-content: space-between; margin-top: 9px; } .fxw .br .fx-b { padding: 9px 15px; } .fxw .pv { position: relative; margin-top: 9px; width: max-content; max-width: 100%; } .fxw .pv[hidden] { display: none; } .fxw .pv img { display: block; max-height: 190px; max-width: 100%; border-radius: 14px; } .fxw .pv button { position: absolute; top: 7px; right: 7px; width: 28px; height: 28px; border: 0; border-radius: 50%; background: rgba(0, 0, 0, 0.72); color: #fff; cursor: pointer; }
  .fxw .av { width: 42px; height: 42px; padding: 0; display: grid; place-items: center; flex-shrink: 0; border-radius: 50%; border: 1px solid rgba(255, 255, 255, 0.2); background: rgba(var(--accent-rgb), 0.28); font-size: 1.25rem; cursor: pointer; overflow: hidden; } .fxw header { display: flex; align-items: center; gap: 11px; } .fxw .nm { flex: 1; min-width: 0; display: flex; flex-wrap: wrap; align-items: center; font-weight: 800; font-size: 0.93rem; color: #fff; } .fxw .nm [data-u] { cursor: pointer; } .fxw .nm small { flex: 0 0 100%; color: #9aa6b8; font-weight: 500; font-size: 0.74rem; } .fxw .dl { border: 0; background: none; color: #9aa6b8; font-family: inherit; font-size: 0.76rem; cursor: pointer; padding: 6px 8px; border-radius: 9px; } .fxw .dl:hover { color: #fda4af; background: rgba(255, 255, 255, 0.06); } .fxw .po > p { margin: 11px 0 0; font-size: 0.95rem; line-height: 1.5; color: #eef1f6; white-space: pre-wrap; overflow-wrap: anywhere; } .fxw img.ph { display: block; width: 100%; max-height: 540px; object-fit: cover; margin-top: 12px; border-radius: 16px; cursor: zoom-in; background: rgba(255, 255, 255, 0.05); }
  .fxw footer { display: flex; gap: 6px; margin: 10px 0 -5px -8px; } .fxw footer button { display: inline-flex; align-items: center; gap: 7px; min-width: 44px; height: 36px; padding: 0 11px; border: 0; border-radius: 99px; background: none; color: #b6c0d0; font-family: inherit; font-size: 0.83rem; font-weight: 700; cursor: pointer; } .fxw footer button:hover { background: rgba(255, 255, 255, 0.07); color: #fff; } .fxw footer svg { width: 20px; height: 20px; fill: none; stroke: currentColor; stroke-width: 1.8; stroke-linejoin: round; } .fxw .lk.on { color: #fb7185; } .fxw .lk.on svg { fill: currentColor; } .fxw .cs { margin-top: 12px; padding-top: 12px; border-top: 1px solid rgba(255, 255, 255, 0.09); display: grid; gap: 12px; } .fxw .cs[hidden] { display: none; } .fxw .cc { display: grid; grid-template-columns: 32px 1fr auto; gap: 0 10px; align-items: center; } .fxw .cc .av { width: 32px; height: 32px; font-size: 1rem; } .fxw .cc p { grid-column: 2 / 4; margin: 3px 0 0; font-size: 0.87rem; line-height: 1.45; color: #dfe4ec; overflow-wrap: anywhere; } .fxw .cf { display: flex; gap: 8px; } .fxw .cf input { flex: 1; min-width: 0; } .fxw .cf .fx-b { padding: 9px 14px; } .fxw .em { text-align: center; color: #aeb8c8; font-size: 0.88rem; padding: 22px 10px; margin: 0; } .fxw .mr { justify-self: center; padding: 10px 20px; } .fxz { position: fixed; inset: 0; z-index: 9700; display: grid; place-items: center; padding: 20px; background: rgba(0, 0, 0, 0.88); cursor: zoom-out; } .fxz img { max-width: 100%; max-height: calc(100dvh - 40px); border-radius: 14px; }
  #fxBan { position: fixed; inset: 0; z-index: 99999; display: grid; place-items: center; padding: 24px; text-align: center; color: #fff; background: #08080b; } #fxBan i { font-style: normal; font-size: 3rem; } #fxBan h2 { margin: 12px 0 6px; font-size: 1.4rem; font-weight: 800; } #fxBan p { color: #a8b3c5; font-size: 0.9rem; max-width: 330px; } #fxFeed svg { width: 18px; height: 18px; fill: none; stroke: currentColor; stroke-width: 1.8; stroke-linecap: round; stroke-linejoin: round; }
  .fx-say { position: fixed; top: 74px; left: 50%; transform: translateX(-50%); z-index: 99980; display: flex; align-items: center; gap: 13px; width: max-content; max-width: min(520px, calc(100vw - 24px)); padding: 13px 15px; border-radius: 18px; color: #fff; background: rgba(var(--bg-rgb), 0.9); border: 1px solid rgba(var(--accent2-rgb), 0.55); box-shadow: 0 20px 50px rgba(0, 0, 0, 0.55); } .fx-say i { font-style: normal; font-size: 1.5rem; } .fx-say small { display: block; color: #cbd5e1; font-size: 0.72rem; } .fx-say b { font-size: 0.95rem; line-height: 1.35; overflow-wrap: anywhere; } .fx-say button { flex-shrink: 0; width: 30px; height: 30px; border: 0; border-radius: 50%; background: rgba(255, 255, 255, 0.1); color: #fff; cursor: pointer; }
  .fx-st { position: absolute; top: 12px; left: 12px; display: inline-flex; align-items: center; gap: 6px; padding: 3px 10px; border-radius: 99px; font-family: inherit; font-size: 10px; font-weight: 800; letter-spacing: 0.05em; text-transform: uppercase; color: #6ee7b7; background: rgba(16, 185, 129, 0.2); border: 1px solid rgba(52, 211, 153, 0.35); z-index: 2; } .fx-st.no { color: #cbd5e1; background: rgba(100, 116, 139, 0.28); border-color: rgba(203, 213, 225, 0.3); } .fx-st.sw { cursor: pointer; padding: 5px 11px 5px 6px; } .fx-st.sw i { position: relative; width: 24px; height: 14px; border-radius: 99px; background: rgba(16, 185, 129, 0.75); } .fx-st.sw i::after { content: ''; position: absolute; top: 2px; left: 12px; width: 10px; height: 10px; border-radius: 50%; background: #fff; transition: left 0.2s; } .fx-st.no.sw i { background: rgba(100, 116, 139, 0.8); } .fx-st.no.sw i::after { left: 2px; }
  .fx-no .h-36 > :not(.fx-st) { filter: grayscale(1); opacity: 0.45; } a[aria-disabled] { filter: grayscale(1); opacity: 0.5; cursor: not-allowed; } #fxClosed { position: fixed; inset: 0; z-index: 9000; display: grid; place-items: center; padding: 20px; background: rgba(0, 0, 0, 0.72); backdrop-filter: blur(9px); } #fxClosed > div { padding: 30px 34px; border-radius: 24px; text-align: center; color: #fff; background: rgba(var(--bg-rgb), 0.9); border: 1px solid rgba(255, 255, 255, 0.2); } #fxClosed i { font-style: normal; font-size: 2.4rem; } #fxClosed h2 { margin: 10px 0 18px; font-size: 1.25rem; font-weight: 800; } #fxClosed .fx-b { display: inline-flex; padding: 11px 20px; }
  .fxt { display: inline-block; width: 1.05em; height: 1.05em; vertical-align: -0.16em; margin-left: 0.22em; flex-shrink: 0; } .fx-prof .fxt { width: 15px; height: 15px; margin: 0; }
  .fx-more { display: contents; } .fx-morebtn { display: none !important; }
  .fx-pop, .fx-glass { background: linear-gradient(155deg, rgba(255, 255, 255, 0.13), rgba(255, 255, 255, 0.03) 32%, rgba(var(--accent-rgb), 0.1) 100%), rgba(var(--bg-rgb), 0.66); backdrop-filter: blur(24px) saturate(175%) brightness(0.8); -webkit-backdrop-filter: blur(24px) saturate(175%) brightness(0.8); border: 1px solid rgba(255, 255, 255, 0.2); box-shadow: 0 26px 70px rgba(0, 0, 0, 0.6), 0 0 50px -20px rgba(var(--accent2-rgb), 0.45), inset 0 1px 1px rgba(255, 255, 255, 0.35), inset 0 -14px 30px -18px rgba(var(--accent2-rgb), 0.45); }
  .fx-pop { position: fixed; z-index: 400; border-radius: 20px; color: #f8fafc; font-size: 0.82rem; visibility: hidden; opacity: 0; transform: translateY(-6px) scale(0.78); transform-origin: var(--ox, 80%) var(--oy, -10px); transition: opacity 0.15s, transform 0.18s ease-in, visibility 0.18s; } .fx-pop.open { visibility: visible; opacity: 1; transform: none; transition: opacity 0.16s, transform 0.5s cubic-bezier(0.3, 1.35, 0.45, 1), visibility 0s; } .fx-pop button, .fx-pop input, .fx-pop a { font-family: inherit; }
  .fx-b { display: flex; align-items: center; justify-content: center; gap: 7px; padding: 10px 14px; border-radius: 12px; border: 1px solid rgba(255, 255, 255, 0.16); background: rgba(255, 255, 255, 0.07); color: #fff; font-weight: 700; font-size: 0.82rem; line-height: 1.1; font-family: inherit; cursor: pointer; text-decoration: none; transition: transform 0.35s cubic-bezier(0.3, 1.4, 0.45, 1), background 0.2s, opacity 0.2s; } .fx-b:hover:not(:disabled) { background: rgba(255, 255, 255, 0.14); } .fx-b:active:not(:disabled) { transform: scale(0.95); } .fx-b:disabled { opacity: 0.45; cursor: default; } .fx-b.p { border-color: transparent; background: linear-gradient(135deg, var(--accent), var(--fill2, var(--accent2))); color: var(--on-accent, #fff); }
  #fxCoinPop { width: 292px; padding: 18px; text-align: center; } #fxCoinPop .big { font-size: 2rem; font-weight: 900; color: #fde68a; line-height: 1.1; } #fxCoinPop small { color: #cbd5e1; } #fxCoinPop .stage { height: 126px; display: grid; place-items: center; touch-action: none; cursor: grab; } #fxCoinPop .stage .fxc { --s: 98px; } .fx-seg { display: grid; grid-template-columns: 1fr 1fr; gap: 4px; padding: 4px; margin: 10px 0; border-radius: 12px; background: rgba(0, 0, 0, 0.32); } .fx-seg button { padding: 7px; border: 0; border-radius: 9px; background: none; color: #cbd5e1; font-weight: 700; font-size: 0.78rem; cursor: pointer; } .fx-seg button.on { background: rgba(var(--accent-rgb), 0.5); color: #fff; } #fxCoinPop .fx-b { width: 100%; margin-top: 7px; } #fxCoinPop p { margin: 9px 0 2px; font-size: 0.74rem; line-height: 1.45; color: #cbd5e1; }
  .fx-fly { position: fixed; left: 0; top: 0; z-index: 500; pointer-events: none; } .fx-win { position: fixed; left: 50%; top: 84px; z-index: 499; translate: -50% 0; display: flex; align-items: center; gap: 9px; padding: 9px 18px 9px 10px; border-radius: 99px; color: #fde68a; font-weight: 900; font-size: 1.05rem; pointer-events: none; }
  .tok i { width: 16px !important; height: 16px !important; border: 0 !important; border-radius: 50% !important; background: radial-gradient(circle, #3a2404 0 34%, #ffe48a 36% 42%, transparent 44%), linear-gradient(135deg, #fff3b8, #f6c445 45%, #a86a08) !important; box-shadow: none !important; } .tok i::before, .tok i::after { display: none !important; }
  /* tema penceresi */
  .fx-th { margin: 12px 0 2px; } .fx-th h4 { margin: 0 0 7px; font-size: 0.76rem; font-weight: 700; color: #cbd5e1; } .fx-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; max-height: 218px; overflow-y: auto; } .fx-t { position: relative; display: flex; align-items: center; gap: 7px; min-width: 0; padding: 7px 8px; border-radius: 11px; border: 1px solid rgba(255, 255, 255, 0.12); background: rgba(255, 255, 255, 0.05); color: #fff; font-weight: 600; font-size: 0.74rem; line-height: 1.15; font-family: inherit; text-align: left; cursor: pointer; transition: transform 0.35s cubic-bezier(0.3, 1.4, 0.45, 1), border-color 0.2s, background 0.2s; } .fx-t:hover { border-color: rgba(255, 255, 255, 0.4); transform: translateY(-1px); } .fx-t.on { border-color: var(--accent2); background: rgba(var(--accent-rgb), 0.3); } .fx-t span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; } .fx-t i { width: 22px; height: 22px; flex-shrink: 0; border-radius: 50%; border: 2px solid rgba(255, 255, 255, 0.35); } .fx-t em { margin-left: auto; font-style: normal; padding: 3px 5px; border-radius: 6px; color: #fda4af; } .fx-t em:hover { background: rgba(244, 63, 94, 0.3); }
  .fx-add { display: flex; gap: 6px; margin-top: 8px; } .fx-add input, .fx-in { flex: 1; min-width: 0; padding: 9px 11px; border-radius: 11px; border: 1px solid rgba(255, 255, 255, 0.16); background: rgba(0, 0, 0, 0.35); color: #fff; font-weight: 600; font-size: 0.8rem; line-height: 1.2; font-family: inherit; outline: none; } .fx-add input:focus, .fx-in:focus { border-color: var(--accent2); } .fx-add .fx-b { padding: 8px 11px; font-size: 0.76rem; } #themePopover { max-height: calc(100dvh - 84px); overflow-y: auto; }
  /* sohbet: hazır mesajlar ve kime seçimi */
  .fx-quick { display: flex; gap: 5px; flex-shrink: 0; overflow-x: auto; scrollbar-width: none; padding: 1px; } .fx-quick::-webkit-scrollbar { display: none; } .fx-quick button { flex-shrink: 0; padding: 6px 11px; border-radius: 99px; border: 1px solid rgba(var(--accent2-rgb), 0.35); background: rgba(var(--accent-rgb), 0.2); color: #fff; font-weight: 600; font-size: 0.72rem; line-height: 1.1; font-family: inherit; white-space: nowrap; cursor: pointer; transition: transform 0.35s cubic-bezier(0.3, 1.4, 0.45, 1), background 0.2s; } .fx-quick button:hover { background: rgba(var(--accent-rgb), 0.5); } .fx-quick button:active { transform: scale(0.92); } .fx-quick .ed { padding: 6px 9px; border-color: rgba(255, 255, 255, 0.2); background: rgba(255, 255, 255, 0.07); position: sticky; left: 0; z-index: 1; backdrop-filter: blur(8px); }
  .chat-to { display: flex; align-items: center; gap: 7px; flex-shrink: 0; font-size: 0.72rem; color: #cbd5e1; } .chat-to[hidden] { display: none; } .chat-to select.fx-hid { position: absolute; width: 1px; height: 1px; opacity: 0; pointer-events: none; } .fx-dd { flex: 1; min-width: 0; display: flex; align-items: center; gap: 7px; padding: 8px 11px; border-radius: 12px; border: 1px solid rgba(255, 255, 255, 0.18); background: linear-gradient(155deg, rgba(255, 255, 255, 0.1), rgba(255, 255, 255, 0.03)), rgba(var(--bg-rgb), 0.6); color: #fff; font-weight: 700; font-size: 0.76rem; line-height: 1.15; font-family: inherit; text-align: left; cursor: pointer; } .fx-dd span { flex: 1; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; } .fx-dd::after { content: ''; width: 7px; height: 7px; margin: -4px 2px 0 0; border: solid currentColor; border-width: 0 2px 2px 0; transform: rotate(45deg); transition: transform 0.25s; } .fx-dd[aria-expanded=true]::after { transform: rotate(-135deg); margin-top: 3px; } .fx-dd.priv { border-color: #fcd34d; color: #fde68a; }
  #fxDD { padding: 6px; border-radius: 15px; max-height: 252px; overflow-y: auto; --oy: 100%; --ox: 50%; } #fxDD button { display: flex; width: 100%; align-items: center; gap: 8px; padding: 9px 11px; border: 0; border-radius: 10px; background: none; color: #fff; font-weight: 700; font-size: 0.8rem; text-align: left; cursor: pointer; } #fxDD button:hover, #fxDD button:focus-visible { background: rgba(var(--accent-rgb), 0.5); outline: none; } #fxDD button.on { background: rgba(255, 255, 255, 0.12); }
  #fxQM { left: 50%; top: 50%; margin: 0; translate: -50% -50%; width: min(360px, calc(100vw - 24px)); max-height: calc(100dvh - 40px); overflow-y: auto; padding: 18px; --oy: 50%; --ox: 50%; } #fxQM h3 { margin: 0 0 4px; font-size: 1.05rem; font-weight: 800; } #fxQM p { margin: 0 0 12px; font-size: 0.76rem; color: #cbd5e1; } #fxQM .r { display: flex; gap: 6px; margin-bottom: 6px; } #fxQM .r .fx-b { padding: 8px 11px; } .fx-veil { position: fixed; inset: 0; z-index: 399; background: rgba(0, 0, 0, 0.45); opacity: 0; visibility: hidden; transition: opacity 0.2s, visibility 0.2s; } .fx-veil.open { opacity: 1; visibility: visible; }
  /* açık renkli vurgu (siyah beyaz gibi): dolu düğmelerde yazı koyu */
  .fx-light :is(.btn-primary, .theme-btn-primary, .seat-sit, .btn-primary:hover:not(:disabled), .fx-b.p, .fx-prof.fx-login, .u3seg .on, .filter-pill.active, .fx-nav-a.on, .fxw-f.on, .fx-sb.go, .wx-tabs button.active, .pop-tab.active) { background: linear-gradient(135deg, var(--accent), var(--fill2)) !important; color: var(--on-accent, #0b0b0e) !important; text-shadow: none !important; border-color: transparent !important; }
  .fx-light :is(.unread-badge, .nav-dot-badge, .seat .badge, .theme-live-badge) { color: var(--on-accent, #0b0b0e) !important; }
  .fx-light :is(.wx-switch.on, .toggle-switch.on, .rack-switch.on .sw-track)::after { background: var(--on-accent, #0b0b0e) !important; }
  .fx-light .btn-primary small, .fx-light .theme-btn-primary i { color: inherit !important; }
  .fx-mono { --muted: #a3a3a3; } .fx-mono :is(.blob, .orb) { opacity: 0.14; }
  /* etiketli üst çubuk düğmeleri (Oturum aç, Akış, Tema) */
  .fx-pill { width: auto !important; min-width: 36px; height: 36px; padding: 0 11px !important; gap: 6px; border-radius: 99px !important; display: inline-flex !important; align-items: center; justify-content: center; font-size: 0.78rem; font-weight: 700; white-space: nowrap; text-decoration: none; }
  .fx-lbl { font-size: 0.76rem; font-weight: 700; line-height: 1; white-space: nowrap; }
  .fx-prof.fx-login { background: var(--accent) !important; color: var(--on-accent, #0b0b0e) !important; border-color: transparent !important; box-shadow: 0 4px 16px rgba(0, 0, 0, 0.35); }
  .fx-prof.fx-login:hover { filter: brightness(0.92); }
  .fx-prof:not(.fx-login) { padding-left: 6px !important; }
  .fx-prof:not(.fx-login) .fx-lbl { max-width: 84px; overflow: hidden; text-overflow: ellipsis; }
  .fx-prof:not(.fx-login) .d { position: static; margin-left: 1px; }
  .fx-nav-a { display: inline-flex; align-items: center; gap: 5px; padding: 6px 11px; border-radius: 99px; font-size: 0.76rem; font-weight: 700; color: #94a3b8; text-decoration: none; border: 0; transition: color 0.18s, background-color 0.18s; white-space: nowrap; }
  .fx-nav-a:hover { color: #fff; background: rgba(255, 255, 255, 0.08); }
  .fx-nav-a.on { color: var(--on-accent, #0b0b0e); background: var(--accent); }
  /* ortak 3D | 2D seçici */
  .u3seg { display: inline-flex !important; align-items: center; gap: 2px; padding: 3px !important; height: 34px; border-radius: 99px !important; border: 1.5px solid rgba(var(--accent2-rgb), 0.5) !important; background: rgba(0, 0, 0, 0.8) !important; box-shadow: 0 6px 20px rgba(0, 0, 0, 0.48); backdrop-filter: blur(12px); -webkit-backdrop-filter: blur(12px); cursor: pointer; width: auto !important; }
  .u3seg .u3s { display: inline-flex; align-items: center; justify-content: center; height: 26px; padding: 0 9px; border-radius: 99px; font-size: 0.72rem; font-weight: 800; letter-spacing: 0.02em; color: #94a3b8; transition: background 0.18s, color 0.18s; line-height: 1; white-space: nowrap; }
  .u3seg .u3s.on { background: var(--accent); color: var(--on-accent, #0b0b0e); }
  /* akış filtre & kompakt fotoğraf düzeni */
  .fxw-bar { display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap; padding: 4px 2px; }
  .fxw-tabs { display: flex; align-items: center; gap: 5px; flex-wrap: wrap; }
  .fxw-f { display: inline-flex; align-items: center; gap: 5px; padding: 6px 11px; border-radius: 99px; border: 1px solid rgba(255, 255, 255, 0.13); background: rgba(255, 255, 255, 0.04); color: #cbd5e1; font-family: inherit; font-size: 0.74rem; font-weight: 700; cursor: pointer; transition: color 0.18s, background-color 0.18s, border-color 0.18s; }
  .fxw-f:hover { color: #fff; border-color: rgba(255, 255, 255, 0.35); }
  .fxw-f.on { background: var(--accent); color: var(--on-accent, #0b0b0e); border-color: transparent; }
  .fxw-f b { font-size: 0.68rem; opacity: 0.78; font-variant-numeric: tabular-nums; }
  .fxw .ph-wrap { position: relative; display: block; width: 100%; max-height: 280px; margin-top: 11px; padding: 0; border-radius: 14px; border: 1px solid rgba(255, 255, 255, 0.12); background: rgba(0, 0, 0, 0.35); overflow: hidden; cursor: zoom-in; }
  .fxw img.ph { display: block; width: 100%; height: 100%; max-height: 280px; object-fit: cover; margin: 0 !important; border-radius: 0 !important; }
  .fxw .ph-z { position: absolute; right: 8px; bottom: 8px; padding: 3px 8px; border-radius: 99px; background: rgba(0, 0, 0, 0.72); color: #fff; font-size: 0.68rem; font-weight: 700; border: 1px solid rgba(255, 255, 255, 0.2); pointer-events: none; }
  .fxw.compact .po.has-img { display: grid; grid-template-columns: 1fr 88px; gap: 6px 12px; align-items: start; }
  .fxw.compact .po.has-img header { grid-column: 1 / 3; }
  .fxw.compact .po.has-img > p { grid-column: 1; margin-top: 4px; font-size: 0.9rem; }
  .fxw.compact .po.has-img .ph-wrap { grid-column: 2; grid-row: 2; width: 88px; height: 88px; max-height: 88px; margin-top: 4px; border-radius: 12px; }
  .fxw.compact .po.has-img img.ph { height: 88px; max-height: 88px; }
  .fxw.compact .po.has-img .ph-z { display: none; }
  .fxw.compact .po.has-img footer, .fxw.compact .po.has-img .cs { grid-column: 1 / 3; }
  .fxz-x { position: fixed; top: 16px; right: 16px; padding: 8px 14px; border-radius: 99px; border: 1px solid rgba(255, 255, 255, 0.25); background: rgba(0, 0, 0, 0.78); color: #fff; font-family: inherit; font-size: 0.82rem; font-weight: 700; cursor: pointer; }
  .fxz img { object-fit: contain; }
  /* eski sayfalardaki pencerelere aynı cam */
  .fx-g :is(.modal-box, .popover:not(#chatDrawer), #weatherPopover, #themePopover, #soundPopover) { background: linear-gradient(155deg, rgba(255, 255, 255, 0.13), rgba(255, 255, 255, 0.03) 32%, rgba(var(--accent-rgb), 0.1) 100%), rgba(var(--bg-rgb), 0.66) !important; backdrop-filter: blur(24px) saturate(175%) brightness(0.8) !important; -webkit-backdrop-filter: blur(24px) saturate(175%) brightness(0.8) !important; border: 1px solid rgba(255, 255, 255, 0.2) !important; box-shadow: 0 30px 80px rgba(0, 0, 0, 0.6), 0 0 60px -20px rgba(var(--accent2-rgb), 0.45), inset 0 1px 1px rgba(255, 255, 255, 0.35), inset 0 -14px 30px -18px rgba(var(--accent2-rgb), 0.5) !important; } .fx-g #chatDrawer { background: linear-gradient(155deg, rgba(255, 255, 255, 0.1), rgba(255, 255, 255, 0.02) 40%), rgba(var(--bg-rgb), 0.9) !important; }
  .fx-bdg { position: absolute; top: -4px; right: -4px; min-width: 17px; height: 17px; padding: 0 5px; border-radius: 99px; background: #e11d48; color: #fff; font-size: 0.65rem; font-weight: 800; line-height: 17px; text-align: center; box-shadow: 0 0 0 2px rgb(var(--bg-rgb)); pointer-events: none; font-variant-numeric: tabular-nums; }
  .fx-bdg.dot { min-width: 9px; width: 9px; height: 9px; padding: 0; top: -1px; right: -1px; }
  .fx-bdg[hidden] { display: none !important; }
  .fx-more > * .fx-bdg { position: static; margin-left: auto; box-shadow: none; }
  .fxa { display: grid; gap: 12px; }
  .fxa-f { display: grid; gap: 9px; padding: 15px; border-radius: 18px; background: rgba(255, 255, 255, 0.05); border: 1px solid rgba(255, 255, 255, 0.14); }
  .fxa-f textarea { resize: vertical; min-height: 76px; font-family: inherit; }
  .fxa-frow { display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap; }
  .fxa-chk { display: inline-flex; align-items: center; gap: 7px; font-size: 0.82rem; font-weight: 700; color: #e2e8f0; cursor: pointer; }
  .fxa-chk input { width: 16px; height: 16px; accent-color: var(--accent2); }
  .fxa-note { margin: 0; font-size: 0.74rem; color: #94a3b8; line-height: 1.4; }
  .fxa-ls { display: grid; gap: 11px; }
  .fxa-it { padding: 15px 16px; border-radius: 18px; background: linear-gradient(155deg, rgba(255, 255, 255, 0.085), rgba(255, 255, 255, 0.025) 45%), rgba(var(--bg-rgb), 0.74); border: 1px solid rgba(255, 255, 255, 0.13); }
  .fxa-it.pin { border-color: rgba(252, 211, 77, 0.5); box-shadow: inset 0 0 0 1px rgba(252, 211, 77, 0.12); }
  .fxa-hd { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
  .fxa-hd .av { width: 34px; height: 34px; border-radius: 50%; display: grid; place-items: center; flex-shrink: 0; overflow: hidden; border: 1px solid rgba(255, 255, 255, 0.2); background: rgba(var(--accent-rgb), 0.26); font-size: 1.05rem; cursor: pointer; padding: 0; }
  .fxa-hd .nm { flex: 1; min-width: 0; display: flex; align-items: center; flex-wrap: wrap; font-size: 0.86rem; font-weight: 800; color: #fff; }
  .fxa-hd .nm [data-u] { cursor: pointer; }
  .fxa-hd .nm small { flex: 0 0 100%; font-size: 0.72rem; font-weight: 500; color: #9aa6b8; }
  .fxa-pin { display: inline-flex; align-items: center; gap: 4px; padding: 3px 9px; border-radius: 99px; font-size: 0.7rem; font-weight: 800; color: #fde68a; background: rgba(245, 158, 11, 0.18); border: 1px solid rgba(252, 211, 77, 0.45); }
  .fxa-act { display: flex; gap: 5px; }
  .fxa-act button { border: 1px solid rgba(255, 255, 255, 0.12); background: rgba(255, 255, 255, 0.05); color: #cbd5e1; border-radius: 9px; padding: 5px 8px; font-size: 0.72rem; font-weight: 700; font-family: inherit; cursor: pointer; }
  .fxa-act button:hover { background: rgba(255, 255, 255, 0.12); color: #fff; }
  .fxa-act button.d:hover { color: #fda4af; border-color: rgba(251, 113, 133, 0.5); }
  .fxa-title { margin: 11px 0 0; font-size: 1.02rem; font-weight: 800; color: #fff; overflow-wrap: anywhere; }
  .fxa-body { margin: 7px 0 0; font-size: 0.9rem; line-height: 1.55; color: #e2e8f0; white-space: pre-wrap; overflow-wrap: anywhere; }
  .fxdm { display: grid; grid-template-columns: 245px minmax(0, 1fr); height: min(560px, calc(100dvh - 150px)); min-height: 360px; border-radius: 20px; overflow: hidden; background: rgba(var(--bg-rgb), 0.76); border: 1px solid rgba(255, 255, 255, 0.14); color: #f8fafc; }
  .fxdm-s { display: flex; flex-direction: column; min-height: 0; border-right: 1px solid rgba(255, 255, 255, 0.1); background: rgba(255, 255, 255, 0.025); }
  .fxdm-q { padding: 10px; border-bottom: 1px solid rgba(255, 255, 255, 0.08); display: flex; }
  .fxdm-q input { width: 100%; padding: 8px 11px; font-size: 0.8rem; }
  .fxdm-ls { flex: 1; min-height: 0; overflow-y: auto; padding: 6px; display: flex; flex-direction: column; gap: 4px; }
  .fxdm-sec { font-size: 0.68rem; font-weight: 800; text-transform: uppercase; letter-spacing: 0.06em; color: #94a3b8; padding: 6px 8px 2px; }
  .fxdm-row { position: relative; display: flex; align-items: center; gap: 9px; width: 100%; padding: 8px 9px; border-radius: 12px; border: 1px solid transparent; background: transparent; color: inherit; font-family: inherit; text-align: left; cursor: pointer; transition: background 0.16s, border-color 0.16s; }
  .fxdm-row:hover { background: rgba(255, 255, 255, 0.07); }
  .fxdm-row.on { background: rgba(var(--accent-rgb), 0.28); border-color: rgba(var(--accent2-rgb), 0.45); }
  .fxdm-av { position: relative; width: 38px; height: 38px; border-radius: 50%; display: grid; place-items: center; flex-shrink: 0; background: rgba(var(--accent-rgb), 0.26); border: 1px solid rgba(255, 255, 255, 0.18); font-size: 1.15rem; }
  .fxdm-av .fx-ph { width: 100%; height: 100%; }
  .fxdm-av u { position: absolute; right: 0; bottom: 0; width: 10px; height: 10px; border-radius: 50%; background: #34d399; border: 2px solid rgb(var(--bg-rgb)); }
  .fxdm-meta { flex: 1; min-width: 0; display: grid; gap: 2px; }
  .fxdm-meta b { display: flex; align-items: center; font-size: 0.84rem; font-weight: 800; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .fxdm-meta small { font-size: 0.72rem; color: #94a3b8; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .fxdm-side { display: flex; flex-direction: column; align-items: flex-end; gap: 4px; flex-shrink: 0; }
  .fxdm-side time { font-size: 0.66rem; color: #94a3b8; }
  .fxdm-un { min-width: 18px; height: 18px; padding: 0 5px; border-radius: 99px; background: #e11d48; color: #fff; font-size: 0.66rem; font-weight: 800; line-height: 18px; text-align: center; }
  .fxdm-r { display: flex; flex-direction: column; min-height: 0; min-width: 0; }
  .fxdm-hd { display: flex; align-items: center; gap: 10px; padding: 10px 14px; border-bottom: 1px solid rgba(255, 255, 255, 0.09); flex-shrink: 0; }
  .fxdm-hd .fxdm-av { width: 34px; height: 34px; font-size: 1rem; }
  .fxdm-hd .nm { flex: 1; min-width: 0; display: flex; flex-direction: column; cursor: pointer; }
  .fxdm-hd .nm b { display: flex; align-items: center; font-size: 0.9rem; font-weight: 800; color: #fff; }
  .fxdm-hd .nm small { font-size: 0.71rem; color: #94a3b8; }
  .fxdm-back { display: none; width: 32px; height: 32px; border-radius: 10px; border: 1px solid rgba(255, 255, 255, 0.14); background: rgba(255, 255, 255, 0.06); color: #fff; font-size: 1rem; cursor: pointer; flex-shrink: 0; }
  .fxdm-ms { flex: 1; min-height: 0; overflow-y: auto; padding: 14px; display: flex; flex-direction: column; gap: 8px; }
  .fxdm-old { align-self: center; padding: 6px 12px; font-size: 0.74rem; margin-bottom: 4px; }
  .fxdm-b { max-width: 78%; padding: 9px 12px; border-radius: 16px; display: grid; gap: 3px; word-break: break-word; }
  .fxdm-b p { margin: 0; font-size: 0.87rem; line-height: 1.45; white-space: pre-wrap; overflow-wrap: anywhere; }
  .fxdm-b .ft { display: flex; align-items: center; gap: 6px; font-size: 0.65rem; opacity: 0.72; }
  .fxdm-b .ft button { border: 0; background: none; color: inherit; font: inherit; cursor: pointer; padding: 0 3px; text-decoration: underline; }
  .fxdm-b.th { align-self: flex-start; background: rgba(255, 255, 255, 0.09); border: 1px solid rgba(255, 255, 255, 0.1); border-bottom-left-radius: 5px; color: #f1f5f9; }
  .fxdm-b.me { align-self: flex-end; background: linear-gradient(135deg, var(--accent), var(--fill2, var(--accent2))); color: var(--on-accent, #fff); border-bottom-right-radius: 5px; }
  .fxdm-b.me .ft { justify-content: flex-end; }
  .fxdm-cf { display: flex; align-items: flex-end; gap: 8px; padding: 10px 12px; border-top: 1px solid rgba(255, 255, 255, 0.09); flex-shrink: 0; }
  .fxdm-cf textarea { flex: 1; min-width: 0; min-height: 38px; max-height: 120px; resize: none; font-family: inherit; font-size: 0.86rem; line-height: 1.35; }
  .fxdm-cf .fx-b { height: 38px; padding: 0 14px; flex-shrink: 0; }
  .fxdm-empty { margin: auto; text-align: center; color: #94a3b8; font-size: 0.85rem; padding: 24px 18px; line-height: 1.5; }
  .fxdm-gs { padding: 26px 20px; border-radius: 20px; text-align: center; background: rgba(var(--bg-rgb), 0.72); border: 1px solid rgba(255, 255, 255, 0.13); display: grid; gap: 12px; justify-items: center; }
  .fxdm-gs p { margin: 0; color: #cbd5e1; font-size: 0.9rem; max-width: 340px; }
  #fxAnnM, #fxDmM { position: fixed; inset: 0; z-index: 9550; display: grid; place-items: center; padding: 14px; background: rgba(0, 0, 0, 0.56); backdrop-filter: blur(8px); -webkit-backdrop-filter: blur(8px); opacity: 0; visibility: hidden; transition: opacity 0.18s, visibility 0.18s; }
  #fxAnnM.open, #fxDmM.open { opacity: 1; visibility: visible; }
  #fxAnnM > div, #fxDmM > div { position: relative; display: flex; flex-direction: column; width: min(640px, 100%); max-height: calc(100dvh - 28px); border-radius: 24px; overflow: hidden; color: #fff; background: linear-gradient(155deg, rgba(255, 255, 255, 0.11), rgba(255, 255, 255, 0.03) 40%), rgba(var(--bg-rgb), 0.95); border: 1px solid rgba(255, 255, 255, 0.22); box-shadow: 0 30px 80px rgba(0, 0, 0, 0.68); transform: scale(0.92) translateY(12px); transition: transform 0.34s cubic-bezier(0.3, 1.3, 0.45, 1); }
  #fxDmM > div { width: min(760px, 100%); height: min(620px, calc(100dvh - 28px)); }
  #fxAnnM.open > div, #fxDmM.open > div { transform: none; }
  .fxm-hd { display: flex; align-items: center; justify-content: space-between; gap: 10px; padding: 14px 18px; border-bottom: 1px solid rgba(255, 255, 255, 0.1); flex-shrink: 0; }
  .fxm-hd h2 { margin: 0; font-size: 1.04rem; font-weight: 800; }
  .fxm-hd button { width: 30px; height: 30px; border: 0; border-radius: 50%; background: rgba(255, 255, 255, 0.1); color: #fff; cursor: pointer; font-size: 0.78rem; }
  .fxm-bd { flex: 1; min-height: 0; overflow-y: auto; padding: 14px 16px 16px; }
  #fxDmM .fxm-bd { padding: 0; overflow: hidden; display: flex; flex-direction: column; }
  #fxDmM .fxdm { border: 0; border-radius: 0; height: 100%; min-height: 0; flex: 1; background: transparent; }
  body:has(#fxDmM.open, #fxAnnM.open) #fxActive, body.soc-dm #fxActive { opacity: 0 !important; pointer-events: none !important; }
  @media (max-width: 960px) { #fxAnnBtn .fx-lbl, #fxDmBtn .fx-lbl { display: none; } }
  @media (max-width: 640px) { .fxdm { grid-template-columns: 1fr; height: min(560px, calc(100dvh - 170px)); } .fxdm-s { border-right: 0; } .fxdm-r { display: none; } .fxdm.open-chat .fxdm-s { display: none; } .fxdm.open-chat .fxdm-r { display: flex; } .fxdm.open-chat .fxdm-back { display: grid; place-items: center; } .fxdm-b { max-width: 88%; } }
  @media (max-width: 860px) { #themeBtn .fx-lbl { display: none; } .fx-prof:not(.fx-login) .fx-lbl { display: none; } }
  @media (max-width: 640px) { .fx-morebtn { display: inline-flex !important; } .fx-more { position: fixed; top: 58px; right: 8px; z-index: 398; display: flex; flex-direction: column; gap: 6px; width: max-content; min-width: 178px; max-height: calc(100dvh - 72px); overflow-y: auto; padding: 9px; border-radius: 16px; visibility: hidden; opacity: 0; transform: translateY(-6px) scale(0.82); transform-origin: 85% -8px; transition: opacity 0.15s, transform 0.18s ease-in, visibility 0.18s; background: linear-gradient(155deg, rgba(255, 255, 255, 0.13), rgba(255, 255, 255, 0.03) 40%), rgba(var(--bg-rgb), 0.96); border: 1px solid rgba(255, 255, 255, 0.2); box-shadow: 0 22px 50px rgba(0, 0, 0, 0.6), inset 0 1px 1px rgba(255, 255, 255, 0.3); } .fx-more.open { visibility: visible; opacity: 1; transform: none; transition: opacity 0.16s, transform 0.45s cubic-bezier(0.3, 1.35, 0.45, 1), visibility 0s; } .fx-more > * { width: 100% !important; height: 38px !important; padding: 0 12px !important; justify-content: flex-start !important; gap: 9px; border-radius: 11px !important; } .fx-more > * .fx-lbl { display: inline !important; } .fx-more > :not(:has(.fx-lbl))[aria-label]::after { content: attr(aria-label); font-size: 0.76rem; font-weight: 700; white-space: nowrap; } .fx-nav-a { padding: 5px 7px !important; font-size: 0.7rem !important; } header > div { padding-left: 8px !important; padding-right: 8px !important; gap: 5px !important; } header > div > div { gap: 4px !important; } .fx-coin { height: 32px; padding: 0 7px 0 3px; font-size: 0.72rem; gap: 4px; } .fx-coin .fxc { --s: 21px; } .fx-pill { height: 32px !important; padding: 0 7px !important; min-width: 32px !important; } .fx-prof:not(.fx-login) { padding: 0 4px !important; gap: 3px !important; } .fx-prof .fxt { width: 13px; height: 13px; } .fx-quick button { padding: 5px 9px; font-size: 0.69rem; } }
  @media (max-width: 460px) { #fxFeed .fx-lbl { display: none; } }
  @media (max-width: 420px) { .fx-nav-a { padding: 4px 6px !important; font-size: 0.68rem !important; } .fx-prof.fx-login { padding: 0 7px !important; font-size: 0.7rem !important; gap: 3px !important; } .fx-prof.fx-login svg { width: 14px; height: 14px; } }
  @media (max-height: 500px) and (min-width: 560px) { .fx-coin { height: 29px; } .fx-coin .fxc { --s: 21px; } }`; D.head.append(css);

  // ==================== TEMA ====================
  const DEF = { mode: 'original', bg: '#000000', accent: '#ffffff', accent2: '#ffffff' }, HEX = /^#[0-9a-f]{6}$/i;
  const SETS = [['Siyah Beyaz', DEF], ['Gece Moru', { bg: '#000000', accent: '#9333ea', accent2: '#c084fc' }], ['Koyu Mor', { bg: '#050109', accent: '#5b21b6', accent2: '#a78bfa' }], ['Koyu Mavi', { bg: '#01040c', accent: '#1e3a8a', accent2: '#60a5fa' }], ['Koyu Yeşil', { bg: '#010804', accent: '#166534', accent2: '#4ade80' }], ['Koyu Kırmızı', { bg: '#090102', accent: '#991b1b', accent2: '#f87171' }], ['Turkuaz', { bg: '#010809', accent: '#0f766e', accent2: '#5eead4' }], ['Altın', { bg: '#080501', accent: '#a16207', accent2: '#fcd34d' }]].map(([name, t]) => ({ mode: 'custom', ...t, name }));
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), hexOf = c => '#' + c.map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join(''), lum = c => { const f = c.map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2126 * f[0] + 0.7152 * f[1] + 0.0722 * f[2]; }, con = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); }, sat = c => { const M = Math.max(...c); return M ? (M - Math.min(...c)) / M : 0; }, mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
  const norm = t => { const o = { mode: t && t.mode === 'custom' ? 'custom' : 'original' }; ['bg', 'accent', 'accent2'].forEach(k => { o[k] = t && HEX.test(t[k]) ? t[k].toLowerCase() : DEF[k]; }); if (o.bg === '#07050c') o.bg = '#000000'; return o.mode === 'original' ? { ...DEF } : o; };
  const same = (a, b) => ['bg', 'accent', 'accent2'].every(k => a[k] === b[k]);
  function centerOf(a) { // sayfa ortasındaki ışığın rengi; varsayılan morda eskisiyle birebir aynı
    const M = Math.max(...a, 1), top = 50 + 50 * Math.min(1, sat(a) * 1.3), c = a.map(v => top * Math.pow(v / M, 1.6)), d = Math.hypot(...a.map((v, i) => v - [147, 51, 234][i])), k = Math.max(0, 1 - d / 90), fix = [59, 7, 100], base = [147, 51, 234].map(v => 100 * Math.pow(v / 234, 1.6)); return c.map((v, i) => Math.max(0, v + (fix[i] - base[i]) * k));
  }
  const raw = W.applyTheme; let theme = { ...DEF };
  function paint(th) {
    let bg = rgb(th.bg), a = rgb(th.accent), b = rgb(th.accent2); const s = (k, v) => R.style.setProperty(k, v); while (lum(bg) > 0.03) bg = bg.map(v => v * 0.9); while (con(b, bg) < 5) b = mix(b, [255, 255, 255], 0.08); if (lum(a) < 0.012) a = mix(a, [255, 255, 255], 0.16);
    let f = a; while (lum(f) > 0.3) f = f.map(v => v * 0.94); const light = con(a, [255, 255, 255]) < 2.7, mono = sat(a) < 0.12 && sat(b) < 0.12, e = light ? mix(a, mono ? [150, 150, 150] : [0, 0, 0], 0.25) : mix(a, b, 0.72); // f: yarı saydam dolgular, üstünde beyaz yazı okunur
    try { currentAccent2Rgb = b.map(Math.round); } catch (e) {} s('--bg', hexOf(bg)); s('--bg-rgb', bg.map(Math.round).join(', ')); s('--accent', hexOf(a)); s('--accent-rgb', f.map(Math.round).join(', ')); s('--accent2', hexOf(b)); s('--accent2-rgb', b.map(Math.round).join(', ')); s('--bg-center', hexOf(centerOf(a).map((v, i) => v + bg[i] * 0.6))); s('--on-accent', light ? '#0b0b0e' : '#ffffff'); s('--fill2', hexOf(e)); s('--tint', hexOf(mix([255, 255, 255], b, 0.22)));
    R.classList.toggle('fx-light', light); R.classList.toggle('fx-mono', mono); const c = id('viewsTint'); if (c) c.style.background = hexOf(mono ? [120, 120, 120] : f);
  }
  function applyAll(t, save = false) { theme = norm(t); if (raw) raw(theme, save); else if (save) set('hakanastily_theme_v1', theme); paint(theme); drawThemes(); if (save) push(); if (W.onFlixTheme) W.onFlixTheme(theme); }
  if (raw) W.applyTheme = applyAll;
  let mine = get('flix_presets_v1', []); if (!Array.isArray(mine)) mine = [];
  function themeUI() {
    const p = id('themePopover'); if (!p) return; const old = p.querySelector('[data-preset]'); if (old) { let r = old.parentElement; while (r.parentElement !== id('themeCustControls') && r.parentElement !== p) r = r.parentElement; r.remove(); }
    const box = D.createElement('div'); box.className = 'fx-th'; box.innerHTML = '<h4>Hazır temalar</h4><div class="fx-grid" id="fxThemes"></div><div class="fx-add"><input id="fxThName" maxlength="18" placeholder="Şu anki renklere isim ver" aria-label="Yeni temanın adı"><button type="button" class="fx-b p" id="fxThAdd">Kaydet</button></div>'; p.append(box);
    box.onclick = e => { e.stopPropagation(); const x = e.target.closest('[data-del]'), b = e.target.closest('[data-th]'); if (x) { mine.splice(+x.dataset.del, 1); set('flix_presets_v1', mine); drawThemes(); push(); return tap(); } if (b) { applyAll([...SETS, ...mine][+b.dataset.th], true); tap(); } };
    const add = () => { const n = id('fxThName').value.trim().slice(0, 18); if (!n) { id('fxThName').focus(); return toast('Temana bir isim yaz.'); } if (mine.length >= 12) return toast('En çok 12 tema kaydedebilirsin.'); mine = mine.filter(m => m.name !== n); mine.push({ ...theme, mode: 'custom', name: n }); set('flix_presets_v1', mine); id('fxThName').value = ''; drawThemes(); push(); toast(`“${n}” hazır temalara eklendi.`); snd([740, 0.1, 0.06, 0], [1108, 0.16, 0.06, 0.07]); }; id('fxThAdd').onclick = add; id('fxThName').onkeydown = e => { e.stopPropagation(); if (e.key === 'Enter') add(); };
  }
  function drawThemes() { const g = id('fxThemes'); if (!g) return; g.innerHTML = [...SETS, ...mine].map((t, i) => `<button type="button" class="fx-t ${same(norm(t), theme) ? 'on' : ''}" data-th="${i}" title="${esc(t.name)}"><i style="background:linear-gradient(135deg, ${norm(t).accent} 45%, ${norm(t).accent2 === norm(t).accent ? norm(t).bg : norm(t).accent2} 55%)"></i><span>${esc(t.name)}</span>${i >= SETS.length ? `<em data-del="${i - SETS.length}" role="button" aria-label="${esc(t.name)} temasını sil">✕</em>` : ''}</button>`).join(''); }

  // ==================== HESAP VE FLIXCOIN ====================
  const GN = { okey: 'Flix 101 Okey', flixpoly: 'FlixPoly', pisti: 'Pişti', uno: 'Tek', blackjack: 'Blackjack', kizmabirader: 'Kızma Birader', adamasmaca: 'Adam Asmaca', ciz: 'Çiz', vampirkoylu: 'Vampir Köylü', dnd: 'DnD', satranc: 'Satranç', mayin: 'Mayın Tarlası', rulet: 'Rulet', slot: 'Slot Makinesi' };
  const ITEM = W.SKIN ? W.SKIN.items : {}; // adlar ve fiyatlar skin.js'te
  const DAILY = 25, CAP = 300, GAP = 40; let token = get('flix_token_v1', null), acc = token ? get('flix_acc_v1', null) : null, guest = get('flix_guest_v1', null); const subs = [];
  if (!guest || !Number.isFinite(guest.coins)) { const w = get('flix_okey101_wallet_v2', {}) || {}; guest = { coins: 100 + Math.min(400, Math.max(0, Math.floor(+w.tokens || 0))), owned: Array.isArray(w.owned) ? w.owned : [], stats: {}, gift: '', day: '', dayc: 0, last: 0, since: Math.floor(Date.now() / 1000) }; set('flix_guest_v1', guest); } // okeydeki eski tokenlar taşınır
  if (!get('flix_avatar', null)) set('flix_avatar', '😎 🦊 🐼 🦁 🐸 🐙 🦄 🐯 🐺 🐨 🦉 🐲'.split(' ')[Math.floor(Math.random() * 12)]);
  const me = () => (acc ? { ...acc, guest: false } : { name: get('flix_player_name', '') || 'Misafir', role: '', coins: guest.coins, stats: guest.stats, owned: guest.owned, created: guest.since, gift: guest.gift !== today(), guest: true });
  const changed = () => { drawHud(); subs.forEach(f => { try { f(me()); } catch (e) { console.error(e); } }); };
  async function call(p, d = {}, keep) {
    if (!api) throw new Error('Hesap sistemi henüz açılmadı.'); let r, j; try { r = await fetch(api + (api.endsWith('=') ? '' : '/api/') + p, { method: 'POST', keepalive: !!keep, headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: 'Bearer ' + token } : {}) }, body: JSON.stringify(d) }); j = await r.json(); } catch (e) { throw new Error('Hesap sunucusuna ulaşılamadı. İnternetini kontrol et.'); }
    if (j.ban && token) banned(true); else if (r.ok && token) banned(false);
    if (!r.ok) { if (r.status === 401 && token && p !== 'login' && p !== 'password') { token = acc = null; set('flix_token_v1', null); set('flix_acc_v1', null); changed(); } throw Object.assign(new Error(j.err || 'Bir sorun oldu.'), { s: r.status }); } return j;
  }
  function banned(on) { let e = id('fxBan'); if (!on) { if (e) { e.remove(); set('flix_ban_v1', null); } return; } set('flix_ban_v1', 1); if (e || !D.body) return; e = D.createElement('div'); e.id = 'fxBan'; e.setAttribute('role', 'alert'); e.innerHTML = '<div><i>⛔</i><h2>Hesabın yasaklandı</h2><p>Bunun yanlış olduğunu düşünüyorsan site yöneticisiyle konuş.</p></div>'; D.body.append(e); }
  const take = (m, look) => { const o = acc && acc.look, vf = o ? o.vf : ''; acc = { ...m, look: look || o || { ph: '', xp: 0, level: 1, mute: 0, vf: m.role + '~~1~~' + m.name } }; set('flix_acc_v1', acc); changed(); if (acc.look.vf !== vf) dispatchEvent(new Event('flixlook')); };
  const myVf = () => (acc ? (acc.look && acc.look.vf) || acc.role : ''), photo = ph => (api && /^[0-9a-f]{20}$/.test(ph || '') ? (api.includes('?') ? api.replace(/\?.*$/, '?foto=') : api + '/?foto=') + ph : ''), vfp = vf => { const [role, ph, lv, m, name] = String(vf || '').split('~'); return { role: role === 'admin' || role === 'user' ? role : '', ph: api && /^[0-9a-f]{20}$/.test(ph || '') ? ph : '', lv: Math.max(0, Math.min(500, Math.floor(+lv) || 0)), mute: m === 'M', name: String(name || '').slice(0, 14) }; };
  // Seviye: sunucudaki hesapla aynı
  const xpAt = L => 100 * (L - 1) + 25 * (L - 1) * (L - 2), levelOf = xp => { let L = 1; while (L < 500 && xpAt(L + 1) <= xp) L++; return L; }, myXp = () => (acc ? (acc.look && acc.look.xp) || 0 : guest.xp || 0);
  function calcElo(r, opp, res, played) {
    const clamp = v => Math.min(3200, Math.max(100, Math.round(+v || 1000)));
    const cur = clamp(r), op = clamp(opp);
    const s = res === 1 || res === 0.5 || res === 0 ? res : null;
    if (s === null) return null;
    const k = played < 20 ? 32 : cur >= 2200 ? 16 : 24;
    const exp = 1 / (1 + Math.pow(10, (op - cur) / 400));
    const next = clamp(cur + k * (s - exp));
    return { prev: cur, next, delta: next - cur };
  }
  const prefs = () => ({ theme, presets: mine, quick, nick: get('flix_player_name', '') || undefined, avatar: get('flix_avatar', null) || undefined, skins: get('flix_skins_v1', null) || undefined });
  let pt = null; function push() { if (!token || booting) return; set('flix_dirty_v1', 1); clearTimeout(pt); pt = setTimeout(flush, 900); } const flush = () => { if (!token || !get('flix_dirty_v1', 0)) return; clearTimeout(pt); call('save', { prefs: prefs() }, true).then(() => set('flix_dirty_v1', null)).catch(() => {}); }; addEventListener('pagehide', flush);
  function usePrefs(p) { // başka cihazdaki ayarlar buraya gelir
    if (!p) return; booting = true; if (Array.isArray(p.presets)) { mine = p.presets; set('flix_presets_v1', mine); } if (Array.isArray(p.quick)) { quick = p.quick; set('flix_quick_v1', quick); drawQuick(); } if (p.theme && !(same(norm(p.theme), theme) && norm(p.theme).mode === theme.mode)) applyAll(p.theme, true); if (p.avatar) set('flix_avatar', p.avatar); if (p.skins) { if (W.SKIN) W.SKIN.use(p.skins); else set('flix_skins_v1', p.skins); } if (p.nick) { set('flix_player_name', p.nick); fillName(); } booting = false; drawThemes();
  }
  const enter = async (path, d) => { const r = await call(path, d); token = r.token; set('flix_token_v1', token); set('flix_dirty_v1', null); if (!r.me.prefs.nick) set('flix_player_name', r.me.name); take(r.me, r.look); usePrefs(r.me.prefs); fillName(true); lookSoon(200); if (!r.me.prefs.theme) push(); return r.me; };
  const fillName = force => { const i = id('playerName'), n = acc ? acc.name : get('flix_player_name', ''); if (!i) return; i.readOnly = !!acc; i.title = acc ? 'Hesap adın. Değiştirmek için profilden çıkış yap.' : ''; if (n && (acc || force || !i.value || i.value === 'Oyuncu')) i.value = n; };
  let booting = false;
  const lvHue = L => (L < 5 ? 215 : L < 10 ? 150 : L < 20 ? 200 : L < 35 ? 275 : L < 50 ? 330 : 38), ago = s => { const d = Math.max(0, Date.now() / 1000 - s); return d < 60 ? 'az önce' : d < 3600 ? Math.floor(d / 60) + ' dk' : d < 86400 ? Math.floor(d / 3600) + ' sa' : d < 604800 ? Math.floor(d / 86400) + ' gün' : new Date(s * 1000).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long' }); };
  const FX = W.FX = {
    api: !!api, games: GN, me, esc, nf, coin: (s, v) => coinHTML(s, v), sets: SETS,
    on(f) { subs.push(f); }, vf: myVf, check(c, pf, room, f) { clearTimeout(c.pft); const w = 2500 - (Date.now() - (c.pfd || 0)); if (w > 0) { c.pft = setTimeout(() => FX.check(c, pf, room, f), w); return; } c.pfd = Date.now(); FX.verify(pf, room).then(f); }, // art arda gelirse sonuncusu işlenir
    muted: vf => vfp(vf).mute, level: () => levelOf(myXp()), xp: myXp, xpAt, levelOf, card: n => card(n), ago, photo, pull: () => pull(),
    elo: (g = 'satranc') => { const s = me().stats && me().stats[g]; return s && Number.isFinite(+s.elo) ? Math.min(3200, Math.max(100, Math.round(+s.elo))) : 1000; },
    gamesPlayed: (g = 'satranc') => { const s = me().stats && me().stats[g]; return s && Number.isFinite(+s.p) ? Math.max(0, Math.floor(+s.p)) : 0; },
    face: (vf, av) => { const p = vfp(vf).ph; return p ? `<img class="fx-ph" src="${photo(p)}" alt="" draggable="false">` : esc(av); }, // fotoğrafı olanın fotoğrafı, olmayanın simgesi
    async setPhoto(img) { const r = await call('photo', { img }); take(acc, r.look); }, items: ITEM,
    async drop(item) { if (acc) { const r = await call('drop', item ? { item } : { all: 1 }); take(r.me); return r.back; } guest.owned = item ? guest.owned.filter(k => k !== item) : []; set('flix_guest_v1', guest); changed(); return 0; }, get logged() { return !!acc; }, owns: k => me().owned.includes(k),
    login: (name, pass) => enter('login', { name, pass }), register: (name, pass) => enter('register', { name, pass, guest: { coins: guest.coins, stats: guest.stats, owned: guest.owned, xp: guest.xp || 0, giftToday: guest.gift === today(), dayc: guest.day === today() ? guest.dayc : 0, prefs: { ...prefs(), nick: name } } }).then(m => { guest = { ...guest, xp: 0, coins: 0, stats: {}, owned: [], gift: today() }; set('flix_guest_v1', guest); return m; }),
    async logout() { try { await call('logout'); } catch (e) {} token = acc = null; dmUnread = 0; set('flix_token_v1', null); set('flix_acc_v1', null); updateBadges(); changed(); }, call,
    badges: () => ({ dm: dmUnread, ann: hasNewAnn() }),
    duyurular: box => mountAnn(box), openAnn: () => openAnnModal(),
    dmBox: (box, peer) => mountDm(box, peer), dm: peer => openDmModal(peer),
    syncMe(m) { if (acc && m) take(m); },
    guestDelta(delta, game, winFlag) {
      guest.coins = Math.max(0, Math.round(guest.coins + delta));
      if (game) {
        const s = guest.stats[game] || (guest.stats[game] = { p: 0, w: 0, c: 0 });
        s.p++; if (winFlag) { s.w++; if (delta > 0) s.c += Math.round(delta); } s.t = Math.floor(Date.now() / 1000);
      }
      set('flix_guest_v1', guest); changed(); return me();
    },
    winFX: (n, why) => win(n, why),
    async daily() { const from = me().coins; if (acc) take((await call('daily')).me); else { if (guest.gift === today()) throw new Error('Bugünkü hediyeni aldın, yarın yine gel.'); guest.gift = today(); guest.coins += DAILY; set('flix_guest_v1', guest); changed(); } win(me().coins - from || DAILY, 'Günlük hediye'); },
    async buy(k, price) { if (FX.owns(k)) return true; if (acc) take((await call('buy', { item: k })).me); else { if (guest.coins < price) throw new Error('FlixCoin yetmiyor.'); guest.coins -= price; guest.owned = [...guest.owned, k]; set('flix_guest_v1', guest); changed(); } return true; },
    // Oyun bitince: kazanana 25, oynayana 10; masada başka insan varsa iki katı. Günlük sınır 300.
    async result(game, o = {}) {
      let got = 0, up = 0; if (acc) { try { const r = await call('result', { game, win: !!o.win, humans: o.humans || 1, ...(o.elo ? { elo: o.elo } : {}) }); got = r.got; up = r.up; take(r.me, r.look); } catch (e) { if (!e.s && !o.late) { const L = get('flix_pend_v1', []); set('flix_pend_v1', [...(Array.isArray(L) ? L : []), { game, win: !!o.win, humans: o.humans || 1, ...(o.elo ? { elo: o.elo } : {}) }].slice(-5)); } return 0; } }
      else { const t = Date.now() / 1000, day = today(); if (t - guest.last < GAP) return 0; if (guest.day !== day) { guest.day = day; guest.dayc = 0; } got = Math.max(0, Math.min((o.win ? 25 : 10) * (o.humans > 1 ? 2 : 1), CAP - guest.dayc)); guest.coins += got; guest.dayc += got; guest.last = t; const s = guest.stats[game] || (guest.stats[game] = { p: 0, w: 0, c: 0 }); if (game === 'satranc' && o.elo && typeof o.elo === 'object') { const e = calcElo(s.elo || 1000, o.elo.opp, +o.elo.res, s.p || 0); if (e) { s.elo = e.next; s.eloPeak = Math.max(s.eloPeak || 1000, e.next); } } s.p++; if (o.win) s.w++; s.c += got; s.t = Math.floor(t); const L0 = levelOf(guest.xp || 0); guest.xp = (guest.xp || 0) + Math.round((o.win ? 45 : 20) * (o.humans > 1 ? 1.5 : 1)); if (levelOf(guest.xp) > L0) { up = levelOf(guest.xp); guest.coins += 25 * (up - L0); } set('flix_guest_v1', guest); changed(); }
      if (got) setTimeout(() => win(got, o.win ? 'Kazandın' : 'Oynadın'), 700); if (up) setTimeout(() => levelUp(up), got ? 3600 : 900); return got;
    },
    tick: vf => { const p = vfp(vf); return p.role ? `<span class="fx-id" ${p.name ? `data-u="${esc(p.name)}" title="${esc(p.name)} profilini aç"` : ''}>${tickSVG(p.role)}${p.lv ? `<i class="fx-lv" style="--h:${lvHue(p.lv)}">${p.lv}</i>` : ''}${p.mute ? '<i class="fx-mu" title="Susturuldu">🔇</i>' : ''}</span>` : ''; }, proof: async room => (token && api ? (await call('proof', { room }).catch(() => ({}))).pf : undefined), verify: async (pf, room) => (api && pf ? call('verify', { pf, room }).then(r => (r.ok ? r : null)).catch(() => null) : null), save: push, applyTheme: applyAll
  };
  // siyah beyaz tik: üyede beyaz üstüne siyah, yöneticide siyah üstüne beyaz
  const tickSVG = r => { const a = r === 'admin', p = Array.from({ length: 24 }, (_, i) => { const k = i / 24 * Math.PI * 2, q = i % 2 ? 9.1 : 11; return `${(12 + Math.sin(k) * q).toFixed(1)} ${(12 - Math.cos(k) * q).toFixed(1)}`; }).join('L'); return `<svg class="fxt" viewBox="0 0 24 24" role="img" aria-label="${a ? 'Yönetici' : 'Onaylı üye'}"><title>${a ? 'Yönetici' : 'Onaylı üye'}</title><path d="M${p}Z" fill="${a ? '#0a0a0a' : '#fff'}" stroke="${a ? '#fff' : '#0a0a0a'}" stroke-width="1.700" stroke-linejoin="round"/><path d="m7.600 12.300 3 3 5.900-6.300" fill="none" stroke="${a ? '#fff' : '#0a0a0a'}" stroke-width="2.500" stroke-linecap="round" stroke-linejoin="round"/></svg>`; };
  // FlixCoin: 2D düz resim, 3D dönen kalın para
  let cv = get('flix_coin_view', '3d'), uid = 0; const face = b => { const g = 'fxg' + ++uid; return `<svg viewBox="0 0 64 64" class="${b ? 'b' : 'f'}" aria-hidden="true"><defs><linearGradient id="${g}" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#fff3b8"/><stop offset=".45" stop-color="#f6c445"/><stop offset="1" stop-color="#a86a08"/></linearGradient></defs><circle cx="32" cy="32" r="31" fill="url(#${g})"/><circle cx="32" cy="32" r="25" fill="#3a2404" stroke="#ffe48a" stroke-width="1.500"/><circle cx="32" cy="32" r="28" fill="none" stroke="#8a5606" stroke-width="2" stroke-dasharray="1.500 3.360"/>${b ? `<path d="m32 14 5 11.500 12.500 1.200-9.400 8.200 2.800 12.200L32 40.600l-10.900 6.500 2.800-12.200-9.400-8.200 12.500-1.200Z" fill="url(#${g})"/>` : `<path d="M24 47V17h19v6.500H31.500v6H41V36h-9.500v11Z" fill="url(#${g})"/><path d="M27 20.500h13" stroke="#fff" stroke-opacity=".7" stroke-width="1.500" stroke-linecap="round"/>`}</svg>`; };
// 3D para tek parça çizilir: önce kalın kenar, sonra görünen yüz. Yan dönünce de kopmaz, kaybolmaz.
  const faceImg = [0, 1].map(b => { const m = new Image(); m.src = 'data:image/svg+xml,' + encodeURIComponent(face(b).replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" ')); m.onload = () => { m.ok = 1; faces.clear(); coins.forEach(c => c.draw()); }; return m; }), faces = new Map(), coins = new Set();
  const faceAt = (b, n) => { const k = b + ':' + n; if (!faces.has(k)) { const c = D.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(faceImg[b], 0, 0, n, n); faces.set(k, c); } return faces.get(k); };
  let coinRaf = 0; const SPIN = 5000, spinCoins = t => { coinRaf = 0; if (D.hidden || calm()) return; let any = 0; coins.forEach(c => { if (c.hold || c.off) return; any = 1; c.a = t / SPIN * Math.PI * 2; c.draw(); }); if (any) coinRaf = requestAnimationFrame(spinCoins); }, wakeCoins = () => { if (!coinRaf) coinRaf = requestAnimationFrame(spinCoins); };
  const coinEye = W.IntersectionObserver ? new IntersectionObserver(L => { L.forEach(e => { e.target.off = !e.isIntersecting; }); wakeCoins(); }) : null; D.addEventListener('visibilitychange', wakeCoins);
  if (!customElements.get('flix-coin')) customElements.define('flix-coin', class extends HTMLElement {
    connectedCallback() { if (!this.cv) { this.a = 0; this.cv = D.createElement('canvas'); this.append(this.cv); } coins.add(this); if (coinEye) coinEye.observe(this); this.draw(); wakeCoins(); }
    disconnectedCallback() { coins.delete(this); if (coinEye) coinEye.unobserve(this); }
    draw() {
      const s = parseFloat(getComputedStyle(this).getPropertyValue('--s')) || 26, n = Math.round(s * Math.min(3, Math.max(2, W.devicePixelRatio || 1))), C = this.cv; if (C.width !== n) C.width = C.height = n; else { const q = C.getContext('2d'); q.setTransform(1, 0, 0, 1, 0, 0); q.clearRect(0, 0, n, n); } if (!faceImg[0].ok || !faceImg[1].ok) return;
      const x = C.getContext('2d'), c = Math.cos(this.a), k = Math.sin(this.a), R = n * 0.47, h = n * 0.062, back = c < 0, w = Math.max(R * Math.abs(c), 0.01), xv = (back ? -k : k) * h, xh = -xv, el = X => { x.beginPath(); x.ellipse(X, 0, w, R, 0, 0, Math.PI * 2); x.fill(); };
      x.setTransform(1, 0, 0, 1, n / 2, n / 2); const L = w + h, g = x.createLinearGradient(-L, 0, L, 0); g.addColorStop(0, '#8a5a08'); g.addColorStop(0.3, '#e0a92f'); g.addColorStop(0.5, '#ffe28a'); g.addColorStop(0.7, '#e0a92f'); g.addColorStop(1, '#8a5a08'); x.fillStyle = g; el(xh); el(xv); x.fillRect(Math.min(xv, xh), -R, Math.abs(xv - xh), R * 2);
      if (s > 40 && Math.abs(xv) > 1) { const d = xh < xv ? -1 : 1; x.strokeStyle = 'rgba(92,56,4,.55)'; x.lineWidth = n * 0.007; x.beginPath(); for (let i = -11; i <= 11; i++) { const f = i / 12 * Math.PI / 2, X = d * w * Math.cos(f), y = R * Math.sin(f); x.moveTo(xh + X, y); x.lineTo(xv + X, y); } x.stroke(); }
      x.drawImage(faceAt(back ? 1 : 0, n), xv - w * 1.032, -R * 1.032, w * 2.064, R * 2.064); x.fillStyle = `rgba(40,22,0,${(0.4 * (1 - Math.abs(c))).toFixed(3)})`; el(xv);
    }
  });
  const coinHTML = (s, v = cv) => { const st = s ? ` style="--s:${s}px"` : ''; return v === '3d' ? `<flix-coin class="fxc d3"${st} aria-hidden="true"></flix-coin>` : `<span class="fxc"${st}><span class="in">${face(0)}</span></span>`; };
  function win(n, why) { // kazanılan para üst çubuğa uçar
    const h = id('fxCoin'); if (!h) return; const w = D.createElement('div'); w.className = 'fx-win fx-glass'; w.innerHTML = `${coinHTML(30, '3d')}<span>+${nf(n)} FlixCoin</span><small style="font-size:.72rem;color:#cbd5e1">${esc(why)}</small>`; D.body.append(w); snd([988, 0.1, 0.07, 0], [1319, 0.3, 0.07, 0.09]); fall(w, [{ opacity: 0, transform: 'translateY(-30px) scale(.6)' }, { opacity: 1, transform: 'none' }], { duration: 500, easing: 'cubic-bezier(.3,1.4,.45,1)' });
    const a = w.getBoundingClientRect(), b = h.getBoundingClientRect(); setTimeout(() => { for (let i = 0; i < Math.min(8, 3 + n / 8) && !calm(); i++) { const e = D.createElement('div'); e.className = 'fx-fly'; e.innerHTML = coinHTML(24); D.body.append(e); const x = a.left + 20, y = a.top + 10, X = b.left + 6, Y = b.top + 5, k = (Math.random() - 0.5) * 130; const n2 = e.animate([{ transform: `translate(${x}px,${y}px) scale(.4)` }, { transform: `translate(${(x + X) / 2 + k}px,${(y + Y) / 2 + 60 + Math.random() * 50}px) scale(1.3)`, offset: 0.5 }, { transform: `translate(${X}px,${Y}px) scale(.8)` }], { duration: 700, delay: i * 70, easing: 'cubic-bezier(.4,0,.5,1)', fill: 'both' }); n2.onfinish = n2.oncancel = () => { e.remove(); fall(h, [{ scale: 1.14 }, { scale: 1 }], { duration: 260 }); }; } }, 650);
    setTimeout(() => { const q = fall(w, [{ opacity: 1 }, { opacity: 0, transform: 'translateY(-24px) scale(.8)' }], { duration: 260, fill: 'forwards' }); q ? (q.onfinish = q.oncancel = () => w.remove()) : w.remove(); }, 2600);
  }
  // ---------- üst çubuk: her sayfada aynı sıra ----------
  let shown = null, ct = null; const LAST = W.FLIX_PAGE || location.pathname.split('/').pop(), PAGE = (LAST || 'index').replace(/\.html$/, '') + '.html', CLEAN = !!LAST && !LAST.includes('.');
  // Adreste .html görünmüyorsa bağlantılar da onsuz açılır
  const tidy = a => { const m = CLEAN && /^([a-z]+)\.html(\?.*)?$/.exec(a.getAttribute('href') || ''); if (m) a.setAttribute('href', (m[1] === 'index' ? '/' : m[1]) + (m[2] || '')); };
  function drawHud() {
    const m = me(), c = id('fxCoin'), p = id('fxProf'); if (!c) return; const t = c.querySelector('b'); if (shown === null || calm() || D.hidden) { shown = m.coins; t.textContent = nf(shown); } else if (shown !== m.coins) { cancelAnimationFrame(ct); const a = shown, b = m.coins, t0 = performance.now(); (function go() { const k = Math.min(1, (performance.now() - t0) / 900); shown = Math.round(a + (b - a) * (1 - Math.pow(1 - k, 3))); t.textContent = nf(shown); if (k < 1) ct = requestAnimationFrame(go); })(); }
    p.classList.toggle('fx-login', !!m.guest);
    p.innerHTML = m.guest ? '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4.500 20.500c1.200-4 4-6 7.500-6s6.300 2 7.500 6"/></svg><span class="fx-lbl">Oturum aç</span>' : `<span class="av">${FX.face(myVf(), get('flix_avatar', null) || '😎')}</span><span class="fx-lbl">${esc(m.name)}</span><span class="d">${tickSVG(m.role)}</span>`; p.title = m.guest ? 'Profil ve oturum açma' : m.name + ' profili'; drawPop();
  }
  function hud() {
    const tb = id('themeBtn'); if (!tb) return; const box = tb.parentElement, cls = tb.className.replace(/\bactive\b/, '').trim(), more = D.createElement('div'); more.className = 'fx-more'; more.id = 'fxMore';
    if (!tb.querySelector('.fx-lbl')) { tb.classList.add('fx-pill'); tb.insertAdjacentHTML('beforeend', '<span class="fx-lbl">Tema</span>'); }
    const pick = [...box.children].filter(e => !['chatBtn', 'chatToggleBtn', 'panelToggle'].includes(e.id)), ord = ['weatherBtn', 'tableCustBtn', 'themeBtn', 'marketBtn', 'soundBtn', 'muteBtn', 'rulesBtn']; pick.sort((a, b) => ord.indexOf(a.id) - ord.indexOf(b.id)).forEach(e => more.append(e));
    const c = D.createElement('button'); c.type = 'button'; c.className = 'fx-coin'; c.id = 'fxCoin'; c.title = 'FlixCoin'; c.innerHTML = coinHTML() + '<b>0</b>'; const p = D.createElement('a'); p.className = cls + ' fx-btn fx-prof fx-pill'; p.id = 'fxProf'; p.style.textDecoration = 'none'; p.href = 'profil.html' + (PAGE === 'profil.html' ? '' : '?geri=' + encodeURIComponent(PAGE)); p.setAttribute('aria-label', 'Profil ve oturum aç'); const m = D.createElement('button'); m.type = 'button'; m.className = cls + ' fx-btn fx-morebtn'; m.id = 'fxMoreBtn'; m.title = 'Diğer ayarlar'; m.setAttribute('aria-label', 'Diğer ayarlar'); m.innerHTML = '⋯<span class="fx-bdg dot" hidden></span>';
    const isHub = ['index.html', 'games.html', 'sosyal.html', 'profil.html'].includes(PAGE);
    const annB = D.createElement('button'); annB.type = 'button'; annB.className = cls + ' fx-btn' + (isHub ? ' fx-pill' : ''); annB.id = 'fxAnnBtn'; annB.title = 'Site Duyuruları'; annB.setAttribute('aria-label', 'Site Duyuruları'); annB.innerHTML = '📢' + (isHub ? '<span class="fx-lbl">Duyurular</span>' : '') + '<span class="fx-bdg dot" hidden></span>'; annB.onclick = e => { e.stopPropagation(); tap(); openAnnModal(); };
    const dmB = D.createElement('button'); dmB.type = 'button'; dmB.className = cls + ' fx-btn' + (isHub ? ' fx-pill' : ''); dmB.id = 'fxDmBtn'; dmB.title = 'Özel Sohbet'; dmB.setAttribute('aria-label', 'Özel Sohbet'); dmB.innerHTML = '💬' + (isHub ? '<span class="fx-lbl">Mesajlar</span>' : '') + '<span class="fx-bdg" hidden></span>'; dmB.onclick = e => { e.stopPropagation(); tap(); openDmModal(); };
    box.prepend(c); if (PAGE === 'index.html') { const s = D.createElement('a'); s.className = cls + ' fx-btn fx-pill'; s.id = 'fxFeed'; s.href = 'sosyal.html'; s.title = 'Topluluk Akışı'; s.setAttribute('aria-label', 'Akış'); s.style.textDecoration = 'none'; s.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5.500h16v10H12l-4.500 4v-4H4Z"/><path d="M8 9h8M8 12h5"/></svg><span class="fx-lbl">Akış</span>'; c.after(s); }
    more.prepend(annB, dmB);
    box.append(more, p, m); if (PAGE === 'profil.html') p.hidden = true; const cp = D.createElement('div'); cp.className = 'fx-pop'; cp.id = 'fxCoinPop'; D.body.append(cp);
    m.onclick = e => { e.stopPropagation(); const r = m.getBoundingClientRect(); more.style.right = Math.max(8, innerWidth - r.right) + 'px'; more.style.top = Math.max(58, Math.round(r.bottom + 8)) + 'px'; more.classList.toggle('open'); }; more.addEventListener('click', () => setTimeout(() => more.classList.remove('open'), 0), true); /* alt düğmeler tıklamayı durdursa da kapanır */
    c.onclick = e => { e.stopPropagation(); tap(); if (cp.classList.contains('open')) return cp.classList.remove('open'); drawPop(true); const r = c.getBoundingClientRect(), w = 292, x = Math.max(10, Math.min(innerWidth - w - 10, r.left + r.width / 2 - w / 2)); cp.style.left = x + 'px'; cp.style.top = r.bottom + 10 + 'px'; cp.style.setProperty('--ox', r.left + r.width / 2 - x + 'px'); cp.classList.add('open'); };
    D.addEventListener('pointerdown', e => { if (!e.target.closest('#fxCoinPop,#fxCoin')) cp.classList.remove('open'); if (!e.target.closest('#fxMore,#fxMoreBtn')) more.classList.remove('open'); }); D.addEventListener('keydown', e => { if (e.key === 'Escape') { cp.classList.remove('open'); more.classList.remove('open'); quickEdit(false); dd(false); } }); drawHud(); updateBadges();
  }
  function drawPop(force) {
    const p = id('fxCoinPop'); if (!p || (!force && !p.classList.contains('open'))) return; const m = me();
    p.innerHTML = `<div class="stage">${coinHTML(98)}</div><div class="big">${nf(m.coins)}</div><small>FlixCoin</small><div class="fx-seg"><button type="button" data-cv="3d" class="${cv === '3d' ? 'on' : ''}">3D</button><button type="button" data-cv="2d" class="${cv === '2d' ? 'on' : ''}">2D</button></div><button type="button" class="fx-b p" data-gift ${m.gift ? '' : 'disabled'}>${m.gift ? `🎁 Günlük hediyeni al (+${DAILY})` : 'Hediyeni aldın, yarın yine gel'}</button><p>Oyun bitirince 10, kazanınca 25 coin. Masada başka insan varsa iki katı.</p>${m.guest ? `<a class="fx-b" href="profil.html?geri=${encodeURIComponent(PAGE)}">Coinlerini kaybetme, hesap aç</a>` : ''}`;
    p.onclick = async e => { const v = e.target.closest('[data-cv]'), g = e.target.closest('[data-gift]'); if (v) { cv = v.dataset.cv; set('flix_coin_view', cv); D.querySelectorAll('#fxCoin .fxc').forEach(x => { x.outerHTML = coinHTML(); }); tap(); drawPop(); } if (g && !g.disabled) { g.disabled = true; try { await FX.daily(); } catch (er) { toast(er.message); } drawPop(); } };
    const st = p.querySelector('.stage'), i = st.querySelector('flix-coin'); if (i) { let a = 0, v = 1.1, x = null, last = 0; i.hold = true; st.onpointerdown = e => { x = e.clientX; st.setPointerCapture(e.pointerId); }; st.onpointermove = e => { if (x === null) return; v = (e.clientX - x) * 1.1; a += v; x = e.clientX; }; st.onpointerup = st.onpointercancel = () => { x = null; }; (function go(t = 0) { if (!i.isConnected || !p.classList.contains('open') && last) return; last = t || 1; if (x === null) { v += ((calm() ? 0 : 1.1) - v) * 0.03; a += v; } i.a = a * Math.PI / 180; i.draw(); requestAnimationFrame(go); })(); }
  }

  // ==================== SOHBET ====================
  const QD = ['Seri Lütfen!', 'Eline sağlık', 'Bol şans', 'Tebrikler!', 'Az bekleyin']; let quick = get('flix_quick_v1', null); if (!Array.isArray(quick)) quick = [...QD]; let qr = null;
  function chat() {
    const q = id('chatQuick'), sel = id('chatTo'); if (typeof W.sendChat === 'function') { const raw0 = W.sendChat; W.sendChat = function (x) { if (acc && acc.look && acc.look.mute > Date.now() / 1000) return toast('Susturuldun, şu an yazamazsın.'); return raw0(x); }; } if (q && typeof sendChat === 'function') { qr = D.createElement('div'); qr.className = 'fx-quick'; qr.setAttribute('aria-label', 'Hazır mesajlar'); const inp = id('chatInput'), form = inp.closest('.chat-form,#chatForm') || inp.parentElement; form.before(qr); qr.onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.classList.contains('ed')) return quickEdit(true); sendChat(quick[+b.dataset.i]); }; qr.addEventListener('wheel', e => { if (qr.scrollWidth > qr.clientWidth) { qr.scrollLeft += e.deltaY + e.deltaX; e.preventDefault(); } }, { passive: false }); drawQuick(); }
    if (sel && sel.tagName === 'SELECT') { // sistemin düz listesi yerine her oyunda aynı cam liste
      const b = D.createElement('button'); b.type = 'button'; b.className = 'fx-dd'; b.setAttribute('aria-haspopup', 'listbox'); b.setAttribute('aria-expanded', 'false'); b.innerHTML = '<span></span>'; sel.classList.add('fx-hid'); sel.tabIndex = -1; sel.after(b); const l = sel.parentElement.querySelector('label'); if (l) l.removeAttribute('for');
      const list = D.createElement('div'); list.className = 'fx-pop'; list.id = 'fxDD'; list.setAttribute('role', 'listbox'); D.body.append(list); const show = () => { const o = sel.selectedOptions[0], t = o ? o.textContent : 'Herkese'; if (b.firstChild.textContent !== t) b.firstChild.textContent = t; b.classList.toggle('priv', !!sel.value); }; show(); sel.addEventListener('change', show); setInterval(show, 1000); new MutationObserver(show).observe(sel, { childList: true, subtree: true });
      dd = f => { list.classList.toggle('open', f); b.setAttribute('aria-expanded', f); if (!f) return; list.innerHTML = [...sel.options].map((o, i) => `<button type="button" role="option" data-i="${i}" aria-selected="${o.selected}" class="${o.selected ? 'on' : ''}">${esc(o.textContent)}</button>`).join(''); const r = b.getBoundingClientRect(); Object.assign(list.style, { left: r.left + 'px', width: r.width + 'px', bottom: innerHeight - r.top + 7 + 'px', top: 'auto' }); };
      b.onclick = () => { tap(); dd(!list.classList.contains('open')); }; list.onclick = e => { const o = e.target.closest('[data-i]'); if (!o) return; sel.selectedIndex = +o.dataset.i; sel.dispatchEvent(new Event('change', { bubbles: true })); show(); dd(false); }; D.addEventListener('pointerdown', e => { if (!e.target.closest('#fxDD,.fx-dd')) dd(false); }); addEventListener('resize', () => dd(false));
    }
  }
  let dd = () => {};
  const drawQuick = () => { if (qr) qr.innerHTML = '<button type="button" class="ed" title="Hazır mesajları düzenle" aria-label="Hazır mesajları düzenle">✎</button>' + quick.map((t, i) => `<button type="button" data-i="${i}">${esc(t)}</button>`).join(''); };
  function quickEdit(f) {
    let p = id('fxQM'), v = id('fxVeil'); if (!f) { if (p) { p.classList.remove('open'); v.classList.remove('open'); } return; } if (!p) { v = D.createElement('div'); v.className = 'fx-veil'; v.id = 'fxVeil'; p = D.createElement('div'); p.className = 'fx-pop'; p.id = 'fxQM'; p.setAttribute('role', 'dialog'); p.setAttribute('aria-label', 'Hazır mesajlar'); D.body.append(v, p); v.onclick = () => quickEdit(false); }
    let L = [...quick]; const draw = () => { p.innerHTML = `<h3>Hazır mesajlar</h3><p>Buradaki mesajlar bütün oyunlarda sohbetin üstünde durur. En çok 12 tane olabilir.</p>${L.map((t, i) => `<div class="r"><input class="fx-in" data-i="${i}" maxlength="60" value="${esc(t)}" aria-label="${i + 1}. mesaj"><button type="button" class="fx-b" data-x="${i}" aria-label="Sil">✕</button></div>`).join('')}<div class="r"><button type="button" class="fx-b" data-add style="flex:1" ${L.length >= 12 ? 'disabled' : ''}>+ Mesaj ekle</button><button type="button" class="fx-b" data-def>Baştakiler</button></div><button type="button" class="fx-b p" data-ok style="width:100%;margin-top:4px">Kaydet</button>`; }; draw(); p.classList.add('open'); v.classList.add('open');
    p.oninput = e => { if (e.target.dataset.i) L[+e.target.dataset.i] = e.target.value; }; p.onkeydown = e => e.stopPropagation(); p.onclick = e => { const b = e.target.closest('button'); if (!b) return; tap(); if (b.dataset.x) { L.splice(+b.dataset.x, 1); draw(); } else if ('add' in b.dataset) { L.push(''); draw(); [...p.querySelectorAll('.fx-in')].pop().focus(); } else if ('def' in b.dataset) { L = [...QD]; draw(); } else if ('ok' in b.dataset) { quick = L.map(t => t.trim()).filter(Boolean); set('flix_quick_v1', quick); drawQuick(); push(); quickEdit(false); toast('Hazır mesajların kaydedildi.'); } };
  }

  // ==================== DUYURU & ROZETLER ====================
  let dmUnread = 0, annLatest = +get('flix_ann_latest', 0) || 0;
  const annSeen = () => +get('flix_ann_seen', 0) || 0;
  const hasNewAnn = () => annLatest > annSeen();
  function markAnnSeen(idv) { if (idv > annSeen()) { set('flix_ann_seen', idv); updateBadges(); } }
  function updateBadges() {
    const db = D.querySelector('#fxDmBtn .fx-bdg'), ab = D.querySelector('#fxAnnBtn .fx-bdg'), mb = D.querySelector('#fxMoreBtn .fx-bdg');
    if (db) { db.hidden = dmUnread <= 0; db.textContent = dmUnread > 99 ? '99+' : dmUnread > 0 ? String(dmUnread) : ''; }
    if (ab) ab.hidden = !hasNewAnn();
    if (mb) mb.hidden = !(dmUnread > 0 || hasNewAnn());
    dispatchEvent(new CustomEvent('flixbadges', { detail: { dm: dmUnread, ann: hasNewAnn() } }));
  }
  function say(x) { set('flix_say_v1', x.t); const e = D.createElement('div'); e.className = 'fx-say fx-glass'; e.setAttribute('role', 'status'); e.innerHTML = '<i>📢</i><div><small>Yöneticiden duyuru</small><b></b></div><button type="button" aria-label="Kapat">✕</button>'; e.querySelector('b').textContent = x.v; D.querySelectorAll('.fx-say').forEach(o => o.remove()); D.body.append(e); e.querySelector('button').onclick = () => e.remove(); snd([660, 0.12, 0.07, 0], [880, 0.24, 0.07, 0.12]); fall(e, [{ opacity: 0, transform: 'translate(-50%,-40px) scale(.8)' }, { opacity: 1, transform: 'translate(-50%,0)' }], { duration: 520, easing: 'cubic-bezier(.3,1.4,.45,1)' }); setTimeout(() => e.remove(), 12000); }
  // Üyeler arada bir sorar: sekme açıkken 10 saniyede bir, yönetici paneli açıksa saniyede bir
  let lt = 0, asking = false; function lookSoon(ms = 1200) { clearTimeout(lt); if (token && api && !D.hidden) lt = setTimeout(pull, ms); }
  async function pull() {
    if (asking || !token || !api) return; asking = true; let next = 10000; try { const r = await call('pull', { page: PAGE.replace('.html', ''), since: get('flix_say_v1', 0) }); if (!token) return; const a = JSON.stringify([{ ...acc, look: 0 }, acc && acc.look]), b = JSON.stringify([{ ...r.me, look: 0 }, r.look]); if (a !== b) take(r.me, r.look); if (r.say) say(r.say); if (r.off) setOff(r.off); if (typeof r.dm === 'number') dmUnread = r.dm; if (typeof r.ann === 'number' && r.ann > annLatest) { annLatest = r.ann; set('flix_ann_latest', annLatest); } updateBadges(); } catch (e) { next = 45000; } finally { asking = false; lookSoon(next); }
  }
  D.addEventListener('visibilitychange', () => (D.hidden ? clearTimeout(lt) : lookSoon(600)));

  // ==================== KALICI SİTE DUYURULARI ====================
  function mountAnn(box) {
    let items = [], busy = false;
    const el = D.createElement('div'); el.className = 'fxa'; box.replaceChildren(el);
    const formHTML = () => (isAdm() ? `<form class="fxa-f"><input class="fx-in" maxlength="80" placeholder="Başlık (isteğe bağlı)" aria-label="Duyuru başlığı"><textarea class="fx-in" maxlength="1200" rows="3" placeholder="Kalıcı site duyurusu yaz..." aria-label="Duyuru metni"></textarea><div class="fxa-frow"><label class="fxa-chk"><input type="checkbox" data-pin> 📌 Sabitle</label><button class="fx-b p">Yayınla</button></div><p class="fxa-note">Kalıcı duyurular silinene kadar burada durur. Anlık geçici bildirim için 🛡️ Yönetici menüsünü kullan.</p></form>` : '');
    const rowHTML = x => `<article class="fxa-it${x.pin ? ' pin' : ''}" data-id="${x.id}"><div class="fxa-hd"><button type="button" class="av" data-u="${esc(x.name)}" aria-label="${esc(x.name)} profili">${FX.face(x.vf, x.av || '😎')}</button><div class="nm"><span data-u="${esc(x.name)}">${esc(x.name)}</span>${FX.tick(x.vf)}<small>${ago(x.t)}</small></div>${x.pin ? '<span class="fxa-pin">📌 Sabit</span>' : ''}${isAdm() ? `<div class="fxa-act"><button type="button" data-pin-t="${x.pin ? 0 : 1}">${x.pin ? 'Kaldır' : 'Sabitle'}</button><button type="button" class="d" data-del-a>Sil</button></div>` : ''}</div>${x.title ? `<h3 class="fxa-title">${esc(x.title)}</h3>` : ''}<p class="fxa-body">${esc(x.txt)}</p></article>`;
    const render = () => { el.innerHTML = `${formHTML()}<div class="fxa-ls">${items.length ? items.map(rowHTML).join('') : '<p class="em" style="text-align:center;color:#94a3b8;padding:24px 10px;margin:0">Henüz kalıcı site duyurusu yok.</p>'}</div>`; };
    const load = async () => {
      if (busy) return; busy = true;
      el.innerHTML = `${formHTML()}<div class="fxa-ls"><p class="em" style="text-align:center;color:#94a3b8;padding:20px 10px;margin:0">Yükleniyor...</p></div>`;
      try {
        const r = await call('duyuru/list');
        items = Array.isArray(r.items) ? r.items : [];
        const maxId = items.reduce((m, x) => Math.max(m, +x.id || 0), 0);
        if (maxId > annLatest) { annLatest = maxId; set('flix_ann_latest', annLatest); }
        markAnnSeen(Math.max(maxId, annLatest));
        render();
      } catch (e) { el.innerHTML = `${formHTML()}<div class="fxa-ls"><p class="em" style="text-align:center;color:#94a3b8;padding:20px 10px;margin:0">${esc(e.message)}</p></div>`; }
      finally { busy = false; }
    };
    el.addEventListener('keydown', e => e.stopPropagation());
    el.addEventListener('submit', async e => {
      e.preventDefault(); e.stopPropagation();
      const f = e.target, ti = f.querySelector('input[type=text],input:not([type])'), tx = f.querySelector('textarea'), pk = f.querySelector('[data-pin]'), bt = f.querySelector('button.p');
      if (!tx.value.trim()) return tx.focus();
      bt.disabled = true;
      try {
        const r = await call('admin/duyuru', { title: ti.value, txt: tx.value, pin: pk.checked ? 1 : 0 });
        const it = r.item;
        if (it && it.id) { if (it.id > annLatest) { annLatest = it.id; set('flix_ann_latest', annLatest); } markAnnSeen(it.id); }
        items.unshift(it); items.sort((a, b) => (b.pin ? 1 : 0) - (a.pin ? 1 : 0) || b.id - a.id);
        render(); toast('Kalıcı duyuru yayınlandı.'); snd([660, 0.1, 0.06, 0], [990, 0.16, 0.06, 0.08]);
      } catch (er) { toast(er.message); bt.disabled = false; }
    });
    el.addEventListener('click', async e => {
      const q = s => e.target.closest(s), art = q('.fxa-it'), did = art && +art.dataset.id; let b;
      if ((b = q('[data-pin-t]'))) {
        const p = +b.dataset.pinT; b.disabled = true;
        try { await call('admin/duyuru/pin', { id: did, pin: p }); const x = items.find(i => i.id === did); if (x) x.pin = !!p; items.sort((a, c) => (c.pin ? 1 : 0) - (a.pin ? 1 : 0) || c.id - a.id); render(); toast(p ? 'Duyuru sabitlendi.' : 'Sabitleme kaldırıldı.'); }
        catch (er) { toast(er.message); b.disabled = false; }
      } else if ((b = q('[data-del-a]'))) {
        if (!b.dataset.s) { b.dataset.s = 1; b.textContent = 'Emin misin?'; setTimeout(() => { delete b.dataset.s; b.textContent = 'Sil'; }, 3000); return; }
        b.disabled = true;
        try { await call('admin/duyuru/del', { id: did }); items = items.filter(i => i.id !== did); render(); toast('Duyuru silindi.'); }
        catch (er) { toast(er.message); b.disabled = false; }
      }
    });
    load();
    return { reload: load };
  }
  function openAnnModal() {
    let v = id('fxAnnM');
    const shut = () => { if (v) v.classList.remove('open'); };
    if (!v) {
      v = D.createElement('div'); v.id = 'fxAnnM';
      v.innerHTML = '<div role="dialog" aria-modal="true" aria-label="Site Duyuruları"><div class="fxm-hd"><h2>📢 Site Duyuruları</h2><button type="button" data-shut aria-label="Kapat">✕</button></div><div class="fxm-bd"></div></div>';
      D.body.append(v);
      v.addEventListener('pointerdown', e => { if (e.target === v) shut(); });
      v.querySelector('[data-shut]').onclick = shut;
      D.addEventListener('keydown', e => { if (e.key === 'Escape' && v.classList.contains('open')) shut(); });
    }
    v.classList.add('open');
    mountAnn(v.querySelector('.fxm-bd'));
  }

  // ==================== ÖZEL SOHBET (DM) ====================
  function mountDm(box, initPeer) {
    let alive = true, peer = null, chats = [], found = [], msgs = [], more = false, qText = '', qT = 0, pollT = 0, busySend = false, curSig = '';
    const el = D.createElement('div'); box.replaceChildren(el);
    if (me().guest) {
      el.className = 'fxdm-gs';
      el.innerHTML = `<p>Diğer üyelerle özel mesajlaşmak için oturum açmalısın.</p><a class="fx-b p" href="profil${CLEAN ? '' : '.html'}?geri=${encodeURIComponent(PAGE)}">Oturum aç</a>`;
      return { open() {}, reload() {}, destroy() { alive = false; } };
    }
    el.className = 'fxdm';
    el.innerHTML = `<div class="fxdm-s"><div class="fxdm-q"><input class="fx-in" maxlength="20" placeholder="Üye ara..." aria-label="Üye ara"></div><div class="fxdm-ls"><div class="fxdm-empty">Yükleniyor...</div></div></div><div class="fxdm-r"><div class="fxdm-empty">Sol listeden bir sohbet seç veya üye arayıp yeni mesaj başlat.</div></div>`;
    const lsEl = el.querySelector('.fxdm-ls'), rEl = el.querySelector('.fxdm-r'), qIn = el.querySelector('.fxdm-q input');
    const avHTML = (x) => `<span class="fxdm-av">${FX.face(x.vf, x.av || '😎')}${x.on ? '<u></u>' : ''}</span>`;
    const drawList = () => {
      const activeName = peer ? peer.name.toLowerCase() : '';
      const row = (x, isChat) => `<button type="button" class="fxdm-row${x.name.toLowerCase() === activeName ? ' on' : ''}" data-peer="${esc(x.name)}">${avHTML(x)}<span class="fxdm-meta"><b>${esc(x.name)}${FX.tick(x.vf)}</b><small>${isChat ? esc((x.mine ? 'Sen: ' : '') + x.txt.replace(/\s+/g, ' ')) : (x.on ? 'Çevrimiçi' : 'Sohbet başlat')}</small></span>${isChat ? `<span class="fxdm-side"><time>${ago(x.t)}</time>${x.un ? `<span class="fxdm-un">${x.un > 99 ? '99+' : x.un}</span>` : ''}</span>` : ''}</button>`;
      let html = '';
      if (qText) {
        html += `<div class="fxdm-sec">Arama sonuçları</div>` + (found.length ? found.map(u => row(u, false)).join('') : '<div class="fxdm-empty" style="padding:14px 8px">Üye bulunamadı.</div>');
      } else {
        html += chats.length ? chats.map(c => row(c, true)).join('') : '<div class="fxdm-empty" style="padding:18px 10px">Henüz özel sohbetin yok.<br>Yukarıdan üye ara.</div>';
      }
      lsEl.innerHTML = html;
    };
    const msgHTML = m => `<div class="fxdm-b ${m.mine ? 'me' : 'th'}" data-mid="${m.id}"><p>${esc(m.txt)}</p><div class="ft"><span>${ago(m.t)}</span>${m.mine ? `<span>${m.r ? '✓✓' : '✓'}</span>` : ''}${m.own ? '<button type="button" data-delm>Sil</button>' : ''}</div></div>`;
    const drawThread = (scrollMode) => {
      if (!peer) { el.classList.remove('open-chat'); rEl.innerHTML = '<div class="fxdm-empty">Sol listeden bir sohbet seç veya üye arayıp yeni mesaj başlat.</div>'; return; }
      el.classList.add('open-chat');
      const oldMs = rEl.querySelector('.fxdm-ms');
      const nearBot = !oldMs || oldMs.scrollHeight - oldMs.scrollTop - oldMs.clientHeight < 90;
      const prevH = oldMs ? oldMs.scrollHeight : 0, prevTop = oldMs ? oldMs.scrollTop : 0;
      const sig = JSON.stringify([peer.name, peer.on, more, msgs.map(m => [m.id, m.r, m.txt])]);
      if (sig === curSig && scrollMode === 'poll') return;
      curSig = sig;
      if (!rEl.querySelector('.fxdm-hd') || rEl.dataset.p !== peer.name) {
        rEl.dataset.p = peer.name;
        rEl.innerHTML = `<div class="fxdm-hd"><button type="button" class="fxdm-back" data-back aria-label="Listeye dön">←</button>${avHTML(peer)}<div class="nm" data-u="${esc(peer.name)}"><b>${esc(peer.name)}${FX.tick(peer.vf)}</b><small>${peer.on ? 'Çevrimiçi' : 'Üye'}</small></div></div><div class="fxdm-ms"></div><form class="fxdm-cf"><textarea class="fx-in" maxlength="500" rows="1" placeholder="Mesaj yaz..." aria-label="Özel mesaj"></textarea><button class="fx-b p">Gönder</button></form>`;
      } else {
        rEl.querySelector('.fxdm-hd small').textContent = peer.on ? 'Çevrimiçi' : 'Üye';
        const dot = rEl.querySelector('.fxdm-hd .fxdm-av u');
        if (peer.on && !dot) rEl.querySelector('.fxdm-hd .fxdm-av').insertAdjacentHTML('beforeend', '<u></u>');
        else if (!peer.on && dot) dot.remove();
      }
      const ms = rEl.querySelector('.fxdm-ms');
      ms.innerHTML = (more ? '<button type="button" class="fx-b fxdm-old" data-old>Daha eski mesajlar</button>' : '') + (msgs.length ? msgs.map(msgHTML).join('') : `<div class="fxdm-empty">Henüz mesaj yok. İlk mesajı gönder!</div>`);
      if (scrollMode === 'top') ms.scrollTop = ms.scrollHeight - prevH + prevTop;
      else if (scrollMode === 'force' || nearBot) ms.scrollTop = ms.scrollHeight;
    };
    const loadList = async () => {
      try {
        const r = await call('dm/list');
        if (!alive) return;
        chats = Array.isArray(r.chats) ? r.chats : [];
        dmUnread = chats.reduce((s, c) => s + (+c.un || 0), 0);
        updateBadges();
        drawList();
      } catch (e) {}
    };
    const search = async q => {
      try {
        const r = await call('dm/find', { q });
        if (!alive || qText !== q) return;
        found = Array.isArray(r.users) ? r.users : [];
        drawList();
      } catch (e) { toast(e.message); }
    };
    const openPeer = async (name, mode = 'force') => {
      if (!name) return;
      try {
        const r = await call('dm/get', { name });
        if (!alive) return;
        const switched = !peer || peer.name.toLowerCase() !== r.peer.name.toLowerCase();
        peer = r.peer;
        msgs = Array.isArray(r.msgs) ? r.msgs : [];
        more = !!r.more;
        drawThread(switched ? 'force' : mode);
        if (switched) { qText = ''; qIn.value = ''; loadList(); const tx = rEl.querySelector('textarea'); if (tx && innerWidth > 640) tx.focus(); }
        else drawList();
      } catch (e) { toast(e.message); }
    };
    const loadOld = async () => {
      if (!peer || !msgs.length) return;
      try {
        const r = await call('dm/get', { name: peer.name, before: msgs[0].id });
        if (!alive) return;
        msgs = [...(r.msgs || []), ...msgs];
        more = !!r.more;
        drawThread('top');
      } catch (e) { toast(e.message); }
    };
    qIn.addEventListener('input', () => {
      qText = qIn.value.trim();
      clearTimeout(qT);
      if (!qText) { found = []; drawList(); return; }
      qT = setTimeout(() => search(qText), 250);
    });
    el.addEventListener('keydown', e => {
      e.stopPropagation();
      if (e.target.tagName === 'TEXTAREA' && e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        e.target.form.requestSubmit();
      }
    });
    el.addEventListener('input', e => {
      if (e.target.tagName === 'TEXTAREA') {
        e.target.style.height = 'auto';
        e.target.style.height = Math.min(120, e.target.scrollHeight + 2) + 'px';
      }
    });
    el.addEventListener('submit', async e => {
      e.preventDefault(); e.stopPropagation();
      if (!peer || busySend) return;
      const tx = rEl.querySelector('textarea'), bt = rEl.querySelector('.fxdm-cf button'), val = tx.value.trim();
      if (!val) return tx.focus();
      busySend = true; bt.disabled = true;
      try {
        const r = await call('dm/send', { name: peer.name, txt: val });
        if (!alive) return;
        msgs.push(r.msg);
        tx.value = ''; tx.style.height = 'auto';
        curSig = '';
        drawThread('force');
        loadList();
      } catch (er) { toast(er.message); }
      finally { busySend = false; bt.disabled = false; tx.focus(); }
    });
    el.addEventListener('click', async e => {
      const q = s => e.target.closest(s); let b;
      if ((b = q('[data-peer]'))) { tap(); openPeer(b.dataset.peer, 'force'); }
      else if (q('[data-back]')) { peer = null; curSig = ''; rEl.dataset.p = ''; el.classList.remove('open-chat'); drawList(); }
      else if (q('[data-old]')) loadOld();
      else if ((b = q('[data-delm]'))) {
        if (!b.dataset.s) { b.dataset.s = 1; b.textContent = 'Emin misin?'; setTimeout(() => { delete b.dataset.s; b.textContent = 'Sil'; }, 3000); return; }
        const mid = +b.closest('[data-mid]').dataset.mid;
        try { await call('dm/del', { id: mid }); msgs = msgs.filter(m => m.id !== mid); curSig = ''; drawThread('poll'); loadList(); }
        catch (er) { toast(er.message); }
      }
    });
    pollT = setInterval(() => {
      if (!alive || !el.isConnected || D.hidden) return;
      if (peer) openPeer(peer.name, 'poll');
      loadList();
    }, 3500);
    loadList();
    if (initPeer) openPeer(initPeer, 'force');
    return {
      open: name => openPeer(name, 'force'),
      reload: () => { loadList(); if (peer) openPeer(peer.name, 'poll'); },
      destroy: () => { alive = false; clearInterval(pollT); clearTimeout(qT); }
    };
  }
  let activeDmModalCtrl = null;
  function openDmModal(peerName) {
    let v = id('fxDmM');
    const shut = () => {
      if (v) v.classList.remove('open');
      if (activeDmModalCtrl) { activeDmModalCtrl.destroy(); activeDmModalCtrl = null; }
    };
    if (!v) {
      v = D.createElement('div'); v.id = 'fxDmM';
      v.innerHTML = '<div role="dialog" aria-modal="true" aria-label="Özel Sohbet"><div class="fxm-hd"><h2>💬 Özel Sohbet</h2><button type="button" data-shut aria-label="Kapat">✕</button></div><div class="fxm-bd"></div></div>';
      D.body.append(v);
      v.addEventListener('pointerdown', e => { if (e.target === v) shut(); });
      v.querySelector('[data-shut]').onclick = shut;
      D.addEventListener('keydown', e => { if (e.key === 'Escape' && v.classList.contains('open')) shut(); });
    }
    if (activeDmModalCtrl) activeDmModalCtrl.destroy();
    v.classList.add('open');
    activeDmModalCtrl = mountDm(v.querySelector('.fxm-bd'), peerName);
  }

  // ==================== AÇIK / KAPALI OYUNLAR ====================
  let off = get('flix_off_v1', []); if (!Array.isArray(off)) off = []; const isAdm = () => !!acc && acc.role === 'admin'; let warned = false;
  function setOff(L) { off = L; set('flix_off_v1', L); drawOff(); }
  function drawOff() {
    if (PAGE === 'games.html') D.querySelectorAll('#gamesGrid .game-card').forEach(c => {
      const a = c.querySelector('a.theme-btn-primary'), k = c.dataset.k || (c.dataset.k = (a.getAttribute('href') || '').replace(/\.html.*/, '')), o = off.includes(k), A = isAdm(); let b = c.querySelector('.fx-st'); if (!b) { const s = c.querySelector('.top-3.left-3'); if (!s) return; b = D.createElement('button'); b.type = 'button'; b.className = 'fx-st'; s.replaceWith(b); b.onclick = () => flip(k, b); }
      if (!a.dataset.h) { a.dataset.h = a.getAttribute('href'); a.dataset.t = a.innerHTML; } b.classList.toggle('no', o); b.disabled = !A; b.classList.toggle('sw', A); b.innerHTML = (A ? '<i></i>' : '') + (o ? 'Pasif' : 'Aktif'); if (A) { b.setAttribute('role', 'switch'); b.setAttribute('aria-checked', !o); b.title = o ? 'Oyunu aç' : 'Oyunu kapat'; } c.classList.toggle('fx-no', o);
      if (o && !A) { a.removeAttribute('href'); a.setAttribute('aria-disabled', 'true'); a.textContent = 'Şu an kapalı'; } else { a.setAttribute('href', a.dataset.h); a.removeAttribute('aria-disabled'); a.innerHTML = a.dataset.t; }
    });
    const k = PAGE.replace('.html', ''), here = off.includes(k), w = id('fxClosed'); let play = false; try { play = !!(S && S.started); } catch (e) {} // başlamış oyun yarıda kesilmez
    if (here && isAdm()) { if (!warned) { warned = true; toast('Bu oyun pasif. Yönetici olduğun için girebiliyorsun.'); } }
    if (here && !isAdm() && !play) { if (!w) { const e = D.createElement('div'); e.id = 'fxClosed'; e.innerHTML = '<div class="fx-glass"><i>🔒</i><h2>Bu oyun şu an kapalı</h2><a class="fx-b p" href="games.html">Diğer oyunlar</a></div>'; tidy(e.querySelector('a')); D.body.append(e); } } else if (w) w.remove();
  }
  async function flip(k, b) { b.disabled = true; try { setOff((await call('admin/game', { k, on: off.includes(k) ? 1 : 0 })).off); toast(off.includes(k) ? 'Oyun pasif oldu.' : 'Oyun aktif oldu.'); tap(); } catch (e) { toast(e.message); drawOff(); } }
  const askOff = () => { if (!api || D.hidden) return; fetch(photo('').replace('foto=', 'durum=1')).then(r => r.json()).then(r => { if (Array.isArray(r.off)) setOff(r.off); if (typeof r.ann === 'number' && r.ann > annLatest) { annLatest = r.ann; set('flix_ann_latest', annLatest); updateBadges(); } }).catch(() => {}); };

  function levelUp(L) { const e = D.createElement('div'); e.className = 'fx-up'; e.setAttribute('role', 'status'); e.innerHTML = `<div style="--h:${lvHue(L)}"><small>Seviye atladın</small><b>${L}</b><span>+25 FlixCoin</span></div>`; D.body.append(e); snd([523, 0.14, 0.07, 0], [659, 0.14, 0.07, 0.11], [784, 0.14, 0.07, 0.22], [1047, 0.4, 0.08, 0.33]); fall(e.firstChild, [{ opacity: 0, transform: 'scale(.4) rotate(-9deg)' }, { opacity: 1, transform: 'none' }], { duration: 650, easing: 'cubic-bezier(.3,1.5,.45,1)' }); setTimeout(() => { const q = fall(e, [{ opacity: 1 }, { opacity: 0 }], { duration: 350, fill: 'forwards' }); q ? (q.onfinish = q.oncancel = () => e.remove()) : e.remove(); }, 3000); }

  // ==================== MİNİ PROFİL ====================
  const PNM = { index: 'Ana sayfada', games: 'Oyun merkezinde', profil: 'Profilde', sosyal: 'Akışta', oyun: 'FlixPoly oynuyor', okey: 'Okey oynuyor', pisti: 'Pişti oynuyor', uno: 'Tek oynuyor', blackjack: 'Blackjack oynuyor', kizmabirader: 'Kızma Birader oynuyor', adamasmaca: 'Adam Asmaca oynuyor', ciz: 'Çiz oynuyor', vampirkoylu: 'Vampir Köylü oynuyor', dnd: 'DnD oynuyor', satranc: 'Satranç oynuyor', mayin: 'Mayın Tarlası oynuyor', rulet: 'Rulet oynuyor', slot: 'Slot Makinesi oynuyor' };
  const proUrl = n => 'profil' + (CLEAN ? '' : '.html') + '?u=' + encodeURIComponent(n);
  async function card(n) {
    let v = id('fxCard'); if (!v) { v = D.createElement('div'); v.id = 'fxCard'; v.innerHTML = '<div role="dialog" aria-label="Mini profil"></div>'; D.body.append(v); v.addEventListener('pointerdown', e => { if (e.target === v) { e.stopPropagation(); close(); } }); D.addEventListener('keydown', e => { if (e.key === 'Escape' && v.classList.contains('open')) close(); }); }
    const b = v.firstChild, close = () => { v.classList.remove('open'); v.n = ''; const pd = v._prevDlg; v._prevDlg = null; if (pd && pd.isConnected && !pd.open) try { pd.showModal(); } catch (e) {} };
    if (!v.classList.contains('open')) { const openDlg = D.querySelector('dialog[open]'); if (openDlg) { v._prevDlg = openDlg; openDlg.close(); } }
    v.n = n; b.innerHTML = `<button type="button" class="x" aria-label="Kapat">✕</button><div class="ld">${esc(n)}</div>`; v.classList.add('open'); b.onclick = null; b.querySelector('.x').onclick = close; let p; try { p = await call('profile', { name: n }); } catch (e) { if (v.n === n) b.querySelector('.ld').textContent = e.message; return; } if (v.n !== n) return;
    const S = Object.entries(p.stats), T = S.reduce((a, [, s]) => { a.p += s.p; a.w += s.w; return a; }, { p: 0, w: 0 }), fav = S.sort((a, c) => c[1].p - a[1].p)[0], pc = Math.round((p.xp - p.from) / (p.to - p.from) * 100);
    b.innerHTML = `<button type="button" class="x" aria-label="Kapat">✕</button><div class="tp"><span class="pf">${FX.face(p.vf, p.av || '😎')}${p.on ? '<u></u>' : ''}</span><div><b>${esc(p.name)}${tickSVG(p.role)}</b><small>${p.on ? PNM[p.page] || 'Sitede' : p.role === 'admin' ? 'Yönetici' : 'Üye'}</small></div></div>${p.bio ? `<p>${esc(p.bio)}</p>` : ''}<div class="lb" style="--h:${lvHue(p.level)}"><b>Seviye ${p.level}</b><small>${nf(p.xp - p.from)} / ${nf(p.to - p.from)}</small><i><u style="width:${pc}%"></u></i></div><div class="st"><div><b>${nf(T.p)}</b><small>Oyun</small></div><div><b>${nf(T.w)}</b><small>Galibiyet</small></div><div><b>${nf(p.posts)}</b><small>Gönderi</small></div></div>${fav && fav[1].p ? `<small class="fv">En çok ${GN[fav[0]] || ''} oynuyor</small>` : ''}${acc && p.name.toLowerCase() !== acc.name.toLowerCase() ? `<button type="button" class="fx-b p" data-dm="${esc(p.name)}" style="width:100%;margin-bottom:6px">💬 Mesaj gönder</button>` : ''}<a class="fx-b p" target="_blank" rel="noopener" href="${proUrl(p.name)}">Profili büyüt ↗</a>${isAdm() && p.role !== 'admin' ? `<div class="fx-two"><button type="button" class="fx-b" data-m>${p.mute ? 'Sesini aç' : 'Sustur'}</button><button type="button" class="fx-b" data-b>${p.ban ? 'Yasağı kaldır' : 'Yasakla'}</button></div>` : ''}`;
    b.querySelector('.x').onclick = close; const DM = b.querySelector('[data-dm]'), M = b.querySelector('[data-m]'), B = b.querySelector('[data-b]'); if (DM) DM.onclick = () => { v._prevDlg = null; close(); openDmModal(p.name); }; if (M) M.onclick = async () => { try { await call('admin/mute', { id: p.id, min: p.mute ? 0 : -1 }); toast(p.name + (p.mute ? ' yeniden yazabilir.' : ' susturuldu.')); card(n); } catch (e) { toast(e.message); } }; if (B) B.onclick = async () => { try { await call('admin/ban', { id: p.id, ban: p.ban ? 0 : 1 }); toast(p.name + (p.ban ? ' için yasak kalktı.' : ' yasaklandı.')); card(n); } catch (e) { toast(e.message); } };
  }
  // Oyunda, sohbette ya da akışta bir üyenin adına ya da fotoğrafına dokununca açılır
  D.addEventListener('click', e => {
    const x = e.target.closest && e.target.closest('[data-u],.seat .face,.seat .who,.chat-author,.p-name,.seat-name,.p-av,.room-seat .av,.room-seat .nm'); if (!x || e.target.closest('#fxCard') || (e.target.closest('button,a,[data-act],[data-tap],[data-hp]') && !e.target.closest('[data-u]'))) return;
    let u = x.closest('[data-u]'); if (!u) { const box = x.closest('.seat,.p-card,.room-seat,.chat-author,.seat-name,.player-plate,.hud-seat') || x.parentElement; const L = box.querySelectorAll('[data-u]'); u = L.length === 1 ? L[0] : null; } if (!u) return; e.preventDefault(); e.stopPropagation(); tap(); card(u.dataset.u);
  }, true);

  // ==================== AKIŞ: sosyal.html ve profil sayfası ortak kullanır ====================
  function shrink(f, max, lim) { return new Promise((ok, no) => { const m = new Image(), u = URL.createObjectURL(f); m.onerror = () => { URL.revokeObjectURL(u); no(new Error('Bu dosya açılamadı. JPG ya da PNG bir fotoğraf dene.')); }; m.onload = () => { let k = Math.min(1, max / Math.max(m.naturalWidth, m.naturalHeight)), q = 0.82, s; do { const c = D.createElement('canvas'); c.width = Math.max(1, Math.round(m.naturalWidth * k)); c.height = Math.max(1, Math.round(m.naturalHeight * k)); const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.imageSmoothingQuality = 'high'; x.drawImage(m, 0, 0, c.width, c.height); s = c.toDataURL('image/jpeg', q); if (q > 0.5) q -= 0.1; else k *= 0.8; } while (s.length > lim && k > 0.05); URL.revokeObjectURL(u); ok(s); }; m.src = u; }); }
  FX.wall = (box, o = {}) => {
    let posts = [], more = false, busy = false, img = '', filter = 'all', compact = !!get('flix_feed_compact', 0); const el = D.createElement('div'); el.className = 'fxw' + (compact ? ' compact' : ''); box.replaceChildren(el);
    const who = p => `<button type="button" class="av" data-u="${esc(p.name)}" aria-label="${esc(p.name)} profili">${FX.face(p.vf, p.av || '😎')}</button><div class="nm"><span data-u="${esc(p.name)}">${esc(p.name)}</span>${FX.tick(p.vf)}<small>${ago(p.t)}</small></div>`;
    const one = p => `<article class="po${p.img ? ' has-img' : ''}" data-id="${p.id}"><header>${who(p)}${p.own ? '<button type="button" class="dl" data-del aria-label="Gönderiyi sil">Sil</button>' : ''}</header>${p.txt ? `<p>${esc(p.txt)}</p>` : ''}${p.img ? `<button type="button" class="ph-wrap" data-zoom aria-label="Fotoğrafı büyüt"><img class="ph" src="${photo(p.img)}" alt="${esc(p.name)} tarafından paylaşılan fotoğraf" loading="lazy"><span class="ph-z">Büyüt ↗</span></button>` : ''}<footer><button type="button" class="lk ${p.me ? 'on' : ''}" data-lk aria-pressed="${p.me}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.300C5 15.600 3 12.300 3 9a4.700 4.700 0 0 1 9-2 4.700 4.700 0 0 1 9 2c0 3.300-2 6.600-9 11.300Z"/></svg><span>${p.lk || ''}</span></button><button type="button" data-cm aria-expanded="false"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5.500h16v11H12.500L8 20.500v-4H4Z"/></svg><span>${p.cm || ''}</span></button></footer><div class="cs" hidden></div></article>`;
    const compose = () => { const m = me(); return o.write === false ? '' : m.guest ? `<div class="wr gs"><p>Paylaşım yapmak, beğenmek ve yorum yazmak için hesabın olmalı.</p><a class="fx-b p" href="profil${CLEAN ? '' : '.html'}?geri=${encodeURIComponent(PAGE)}">Oturum aç</a></div>` : `<form class="wr"><span class="av">${FX.face(myVf(), get('flix_avatar', null) || '😎')}</span><div><textarea class="fx-in" maxlength="400" rows="2" placeholder="Ne düşünüyorsun ${esc(m.name)}?" aria-label="Yeni gönderi"></textarea><div class="pv" hidden><img alt="Eklenen fotoğraf"><button type="button" data-noimg aria-label="Fotoğrafı çıkar">✕</button></div><div class="br"><button type="button" class="fx-b" data-img>🖼️ Fotoğraf</button><button class="fx-b p">Paylaş</button></div></div></form>`; };
    const bar = () => { const nImg = posts.filter(x => x.img).length, nTxt = posts.length - nImg; return `<div class="fxw-tabs"><button type="button" class="fxw-f${filter === 'all' ? ' on' : ''}" data-ff="all">Tümü<b>${posts.length}</b></button><button type="button" class="fxw-f${filter === 'img' ? ' on' : ''}" data-ff="img">Fotoğraflı<b>${nImg}</b></button><button type="button" class="fxw-f${filter === 'txt' ? ' on' : ''}" data-ff="txt">Yazılar<b>${nTxt}</b></button></div><button type="button" class="fxw-f${compact ? ' on' : ''}" data-fc aria-pressed="${compact}">Kompakt</button>`; };
    const list = () => { el.classList.toggle('compact', compact); const br = el.querySelector('.fxw-bar'); if (br) br.innerHTML = bar(); const shown = filter === 'img' ? posts.filter(x => x.img) : filter === 'txt' ? posts.filter(x => !x.img) : posts; el.querySelector('.ls').innerHTML = shown.length ? shown.map(one).join('') + (more ? '<button type="button" class="fx-b mr" data-more>Daha fazla</button>' : '') : `<p class="em">${posts.length ? 'Bu filtrede gönderi yok.' : o.name ? 'Henüz gönderi yok.' : 'Akış boş. İlk gönderiyi sen paylaş.'}</p>`; };
    const load = async add => { if (busy) return; busy = true; try { const r = await call('feed', { name: o.name, before: add && posts.length ? posts[posts.length - 1].id : 0 }); posts = add ? [...posts, ...r.posts] : r.posts; more = r.more; list(); } catch (e) { if (!add) el.querySelector('.ls').innerHTML = `<p class="em">${esc(e.message)}</p>`; else toast(e.message); } finally { busy = false; } };
    const coms = async a => { const c = a.querySelector('.cs'), id = +a.dataset.id; try { const r = await call('coms', { id }); c.innerHTML = r.coms.map(x => `<div class="cc" data-c="${x.id}">${who(x)}${x.own ? '<button type="button" class="dl" data-delc aria-label="Yorumu sil">Sil</button>' : ''}<p>${esc(x.txt)}</p></div>`).join('') + (me().guest ? '' : '<form class="cf"><input class="fx-in" maxlength="240" placeholder="Yorum yaz..." aria-label="Yorum"><button class="fx-b p">Gönder</button></form>') || '<p class="em">Henüz yorum yok.</p>'; const p = posts.find(x => x.id === id); if (p) { p.cm = r.coms.length; a.querySelector('[data-cm] span').textContent = p.cm || ''; } } catch (e) { toast(e.message); } };
    const head = () => { el.innerHTML = `<div class="tw">${compose()}</div><div class="fxw-bar">${bar()}</div><div class="ls"><p class="em">Yükleniyor...</p></div>`; }; head(); load();
    el.addEventListener('submit', async e => {
      e.preventDefault(); e.stopPropagation(); const f = e.target; if (f.classList.contains('cf')) { const i = f.querySelector('input'), a = f.closest('.po'), v = i.value.trim(); if (!v) return; i.disabled = true; try { await call('com', { id: +a.dataset.id, txt: v }); await coms(a); a.querySelector('.cf input').focus(); } catch (er) { toast(er.message); i.disabled = false; } return; }
      const x = f.querySelector('textarea'), b = f.querySelector('.br .p'); if (!x.value.trim() && !img) return x.focus(); b.disabled = true; try { const r = await call('post', { txt: x.value, img }); posts.unshift(r.post); img = ''; el.querySelector('.tw').innerHTML = compose(); list(); fall(el.querySelector('.po'), [{ opacity: 0, transform: 'translateY(-22px) scale(.96)' }, { opacity: 1, transform: 'none' }], { duration: 480, easing: 'cubic-bezier(.3,1.3,.45,1)' }); snd([660, 0.1, 0.06, 0], [990, 0.16, 0.06, 0.08]); } catch (er) { toast(er.message); b.disabled = false; }
    });
    el.addEventListener('keydown', e => e.stopPropagation()); el.addEventListener('input', e => { if (e.target.tagName === 'TEXTAREA') { e.target.style.height = 'auto'; e.target.style.height = Math.min(220, e.target.scrollHeight + 2) + 'px'; } });
    el.addEventListener('click', async e => {
      const q = s => e.target.closest(s), a = q('.po'), id = a && +a.dataset.id, p = posts.find(x => x.id === id); let b;
      if ((b = q('[data-ff]'))) { filter = b.dataset.ff; tap(); return list(); }
      if (q('[data-fc]')) { compact = !compact; set('flix_feed_compact', compact ? 1 : 0); tap(); return list(); }
      if (q('[data-more]')) return load(true); if (q('[data-noimg]')) { img = ''; el.querySelector('.pv').hidden = true; return; }
      if (q('[data-img]')) { const i = D.createElement('input'); i.type = 'file'; i.accept = 'image/*'; i.hidden = true; D.body.append(i); i.onchange = async () => { const f = i.files[0]; i.remove(); if (!f) return; try { img = await shrink(f, 1080, 250000); const v = el.querySelector('.pv'); v.hidden = false; v.querySelector('img').src = img; } catch (er) { toast(er.message); } }; return i.click(); }
      if ((b = q('[data-lk]'))) { if (me().guest) return toast('Beğenmek için oturum aç.'); p.me = !p.me; p.lk += p.me ? 1 : -1; const s = () => { b.classList.toggle('on', p.me); b.setAttribute('aria-pressed', p.me); b.querySelector('span').textContent = p.lk || ''; }; s(); if (p.me) fall(b.querySelector('svg'), [{ transform: 'scale(.5)' }, { transform: 'scale(1.35)' }, { transform: 'none' }], { duration: 420 }); tap(); try { p.lk = (await call('like', { id, on: p.me ? 1 : 0 })).lk; s(); } catch (er) { p.me = !p.me; p.lk += p.me ? 1 : -1; s(); toast(er.message); } }
      if ((b = q('[data-cm]'))) { const c = a.querySelector('.cs'); c.hidden = !c.hidden; b.setAttribute('aria-expanded', !c.hidden); if (!c.hidden) coms(a); }
      if ((b = q('[data-del],[data-delc]'))) { if (!b.dataset.s) { b.dataset.s = 1; b.textContent = 'Emin misin?'; setTimeout(() => { delete b.dataset.s; b.textContent = 'Sil'; }, 3000); return; } try { if ('delc' in b.dataset) { await call('delcom', { id: +b.closest('.cc').dataset.c }); coms(a); } else { await call('delpost', { id }); posts = posts.filter(x => x.id !== id); list(); } } catch (er) { toast(er.message); } }
      if (q('[data-zoom],img.ph')) { const v = D.createElement('div'); v.className = 'fxz'; v.setAttribute('role', 'dialog'); v.setAttribute('aria-label', 'Fotoğraf önizleme'); v.innerHTML = `<button type="button" class="fxz-x" aria-label="Kapat">✕ Kapat</button><img src="${photo(p.img)}" alt="">`; const shut = () => { removeEventListener('keydown', onK); v.remove(); }; const onK = ev => { if (ev.key === 'Escape') shut(); }; v.onclick = shut; addEventListener('keydown', onK); D.body.append(v); }
    });
    return { reload: () => { el.querySelector('.tw').innerHTML = compose(); load(); } };
  };

  // ==================== DEVAM EDEN OYUNLARIM ====================
  // Sayfalar FX.active.save(...) ile yazar; yarım kalan oyun sağ altta görünür, "Dön" kaldığı yerden açar
  const AK = 'flix_active_v1', AT = 43200, ALLOW_GAMES = new Set(['okey', 'oyun', 'pisti', 'uno', 'blackjack', 'kizmabirader', 'adamasmaca', 'ciz', 'vampirkoylu', 'dnd', 'satranc', 'mayin', 'rulet', 'slot']), acts = () => { const o = get(AK, {}); const n = Date.now() / 1000; return o && typeof o === 'object' ? Object.fromEntries(Object.entries(o).filter(([k, v]) => ALLOW_GAMES.has(k) && v && n - v.t < AT)) : {}; };
  const tab = (k, v) => { try { if (v === undefined) return JSON.parse(sessionStorage.getItem(k)); sessionStorage.setItem(k, JSON.stringify(v)); } catch (e) { return null; } };
  FX.active = {
    // Aynı tarayıcıda iki sekme açıksa her sekme kendi koltuğunu hatırlar
    save(o) { const a = acts(), k = PAGE.replace('.html', ''); a[k] = { ...o, t: Math.floor(Date.now() / 1000), s: Date.now() }; set(AK, a); tab('flix_tab_' + k, a[k]); }, get() { const k = PAGE.replace('.html', ''), a = acts()[k] || null, t = tab('flix_tab_' + k); return a && t && t.code === a.code ? t : a; }, drop(k = PAGE.replace('.html', '')) { const a = acts(); delete a[k]; set(AK, a); try { localStorage.removeItem('flix_save_' + k); } catch (e) {} drawAct(); },
    keep(data) { const k = 'flix_save_' + PAGE.replace('.html', ''); tab(k, data); try { localStorage.setItem(k, JSON.stringify(data)); return true; } catch (e) { return false; } }, load() { const k = 'flix_save_' + PAGE.replace('.html', ''), l = get(k, null), t = tab(k); return l && t && (t.code || '') === (l.code || '') ? t : l; }, draw: () => drawAct()
  };
  // Biten odalar sunucuya yazılır; o sırada dışarıda olan oyuncuya artık "Dön" gösterilmez
  const roomApi = async d => { if (!api) return []; try { const r = await fetch(api + (api.endsWith('=') ? '' : '/api/') + 'oda', { method: 'POST', keepalive: true, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(d) }); return r.ok ? (await r.json()).son || [] : []; } catch (e) { return []; } };
  FX.room = { end: (code, k = PAGE.replace('.html', '')) => roomApi({ k: [k + ':' + code], son: 1 }) };
  async function dropEnded() { const a = acts(), K = Object.keys(a).filter(k => a[k].code).map(k => k + ':' + a[k].code); if (!K.length) return; (await roomApi({ k: K })).forEach(x => { const [k, c] = x.split(':'), n = acts()[k]; if (n && n.code === c) FX.active.drop(k); }); }
  async function resume() { const o = FX.active.get(); if (o && o.code) { await dropEnded(); if (!FX.active.get()) return toast('Oyun bitti, oda kapandı.'); } dispatchEvent(new Event('flixresume')); }
  setInterval(() => { if (!D.hidden && !busyHere()) dropEnded(); }, 20000);

  // ==================== SEN YOKKEN SÜREN OYUN ====================
  // Oyunlar tarayıcıda çalışır. Masada insan kalmayınca oyun kayıttan sürdürülür: oyun sayfası görünmeden açılır,
  // saati hızlandırılır ve botlar geçen süre kadar oynar. Oyuna dönünce ya da "Dön" listesi çizilirken yapılır.
  const nap = ms => new Promise(r => setTimeout(r, ms));
  function simClock(o) { // görünmeyen sayfanın içinde, ilk iş olarak çalışır: kayıtlar, ses, ağ ve saat gerçeğine dokunmaz
    const W = window, mem = v => { const m = new Map(Object.entries(v)); return { getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, x) => { m.set(k, String(x)); }, removeItem: k => { m.delete(k); }, clear: () => m.clear(), key: i => [...m.keys()][i] ?? null, get length() { return m.size; } }; };
    const put = (k, v) => Object.defineProperty(W, k, { value: v, configurable: true, writable: true }), fake = () => ({ onfinish: null, cancel() {}, finish() {}, play() {}, pause() {}, finished: Promise.resolve() });
    W.FLIX_SIM = 1; W.FLIX_PAGE = o.k; put('localStorage', mem(o.ls)); put('sessionStorage', mem({})); put('AudioContext', undefined); put('webkitAudioContext', undefined);
    if (o.k !== 'okey' && o.k !== 'oyun') put('THREE', {}); else Object.defineProperty(W, 'onload', { set() {}, get: () => null }); // 3D sahne ve menü kurulmaz
    put('Peer', class { on() {} destroy() {} connect() { return this; } }); W.fetch = () => Promise.reject(new Error('kapalı')); history.pushState = history.replaceState = () => {};
    Element.prototype.animate = function (kf, t) { const a = fake(), ms = typeof t === 'number' ? t : t ? (t.duration || 0) + (t.delay || 0) : 0; W.setTimeout(() => a.onfinish && a.onfinish({}), ms); return a; };
    let now = o.t, id = 0; const Q = new Map(), add = (f, ms, a, every) => { Q.set(++id, { t: now + Math.max(0, +ms || 0), f, a, every }); return id; }, real = Date.now.bind(Date), ch = new MessageChannel(); let go = null;
    ch.port1.onmessage = () => go && go(); const tick = () => new Promise(r => { go = r; ch.port2.postMessage(0); });
    W.setTimeout = (f, ms, ...a) => add(f, ms, a); W.setInterval = (f, ms, ...a) => add(f, ms, a, Math.max(50, +ms || 0)); W.clearTimeout = W.clearInterval = W.cancelAnimationFrame = i => { Q.delete(i); }; W.requestAnimationFrame = f => add(() => f(performance.now()), 1000, []);
    Date.now = () => now; const p0 = now - 1000; Object.defineProperty(performance, 'now', { value: () => now - p0, configurable: true });
    W.flixRun = async (d, till, max) => { // till: bu ana kadar oyna; max: en çok bu kadar gerçek süre harca
      const over = W.flixSim(d), r0 = real(); let title = '', r1 = r0;
      while (!(title = over()) && real() - r0 < max) { let k = 0, m = null; Q.forEach((q, i) => { if (!m || q.t < m.t) { m = q; k = i; } }); if (!m || m.t > till) break; now = Math.max(now, m.t); if (m.every) { Q.delete(k); Q.set(k, { ...m, t: now + m.every }); } else Q.delete(k); try { m.f(...m.a); } catch (e) { console.warn(e); } for (let i = 0; i < 30; i++) await null; if (real() - r1 > 12) { await tick(); r1 = real(); } }
      return { title, at: now, d: W.localStorage.getItem('flix_save_' + o.k) };
    };
  }
  let simQ = Promise.resolve();
  const simulate = (...a) => (simQ = simQ.then(() => simOne(...a)).catch(() => null));
  async function simOne(k, d, from, till, max) {
    let f; try {
      const ls = { ['flix_' + k + '_view']: '"2d"' }, r = await fetch(k + (CLEAN ? '' : '.html')); if (!r.ok) return null; if (k === 'okey') ls.flix_okey_view = '2d'; if (k === 'oyun') ls.flixpoly_view = '2d';
      const html = (await r.text()).replace(/<script[^>]*src="[^"]*peerjs[^"]*"[^>]*><\/script>/g, '').replace(/<link[^>]*href="https:[^>]*>/g, '').replace(/<head[^>]*>/, m => `${m}<script>(${simClock})(${JSON.stringify({ k, ls, t: from }).replace(/</g, '\\u003c')})<\/script>`);
      f = D.createElement('iframe'); f.hidden = true; f.style.display = 'none'; f.setAttribute('aria-hidden', 'true'); f.tabIndex = -1; const ready = new Promise(ok => { f.onload = ok; }); f.srcdoc = html; D.body.append(f); await Promise.race([ready, nap(15000)]);
      const w = f.contentWindow; if (!w.flixRun || !w.flixSim) return null; const x = await w.flixRun(w.JSON.parse(JSON.stringify(d)), till, max); return { over: x.title, at: x.at, d: x.d ? JSON.parse(x.d) : null };
    } catch (e) { console.warn('oyun ilerletilemedi', e); return null; } finally { if (f) f.remove(); }
  }
  // Kayıttaki oyun: masada başka oyuncu ya da bot varsa sürdürülebilir. mix: başka insan da var
  function saved(k, rec) {
    try { const l = get('flix_save_' + k, null); let d = l; if (!l) return null; if (l.raw) { const j = JSON.parse(l.raw), s = j.S || j, i = s.p.findIndex(p => p.cid === rec.cid); d = { S: s, chat: j.chat, mode: 'online', code: l.code, gen: l.gen, me: i, mySeat: i }; } return (d.code || '') === (rec.code || '') && canRun(d) ? d : null; } catch (e) { return null; }
  }
  const others = d => d.S.p.filter((p, i) => i !== (d.me || 0) && !p.empty && !p.out), canRun = d => !!(d && d.S && d.S.p && d.mode !== 'local' && d.me !== -1 && others(d).length), mixed = d => d.mode === 'online' && others(d).some(p => !p.bot || p.gone);
  // Oyuna dönerken: oyunun şimdiki hâlini verir, sen yokken bittiyse null
  FX.away = async d => {
    const k = PAGE.replace('.html', ''), rec = FX.active.get(), from = rec && rec.s, now = Date.now(); if (!from || now - from < FX.WAIT || !canRun(d)) return d;
    const r = await simulate(k, d, from, now, 20000); if (!r) return d; if (!r.over) return r.d && r.d.S ? { ...d, ...r.d, rack: null } : d;
    FX.active.drop(); if (mixed(d)) FX.room.end(d.code, k); toast(`Sen yokken oyun bitti: ${r.over}`); return null;
  };
  // "Dön" listesi: oyunun ne zaman biteceği bir kez hesaplanır, o an gelince düğme kalkar
  const EK = 'flix_end_v1', ends = () => get(EK, {}) || {}, PRE = { okey: 'flix101-', oyun: 'mulkkrali-' }; let looking = false; const dead = new Set();
  const due = (k, v) => { const e = ends()[k]; return Date.now() - (v.s || 0) > FX.WAIT && (!e || e.s !== v.s || (e.e && Date.now() >= e.e)); };
  const loadPeer = () => (W.Peer ? Promise.resolve() : new Promise((ok, no) => { const s = D.createElement('script'); s.src = 'https://cdn.jsdelivr.net/npm/peerjs@1.5.4/dist/peerjs.min.js'; s.onload = ok; s.onerror = no; D.head.append(s); }));
  async function lookAway() {
    if (looking || D.hidden || busyHere()) return; looking = true;
    try {
      for (const [k, v] of Object.entries(acts())) {
        if (!v.s || dead.has(k + v.s) || !due(k, v)) continue; const d = saved(k, v); if (!d) { dead.add(k + v.s); continue; } const same = () => { const n = acts()[k]; return n && n.s === v.s && !busyHere(); }, keep = e => { const E = ends(); E[k] = { s: v.s, e }; set(EK, E); };
        let e = ends()[k]; if (!e || e.s !== v.s) { const r = await simulate(k, d, v.s, v.s + 432e5, 15000); if (!same()) continue; if (!r) { dead.add(k + v.s); continue; } keep(r.over ? r.at : 0); e = ends()[k]; }
        if (!e.e || Date.now() < e.e) continue;
        if (mixed(d)) { // masada başka insanlar da vardı: oda hâlâ açıksa düğme kalır
          let r; try { await loadPeer(); r = await FX.net.scan(PRE[k] || `hakanastily-${k}-`, v.code, Math.max(0, (d.gen || 0) - 1)); } catch (x) { r = { why: 'err' }; } if (r.peer) r.peer.destroy(); if (!same()) continue; if (r.conn || r.why !== 'none') { keep(Date.now() + (r.why === 'err' ? 900000 : 300000)); continue; } if (v.role === 'host') FX.room.end(v.code, k);
        }
        FX.active.drop(k);
      }
    } finally { looking = false; drawAct(); }
  }
  if (!W.FLIX_SIM) {
    setInterval(lookAway, 1500);
    setInterval(() => { if (!busyHere()) return; const k = PAGE.replace('.html', ''), a = acts(); if (!a[k]) return; a[k].s = Date.now(); a[k].t = Math.floor(a[k].s / 1000); set(AK, a); const t = tab('flix_tab_' + k); if (t && t.code === a[k].code) tab('flix_tab_' + k, { ...t, s: a[k].s, t: a[k].t }); }, 2000); // en son ne zaman masadaydın
  }
  const PG = { okey: 'okey', oyun: 'flixpoly' }, busyHere = () => { const g = id('gameView'), l = id('lobbyOverlay'); return g ? !g.hidden : l ? !l.classList.contains('hidden') ? false : true : false; };
  function drawAct() {
    let e = id('fxActive'); const a = acts(), L = Object.entries(a).filter(([k, v]) => !v.s || dead.has(k + v.s) || !due(k, v)).sort((x, y) => y[1].t - x[1].t), here = busyHere(), key = here ? '' : JSON.stringify(L.map(([k, v]) => [k, v.code, v.who, Math.floor((Date.now() / 1000 - v.t) / 60)])); if (!L.length || here) { if (e) e.remove(); return; } if (e && e.k === key) return;
    if (!e) { e = D.createElement('div'); e.id = 'fxActive'; e.setAttribute('role', 'region'); e.setAttribute('aria-label', 'Devam eden oyunların'); D.body.append(e); fall(e, [{ opacity: 0, transform: 'translateY(24px) scale(.9)' }, { opacity: 1, transform: 'none' }], { duration: 480, easing: 'cubic-bezier(.3,1.3,.45,1)' }); e.onclick = ev => { const x = ev.target.closest('[data-x]'), g = ev.target.closest('[data-go]'), m = ev.target.closest('[data-min]'); if (x) { FX.active.drop(x.dataset.x); tap(); } if (m) { e.classList.toggle('min'); set('flix_actmin', e.classList.contains('min') ? 1 : 0); } if (g) { tap(); const k = g.dataset.go; if (k === PAGE.replace('.html', '')) resume(); else location.href = k + (CLEAN ? '' : '.html') + '?don=1'; } }; e.classList.toggle('min', !!get('flix_actmin', 0)); }
    e.k = key; e.innerHTML = `<button type="button" class="hd" data-min aria-label="Küçült ya da büyüt"><b>Devam eden oyunların</b><i>${L.length}</i></button><div class="ls">${L.map(([k, v]) => `<div class="it"><div><b>${esc(GN[PG[k] || k] || k)}</b><small>${esc(v.who || '')} · ${ago(v.t)}</small></div><button type="button" class="fx-b p" data-go="${esc(k)}">Dön</button><button type="button" class="x" data-x="${esc(k)}" aria-label="Oyunu bırak">✕</button></div>`).join('')}</div>`;
  }
  setInterval(drawAct, 1500);

  // ==================== YÖNETİCİ: ODADAKİLERE EKRAN İŞLERİ ====================
  // Oda içinden doğrudan gider. Her mesajda yöneticinin o odaya özel imzası vardır; ekran önce bunu sunucuya sorar, sahtesi çalışmaz.
  const layer = (c, ms) => { const e = D.createElement('div'); e.className = 'fx-tr ' + c; e.setAttribute('aria-hidden', 'true'); D.body.append(e); setTimeout(() => e.remove(), ms); return e; }, rnds = (a, b) => a + Math.random() * (b - a);
  function rain(L, n, ms) { const b = layer('rn', ms + 200); for (let i = 0; i < (calm() ? n / 4 : n); i++) { const s = D.createElement('span'); s.textContent = L[i % L.length]; s.style.cssText = `left:${rnds(0, 97)}%;font-size:${rnds(15, 38)}px`; b.append(s); const d = rnds(ms * 0.35, ms * 0.6), x = rnds(-90, 90); if (calm()) s.style.top = rnds(5, 90) + '%'; else s.animate([{ transform: 'translate(0,-60px) rotate(0)' }, { transform: `translate(${x}px,${innerHeight + 60}px) rotate(${rnds(-500, 500)}deg)` }], { duration: d, delay: rnds(0, ms - d), easing: 'cubic-bezier(.3,.1,.7,1)', fill: 'both' }); } }
  function tomato() {
    const b = layer('tm', 7400); for (let i = 0; i < 9; i++) setTimeout(() => {
      const z = rnds(80, 170), x = rnds(8, 84), y = rnds(10, 72), e = D.createElement('div'); e.className = 'sp'; e.style.cssText = `left:${x}%;top:${y}%;width:${z}px;height:${z}px`; const pts = Array.from({ length: 22 }, (_, k) => { const a = k / 22 * 6.283, q = k % 2 ? rnds(20, 27) : rnds(30, 47); return [50 + Math.cos(a) * q, 50 + Math.sin(a) * q]; }), m = (p, q) => `${((p[0] + q[0]) / 2).toFixed(1)} ${((p[1] + q[1]) / 2).toFixed(1)}`, w = pts.map((p, k) => `Q${p[0].toFixed(1)} ${p[1].toFixed(1)} ${m(p, pts[(k + 1) % 22])}`).join('');
      e.innerHTML = `<svg viewBox="0 0 100 100"><path d="M${m(pts[21], pts[0])}${w}Z" fill="#c81e1e"/><path d="M${m(pts[21], pts[0])}${w}Z" fill="#ef4444" transform="translate(21 20) scale(.58)"/><g fill="#fde68a"><circle cx="42" cy="46" r="2.400"/><circle cx="56" cy="41" r="2"/><circle cx="52" cy="57" r="2.600"/><circle cx="62" cy="54" r="1.800"/></g><path d="M36 35q7-6 14-5" stroke="#fff" stroke-opacity=".5" stroke-width="3" fill="none" stroke-linecap="round"/></svg>`; b.append(e); snd([130, 0.09, 0.12, 0], [85, 0.14, 0.1, 0.03]);
      fall(e, [{ transform: 'scale(.15) rotate(-40deg)', opacity: 0.6 }, { transform: 'scale(1.18)', opacity: 1, offset: 0.7 }, { transform: 'scale(1)' }], { duration: 230, easing: 'ease-out' }); setTimeout(() => fall(e, [{ transform: 'none', opacity: 1 }, { transform: 'translateY(130px) scaleY(1.25)', opacity: 0 }], { duration: 2300, easing: 'ease-in', fill: 'forwards' }), 2700);
    }, i * 230);
  }
  const ON = {}, okPf = new Map(); // ON: şu an açık olan işler. süre biterse, yönetici durdurursa ya da odadan çıkılırsa kapanır
  const RUN = {
    ekran() { const e = D.createElement('div'); e.className = 'fx-off'; e.setAttribute('role', 'status'); e.innerHTML = '<b>Yönetici ekranını kapattı</b><span></span>'; D.body.append(e); fall(e, [{ transform: 'scaleY(.004)', opacity: 0 }, { transform: 'scaleY(1)', opacity: 1 }], { duration: 260 }); return { tick(s) { e.lastChild.textContent = s < 0 ? 'Yönetici açınca geri gelir' : s + ' saniye sonra açılır'; }, end() { const q = fall(e, [{ opacity: 1 }, { opacity: 0 }], { duration: 260 }); q ? (q.onfinish = q.oncancel = () => e.remove()) : e.remove(); } }; },
    ters() { const s = R.style, set0 = () => { s.transformOrigin = `50% ${scrollY + innerHeight / 2}px`; }; set0(); s.transition = calm() ? 'none' : 'transform .8s cubic-bezier(.5,0,.2,1)'; s.transform = 'rotate(180deg)'; return { end() { s.transform = 'rotate(360deg)'; setTimeout(() => { if (!ON.ters) s.transition = s.transform = s.transformOrigin = ''; }, 850); } }; },
    salla() { if (calm()) return { end() {} }; const k = Array.from({ length: 13 }, (_, i) => ({ transform: `translate(${(i % 2 ? 1 : -1) * rnds(4, 9)}px,${rnds(-5, 5)}px)` })); k[0] = k[12] = { transform: 'none' }; const a = D.body.animate(k, { duration: 1300, iterations: Infinity }); return { end() { a.cancel(); } }; },
    kar() { const f = () => rain(['❄️', '❅', '❆'], 50, 6000), t = setInterval(f, 4000); f(); return { end() { clearInterval(t); } }; }, konfeti() { const f = () => rain(['🎉', '🎊', '✨', '🥳'], 45, 4500), t = setInterval(f, 3000); f(); return { end() { clearInterval(t); } }; }, domates() { const f = () => tomato(), t = setInterval(f, 6500); f(); return { end() { clearInterval(t); } }; }
  }, KN = { salla: 'Ekranı salla', ters: 'Ters çevir', ekran: 'Ekranı kapat', domates: 'Domates at', kar: 'Kar yağdır', konfeti: 'Konfeti at' }, KI = { salla: '📳', ters: '🙃', ekran: '⬛', domates: '🍅', kar: '❄️', konfeti: '🎉' };
  function stopFx(k) { const o = ON[k]; if (!o) return; clearInterval(o.t); delete ON[k]; o.r.end(); }
  function runFx(k, s) { // s: saniye, -1 süresiz, 0 durdur
    if (k === 'dur') return Object.keys(ON).forEach(stopFx); if (!Object.hasOwn(RUN, k)) return; if (!s) return stopFx(k); if (ON[k]) stopFx(k); let n = s; const o = ON[k] = { r: RUN[k]() }, p = () => { if (o.r.tick) o.r.tick(n); }; p(); o.t = setInterval(() => { if (!busyHere()) return stopFx(k); if (s > 0 && --n <= 0) return stopFx(k); p(); }, 1000); if (k !== 'ekran') toast('🛡️ ' + { salla: 'Yönetici ekranını sallıyor.', ters: 'Yönetici ekranını ters çevirdi.', domates: 'Yönetici sana domates atıyor!', kar: 'Yönetici üstüne kar yağdırıyor.', konfeti: 'Yönetici sana konfeti atıyor!' }[k]);
  }
  const rmSec = v => { v = Math.floor(+v); return v < 0 ? -1 : Math.max(0, Math.min(3600, v || 0)); };
  FX.prank = async (m, room) => { if (!m || typeof m.k !== 'string' || typeof m.pf !== 'string') return; let ok = okPf.get(m.pf); if (ok === undefined) { const r = await FX.verify(m.pf, room); ok = !!r && vfp(r.role).role === 'admin'; okPf.set(m.pf, ok); } if (ok) runFx(m.k, rmSec(m.s)); };
  let admPf = null, admRoom = '';
  async function sendFx(to, k, s) { const r = W.flixRoom; if (!r) return; if (!admPf || admRoom !== r.code()) { admRoom = r.code(); admPf = await FX.proof(admRoom); } if (!admPf) throw new Error('Sunucuya ulaşılamadı, tekrar dene.'); r.people().filter(p => !p.bot && (to === -1 ? !p.me : p.id === to)).forEach(p => (p.me ? runFx(k, s) : r.send(p.id, { k, s, pf: admPf }))); }
  // Her sayfada yönetici menüsü
  let selTo = -1, selSec = 10;
  function announcer() {
    let b = id('fxAdm'); const box = id('fxMore'); if (!isAdm()) { if (b) b.remove(); return; } if (b || !box) return; b = D.createElement('button'); b.type = 'button'; b.id = 'fxAdm'; b.className = id('themeBtn').className.replace(/\bactive\b/, '') + ' fx-btn'; b.title = 'Yönetici menüsü'; b.setAttribute('aria-label', 'Yönetici menüsü'); b.textContent = '🛡️'; box.append(b); b.onclick = () => { tap(); admMenu(); };
  }
  function admMenu() {
    let v = id('fxAM'); const shut = () => { v.classList.remove('open'); clearInterval(v.t); }; if (!v) { v = D.createElement('div'); v.id = 'fxAM'; v.innerHTML = '<div role="dialog" aria-label="Yönetici menüsü"></div>'; D.body.append(v); v.addEventListener('pointerdown', e => { if (e.target === v) shut(); }); v.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Escape') shut(); }); }
    const b = v.firstChild, L = () => { const r = W.flixRoom; return r && busyHere() ? r.people().filter(p => !p.bot) : null; }; let key = '';
    const draw = f => {
      const P = L(), k = P && JSON.stringify([P.map(p => [p.id, p.n, p.vf]), selTo, selSec]); if (!f && k === key) return; key = k; if (P && selTo !== -1 && !P.some(p => p.id === selTo)) selTo = -1; const T = [[5, '5 sn'], [10, '10 sn'], [30, '30 sn'], [60, '1 dk'], [300, '5 dk'], [-1, 'Süresiz']], own = !T.some(t => t[0] === selSec), old = b.querySelector('textarea'), txt = old ? old.value : '';
      b.innerHTML = `<button type="button" class="x" data-shut aria-label="Kapat">✕</button><h2>🛡️ Yönetici menüsü</h2>${P ? `<h3>Odadakiler</h3>${P.length > 1 || P.some(p => p.me) ? `<div class="pp"><button type="button" data-to="-1" class="${selTo === -1 ? 'on' : ''}">Herkes (ben hariç)</button>${P.map(p => `<button type="button" data-to="${p.id}" class="${selTo === p.id ? 'on' : ''}"><span class="fx-phs">${FX.face(p.vf, '')}</span>${esc(p.n)}${p.me ? ' (sen)' : ''}</button>`).join('')}</div><h3>Ne kadar sürsün?</h3><div class="pp">${T.map(([s, n]) => `<button type="button" data-s="${s}" class="${selSec === s ? 'on' : ''}">${n}</button>`).join('')}<label class="${own ? 'on' : ''}"><input type="number" min="1" max="3600" value="${own ? selSec : ''}" placeholder="Kendin yaz" aria-label="Saniye"> sn</label></div><h3>Ne olsun?</h3><div class="ac">${Object.keys(KN).map(k => `<button type="button" class="fx-b" data-k="${k}"><i>${KI[k]}</i>${KN[k]}</button>`).join('')}</div><button type="button" class="fx-b st" data-k="dur">⏹ Hepsini durdur</button>` : '<p>Odada başka kimse yok.</p>'}` : '<p>Bir oyun odasına girince odadakileri burada görürsün.</p>'}<h3>Anlık Duyuru (Geçici · 5 dk)</h3><form><textarea class="fx-in" maxlength="140" rows="2" placeholder="Sitedekilere anlık bildirim (geçici)..." aria-label="Anlık duyuru"></textarea><button class="fx-b p">Yayınla</button></form><button type="button" class="fx-b" data-open-ann style="width:100%;margin-top:8px">📢 Kalıcı Site Duyuruları</button><a class="fx-b" href="profil${CLEAN ? '' : '.html'}#yonetim">Üyeleri yönet</a>`; b.querySelector('textarea').value = txt;
    };
    b.onclick = async e => { const q = s => e.target.closest(s); let x; if (q('[data-shut]')) return shut(); if (q('[data-open-ann]')) { shut(); return openAnnModal(); } if ((x = q('[data-to]'))) { selTo = +x.dataset.to; return draw(true); } if ((x = q('[data-s]'))) { selSec = +x.dataset.s; return draw(true); } if ((x = q('[data-k]'))) { tap(); try { await sendFx(selTo, x.dataset.k, x.dataset.k === 'dur' ? 0 : selSec); toast(x.dataset.k === 'dur' ? 'Durduruldu.' : KN[x.dataset.k] + ': gönderildi.'); if (selTo !== -1 && (L() || []).some(p => p.me && p.id === selTo) && x.dataset.k !== 'dur') shut(); } catch (er) { toast(er.message); } } };
    b.oninput = e => { if (e.target.type === 'number') { const n = Math.max(1, Math.min(3600, Math.floor(+e.target.value) || 1)); selSec = n; key = JSON.stringify([(L() || []).map(p => [p.id, p.n, p.vf]), selTo, selSec]); b.querySelectorAll('[data-s]').forEach(x => x.classList.toggle('on', +x.dataset.s === n)); e.target.parentElement.classList.add('on'); } };
    b.onsubmit = async e => { e.preventDefault(); e.stopPropagation(); const x = b.querySelector('textarea'), t = x.value.trim(); if (!t) return x.focus(); try { await call('admin/say', { v: t }); x.value = ''; toast('Duyuru yayınlandı.'); } catch (er) { toast(er.message); } };
    draw(true); v.classList.add('open'); clearInterval(v.t); v.t = setInterval(() => { if (!b.contains(D.activeElement) || D.activeElement.tagName === 'BUTTON') draw(); }, 1000);
  }

  // ==================== BAĞLANTI: oda sahibi değişse de oyun sürer ====================
  // Oda adresi: önek + kod + (kaçıncı sahip). Sahip çıkınca sıradaki oyuncu aynı kodun bir sonraki adresini açar, diğerleri oraya geçer.
  // Bağlantı sunucusu çok sık denenirse o internet adresini bir süre engelliyor. Oyunlar p.reconnect() der, araları burada açılır.
  function calmPeer() {
    const Q = W.Peer && W.Peer.prototype; if (!Q || Q.fxCalm || !Q.reconnect) return; Q.fxCalm = true; const go = Q.reconnect, GAP = [0, 5, 15, 40, 90, 180];
    Q.reconnect = function () {
      if (this.fxT || this.destroyed || !this.disconnected) return; clearTimeout(this.fxS);
      if (!this.fxO) { this.fxO = true; this.on('open', () => { clearTimeout(this.fxS); this.fxS = setTimeout(() => { this.fxN = 0; }, 60000); }); }
      const n = this.fxN || 0; this.fxN = n + 1; this.fxT = setTimeout(() => { this.fxT = 0; if (!this.destroyed && this.disconnected) try { go.call(this); } catch (e) {} }, GAP[Math.min(n, GAP.length - 1)] * 1000);
    };
  }
  calmPeer(); D.addEventListener('DOMContentLoaded', calmPeer);
  const wait = ms => new Promise(r => setTimeout(r, ms)), net = FX.net = {
    id: (pre, code, gen) => pre + code + (gen ? '-' + gen : ''),
    dial(target, ms = 7000) { return new Promise(ok => { let done = false, p; const end = (why, c) => { if (done) return; done = true; clearTimeout(t); if (!c) try { p.destroy(); } catch (e) {} ok({ why, peer: c ? p : null, conn: c }); }, t = setTimeout(() => end('slow'), ms); try { p = new W.Peer(W.PEER_OPTS || {}); p.on('error', e => end(e.type === 'peer-unavailable' ? 'none' : 'err')); p.on('open', () => { const c = p.connect(target, { reliable: true }); c.on('open', () => end('ok', c)); }); } catch (e) { end('err'); } }); },
    // Kaçıncı sahipte olduğu bilinmez: olası adresler tek bağlantı üstünden aynı anda denenir, ilk açılan kazanır
    scan(pre, code, from = 0) {
      return new Promise(ok => {
        calmPeer(); const T = new Map(); let p, done = false; for (let k = 0; k < 5; k++) T.set(net.id(pre, code, from + k), { k });
        const end = (why, c, k) => { if (done) return; done = true; clearTimeout(t); T.forEach(x => { if (x.c && x.c !== c) try { x.c.close(); } catch (e) {} }); if (!c) try { p.destroy(); } catch (e) {} ok(c ? { why, peer: p, conn: c, gen: from + k } : { why, conn: null }); }, t = setTimeout(() => end('slow'), 13000);
        try {
          p = new W.Peer(W.PEER_OPTS || {});
          p.on('error', e => { if (done) return; if (e.type !== 'peer-unavailable') return end('err'); for (const q of T.keys()) if (String(e.message).endsWith(' ' + q)) { T.delete(q); break; } if (!T.size) end('none'); });
          p.on('open', () => { if (!done && !p.fxGo) { p.fxGo = true; T.forEach((x, q) => { x.c = p.connect(q, { reliable: true }); x.c.on('open', () => end('ok', x.c, x.k)); }); } });
        } catch (e) { end('err'); }
      });
    },
    // o: { pre, code, gen, gone, rank, can, live(), join(r), host(gen), fail() }
    async relink(o) {
      if (!o.gone) for (let i = 0; i < 3; i++) { if (!o.live()) return; const r = await net.dial(net.id(o.pre, o.code, o.gen), 6000); if (!o.live()) { if (r.peer) r.peer.destroy(); return; } if (r.conn) return o.join({ ...r, gen: o.gen }); if (r.why === 'none') break; await wait(1500); }
      const g = o.gen + 1; for (let k = o.rank; k >= 0; k--) { if (!k && o.can) return o.live() && o.host(g); for (let i = 0; i < 5; i++) { await wait(i ? 1800 : 1200); if (!o.live()) return; const r = await net.dial(net.id(o.pre, o.code, g), 5000); if (!o.live()) { if (r.peer) r.peer.destroy(); return; } if (r.conn) return o.join({ ...r, gen: g }); } }
      if (o.live()) o.fail();
    },
    slow(c, max = 7) { const n = Date.now(); c.rate = (c.rate || []).filter(t => n - t < 5000); if (c.rate.length >= max) return true; c.rate.push(n); return false; } // sohbet hız sınırı
  };

  // ==================== ODALAR: liste ve şifre ====================
  // Her oyun window.flixLobi = { info(), join(kod), stop() } verir. Şifreyi oda sahibi denetler, sunucuya yalnız "kilitli" bilgisi gider.
  const LG = PAGE.replace('.html', ''), LK = 'flix_kilit_' + LG, pwOf = v => String(v ?? '').replace(/[\u0000-\u001f]/g, '').trim().slice(0, 20), known = {}; let lock = !!get(LK, LG === 'dnd'), last = null, lkey = '', live = null, sent = '', sentT = 0, listT = 0, busyL = false, rows = '';
  const LB = FX.lobi = {
    pw: '', known, clean: pwOf,
    take() { const e = id('fxPw'); LB.pw = lock && e ? pwOf(e.value) : ''; if (!lock || LB.pw) return true; toast('Odana bir şifre yaz ya da herkese aç.'); if (e) e.focus(); return false; }, // oda kurulurken
    gate(s, c, d, send) { // yeni gelen şifreyi bilmeli: doğruysa true
      if (!s.pw || d.ps === s.pw) return true; const n = Date.now(); if (d.ps !== undefined) { c.bad = (c.bad || 0) + 1; s.bad = (s.bad || []).filter(t => n - t < 6e5); s.bad.push(n); } if (c.bad > 5 || (s.bad || []).length > 60) { send({ ask: 3 }); return false; }
      setTimeout(() => send({ ask: d.ps === undefined ? 1 : 2 }), d.ps === undefined ? 0 : 700); return false;
    },
    mark(code, o, send) { last = { code, o, send }; return known[code] ? { ...o, ps: known[code] } : o; }, // katılma iletisi
    hear(d) { if (!d.ask) { if (!d.ping) shut(); return false; } if (d.ask === 3) { shut(); W.flixLobi.stop(); toast('Çok fazla yanlış şifre denendi. Biraz sonra tekrar dene.'); } else askPw(d.ask === 2); return true; }, shut: () => shut()
  };
  function shut() { const e = id('fxPwM'); if (e) e.remove(); }
  function askPw(bad) {
    let e = id('fxPwM'); if (!e) { e = D.createElement('div'); e.id = 'fxPwM'; e.innerHTML = '<form role="dialog" aria-modal="true" aria-label="Oda şifresi"><h2>🔒 Oda şifresi</h2><input class="input" maxlength="20" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="Oda şifresi"><p role="status"></p><div class="fx-two"><button type="button" class="btn">Vazgeç</button><button class="btn btn-primary">Gir</button></div></form>'; D.body.append(e); fall(e, [{ opacity: 0 }, { opacity: 1 }], 180);
      e.querySelector('[type=button]').onclick = () => { shut(); W.flixLobi.stop(); }; e.onkeydown = x => { if (x.key === 'Escape') { shut(); W.flixLobi.stop(); } }; e.firstChild.onsubmit = x => { x.preventDefault(); const v = pwOf(e.querySelector('input').value), q = last; if (!v || !q) return; e.querySelector('.btn-primary').disabled = true; known[q.code] = v; q.send({ ...q.o, ps: v }); FX.proof(q.code).then(pf => pf && q === last && q.send({ pf })); }; }
    const i = e.querySelector('input'); e.querySelector('p').textContent = bad ? 'Şifre yanlış.' : ''; e.querySelector('.btn-primary').disabled = false; if (last) delete known[last.code]; i.value = ''; i.focus();
  }
  function lobiUI() {
    const b = id('createBtn') || id('createRoomBtn'); if (!b || !W.flixLobi) return; const k = D.createElement('div'), l = D.createElement('div'); k.className = 'fx-oda'; l.className = 'fx-odas'; l.id = 'fxRooms'; l.hidden = true;
    k.innerHTML = '<div class="fx-sec" role="group" aria-label="Oda türü"><button type="button" data-k="0">🌐 Herkese açık</button><button type="button" data-k="1">🔒 Şifreli</button></div><input id="fxPw" class="input" maxlength="20" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="Oda şifresi" placeholder="Oda şifresi">'; l.innerHTML = '<span>Mevcut odalar<b>0</b></span><div class="fx-odl"></div>';
    // Oda Kur ile Katıl yan yana durur; kod kutusu Katıl'a basınca açılır
    const j = id('joinBtn') || id('joinRoomBtn'), ci = id('codeInput'), row = D.createElement('div'), old = ci.parentElement; row.className = 'fx-kur'; b.before(l, k, row); row.append(b, j); row.after(ci); if (!old.querySelector('button')) old.classList.add('fx-yok'); b.parentElement.parentElement.querySelectorAll('.divider, #showJoinBtn').forEach(x => x.classList.add('fx-yok')); b.textContent = 'Oda Kur'; j.textContent = 'Katıl'; b.style.padding = ''; ci.classList.add('fx-yok');
    LB.code = () => { if (ci.value.trim()) ci.classList.remove('fx-yok'); }; row.addEventListener('click', e => { if (!e.target.closest('#' + j.id) || ci.value.trim()) return; e.stopPropagation(); e.preventDefault(); tap(); soft(() => ci.classList.remove('fx-yok')); ci.focus({ preventScroll: true }); }, true); if (!ci.onkeydown) ci.onkeydown = e => { if (e.key === 'Enter') j.click(); };
    const draw = () => { k.querySelectorAll('[data-k]').forEach(x => { const on = +x.dataset.k === (lock ? 1 : 0); x.classList.toggle('on', on); x.setAttribute('aria-pressed', on); }); id('fxPw').hidden = !lock; }, soft = f => { const c = D.querySelector('.lobby-card'); typeof smoothH === 'function' && c ? smoothH(c, f) : f(); }; draw();
    k.onclick = e => { const x = e.target.closest('[data-k]'); if (!x) return; tap(); lock = x.dataset.k === '1'; set(LK, lock); soft(draw); if (lock) id('fxPw').focus({ preventScroll: true }); }; id('fxPw').onkeydown = e => { if (e.key === 'Enter') b.click(); };
    l.onclick = e => { const x = e.target.closest('[data-c]'); if (x && !x.disabled) { tap(); W.flixLobi.join(x.dataset.c); } }; LB.soft = soft; setInterval(lobiTick, 2000); setTimeout(lobiTick, 300); addEventListener('pagehide', () => { if (live) drop(true); });
  }
  const drop = keep => { const c = live.c; live = null; sent = ''; call('lobi/sil', { g: LG, c, h: lkey }, keep).catch(() => {}); };
  async function lobiTick() {
    if (!api) return; const i = W.flixLobi.info(), n = Date.now(); if (live && (!i || i.c !== live.c)) drop();
    if (i) { if (!lkey) { try { lkey = sessionStorage.getItem('flix_lobi') || ''; } catch (e) {} if (!lkey) { lkey = Array.from(crypto.getRandomValues(new Uint8Array(12)), x => x.toString(16).padStart(2, '0')).join(''); try { sessionStorage.setItem('flix_lobi', lkey); } catch (e) {} } } const q = JSON.stringify(i); if (n - sentT < 40000 && (q === sent || n - sentT < 2500)) return; sent = q; sentT = n; live = i; call('lobi/yaz', { g: LG, h: lkey, ...i }).catch(() => { sentT = Date.now() - 25000; }); return; }
    const l = id('fxRooms'); LB.code(); if (busyL || D.hidden || !l.parentElement.offsetParent || n - listT < 12000) return; busyL = true; listT = n;
    try { const L = (await call('lobi/list', { g: LG })).odalar, h = L.map(x => `<button type="button" class="fx-od" data-c="${esc(x.c)}" ${x.ac ? '' : 'disabled'} aria-label="${esc(x.ad)}, ${x.kl ? 'şifreli' : 'herkese açık'}, ${x.n}/${x.m}"><i>${x.kl ? '🔒' : '🌐'}</i><b>${esc(x.ad)}</b><small>${x.bs ? 'Oyunda' : x.ac ? 'Bekliyor' : 'Dolu'}</small><em>${x.n}/${x.m}</em>${x.ac ? '<u>Katıl</u>' : ''}</button>`).join('') || '<small>Şu an açık oda yok, ilk odayı sen kur.</small>'; if (h !== rows || l.hidden) { rows = h; LB.soft(() => { l.hidden = false; l.classList.toggle('var', !!L.length); l.querySelector('span b').textContent = L.length; l.lastChild.innerHTML = h; }); } } catch (e) { if (!rows) l.hidden = true; } finally { busyL = false; }
  }
  FX.WAIT = W.FLIX_WAIT || 15000; // ayrılan oyuncunun yerine bilgisayar geçmeden önce beklenen süre

  // ==================== SESLİ SOHBET ====================
  // Ses oyuncudan oyuncuya doğrudan gider. Oda sahibi yalnızca kimin nerede olduğunu ve bağlantı kurma iletilerini taşır.
  // Oyuna özel kural: window.flixSes = { ok(i, gonder), boss(), gizli, not() }
  const VC = (() => {
    const me9 = Array.from(crypto.getRandomValues(new Uint8Array(8)), x => x.toString(16).padStart(2, '0')).join(''), M = new Map(), P = new Map(), off9 = new Set(), mu = new Set(), talk = new Map();
    let mic = null, ac = null, an = null, buf = null, busy = false, deaf = !!get('flix_ses_kapali', 0), ros = null, sent = '', all = 0, pr = null, was = '', saidT = 0, said = '', drawn = '', serial = 0;
    const room = () => W.flixRoom, rule = () => W.flixSes || {}, raw = c => c.c || c, ppl = () => { try { return room() && room().up ? room().people() : []; } catch (e) { return []; } }, mine = () => { const p = ppl().find(x => x.me); return p ? p.id : -1; }, isHost = () => room().hs();
    const push9 = (c, m) => { const r = raw(c); if (r.open) try { r.send({ vo: m }); } catch (e) {} }, row = v => ros && ros.r.find(e => e.v === v), boss = () => (rule().boss ? rule().boss() : mine());
    const ice = () => ({ ...((W.PEER_OPTS || {}).config || (W.peerjs && W.peerjs.util && W.peerjs.util.defaultConfig) || { iceServers: [{ urls: 'stun:stun.l.google.com:19302' }] }) });

    // ---------- oda sahibi: liste ve taşıma ----------
    function roster() {
      M.forEach((o, c) => { if (!raw(c).open || !(c.pid >= 0)) M.delete(c); }); const r = [{ v: me9, i: mine(), m: mic ? 1 : 0 }]; M.forEach((o, c) => r.push({ v: o.v, i: c.pid, m: o.m })); const has = v => r.some(e => e.v === v); mu.forEach(v => { if (!has(v)) mu.delete(v); }); if (pr && !pr.every(has)) pr = null;
      const R = { r, mu: [...mu], all, pr, b: boss() }, s = JSON.stringify(R); if (s === sent) return; sent = s; ros = R; M.forEach((o, c) => push9(c, { R })); step();
    }
    function host(c, d) {
      const n = Date.now(); if (!c.vt || n - c.vt > 10000) { c.vt = n; c.vn = 0; } if (++c.vn > 500) return;
      if (typeof d.j === 'string' && /^[0-9a-f]{16}$/.test(d.j)) { if (d.j === me9 || [...M].some(([x, o]) => x !== c && o.v === d.j)) return; const old = M.get(c); M.set(c, { v: d.j, m: d.m ? 1 : 0 }); if (!old) sent = ''; return roster(); }
      const o = M.get(c); if (!o) return;
      if (d.k) { if (c.pid === boss()) cmd(d.k, d.v, o.v); return; }
      if (d.to && d.s && JSON.stringify(d.s).length < 24000) relay(o.v, d.to, d.s);
    }
    function relay(fr, to, s) { if (to === me9) return signal(fr, s); M.forEach((o, c) => { if (o.v === to) push9(c, { fr, s }); }); }
    function cmd(k, v, by) { // yalnız masayı yöneten kullanır
      if (k === 'mu') { if (v === by) return; mu.has(v) ? mu.delete(v) : mu.add(v); } else if (k === 'all') all = all ? 0 : 1; else if (k === 'pr' && rule().gizli) pr = pr && pr[1] === v ? null : v === by ? null : [by, v]; roster();
    }
    const order = (k, v) => (isHost() ? cmd(k, v, me9) : room().up({ k, v })), out = (to, s) => (isHost() ? relay(me9, to, s) : room().up({ to, s }));
    const isVid = v => typeof v === 'string' && /^[0-9a-f]{16}$/.test(v);
    function hear(d) {
      if (d.R && Array.isArray(d.R.r)) {
        const r = d.R.r.filter(e => e && isVid(e.v)).map(e => ({ v: e.v, i: Number(e.i) || 0, m: e.m ? 1 : 0 }));
        const mu = Array.isArray(d.R.mu) ? d.R.mu.filter(isVid) : [];
        const pr = Array.isArray(d.R.pr) && d.R.pr.length === 2 && d.R.pr.every(isVid) ? d.R.pr : null;
        ros = { r, mu, all: d.R.all ? 1 : 0, pr, b: Number(d.R.b) || 0 };
        step();
      } else if (isVid(d.fr) && d.s) signal(d.fr, d.s);
    }

    // ---------- kim kimi duyar ----------
    const quiet = e => ros.mu.includes(e.v) || (ros.all && e.i !== ros.b), pair = (a, b) => { const p = ros.pr; if (!p) return true; return a === p[0] ? b === p[1] : a === p[1] ? b === p[0] : true; };
    const canSend = e => { const m = row(me9); return !!mic && !!m && !quiet(m) && pair(me9, e.v) && (!rule().ok || rule().ok(e.i, true)); }, canHear = e => !deaf && !off9.has(e.v) && !quiet(e) && pair(e.v, me9) && (!rule().ok || rule().ok(e.i, false));

    // ---------- bağlantılar ----------
    function kill(v) { const p = P.get(v); if (!p) return; P.delete(v); try { p.pc.close(); } catch (e) {} if (p.el) { p.el.srcObject = null; p.el.remove(); } }
    function make(v, n) {
      kill(v); const pc = new RTCPeerConnection(ice()), p = { pc, n, q: [], snd: null, el: null, cur: null, t: Date.now() }; P.set(v, p);
      pc.onicecandidate = e => { if (e.candidate && P.get(v) === p) out(v, { n, i: e.candidate.toJSON() }); };
      pc.ontrack = e => { const a = p.el || (p.el = D.createElement('audio')); a.autoplay = true; a.setAttribute('playsinline', ''); a.muted = true; a.srcObject = new MediaStream([e.track]); a.hidden = true; D.body.append(a); a.play().catch(() => {}); step(); };
      pc.onconnectionstatechange = () => { if (P.get(v) === p && pc.connectionState === 'failed') { const t = (p.fail || 0); kill(v); fails.set(v, { t: Date.now(), n: (fails.get(v) || { n: 0 }).n + 1 + t }); } if (pc.connectionState === 'connected') fails.delete(v); }; return p;
    }
    const fails = new Map();
    async function call9(v) { const p = make(v, me9.slice(0, 4) + ++serial); try { p.snd = p.pc.addTransceiver('audio', { direction: 'sendrecv' }).sender; await p.pc.setLocalDescription(await p.pc.createOffer()); if (P.get(v) === p) out(v, { n: p.n, d: { type: 'offer', sdp: p.pc.localDescription.sdp } }); } catch (e) { console.warn(e); } }
    async function signal(v, s) {
      if (!ros || !row(v) || typeof RTCPeerConnection === 'undefined') return; let p = P.get(v);
      try {
        if (s.d && s.d.type === 'offer') { if (me9 < v) return; p = make(v, s.n); await p.pc.setRemoteDescription(s.d); const t = p.pc.getTransceivers()[0]; t.direction = 'sendrecv'; p.snd = t.sender; await p.pc.setLocalDescription(await p.pc.createAnswer()); if (P.get(v) === p) out(v, { n: p.n, d: { type: 'answer', sdp: p.pc.localDescription.sdp } }); }
        else if (!p || p.n !== s.n) return; else if (s.d && s.d.type === 'answer') await p.pc.setRemoteDescription(s.d); else if (s.i) { if (!p.pc.remoteDescription) return p.q.push(s.i); return await p.pc.addIceCandidate(s.i); }
        for (const i of p.q.splice(0)) await p.pc.addIceCandidate(i);
      } catch (e) { console.warn(e); }
      step();
    }
    function step() { // her değişiklikte ve sürekli: kim bağlı, kim konuşabilir
      if (!ros) return; const track = mic ? mic.getAudioTracks()[0] : null; P.forEach((p, v) => { if (!row(v)) kill(v); });
      ros.r.forEach(e => {
        if (e.v === me9) return; let p = P.get(e.v); const f = fails.get(e.v), n = Date.now();
        if (me9 < e.v && (mic || e.m) && (!p || (p.pc.connectionState !== 'connected' && n - p.t > 20000)) && !(f && (f.n > 6 || n - f.t < 2000 * f.n))) { call9(e.v); p = P.get(e.v); }
        if (!p) return; const w = canSend(e) ? track : null; if (p.snd && p.cur !== w) { p.cur = w; p.snd.replaceTrack(w).catch(() => { p.cur = null; }); } if (p.el) { const m = !canHear(e); if (p.el.muted !== m) p.el.muted = m; if (!m && p.el.paused) p.el.play().catch(() => {}); }
      });
    }
    function stopMic() { if (mic) mic.getTracks().forEach(t => { t.onended = null; t.stop(); }); mic = null; an = null; said = ''; }
    async function toggle() {
      if (busy) return; if (mic) { stopMic(); snd([420, 0.08, 0.05]); return tick(); } if (acc && acc.look && acc.look.mute > Date.now() / 1000) return toast('Susturuldun, şu an konuşamazsın.'); if (!navigator.mediaDevices || typeof RTCPeerConnection === 'undefined') return toast('Tarayıcın sesli sohbeti desteklemiyor.');
      busy = true; draw(); try {
        const s = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } }); if (!was) { s.getTracks().forEach(t => t.stop()); return; }
        mic = s; s.getAudioTracks()[0].onended = () => { stopMic(); toast('Mikrofon bağlantısı kesildi.'); tick(); }; const A = W.AudioContext || W.webkitAudioContext; if (A) { ac = ac || new A(); if (ac.state === 'suspended') ac.resume(); an = ac.createAnalyser(); an.fftSize = 512; buf = new Float32Array(512); ac.createMediaStreamSource(s).connect(an); } snd([620, 0.07, 0.05], [880, 0.09, 0.05, 0.07]);
      } catch (e) { toast(e.name === 'NotAllowedError' ? 'Mikrofon izni verilmedi. Adres çubuğundan izin verebilirsin.' : e.name === 'NotFoundError' ? 'Mikrofon bulunamadı.' : 'Mikrofon açılamadı. Başka bir program kullanıyor olabilir.'); } finally { busy = false; tick(); }
    }
    function end() { stopMic(); [...P.keys()].forEach(kill); M.clear(); mu.clear(); off9.clear(); talk.clear(); fails.clear(); ros = null; sent = said = ''; all = 0; pr = null; }
    function tick() {
      if (W.FLIX_SIM || !room() || !room().up) return; const code = room().code(), i = mine(), k = code && (i >= 0 || isHost()) && ppl().length ? code + (isHost() ? 'h' : 'g') : '';
      if (k !== was) { const same = k && was && k.slice(0, -1) === was.slice(0, -1); was = k; if (!same) end(); else { M.clear(); sent = said = ''; ros = null; } } if (!k) return draw();
      if (isHost()) roster(); else { const q = mic ? '1' : '0', r = row(me9); if ((said !== q || !r || !!r.m !== !!mic || Date.now() - saidT > 5000) && Date.now() - saidT > 700) { said = q; saidT = Date.now(); room().up({ j: me9, m: +q }); } } step(); draw();
    }

    // ---------- konuşanlar ----------
    function level() {
      if (!ros || D.hidden) return; const n = Date.now(); if (mic && an) { an.getFloatTimeDomainData(buf); let s = 0; for (const x of buf) s += x * x; if (Math.sqrt(s / buf.length) > 0.018 && ros.r.some(e => e.v !== me9 && canSend(e))) talk.set(me9, n); }
      P.forEach((p, v) => { const e = row(v), r = p.pc.getReceivers()[0], q = r && r.getSynchronizationSources ? r.getSynchronizationSources()[0] : null; if (e && canHear(e) && q && q.audioLevel > 0.012 && performance.timeOrigin + performance.now() - q.timestamp < 1000) talk.set(v, n); }); talk.forEach((t, v) => { if (n - t > 450 || !row(v)) talk.delete(v); });
      const on = ros.r.filter(e => talk.has(e.v)), nm = new Map(ppl().map(p => [p.id, p.n])), h = on.filter(e => ![...D.querySelectorAll(`[data-seat="${e.i}"]`)].some(x => x.getClientRects().length)).map(e => `<span>🎤 ${esc(nm.get(e.i) || '')}</span>`).join(''), b = id('fxTalk'); if (b && b.h !== h) { b.h = h; b.innerHTML = h; }
      const S = new Set(); on.forEach(e => D.querySelectorAll(`[data-seat="${e.i}"]`).forEach(x => S.add(x.querySelector('.face,.av') || x))); D.querySelectorAll('.fx-konus').forEach(x => { if (!S.has(x)) x.classList.remove('fx-konus'); }); S.forEach(x => x.classList.add('fx-konus')); D.querySelectorAll('#fxSesP [data-r]').forEach(x => x.classList.toggle('on', talk.has(x.dataset.r)));
    }

    // ---------- düğme ve pencere ----------
    function ui() {
      const c = id('fxCoin'); if (!c || !room()) return; const s = D.createElement('style'); s.textContent = `
  .fx-ses { display: inline-flex; flex-shrink: 0; height: 36px; border-radius: 12px; border: 1px solid rgba(255, 255, 255, 0.14); background: rgba(255, 255, 255, 0.05); overflow: hidden; } .fx-ses[hidden] { display: none; } .fx-ses button { border: 0; background: none; color: #cbd5e1; cursor: pointer; font: inherit; display: grid; place-items: center; padding: 0; } .fx-ses button:first-child { width: 36px; } .fx-ses button:last-child { width: 22px; border-left: 1px solid rgba(255, 255, 255, 0.12); font-size: 0.6rem; } .fx-ses button:hover { background: rgba(255, 255, 255, 0.09); color: #fff; } .fx-ses svg { width: 17px; height: 17px; fill: none; stroke: currentColor; stroke-width: 1.9; stroke-linecap: round; stroke-linejoin: round; }
  .fx-ses.on { border-color: rgba(52, 211, 153, 0.7); background: rgba(16, 185, 129, 0.2); } .fx-ses.on button { color: #6ee7b7; } .fx-ses.on.sus { border-color: rgba(251, 191, 36, 0.6); background: rgba(245, 158, 11, 0.16); } .fx-ses.on.sus button { color: #fcd34d; } .fx-ses .sl { display: block; } .fx-ses.on .sl { display: none; } .fx-ses.bz { opacity: 0.55; }
  #fxSesP { width: 292px; max-width: calc(100vw - 20px); max-height: min(520px, calc(100dvh - 90px)); overflow-y: auto; padding: 13px; background: linear-gradient(155deg, rgba(255, 255, 255, 0.12), rgba(255, 255, 255, 0.03) 40%), rgba(var(--bg-rgb), 0.86); backdrop-filter: blur(22px) saturate(160%); -webkit-backdrop-filter: blur(22px) saturate(160%); border: 1px solid rgba(255, 255, 255, 0.2); box-shadow: 0 24px 60px rgba(0, 0, 0, 0.6), inset 0 1px 1px rgba(255, 255, 255, 0.3); } #fxSesP h3 { font-size: 0.92rem; font-weight: 800; margin: 0 0 10px; } #fxSesP button { font: inherit; cursor: pointer; color: #fff; } .fx-sb { width: 100%; padding: 10px; border-radius: 12px; border: 1px solid rgba(255, 255, 255, 0.16); background: rgba(255, 255, 255, 0.07); font-size: 0.84rem !important; font-weight: 700 !important; } .fx-sb.go { background: linear-gradient(135deg, var(--accent), var(--accent2)); border-color: transparent; } .fx-s2 { display: grid; grid-auto-flow: column; grid-auto-columns: 1fr; gap: 7px; margin-top: 7px; } .fx-s2 .fx-sb { font-size: 0.75rem !important; padding: 8px 6px; } .fx-sb.act { border-color: rgba(251, 113, 133, 0.7); background: rgba(225, 29, 72, 0.25); } .fx-sn { margin: 9px 0 0; font-size: 0.76rem; color: #fcd34d; }
  .fx-sl { display: flex; flex-direction: column; gap: 5px; margin-top: 11px; } .fx-sr { display: flex; align-items: center; gap: 7px; padding: 6px 7px 6px 10px; min-height: 42px; border-radius: 11px; border: 1.5px solid transparent; background: rgba(255, 255, 255, 0.05); font-size: 0.82rem; } .fx-sr.on { border-color: #34d399; } .fx-sr b { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; } .fx-sr i { font-style: normal; font-size: 0.72rem; color: #94a3b8; } .fx-sr button { width: 31px; height: 29px; border-radius: 9px; border: 1px solid rgba(255, 255, 255, 0.14); background: rgba(255, 255, 255, 0.06); font-size: 0.82rem; padding: 0; } .fx-sr button.act { background: rgba(225, 29, 72, 0.4); border-color: rgba(251, 113, 133, 0.6); } .fx-sr button.giz { background: rgba(var(--accent-rgb), 0.6); }
  #fxTalk { position: fixed; left: 10px; top: 42%; z-index: 57; display: flex; flex-direction: column; align-items: flex-start; gap: 5px; pointer-events: none; } #fxTalk span { padding: 4px 11px 4px 8px; border-radius: 99px; background: rgba(6, 40, 30, 0.88); border: 1px solid rgba(52, 211, 153, 0.7); color: #d1fae5; font-size: 0.75rem; font-weight: 700; } .fx-konus { outline: 2.5px solid #34d399 !important; outline-offset: 2px; }
  @media (max-width: 640px) { .fx-ses button:first-child { width: 33px; } .fx-ses button:last-child { width: 19px; } } @media (max-width: 640px) { .topnav:has(.fx-ses:not([hidden])) .nav-badge { display: none; } } @media (max-width: 420px) { body:has(.fx-ses:not([hidden])) .nav-back { white-space: nowrap; font-size: 0.72rem; letter-spacing: -0.02em; } }
  @media (max-height: 500px) and (min-width: 560px) { .fx-ses { height: 29px; } }`; D.head.append(s);
      const b = D.createElement('div'); b.id = 'fxSes'; b.className = 'fx-ses'; b.hidden = true; b.innerHTML = '<button type="button" aria-label="Mikrofon" title="Mikrofon"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.500 11.500a6.500 6.500 0 0 0 13 0M12 18v3"/><path class="sl" d="M4 4l16 16"/></svg></button><button type="button" aria-label="Sesli sohbet ayarları" title="Sesli sohbet">▼</button>'; c.after(b);
      const p = D.createElement('div'); p.id = 'fxSesP'; p.className = 'fx-pop'; p.setAttribute('role', 'dialog'); p.setAttribute('aria-label', 'Sesli sohbet'); const t = D.createElement('div'); t.id = 'fxTalk'; t.setAttribute('aria-hidden', 'true'); D.body.append(p, t);
      b.firstChild.onclick = toggle; b.lastChild.onclick = () => { tap(); if (p.classList.contains('open')) return p.classList.remove('open'); drawn = ''; p.classList.add('open'); draw(); const r = b.getBoundingClientRect(), x = Math.max(10, Math.min(innerWidth - p.offsetWidth - 10, r.left + r.width / 2 - p.offsetWidth / 2)); p.style.left = x + 'px'; p.style.top = r.bottom + 10 + 'px'; p.style.setProperty('--ox', r.left + r.width / 2 - x + 'px'); };
      p.onclick = e => { const q = e.target.closest('button'); if (!q) return; const v = q.dataset.v, k = q.dataset.k; if (k === 'mic') return toggle(); tap(); if (k === 'deaf') { deaf = !deaf; set('flix_ses_kapali', deaf ? 1 : null); } else if (k === 'off') off9.has(v) ? off9.delete(v) : off9.add(v); else order(k, v); tick(); };
      D.addEventListener('pointerdown', e => { if (!e.target.closest('#fxSes,#fxSesP')) p.classList.remove('open'); P.forEach(q => { if (q.el && q.el.paused) q.el.play().catch(() => {}); }); }); D.addEventListener('keydown', e => { if (e.key === 'Escape') p.classList.remove('open'); });
      setInterval(tick, 500); setInterval(level, 150); addEventListener('pagehide', stopMic);
    }
    function draw() {
      const b = id('fxSes'), p = id('fxSesP'); if (!b) return; b.hidden = !was; if (!was) { p.classList.remove('open'); const t = id('fxTalk'); if (t.h) t.innerHTML = t.h = ''; return; } const m = row(me9), hush = !!(mic && ros && m && (quiet(m) || (ros.r.length > 1 && !ros.r.some(e => e.v !== me9 && canSend(e))))); b.classList.toggle('on', !!mic); b.classList.toggle('sus', hush); b.classList.toggle('bz', busy); b.firstChild.setAttribute('aria-pressed', !!mic); b.firstChild.title = mic ? 'Mikrofonu kapat' : 'Mikrofonu aç';
      if (!p.classList.contains('open')) return; const bs = ros && m && ros.b === m.i, nm = new Map(ppl().map(x => [x.id, x.n])), note = m && quiet(m) ? 'Masayı yöneten seni susturdu.' : ros && ros.pr && ros.pr.includes(me9) ? `${nm.get((row(ros.pr[ros.pr[0] === me9 ? 1 : 0]) || {}).i) || ''} ile gizli konuşuyorsun.` : (rule().not && rule().not()) || '', L = ros ? ros.r.filter(e => e.v !== me9) : [];
      const h = `<h3>Sesli sohbet</h3><button type="button" class="fx-sb ${mic ? '' : 'go'}" data-k="mic">${busy ? 'İzin bekleniyor...' : mic ? 'Mikrofonu kapat' : '🎤 Mikrofonu aç'}</button><div class="fx-s2"><button type="button" class="fx-sb ${deaf ? 'act' : ''}" data-k="deaf">${deaf ? '🔇 Ses kapalı' : '🔊 Ses açık'}</button>${bs && L.length ? `<button type="button" class="fx-sb ${ros.all ? 'act' : ''}" data-k="all">${ros.all ? 'Susturmayı kaldır' : 'Herkesi sustur'}</button>` : ''}</div>${note ? `<p class="fx-sn">${esc(note)}</p>` : ''}<div class="fx-sl">${L.map(e => `<div class="fx-sr" data-r="${esc(e.v)}"><b>${esc(nm.get(e.i) || 'Oyuncu')}</b><i>${quiet(e) ? 'susturuldu' : e.m ? '🎤' : 'dinliyor'}</i><button type="button" class="${off9.has(e.v) ? 'act' : ''}" data-k="off" data-v="${esc(e.v)}" title="Sadece bende sesini kapat" aria-label="Sadece bende sesini kapat">${off9.has(e.v) ? '🔇' : '🔊'}</button>${bs && rule().gizli ? `<button type="button" class="${ros.pr && ros.pr[1] === e.v ? 'giz' : ''}" data-k="pr" data-v="${esc(e.v)}" title="Gizli konuş" aria-label="Gizli konuş">🤫</button>` : ''}${bs ? `<button type="button" class="${ros.mu.includes(e.v) ? 'act' : ''}" data-k="mu" data-v="${esc(e.v)}" title="Herkes için sustur" aria-label="Herkes için sustur">🚫</button>` : ''}</div>`).join('') || '<div class="fx-sr"><i>Odada başka oyuncu yok.</i></div>'}</div>`; if (h !== drawn) { drawn = h; p.innerHTML = h; }
    }
    return { host: (c, d) => { if (d && typeof d === 'object') host(c, d); }, hear: d => { if (d && typeof d === 'object') hear(d); }, ui, tick, info: () => ({ ros, mic: !!mic, me: me9, talk: [...talk.keys()], pc: [...P].map(([v, p]) => [v, p.pc.connectionState, !!p.cur, p.el ? p.el.muted : null]) }) };
  })();
  FX.ses = VC;

  // ==================== BAŞLAT ====================
  if (typeof MV === 'undefined') R.classList.add('fx-g'); themeUI(); hud(); chat(); if (!W.flixRun) lobiUI(), VC.ui(); applyAll(get('hakanastily_theme_v1', DEF), false); fillName(); D.querySelectorAll('a[href]').forEach(tidy); D.addEventListener('click', e => { const a = e.target.closest && e.target.closest('a[href]'); if (a) tidy(a); }, true); drawOff(); askOff(); subs.push(drawOff); announcer(); subs.push(announcer); setTimeout(() => { if (/[?&]don=1/.test(location.search)) { history.replaceState(null, '', location.pathname); resume(); } else dropEnded(); drawAct(); }, 60); if (token && get('flix_ban_v1', 0)) banned(true); if (PAGE === 'games.html') setInterval(askOff, 30000);
  addEventListener('storage', e => { if (e.key === 'hakanastily_theme_v1' && e.newValue) applyAll(get('hakanastily_theme_v1', DEF)); if (e.key === 'flix_guest_v1' && e.newValue) { guest = get('flix_guest_v1', guest); changed(); } if (e.key === 'flix_acc_v1' || e.key === 'flix_token_v1') { token = get('flix_token_v1', null); acc = token ? get('flix_acc_v1', null) : null; if (!token) dmUnread = 0; updateBadges(); fillName(); changed(); } if (e.key === 'flix_ann_seen' || e.key === 'flix_ann_latest') { annLatest = +get('flix_ann_latest', 0) || 0; updateBadges(); } });
  const pn = id('playerName'); if (pn) pn.addEventListener('change', () => { const n = pn.value.trim().slice(0, 14); if (n) { set('flix_player_name', n); push(); } });
  if (token && api) call('me').then(r => { take(r.me, r.look); lookSoon(); const L = get('flix_pend_v1', []); if (Array.isArray(L) && L.length) { set('flix_pend_v1', L.slice(1)); FX.result(L[0].game, { ...L[0], late: 1 }); } /* bağlantı yüzünden yazılamayan sonuç */ if (!get('flix_dirty_v1', 0)) usePrefs(r.me.prefs); else flush(); }).catch(() => {}); setTimeout(() => dispatchEvent(new Event('flix')), 0);
})();

// ==================== BİRİKEN KAR VE YAPRAKLAR ====================
// Kar, yaprak ve kiraz modunda ekranın altında birikir; fareyle itilir. Ayarları sayfadaki "weather" nesnesinden okur.
(() => {
  const base = document.getElementById('rainCanvas');
  if (!base || typeof weather === 'undefined' || typeof weatherLeaf !== 'function') return;
  const cv = document.createElement('canvas'), X = cv.getContext('2d'), css = getComputedStyle(base), rnd = Math.random;
  cv.id = 'birikme'; cv.setAttribute('aria-hidden', 'true');
  cv.style.cssText = `position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:${css.zIndex}`;
  base.after(cv);
  // Kar her şeyin üstünde görünür; oyun masalarında kartları kapatmasın diye lobi açıkken üstte, oyunda arkada kalır
  const table = /\/(oyun|okey|pisti|uno|blackjack|kizmabirader|adamasmaca|ciz|vampirkoylu|dnd|satranc|mayin|rulet|slot)(\.html)?$/.test(location.pathname), under = css.zIndex;
  const LEDGE_SEL = '.dugme .dg, .game-card, .lobby-card, .room-card', MODAL_SEL = '#fxDmM.open > div, #fxAnnM.open > div, #fxAM.open > div, #fxCard.open > div, #fxQM.open, dialog[open]', LC = 6;
  const lobbyOpen = () => table && Array.from(document.querySelectorAll('.lobby-card, .room-card')).some(el => {
    if (el.offsetParent === null) return false;
    const cs = getComputedStyle(el);
    return cs.visibility !== 'hidden' && parseFloat(cs.opacity) > 0.1;
  });
  let curZ = '';
  const layer = () => {
    const z = mode === 'snow' ? (table ? (lobbyOpen() ? 5 : under) : 9990) : under;
    const zs = String(z);
    if (zs === curZ) return;
    curZ = zs;
    cv.style.zIndex = zs;
    base.style.zIndex = mode === 'snow' && !table ? '9990' : '';
  };

  const C = 4, MAX_BALL = 3, G = 0.38;
  let w = 0, h = 0, mode = '', fade = 1, last = 0, raf = 0, lastSpawn = 0;
  let H = [], cap = [], own = [], balls = [], bits = [], rings = [], leaves = [], bins = [];
  const ledges = new Map();
  let ledgeDirty = true, ledgeAt = 0, topClip = 0, styleVer = 0;
  const M = { x: 0, y: 0, px: 0, py: 0, on: false };
  const want = () => (window.weatherLite ? '' : { snow: 'snow', leaves: 'leaves', sakura: 'sakura' }[weather.precip] || '');
  const col = x => Math.max(0, Math.min(H.length - 1, Math.floor(x / C)));
  const maxBallR = () => Math.min(72, Math.max(48, h * 0.095));

  function reset() {
    H = Array(Math.ceil(w / C) + 1).fill(0); own = Array(H.length).fill(null); balls = []; bits = []; rings = []; leaves = []; bins = [];
    lastSpawn = 0;
    ledges.clear(); ledgeDirty = true; styleVer++;
    const top = Math.min(24, h * 0.034), a = rnd() * 6, b = rnd() * 6;
    cap = H.map((_, i) => top * (0.76 + 0.15 * Math.sin(i * 0.021 + a) + 0.09 * Math.sin(i * 0.057 + b)));
  }
  function size() {
    if (w === innerWidth && h === innerHeight) return;
    w = innerWidth; h = innerHeight; cv.width = w; cv.height = h; reset();
  }

  // ---------- Kar ----------
  // Topun geçtiği yer, top patlayana kadar ancak ince bir tabaka tutar
  const limit = i => (own[i] && !own[i].dead ? cap[i] * 0.3 : cap[i]);
  function deposit(x, much) {
    const c = Math.round(x / C), n = 7;
    for (let k = -n; k <= n; k++) {
      const i = c + k, L = limit(i);
      if (i >= 0 && i < H.length && H[i] < L) H[i] = Math.min(L, H[i] + much * (1 - (k / (n + 1)) ** 2));
    }
  }
  function puffAt(x, y, vx, vy, r, a = 0.85, da = 0.032) {
    if (bits.length >= 180) return;
    bits.push({ x, y, vx, vy, r, puff: true, a, da });
  }
  function collect(b, x0, x1, k = 1) {
    const lo = Math.min(x0, x1) - b.r * 0.85, hi = Math.max(x0, x1) + b.r * 0.85;
    const a = col(lo), z = col(hi), mid = (x0 + x1) * 0.5, span = Math.max(1, (hi - lo) * 0.5);
    let gained = 0;
    for (let i = a; i <= z; i++) {
      const keep = cap[i] * 0.14;
      if (H[i] > keep) {
        const d = Math.min(1, Math.abs(i * C - mid) / span);
        const fall = 0.5 + 0.5 * Math.cos(d * Math.PI);
        const take = (H[i] - keep) * Math.min(1, (0.28 + 0.34 * fall) * k);
        H[i] -= take;
        const da = take * C * 0.56;
        b.area += da; gained += da;
      }
      own[i] = b;
    }
    if (gained > 0.35) {
      const dir = Math.sign(x1 - x0 || b.vx || 1), cnt = Math.min(2, 1 + Math.floor(gained / 18));
      for (let q = 0; q < cnt; q++) puffAt(b.x - dir * b.r * (0.25 + rnd() * 0.5), h - Math.max(2, H[col(b.x)]) - rnd() * 4, -dir * (0.6 + rnd() * 2.2), -(1.2 + rnd() * 2.4), 1.6 + rnd() * 2.4, 0.82, 0.032 + rnd() * 0.015);
    }
    const maxR = maxBallR();
    b.tr = Math.min(maxR * 1.02, Math.sqrt(b.area / Math.PI));
    if (b.r >= maxR * 0.98) burst(b, true);
  }
  function burst(b, overfill = false) {
    if (b.dead) return;
    b.dead = true;
    rings.push({ x: b.x, y: b.y, r: b.r * 0.65, max: b.r * (overfill ? 2.6 : 1.7), a: overfill ? 0.78 : 0.45 });
    const room = Math.max(0, 180 - bits.length);
    const n = Math.min(room, overfill ? Math.min(115, 60 + Math.round(b.r * 1.1)) : Math.min(75, 22 + Math.round(b.r * 0.8)));
    for (let i = 0; i < n; i++) {
      const a = rnd() * 6.283, q = Math.sqrt(rnd()) * b.r, puff = i % 3 === 0 || (overfill && rnd() < 0.35);
      const spd = (overfill ? 2.4 : 1.5) + rnd() * ((overfill ? 6.2 : 3.2) + b.r * 0.11);
      const vx = Math.cos(a) * spd - (overfill ? 0 : Math.sign(b.x - w / 2) * rnd() * 4.5);
      const vy = Math.sin(a) * spd - (overfill ? 3.8 : 2.8) - rnd() * (overfill ? 6.2 : 4.5);
      if (puff) puffAt(b.x + Math.cos(a) * q, b.y + Math.sin(a) * q, vx * 0.72, vy * 0.72, 2.6 + rnd() * (3.2 + b.r * 0.09), 0.9, 0.02 + rnd() * 0.016);
      else bits.push({ x: b.x + Math.cos(a) * q, y: b.y + Math.sin(a) * q, vx, vy, r: 1.5 + rnd() * (2.2 + b.r * 0.075), puff: false, a: 1, da: 0 });
    }
  }
  function pushSnow(dx, k = 1, now = performance.now()) {
    if (Math.abs(dx) < 0.8) return;
    const dir = Math.sign(dx), lo = Math.min(M.px, M.x), hi = Math.max(M.px, M.x);
    let hit = false;
    for (const b of balls) {
      if (b.dead || M.y < b.y - b.r - 6 || hi < b.x - b.r || lo > b.x + b.r) continue;
      if ((b.x - M.px) * dir < -b.r * 0.5) continue;
      hit = true; b.idle = 0;
      const nx = Math.max(b.r, Math.min(w - b.r, M.x + dir * b.r * 0.85));
      if ((nx - b.x) * dir > 0) b.x = nx;
      const targetVx = dir * Math.min(13, Math.max(1.8, Math.abs(dx) * 0.58));
      b.vx += (targetVx - b.vx) * Math.min(1, 0.45 * k);
      if (rnd() < 0.5) puffAt(b.x - dir * b.r * 0.6, h - Math.max(2, H[col(b.x)]), -dir * (0.8 + rnd() * 1.8), -(1 + rnd() * 1.8), 1.4 + rnd() * 2, 0.72, 0.036);
    }
    const i = col(M.x);
    if (!hit && H[i] > 1.5 && M.y > h - H[i] - 18) {
      const i0 = col(lo - 10), i1 = col(hi + 10);
      for (let j = i0; j <= i1; j++) {
        if (H[j] > 1.2) H[j] = Math.max(0.9, H[j] * (0.9 - Math.min(0.16, Math.abs(dx) * 0.008)));
      }
      const cnt = Math.min(2, Math.ceil(Math.abs(dx) / 8));
      for (let q = 0; q < cnt; q++) puffAt(M.x + (rnd() - 0.5) * 8, h - H[i] - rnd() * 3, dir * (0.4 + rnd() * 1.6), -(1 + rnd() * 2), 1.4 + rnd() * 1.8, 0.7, 0.038);
    }
    if (hit || balls.length >= MAX_BALL || H[i] < 5.5 || M.y < h - H[i] - 6 || now - lastSpawn <= 650) return;
    const minGap = Math.max(220, w * 0.22);
    if (balls.some(b => !b.dead && Math.abs(b.x - M.x) < minGap)) return;
    const bx = Math.max(16, Math.min(w - 16, M.x + dir * 10));
    const b = { x: bx, px: bx, y: h - Math.min(H[i] * 0.4, 8), r: 8, tr: 11, area: 380, vx: dir * Math.min(5, 1.8 + Math.abs(dx) * 0.25), rot: 0, idle: 0, stress: 0, dead: false };
    balls.push(b); lastSpawn = now;
  }
  const tmp = document.createElement('canvas'), TX = tmp.getContext('2d');
  let skin = null;
  function ballSkin() { // sıkışmış kar: pürüzlü kenar, topaklar ve küçük çukurlar; bir kez çizilir
    if (skin) return skin;
    skin = document.createElement('canvas'); skin.width = skin.height = 264;
    const c = skin.getContext('2d'); c.translate(132, 132); c.fillStyle = '#eaf0fa';
    c.beginPath(); for (let i = 0; i < 90; i++) { const a = i / 90 * 6.283, q = 116 + Math.sin(a * 5 + 1) * 1.8 + Math.sin(a * 11) * 1.5 + rnd() * 3; c.lineTo(Math.cos(a) * q, Math.sin(a) * q); } c.fill();
    c.globalCompositeOperation = 'source-atop';
    for (let i = 0; i < 420; i++) {
      const a = rnd() * 6.283, q = Math.sqrt(rnd()) * 116, x = Math.cos(a) * q, y = Math.sin(a) * q, r = 3 + rnd() * rnd() * 17;
      c.fillStyle = 'rgba(140, 160, 202, 0.2)'; c.beginPath(); c.ellipse(x + r * 0.16, y + r * 0.2, r, r * 0.75, a, 0, 6.283); c.fill();
      c.fillStyle = 'rgba(255, 255, 255, 0.5)'; c.beginPath(); c.ellipse(x, y, r * 0.9, r * 0.66, a, 0, 6.283); c.fill();
    }
    for (let i = 0; i < 46; i++) { const a = rnd() * 6.283, q = Math.sqrt(rnd()) * 108; c.fillStyle = 'rgba(104, 126, 176, 0.34)'; c.beginPath(); c.ellipse(Math.cos(a) * q, Math.sin(a) * q, 1.5 + rnd() * 4, 1 + rnd() * 2, a, 0, 6.283); c.fill(); }
    return skin;
  }

  // ---------- Buton ve Kart Üstü İnce Kar ----------
  function syncLedges(now) {
    if (!ledgeDirty && now - ledgeAt < 100) return;
    ledgeDirty = false; ledgeAt = now;
    if (table) layer();
    const openModals = [...document.querySelectorAll(MODAL_SEL)].filter(el => el.offsetParent !== null && getComputedStyle(el).visibility !== 'hidden' && parseFloat(getComputedStyle(el).opacity) > 0.1);
    let clip = 0;
    if (!openModals.length) {
      document.querySelectorAll('.topnav, .site-top, header').forEach(el => {
        const cs = getComputedStyle(el);
        if (cs.position !== 'fixed' && cs.position !== 'sticky') return;
        const r = el.getBoundingClientRect();
        if (r.top < 20 && r.bottom > clip && r.bottom < 160 && el.offsetParent !== null) clip = r.bottom;
      });
    }
    topClip = clip;
    const targets = openModals.length ? [openModals[openModals.length - 1]] : (table && !lobbyOpen() ? [] : document.querySelectorAll(LEDGE_SEL));
    const ledgeBaseY = (L, x) => {
      if (L.rL > 0 && x < L.left + L.rL) { const d = L.left + L.rL - x; return L.y + L.rL - Math.sqrt(Math.max(0, L.rL * L.rL - d * d)); }
      if (L.rR > 0 && x > L.right - L.rR) { const d = x - (L.right - L.rR); return L.y + L.rR - Math.sqrt(Math.max(0, L.rR * L.rR - d * d)); }
      return L.y;
    };
    const seen = new Set();
    targets.forEach(el => {
      if (el.offsetParent === null) return;
      const r = el.getBoundingClientRect();
      if (r.width < 40 || r.height < 20 || r.bottom < 0 || r.top > h) return;
      const cs = getComputedStyle(el);
      if (cs.visibility === 'hidden' || parseFloat(cs.opacity) < 0.1) return;
      let L = ledges.get(el);
      const needStyle = !L || L.sv !== styleVer || Math.abs(L.w0 - r.width) > 2;
      let rL, rR;
      if (needStyle) {
        rL = Math.min(parseFloat(cs.borderTopLeftRadius) || 0, r.height * 0.5, r.width * 0.45);
        rR = Math.min(parseFloat(cs.borderTopRightRadius) || 0, r.height * 0.5, r.width * 0.45);
      } else {
        rL = L.rL; rR = L.rR;
      }
      const x0 = r.left + rL * 0.68, x1 = r.right - rR * 0.68, sw = x1 - x0;
      if (sw < 28) return;
      const isBtn = el.classList.contains('dg');
      const n = Math.max(8, Math.round(sw / LC));
      if (!L || Math.abs(L.n - n) > 2) {
        const ph = rnd() * 6.283, ph2 = rnd() * 6.283, baseH = isBtn ? 4.8 : 6.2;
        const pts = new Float32Array(n + 1), capL = new Float32Array(n + 1), by = new Float32Array(n + 1);
        for (let i = 0; i <= n; i++) {
          const t = i / n, taper = Math.pow(Math.max(0, Math.sin(t * Math.PI)), 0.78);
          const wave = 0.72 + 0.18 * Math.sin(t * 7.5 + ph) + 0.12 * Math.sin(t * 15 + ph2);
          capL[i] = i === 0 || i === n ? 0 : baseH * wave * taper;
          pts[i] = i === 0 || i === n ? 0 : Math.min(capL[i], 0.55 * taper);
        }
        L = { el, n, pts, cap: capL, by, left: r.left, right: r.right, w0: r.width, sv: styleVer, rL, rR, x0, x1, y: r.top, sw, step: sw / n, isBtn, on: true };
        for (let i = 0; i <= n; i++) L.by[i] = ledgeBaseY(L, x0 + i * L.step);
        ledges.set(el, L);
      } else {
        const moved = L.y !== r.top || L.x0 !== x0 || L.rL !== rL || L.rR !== rR;
        L.left = r.left; L.right = r.right; L.w0 = r.width; L.sv = styleVer; L.rL = rL; L.rR = rR;
        L.x0 = x0; L.x1 = x1; L.y = r.top; L.sw = sw; L.step = sw / L.n; L.on = true;
        if (moved) for (let i = 0; i <= L.n; i++) L.by[i] = ledgeBaseY(L, x0 + i * L.step);
      }
      seen.add(el);
    });
    for (const [el, L] of ledges) {
      if (!el.isConnected) ledges.delete(el);
      else if (!seen.has(el)) L.on = false;
    }
  }
  function depositLedge(L, x, much) {
    const idx = Math.round((x - L.x0) / L.step), rad = 3;
    for (let j = -rad; j <= rad; j++) {
      const i = idx + j;
      if (i < 0 || i > L.n) continue;
      const f = 1 - (j / (rad + 1)) ** 2;
      L.pts[i] = Math.min(L.cap[i], L.pts[i] + much * f);
    }
  }
  function updateLedges(k, dx) {
    const active = [];
    for (const L of ledges.values()) if (L.on && L.y >= topClip - 2 && L.y <= h - 10) active.push(L);
    if (!active.length) return;
    if (mode === want()) {
      for (const d of weatherParticles) {
        if (!d.r) continue;
        for (const L of active) {
          if (d.y >= L.y - 3 && d.y <= L.y + 7 && d.x >= L.x0 && d.x <= L.x1 && rnd() < 0.36) {
            depositLedge(L, d.x, 0.55 + rnd() * 0.55);
            d.y = -12 - rnd() * 30; d.x = rnd() * w;
            break;
          }
        }
      }
      const rate = weather.density * weather.speed * k * 0.06;
      for (const L of active) {
        for (let n = rate; n > 0; n--) if (n >= 1 || rnd() < n) depositLedge(L, L.x0 + rnd() * L.sw, 0.55 + rnd() * 0.35);
      }
    }
    const dy = M.y - M.py, sp = Math.hypot(dx, dy);
    const yLo = Math.min(M.py, M.y), yHi = Math.max(M.py, M.y);
    const xLo = Math.min(M.px, M.x), xHi = Math.max(M.px, M.x);
    for (const L of active) {
      if (M.on && sp > 0.3 && yHi >= L.y - 24 && yLo <= L.y + 28 && xHi >= L.x0 - 18 && xLo <= L.x1 + 18) {
        const i0 = Math.max(0, Math.round((xLo - L.x0) / L.step) - 5);
        const i1 = Math.min(L.n, Math.round((xHi - L.x0) / L.step) + 5);
        for (let i = i0; i <= i1; i++) {
          if (L.pts[i] < 0.35) continue;
          const prev = L.pts[i];
          L.pts[i] *= 0.2;
          if (L.pts[i] < 0.45) L.pts[i] = 0;
          if (prev > 0.7 && rnd() < 0.5) puffAt(L.x0 + i * L.step, L.y - prev, (Math.sign(dx) || (rnd() < 0.5 ? -1 : 1)) * (0.8 + rnd() * 2), -(0.8 + rnd() * 2), 1.3 + rnd() * 1.8, 0.82, 0.036);
        }
      }
      for (let i = 1; i < L.n; i++) {
        const d = L.pts[i] - L.pts[i - 1];
        if (Math.abs(d) > 0.7) { const m = (Math.abs(d) - 0.7) * 0.16 * Math.sign(d); L.pts[i] -= m; L.pts[i - 1] += m; }
      }
    }
    X.save();
    if (topClip > 0) { X.beginPath(); X.rect(0, topClip, w, h - topClip); X.clip(); }
    for (const L of active) {
      let peak = 0;
      for (let i = 0; i <= L.n; i++) if (L.pts[i] > peak) peak = L.pts[i];
      if (peak < 0.35) continue;
      const by = L.by;
      const g = X.createLinearGradient(0, L.y - peak - 1, 0, Math.max(by[0], by[L.n], L.y) + 1.6);
      g.addColorStop(0, 'rgba(255, 255, 255, 0.96)');
      g.addColorStop(1, 'rgba(214, 230, 250, 0.82)');
      X.fillStyle = g;
      X.beginPath();
      X.moveTo(L.x0, by[0]);
      for (let i = 0; i < L.n; i++) {
        const px = L.x0 + i * L.step, py = by[i] - L.pts[i];
        const nx = L.x0 + (i + 1) * L.step, ny = by[i + 1] - L.pts[i + 1];
        X.quadraticCurveTo(px, py, (px + nx) * 0.5, (py + ny) * 0.5);
      }
      X.lineTo(L.x1, by[L.n]);
      for (let i = L.n; i >= 0; i--) {
        const px = L.x0 + i * L.step, dip = 1.1 * Math.sin((i / L.n) * Math.PI);
        X.lineTo(px, by[i] + dip);
      }
      X.closePath();
      X.fill();
      X.strokeStyle = 'rgba(255, 255, 255, 0.85)'; X.lineWidth = 1;
      X.beginPath();
      for (let i = 1; i < L.n; i++) {
        const px = L.x0 + i * L.step, py = by[i] - L.pts[i];
        const nx = L.x0 + (i + 1) * L.step, ny = by[i + 1] - L.pts[i + 1];
        if (i === 1) X.moveTo(px, py);
        else X.quadraticCurveTo(px, py, (px + nx) * 0.5, (py + ny) * 0.5);
      }
      X.stroke();
    }
    X.restore();
  }

  function snow(k, now) {
    syncLedges(now);
    const dx = M.x - M.px, maxR = maxBallR();
    updateLedges(k, dx);
    if (mode === want()) {
      for (const d of weatherParticles) {
        if (d.y > h - H[col(d.x)] && d.y < h + 40 && d.r) { deposit(d.x, d.r * 1.5); d.y = -12 - rnd() * 30; d.x = rnd() * w; }
      }
      // Seyrek yağışta da zemin yavaşça dolsun
      for (let n = weather.density * weather.speed * k * 0.22; n > 0; n--) if (n >= 1 || rnd() < n) deposit(rnd() * w, 2.4);
    }
    pushSnow(dx, k, now);
    for (const b of balls) {
      if (b.dead) continue;
      const x0 = b.px !== undefined ? b.px : b.x;
      b.x += b.vx * k; b.vx *= Math.pow(0.962, k);
      if (b.x - b.r < 0) {
        b.x = b.r;
        if (Math.abs(b.vx) > 1.2) { burst(b, b.stress > 0.5); continue; }
        b.vx = Math.abs(b.vx) * 0.45;
      } else if (b.x + b.r > w) {
        b.x = w - b.r;
        if (Math.abs(b.vx) > 1.2) { burst(b, b.stress > 0.5); continue; }
        b.vx = -Math.abs(b.vx) * 0.45;
      }
      b.r += (b.tr - b.r) * Math.min(1, 0.2 * k);
      b.rot += (b.x - x0) / Math.max(6, b.r); b.idle += k;
      if (Math.abs(b.x - x0) > 0.05) collect(b, x0, b.x, k);
      b.px = b.x;
      if (b.dead) continue;
      const g = h - b.r * 0.94 - H[col(b.x)] * 0.5;
      b.y += (g - b.y) * (b.y > h - 1 ? 1 : Math.min(1, 0.32 * k));
      b.stress = Math.max(0, Math.min(1, (b.r - maxR * 0.72) / (maxR * 0.28)));
      if (b.stress > 0.25 && rnd() < b.stress * 0.45 * k) {
        const a = rnd() * 6.283;
        puffAt(b.x + Math.cos(a) * b.r * 0.9, b.y + Math.sin(a) * b.r * 0.9, Math.cos(a) * 1.4, Math.sin(a) * 1.2 - 0.8, 1.4 + rnd() * 1.8, 0.75, 0.04);
      }
      if (b.r >= maxR * 0.98 || b.idle > 3200) burst(b, b.r >= maxR * 0.98 || b.stress > 0.5);
    }
    // Yan yana gelen iki top tek top olur
    for (const a of balls) for (const b of balls) if (a !== b && !a.dead && !b.dead && a.r >= b.r && Math.abs(a.x - b.x) < (a.r + b.r) * 0.92) {
      a.area += b.area; a.vx += b.vx * 0.5; b.dead = true;
      a.tr = Math.min(maxR * 1.02, Math.sqrt(a.area / Math.PI));
      own.forEach((o, i) => { if (o === b) own[i] = a; });
      if (a.tr >= maxR * 1.02) burst(a, true);
    }
    balls = balls.filter(b => !b.dead);
    // Dik kenarlar yumuşak bir yamaca kayar
    for (let i = 1; i < H.length; i++) { const d = H[i] - H[i - 1]; if (Math.abs(d) > 2.6) { const m = (Math.abs(d) - 2.6) * 0.22 * Math.sign(d); H[i] -= m; H[i - 1] += m; } }

    const g = X.createLinearGradient(0, h - 46, 0, h);
    g.addColorStop(0, 'rgba(250, 252, 255, 0.96)'); g.addColorStop(0.5, 'rgba(226, 235, 249, 0.9)'); g.addColorStop(1, 'rgba(186, 202, 230, 0.86)');
    X.fillStyle = g; X.beginPath(); X.moveTo(0, h); X.lineTo(0, h - H[0]);
    for (let i = 0; i < H.length - 1; i++) {
      const px = i * C, py = h - H[i], nx = (i + 1) * C, ny = h - H[i + 1];
      X.quadraticCurveTo(px, py, (px + nx) * 0.5, (py + ny) * 0.5);
    }
    X.lineTo(w, h - H[H.length - 1]); X.lineTo(w, h); X.closePath(); X.fill();
    X.strokeStyle = 'rgba(255, 255, 255, 0.78)'; X.lineWidth = 1.5; X.beginPath();
    let pen = false;
    for (let i = 0; i < H.length - 1; i++) {
      if (H[i] > 0.6) {
        const px = i * C, py = h - H[i], nx = (i + 1) * C, ny = h - H[i + 1];
        if (!pen) { X.moveTo(px, py); pen = true; }
        X.quadraticCurveTo(px, py, (px + nx) * 0.5, (py + ny) * 0.5);
      } else pen = false;
    }
    X.stroke();

    for (const b of balls) {
      const R = Math.ceil(b.r * 1.12), S = R * 2;
      X.fillStyle = 'rgba(40, 56, 96, 0.22)'; X.beginPath(); X.ellipse(b.x, h - 3, b.r * 0.88, Math.max(3, b.r * 0.1), 0, 0, 6.283); X.fill();
      if (tmp.width < S || tmp.height < S) tmp.width = tmp.height = S; else TX.clearRect(0, 0, tmp.width, tmp.height);
      TX.save(); TX.translate(R, R); TX.rotate(b.rot); TX.drawImage(ballSkin(), -R, -R, S, S); TX.restore();
      // Işık hep sol üstten gelir, doku topla birlikte döner
      TX.globalCompositeOperation = 'source-atop';
      const s = TX.createRadialGradient(R - b.r * 0.4, R - b.r * 0.45, b.r * 0.15, R - b.r * 0.12, R - b.r * 0.15, b.r * 1.25);
      s.addColorStop(0, 'rgba(255, 255, 255, 0.5)'); s.addColorStop(0.45, 'rgba(214, 226, 248, 0.08)'); s.addColorStop(0.8, 'rgba(92, 116, 170, 0.42)'); s.addColorStop(1, 'rgba(52, 70, 122, 0.68)');
      TX.fillStyle = s; TX.fillRect(0, 0, S, S); TX.globalCompositeOperation = 'source-over';
      if (b.stress > 0.45) {
        X.strokeStyle = `rgba(230, 246, 255, ${(b.stress * 0.5).toFixed(2)})`;
        X.lineWidth = 2.5 + b.stress * 3;
        X.beginPath(); X.arc(b.x, b.y, b.r * 1.03, 0, 6.283); X.stroke();
      }
      X.drawImage(tmp, 0, 0, S, S, b.x - R, b.y - R, S, S);
      if (b.stress > 0.45) {
        X.strokeStyle = `rgba(120, 165, 225, ${(b.stress * 0.65).toFixed(2)})`;
        X.lineWidth = 1.3;
        X.beginPath();
        for (let ci = 0; ci < 3; ci++) {
          const ca = ci * 2.1 + b.rot * 0.4, cr = b.r * 0.35;
          X.moveTo(b.x + Math.cos(ca) * cr, b.y + Math.sin(ca) * cr);
          X.lineTo(b.x + Math.cos(ca + 0.25) * b.r * 0.65, b.y + Math.sin(ca - 0.15) * b.r * 0.65);
          X.lineTo(b.x + Math.cos(ca - 0.18) * b.r * 0.88, b.y + Math.sin(ca + 0.22) * b.r * 0.88);
        }
        X.stroke();
      }
    }
    rings = rings.filter(rg => {
      rg.r += (rg.max - rg.r) * Math.min(1, 0.24 * k);
      rg.a -= 0.042 * k;
      if (rg.a <= 0.02) return false;
      X.strokeStyle = `rgba(235, 247, 255, ${rg.a.toFixed(3)})`;
      X.lineWidth = Math.max(1, 4.5 * rg.a);
      X.beginPath(); X.arc(rg.x, rg.y, rg.r, 0, 6.283); X.stroke();
      return true;
    });
    bits = bits.filter(p => {
      if (p.puff) {
        p.vy += G * 0.42 * k; p.vx *= Math.pow(0.95, k); p.x += p.vx * k; p.y += p.vy * k;
        p.a -= (p.da || 0.03) * k;
        if (p.a <= 0.02 || p.y > h + 20) return false;
        X.globalAlpha = p.a; X.fillStyle = '#f4f8ff';
        X.beginPath(); X.arc(p.x, p.y, p.r, 0, 6.283); X.fill();
        return true;
      }
      p.vy += G * k; p.x += p.vx * k; p.y += p.vy * k;
      if (p.x < 0 || p.x > w) { p.vx *= -0.5; p.x = Math.max(0, Math.min(w, p.x)); }
      if (p.vy > 0 && p.y > h - H[col(p.x)]) { deposit(p.x, p.r * 0.7); return false; }
      X.globalAlpha = 1; X.fillStyle = '#eef4ff';
      X.beginPath(); X.arc(p.x, p.y, p.r, 0, 6.283); X.fill(); return true;
    });
    X.globalAlpha = 1;
  }

  // ---------- Yaprak ve kiraz çiçeği ----------
  const BIN = 22, STEP = 4.5;
  function leaf(x, y) {
    const L = mode === 'leaves';
    return { x, y, r: L ? 8 + rnd() * 8 : 6 + rnd() * 5, a: rnd() * 6.283, va: (rnd() - 0.5) * 0.06, vx: 0, vy: 0.8 + rnd() * 0.8, f: 0.6 + rnd() * 0.4, ph: rnd() * 6.283, c: Math.floor(rnd() * 4), rest: false, o: 0.72 + rnd() * 0.28 };
  }
  function foliage(k) {
    const max = Math.min(430, Math.round(w / 3.6)), nb = Math.ceil(w / BIN) + 1;
    if (mode === want() && leaves.length < max) {
      for (const d of weatherParticles) if (d.y > h - 8 - (bins[Math.floor(d.x / BIN)] || 0) * STEP && leaves.length < max) { const n = leaf(d.x, d.y); n.c = d.c; n.r = d.r; n.a = d.a; leaves.push(n); d.y = -20; d.x = rnd() * w; }
      if (rnd() < 0.055 * k * weather.density * weather.speed) leaves.push(leaf(rnd() * w, -20));
    }
    const dx = M.x - M.px, dy = M.y - M.py, sp = Math.hypot(dx, dy), old = bins;
    bins = Array(nb).fill(0);
    for (const p of leaves) {
      if (sp > 1.5) { // farenin geçtiği çizgiye uzaklık
        const t = Math.max(0, Math.min(1, ((p.x - M.px) * dx + (p.y - M.py) * dy) / (sp * sp))), q = Math.hypot(p.x - M.px - dx * t, p.y - M.py - dy * t), R = 62;
        if (q < R) { const e = 1 - q / R, s = Math.min(sp, 45); p.vx += dx / sp * s * 0.24 * e; p.vy += dy / sp * s * 0.1 * e - s * 0.09 * e * rnd(); p.va = (rnd() - 0.5) * 0.35; p.rest = false; }
      }
      let b = Math.max(0, Math.min(nb - 1, Math.floor(p.x / BIN))), level = bins[b];
      if (p.rest) {
        const l = b ? old[b - 1] || 0 : 99, r = b < nb - 1 ? old[b + 1] || 0 : 99; // yüksek yığından kenara kay
        if (level > Math.min(l, r) + 4) p.x += (l < r ? -1 : 1) * 1.1 * k;
        const y = h - 5 - level * STEP;
        if (y - p.y > 14) { p.rest = false; p.vy = 0; } else p.y += (y - p.y) * Math.min(1, 0.2 * k);
        bins[b]++;
      } else {
        p.ph += 0.05 * k; p.vy = Math.min(2.1 * p.f, p.vy + 0.13 * k); p.vx *= Math.pow(0.955, k);
        p.x += (p.vx + Math.sin(p.ph) * 0.7) * k; p.y += p.vy * k; p.a += p.va * k;
        const y = h - 5 - (old[b] || 0) * STEP;
        if (p.vy > 0 && p.y >= y) {
          p.y = Math.min(p.y, h - 5);
          if (Math.abs(p.vx) < 1.2) { p.rest = true; p.vx = 0; bins[b]++; } else { p.vy = -Math.abs(p.vx) * 0.12; p.vx *= 0.82; }
        }
      }
      if (p.x < 6) { p.x = 6; p.vx = Math.abs(p.vx) * 0.4; } else if (p.x > w - 6) { p.x = w - 6; p.vx = -Math.abs(p.vx) * 0.4; }
      const sx = p.rest ? 1 : 0.4 + 0.6 * Math.abs(Math.cos(p.ph)), c = Math.cos(p.a), s = Math.sin(p.a);
      X.setTransform(c * sx, s * sx, -s, c, p.x, p.y); X.globalAlpha = p.o;
      X.drawImage(weatherLeaf(mode === 'sakura', p.c), -p.r, -p.r, p.r * 2, p.r * 2);
    }
    X.setTransform(1, 0, 0, 1, 0, 0); X.globalAlpha = 1;
  }

  function frame(now) {
    const next = want(), k = Math.min(3, Math.max(0.2, (now - last) / 16.7)); last = now;
    size();
    if (next !== mode) { fade -= 0.035 * k; if (!mode || fade <= 0) { mode = next; reset(); layer(); fade = 1; } } else if (fade < 1) fade = Math.min(1, fade + 0.05 * k);
    cv.style.opacity = fade;
    X.clearRect(0, 0, w, h);
    if (mode === 'snow') snow(k, now); else if (mode) foliage(k);
    M.px = M.x; M.py = M.y;
    raf = mode || next ? requestAnimationFrame(frame) : 0;
  }
  addEventListener('pointermove', e => {
    M.x = e.clientX; M.y = e.clientY;
    if (!M.on) { M.on = true; M.px = M.x; M.py = M.y; }
  }, { passive: true, capture: true });
  addEventListener('pointerdown', e => { M.x = M.px = e.clientX; M.y = M.py = e.clientY; M.on = true; }, { passive: true, capture: true });
  document.addEventListener('click', () => { ledgeDirty = true; setTimeout(() => { ledgeDirty = true; }, 60); setTimeout(() => { ledgeDirty = true; }, 220); }, true);
  document.addEventListener('keydown', () => { ledgeDirty = true; setTimeout(() => { ledgeDirty = true; }, 80); }, true);
  addEventListener('scroll', () => { ledgeDirty = true; }, { passive: true, capture: true });
  addEventListener('resize', () => { ledgeDirty = true; styleVer++; }, { passive: true });
  document.documentElement.addEventListener('pointerleave', () => { M.on = false; });
  setInterval(() => { if (!raf && want()) { last = performance.now(); raf = requestAnimationFrame(frame); } }, 400);
})();

// Popup/modal içinden metin seçip dışarıda bırakınca oluşan sahte backdrop tıklamasını engelle
(() => {
  const POP_SEL = 'dialog[open], .modal.open, .popover.open, #weatherPopover.open';
  const inside = (el, e) => {
    if (el.tagName === 'DIALOG') {
      const r = el.getBoundingClientRect();
      return e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
    }
    return el.classList.contains('modal') ? e.target !== el : true;
  };
  let downPop = null;
  window.addEventListener('pointerdown', e => {
    const p = e.target && e.target.closest ? e.target.closest(POP_SEL) : null;
    downPop = p && inside(p, e) ? p : null;
  }, true);
  window.addEventListener('pointerup', () => { if (downPop) setTimeout(() => { downPop = null; }, 0); }, true);
  window.addEventListener('pointercancel', () => { downPop = null; }, true);
  window.addEventListener('click', e => {
    if (!downPop) return;
    const p = downPop; downPop = null;
    if (!p.isConnected) return;
    const escaped = p.tagName === 'DIALOG'
      ? (e.target === p && !inside(p, e)) || !p.contains(e.target)
      : p.classList.contains('modal')
        ? (e.target === p || !p.contains(e.target))
        : !p.contains(e.target);
    if (escaped) { e.stopImmediatePropagation(); e.preventDefault(); }
  }, true);
})();

// 3D kamera hareket ederken oyunlardaki bot konuşma balonlarını (.bubble[data-b]) koltuğa kilitli tut
(() => {
  let raf = 0;
  function tick() {
    raf = 0;
    const list = document.querySelectorAll('.bubble[data-b]');
    if (!list.length) return;
    const vw = window.innerWidth, vh = window.innerHeight;
    list.forEach(b => {
      const a = document.querySelector('#stage [data-seat="' + b.dataset.b + '"]');
      if (!a) return;
      const r = a.getBoundingClientRect();
      if (!r.width && !r.height) return;
      const w = b.offsetWidth, h = b.offsetHeight, below = r.top < vh * 0.45;
      b.style.left = Math.max(6, Math.min(vw - w - 6, r.left + r.width / 2 - w / 2)) + 'px';
      b.style.top = (below ? Math.min(vh - h - 6, r.bottom + 6) : Math.max(60, r.top - h - 8)) + 'px';
    });
    raf = requestAnimationFrame(tick);
  }
  const kick = () => { if (!raf && document.querySelector('.bubble[data-b]')) raf = requestAnimationFrame(tick); };
  const start = () => {
    if (!document.body) return;
    new MutationObserver(kick).observe(document.body, { childList: true });
    kick();
  };
  if (document.body) start(); else document.addEventListener('DOMContentLoaded', start, { once: true });
})();
