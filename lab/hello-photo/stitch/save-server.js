#!/usr/bin/env node
/* Optional. Saves stitch configs to _data/hello-stitch.json so the real
   site can import the keeper. The lab falls back to clipboard when this
   is not running.

   node lab/hello-photo/stitch/save-server.js
*/
const http = require('http');
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..', '..', '..');
const OUT = path.join(ROOT, '_data', 'hello-stitch.json');
const PORT = 4718;

const read = () => {
  try { return JSON.parse(fs.readFileSync(OUT, 'utf8')); } catch (e) { return { keeper: null, saved: [] }; }
};

http.createServer((req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') { res.writeHead(204); return res.end(); }
  if (req.method === 'GET' && req.url === '/saved') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    return res.end(JSON.stringify(read()));
  }
  if (req.method !== 'POST' || req.url !== '/save') { res.writeHead(404); return res.end(); }

  let body = '';
  req.on('data', c => { body += c; if (body.length > 1e6) req.destroy(); });
  req.on('end', () => {
    try {
      const cfg = JSON.parse(body);
      const all = read();
      all.saved = (all.saved || []).filter(s => JSON.stringify(s) !== JSON.stringify(cfg));
      all.saved.unshift(cfg);
      all.saved = all.saved.slice(0, 40);
      all.keeper = cfg;             // the most recent save is the one the site reads
      all.updated = new Date().toISOString();
      fs.mkdirSync(path.dirname(OUT), { recursive: true });
      fs.writeFileSync(OUT, JSON.stringify(all, null, 2));
      console.log('saved ' + cfg.mode + ' #' + cfg.seed + ' -> _data/hello-stitch.json');
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ ok: true, path: '_data/hello-stitch.json' }));
    } catch (e) {
      res.writeHead(400); res.end(JSON.stringify({ error: String(e) }));
    }
  });
}).listen(PORT, '127.0.0.1', () => {
  console.log('stitch save-server on http://127.0.0.1:' + PORT + ' -> ' + OUT);
});
