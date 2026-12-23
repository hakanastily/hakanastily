(async () => {
  window.ERR = []; ['error', 'warn'].forEach(k => { const o = console[k]; console[k] = (...a) => { ERR.push(k + ' ' + a.map(x => x && x.stack || String(x)).join(' ').slice(0, 300)); o(...a); }; });
  window.process = { env: { TURSO_DATABASE_URL: 'http://127.0.0.1:8124', PEPPER: 'yerel-sinama', ADMIN_PASS: 'yerel-sinama' } };
  const M = (await import('/api/hesap.mjs')).default, F = window.fetch.bind(window), H = { origin: 'http://localhost:8123', host: 'localhost:8123' }; window.CALLS = [];
  window.fetch = (u, o = {}) => { const s = String(u); if (!s.startsWith('/api/hesap')) return F(u, o); const h = { ...H }; for (const k in o.headers || {}) h[k.toLowerCase()] = o.headers[k]; CALLS.push(s.split('p=')[1]); return M.fetch({ url: location.origin + s, method: o.method || 'GET', headers: { get: k => h[k.toLowerCase()] || null }, text: async () => o.body || '' }); };
  window.SQL = async (q, a = []) => (await (await F('http://127.0.0.1:8124/v2/pipeline', { method: 'POST', body: JSON.stringify({ requests: [{ type: 'execute', stmt: { sql: q, args: a.map(v => ({ type: 'text', value: String(v) })) } }] }) })).json()).results[0];
  window.API = async (p, d, tok) => { const r = await fetch('/api/hesap?p=' + p, { method: 'POST', headers: tok ? { Authorization: 'Bearer ' + tok } : {}, body: JSON.stringify(d || {}) }); return [r.status, await r.json()]; };
})();

window.T0={w:20};
window.put=(v,x,y,W=1,H=1,one)=>{const c=[];for(let b=0;b<H;b++)for(let a=0;a<W;a++)c.push((y+b)*S.g.w+x+a);send('paint',{k:'o',v,c,one})};
window.el=(n,x,y,W,H)=>{const c=[];for(let b=0;b<H;b++)for(let a=0;a<W;a++)c.push((y+b)*S.g.w+x+a);for(let i=0;i<n;i++)send('paint',{k:'e',v:'+',c})};
window.zz=ms=>new Promise(r=>setTimeout(r,ms));
window.mkroom=async(n,pw)=>{ await zz(500); $('playerName').value=n; if(pw){document.querySelector('.fx-sec [data-k="1"]').click();$('fxPw').value=pw}else document.querySelector('.fx-sec [data-k="0"]').click(); $('createBtn').click(); await zz(2500); document.querySelector('[data-room=start]').click(); await zz(700); return code; };
window.demo=()=>{ put('M',0,0); put('M',2,0,2,2); put('M',5,0,4,3); put('T',10,0); put('T',12,0,2,2); put('O',15,0,3,3); put('H',0,4); put('H',2,4,2,1); put('H',5,4,2,2); put('H',8,4,3,2); put('H',12,4,3,3); put('K',16,4); put('K',18,4,2,2); put('R',0,7,2,2); el(1,3,8,5,4); el(1,4,8,4,3); el(2,6,8,2,2); put('s',3,9); put('s',5,11); put('W',9,8,4,1); put('W',9,9,1,3); put('D',11,8); put('E',14,8,4,1); put('E',17,9,1,2); put('F',14,10); put('C',18,8,2,2); put('Q',10,10); put('J',11,10); put('A',12,10); put('X',10,12); put('L',12,12,2,1); put('N',15,12); put('f',16,12); put('p',17,12,2,2); put('B',0,11,3,1); put('G',8,13); put('m',0,12,2,2); };
