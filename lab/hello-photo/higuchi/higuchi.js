/* Embroidery after Yumiko Higuchi, on the torn print.

   Higuchi.render({ seed, comp, palette }, canvas, img) is a pure function of
   its config: all randomness comes from a PRNG seeded with config.seed.

   What makes it hers (from the research):
   - few basic stitches: satin does most of the work; stem for stems; French knots,
     lazy daisies, straight-stitch tufts and stars
   - leaves split down the vein, each half satin at its own angle so the halves catch light differently
   - big flowers in long-and-short, dark at the base, light at the tip, a ring of knots in the centre
   - flat, graphic shapes, at most 2-3 tones each; small parts repeated for rhythm
   - pattern over single motifs: things come together in a garland, sprays, a millefleur strip, a vine
   - strict colour: muted multicolour, white-on-green, or one colour (variety from stitch, not shade)
*/
(function () {
'use strict';

var PXMM = 7, LIGHT = -Math.PI / 4, TAU = Math.PI * 2;

function mulberry32(a) {
  return function () {
    a |= 0; a = a + 0x6D2B79F5 | 0;
    var t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
function rgb(h) { return [1, 3, 5].map(function (i) { return parseInt(h.slice(i, i + 2), 16); }); }
function hex(c) { return '#' + c.map(function (v) { return Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0'); }).join(''); }
function mix(a, b, t) { var x = rgb(a), y = rgb(b); return hex(x.map(function (v, i) { return v + (y[i] - v) * t; })); }
function rgba(h, a) { var c = rgb(h); return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + a + ')'; }

/* ---------- palettes ---------- */
var PALETTES = {
  garden: { name: 'garden', stem: '#8A6A4C', leaf: '#2F5A43', leaf2: '#4E7A5B', leaf3: '#93A98C', petal: '#D49C98', petal2: '#A23B32', petal3: '#9D8CC0',
            blue: '#6F8FC6', dark: '#232F5C', pale: '#EEEAE0', gold: '#C9A23C', accent: '#A23B32', wood: '#B08A5E', ring: '#C2A15A', core: '#4E7A5B',
            flowers: ['petal', 'petal3', 'blue', 'gold', 'petal2'] },
  white:  { name: 'white flower', stem: '#3E6B4E', leaf: '#1F4A33', leaf2: '#3E6B4E', leaf3: '#5E8A6A', petal: '#EEEAE0', petal2: '#EEEAE0', petal3: '#E2DCCD',
            blue: '#EEEAE0', dark: '#1F4A33', pale: '#EEEAE0', gold: '#CDB24A', accent: '#CDB24A', wood: '#DCD5C4', ring: '#CDB24A', core: '#3E6B4E',
            flowers: ['petal', 'petal', 'petal3', 'gold'] },
  cobalt: { name: 'cobalt', mono: '#2342A0' },
  gold: { name: 'gold', mono: '#D19E2C' },
  terracotta: { name: 'terracotta', mono: '#984436' }
};
function palette(name) {
  var p = PALETTES[name];
  if (!p.mono) return p;
  var m = p.mono, q = { name: p.name, mono: true, flowers: ['petal', 'petal', 'petal'] };
  ['stem', 'leaf', 'leaf2', 'leaf3', 'petal', 'petal2', 'petal3', 'blue', 'dark', 'pale', 'gold', 'accent', 'wood', 'ring', 'core'].forEach(function (k) { q[k] = m; });
  return q;
}

/* ---------- geometry ---------- */
var add = function (a, b) { return [a[0] + b[0], a[1] + b[1]]; };
var sub = function (a, b) { return [a[0] - b[0], a[1] - b[1]]; };
var mul = function (a, k) { return [a[0] * k, a[1] * k]; };
var dir = function (t) { return [Math.cos(t), Math.sin(t)]; };
var len = function (a) { return Math.hypot(a[0], a[1]); };
var unit = function (a) { var l = len(a) || 1; return [a[0] / l, a[1] / l]; };
var ang = function (a) { return Math.atan2(a[1], a[0]); };
function bez(p0, p1, p2, p3, n) {
  var out = [];
  for (var i = 0; i <= n; i++) {
    var t = i / n, u = 1 - t;
    out.push([u * u * u * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t * t * t * p3[0], u * u * u * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t * t * t * p3[1]]);
  }
  return out;
}
function ellipse(c, rx, ry, a, n) {
  var out = [], co = Math.cos(a), si = Math.sin(a);
  for (var i = 0; i <= n; i++) { var t = i / n * TAU, x = Math.cos(t) * rx, y = Math.sin(t) * ry; out.push([c[0] + x * co - y * si, c[1] + x * si + y * co]); }
  return out;
}
function poly(pts) {
  var cum = [0];
  for (var i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  return { pts: pts, cum: cum, L: cum[cum.length - 1] };
}
function at(P, s) {
  var c = P.cum, n = c.length;
  if (s <= 0) return P.pts[0];
  if (s >= P.L) return P.pts[n - 1];
  var lo = 0, hi = n - 1;
  while (hi - lo > 1) { var m = (lo + hi) >> 1; if (c[m] <= s) lo = m; else hi = m; }
  var t = (s - c[lo]) / ((c[hi] - c[lo]) || 1), a = P.pts[lo], b = P.pts[hi];
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
}
function tangentAt(P, s) { return unit(sub(at(P, s + 1.2), at(P, s - 1.2))); }
function sag(P, s0, s1) {
  var A = at(P, s0), B = at(P, s1), dx = B[0] - A[0], dy = B[1] - A[1], l = Math.hypot(dx, dy) || 1, m = 0;
  for (var i = 1; i < 6; i++) { var p = at(P, s0 + (s1 - s0) * i / 6); m = Math.max(m, Math.abs((p[0] - A[0]) * dy - (p[1] - A[1]) * dx) / l); }
  return m;
}
function hits(pg, o, d) {
  var ts = [];
  for (var i = 0; i < pg.length - 1; i++) {
    var p = pg[i], q = pg[i + 1], ex = q[0] - p[0], ey = q[1] - p[1], den = d[0] * ey - d[1] * ex;
    if (Math.abs(den) < 1e-9) continue;
    var wx = p[0] - o[0], wy = p[1] - o[1], t = (wx * ey - wy * ex) / den, u = (wx * d[1] - wy * d[0]) / den;
    if (u >= 0 && u < 1) ts.push(t);
  }
  return ts.sort(function (a, b) { return a - b; });
}
function closeUp(pg) { var a = pg[0], b = pg[pg.length - 1]; return (a[0] === b[0] && a[1] === b[1]) ? pg : pg.concat([a]); }
function centroid(pg) { var x = 0, y = 0; pg.forEach(function (p) { x += p[0]; y += p[1]; }); return [x / pg.length, y / pg.length]; }

var probe = null, cache = {};
function sample(d) {
  if (cache[d]) return cache[d];
  if (!probe) {
    var s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    s.setAttribute('width', 0); s.setAttribute('height', 0); s.style.position = 'absolute';
    probe = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    s.appendChild(probe); document.body.appendChild(s);
  }
  probe.setAttribute('d', d);
  var L = probe.getTotalLength(), n = Math.max(12, Math.ceil(L / .5)), pts = [];
  for (var i = 0; i <= n; i++) { var p = probe.getPointAtLength(L * i / n); pts.push([p.x, p.y]); }
  return (cache[d] = pts);
}

/* ---------- build: config -> stitches ---------- */
function build(cfg, W, H) {
  var rnd = mulberry32(cfg.seed >>> 0);
  var J = function (a) { return (rnd() * 2 - 1) * a; };
  var pick = function (arr) { return arr[Math.floor(rnd() * arr.length)]; };
  var P = palette(cfg.palette);
  var w = PXMM * .25 * Math.pow(2, .65);   // two strands of floss
  var R = { threads: [], knots: [], holes: [], patches: [], w: w };

  function hole(p, r) { R.holes.push([p[0], p[1], r || w * .3]); }
  function T(a, b, col, ww, ctrl, noHoles) {
    if (!ctrl) {
      var l = len(sub(b, a)), sl = .05 * l * J(1);
      ctrl = [(a[0] + b[0]) / 2 - (b[1] - a[1]) / (l || 1) * sl * .4, (a[1] + b[1]) / 2 + (b[0] - a[0]) / (l || 1) * sl * .4];
    }
    R.threads.push({ a: a, b: b, c: ctrl, col: mix(col, rnd() < .5 ? '#000000' : '#ffffff', rnd() * .05), w: ww || w });
    if (!noHoles) { hole(a); hole(b); }
  }
  function holesAlong(Pl, l0) {
    var s = 0, out = [0], min = l0 * .35, guard = 0;
    while (Pl.L - s > 1e-3 && guard++ < 4000) {
      var l = l0 * (1 + J(.12)), tol = .3 + .4 * l * .14;
      while (l > min && sag(Pl, s, Math.min(Pl.L, s + l)) > tol) l *= .82;
      if (Pl.L - (s + l) < l * .45) l = Pl.L - s;
      s += l; out.push(s);
    }
    return out;
  }

  /* ---- stitches ---- */
  function stem(pts, col, ww) {
    ww = ww || w; var Pl = poly(pts), h = holesAlong(Pl, 2.2 * PXMM / 2), o = ww * .3;
    if (h.length < 3) { T(pts[0], pts[pts.length - 1], col, ww); return; }
    for (var i = 0; i + 2 < h.length; i++) {
      var a = at(Pl, h[i]), b = at(Pl, h[i + 2]), ta = tangentAt(Pl, h[i]), tb = tangentAt(Pl, h[i + 2]);
      T([a[0] + ta[1] * o, a[1] - ta[0] * o], [b[0] - tb[1] * o, b[1] + tb[0] * o], col, ww * .95);
    }
    T(at(Pl, h[h.length - 2]), at(Pl, h[h.length - 1]), col, ww * .9);
  }
  /* satin across a closed shape; stitches run in direction a */
  function satin(pg, a, col, o) {
    o = o || {}; pg = closeUp(pg);
    var d = dir(a), n = [-d[1], d[0]], c = centroid(pg), sp = w * .86;
    var vs = pg.map(function (p) { return (p[0] - c[0]) * n[0] + (p[1] - c[1]) * n[1]; });
    var vmin = Math.min.apply(null, vs), vmax = Math.max.apply(null, vs), maxLen = 9 * PXMM, row = 0;
    for (var v = vmin + sp * .45; v < vmax; v += sp, row++) {
      var oo = add(c, mul(n, v)), ts = hits(pg, oo, d);
      for (var k = 0; k + 1 < ts.length; k += 2) {
        var A = add(oo, mul(d, ts[k] - w * .2)), B = add(oo, mul(d, ts[k + 1] + w * .2)), l = ts[k + 1] - ts[k] + w * .4;
        var cc = o.shade ? o.shade(mul(add(A, B), .5), (v - vmin) / ((vmax - vmin) || 1)) : col;
        var pieces = Math.ceil(l / maxLen);
        for (var q = 0; q < pieces; q++) {
          var f0 = q / pieces + (q ? (row % 2 ? .08 : -.08) : 0), f1 = (q + 1) / pieces + (q + 1 < pieces ? (row % 2 ? .08 : -.08) : 0);
          T(add(A, mul(d, l * f0)), add(A, mul(d, l * f1)), cc, w);
        }
      }
    }
  }
  /* satin along a band (curved ribbons, bars) */
  function bandSatin(pts, hw, col, slant) {
    var Pl = poly(pts), sl = slant == null ? .3 : slant, step = w * .86 / Math.cos(sl);
    for (var s = 0; s <= Pl.L; s += step) {
      var p = at(Pl, s), t = tangentAt(Pl, s), nn = [-t[1], t[0]], d = unit(add(mul(nn, Math.cos(sl)), mul(t, Math.sin(sl)))), h = hw + w * .2;
      T(sub(p, mul(d, h)), add(p, mul(d, h)), col, w);
    }
  }
  /* long-and-short from a petal's tip down to the flower's centre */
  function radialLS(pg, c, cols, rStop) {
    var Pl = poly(closeUp(pg)), k = cols.length, i = 0;
    for (var s = 0; s < Pl.L; s += w * .86, i++) {
      var e = at(Pl, s), v = sub(c, e), dist = len(v);
      if (dist < rStop + w * 1.5) continue;
      var u = mul(v, 1 / dist), total = dist - rStop * (.9 + rnd() * .2), prev = 0;
      for (var z = 0; z < k; z++) {
        var f = z + 1 === k ? 1 : (z + 1) / k + (z === 0 ? (i % 2 ? -.12 : .06) : J(.07));
        var s0 = z ? prev - total * .08 : -w * .2;
        T(add(e, mul(u, s0)), add(e, mul(u, total * f)), cols[k - 1 - z], w);
        prev = total * f;
      }
    }
  }
  function knot(p, r, col) { R.knots.push({ p: p, r: r || w * 1.15, col: col }); hole(add(p, [w * .9, w * .2]), w * .26); }
  function daisy(c, a, l, col) {
    var tip = add(c, mul(dir(a), l)), mid = add(c, mul(dir(a), l * .58)), n = mul(dir(a + Math.PI / 2), l * .34);
    T(c, tip, col, w * .85, add(mid, n), true); T(c, tip, col, w * .85, sub(mid, n), true);
    hole(c); T(sub(tip, mul(dir(a), -w * .2)), add(tip, mul(dir(a), w * 1.1)), col, w * .7);
  }
  function star(c, r, col, a0) {
    a0 = a0 || 0;
    for (var j = 0; j < 4; j++) {   /* each ray a narrow satin diamond, so the star reads solid */
      var a = a0 + j * Math.PI / 2, d = dir(a), n = [-d[1], d[0]], hw = Math.max(w * .9, r * .11);
      satin([c, add(add(c, mul(d, r * .28)), mul(n, hw)), add(c, mul(d, r)), sub(add(c, mul(d, r * .28)), mul(n, hw))], a + Math.PI / 2, col);
      T(c, add(c, mul(dir(a + Math.PI / 4), r * .38)), col, w * .9);
    }
    knot(c, Math.max(w * 1.1, r * .09), col);
  }
  /* ---- botanicals ---- */
  function leaf(base, a, L, Wd, col, col2) {
    var d = dir(a), n = [-d[1], d[0]], up = [], lo = [], gap = w * .25;
    for (var i = 0; i <= 14; i++) {
      var t = i / 14, hw = Wd / 2 * Math.pow(Math.sin(Math.PI * Math.min(1, t * 1.05)), .75) * (1 - .12 * t), p = add(base, mul(d, L * t));
      up.push(add(p, mul(n, hw + gap))); lo.push(sub(p, mul(n, hw + gap)));
    }
    var axisUp = [], axisLo = [];
    for (var j = 14; j >= 0; j--) { var q = add(base, mul(d, L * j / 14)); axisUp.push(add(q, mul(n, gap))); axisLo.push(sub(q, mul(n, gap))); }
    if (P.mono && rnd() < .4) { stem(up, col, w * .9); stem(lo, col, w * .9); T(base, add(base, mul(d, L * .85)), col, w * .8); return; }  // one colour: vary the stitch
    satin(up.concat(axisUp), a + .75, col);
    satin(lo.concat(axisLo), a - .75, col2 || col);
  }
  var leafCol = function () { return pick([P.leaf, P.leaf2, P.leaf2, P.leaf3]); };
  function smallFlower(c, r, col, cc, a0) {
    var n = 5; a0 = a0 == null ? rnd() * TAU : a0;
    for (var i = 0; i < n; i++) { var a = a0 + i * TAU / n; satin(ellipse(add(c, mul(dir(a), r * .55)), r * .48, r * .3, a, 18), a + Math.PI / 2, col); }
    knot(c, Math.max(w * 1.1, r * .26), cc);
  }
  function daisyFlower(c, r, col, cc) {
    var n = 6, a0 = rnd() * TAU;
    for (var i = 0; i < n; i++) daisy(add(c, mul(dir(a0 + i * TAU / n), r * .18)), a0 + i * TAU / n, r * .82, col);
    knot(c, Math.max(w * 1.1, r * .2), cc);
  }
  function bigFlower(c, r, col, a0) {
    var n = 5, cols = P.mono ? [col, col, col] : [mix(col, '#000000', .25), col, mix(col, '#ffffff', .32)];
    a0 = a0 == null ? rnd() * TAU : a0;
    for (var i = 0; i < n; i++) { var a = a0 + i * TAU / n; radialLS(ellipse(add(c, mul(dir(a), r * .58)), r * .46, r * .37, a, 26), c, cols, r * .27); }
    var ringN = Math.max(8, Math.round(r * .9));
    for (var j = 0; j < ringN; j++) knot(add(c, mul(dir(j / ringN * TAU), r * .24)), w * 1.05, P.ring);
    knot(c, w * 1.1, P.core); for (var k = 0; k < 4; k++) knot(add(c, mul(dir(k * TAU / 4 + .4), r * .11)), w * 1, P.core);
  }
  function berries(base, a, L, col, stemCol) {
    var tip = add(base, mul(dir(a), L)), bend = mul(dir(a + Math.PI / 2), L * .12 * J(1));
    var pts = bez(base, add(add(base, mul(dir(a), L * .33)), bend), add(add(base, mul(dir(a), L * .66)), bend), tip, 16), Pl = poly(pts);
    stem(pts, stemCol || P.stem, w * .85);
    var n = 3 + Math.floor(rnd() * 4), knots = rnd() < .5;
    for (var i = 0; i < n; i++) {
      var s = Pl.L * (.35 + .65 * i / (n - 1 || 1)), p = at(Pl, s), t = tangentAt(Pl, s), side = i % 2 ? 1 : -1;
      var e = add(p, mul(unit(add(t, mul([-t[1], t[0]], side * 1.3))), L * .2));
      T(p, e, stemCol || P.stem, w * .8);
      if (knots) knot(e, w * 1.3, col); else satin(ellipse(e, L * .07, L * .07, 0, 14), rnd() * 3, col);
    }
    if (knots) knot(tip, w * 1.3, col); else satin(ellipse(tip, L * .07, L * .07, 0, 14), 1, col);
  }
  function fern(base, a, L, col) {
    var tip = add(base, mul(dir(a), L)), bend = mul(dir(a + Math.PI / 2), L * .1 * J(1));
    var pts = bez(base, add(add(base, mul(dir(a), L * .33)), bend), add(add(base, mul(dir(a), L * .66)), bend), tip, 16), Pl = poly(pts);
    stem(pts, col, w * .85);
    var n = 4 + Math.floor(rnd() * 3);
    for (var i = 0; i < n; i++) {
      var s = Pl.L * (.2 + .78 * i / n), p = at(Pl, s), ta = ang(tangentAt(Pl, s)), sz = L * .28 * (1 - .55 * i / n);
      leaf(p, ta + .95, sz, sz * .45, col); leaf(p, ta - .95, sz, sz * .45, col);
    }
    leaf(tip, ang(tangentAt(Pl, Pl.L)), L * .12, L * .06, col);
  }
  function tuft(p, a, L, col) {
    var n = 4 + Math.floor(rnd() * 3);
    for (var i = 0; i < n; i++) { var t = (i / (n - 1) - .5) * 1.2 + J(.1); T(add(p, [J(1.5), 0]), add(p, mul(dir(a + t), L * (.55 + rnd() * .5))), col, w * .9); }
  }
  function filler(p, out, scale) {
    var r = rnd(), fc = function () { return P[pick(P.flowers)]; };
    if (r < .26) bigFlower(p, 25 * scale, fc());
    else if (r < .46) { smallFlower(p, 11 * scale, fc(), P.gold); smallFlower(add(p, mul(dir(out + 1.6), 20 * scale)), 8 * scale, fc(), P.gold); }
    else if (r < .62) daisyFlower(p, 13 * scale, P.pale === P.leaf ? fc() : fc(), P.gold);
    else if (r < .8) berries(p, out + J(.4), 46 * scale, P.petal2 === P.leaf ? fc() : pick([P.petal2, P.blue, P.dark]));
    else fern(p, out + J(.4), 52 * scale, leafCol());
  }

  /* ---- the seven, redrawn ---- */
  function frame(cx, cy, size, rot) {
    var k = size / 100, co = Math.cos(rot), si = Math.sin(rot);
    var tf = function (x, y) { var X = (x - 50) * k, Y = (y - 50) * k; return [cx + X * co - Y * si, cy + X * si + Y * co]; };
    tf.k = k; tf.rot = rot; tf.path = function (d) { return sample(d).map(function (p) { return tf(p[0], p[1]); }); };
    return tf;
  }
  function bar(tf, x1, y1, x2, y2, bw, col) {
    var a = tf(x1, y1), b = tf(x2, y2), d = unit(sub(b, a)), n = [-d[1], d[0]], hw = bw * tf.k / 2;
    satin([add(a, mul(n, hw)), add(b, mul(n, hw)), sub(b, mul(n, hw)), sub(a, mul(n, hw))], ang(d) + Math.PI / 2 - .35, col);
  }
  var SUBJ = {
    science: function (tf) {
      var r = tf.rot;
      stem(bez(tf(50, 14), tf(47, 4), tf(56, -4), tf(51, -14), 14), P.stem, w * .85);   // something grows out of it
      leaf(tf(49, 3), r - Math.PI / 2 - 1, 15 * tf.k, 7 * tf.k, P.leaf2); leaf(tf(53, -4), r - Math.PI / 2 + 1, 13 * tf.k, 6 * tf.k, P.leaf);
      smallFlower(tf(51, -17), 7 * tf.k, P.flowers ? P[P.flowers[0]] : P.petal, P.gold);
      if (!P.mono) satin(tf.path('M43 15H57V40L69 62H31L43 40Z'), r + .08, P.pale);
      satin(tf.path('M31 62H69L78 78C81 84 78 88 72 88H28C22 88 19 84 22 78Z'), r + .05, P.accent);
      stem(tf.path('M43 15V40L22 78C19 84 22 88 28 88H72C78 88 81 84 78 78L57 40V15'), P.dark);
      T(tf(39, 15), tf(61, 15), P.dark);
      knot(tf(44, 75), w * 1.2, P.pale); knot(tf(57, 80), w * 1, P.pale); knot(tf(51, 50), w * 1.1, P.dark); knot(tf(47, 34), w * .9, P.dark);
    },
    code: function (tf) {
      bar(tf, 34, 28, 13, 50, 9, P.dark); bar(tf, 13, 50, 34, 72, 9, P.dark);
      bar(tf, 66, 28, 87, 50, 9, P.dark); bar(tf, 87, 50, 66, 72, 9, P.dark);
      bar(tf, 58, 16, 42, 84, 8, P.accent);
      knot(tf(50, 92), w * 1.1, P.gold); knot(tf(42, 95), w * .9, P.gold); knot(tf(58, 95), w * .9, P.gold);
    },
    craft: function (tf) {
      var r = tf.rot;
      stem(bez(tf(67, 44), tf(86, 38), tf(99, 52), tf(90, 64), 18), P.petal2);
      satin(tf.path('M30 13H70C73 13 74 14 74 17V22C74 25 73 26 70 26H30C27 26 26 25 26 22V17C26 14 27 13 30 13Z'), r + Math.PI / 2, P.wood);
      satin(tf.path('M30 74H70C73 74 74 75 74 78V83C74 86 73 87 70 87H30C27 87 26 86 26 83V78C26 75 27 74 30 74Z'), r + Math.PI / 2, P.wood);
      satin(tf.path('M33 26H67V74H33Z'), r + .07, P.petal2);
      if (!P.mono) for (var y = 34; y < 72; y += 9) T(tf(33, y), tf(67, y - 2), mix(P.petal2, '#000000', .25), w * .7);
      T(tf(90, 62), tf(81, 97), P.dark, w * 1.1); T(tf(91.2, 62.5), tf(82.2, 97.4), P.dark, w * .9);   // the needle
    },
    sparkles: function (tf) {
      var r = tf.rot;
      star(tf(42, 48), 32 * tf.k, P.gold, r); star(tf(78, 76), 15 * tf.k, P.gold, r + .2); star(tf(80, 20), 10 * tf.k, P.gold, r - .3);
      knot(tf(18, 84), w * 1.2, P.gold); knot(tf(70, 34), w, P.gold); knot(tf(24, 18), w, P.gold);
    },
    movie: function (tf) {
      var c = bez(tf(4, 64), tf(30, 30), tf(66, 86), tf(96, 42), 40), hw = 11 * tf.k, Pl = poly(c);
      if (P.mono) {
        var e1 = [], e2 = [];
        c.forEach(function (p, i) { var t = tangentAt(Pl, Pl.cum[i]), n = [-t[1], t[0]]; e1.push(add(p, mul(n, hw))); e2.push(sub(p, mul(n, hw))); });
        stem(e1, P.dark); stem(e2, P.dark);
      } else bandSatin(c, hw, P.dark, .25);
      for (var s = 4 * tf.k; s < Pl.L; s += 7 * tf.k) {
        var p = at(Pl, s), t = tangentAt(Pl, s), n = [-t[1], t[0]];
        knot(add(p, mul(n, hw * .62)), w * .95, P.mono ? P.dark : P.pale); knot(sub(p, mul(n, hw * .62)), w * .95, P.mono ? P.dark : P.pale);
      }
      for (var s2 = 14 * tf.k; s2 < Pl.L - 6 * tf.k; s2 += 22 * tf.k) {
        var p2 = at(Pl, s2), t2 = tangentAt(Pl, s2), n2 = [-t2[1], t2[0]];
        T(add(p2, mul(n2, hw * .35)), sub(p2, mul(n2, hw * .35)), P.mono ? P.dark : P.gold, w * .8);
      }
    },
    boat: function (tf) {
      var r = tf.rot, yE = function (x) { return 14 + (50 - x) * 48 / 30; };
      stem(tf.path('M8 90C14 84 20 96 26 90S38 84 44 90S56 96 62 90S74 84 80 90S90 95 94 90'), P.blue);
      [[20, 30], [30, 40], [40, 50]].forEach(function (x, i) {
        satin([tf(x[0], yE(x[0])), tf(x[1], yE(x[1])), tf(x[1], 62), tf(x[0], 62)], r + Math.PI / 2, i % 2 ? P.accent : P.pale);
      });
      satin(tf.path('M55 22V62H78Z'), r + Math.PI / 2 - .5, P.gold);
      satin(tf.path('M14 66H86L74 80H26Z'), r + Math.PI / 2, P.dark);
      T(tf(52.5, 6), tf(52.5, 66), P.stem, w * 1.1);
      satin(tf.path('M53 6L63 9L53 12Z'), r, P.accent);
    },
    croissant: function (tf) {
      var cols = P.mono ? [P.wood, P.wood, P.wood, P.wood] : [mix(P.wood, '#000000', .28), P.wood, mix(P.gold, '#ffffff', .1), mix(P.gold, '#ffffff', .35)];
      var lobes = ['M37 31C40 21 60 21 63 31C63 42 60 51 57 58C53 61 47 61 43 58C40 51 37 42 37 31Z',
                   'M33 34C36 44 38 52 40 59C35 62 30 64 26 66C21 61 17 55 15 50C19 42 25 37 33 34Z',
                   'M67 34C64 44 62 52 60 59C65 62 70 64 74 66C79 61 83 55 85 50C81 42 75 37 67 34Z',
                   'M13 53C17 58 20 63 23 68C19 72 14 76 8 79C5 71 7 61 13 53Z',
                   'M87 53C83 58 80 63 77 68C81 72 86 76 92 79C95 71 93 61 87 53Z'];
      var hub = tf(50, 86);
      lobes.forEach(function (d) {
        var pg = tf.path(d), c = centroid(pg), axis = unit(sub(c, hub)), proj = pg.map(function (p) { return (p[0] - hub[0]) * axis[0] + (p[1] - hub[1]) * axis[1]; });
        var lo = Math.min.apply(null, proj), hi = Math.max.apply(null, proj);
        satin(pg, ang(axis) + Math.PI / 2, cols[1], { shade: function (m) {
          var t = ((m[0] - hub[0]) * axis[0] + (m[1] - hub[1]) * axis[1] - lo) / ((hi - lo) || 1);
          return cols[Math.max(0, Math.min(3, Math.round(t * 3 + J(.45))))];
        } });
      });
    }
  };

  /* ---- the five identities: a hero and two companions each ---- */
  function circ(c, r, n) { return ellipse(c, r, r, 0, n || 36); }
  function strokes(tf, d, col, ww) { d.split(/(?=M)/).forEach(function (sd) { stem(tf.path(sd.trim()), col, ww); }); }
  function rrect(tf, x0, y0, x1, y1, q) {
    q = q || 2;
    return tf.path('M' + (x0 + q) + ' ' + y0 + 'H' + (x1 - q) + 'Q' + x1 + ' ' + y0 + ' ' + x1 + ' ' + (y0 + q) + 'V' + (y1 - q) + 'Q' + x1 + ' ' + y1 + ' ' + (x1 - q) + ' ' + y1 +
      'H' + (x0 + q) + 'Q' + x0 + ' ' + y1 + ' ' + x0 + ' ' + (y1 - q) + 'V' + (y0 + q) + 'Q' + x0 + ' ' + y0 + ' ' + (x0 + q) + ' ' + y0 + 'Z');
  }
  SUBJ.atom = function (tf) {
    var c = tf(50, 50), k = tf.k;
    [0, Math.PI / 3, -Math.PI / 3].forEach(function (a, i) {
      stem(ellipse(c, 44 * k, 15 * k, a + tf.rot, 52), P.dark, w * .95);
      var t = [.4, 2.3, 4.2][i], p = [Math.cos(t) * 44 * k, Math.sin(t) * 15 * k], r = a + tf.rot;
      knot([c[0] + p[0] * Math.cos(r) - p[1] * Math.sin(r), c[1] + p[0] * Math.sin(r) + p[1] * Math.cos(r)], w * 1.35, P.gold);
    });
    knot(c, w * 1.6, P.accent);
    for (var i = 0; i < 6; i++) knot(add(c, mul(dir(i * TAU / 6 + .3), 5.5 * k)), w * 1.25, i % 2 ? P.gold : P.accent);
  };
  SUBJ.star = function (tf) { star(tf(46, 52), 42 * tf.k, P.gold, tf.rot); star(tf(84, 18), 11 * tf.k, P.gold, tf.rot + .3); knot(tf(16, 84), w * 1.2, P.gold); knot(tf(82, 82), w, P.gold); };
  SUBJ.clapper = function (tf) {
    var r = tf.rot, A = [14, 44], B = [80, 25], C = [83.5, 36], D = [17.5, 55];
    var L = function (p, q, t) { return [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]; };
    satin(tf.path('M16 52H84V88H16Z'), r + Math.PI / 2, P.dark);
    T(tf(25, 65), tf(60, 65), P.pale, w); T(tf(25, 74), tf(50, 74), P.pale, w); T(tf(25, 82), tf(40, 82), P.pale, w * .9);
    for (var i = 0; i < 5; i++) {
      var u0 = i / 5, u1 = (i + 1) / 5, top0 = i ? u0 + .07 : 0, top1 = Math.min(1, u1 + .07);
      satin([L(A, B, top0), L(A, B, top1), L(D, C, u1), L(D, C, u0)].map(function (p) { return tf(p[0], p[1]); }), r - .28 + Math.PI / 2, i % 2 ? P.dark : P.pale);
    }
    stem([tf(14, 44), tf(80, 25), tf(83.5, 36), tf(17.5, 55), tf(14, 44)], P.dark, w * .8);
    knot(tf(16.5, 52), w * 1.6, P.gold);
  };
  SUBJ.popcorn = function (tf) {
    var r = tf.rot, top = 44, bot = 94, xl0 = 22, xr0 = 78, xl1 = 31, xr1 = 69;
    for (var j = 0; j < 30; j++) {
      var a = Math.PI + rnd() * Math.PI, rr = 4 + rnd() * 22, p = [50 + Math.cos(a) * rr * 1.25, 42 + Math.sin(a) * rr * .85];
      knot(tf(p[0], p[1]), w * (1.5 + rnd() * .8), rnd() < .45 ? P.gold : P.pale);
    }
    for (var i = 0; i < 5; i++) {
      var t0 = i / 5, t1 = (i + 1) / 5;
      satin([[xl0 + (xr0 - xl0) * t0, top], [xl0 + (xr0 - xl0) * t1, top], [xl1 + (xr1 - xl1) * t1, bot], [xl1 + (xr1 - xl1) * t0, bot]].map(function (p) { return tf(p[0], p[1]); }), r + Math.PI / 2, i % 2 ? P.pale : P.accent);
    }
    stem(tf.path('M22 44H78L69 94H31Z'), P.dark, w * .8);
  };
  SUBJ.chefhat = function (tf) {
    var r = tf.rot;
    [[29, 44, 18, -.6], [71, 44, 18, .6], [50, 31, 23, 0]].forEach(function (q) { var pg = circ(tf(q[0], q[1]), q[2] * tf.k, 44); satin(pg, r + q[3], P.pale); stem(pg, P.dark, w * .85); });
    var band = tf.path('M29 54H71L68 84H32Z');
    satin(band, r + Math.PI / 2, P.pale); stem(band, P.dark, w * .85);
    for (var x = 37; x < 66; x += 7) T(tf(x, 58), tf(x - .4, 81), P.dark, w * .7);
  };
  SUBJ.whisk = function (tf) {
    strokes(tf, 'M50 64C24 50 27 14 50 6C73 14 76 50 50 64', P.dark, w * .9);
    strokes(tf, 'M50 64C35 50 37 15 50 6C63 15 65 50 50 64', P.dark, w * .9);
    strokes(tf, 'M50 64C46 48 46 17 50 6C54 17 54 48 50 64', P.dark, w * .9);
    bandSatin([tf(50, 66), tf(50, 97)], 4.6 * tf.k, P.wood, .25);
    satin(tf.path('M44 60H56V67H44Z'), tf.rot, P.dark);
  };
  SUBJ.beret = function (tf) {
    var r = tf.rot, dome = tf.path('M12 60C12 38 34 28 54 29C76 30 91 42 88 56C86 66 68 70 50 70C30 70 12 68 12 60Z');
    satin(dome, r - .5, P.accent);
    stem(dome, P.mono ? P.accent : mix(P.accent, '#000000', .3), w * .8);
    bandSatin(bez(tf(15, 63), tf(36, 73), tf(66, 73), tf(87, 60), 26), 3.8 * tf.k, P.dark, .2);
    T(tf(55, 30), tf(57, 19), P.dark, w * 1.3); T(tf(56.6, 30), tf(58.6, 19.5), P.dark, w * 1.1);
  };
  SUBJ.eiffel = function (tf) {
    strokes(tf, 'M31 95C40 72 46 42 50 8M69 95C60 72 54 42 50 8M37 95C42 83 58 83 63 95M37 72L46 46M63 72L54 46M40 84L37 72M60 84L63 72M46 46L50 22L54 46', P.dark, w * 1.35);
    satin(tf.path('M34 70H66V75H34Z'), tf.rot + Math.PI / 2, P.dark); satin(tf.path('M41 44H59V48H41Z'), tf.rot + Math.PI / 2, P.dark);
    knot(tf(50, 6), w * 1.3, P.gold); knot(tf(26, 30), w, P.gold); knot(tf(76, 40), w * 1.1, P.gold);
  };
  SUBJ.cava = function (tf) {
    strokes(tf, 'M18 43C14 39 6 41 6 49C6 57 14 59 19 55M12 59C13 62 16 62 15 65C14 67 11 67 10 66M34 45C30 40 22 42 22 50C22 57 30 58 34 51M34 43V58' +
      'M46 43L53 58L60 43M78 45C74 40 66 42 66 50C66 57 74 58 78 51M78 43V58M87 40C87 33 98 33 98 40C98 45 93 46 93 51', P.dark, w * 1.7);
    knot(tf(93, 58), w * 1.8, P.dark);
    [[30, 72], [50, 76], [70, 72]].forEach(function (q, i) { knot(tf(q[0], q[1]), w * 1.1, i === 1 ? P.accent : P.gold); });
  };
  SUBJ.dumbbell = function (tf) {
    var r = tf.rot;
    satin(rrect(tf, 26, 46, 74, 54), r + Math.PI / 2, P.gold);
    [[17, 28, 27, 72], [73, 28, 83, 72]].forEach(function (b) { satin(rrect(tf, b[0], b[1], b[2], b[3]), r, P.dark); });
    [[9, 36, 17, 64], [83, 36, 91, 64]].forEach(function (b) { satin(rrect(tf, b[0], b[1], b[2], b[3]), r, P.accent); });
    [[5, 45, 9, 55], [91, 45, 95, 55]].forEach(function (b) { satin(rrect(tf, b[0], b[1], b[2], b[3], 1), r + Math.PI / 2, P.gold); });
  };
  SUBJ.kettlebell = function (tf) {
    var r = tf.rot, pts = [];
    for (var i = 0; i <= 32; i++) { var a = Math.PI * (.95 + 1.1 * i / 32); pts.push(tf(50 + Math.cos(a) * 20, 44 + Math.sin(a) * 22)); }
    bandSatin(pts, 4.4 * tf.k, P.dark, .2);
    satin(circ(tf(50, 64), 27 * tf.k, 48), r + .5, P.accent);
    knot(tf(41, 54), w * 1.3, P.mono ? P.accent : mix(P.accent, '#ffffff', .4));
  };
  SUBJ.pulse = function (tf) {
    stem(tf.path('M4 56H28L36 34L46 78L55 42L61 56H80'), P.accent, w * 1.6);
    satin(tf.path('M89 64C80 57 79 47 85 46C87.5 46 89 48 89 50C89 48 90.5 46 93 46C99 47 98 57 89 64Z'), tf.rot + Math.PI / 2, P.accent);
  };
  var THEMES = {
    stem: ['science', 'atom', 'star'],
    cinephile: ['clapper', 'popcorn', 'movie'],
    foodie: ['chefhat', 'croissant', 'whisk'],
    francophile: ['beret', 'eiffel', 'cava'],
    fitness: ['dumbbell', 'kettlebell', 'pulse']
  };
  var ALL = ['science', 'code', 'craft', 'sparkles', 'movie', 'boat', 'croissant'];
  function shuffled() { var a = ALL.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(rnd() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function subject(id, c, size, rot) { SUBJ[id](frame(c[0], c[1], size, rot || 0)); }
  function vineLeaves(pts, every, scale) {
    var Pl = poly(pts), side = 1;
    for (var s = every * .5; s < Pl.L; s += every * (.8 + rnd() * .4)) {
      var p = at(Pl, s), ta = ang(tangentAt(Pl, s)); side = -side;
      leaf(p, ta + side * (.95 + J(.2)), (24 + rnd() * 9) * scale, (10 + rnd() * 3) * scale, leafCol());
      if (rnd() < .35) leaf(p, ta - side * (1 + J(.2)), (18 + rnd() * 6) * scale, (8 + rnd() * 2) * scale, leafCol());
    }
  }

  /* ---- compositions ---- */
  var COMPS = {
    /* a crescent garland under the chin, open at the top, the seven woven into it */
    garland: function () {
      var c = [420, 470], rx = 335, ry = 420, a0 = 205 * Math.PI / 180, a1 = -25 * Math.PI / 180, main = [], twin = [];
      for (var i = 0; i <= 160; i++) {
        var t = i / 160, a = a0 + (a1 - a0) * t, wob = Math.sin(t * TAU * 4.5) * 10;
        var p = [c[0] + Math.cos(a) * rx, c[1] + Math.sin(a) * ry], n = [Math.cos(a), Math.sin(a)];
        main.push(add(p, mul(n, wob))); twin.push(add(p, mul(n, -wob)));
      }
      stem(main, P.stem, w * 1.15); stem(twin, P.stem, w * .9);
      vineLeaves(main, 36, 1.65);
      var ts = [.03, .185, .34, .5, .66, .815, .97].map(function (t) { return t + J(.02); }), ids = shuffled();
      for (var g = 0; g < 6; g++) {
        var t2 = (ts[g] + ts[g + 1]) / 2 + J(.02), a2 = a0 + (a1 - a0) * t2, out = a2;
        var p2 = [c[0] + Math.cos(a2) * rx, c[1] + Math.sin(a2) * ry];
        filler(add(p2, mul(dir(out), J(16))), out, 1.55);
        if (rnd() < .6) knot(add(p2, mul(dir(out), 56 + rnd() * 12)), w * 1.3, P.gold);
        if (rnd() < .6) knot(add(p2, mul(dir(out), -50 - rnd() * 12)), w * 1.2, P.gold);
      }
      ts.forEach(function (t, i) {
        var a = a0 + (a1 - a0) * t, p = [c[0] + Math.cos(a) * rx, c[1] + Math.sin(a) * ry];
        subject(ids[i], add(p, mul(dir(a), 10)), 138 + rnd() * 14, J(.18) + Math.sin(a) * 0 + (Math.cos(a) * .12));
      });
    },
    /* two tied sprays, top left and bottom right */
    sprays: function () {
      var ids = shuffled();
      var spray = function (o, a0, a1, Lin, Lout, items) {
        var n = items.length, stemTo = function (a, L, bendAmt) {
          var tip = add(o, mul(dir(a), L));
          var pts = bez(o, add(o, mul(dir(a), L * .35)), add(add(o, mul(dir(a), L * .7)), mul(dir(a + Math.PI / 2), J(bendAmt))), tip, 20);
          stem(pts, P.stem, w * 1.05); vineLeaves(pts.slice(Math.floor(pts.length * .3)), 40, 1.4); return tip;
        };
        for (var f = 0; f <= n; f++) {   /* shorter stems between, ending in flowers */
          var af = a0 + (a1 - a0) * f / n + J(.06), Lf = (Lin + Lout) * .36 + rnd() * 30, tf2 = stemTo(af, Lf, 10);
          filler(add(tf2, mul(dir(af), 14)), af, 1.3);
        }
        items.forEach(function (id, i) {
          var a = a0 + (a1 - a0) * (i + .5) / n + J(.05), L = (i % 2 ? Lin : Lout) + J(10), tip = stemTo(a, L, 16);
          subject(id, add(tip, mul(dir(a), 40)), 104 + rnd() * 10, J(.15));
        });
        for (var t = 0; t < 5; t++) { var tp = add(o, mul(dir((a0 + a1) / 2), 26 + t * 3.2)), nn = dir((a0 + a1) / 2 + Math.PI / 2); T(add(tp, mul(nn, 15)), sub(tp, mul(nn, 15)), P.accent, w); }
      };
      spray([52, 86], .12, 1.45, 130, 215, ids.slice(0, 4));
      spray([796, 972], Math.PI + .12, Math.PI + 1.45, 120, 195, ids.slice(4));
      for (var s = 0; s < 6; s++) knot([90 + rnd() * 200, 300 + rnd() * 60], w * 1.1, P.gold);
    },
    /* a millefleur strip along the bottom: each thing on its own tuft of grass */
    millefleur: function () {
      var cells = [], m = 1.45;
      for (var i = 0; i < 6; i++) cells.push([120 + i * 120 + J(6), 812 + J(5)]);
      for (var j = 0; j < 5; j++) cells.push([180 + j * 120 + J(6), 925 + J(5)]);
      var ids = shuffled(), slots = cells.map(function (c, i) { return i; });
      for (var k = slots.length - 1; k > 0; k--) { var q = Math.floor(rnd() * (k + 1)), tmp = slots[k]; slots[k] = slots[q]; slots[q] = tmp; }
      var isSubj = {}; ids.forEach(function (id, i) { isSubj[slots[i]] = id; });
      /* little things in the gaps, so the ground never shows much */
      cells.forEach(function (c) {
        [[60, 4], [-60, 4], [0, 58]].forEach(function (o, n) {
          var p = add(c, [o[0] + J(8), o[1] + J(8)]);
          if (p[0] < 70 || p[0] > 775 || p[1] > 975) return;
          var r = rnd();
          if (r < .3) { tuft(add(p, [0, 22]), -Math.PI / 2, 14, leafCol()); smallFlower(add(p, [0, 4]), 7, P[pick(P.flowers)], P.gold); }
          else if (r < .55) { for (var z = 0; z < 3; z++) knot(add(p, [J(9), J(9)]), w * 1.2, P[pick(P.flowers)]); }
          else if (r < .75) tuft(add(p, [0, 18]), -Math.PI / 2, 16, leafCol());
          else star(p, 7, P.gold, rnd());
        });
      });
      cells.forEach(function (c, i) {
        tuft(add(c, [0, 46]), -Math.PI / 2, 22, leafCol());
        if (isSubj[i]) return;
        var r = rnd(), base = add(c, [0, 44]);
        if (r < .35) {
          stem(bez(base, add(base, [J(4), -20]), add(base, [J(6), -42]), add(c, [0, -20]), 12), P.stem, w * .9);
          leaf(add(base, [0, -18]), -Math.PI / 2 - 1, 16 * m, 7 * m, leafCol()); leaf(add(base, [0, -28]), -Math.PI / 2 + 1, 15 * m, 7 * m, leafCol());
          smallFlower(add(c, [0, -22]), 11 * m, P[pick(P.flowers)], P.gold);
        }
        else if (r < .55) berries(base, -Math.PI / 2 + J(.25), 48 * m, pick([P.petal2, P.blue, P.dark]));
        else if (r < .75) fern(base, -Math.PI / 2 + J(.2), 52 * m, leafCol());
        else { stem(bez(base, add(base, [0, -18]), add(base, [J(5), -36]), add(c, [0, -14]), 12), P.stem, w * .9); daisyFlower(add(c, [0, -16]), 13 * m, P[pick(P.flowers)], P.gold); }
      });
      cells.forEach(function (c, i) { if (isSubj[i]) subject(isSubj[i], add(c, [0, -6]), 104, J(.1)); });
    },
    /* a vine climbing the left edge and one hanging from the top right */
    vine: function () {
      var ids = shuffled();
      var run = function (p0, p1, p2, p3, items, side) {
        var pts = bez(p0, p1, p2, p3, 80), Pl = poly(pts);
        stem(pts, P.stem, w * 1.1); vineLeaves(pts, 36, 1.5);
        var n = items.length, slots = [];
        for (var i = 0; i < n; i++) slots.push((i + .62) / (n + .2));
        for (var g = 0; g < n; g++) {
          var sg = Pl.L * (slots[g] - .5 / (n + .2)), p = at(Pl, sg), t = tangentAt(Pl, sg), nn = [-t[1] * side, t[0] * side];
          var tip = add(p, mul(nn, 30)); T(p, tip, P.stem, w * .85); filler(tip, ang(nn), 1.25);
        }
        items.forEach(function (id, i) {
          var s = Pl.L * slots[i], p = at(Pl, s), t = tangentAt(Pl, s), nn = [-t[1] * side, t[0] * side], tip = add(p, mul(nn, 30));
          stem([p, add(p, mul(nn, 14)), tip], P.stem, w * .85);
          subject(id, add(tip, mul(nn, 40)), 112 + rnd() * 10, J(.15));
        });
      };
      run([90, 990], [175, 720], [40, 470], [118, 150], ids.slice(0, 4), 1);
      run([800, 58], [690, 150], [815, 300], [705, 452], ids.slice(4), 1);
    },
    /* the seven on linen, for looking at the drawings themselves */
    sampler: function () {
      ALL.forEach(function (id, i) {
        var c = [70 + i * 117, H / 2 + 6];
        tuft(add(c, [-22, 58]), -Math.PI / 2, 14, P.leaf2); tuft(add(c, [24, 58]), -Math.PI / 2, 12, P.leaf3);
        subject(id, c, 96, 0);
      });
    }
  };
  /* one identity at a time, three places on the print, like Urja's three stars */
  COMPS.sticker = function () {
    var SL = [[168, 236, 235, -.14], [706, 318, 196, .16], [196, 846, 215, -.09]];
    THEMES[cfg.theme].forEach(function (id, i) {
      var sl = SL[i], c = [sl[0], sl[1]];
      if (cfg.backing === 'patch') {
        var rad = sl[2] * .5; R.patches.push({ c: c, r: rad });
        bandSatin(circ(c, rad - w * 2, 80), w * 2, P.dark, .12);
        subject(id, c, sl[2] * .7, sl[3]);
      } else subject(id, c, sl[2], sl[3]);
    });
  };
  COMPS[cfg.comp]();
  return R;
}

/* ---------- paint ---------- */
var LOOK = { sheen: .55, shadow: .45, holes: .32, strands: 2 };
function geom(th) {
  var a = th.a, b = th.b, c = th.c, n = 8, pts = [], tans = [];
  for (var i = 0; i <= n; i++) {
    var t = i / n, p = [(1 - t) * (1 - t) * a[0] + 2 * (1 - t) * t * c[0] + t * t * b[0], (1 - t) * (1 - t) * a[1] + 2 * (1 - t) * t * c[1] + t * t * b[1]];
    var d = [2 * (1 - t) * (c[0] - a[0]) + 2 * t * (b[0] - c[0]), 2 * (1 - t) * (c[1] - a[1]) + 2 * t * (b[1] - c[1])], l = Math.hypot(d[0], d[1]) || 1;
    pts.push(p); tans.push([d[0] / l, d[1] / l]);
  }
  var L = [], R = [], wid = [];
  for (var j = 0; j <= n; j++) {
    var tt = j / n, ww = th.w * (.5 + .5 * Math.pow(Math.sin(Math.PI * tt), .6)), nn = [-tans[j][1], tans[j][0]];
    wid.push(ww); L.push([pts[j][0] + nn[0] * ww / 2, pts[j][1] + nn[1] * ww / 2]); R.push([pts[j][0] - nn[0] * ww / 2, pts[j][1] - nn[1] * ww / 2]);
  }
  return { pts: pts, tans: tans, L: L, R: R, wid: wid, len: Math.hypot(b[0] - a[0], b[1] - a[1]) };
}
function outlinePath(ctx, g) {
  ctx.beginPath(); ctx.moveTo(g.L[0][0], g.L[0][1]);
  for (var i = 1; i < g.L.length; i++) ctx.lineTo(g.L[i][0], g.L[i][1]);
  for (var j = g.R.length - 1; j >= 0; j--) ctx.lineTo(g.R[j][0], g.R[j][1]);
  ctx.closePath();
}
function linen(ctx, W, H, rnd) {
  ctx.fillStyle = '#E6DFD1'; ctx.fillRect(0, 0, W, H);
  ctx.lineWidth = .6;
  for (var x = 0; x < W; x += 1.6) { ctx.strokeStyle = 'rgba(120,100,70,' + (.03 + rnd() * .06) + ')'; ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
  for (var y = 0; y < H; y += 1.6) { ctx.strokeStyle = 'rgba(255,255,255,' + (.03 + rnd() * .07) + ')'; ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
}

function render(cfg, canvas, img) {
  var W = 840, SC = canvas.width / W, H = canvas.height / SC, ctx = canvas.getContext('2d');
  var R = build(cfg, W, H), drnd = mulberry32((cfg.seed ^ 0x9E3779B9) >>> 0);
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(SC, 0, 0, SC, 0, 0);
  if (cfg.comp === 'sampler') linen(ctx, W, H, drnd); else if (img) ctx.drawImage(img, 0, 0, W, H);
  /* patches: a twill disc sewn on, a little proud of the print */
  R.patches.forEach(function (pt) {
    ctx.save(); ctx.filter = 'blur(2.2px)'; ctx.fillStyle = 'rgba(30,22,10,.32)'; ctx.beginPath(); ctx.arc(pt.c[0] + 1.2, pt.c[1] + 2.4, pt.r, 0, 7); ctx.fill(); ctx.restore();
    ctx.save(); ctx.beginPath(); ctx.arc(pt.c[0], pt.c[1], pt.r, 0, 7); ctx.clip();
    ctx.fillStyle = '#F2ECDF'; ctx.fillRect(pt.c[0] - pt.r, pt.c[1] - pt.r, pt.r * 2, pt.r * 2);
    ctx.lineWidth = .7; ctx.strokeStyle = 'rgba(150,130,100,.16)';
    for (var tx = -pt.r * 2; tx < pt.r * 2; tx += 2.2) { ctx.beginPath(); ctx.moveTo(pt.c[0] + tx, pt.c[1] - pt.r); ctx.lineTo(pt.c[0] + tx + pt.r * 2, pt.c[1] + pt.r); ctx.stroke(); }
    ctx.restore();
  });
  var G = R.threads.map(geom);

  var seen = {};
  R.holes.forEach(function (h) {
    var key = Math.round(h[0] / 1.6) + ',' + Math.round(h[1] / 1.6); if (seen[key]) return; seen[key] = 1;
    ctx.fillStyle = 'rgba(255,255,255,' + (.35 * LOOK.holes) + ')'; ctx.beginPath(); ctx.arc(h[0] + .45, h[1] + .5, h[2] * 1.05, 0, 7); ctx.fill();
    ctx.fillStyle = 'rgba(28,20,12,' + (.62 * LOOK.holes) + ')'; ctx.beginPath(); ctx.arc(h[0], h[1], h[2], 0, 7); ctx.fill();
  });

  var off = document.createElement('canvas'); off.width = canvas.width; off.height = canvas.height;
  var o = off.getContext('2d'); o.setTransform(SC, 0, 0, SC, 0, 0); o.fillStyle = '#000';
  G.forEach(function (g) { outlinePath(o, g); o.fill(); });
  R.knots.forEach(function (k) { o.beginPath(); o.arc(k.p[0], k.p[1], k.r, 0, 7); o.fill(); });
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalAlpha = .55 * LOOK.shadow; ctx.filter = 'blur(' + ((.5 + LOOK.shadow * 1.3) * SC) + 'px)';
  var dx = (.4 + LOOK.shadow * .8) * SC; ctx.drawImage(off, dx * .7, dx); ctx.restore();

  G.forEach(function (g, i) {
    var th = R.threads[i], an = Math.atan2(th.b[1] - th.a[1], th.b[0] - th.a[0]);
    var f = Math.cos(2 * (an - LIGHT)), col = f > 0 ? mix(th.col, '#ffffff', LOOK.sheen * .2 * f) : mix(th.col, '#000000', LOOK.sheen * .14 * -f);
    var dark = mix(col, '#000000', .35), lite = mix(col, '#ffffff', .5), n = LOOK.strands, last = g.pts.length - 1;
    outlinePath(ctx, g); ctx.fillStyle = mix(col, '#000000', .24); ctx.fill();
    if (g.len < th.w * .9) return;
    ctx.beginPath();
    for (var c0 = 1; c0 < last; c0++) { if (c0 === 1) ctx.moveTo(g.pts[c0][0], g.pts[c0][1]); else ctx.lineTo(g.pts[c0][0], g.pts[c0][1]); }
    ctx.lineWidth = th.w * .6; ctx.lineCap = 'round'; ctx.strokeStyle = col; ctx.stroke(); ctx.lineCap = 'butt';
    var phase = drnd() * 6.28;
    var strand = function (fr, wob) {
      for (var j = 0; j <= last; j++) {
        var t = j / last, nn = [-g.tans[j][1], g.tans[j][0]], off2 = fr * g.wid[j] * .92 + Math.sin(t * 6.28 + phase) * g.wid[j] * wob;
        var x = g.pts[j][0] + nn[0] * off2, y = g.pts[j][1] + nn[1] * off2;
        if (j) ctx.lineTo(x, y); else ctx.moveTo(x, y);
      }
    };
    ctx.beginPath(); for (var k = 1; k < n; k++) strand(k / n - .5, .05);
    ctx.lineWidth = Math.max(.3, th.w / n * .22); ctx.strokeStyle = rgba(dark, .32); ctx.stroke();
    ctx.beginPath(); for (var k2 = 0; k2 < n; k2++) strand((k2 + .38) / n - .5, .05);
    ctx.lineWidth = Math.max(.3, th.w / n * .34); ctx.strokeStyle = rgba(lite, .16 + .5 * LOOK.sheen * (f + 1) / 2); ctx.stroke();
    if (g.len > th.w * 2) {
      ctx.beginPath();
      var step = th.w * 1.15, tx = (th.b[0] - th.a[0]) / g.len, ty = (th.b[1] - th.a[1]) / g.len, nx = -ty, ny = tx;
      for (var s = step * .6; s < g.len - step * .4; s += step) {
        var pi = Math.min(last, Math.round(s / g.len * last)), p = g.pts[pi], hw = g.wid[pi] * .42;
        ctx.moveTo(p[0] + nx * hw - tx * hw * .7, p[1] + ny * hw - ty * hw * .7); ctx.lineTo(p[0] - nx * hw + tx * hw * .7, p[1] - ny * hw + ty * hw * .7);
      }
      ctx.lineWidth = .45; ctx.strokeStyle = rgba(dark, .14); ctx.stroke();
    }
  });

  R.knots.forEach(function (k) {
    var gr = ctx.createRadialGradient(k.p[0] - k.r * .35, k.p[1] - k.r * .4, k.r * .1, k.p[0], k.p[1], k.r);
    gr.addColorStop(0, mix(k.col, '#ffffff', .25 + LOOK.sheen * .25)); gr.addColorStop(.6, k.col); gr.addColorStop(1, mix(k.col, '#000000', .3));
    ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(k.p[0], k.p[1], k.r, 0, 7); ctx.fill();
    for (var i = 0; i < 3; i++) {
      var a0 = i * 2.1 + drnd() * .6;
      ctx.beginPath(); ctx.arc(k.p[0], k.p[1], k.r * (.38 + i * .2), a0, a0 + 2.3);
      ctx.lineWidth = k.r * .16; ctx.strokeStyle = rgba(mix(k.col, '#000000', .35), .35); ctx.stroke();
    }
  });
  return { stitches: R.threads.length, knots: R.knots.length };
}

window.Higuchi = { render: render, PALETTES: PALETTES };
})();
