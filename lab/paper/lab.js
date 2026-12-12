/* =========================================================
   paper/lab.js — the scaffolding. Nothing in production
   imports this. It turns taste into a config, and saves it.
   ========================================================= */
(function () {
  'use strict';
  var M = window.PaperMotifs, Paper = window.Paper;

  var STOCKS = {};
  Object.keys(Paper.STOCK).forEach(function (k) { STOCKS[k] = k; });
  var PROJECTS = {};
  M.ORDER.forEach(function (s) { PROJECTS[M.LABEL[s]] = s; });
  var ASPECT = { '4:3': 4 / 3, '1:1': 1, '3:2': 1.5, '16:9': 16 / 9 };

  function defaults() {
    return {
      seed: 20261212, seeds: {},
      mode: 'shadowbox', project: 'silly-bots',
      aspect: '4:3',
      groundResearch: 'mist', groundMisc: 'cream', papercutSheet: 'deep',
      motifScale: 0.62, offsetX: 0, offsetY: 0, placement: 0.8,
      tilt: 0, lightAz: 135, lightEl: 42, softness: 0.35, shadow: 0.42,
      ao: 0.12, edgeLight: 0.35, falloff: 0.35,
      spacing: 10, thickness: 3,
      tooth: 0.07, toothScale: 1, tear: true, tearRough: 4, tearCore: 4.5,
      grain: 0.03, grainSize: 1.1, grainChroma: 0.25, grainPeak: 0.35,
      vignette: 0.3, lift: 0.025, shoulder: 0.12, warmth: 0.015, saturation: 0.96
    };
  }

  /* Every row has a tested min and max. */
  var SCHEMA = [
    ['scene', [
      ['project', 'project', 'select', PROJECTS],
      ['aspect', 'aspect', 'select', { '4:3 (cards)': '4:3', '1:1 (carousel)': '1:1', '3:2': '3:2', '16:9': '16:9' }],
      ['groundResearch', 'ground · research', 'select', STOCKS],
      ['groundMisc', 'ground · other', 'select', STOCKS],
      ['papercutSheet', 'papercut sheet', 'select', STOCKS, null, null, 'Papercut mode only: the sheet the motif is cut out of'],
      ['motifScale', 'motif scale', 'range', 0.45, 0.8, 0.01, 'the object should fill 40-60% of the frame'],
      ['offsetX', 'offset x', 'range', -0.15, 0.15, 0.005],
      ['offsetY', 'offset y', 'range', -0.15, 0.15, 0.005],
      ['placement', 'hand placement', 'range', 0, 3, 0.1, 'every cut piece put down slightly off. 0 = vector-perfect']
    ]],
    ['camera & light', [
      ['tilt', 'camera tilt', 'range', 0, 35, 1, '0 = straight down. higher shows the stack from the front'],
      ['lightAz', 'light from', 'range', 0, 360, 1, '135 = upper left'],
      ['lightEl', 'light height', 'range', 18, 75, 1, 'lower lamp = longer shadows and louder tooth'],
      ['softness', 'softness', 'range', 0.05, 1, 0.01, 'size of the lamp: shadow blur grows with height'],
      ['shadow', 'shadow strength', 'range', 0, 0.8, 0.01, 'the fill card: lower = more bounce'],
      ['ao', 'box shade', 'range', 0, 0.35, 0.01, 'lower layers sit in the shade of upper ones'],
      ['edgeLight', 'edge light', 'range', 0, 0.9, 0.01, 'cut edges facing the lamp catch it'],
      ['falloff', 'light falloff', 'range', 0, 1, 0.01, 'stops darker on the far side of the table']
    ]],
    ['paper', [
      ['spacing', 'layer spacing', 'range', 0, 26, 0.5, 'height of each spacer, in px at 1200 wide'],
      ['thickness', 'edge thickness', 'range', 0, 8, 0.5, 'visible only with camera tilt'],
      ['tooth', 'tooth', 'range', 0, 0.6, 0.01, 'paper relief, lit by the same lamp'],
      ['toothScale', 'tooth scale', 'range', 0.5, 2.5, 0.05],
      ['tear', 'torn edge', 'bool', null, null, null, 'Shadowbox only, on the one piece the motif marks'],
      ['tearRough', 'tear roughness', 'range', 0.5, 8, 0.1],
      ['tearCore', 'white core', 'range', 0, 7, 0.1, 'the fibrous white that shows on one side of a tear']
    ]],
    ['film', [
      ['grain', 'grain', 'range', 0, 0.09, 0.001, 'density units. Tri-X at this size is about 0.02-0.03'],
      ['grainSize', 'grain size', 'range', 0.6, 3, 0.05, 'clump size in px at 1200 wide'],
      ['grainChroma', 'colour grain', 'range', 0, 0.6, 0.01, '0 = black-and-white grain on colour'],
      ['grainPeak', 'grain peak tone', 'range', 0.2, 0.6, 0.01, 'where grain is loudest. negative film: low mids'],
      ['vignette', 'vignette', 'range', 0, 0.8, 0.01, 'stops at the corners. above 0.5 becomes a look'],
      ['lift', 'black lift', 'range', 0, 0.08, 0.001],
      ['shoulder', 'highlight shoulder', 'range', 0, 0.4, 0.01],
      ['warmth', 'warmth', 'range', -0.06, 0.06, 0.001],
      ['saturation', 'saturation', 'range', 0.75, 1.15, 0.01]
    ]]
  ];

  var cfg = defaults();
  var view = 'one', raw = 0, pSlug = null, pAspect = null;
  var stage = document.getElementById('stage');
  var grid = document.getElementById('grid');
  var saved = [];
  try { saved = JSON.parse(localStorage.getItem('paper.saved') || '[]'); } catch (e) { saved = []; }
  try { var last = JSON.parse(localStorage.getItem('paper.current') || 'null'); if (last) cfg = Object.assign(defaults(), last); } catch (e) {}

  function remember() { try { localStorage.setItem('paper.current', JSON.stringify(cfg)); } catch (e) {} }
  function newSeed() { return Math.floor(Math.random() * 1e9); }
  function seedOf(slug) { return cfg.seeds[slug] != null ? cfg.seeds[slug] : 'base'; }

  var off = document.createElement('canvas');
  function renderTo(canvas, W, slug) {
    var H = Math.round(W / ASPECT[cfg.aspect]);
    canvas.width = W; canvas.height = H;
    Paper.render(canvas.getContext('2d'), W, H, cfg, slug);
  }

  var raf = null, gen = 0;
  function draw() {
    if (raf) return;
    raf = requestAnimationFrame(function () {
      raf = null; remember();
      document.getElementById('proj').textContent = M.LABEL[cfg.project];
      document.getElementById('seed').textContent = seedOf(cfg.project);
      if (view === 'one') drawOne(); else drawAll();
    });
  }

  function drawOne() {
    var t0 = performance.now();
    renderTo(off, 1200, cfg.project);
    var wrap = stage.parentElement, dpr = Math.min(2, window.devicePixelRatio || 1);
    var aw = wrap.clientWidth, ah = wrap.clientHeight, a = off.width / off.height;
    var w = Math.min(aw, ah * a), h = w / a;
    stage.width = Math.round(w * dpr); stage.height = Math.round(h * dpr);
    stage.style.width = w + 'px'; stage.style.height = h + 'px';
    var c = stage.getContext('2d');
    c.imageSmoothingQuality = 'high';
    c.drawImage(off, 0, 0, stage.width, stage.height);
    document.getElementById('ms').textContent = Math.round(performance.now() - t0) + 'ms';
  }

  // All fourteen at about card size: the real test of a series.
  function drawAll() {
    var my = ++gen, t0 = performance.now();
    if (grid.children.length !== M.ORDER.length) {
      grid.innerHTML = '';
      M.ORDER.forEach(function (slug) {
        var f = document.createElement('figure'); f.className = 'cell'; f.dataset.slug = slug;
        f.innerHTML = '<canvas></canvas><figcaption><span>' + M.LABEL[slug] + '</span><span class="s"></span></figcaption>';
        f.addEventListener('dblclick', function () { cfg.project = slug; setView('one'); buildPanel(); });
        f.addEventListener('click', function (e) { if (e.detail > 1) return; rerollAll(); });
        grid.appendChild(f);
      });
    }
    var i = 0;
    (function next() {
      if (my !== gen || i >= M.ORDER.length) {
        if (my === gen) document.getElementById('ms').textContent = Math.round(performance.now() - t0) + 'ms · 14';
        return;
      }
      var slug = M.ORDER[i++], cell = grid.children[i - 1];
      renderTo(cell.querySelector('canvas'), 560, slug);
      cell.querySelector('.s').textContent = seedOf(slug);
      setTimeout(next, 0);
    })();
  }

  /* ---- panel ---- */
  function buildPanel() {
    var host = document.getElementById('knobs');
    host.innerHTML = '';
    SCHEMA.forEach(function (grp) {
      var sec = document.createElement('section'); sec.className = 'grp';
      var hd = document.createElement('h3'); hd.textContent = grp[0]; sec.appendChild(hd);
      grp[1].forEach(function (row) { sec.appendChild(makeRow(row)); });
      host.appendChild(sec);
    });
  }
  function makeRow(row) {
    var key = row[0], type = row[2], note = row[6];
    var el = document.createElement('label'); el.className = 'row';
    var nm = document.createElement('span'); nm.className = 'nm'; nm.textContent = row[1]; el.appendChild(nm);
    if (note) el.title = note;
    var input;
    if (type === 'range') {
      var wrap = document.createElement('span'); wrap.className = 'ctl';
      input = document.createElement('input'); input.type = 'range';
      input.min = row[3]; input.max = row[4]; input.step = row[5]; input.value = cfg[key];
      var out = document.createElement('i'); out.textContent = fmt(cfg[key]);
      input.addEventListener('input', function () { cfg[key] = parseFloat(input.value); out.textContent = fmt(cfg[key]); draw(); });
      wrap.appendChild(input); wrap.appendChild(out); el.appendChild(wrap);
    } else if (type === 'select') {
      input = document.createElement('select');
      Object.keys(row[3]).forEach(function (k) {
        var o = document.createElement('option'); o.value = row[3][k]; o.textContent = k;
        if (row[3][k] === cfg[key]) o.selected = true;
        input.appendChild(o);
      });
      input.addEventListener('change', function () { cfg[key] = input.value; draw(); });
      el.appendChild(input);
    } else {
      input = document.createElement('input'); input.type = 'checkbox'; input.checked = !!cfg[key];
      input.addEventListener('change', function () { cfg[key] = input.checked; draw(); });
      el.appendChild(input);
    }
    return el;
  }
  function fmt(v) { return Math.abs(v) >= 100 || v === Math.round(v) ? String(v) : (Math.abs(v) < 0.1 ? v.toFixed(3) : v.toFixed(2)); }

  /* ---- saved rail ---- */
  function renderRail() {
    var rail = document.getElementById('rail'); rail.innerHTML = '';
    if (!saved.length) { rail.innerHTML = '<p class="hint">saved looks land here</p>'; return; }
    saved.forEach(function (entry, i) {
      var b = document.createElement('button'); b.className = 'chip';
      var d = new Date(entry.at);
      b.innerHTML = '<em>' + entry.config.mode + '</em><span>' + d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) + '</span>';
      b.title = 'click to re-apply · shift-click to remove';
      b.addEventListener('click', function (e) {
        if (e.shiftKey) { saved.splice(i, 1); localStorage.setItem('paper.saved', JSON.stringify(saved)); renderRail(); return; }
        cfg = Object.assign(defaults(), JSON.parse(JSON.stringify(entry.config)));
        syncTabs(); buildPanel(); draw();
      });
      rail.appendChild(b);
    });
  }

  function save() {
    var json = JSON.stringify(cfg, null, 2);
    saved.unshift({ at: Date.now(), config: JSON.parse(json) });
    saved = saved.slice(0, 24);
    try { localStorage.setItem('paper.saved', JSON.stringify(saved)); } catch (e) {}
    renderRail();
    var status = document.getElementById('status');
    if (navigator.clipboard) navigator.clipboard.writeText(json).catch(function () {});
    fetch('http://127.0.0.1:4714/save', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: json })
      .then(function (r) { return r.json(); })
      .then(function (r) { status.textContent = 'written to ' + r.path + ' · also on your clipboard'; })
      .catch(function () {
        status.innerHTML = 'copied to clipboard · <a href="#" id="dl">download json</a> · run <code>node lab/paper/save-server.js</code> to write _data/paper.json';
        document.getElementById('dl').addEventListener('click', function (e) {
          e.preventDefault();
          var a = document.createElement('a');
          a.href = URL.createObjectURL(new Blob([json], { type: 'application/json' }));
          a.download = 'paper-look.json'; a.click();
        });
      });
  }

  /* ---- wiring ---- */
  function syncTabs() {
    [].forEach.call(document.querySelectorAll('.tab[data-mode]'), function (t) { t.setAttribute('aria-selected', String(t.dataset.mode === cfg.mode)); });
    [].forEach.call(document.querySelectorAll('.tab[data-view]'), function (t) { t.setAttribute('aria-selected', String(t.dataset.view === view)); });
    document.body.classList.toggle('all', view === 'all');
  }
  function setView(v) { view = v; syncTabs(); draw(); }
  function rerollOne() { cfg.seeds[cfg.project] = newSeed(); draw(); }
  function rerollAll() { M.ORDER.forEach(function (s) { cfg.seeds[s] = newSeed(); }); draw(); }
  function step(d) {
    var i = M.ORDER.indexOf(cfg.project);
    cfg.project = M.ORDER[(i + d + M.ORDER.length) % M.ORDER.length];
    buildPanel(); draw();
  }

  [].forEach.call(document.querySelectorAll('.tab[data-mode]'), function (t) {
    t.addEventListener('click', function () { cfg.mode = t.dataset.mode; syncTabs(); draw(); });
  });
  [].forEach.call(document.querySelectorAll('.tab[data-view]'), function (t) {
    t.addEventListener('click', function () { setView(t.dataset.view); });
  });
  // A new variation is one click, never one prompt.
  stage.addEventListener('click', rerollOne);
  document.getElementById('reroll').addEventListener('click', function () { view === 'one' ? rerollOne() : rerollAll(); });
  document.getElementById('save').addEventListener('click', save);
  document.getElementById('reset').addEventListener('click', function () {
    var keep = { project: cfg.project, mode: cfg.mode };
    cfg = Object.assign(defaults(), keep); syncTabs(); buildPanel(); draw();
  });
  document.getElementById('png').addEventListener('click', function () {
    var c = document.createElement('canvas'); renderTo(c, 1200, cfg.project);
    var a = document.createElement('a'); a.href = c.toDataURL('image/png'); a.download = cfg.project + '.png'; a.click();
  });
  window.addEventListener('resize', draw);
  window.addEventListener('keydown', function (e) {
    var tag = (e.target.tagName || '').toLowerCase();
    if (tag === 'input' || tag === 'select') return;
    if (e.key === ' ') { e.preventDefault(); view === 'one' ? rerollOne() : rerollAll(); }
    if (e.key === 'ArrowRight') step(1);
    if (e.key === 'ArrowLeft') step(-1);
    if (e.key === 's' && (e.metaKey || e.ctrlKey)) { e.preventDefault(); save(); }
  });

  // #all, #p=silly-bots, #m=papercut, #fresh — shareable views (and handy for screenshots)
  (function () {
    var h = location.hash.slice(1);
    if (!h) return;
    h.split('&').forEach(function (kv) {
      var a = kv.split('=');
      if (a[0] === 'fresh') cfg = defaults();
      if (a[0] === 'all') view = 'all';
      if (a[0] === 'p' && M.LABEL[a[1]]) pSlug = a[1];
      if (a[0] === 'm') cfg.mode = a[1];
      if (a[0] === 'tilt') cfg.tilt = +a[1];
      if (a[0] === 'raw') raw = +(a[1] || 1200);
      // #cfg=<base64 json> — render a saved look exactly (used by the export script)
      if (a[0] === 'cfg') cfg = Object.assign(defaults(), JSON.parse(atob(decodeURIComponent(a[1]))));
      if (a[0] === 'aspect') pAspect = decodeURIComponent(a[1]);
    });
  })();
  if (pSlug) cfg.project = pSlug;
  if (pAspect) cfg.aspect = pAspect;
  // #raw=1200 — just the picture at 1:1, nothing else (for checking texture, and for export)
  if (raw) {
    document.body.innerHTML = '';
    document.body.style.cssText = 'margin:0;background:#000;display:block;overflow:hidden';
    var c = document.createElement('canvas');
    renderTo(c, raw, cfg.project);
    c.style.cssText = 'display:block;width:' + c.width + 'px;height:' + c.height + 'px';
    document.body.appendChild(c);
    return;
  }

  syncTabs(); buildPanel(); renderRail(); draw();

  window.Lab = {
    get config() { return cfg; },
    set: function (k, v) { cfg[k] = v; buildPanel(); draw(); return v; },
    view: setView, draw: draw, save: save, defaults: defaults
  };
})();
