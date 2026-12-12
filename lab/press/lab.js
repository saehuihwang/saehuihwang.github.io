/* =========================================================
   press/lab.js — the scaffolding.

   Nothing in production imports this. It exists to turn taste
   decisions into a config object, and to save that object.
   ========================================================= */
(function () {
  'use strict';

  /* ---- Real Riso spot inks. Not invented hexes. ---- */
  var INKS = {
    'Federal Blue': '#3D5588', 'Medium Blue': '#3255A4', 'Blue': '#0078BF',
    'Cornflower': '#62A8E5', 'Teal': '#00838A', 'Mint': '#82D8D5',
    'Green': '#00A95C', 'Hunter Green': '#407060', 'Yellow': '#FFE800',
    'Flat Gold': '#BB8B41', 'Orange': '#FF6C2F', 'Bright Red': '#F15060',
    'Red': '#FF665E', 'Fluorescent Pink': '#FF48B0', 'Burgundy': '#914E72',
    'Purple': '#765BA7', 'Violet': '#9D7AD2', 'Brown': '#925F52',
    'Light Gray': '#88898A', 'Black': '#191715'
  };

  var GROUNDS = {
    'Book white #FFFFF8': '#FFFFF8',
    'Mohawk #F6F5F1': '#F6F5F1',
    'Cosmic latte #FFF8E7': '#FFF8E7',
    'Oyster #F2EFE6': '#F2EFE6',
    'Cover stock #E8E7E0': '#E8E7E0'
  };

  var IMAGES = {
    'CapSmith': '/assets/images/papers/capsmith-teaser.jpg',
    'Co-design': '/assets/images/papers/codesign-artefacts.png',
    'Spatiotemporal': '/assets/images/papers/spatiotemporal-teaser.png',
    'Vibrotactile': '/assets/images/papers/vibrotactile-overview.png',
    'Portrait': '/assets/images/Saehui_Profile_square.png',
    'AR garden': '/assets/images/AR-thumbnail_1.8.2-min.png',
    'Balloon': '/assets/images/HAB.jpeg'
  };

  /* ---------------------------------------------------------
     Defaults. Every number here is a decision; every one of
     them has a knob.
     --------------------------------------------------------- */
  function defaults() {
    return {
      seed: 20261212,
      mode: 'stamp',
      paper: {
        ground: '#FFFFF8',
        inkA: '#3D5588',
        inkB: '#F15060',
        overlapLift: 0.15,
        lightAngle: 118,
        lightFalloff: 3,
        grain: 0
      },
      stamp: {
        text: "CHI '25", sub: '', face: 'sans', weight: 600,
        size: 26, tracking: 2.5, gain: 0.05, shape: 'rect', borderWeight: 2.4,
        useInkB: false,
        inkLevel: 0.95, ring: 0.62, ringWidth: 2,
        pressureAngle: 212, pressureLow: 68, inkStarve: 0.55,
        speckle: 0.26, speckleScale: 1.3,
        bite: 0.46, biteScale: 3.2,
        dropout: 0.18,
        borderBreaks: 5,
        peripheral: 3,
        rotation: -3.1, pivotDist: 1.6,
        bandSlip: 0.7, bandDensity: 0.14, bandEdges: true
      },
      plate: {
        src: 'Portrait',
        exposure: 0.1, contrast: 1.25,
        lpi: 55, angleA: 45, angleB: 15,
        splitA: 0.95, splitB: 2.1,
        dotGain: 0.32, ceiling: 0.88, inkLevel: 0.93,
        misregX: 1.4, misregY: -0.9, misregRot: 0.25,
        mottle: 0.06, streak: 0.05,
        margin: 26, leadMargin: 42,
        regMarks: true
      },
      mark: {
        kind: 'sheet', useInkB: false,
        weight: 1.9, widthRatio: 1.35,
        drift: 0.45, bias: 0.26, biasSign: 1,
        overshoot: 0.035, edgeRough: 0.3,
        inkLevel: 0.9, dryness: 0.04
      }
    };
  }

  /* ---------------------------------------------------------
     Knob schema. Every row carries a tested min and max: a
     slider that can reach a broken render teaches you to
     distrust the tool.
     --------------------------------------------------------- */
  var SCHEMA = {
    paper: [
      ['ground', 'ground', 'select', GROUNDS],
      ['inkA', 'ink A', 'select', INKS],
      ['inkB', 'ink B', 'select', INKS],
      ['overlapLift', 'overlap lift', 'range', 0, 0.4, 0.01, 'how much lighter the overprint is than a true multiply'],
      ['lightAngle', 'light angle', 'range', 0, 360, 1],
      ['lightFalloff', 'light falloff %', 'range', 0, 6, 0.25, 'a real sheet is never evenly lit; 2-4% is the honest band'],
      ['grain', 'grain', 'range', 0, 0.05, 0.005, 'capped at 0.05. default is none, and none is usually right']
    ],
    stamp: [
      ['text', 'die text', 'text'],
      ['sub', 'dater field', 'text', null, null, null, 'separate rubber bands: plainer face, own register'],
      ['face', 'face', 'select', { sans: 'sans', condensed: 'condensed', serif: 'serif' }],
      ['size', 'size', 'range', 12, 48, 1],
      ['tracking', 'tracking', 'range', 0, 10, 0.25],
      ['gain', 'stroke gain', 'range', 0, 0.14, 0.005, 'rubber spreads under load: strokes print wider than the die, terminals round'],
      ['weight', 'weight', 'range', 400, 800, 100],
      ['shape', 'die shape', 'select', { 'rect': 'rect', 'rounded': 'round', 'circle': 'circle', 'none': 'none' }],
      ['borderWeight', 'border weight', 'range', 0.5, 6, 0.1, 'the border is the first thing to break on a real die'],
      ['useInkB', 'use ink B', 'bool'],
      ['inkLevel', 'ink level', 'range', 0.4, 1.2, 0.02],
      ['ring', 'squeeze ring', 'range', 0, 1.2, 0.02, 'rubber squeezes ink to the perimeter; this is the whole look'],
      ['ringWidth', 'ring width', 'range', 1, 6, 0.5],
      ['pressureAngle', 'pressure angle', 'range', 0, 360, 1, 'which way the hand rocked'],
      ['pressureLow', 'toe coverage %', 'range', 40, 100, 1, 'coverage at the far side of the rock'],
      ['inkStarve', 'starvation', 'range', 0, 1, 0.02, 'thin ink is paler AND warmer'],
      ['speckle', 'interior speckle', 'range', 0, 0.4, 0.01, 'rounded voids at paper-fibre scale'],
      ['speckleScale', 'speckle scale', 'range', 0.6, 5, 0.1],
      ['bite', 'edge bite', 'range', 0, 0.8, 0.02, 'jagged bites out of the outline — a coarser, different noise'],
      ['biteScale', 'bite scale', 'range', 1.5, 12, 0.25],
      ['dropout', 'rock dropout', 'range', 0, 0.5, 0.01, 'one coherent starved region with a smooth boundary'],
      ['borderBreaks', 'border breaks', 'range', 0, 9, 1],
      ['peripheral', 'peripheral specks', 'range', 0, 8, 1, 'stray marks outside the artwork'],
      ['rotation', 'rotation', 'range', -8, 8, 0.1, 'never 0, never a round number'],
      ['pivotDist', 'pivot distance', 'range', 0, 4, 0.1, 'rotation centre sits out near the wrist, so rotating also displaces'],
      ['bandSlip', 'band slip', 'range', 0, 2.5, 0.05, 'a band off its detent'],
      ['bandDensity', 'band density', 'range', -0.3, 0.3, 0.02],
      ['bandEdges', 'band edge hairlines', 'bool']
    ],
    plate: [
      ['src', 'image', 'select', IMAGES],
      ['exposure', 'exposure', 'range', -0.4, 0.4, 0.02, 'lift a dark original before it floods every plate'],
      ['contrast', 'contrast', 'range', 0.5, 2.5, 0.05, 'raise it before separating: a straight greyscale prints too pale'],
      ['lpi', 'screen frequency', 'range', 34, 110, 1, '43-71 is the riso band; 100+ reads as offset'],
      ['angleA', 'screen angle A', 'range', 0, 90, 1],
      ['angleB', 'screen angle B', 'range', 0, 90, 1, 'keep the two at least 30 degrees apart'],
      ['splitA', 'ink A curve', 'range', 0.4, 3, 0.05, 'low = this plate carries the whole image; high = shadows only'],
      ['splitB', 'ink B curve', 'range', 0.4, 3, 0.05, 'keep B above A: one ink carries structure, the other adds depth'],
      ['dotGain', 'dot gain', 'range', 0, 0.6, 0.02, 'uncoated stock prints a 50% tint at about 70%'],
      ['ceiling', 'coverage ceiling', 'range', 0.6, 1, 0.01, 'above ~0.9 the ink floods'],
      ['inkLevel', 'ink level', 'range', 0.5, 1, 0.02],
      ['misregX', 'misregister x', 'range', -5, 5, 0.1, 'rigid and per-plate: the whole layer moves as one body'],
      ['misregY', 'misregister y', 'range', -5, 5, 0.1],
      ['misregRot', 'plate skew', 'range', -0.8, 0.8, 0.05],
      ['mottle', 'mottle', 'range', 0, 0.2, 0.01, 'flats are never flat'],
      ['streak', 'feed streak', 'range', 0, 0.2, 0.01],
      ['margin', 'margin', 'range', 8, 60, 1, 'no bleed: a riso sheet always shows paper'],
      ['leadMargin', 'lead edge margin', 'range', 10, 90, 1],
      ['regMarks', 'registration marks', 'bool']
    ],
    mark: [
      ['kind', 'mark', 'select', {
        'all of them': 'sheet', 'underline': 'underline', 'wavy underline': 'wavy',
        'bracket': 'bracket', 'circle': 'circle', 'leader': 'leader', 'tick': 'tick',
        'caret': 'caret', 'strike': 'strike'
      }],
      ['useInkB', 'use ink B', 'bool'],
      ['weight', 'line weight', 'range', 0.6, 5, 0.1],
      ['widthRatio', 'width ratio', 'range', 1, 2.2, 0.05, '1.0 is a technical pen. above 2 reads as calligraphy'],
      ['drift', 'drift %', 'range', 0, 1.2, 0.02, 'low-frequency wander, as a share of length'],
      ['bias', 'arc bias %', 'range', 0, 0.8, 0.01, 'the forearm pivot. same sign everywhere = one hand'],
      ['biasSign', 'bias sign', 'range', -1, 1, 2],
      ['overshoot', 'overshoot', 'range', 0, 0.1, 0.005, 'the hand never stops on its target'],
      ['edgeRough', 'edge roughness', 'range', 0, 1, 0.02, 'all the high-frequency content lives here, not in the path'],
      ['inkLevel', 'ink level', 'range', 0.4, 1, 0.02],
      ['dryness', 'running dry', 'range', 0, 0.3, 0.01, 'edges go ragged, width survives']
    ]
  };

  /* ---------------------------------------------------------
     State
     --------------------------------------------------------- */
  var cfg = defaults();
  var canvas = document.getElementById('stage');
  var ctx = canvas.getContext('2d');
  var imgCache = {};
  var saved = [];

  try { saved = JSON.parse(localStorage.getItem('press.saved') || '[]'); } catch (e) { saved = []; }

  function loadImage(key, cb) {
    var url = IMAGES[key] || key;
    if (imgCache[url]) { cb(imgCache[url]); return; }
    var im = new Image();
    im.crossOrigin = 'anonymous';
    im.onload = function () { imgCache[url] = im; cb(im); };
    im.onerror = function () { cb(null); };
    im.src = url;
  }

  function sizeCanvas() {
    var wrap = canvas.parentElement;
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    var w = wrap.clientWidth, h = wrap.clientHeight;
    canvas.width = w * dpr; canvas.height = h * dpr;
    canvas.style.width = w + 'px'; canvas.style.height = h + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { w: w, h: h };
  }

  var raf = null;
  function draw() {
    if (raf) return;
    raf = requestAnimationFrame(function () {
      raf = null;
      var d = sizeCanvas();
      var go = function (img) {
        var t0 = performance.now();
        window.Press.render(ctx, d.w, d.h, cfg, img);
        document.getElementById('seed').textContent = cfg.seed;
        document.getElementById('ms').textContent = Math.round(performance.now() - t0) + 'ms';
        document.getElementById('overlap').style.background =
          window.Press.overprint(cfg.paper.inkA, cfg.paper.inkB, cfg.paper.overlapLift);
      };
      if (cfg.mode === 'plate') loadImage(cfg.plate.src, go); else go(null);
    });
  }

  /* ---------------------------------------------------------
     Panel
     --------------------------------------------------------- */
  function buildPanel() {
    var host = document.getElementById('knobs');
    host.innerHTML = '';
    ['paper', cfg.mode].forEach(function (group) {
      var sec = document.createElement('section');
      sec.className = 'grp';
      var hd = document.createElement('h3');
      hd.textContent = group;
      sec.appendChild(hd);
      SCHEMA[group].forEach(function (row) {
        sec.appendChild(makeRow(group, row));
      });
      host.appendChild(sec);
    });
  }

  function makeRow(group, row) {
    var key = row[0], label = row[1], type = row[2];
    var el = document.createElement('label');
    el.className = 'row';
    var name = document.createElement('span');
    name.className = 'nm';
    name.textContent = label;
    var note = row[6] || (type === 'select' ? null : row[6]);
    if (type !== 'select' && type !== 'text' && type !== 'bool') note = row[6];
    if (note) name.title = note;
    el.appendChild(name);

    var input;
    if (type === 'range') {
      var wrap = document.createElement('span');
      wrap.className = 'ctl';
      input = document.createElement('input');
      input.type = 'range';
      input.min = row[3]; input.max = row[4]; input.step = row[5];
      input.value = cfg[group][key];
      var out = document.createElement('i');
      out.textContent = fmt(cfg[group][key]);
      input.addEventListener('input', function () {
        cfg[group][key] = parseFloat(input.value);
        out.textContent = fmt(cfg[group][key]);
        draw();
      });
      wrap.appendChild(input); wrap.appendChild(out);
      el.appendChild(wrap);
    } else if (type === 'select') {
      input = document.createElement('select');
      var opts = row[3];
      Object.keys(opts).forEach(function (k) {
        var o = document.createElement('option');
        o.value = opts[k]; o.textContent = k;
        if (opts[k] === cfg[group][key]) o.selected = true;
        input.appendChild(o);
      });
      // image + ink selects store the key, not the value, for src
      if (key === 'src') {
        input.innerHTML = '';
        Object.keys(opts).forEach(function (k) {
          var o = document.createElement('option');
          o.value = k; o.textContent = k;
          if (k === cfg[group][key]) o.selected = true;
          input.appendChild(o);
        });
      }
      input.addEventListener('change', function () {
        cfg[group][key] = input.value; draw();
      });
      // Every option map is {label: value}. If the current config value is
      // not among the values, the map was written the wrong way round and
      // the render would silently draw nothing.
      if (key !== 'src' && input.selectedIndex < 0) {
        console.warn('press: ' + group + '.' + key + ' = ' + JSON.stringify(cfg[group][key])
          + ' is not one of ' + JSON.stringify(Object.keys(opts).map(function (k) { return opts[k]; })));
      }
      el.appendChild(input);
    } else if (type === 'bool') {
      input = document.createElement('input');
      input.type = 'checkbox';
      input.checked = !!cfg[group][key];
      input.addEventListener('change', function () { cfg[group][key] = input.checked; draw(); });
      el.appendChild(input);
    } else {
      input = document.createElement('input');
      input.type = 'text';
      input.value = cfg[group][key];
      input.addEventListener('input', function () { cfg[group][key] = input.value; draw(); });
      el.appendChild(input);
    }
    if (note) el.title = note;
    return el;
  }

  function fmt(v) {
    return Math.abs(v) >= 100 || v === Math.round(v) ? String(v) : v.toFixed(2);
  }

  /* ---------------------------------------------------------
     Saved rail. Taste is comparative: recalling a saved state
     has to be instant.
     --------------------------------------------------------- */
  function renderRail() {
    var rail = document.getElementById('rail');
    rail.innerHTML = '';
    if (!saved.length) {
      rail.innerHTML = '<p class="hint">saved configs land here</p>';
      return;
    }
    saved.forEach(function (entry, i) {
      var b = document.createElement('button');
      b.className = 'chip';
      b.innerHTML = '<em>' + entry.config.mode + '</em><span>' + entry.config.seed + '</span>';
      b.title = 'click to re-apply · shift-click to remove';
      b.addEventListener('click', function (e) {
        if (e.shiftKey) {
          saved.splice(i, 1);
          localStorage.setItem('press.saved', JSON.stringify(saved));
          renderRail();
          return;
        }
        cfg = JSON.parse(JSON.stringify(entry.config));
        syncModeTabs(); buildPanel(); draw();
      });
      rail.appendChild(b);
    });
  }

  function save() {
    var json = JSON.stringify(cfg, null, 2);
    saved.unshift({ at: Date.now(), config: JSON.parse(json) });
    saved = saved.slice(0, 24);
    localStorage.setItem('press.saved', JSON.stringify(saved));
    renderRail();

    var status = document.getElementById('status');
    if (navigator.clipboard) navigator.clipboard.writeText(json).catch(function () {});

    // If the save server is running, write the file the real site reads.
    fetch('http://127.0.0.1:4712/save', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: json
    }).then(function (r) { return r.json(); }).then(function (r) {
      status.textContent = 'written to ' + r.path + ' · also on your clipboard';
    }).catch(function () {
      // No save server. Clipboard and the rail already have it; a file
      // is one click away rather than an unasked-for download dialog.
      status.innerHTML = 'copied to clipboard · <a href="#" id="dl">download json</a> · '
        + 'run <code>node lab/press/save-server.js</code> to write _data/press.json';
      var dl = document.getElementById('dl');
      dl.addEventListener('click', function (e) {
        e.preventDefault();
        var a = document.createElement('a');
        a.href = URL.createObjectURL(new Blob([json], { type: 'application/json' }));
        a.download = 'press-' + cfg.mode + '-' + cfg.seed + '.json';
        a.click();
      });
    });
  }

  function syncModeTabs() {
    [].forEach.call(document.querySelectorAll('.tab'), function (t) {
      t.setAttribute('aria-selected', String(t.dataset.mode === cfg.mode));
    });
  }

  /* ---------------------------------------------------------
     Wiring
     --------------------------------------------------------- */
  [].forEach.call(document.querySelectorAll('.tab'), function (t) {
    t.addEventListener('click', function () {
      cfg.mode = t.dataset.mode;
      syncModeTabs(); buildPanel(); draw();
    });
  });

  // A new variation is one click, never one prompt.
  canvas.addEventListener('click', function () {
    cfg.seed = Math.floor(Math.random() * 1e9);
    draw();
  });

  document.getElementById('reroll').addEventListener('click', function () {
    cfg.seed = Math.floor(Math.random() * 1e9); draw();
  });
  document.getElementById('save').addEventListener('click', save);
  document.getElementById('reset').addEventListener('click', function () {
    var mode = cfg.mode;
    cfg = defaults(); cfg.mode = mode;
    syncModeTabs(); buildPanel(); draw();
  });
  document.getElementById('swap').addEventListener('click', function () {
    var a = cfg.paper.inkA; cfg.paper.inkA = cfg.paper.inkB; cfg.paper.inkB = a;
    buildPanel(); draw();
  });

  // Drop any image onto the canvas to separate it.
  canvas.addEventListener('dragover', function (e) { e.preventDefault(); });
  canvas.addEventListener('drop', function (e) {
    e.preventDefault();
    var f = e.dataTransfer.files[0];
    if (!f) return;
    var url = URL.createObjectURL(f);
    IMAGES[f.name] = url;
    cfg.mode = 'plate'; cfg.plate.src = f.name;
    syncModeTabs(); buildPanel(); draw();
  });

  window.addEventListener('resize', draw);
  window.addEventListener('keydown', function (e) {
    if (e.key === ' ' && e.target === document.body) {
      e.preventDefault(); cfg.seed = Math.floor(Math.random() * 1e9); draw();
    }
    if (e.key === 's' && (e.metaKey || e.ctrlKey)) { e.preventDefault(); save(); }
  });

  document.fonts && document.fonts.ready.then(draw);
  syncModeTabs(); buildPanel(); renderRail(); draw();

  // The config is the deliverable, so it is readable and writable from
  // the console: Lab.set('stamp.size', 90) then Lab.draw().
  window.Lab = {
    get config() { return cfg; },
    set: function (path, value) {
      var parts = path.split('.'), o = cfg;
      while (parts.length > 1) o = o[parts.shift()];
      o[parts[0]] = value;
      buildPanel(); draw();
      return value;
    },
    draw: draw,
    save: save,
    defaults: defaults
  };
})();
