/* =========================================================
   paper/render.js — layered cut paper, photographed on film.

   render(ctx, W, H, config, slug) is a pure function of config:
   every random value comes from mulberry32 streams seeded from
   config.seeds[slug] (or config.seed). There is no Math.random()
   in this file, and there must never be one.

   All lengths are in "ref px" at 1200 px wide and scaled by
   u = W / 1200, so a 600 px render is the same picture at half
   the resolution.
   ========================================================= */
(function () {
  'use strict';

  /* ---- Rule 3: the paper stocks. Fixed. ---- */
  var STOCK = {
    white:  '#FBF8F1',
    cream:  '#F2E8D2',
    kraft:  '#D8C19C',
    mist:   '#CBD7EA',
    blue:   '#3465AE',
    deep:   '#24477C',
    orange: '#E96629',
    ink:    '#1B2840'
  };
  var SHADOW_RGB = '20,26,40';   // shadows on paper read cool, never pure black

  /* ---------------------------------------------------------
     PRNG
     --------------------------------------------------------- */
  function mulberry32(a) {
    a = a >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      var t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function hashStr(s) {
    var h = 2166136261 >>> 0;
    for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }
  // Independent streams, so moving one knob never reshuffles another's randomness.
  function streams(seed) {
    var base = (seed >>> 0) || 1;
    function s(k) { return mulberry32(base ^ Math.imul(k + 1, 0x9E3779B1)); }
    return { motif: s(1), place: s(2), tear: s(3), tooth: s(4), grain: s(5) };
  }
  function gauss(r) { return (r() + r() + r() - 1.5) * 2; }   // ~unit variance

  /* ---------------------------------------------------------
     Colour
     --------------------------------------------------------- */
  function hexRgb(h) {
    h = h.replace('#', '');
    return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
  }
  function shade(hex, s) {
    var c = hexRgb(hex), t = s < 0 ? 0 : 255, k = Math.min(1, Math.abs(s));
    return 'rgb(' + c.map(function (v) { return Math.round(v + (t - v) * k); }).join(',') + ')';
  }

  /* ---------------------------------------------------------
     1-D fractal noise for torn edges (periodic along a loop)
     --------------------------------------------------------- */
  function loopNoise(r, n, octaves, fuzz) {
    var out = new Float32Array(n);
    var amp = 1, total = 0, span = 60;
    for (var o = 0; o < octaves; o++) {
      var k = Math.min(n, Math.max(3, Math.round(n / span)));   // control points this octave
      var cp = [];
      for (var i = 0; i < k; i++) cp.push(r() * 2 - 1);
      for (var j = 0; j < n; j++) {
        var x = j / n * k, i0 = Math.floor(x) % k, i1 = (i0 + 1) % k, f = x - Math.floor(x);
        f = f * f * (3 - 2 * f);
        out[j] += (cp[i0] * (1 - f) + cp[i1] * f) * amp;
      }
      total += amp; amp *= 0.62; span = Math.max(1.5, span / 2.2);
    }
    for (var m = 0; m < n; m++) out[m] = out[m] / total + (fuzz ? (r() * 2 - 1) * fuzz : 0);
    return out;
  }

  /* ---------------------------------------------------------
     Polygon helpers (screen space)
     --------------------------------------------------------- */
  function area(p) {
    var a = 0;
    for (var i = 0, j = p.length - 1; i < p.length; j = i++) a += (p[j][0] * p[i][1] - p[i][0] * p[j][1]);
    return a / 2;
  }
  function resample(p, step) {
    var out = [];
    for (var i = 0; i < p.length; i++) {
      var a = p[i], b = p[(i + 1) % p.length];
      var dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy);
      var n = Math.max(1, Math.ceil(d / step));
      for (var k = 0; k < n; k++) out.push([a[0] + dx * k / n, a[1] + dy * k / n]);
    }
    return out;
  }
  function normals(p) {
    var sgn = area(p) > 0 ? 1 : -1, out = [];
    for (var i = 0; i < p.length; i++) {
      var a = p[(i - 1 + p.length) % p.length], b = p[(i + 1) % p.length];
      var dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1;
      // outward normal for either winding
      out.push([dy / d * sgn, -dx / d * sgn]);
    }
    return out;
  }
  function tracePath(ctx, rings) {
    ctx.beginPath();
    rings.forEach(function (ring) {
      ctx.moveTo(ring[0][0], ring[0][1]);
      for (var i = 1; i < ring.length; i++) ctx.lineTo(ring[i][0], ring[i][1]);
      ctx.closePath();
    });
  }

  /* ---------------------------------------------------------
     Tooth: a height field lit by the same lamp (rule 6)
     --------------------------------------------------------- */
  function makeTooth(r, cfg, L, u) {
    var N = 384, h = new Float32Array(N * N);
    var scale = cfg.toothScale;
    // value noise, three octaves, tileable
    function octave(cells, amp) {
      var g = [];
      for (var i = 0; i < cells * cells; i++) g.push(r() * 2 - 1);
      for (var y = 0; y < N; y++) for (var x = 0; x < N; x++) {
        var fx = x / N * cells, fy = y / N * cells;
        var x0 = Math.floor(fx), y0 = Math.floor(fy), tx = fx - x0, ty = fy - y0;
        tx = tx * tx * (3 - 2 * tx); ty = ty * ty * (3 - 2 * ty);
        var x1 = (x0 + 1) % cells, y1 = (y0 + 1) % cells;
        var v = g[y0 * cells + x0] * (1 - tx) * (1 - ty) + g[y0 * cells + x1] * tx * (1 - ty)
              + g[y1 * cells + x0] * (1 - tx) * ty + g[y1 * cells + x1] * tx * ty;
        h[y * N + x] += v * amp;
      }
    }
    var base = Math.max(8, Math.round(64 / scale));
    octave(base, 0.55); octave(base * 2, 0.5); octave(base * 4, 0.4);
    // fibres: short, slightly curved, mostly along one grain direction
    var fibres = Math.round(140 / scale);
    for (var f = 0; f < fibres; f++) {
      var x = r() * N, y = r() * N, a = (r() - 0.5) * 1.2 + 0.4, len = 6 + r() * 26 * scale, sgn = r() < 0.5 ? -1 : 1;
      for (var s = 0; s < len; s++) {
        a += (r() - 0.5) * 0.25;
        x += Math.cos(a); y += Math.sin(a);
        var ix = ((Math.round(x) % N) + N) % N, iy = ((Math.round(y) % N) + N) % N;
        h[iy * N + ix] += 0.5 * sgn;
      }
    }
    // lit relief: directional derivative toward the light
    var c = document.createElement('canvas');
    c.width = c.height = N;
    var g2 = c.getContext('2d'), img = g2.createImageData(N, N), d = img.data;
    var lx = Math.round(L[0] * 1.5), ly = Math.round(L[1] * 1.5);
    for (var yy = 0; yy < N; yy++) for (var xx = 0; xx < N; xx++) {
      var a1 = h[(((yy + ly) % N + N) % N) * N + (((xx + lx) % N + N) % N)];
      var a0 = h[(((yy - ly) % N + N) % N) * N + (((xx - lx) % N + N) % N)];
      var v2 = Math.max(-1, Math.min(1, (a1 - a0) * 0.9));
      var o = (yy * N + xx) * 4;
      if (v2 > 0) { d[o] = d[o + 1] = d[o + 2] = 255; d[o + 3] = v2 * 255; }
      else { d[o] = d[o + 1] = d[o + 2] = 0; d[o + 3] = -v2 * 255; }
    }
    g2.putImageData(img, 0, 0);
    return c;
  }

  function applyTooth(g, tooth, W, H, amount, r, u) {
    if (amount <= 0) return;
    var pat = g.createPattern(tooth, 'repeat');
    var ox = r() * 384, oy = r() * 384;
    g.save();
    g.globalCompositeOperation = 'source-atop';
    g.globalAlpha = amount;
    if (pat.setTransform) pat.setTransform(new DOMMatrix().translate(ox, oy).scale(u, u));
    g.fillStyle = pat;
    g.fillRect(0, 0, W, H);
    g.restore();
  }

  /* ---------------------------------------------------------
     Film (rule 8): grain in density space, weighted by tone
     --------------------------------------------------------- */
  var DEC = new Float32Array(256);
  for (var i = 0; i < 256; i++) { var c = i / 255; DEC[i] = c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); }
  var ENC_N = 4096, ENC = new Float32Array(ENC_N + 1);
  for (var j = 0; j <= ENC_N; j++) { var l = j / ENC_N; ENC[j] = l <= 0.0031308 ? l * 12.92 : 1.055 * Math.pow(l, 1 / 2.4) - 0.055; }
  function enc(l) { return l <= 0 ? 0 : l >= 1 ? 1 : ENC[(l * ENC_N) | 0]; }

  // A noise field with clumps about `size` px across: white noise at a
  // coarser grid, bilinearly enlarged, plus a finer octave so it never
  // reads as a single blob size.
  function grainField(r, W, H, size) {
    var out = new Float32Array(W * H);
    function layer(cell, amp) {
      var gw = Math.ceil(W / cell) + 2, gh = Math.ceil(H / cell) + 2, g = new Float32Array(gw * gh);
      for (var i = 0; i < g.length; i++) g[i] = gauss(r);
      for (var y = 0; y < H; y++) {
        var fy = y / cell, y0 = fy | 0, ty = fy - y0;
        for (var x = 0; x < W; x++) {
          var fx = x / cell, x0 = fx | 0, tx = fx - x0;
          var a = g[y0 * gw + x0], b = g[y0 * gw + x0 + 1], c2 = g[(y0 + 1) * gw + x0], d = g[(y0 + 1) * gw + x0 + 1];
          out[y * W + x] += amp * (a + (b - a) * tx + (c2 - a) * ty + (a - b - c2 + d) * tx * ty);
        }
      }
    }
    layer(Math.max(0.5, size), 1);
    layer(Math.max(0.5, size * 2.2), 0.6);
    layer(Math.max(0.5, size * 0.55), 0.35);
    // normalise to unit variance (bilinear enlargement eats variance)
    var s = 0;
    for (var k = 0; k < out.length; k += 7) s += out[k] * out[k];
    var sd = Math.sqrt(s / Math.ceil(out.length / 7)) || 1;
    for (var m = 0; m < out.length; m++) out[m] /= sd;
    return out;
  }

  function film(ctx, W, H, cfg, r, u) {
    var img = ctx.getImageData(0, 0, W, H), d = img.data;
    var size = cfg.grainSize * u;
    var G = cfg.grain > 0 ? grainField(r, W, H, size) : null;
    var chroma = cfg.grainChroma;
    var CR = G && chroma > 0 ? grainField(r, W, H, size) : null;
    var CB = G && chroma > 0 ? grainField(r, W, H, size) : null;
    var gam = Math.log(0.5) / Math.log(cfg.grainPeak);     // maps the peak tone to 0.5
    var vig = cfg.vignette, lift = cfg.lift, k = 1 - cfg.shoulder, warm = cfg.warmth, sat = cfg.saturation;
    var cx = W / 2, cy = H / 2, rmax = Math.hypot(cx, cy);
    var LN10 = Math.LN10;
    for (var y = 0; y < H; y++) for (var x = 0; x < W; x++) {
      var i = y * W + x, o = i * 4;
      var r0 = DEC[d[o]], g0 = DEC[d[o + 1]], b0 = DEC[d[o + 2]];
      var ud = (0.2126 * d[o] + 0.7152 * d[o + 1] + 0.0722 * d[o + 2]) / 255;
      if (G) {
        var s2 = Math.pow(Math.max(ud, 1e-4), gam);
        var amp = cfg.grain * 2 * Math.sqrt(Math.max(0, s2 * (1 - s2)));
        var cf = chroma * Math.min(1, Math.max(0, (ud - 0.08) / 0.32));   // no colour grain in the deep shadows
        var gl = G[i] * (1 - cf);
        var nr = gl + (CR ? CR[i] * cf : 0);
        var nb = gl + (CB ? CB[i] * cf * 1.3 : 0);
        var ng = gl - (CR ? (CR[i] + CB[i]) * 0.5 * cf : 0);
        // density space: D = -log10(T); add, then back
        r0 = Math.exp(-LN10 * (-Math.log(Math.max(r0, 1e-4)) / LN10 + amp * nr));
        g0 = Math.exp(-LN10 * (-Math.log(Math.max(g0, 1e-4)) / LN10 + amp * ng));
        b0 = Math.exp(-LN10 * (-Math.log(Math.max(b0, 1e-4)) / LN10 + amp * nb));
      }
      // vignette in stops, radially smooth
      if (vig > 0) {
        var rr = Math.hypot(x - cx, y - cy) / rmax, f = Math.pow(2, -vig * rr * rr);
        r0 *= f; g0 *= f; b0 *= f;
      }
      r0 *= 1 + warm; b0 *= 1 - warm;
      var R = enc(r0), Gc = enc(g0), B = enc(b0);
      if (sat !== 1) {
        var lu = 0.2126 * R + 0.7152 * Gc + 0.0722 * B;
        R = lu + (R - lu) * sat; Gc = lu + (Gc - lu) * sat; B = lu + (B - lu) * sat;
      }
      // highlight shoulder: rolls off instead of clipping
      if (R > k) R = k + (1 - k) * Math.tanh((R - k) / (1 - k));
      if (Gc > k) Gc = k + (1 - k) * Math.tanh((Gc - k) / (1 - k));
      if (B > k) B = k + (1 - k) * Math.tanh((B - k) / (1 - k));
      d[o] = (lift + (1 - lift) * R) * 255;
      d[o + 1] = (lift + (1 - lift) * Gc) * 255;
      d[o + 2] = (lift + (1 - lift) * B) * 255;
    }
    ctx.putImageData(img, 0, 0);
  }

  /* ---------------------------------------------------------
     The scene → layers
     --------------------------------------------------------- */
  function isResearch(slug) { return (window.PaperMotifs.CATEGORY[slug] || 'misc') === 'research'; }

  function buildLayers(cfg, slug, W, H, R, u) {
    var M = window.PaperMotifs;
    var s = cfg.motifScale * Math.min(W, H) / 100;
    var cx = W / 2 + cfg.offsetX * W, cy = H / 2 + cfg.offsetY * H;
    var frame = { x0: (0 - cx) / s, y0: (0 - cy) / s, x1: (W - cx) / s, y1: (H - cy) / s };
    var scene = M.build(slug, R.motif, frame);
    var mode = cfg.mode;
    var pieces = scene.pieces.filter(function (p) {
      return mode === 'shadowbox' ? true : !p.scene;
    });

    // Rule 5: a torn edge only where the motif marks it, and only one piece
    var torn = 0;
    pieces.forEach(function (p) { if (p.tear && cfg.tear && torn === 0 && mode === 'shadowbox') { p._tear = true; torn++; } });

    if (mode === 'cutout') {
      pieces.forEach(function (p) { p._z = 1 + (p.z - 1) * 0.35; });
    } else if (mode === 'papercut') {
      // the accent shows through the cut; everything else becomes the hole
      var accent = pieces.filter(function (p) { return p.sheet === 'orange'; });
      var holes = pieces;
      pieces = accent.map(function (p) { var q = Object.assign({}, p); q._z = 1; return q; });
      pieces.push({ sheet: cfg.papercutSheet, _z: 2.2, _sheetCut: holes, rings: [[[frame.x0 - 20, frame.y0 - 20], [frame.x1 + 20, frame.y0 - 20], [frame.x1 + 20, frame.y1 + 20], [frame.x0 - 20, frame.y1 + 20]]] });
    } else {
      pieces.forEach(function (p) { p._z = p.z; });
    }

    var tilt = cfg.tilt * Math.PI / 180, ct = Math.cos(tilt), st = Math.sin(tilt);
    var spacing = cfg.spacing * u;
    function toScreen(pt, zpx, jit) {
      var x = pt[0], y = pt[1];
      if (jit) {
        var dx = x - jit.cx, dy = y - jit.cy;
        x = jit.cx + dx * jit.c - dy * jit.s + jit.tx;
        y = jit.cy + dx * jit.s + dy * jit.c + jit.ty;
      }
      var X = cx + x * s, Y = cy + y * s;
      return [X, cy + (Y - cy) * ct - zpx * st];
    }

    // group by height
    var byZ = {};
    pieces.forEach(function (p, idx) {
      var z = Math.round(p._z * 100) / 100;
      // hand placement: every cut piece is put down slightly off (rule-free knob)
      var jit = null;
      var a = (R.place() * 2 - 1) * cfg.placement * Math.PI / 180;
      var tx = (R.place() * 2 - 1) * cfg.placement * 0.35, ty = (R.place() * 2 - 1) * cfg.placement * 0.35;
      if (cfg.placement > 0 && !p.scene && !p._sheetCut) {
        var ring = p.rings[0], mx = 0, my = 0;
        ring.forEach(function (q) { mx += q[0]; my += q[1]; });
        jit = { cx: mx / ring.length, cy: my / ring.length, c: Math.cos(a), s: Math.sin(a), tx: tx, ty: ty };
        if (p.group !== undefined) jit = (byZ._groups = byZ._groups || {})[p.group] || ((byZ._groups[p.group] = jit));
      }
      var zpx = z * spacing;
      var rings = p.rings.map(function (ring) { return ring.map(function (q) { return toScreen(q, zpx, jit); }); });
      var cut = p._sheetCut ? p._sheetCut.map(function (h) {
        return h.rings.map(function (ring) { return ring.map(function (q) { return toScreen(q, zpx, null); }); });
      }) : null;
      (byZ[z] = byZ[z] || []).push({ p: p, rings: rings, cut: cut, order: idx });
    });
    delete byZ._groups;
    return { byZ: byZ, ground: STOCK[isResearch(slug) ? cfg.groundResearch : cfg.groundMisc], s: s, ct: ct, st: st };
  }

  function canvasLike(W, H) {
    var c = document.createElement('canvas');
    c.width = W; c.height = H;
    return c;
  }

  function drawPiece(g, item, cfg, R, u) {
    var p = item.p, col = STOCK[p.sheet] || p.sheet;
    if (item.cut) {
      // a full sheet with the motif's outline cut away (union of every piece)
      tracePath(g, item.rings);
      g.fillStyle = col; g.fill();
      g.save();
      g.globalCompositeOperation = 'destination-out';
      item.cut.forEach(function (rings) { tracePath(g, [rings[0]]); g.fill(); });
      g.restore();
      return;
    }
    if (p._tear) {
      var ring = resample(item.rings[0], 2 * u), n = ring.length, nm = normals(ring);
      var a = loopNoise(R.tear, n, 6, 0.12), b = loopNoise(R.tear, n, 5, 0.2);
      var amp = cfg.tearRough * u, core = cfg.tearCore * u;
      var white = ring.map(function (q, i) { return [q[0] + nm[i][0] * a[i] * amp, q[1] + nm[i][1] * a[i] * amp]; });
      var face = ring.map(function (q, i) {
        var inset = core * Math.max(0.1, 0.55 + 0.75 * b[i]);
        return [white[i][0] - nm[i][0] * inset, white[i][1] - nm[i][1] * inset];
      });
      tracePath(g, [white]); g.fillStyle = '#FFFFFF'; g.fill();   // raw fibre is whiter than either face
      tracePath(g, [face].concat(item.rings.slice(1))); g.fillStyle = shade(col, p.shade || 0); g.fill('evenodd');
      return;
    }
    tracePath(g, item.rings);
    g.fillStyle = p.shade ? shade(col, p.shade) : col;
    g.fill('evenodd');
  }

  // Shadow from a layer's own alpha (rule 2): draw the layer off-canvas and
  // let only its shadow land.
  function castShadow(ctx, layer, W, ox, oy, blur, alpha) {
    if (alpha <= 0) return;
    ctx.save();
    ctx.shadowColor = 'rgba(' + SHADOW_RGB + ',' + alpha.toFixed(3) + ')';
    ctx.shadowBlur = blur;
    ctx.shadowOffsetX = ox + W * 2;
    ctx.shadowOffsetY = oy;
    ctx.drawImage(layer, -W * 2, 0);
    ctx.restore();
  }

  /* ---------------------------------------------------------
     render
     --------------------------------------------------------- */
  function render(ctx, W, H, cfg, slug) {
    var u = W / 1200;
    var seed = (cfg.seeds && cfg.seeds[slug] != null) ? cfg.seeds[slug] : (cfg.seed ^ hashStr(slug));
    var R = streams(seed);

    var az = cfg.lightAz * Math.PI / 180;
    var L = [Math.cos(az), -Math.sin(az)];              // unit vector toward the lamp
    var k = 1 / Math.tan(cfg.lightEl * Math.PI / 180);  // shadow length per unit height
    var sc = buildLayers(cfg, slug, W, H, R, u);
    var tooth = makeTooth(R.tooth, cfg, L, u);

    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = sc.ground;
    ctx.fillRect(0, 0, W, H);
    // the ground sheet has tooth too
    applyTooth(ctx, tooth, W, H, cfg.tooth, R.tooth, u);

    var zs = Object.keys(sc.byZ).map(Number).sort(function (a, b) { return a - b; });
    var maxZ = zs.length ? zs[zs.length - 1] : 1;
    var spacing = cfg.spacing * u, prevZ = 0;
    var dirX = -L[0], dirY = -L[1] * sc.ct;

    zs.forEach(function (z) {
      var layer = canvasLike(W, H), g = layer.getContext('2d');
      sc.byZ[z].sort(function (a, b) { return a.order - b.order; }).forEach(function (item) { drawPiece(g, item, cfg, R, u); });
      applyTooth(g, tooth, W, H, cfg.tooth, R.tooth, u);

      // lower layers sit in the box's shade (ambient occlusion)
      var ao = cfg.ao * (maxZ - z) / Math.max(1, maxZ);
      if (ao > 0) {
        g.save(); g.globalCompositeOperation = 'source-atop';
        g.fillStyle = 'rgba(' + SHADOW_RGB + ',' + ao.toFixed(3) + ')'; g.fillRect(0, 0, W, H); g.restore();
      }

      // edge light: the cut edge facing the lamp catches it, the far one doesn't
      if (cfg.edgeLight > 0) {
        var e = 1.4 * u;
        [[1, '255,252,244'], [-1, SHADOW_RGB]].forEach(function (side) {
          var m = canvasLike(W, H), mg = m.getContext('2d');
          mg.drawImage(layer, 0, 0);
          mg.globalCompositeOperation = 'destination-out';
          mg.drawImage(layer, -L[0] * e * side[0], -L[1] * e * side[0]);
          mg.globalCompositeOperation = 'source-in';
          mg.fillStyle = 'rgb(' + side[1] + ')'; mg.fillRect(0, 0, W, H);
          g.save(); g.globalCompositeOperation = 'source-atop';
          g.globalAlpha = side[0] > 0 ? cfg.edgeLight : cfg.edgeLight * 0.55;
          g.drawImage(m, 0, 0); g.restore();
        });
      }

      // shadows: one short and crisp onto the layer just below, one long and
      // soft onto the table. Both from the same lamp.
      var hNear = Math.max(z - prevZ, 0.4) * spacing, hFar = z * spacing;
      castShadow(ctx, layer, W, dirX * hNear * k, dirY * hNear * k, (1.5 * u + hNear * cfg.softness), cfg.shadow);
      castShadow(ctx, layer, W, dirX * hFar * k, dirY * hFar * k, (2 * u + hFar * cfg.softness * 1.6), cfg.shadow * 0.45);

      // tilted camera sees the paper's thickness on the near edge
      if (sc.st > 0.01 && cfg.thickness > 0) {
        var t = canvasLike(W, H), tg = t.getContext('2d');
        tg.drawImage(layer, 0, 0);
        tg.globalCompositeOperation = 'source-atop';
        tg.fillStyle = 'rgba(' + SHADOW_RGB + ',0.45)'; tg.fillRect(0, 0, W, H);
        var steps = Math.max(1, Math.round(cfg.thickness * u * sc.st * 2));
        for (var q = steps; q >= 1; q--) ctx.drawImage(t, 0, q * 0.5);
      }
      ctx.drawImage(layer, 0, 0);
      prevZ = z;
    });

    // the lamp's falloff across the table, in stops
    if (cfg.falloff > 0) {
      var x0 = W / 2 + L[0] * W * 0.6, y0 = H / 2 + L[1] * H * 0.6;
      var x1 = W / 2 - L[0] * W * 0.6, y1 = H / 2 - L[1] * H * 0.6;
      var gr = ctx.createLinearGradient(x0, y0, x1, y1);
      gr.addColorStop(0, 'rgba(0,0,0,0)');
      gr.addColorStop(1, 'rgba(0,0,0,' + (1 - Math.pow(2, -cfg.falloff)).toFixed(3) + ')');
      ctx.fillStyle = gr; ctx.fillRect(0, 0, W, H);
    }
    ctx.restore();

    film(ctx, W, H, cfg, R.grain, u);
  }

  window.Paper = { render: render, STOCK: STOCK, isResearch: isResearch };
})();
