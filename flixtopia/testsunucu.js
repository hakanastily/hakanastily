// Test modu için küçük yerel dosya sunucusu: hesap, veritabanı ve online bağlantı yoktur.
const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = 8090;
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'application/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.woff2': 'font/woff2' };

http
  .createServer((req, res) => {
    const url = req.url.split('?')[0];
    const file = path.join(__dirname, url === '/' ? 'index.html' : url);
    const allowed = url === '/' || /^\/(src\/|css\/|index\.html$|ayar\.js$)/.test(url);
    if (!allowed || !file.startsWith(__dirname + path.sep)) return res.writeHead(404).end();
    fs.readFile(file, (err, data) => {
      if (err) return res.writeHead(404).end();
      res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
      res.end(data);
    });
  })
  .listen(PORT, '127.0.0.1', () => console.log(`Test modu: http://localhost:${PORT}/?test=1  (kapatmak icin bu pencereyi kapat)`));
