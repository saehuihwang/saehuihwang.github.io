#!/usr/bin/env node
/* Optional. Writes a saved config to _data/press.json so the real
   site can import it. The lab falls back to clipboard + download
   when this is not running.

   node lab/press/save-server.js
*/
const http = require('http');
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..', '..');
const OUT = path.join(ROOT, '_data', 'press.json');
const PORT = 4712;

http.createServer((req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') { res.writeHead(204); return res.end(); }
  if (req.method !== 'POST' || req.url !== '/save') { res.writeHead(404); return res.end(); }

  let body = '';
  req.on('data', c => { body += c; if (body.length > 1e6) req.destroy(); });
  req.on('end', () => {
    try {
      const cfg = JSON.parse(body);
      let all = {};
      if (fs.existsSync(OUT)) { try { all = JSON.parse(fs.readFileSync(OUT, 'utf8')); } catch (e) {} }
      all[cfg.mode] = cfg;
      fs.mkdirSync(path.dirname(OUT), { recursive: true });
      fs.writeFileSync(OUT, JSON.stringify(all, null, 2));
      console.log('saved ' + cfg.mode + ' seed ' + cfg.seed + ' -> _data/press.json');
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ ok: true, path: '_data/press.json' }));
    } catch (e) {
      res.writeHead(400); res.end(JSON.stringify({ error: String(e) }));
    }
  });
}).listen(PORT, '127.0.0.1', () => {
  console.log('press save-server on http://127.0.0.1:' + PORT + ' -> ' + OUT);
});
