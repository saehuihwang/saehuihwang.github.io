/* Hand embroidery on the torn print.

   Stitch.render(config, canvas, img) is a pure function of config: every
   random choice comes from a PRNG seeded with config.seed. The lab page
   (index.html) is scaffolding; this file and the saved config are what
   the home page would use.

   Rules it never breaks (from the research, kept by Saehui):
   1 stitches touch: each goes into the last one's hole (gaps only in running stitch)
   2 curves are short straight chords; stitch length follows curvature, with jitter
   3 floss is 1-6 twisted strands, narrowing into a hole at each end
   4 soft cotton sheen set by each stitch's angle
   5 fills turn with the shape (no straight machine hatching)
   6 thread sits proud of the paper and casts a small shadow; paper never puckers
   7 pricked holes show, a few unused
   8 heirloom palette: one or two greyed families, 3-5 shades, no primaries
   9 restraint: thread covers only part of the photo
*/
(function () {
'use strict';

var PXMM = 7;              // print pixels per millimetre: the 840px print is 12cm wide
var W = 840, H = 1020;     // the torn print, in px
var LIGHT = -Math.PI / 4;  // light from the top left

/* ---------- seeded randomness ---------- */
function mulberry32(a) {
  return function () {
    a |= 0; a = a + 0x6D2B79F5 | 0;
    var t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

/* ---------- colour ---------- */
function rgb(h) { return [1, 3, 5].map(function (i) { return parseInt(h.slice(i, i + 2), 16); }); }
function hex(c) { return '#' + c.map(function (v) { return Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0'); }).join(''); }
function mix(a, b, t) { var x = rgb(a), y = rgb(b); return hex(x.map(function (v, i) { return v + (y[i] - v) * t; })); }
function grey(a, t) { var c = rgb(a), l = .3 * c[0] + .59 * c[1] + .11 * c[2]; return hex(c.map(function (v) { return v + (l - v) * t; })); }
function rgba(h, a) { var c = rgb(h); return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + a + ')'; }

/* one or two families per tradition; logical thread names map into them */
var PALETTES = {
  painted: { navy: '#34507E', orange: '#C2633B', gold: '#D3A24A', ochre: '#A0772E', cream: '#EFE6D0', pale: '#C5D3DC', steel: '#9EA3A7',
             char: '#3C3A3B', brown: '#7A5232', tan: '#D2A05C', rust: '#9A4A2E', sky: '#5F8580', wood: '#B38B5E' },
  crewel:  { navy: '#3E5566', orange: '#9A4E3E', gold: '#B88A2E', ochre: '#86672A', cream: '#D9C9A8', pale: '#A8B39A', steel: '#8E8C80',
             char: '#4A3B2E', brown: '#6B4A2E', tan: '#BF9852', rust: '#7C3E30', sky: '#6E7F5A', wood: '#A58350' },
  redwork: '#A8283A',
  bluework: '#2E4A7A'
};
var MODES = {
  redwork:  { name: 'Redwork',  preset: { outline: 'stem',  fill: 'outline',   strands: 3, sheen: .45, fuzz: 0,   knots: false, greying: .1 } },
  bluework: { name: 'Bluework', preset: { outline: 'stem',  fill: 'outline',   strands: 3, sheen: .45, fuzz: 0,   knots: false, greying: .1 } },
  crewel:   { name: 'Crewel',   preset: { outline: 'stem',  fill: 'longshort', strands: 3, sheen: .12, fuzz: .6,  knots: true,  greying: .15 } },
  painted:  { name: 'Thread-painted', preset: { outline: 'split', fill: 'longshort', strands: 3, sheen: .5, fuzz: 0, knots: true, greying: .2 } }
};

var DEFAULTS = {
  seed: 20261214, mode: 'painted', motifs: ['sparkles', 'science', 'croissant'],
  outline: 'split', fill: 'longshort', knots: true,
  strands: 3, stitchMM: 2.4, curve: .6, jitter: .12, tension: .94,
  sheen: .5, fuzz: 0, greying: .2, shading: .6,
  slant: 35, bend: .5, seedDensity: .5,
  shadow: .5, holes: .5, stray: 5, tails: 0,
  size: 1, place: .5
};

/* ---------- the seven, on a 100 x 100 grid ----------
   k: fill (an area), bold (a band), line (a detail; tiny closed circles become knots).
   c: thread. o: outline thread ('none' = no outline). sl: satin slant override. dir: 'radial'. */
var MOTIFS = [
  { id: 'science', name: 'science', layers: [
    { k: 'fill', c: 'pale', o: 'none', d: 'M44 12H56V38L69 60H31L44 38Z' },
    { k: 'fill', c: 'orange', d: 'M31 60H69L80 80C83 86 80 90 73 90H27C20 90 17 86 20 80Z' },
    { k: 'line', c: 'navy', d: 'M44 12V38L20 80C17 86 20 90 27 90H73C80 90 83 86 80 80L56 38V12M38 12H62' },
    { k: 'line', c: 'navy', d: 'M47 49a2.6 2.6 0 1 0 .1 0ZM54 40a1.8 1.8 0 1 0 .1 0Z' },
    { k: 'line', c: 'cream', d: 'M42 75a2.6 2.6 0 1 0 .1 0ZM58 80a2 2 0 1 0 .1 0Z' } ] },
  { id: 'code', name: 'code', layers: [
    { k: 'bold', c: 'navy', bw: 8, d: 'M34 28L12 50L34 72' },
    { k: 'bold', c: 'navy', bw: 8, d: 'M66 28L88 50L66 72' },
    { k: 'bold', c: 'orange', bw: 8, d: 'M58 18L42 82' } ] },
  { id: 'craft', name: 'craft', layers: [
    { k: 'fill', c: 'wood', o: 'brown', d: 'M28 12H72C74 12 75 13 75 15V20C75 22 74 23 72 23H28C26 23 25 22 25 20V15C25 13 26 12 28 12Z' },
    { k: 'fill', c: 'wood', o: 'brown', d: 'M28 77H72C74 77 75 78 75 80V85C75 87 74 88 72 88H28C26 88 25 87 25 85V80C25 78 26 77 28 77Z' },
    { k: 'fill', c: 'orange', sl: 84, d: 'M33 23H67V77H33Z' },
    { k: 'line', c: 'rust', thin: true, d: 'M33 35L67 32M33 47L67 44M33 59L67 56M33 71L67 68' },
    { k: 'line', c: 'orange', d: 'M67 44C82 42 93 50 90 59' },
    { k: 'bold', c: 'steel', bw: 3.2, d: 'M91 56L79 95' } ] },
  { id: 'sparkles', name: 'sparkles', layers: [
    { k: 'fill', c: 'gold', o: 'ochre', dir: 'radial', d: 'M42 10C45 36 52 43 78 46C52 49 45 56 42 82C39 56 32 49 6 46C32 43 39 36 42 10Z' },
    { k: 'fill', c: 'gold', o: 'ochre', dir: 'radial', d: 'M78 60C79.6 70 82 72.4 92 74C82 75.6 79.6 78 78 88C76.4 78 74 75.6 64 74C74 72.4 76.4 70 78 60Z' },
    { k: 'fill', c: 'orange', dir: 'radial', d: 'M80 8C80.8 13 82 14.2 87 15C82 15.8 80.8 17 80 22C79.2 17 78 15.8 73 15C78 14.2 79.2 13 80 8Z' } ] },
  { id: 'movie', name: 'movie', layers: [
    { k: 'fill', c: 'char', d: 'M16 46H84V84H16Z' },
    { k: 'fill', c: 'char', d: 'M15 41L80 22L83.5 33L18.5 52Z' },
    { k: 'line', c: 'cream', d: 'M30 37.5L35 47.5M45 33L50 43M60 28.6L65 38.6' },
    { k: 'line', c: 'cream', thin: true, d: 'M16 58H84M27 46L31 58M43 46L47 58M59 46L63 58M75 46L79 58' },
    { k: 'line', c: 'orange', d: 'M26 70H60M26 77H46' } ] },
  { id: 'boat', name: 'boat', layers: [
    { k: 'line', c: 'navy', d: 'M54 8V64' },
    { k: 'fill', c: 'cream', o: 'navy', d: 'M51 14V60H21Z' },
    { k: 'fill', c: 'orange', d: 'M57 22V60H79Z' },
    { k: 'fill', c: 'navy', d: 'M16 64H84L73 79H27Z' },
    { k: 'line', c: 'sky', d: 'M6 89C14 83 22 95 30 89S46 83 54 89S70 95 78 89S90 84 96 88' } ] },
  { id: 'croissant', name: 'croissant', layers: [
    { k: 'fill', c: 'tan', o: 'brown', d: 'M37 31C40 21 60 21 63 31C63 42 60 51 57 58C53 61 47 61 43 58C40 51 37 42 37 31Z' },
    { k: 'fill', c: 'tan', o: 'brown', d: 'M33 34C36 44 38 52 40 59C35 62 30 64 26 66C21 61 17 55 15 50C19 42 25 37 33 34Z' },
    { k: 'fill', c: 'tan', o: 'brown', d: 'M67 34C64 44 62 52 60 59C65 62 70 64 74 66C79 61 83 55 85 50C81 42 75 37 67 34Z' },
    { k: 'fill', c: 'gold', o: 'brown', d: 'M13 53C17 58 20 63 23 68C19 72 14 76 8 79C5 71 7 61 13 53Z' },
    { k: 'fill', c: 'gold', o: 'brown', d: 'M87 53C83 58 80 63 77 68C81 72 86 76 92 79C95 71 93 61 87 53Z' } ] }
];

/* where thread may go on this print: the sky top left and right, the blouse, the edges. Never the face. */
var SLOTS = [
  { x: 165, y: 210, s: 1 }, { x: 680, y: 190, s: .92 }, { x: 668, y: 868, s: 1 }, { x: 172, y: 878, s: .95 },
  { x: 116, y: 505, s: .8 }, { x: 728, y: 392, s: .74 }, { x: 430, y: 905, s: .72 }
];

/* ---------- path sampling ---------- */
var probe = null, cache = {};
function sample(d) {
  if (cache[d]) return cache[d];
  if (!probe) {
    var s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    s.setAttribute('width', 0); s.setAttribute('height', 0); s.style.position = 'absolute';
    probe = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    s.appendChild(probe); document.body.appendChild(s);
  }
  cache[d] = d.split(/(?=M)/).map(function (sd) { return sd.trim(); }).filter(Boolean).map(function (sd) {
    probe.setAttribute('d', sd);
    var L = probe.getTotalLength(), n = Math.max(10, Math.ceil(L / .3)), pts = [];
    for (var i = 0; i <= n; i++) { var p = probe.getPointAtLength(L * i / n); pts.push([p.x, p.y]); }
    var xs = pts.map(function (p) { return p[0]; }), ys = pts.map(function (p) { return p[1]; });
    var closed = /z\s*$/i.test(sd);
    return { pts: pts, closed: closed, small: closed && Math.max.apply(null, xs) - Math.min.apply(null, xs) < 9 && Math.max.apply(null, ys) - Math.min.apply(null, ys) < 9 };
  });
  return cache[d];
}

/* ---------- polylines ---------- */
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
function normalAt(P, s) {
  var a = at(P, s - 1.2), b = at(P, s + 1.2), dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1;
  return [-dy / l, dx / l];
}
function sag(P, s0, s1) {
  var A = at(P, s0), B = at(P, s1), dx = B[0] - A[0], dy = B[1] - A[1], l = Math.hypot(dx, dy) || 1, m = 0;
  for (var i = 1; i < 6; i++) { var p = at(P, s0 + (s1 - s0) * i / 6); m = Math.max(m, Math.abs((p[0] - A[0]) * dy - (p[1] - A[1]) * dx) / l); }
  return m;
}
function offsetPoly(P, o) {
  return poly(P.pts.map(function (p, i) { var n = normalAt(P, P.cum[i]); return [p[0] + n[0] * o, p[1] + n[1] * o]; }));
}
function inside(polys, x, y) {
  var c = false;
  polys.forEach(function (pts) {
    for (var i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      var a = pts[i], b = pts[j];
      if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) c = !c;
    }
  });
  return c;
}
function hits(polys, o, d) {
  var ts = [];
  polys.forEach(function (pts) {
    for (var i = 0; i < pts.length - 1; i++) {
      var p = pts[i], q = pts[i + 1], ex = q[0] - p[0], ey = q[1] - p[1], den = d[0] * ey - d[1] * ex;
      if (Math.abs(den) < 1e-9) continue;
      var wx = p[0] - o[0], wy = p[1] - o[1], t = (wx * ey - wy * ex) / den, u = (wx * d[1] - wy * d[0]) / den;
      if (u >= 0 && u < 1) ts.push(t);
    }
  });
  return ts.sort(function (a, b) { return a - b; });
}

/* ---------- build: config -> stitches ---------- */
function build(cfg) {
  var rnd = mulberry32(cfg.seed >>> 0);
  var jit = function (a) { return (rnd() * 2 - 1) * a; };
  var pal = PALETTES[cfg.mode];
  var colour = function (name) { return grey(typeof pal === 'string' ? pal : (pal[name] || '#777777'), cfg.greying); };
  var w = PXMM * .25 * Math.pow(cfg.strands, .65);       // floss width
  var base = cfg.stitchMM * PXMM;                         // stitch length on a straight
  var R = { threads: [], knots: [], holes: [], w: w };

  function hole(p, r) { R.holes.push([p[0], p[1], r || Math.max(.75, w * .3)]); }
  /* one stitch: straight and taut between holes, unless the tension knob lets it sag */
  function T(a, b, col, ww, ctrl, noHoles) {
    if (!ctrl && cfg.tension < 1) {
      var len = Math.hypot(b[0] - a[0], b[1] - a[1]), sl = (1 - cfg.tension) * len * .16 * (rnd() * 2 - 1);
      ctrl = [(a[0] + b[0]) / 2 - (b[1] - a[1]) / (len || 1) * sl, (a[1] + b[1]) / 2 + (b[0] - a[0]) / (len || 1) * sl];
    }
    R.threads.push({ a: a, b: b, c: ctrl || null, col: mix(col, rnd() < .5 ? '#000000' : '#ffffff', rnd() * .04), w: ww || w });
    if (!noHoles) { hole(a); hole(b); }
  }
  /* hole positions along a line: shorter stitches where it bends (rule 2) */
  function holesAlong(P, len0) {
    var s = 0, out = [0], min = len0 * .35, guard = 0;
    while (P.L - s > 1e-3 && guard++ < 5000) {
      var len = len0 * (1 + jit(cfg.jitter));
      var tol = .3 + (1 - cfg.curve) * len * .14;
      while (len > min && sag(P, s, Math.min(P.L, s + len)) > tol) len *= .82;
      if (P.L - (s + len) < len * .45) len = P.L - s;
      s += len; out.push(s);
    }
    return out;
  }

  /* ---- outline stitches ---- */
  var OUT = {
    back: function (P, col, ww) {
      var h = holesAlong(P, base);
      for (var i = 0; i + 1 < h.length; i++) T(at(P, h[i]), at(P, h[i + 1]), col, ww);
    },
    stem: function (P, col, ww) {
      var h = holesAlong(P, base / 2), o = ww * .3;
      if (h.length < 3) return OUT.back(P, col, ww);
      for (var i = 0; i + 2 < h.length; i++) {
        var a = at(P, h[i]), b = at(P, h[i + 2]), na = normalAt(P, h[i]), nb = normalAt(P, h[i + 2]);
        T([a[0] - na[0] * o, a[1] - na[1] * o], [b[0] + nb[0] * o, b[1] + nb[1] * o], col, ww * .95);
      }
      var n = h.length;
      T(at(P, h[n - 2]), at(P, h[n - 1]), col, ww * .9);
    },
    split: function (P, col, ww) {
      var h = holesAlong(P, base);
      for (var i = 0; i + 1 < h.length; i++) {
        var s0 = i ? h[i] - (h[i] - h[i - 1]) * .26 : 0;
        T(at(P, s0), at(P, h[i + 1]), col, ww * .92);
      }
    },
    chain: function (P, col, ww) {
      var h = holesAlong(P, base * 1.1), lw = ww * .62;
      for (var i = 0; i + 1 < h.length; i++) {
        var seg = h[i + 1] - h[i], a = at(P, h[i]), b = at(P, Math.min(P.L, h[i + 1] + seg * .18)), m = at(P, (h[i] + h[i + 1]) / 2 + seg * .09), n = normalAt(P, h[i] + seg / 2), bulge = ww * 1.25;
        T(a, b, col, lw, [m[0] + n[0] * bulge, m[1] + n[1] * bulge], true);
        T(a, b, col, lw, [m[0] - n[0] * bulge, m[1] - n[1] * bulge], true);
        hole(a);
      }
      var e = at(P, P.L), ne = normalAt(P, P.L);
      T([e[0] - ne[0] * ww * .6, e[1] - ne[1] * ww * .6], [e[0] + ne[0] * ww * .6, e[1] + ne[1] * ww * .6], col, ww * .5);  // the tack
    },
    running: function (P, col, ww) {
      var s = 0, guard = 0;
      while (s < P.L && guard++ < 3000) {
        var len = base * (1 + jit(cfg.jitter)), e = Math.min(P.L, s + len);
        T(at(P, s), at(P, e), col, ww);
        s = e + len * .45;
      }
    }
  };
  var outline = function (P, col, ww) { OUT[cfg.outline](P, col, ww || w); };

  /* ---- fills ---- */
  function shape(polys) {
    var all = [].concat.apply([], polys), n = all.length, cx = 0, cy = 0, xx = 0, yy = 0, xy = 0;
    all.forEach(function (p) { cx += p[0]; cy += p[1]; }); cx /= n; cy /= n;
    all.forEach(function (p) { var dx = p[0] - cx, dy = p[1] - cy; xx += dx * dx; yy += dy * dy; xy += dx * dy; });
    var phi = .5 * Math.atan2(2 * xy, xx - yy);
    return { all: all, cx: cx, cy: cy, phi: phi };
  }
  /* stitch lines across a shape, turning with it (rule 5) */
  function acrossLines(polys, L) {
    var S = shape(polys), ax = [Math.cos(S.phi), Math.sin(S.phi)], pp = [-ax[1], ax[0]];
    var us = S.all.map(function (p) { return (p[0] - S.cx) * ax[0] + (p[1] - S.cy) * ax[1]; });
    var vs = S.all.map(function (p) { return Math.abs((p[0] - S.cx) * pp[0] + (p[1] - S.cy) * pp[1]); });
    var umin = Math.min.apply(null, us), umax = Math.max.apply(null, us), vmax = Math.max.apply(null, vs);
    var slant = (L.sl != null ? L.sl : cfg.slant) * Math.PI / 180, sp = w * .86;
    var extra = vmax * Math.abs(Math.tan(Math.min(slant, 1.3))) + sp, lines = [];
    for (var u = umin - extra; u <= umax + extra; u += sp / Math.max(.25, Math.cos(slant))) {
      var t = (u - umin) / ((umax - umin) || 1), ang = S.phi + Math.PI / 2 - slant + cfg.bend * (t - .5) * .9;
      var d = [Math.cos(ang), Math.sin(ang)], o = [S.cx + ax[0] * u, S.cy + ax[1] * u], ts = hits(polys, o, d);
      for (var k = 0; k + 1 < ts.length; k += 2)
        lines.push([[o[0] + d[0] * ts[k], o[1] + d[1] * ts[k]], [o[0] + d[0] * ts[k + 1], o[1] + d[1] * ts[k + 1]]]);
    }
    return lines;
  }
  /* stitch lines from the edge into the centre, for stars */
  function radialLines(polys) {
    var S = shape(polys), lines = [];
    polys.forEach(function (pts) {
      var P = poly(pts);
      for (var s = 0; s < P.L; s += w * .86) {
        var e = at(P, s), f = .78 + rnd() * .22;
        lines.push([e, [e[0] + (S.cx - e[0]) * f, e[1] + (S.cy - e[1]) * f]]);
      }
    });
    return lines;
  }
  var ramp = function (c) { return [mix(c, '#ffffff', .4), mix(c, '#ffffff', .2), c, mix(c, '#000000', .17), mix(c, '#000000', .3)]; };
  function satin(polys, L, col) {
    polys.forEach(function (pts) { OUT.split(poly(pts), mix(col, '#000000', .14), w * .85); });   // the padding under the edge
    var lines = L.dir === 'radial' ? radialLines(polys) : acrossLines(polys, L), maxLen = 10 * PXMM;
    lines.forEach(function (ln, i) {
      var a = ln[0], b = ln[1], dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy) || 1, ux = dx / len, uy = dy / len, ex = w * .2;
      a = [a[0] - ux * ex, a[1] - uy * ex]; b = [b[0] + ux * ex, b[1] + uy * ex]; len += ex * 2;
      var n = Math.ceil(len / maxLen), cuts = [0];
      for (var k = 1; k < n; k++) cuts.push(len * (k + (i % 2 ? .3 : -.3)) / n);
      cuts.push(len);
      for (var k2 = 0; k2 + 1 < cuts.length; k2++) T([a[0] + ux * cuts[k2], a[1] + uy * cuts[k2]], [a[0] + ux * cuts[k2 + 1], a[1] + uy * cuts[k2 + 1]], col, w);
    });
  }
  function longshort(polys, L, col) {
    var lines = L.dir === 'radial' ? radialLines(polys) : acrossLines(polys, L), Ls = base * 2.2, sh = ramp(col);
    var S = shape(polys), ld = [Math.cos(LIGHT + Math.PI), Math.sin(LIGHT + Math.PI)];
    var proj = S.all.map(function (p) { return -(p[0] * ld[0] + p[1] * ld[1]); }), pmin = Math.min.apply(null, proj), pmax = Math.max.apply(null, proj);
    lines.forEach(function (ln, i) {
      var a = ln[0], b = ln[1], dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy) || 1, ux = dx / len, uy = dy / len;
      var s = 0, cur = (i % 2 ? Ls * .66 : Ls) * (1 + jit(cfg.jitter)), guard = 0;
      while (s < len - .5 && guard++ < 50) {
        var e = Math.min(len, s + cur); if (len - e < Ls * .3) e = len;
        var s0 = s > 0 ? s - Ls * .16 : -w * .15, m = (s0 + e) / 2, mx = a[0] + ux * m, my = a[1] + uy * m;
        var t = (-(mx * ld[0] + my * ld[1]) - pmin) / ((pmax - pmin) || 1);
        var idx = Math.round(((t - .5) * cfg.shading + .5) * 4 + (rnd() - .5) * 1.2 * cfg.shading);
        T([a[0] + ux * s0, a[1] + uy * s0], [a[0] + ux * e, a[1] + uy * e], sh[Math.max(0, Math.min(4, idx))], w);
        s = e; cur = Ls * (1 + jit(cfg.jitter));
      }
    });
  }
  function seed(polys, L, col) {
    polys.forEach(function (pts) { OUT.split(poly(pts), col, w * .85); });
    var xs = [], ys = [];
    polys.forEach(function (pts) { pts.forEach(function (p) { xs.push(p[0]); ys.push(p[1]); }); });
    var x0 = Math.min.apply(null, xs), x1 = Math.max.apply(null, xs), y0 = Math.min.apply(null, ys), y1 = Math.max.apply(null, ys);
    var md = PXMM * (1 + (1 - cfg.seedDensity) * 3), got = [], tries = Math.ceil((x1 - x0) * (y1 - y0) / (md * md) * 6);
    for (var i = 0; i < tries; i++) {
      var x = x0 + rnd() * (x1 - x0), y = y0 + rnd() * (y1 - y0);
      if (!inside(polys, x, y) || got.some(function (g) { return Math.hypot(g[0] - x, g[1] - y) < md; })) continue;
      got.push([x, y]);
      var ang = rnd() * Math.PI, sl = PXMM * 1.4 / 2, dx = Math.cos(ang) * sl, dy = Math.sin(ang) * sl, ox = -Math.sin(ang) * w * .55, oy = Math.cos(ang) * w * .55;
      T([x - dx + ox, y - dy + oy], [x + dx + ox, y + dy + oy], col, w * .9);
      T([x - dx - ox, y - dy - oy], [x + dx - ox, y + dy - oy], col, w * .9);
    }
  }
  /* a band (code brackets, the needle): satin across it, or two rows of the outline stitch */
  function band(P, bw, col) {
    if (cfg.fill === 'satin' || cfg.fill === 'longshort') {
      var sl = 18 * Math.PI / 180, step = w * .86 / Math.cos(sl);
      for (var s = 0; s <= P.L; s += step) {
        var p = at(P, s), n = normalAt(P, s), t = [n[1], -n[0]];
        var d = [n[0] * Math.cos(sl) + t[0] * Math.sin(sl), n[1] * Math.cos(sl) + t[1] * Math.sin(sl)], h = bw / 2 + w * .3;
        T([p[0] - d[0] * h, p[1] - d[1] * h], [p[0] + d[0] * h, p[1] + d[1] * h], col, w * .9);
      }
    } else if (bw < w * 3) outline(P, col);
    else { outline(offsetPoly(P, -bw * .22), col); outline(offsetPoly(P, bw * .22), col); }
  }
  function knot(c, r, col) { R.knots.push({ p: c, r: r, col: col }); hole([c[0] + r * .7, c[1] + r * .2], w * .28); }

  /* ---- composition (rule 9: a few subjects, off the face) ---- */
  var ids = cfg.motifs.filter(function (id) { return MOTIFS.some(function (m) { return m.id === id; }); }).slice(0, SLOTS.length);
  var slots = SLOTS.slice(0, ids.length);
  for (var i = slots.length - 1; i > 0; i--) { var j = Math.floor(rnd() * (i + 1)), tmp = slots[i]; slots[i] = slots[j]; slots[j] = tmp; }
  var traced = [];
  ids.forEach(function (id, mi) {
    var m = MOTIFS.filter(function (x) { return x.id === id; })[0], sl = slots[mi];
    var k = 190 * cfg.size * sl.s / 100, rot = jit(14 * cfg.place) * Math.PI / 180, co = Math.cos(rot), si = Math.sin(rot);
    var cx = sl.x + jit(28 * cfg.place), cy = sl.y + jit(28 * cfg.place);
    var tf = function (p) { var x = p[0] - 50, y = p[1] - 50; return [cx + (co * x - si * y) * k, cy + (si * x + co * y) * k]; };
    m.layers.forEach(function (L) {
      var subs = sample(L.d).map(function (sp) { return { P: poly(sp.pts.map(tf)), closed: sp.closed, small: sp.small, pts: sp.pts.map(tf) }; });
      subs.forEach(function (s) { traced.push(s.P); });
      var col = colour(L.c), ocol = L.o && L.o !== 'none' ? colour(L.o) : null;
      if (L.k === 'fill') {
        var polys = subs.map(function (s) { return s.pts; });
        if (cfg.fill === 'outline') { if (L.o !== 'none') subs.forEach(function (s) { outline(s.P, ocol || col); }); }
        else {
          if (cfg.fill === 'satin') satin(polys, L, col);
          else if (cfg.fill === 'longshort') longshort(polys, L, col);
          else seed(polys, L, col);
          if (ocol && cfg.fill !== 'satin') subs.forEach(function (s) { outline(s.P, mix(ocol, col, .35), w * .62); });
        }
      } else if (L.k === 'bold') subs.forEach(function (s) { band(s.P, L.bw * k, col); });
      else subs.forEach(function (s) {
        if (s.small && cfg.knots) {
          var xs = s.pts.map(function (p) { return p[0]; }), rad = (Math.max.apply(null, xs) - Math.min.apply(null, xs)) / 2;
          knot(at(s.P, 0).map(function (v, ix) { return s.pts.reduce(function (acc, p) { return acc + p[ix]; }, 0) / s.pts.length; }), Math.max(w * 1.3, rad * .9), col);
        } else outline(s.P, col, L.thin ? w * .8 : w);
      });
    });
  });

  /* ---- evidence of the hand (rule 7) ---- */
  for (var h = 0; h < cfg.stray && traced.length; h++) {
    var P = traced[Math.floor(rnd() * traced.length)], s = rnd() * P.L, p = at(P, s), n = normalAt(P, s), o = (rnd() < .5 ? -1 : 1) * w * (2 + rnd() * 3);
    hole([p[0] + n[0] * o, p[1] + n[1] * o]);
  }
  for (var t = 0; t < cfg.tails && traced.length; t++) {
    var P2 = traced[Math.floor(rnd() * traced.length)], a = at(P2, rnd() * P2.L);
    var b = [a[0] + jit(22), a[1] + 34 + rnd() * 40], c2 = [(a[0] + b[0]) / 2 + jit(26), (a[1] + b[1]) / 2 - 6];
    R.threads.push({ a: a, b: b, c: c2, col: R.threads.length ? R.threads[Math.floor(rnd() * R.threads.length)].col : '#777777', w: w, tail: true });
  }
  return R;
}

/* ---------- paint: stitches -> pixels ---------- */
function geom(th) {
  var a = th.a, b = th.b, c = th.c, n = 8, pts = [], tans = [];
  for (var i = 0; i <= n; i++) {
    var t = i / n, p, d;
    if (c) {
      p = [(1 - t) * (1 - t) * a[0] + 2 * (1 - t) * t * c[0] + t * t * b[0], (1 - t) * (1 - t) * a[1] + 2 * (1 - t) * t * c[1] + t * t * b[1]];
      d = [2 * (1 - t) * (c[0] - a[0]) + 2 * t * (b[0] - c[0]), 2 * (1 - t) * (c[1] - a[1]) + 2 * t * (b[1] - c[1])];
    } else { p = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; d = [b[0] - a[0], b[1] - a[1]]; }
    var l = Math.hypot(d[0], d[1]) || 1; pts.push(p); tans.push([d[0] / l, d[1] / l]);
  }
  var L = [], R = [], wid = [];
  for (var j = 0; j <= n; j++) {
    var tt = j / n, ww = th.tail ? th.w * (1 - tt * .35) : th.w * (.5 + .5 * Math.pow(Math.sin(Math.PI * tt), .6)), nn = [-tans[j][1], tans[j][0]];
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

function render(config, canvas, img) {
  var cfg = Object.assign({}, DEFAULTS, config);
  var SC = canvas.width / W, ctx = canvas.getContext('2d');
  var R = build(cfg), drnd = mulberry32((cfg.seed ^ 0x9E3779B9) >>> 0);
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(SC, 0, 0, SC, 0, 0);
  if (img) ctx.drawImage(img, 0, 0, W, H);
  var G = R.threads.map(geom);

  /* pricked holes, with a little paper burr */
  var seen = {};
  R.holes.forEach(function (h) {
    var key = Math.round(h[0] / 1.6) + ',' + Math.round(h[1] / 1.6); if (seen[key]) return; seen[key] = 1;
    ctx.fillStyle = 'rgba(255,255,255,' + (.35 * cfg.holes) + ')'; ctx.beginPath(); ctx.arc(h[0] + .45, h[1] + .5, h[2] * 1.05, 0, 7); ctx.fill();
    ctx.fillStyle = 'rgba(28,20,12,' + (.62 * cfg.holes) + ')'; ctx.beginPath(); ctx.arc(h[0], h[1], h[2], 0, 7); ctx.fill();
  });

  /* thread casts a shadow on the print (rule 6) */
  if (cfg.shadow > 0) {
    var off = document.createElement('canvas'); off.width = canvas.width; off.height = canvas.height;
    var o = off.getContext('2d'); o.setTransform(SC, 0, 0, SC, 0, 0); o.fillStyle = '#000';
    G.forEach(function (g) { outlinePath(o, g); o.fill(); });
    R.knots.forEach(function (k) { o.beginPath(); o.arc(k.p[0], k.p[1], k.r, 0, 7); o.fill(); });
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = .55 * cfg.shadow; ctx.filter = 'blur(' + ((.5 + cfg.shadow * 1.3) * SC) + 'px)';
    var dx = (.4 + cfg.shadow * .8) * SC; ctx.drawImage(off, dx * .7, dx); ctx.restore();
  }

  /* each stitch: tapered floss, its strands, the twist, the sheen (rules 3, 4) */
  G.forEach(function (g, i) {
    var th = R.threads[i], ang = Math.atan2(th.b[1] - th.a[1], th.b[0] - th.a[0]);
    var f = Math.cos(2 * (ang - LIGHT)), col = f > 0 ? mix(th.col, '#ffffff', cfg.sheen * .2 * f) : mix(th.col, '#000000', cfg.sheen * .14 * -f);
    var dark = mix(col, '#000000', .35), lite = mix(col, '#ffffff', .5), n = Math.max(1, Math.round(cfg.strands)), last = g.pts.length - 1;
    outlinePath(ctx, g); ctx.fillStyle = mix(col, '#000000', .24); ctx.fill();   /* the thread's shaded flanks */
    if (g.len < th.w * .9) return;
    ctx.beginPath();                                                               /* its rounded crown */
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
    if (n > 1) {   /* the gaps between strands */
      ctx.beginPath();
      for (var k = 1; k < n; k++) strand(k / n - .5, .05);
      ctx.lineWidth = Math.max(.3, th.w / n * .22); ctx.strokeStyle = rgba(dark, .32); ctx.stroke();
    }
    ctx.beginPath();  /* a soft highlight along each strand */
    for (var k2 = 0; k2 < n; k2++) strand((k2 + .38) / n - .5, .05);
    ctx.lineWidth = Math.max(.3, th.w / n * .34); ctx.strokeStyle = rgba(lite, .16 + .5 * cfg.sheen * (f + 1) / 2); ctx.stroke();
    if (g.len > th.w * 2) {  /* the twist of the floss */
      ctx.beginPath();
      var step = th.w * 1.15, tx = (th.b[0] - th.a[0]) / g.len, ty = (th.b[1] - th.a[1]) / g.len, nx = -ty, ny = tx;
      for (var s = step * .6; s < g.len - step * .4; s += step) {
        var t2 = s / g.len, pi = Math.min(last, Math.round(t2 * last)), p = g.pts[pi], hw = g.wid[pi] * .42;
        ctx.moveTo(p[0] + nx * hw - tx * hw * .7, p[1] + ny * hw - ty * hw * .7); ctx.lineTo(p[0] - nx * hw + tx * hw * .7, p[1] - ny * hw + ty * hw * .7);
      }
      ctx.lineWidth = .45; ctx.strokeStyle = rgba(dark, .14); ctx.stroke();
    }
    if (cfg.fuzz > 0) {  /* wool: stray fibres */
      var hairs = Math.round(cfg.fuzz * g.len / 2.2);
      ctx.beginPath();
      for (var hh = 0; hh < hairs; hh++) {
        var pi2 = Math.floor(drnd() * (last + 1)), side = drnd() < .5 ? g.L : g.R, q = side[pi2], a2 = drnd() * 6.28, hl = th.w * (.25 + drnd() * .6);
        ctx.moveTo(q[0], q[1]); ctx.lineTo(q[0] + Math.cos(a2) * hl, q[1] + Math.sin(a2) * hl);
      }
      ctx.lineWidth = .4; ctx.strokeStyle = rgba(col, .55); ctx.stroke();
    }
  });

  /* French knots: a raised wrap with a spiral of light */
  R.knots.forEach(function (k) {
    var gr = ctx.createRadialGradient(k.p[0] - k.r * .35, k.p[1] - k.r * .4, k.r * .1, k.p[0], k.p[1], k.r);
    gr.addColorStop(0, mix(k.col, '#ffffff', .25 + cfg.sheen * .25)); gr.addColorStop(.6, k.col); gr.addColorStop(1, mix(k.col, '#000000', .3));
    ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(k.p[0], k.p[1], k.r, 0, 7); ctx.fill();
    for (var i = 0; i < 3; i++) {
      var a0 = i * 2.1 + drnd() * .6;
      ctx.beginPath(); ctx.arc(k.p[0], k.p[1], k.r * (.38 + i * .2), a0, a0 + 2.3);
      ctx.lineWidth = k.r * .16; ctx.strokeStyle = rgba(mix(k.col, '#000000', .35), .35); ctx.stroke();
    }
  });
  return { stitches: R.threads.length, knots: R.knots.length };
}

window.Stitch = { render: render, DEFAULTS: DEFAULTS, MODES: MODES, MOTIFS: MOTIFS, W: W, H: H };
})();
