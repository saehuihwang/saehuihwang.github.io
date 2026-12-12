// Bake the pen drawings (the papercut objects as one ink line) into
// _data/pens.json, so production inlines SVG and never loads the lab.
//   node lab/v2/export-pens.js
const fs = require('fs'), path = require('path');
global.window = {};
eval(fs.readFileSync(path.join(__dirname, '../paper/motifs.js'), 'utf8'));
function rng(a) { return function () { a = (a + 0x6D2B79F5) >>> 0; var t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const P = window.PaperMotifs, out = {};
const f = q => q[0].toFixed(1) + ' ' + q[1].toFixed(1);
const inside = q => Math.abs(q[0]) < 54 && Math.abs(q[1]) < 54;
P.ORDER.forEach(slug => {
  const paths = [];
  P.build(slug, rng(7), { x0: -60, y0: -60, x1: 60, y1: 60 }).pieces.forEach(p => {
    if (p.scene) return;
    const hot = p.sheet === 'orange';
    p.rings.forEach(ring => {
      if (ring.every(inside)) { paths.push({ d: 'M' + ring.map(f).join(' L') + ' Z', hot }); return; }
      // a band that bleeds off the frame (sea, ground): draw only the edge you can see
      let run = [];
      const flush = () => { if (run.length > 1) paths.push({ d: 'M' + run.map(f).join(' L'), hot }); run = []; };
      ring.concat([ring[0]]).forEach(q => { if (inside(q)) run.push(q); else flush(); });
      flush();
    });
  });
  out[slug] = paths;
});
fs.writeFileSync(path.join(__dirname, '../../_data/pens.json'), JSON.stringify(out));
console.log(Object.keys(out).map(k => k + ':' + out[k].length).join(' '));
