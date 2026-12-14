#!/usr/bin/env node
/* Optional. Keeps one config per word in _data/hello-iam.json, so the real
   hello section can import the keepers. The lab falls back to the clipboard
   when this is not running.

   node lab/hello-photo/iam/save-server.js
*/
const http = require('http');
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..', '..', '..');
const OUT = path.join(ROOT, '_data', 'hello-iam.json');
const PORT = 4719;
const WORDS = ['stem', 'cinephile', 'foodie', 'francophile', 'fitness'];

const read = () => {
  try { return JSON.parse(fs.readFileSync(OUT, 'utf8')); } catch (e) { return { keepers: {} }; }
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
  req.on('data', c => { body += c; if (body.length > 1e5) req.destroy(); });
  req.on('end', () => {
    try {
      const cfg = JSON.parse(body);
      if (!WORDS.includes(cfg.word) || !Number.isInteger(cfg.seed)) throw new Error('bad config');
      const all = read();
      all.keepers = all.keepers || {};
      all.keepers[cfg.word] = cfg;
      all.updated = new Date().toISOString();
      fs.mkdirSync(path.dirname(OUT), { recursive: true });
      fs.writeFileSync(OUT, JSON.stringify(all, null, 2) + '\n');
      console.log('kept ' + cfg.word + ' #' + cfg.seed + ' -> _data/hello-iam.json');
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ ok: true, path: '_data/hello-iam.json' }));
    } catch (e) {
      res.writeHead(400); res.end(JSON.stringify({ error: String(e) }));
    }
  });
}).listen(PORT, '127.0.0.1', () => {
  console.log('iam save-server on http://127.0.0.1:' + PORT + ' -> ' + OUT);
});
