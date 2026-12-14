/* "I am ..." embroidery, after Yumiko Higuchi: the embroidery is the photo's border.

   IAM.render({ word, seed, motif? }, canvas, img) is a pure function of its
   config: every random choice comes from a PRNG seeded with config.seed.
   The canvas is the photo with a margin; the stitches run along the photo's edge,
   on the page around it and a little over the photo.

   Rules (kept by Saehui, Dec 2026), as they now apply:
   - subtle: small pieces along the edge, never a big object, never over the face
   - a second motif, if any, is a scatter of small loose pieces
   - each material gets its own stitch: padded satin, French knots, couching, stem
   - 3-5 colours per word, from her series (kitchen, Tanabata, garden)
   - no two pieces alike; they gather at two corners and thin out between
   - the border does not always close: along the bottom, an L, two corners, or all round
   Worked by hand, not by machine:
   - no two stitches alike: length, angle and tension vary; satin drifts a few degrees across a shape
   - edges are never clean: stitches land just short of or past the line, and the line itself wanders
   - one stitch spans the shape; a long one splits at an uneven point, never in a regular brick pattern
   - colour lives in the thread, not a gradient; cotton has a soft sheen, strands part, fibres lift
   - the hand's wobble draws from its own random stream, so it never moves where things are placed
   Words: Woman in STEM (code: braces, < /> on the top-right corner, punctuation, 0s and 1s), Cinephile (popcorn),
   foodie (edible mushrooms after her wreath, nested along the bottom), francophile
   (cornflowers, daisies, poppies: blue, white, red, no flag), fitness instructor (a jump rope).
*/
(function () {
'use strict';

var PXMM = 7, TAU = Math.PI * 2, LIGHT = -Math.PI / 4, LT = [-Math.SQRT1_2, -Math.SQRT1_2];
var W = 1240, H = 1480, PH = [140, 140, 1100, 1340], CLIP = [0, 0, W, H];   // the photo, with room around it for the border
/* colours read off her series: the cocktail and everyday-life kitchen pieces, Tanabata, the garden work */
var C = { cream: '#F1ECE1', lemon: '#E3C24A', orange: '#DD7A2E', lime: '#9DB948', cherry: '#C0392F', cobalt: '#3A55A4', mint: '#3E8C80',
          leaf: '#2F7A4C', leaf2: '#4E8A5B', navy: '#232F5C', ink: '#24201C', caramel: '#B57A3C', silver: '#9EA3A6', wood: '#B08A5E', stem: '#8A6A4C' };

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

/* ---------- geometry ---------- */
var add = function (a, b) { return [a[0] + b[0], a[1] + b[1]]; };
var sub = function (a, b) { return [a[0] - b[0], a[1] - b[1]]; };
var mul = function (a, k) { return [a[0] * k, a[1] * k]; };
var dot = function (a, b) { return a[0] * b[0] + a[1] * b[1]; };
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
function chain(segs, n) {   /* consecutive cubic segments [p0,p1,p2,p3], each starting where the last ended */
  var out = [];
  segs.forEach(function (s, i) { var b = bez(s[0], s[1], s[2], s[3], n || 30); out = out.concat(i ? b.slice(1) : b); });
  return out;
}
function ellipse(c, rx, ry, a, n) {
  var out = [], co = Math.cos(a), si = Math.sin(a);
  for (var i = 0; i <= n; i++) { var t = i / n * TAU, x = Math.cos(t) * rx, y = Math.sin(t) * ry; out.push([c[0] + x * co - y * si, c[1] + x * si + y * co]); }
  return out;
}
function teardrop(c, a, L, Wd) {   /* round at the back, pointed toward a */
  var out = [], d = dir(a), n = [-d[1], d[0]];
  for (var i = 0; i <= 24; i++) { var t = i / 24 * TAU, x = Math.cos(t), y = Math.sin(t) * (.3 + .7 * (1 - x) / 2); out.push(add(c, add(mul(d, x * L / 2), mul(n, y * Wd / 2)))); }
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
function tangentAt(P, s) { return unit(sub(at(P, Math.min(P.L, s + 1.2)), at(P, Math.max(0, s - 1.2)))); }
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
function inside(pg, p) {
  var c = false;
  for (var i = 0, j = pg.length - 1; i < pg.length; j = i++) {
    var a = pg[i], b = pg[j];
    if ((a[1] > p[1]) !== (b[1] > p[1]) && p[0] < (b[0] - a[0]) * (p[1] - a[1]) / (b[1] - a[1]) + a[0]) c = !c;
  }
  return c;
}
function edgeDist(pg, p) {
  var m = 1e9;
  for (var i = 0; i < pg.length - 1; i++) {
    var a = pg[i], ab = sub(pg[i + 1], a), t = Math.max(0, Math.min(1, dot(sub(p, a), ab) / (dot(ab, ab) || 1)));
    m = Math.min(m, len(sub(p, add(a, mul(ab, t)))));
  }
  return m;
}
function halfPlane(pg, o, n) {   /* the part of a polygon on the side n points to */
  var out = []; pg = closeUp(pg);
  for (var i = 0; i < pg.length - 1; i++) {
    var a = pg[i], b = pg[i + 1], da = dot(sub(a, o), n), db = dot(sub(b, o), n);
    if (da >= 0) out.push(a);
    if ((da >= 0) !== (db >= 0)) { var t = da / (da - db); out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); }
  }
  return out;
}
var inClip = function (p, m) { m = m || 0; return p[0] > CLIP[0] - m && p[0] < CLIP[2] + m && p[1] > CLIP[1] - m && p[1] < CLIP[3] + m; };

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

/* "ça va ?" in a stitched script, glyph units: x-height 43..58 */
var CAVA = {
  strokes: ['M18 44C14 39 6 41 6 49.5C6 57 13 59.5 19 55', 'M12 59C13.5 61.5 16.5 62 15.5 65C14.5 67.5 11 67.5 9.5 66',
            'M34 46C30 40.5 22 42 22 50C22 57.5 30 59 34 52', 'M34.5 43C34 48 34 54 35.5 58.5',
            'M45 43C48 48 51 54 53 58.5C55 54 58 48 61 43',
            'M78 46C74 40.5 66 42 66 50C66 57.5 74 59 78 52', 'M78.5 43C78 48 78 54 79.5 58.5',
            'M87 40C86.5 33.5 98.5 32.5 98 40C97.5 45 93 45.5 93 51'],
  dot: [93, 58], cx: 52, cy: 50.5
};

/* ---------- build: config -> stitches ---------- */
function build(cfg) {
  var rnd = mulberry32(cfg.seed >>> 0);
  var J = function (a) { return (rnd() * 2 - 1) * a; };
  /* a second stream for the hand: every wobble of a stitch draws from here, so how a piece is stitched
     never changes where things are placed (and saved seeds keep their compositions) */
  var hrnd = mulberry32((cfg.seed ^ 0x5BD1E995) >>> 0);
  var HJ = function (a) { return (hrnd() * 2 - 1) * a; };
  var pick = function (arr) { return arr[Math.floor(rnd() * arr.length)]; };
  var w = PXMM * .25 * Math.pow(2, .65);   // two strands of floss
  var R = { threads: [], knots: [], holes: [], w: w };
  var flip = rnd() < .5;                    // the whole piece can sit on either side of the face
  var F = function (p) { return flip ? [W - p[0], p[1]] : p; };
  var FA = function (a) { return flip ? Math.PI - a : a; };

  function hole(p, r) { R.holes.push([p[0], p[1], r || w * .3]); }
  function T(a, b, col, ww, ctrl, noHoles) {
    if (!ctrl) {
      var l = len(sub(b, a)), sl = .07 * l * HJ(1);
      ctrl = [(a[0] + b[0]) / 2 - (b[1] - a[1]) / (l || 1) * sl * .4, (a[1] + b[1]) / 2 + (b[0] - a[0]) / (l || 1) * sl * .4];
    }
    R.threads.push({ a: a, b: b, c: ctrl, col: mix(col, hrnd() < .5 ? '#000000' : '#ffffff', hrnd() * .08), w: ww || w });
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
  function stem(pts, col, ww, stepMM) {
    ww = ww || w; var Pl = poly(pts), h = holesAlong(Pl, (stepMM || 2.2) * PXMM / 2), o = ww * .3;
    if (h.length < 3) { T(pts[0], pts[pts.length - 1], col, ww); return; }
    for (var i = 0; i + 2 < h.length; i++) {
      var a = at(Pl, h[i]), b = at(Pl, h[i + 2]), ta = tangentAt(Pl, h[i]), tb = tangentAt(Pl, h[i + 2]);
      T([a[0] + ta[1] * o, a[1] - ta[0] * o], [b[0] - tb[1] * o, b[1] + tb[0] * o], col, ww * .95);
    }
    T(at(Pl, h[h.length - 2]), at(Pl, h[h.length - 1]), col, ww * .9);
  }
  /* padded satin: light from the top left, a shade darker toward the bottom right */
  function pad(pg, col, amt) {
    var c = centroid(pg), r = 1;
    pg.forEach(function (p) { r = Math.max(r, len(sub(p, c))); });
    return function (m) {
      var t = Math.max(-1, Math.min(1, dot(sub(m, c), LT) / r)) * .55 + HJ(.3);
      return t > 0 ? mix(col, '#ffffff', amt * t) : mix(col, '#000000', amt * .8 * -t);
    };
  }
  /* an outline traced by hand onto linen: it wanders a little, never a clean vector edge */
  function wobble(pg) {
    var c = centroid(pg), p1 = hrnd() * TAU, p2 = hrnd() * TAU, k1 = 2 + Math.floor(hrnd() * 3), k2 = 5 + Math.floor(hrnd() * 4), amp = w * .45;
    return pg.map(function (p) {
      var v = sub(p, c), l = len(v) || 1, th = Math.atan2(v[1], v[0]), o = amp * (.6 * Math.sin(k1 * th + p1) + .4 * Math.sin(k2 * th + p2));
      return add(p, mul(v, o / l));
    });
  }
  /* satin by hand: the stitches drift a few degrees across the shape, sit a little closer or further apart
     (linen shows through here and there), land just short of or past the line, and vary with the tension.
     One stitch spans the shape; only a very long one is split, at an uneven point (long and short). */
  function satin(pg, a, col, shade) {
    pg = closeUp(wobble(pg));
    var d0 = dir(a), n = [-d0[1], d0[0]], c = centroid(pg);
    var vs = pg.map(function (p) { return (p[0] - c[0]) * n[0] + (p[1] - c[1]) * n[1]; });
    var vmin = Math.min.apply(null, vs), vmax = Math.max.apply(null, vs), span = (vmax - vmin) || 1, maxLen = 12 * PXMM;
    var ph = hrnd() * TAU, drift = .05 + hrnd() * .06;
    for (var v = vmin + w * .4; v < vmax; v += w * (.72 + hrnd() * .32)) {
      var d = dir(a + drift * Math.sin(ph + (v - vmin) / span * 4) + HJ(.03));
      var oo = add(c, mul(n, v)), ts = hits(pg, oo, d);
      for (var k = 0; k + 1 < ts.length; k += 2) {
        var e0 = HJ(w * .45), e1 = HJ(w * .45), A = add(oo, mul(d, ts[k] - w * .15 + e0)), l = ts[k + 1] - ts[k] + w * .3 - e0 + e1;
        if (l < w * .4) continue;
        var cuts = [0], pieces = Math.ceil(l / maxLen);
        for (var q = 1; q < pieces; q++) cuts.push(q / pieces + HJ(.22 / pieces));
        cuts.push(1);
        for (q = 0; q + 1 < cuts.length; q++) {
          var a0 = add(A, mul(d, l * cuts[q])), a1 = add(A, mul(d, l * cuts[q + 1]));
          if (!inClip(a0, 8) && !inClip(a1, 8)) continue;
          T(a0, a1, shade ? shade(mul(add(a0, a1), .5)) : col, w * (.88 + hrnd() * .24));
        }
      }
    }
  }
  function bandSatin(pts, hw, col, slant) {
    var Pl = poly(pts), sl0 = slant == null ? .3 : slant, step = w * .86 / Math.cos(sl0);
    for (var s = 0; s <= Pl.L; s += step * (.82 + hrnd() * .34)) {
      var sl = sl0 + HJ(.07), p = at(Pl, s), t = tangentAt(Pl, s), nn = [-t[1], t[0]], d = unit(add(mul(nn, Math.cos(sl)), mul(t, Math.sin(sl)))), h = (typeof hw === 'function' ? hw(s / Pl.L) : hw) + w * .2;
      var rag = w * .4 * Math.min(1, h / (w * 3));   /* thin bands wander less, or they fall apart */
      T(sub(p, mul(d, h + HJ(rag))), add(p, mul(d, h + HJ(rag))), typeof col === 'function' ? col(s / Pl.L) : col, w * (.88 + hrnd() * .24));
    }
  }
  function knot(p, r, col) { p = [p[0] + HJ(w * .15), p[1] + HJ(w * .15)]; R.knots.push({ p: p, r: (r || w * 1.15) * (.84 + hrnd() * .32), col: col }); hole(add(p, [w * .9, w * .2]), w * .26); }
  function daisy(c, a, l, col) {
    var tip = add(c, mul(dir(a), l)), mid = add(c, mul(dir(a), l * .58)), n = mul(dir(a + Math.PI / 2), l * .34);
    T(c, tip, col, w * .85, add(mid, n), true); T(c, tip, col, w * .85, sub(mid, n), true);
    hole(c); T(sub(tip, mul(dir(a), -w * .2)), add(tip, mul(dir(a), w * 1.1)), col, w * .7);
  }
  /* couching: two thick threads laid along a path, tacked down across at intervals */
  function couch(pts, col, tack, hw) {
    var Pl = poly(pts), seg = 16;
    [-.5, .5].forEach(function (side) {
      var off = function (s) { var t = tangentAt(Pl, s); return add(at(Pl, s), mul([-t[1], t[0]], side * hw)); };
      for (var s = 0; s < Pl.L; s += seg) { var e = Math.min(Pl.L, s + seg); T(off(s), off(e), col, hw * 1.25, off((s + e) / 2), s > 0 && e < Pl.L); }
    });
    for (var s2 = 6; s2 < Pl.L - 3; s2 += 11 + J(1.5)) {
      var p = at(Pl, s2), t = tangentAt(Pl, s2), n = [-t[1], t[0]], k = hw * 1.45;
      T(add(add(p, mul(n, k)), mul(t, -1.4)), add(sub(p, mul(n, k)), mul(t, 1.4)), tack, w * .72);
    }
  }
  /* leaves split down the vein, each half at its own angle so they catch light differently */
  function leaf(base, a, L, Wd, col, col2) {
    var d = dir(a), n = [-d[1], d[0]], up = [], lo = [], gap = w * .25;
    for (var i = 0; i <= 14; i++) {
      var t = i / 14, hw = Wd / 2 * Math.pow(Math.sin(Math.PI * Math.min(1, t * 1.05)), .75) * (1 - .12 * t), p = add(base, mul(d, L * t));
      up.push(add(p, mul(n, hw + gap))); lo.push(sub(p, mul(n, hw + gap)));
    }
    var axisUp = [], axisLo = [];
    for (var j = 14; j >= 0; j--) { var q = add(base, mul(d, L * j / 14)); axisUp.push(add(q, mul(n, gap))); axisLo.push(sub(q, mul(n, gap))); }
    satin(up.concat(axisUp), a + .75, col);
    satin(lo.concat(axisLo), a - .75, col2 || col);
  }
  /* place(): draw in local coordinates around (0,0); it scales, turns and mirrors */
  function place(ox, oy, s, rot) {
    var co = Math.cos(rot), si = Math.sin(rot);
    var p = function (x, y) { return F([ox + (x * co - y * si) * s, oy + (x * si + y * co) * s]); };
    p.s = s;
    p.a = function (a) { return FA(a + rot); };
    p.pts = function (arr) { return arr.map(function (q) { return p(q[0], q[1]); }); };
    p.path = function (d) { return p.pts(sample(d)); };
    return p;
  }
  function placeAbs(ox, oy, s, rot) {   /* the same, in screen coordinates: no mirroring */
    var co = Math.cos(rot), si = Math.sin(rot);
    var p = function (x, y) { return [ox + (x * co - y * si) * s, oy + (x * si + y * co) * s]; };
    p.s = s; p.a = function (a) { return a + rot; };
    p.pts = function (arr) { return arr.map(function (q) { return p(q[0], q[1]); }); };
    p.path = function (d) { return p.pts(sample(d)); };
    return p;
  }

  /* ---------- the border: a rounded rectangle along the photo's edge ---------- */
  var CEN = [(PH[0] + PH[2]) / 2, (PH[1] + PH[3]) / 2];
  function perim(off) {
    var r = 26, x0 = PH[0] - off, y0 = PH[1] - off, x1 = PH[2] + off, y1 = PH[3] + off;
    var d = 'M' + (x0 + r) + ' ' + y0 + 'H' + (x1 - r) + 'Q' + x1 + ' ' + y0 + ' ' + x1 + ' ' + (y0 + r) + 'V' + (y1 - r) + 'Q' + x1 + ' ' + y1 + ' ' + (x1 - r) + ' ' + y1 +
            'H' + (x0 + r) + 'Q' + x0 + ' ' + y1 + ' ' + x0 + ' ' + (y1 - r) + 'V' + (y0 + r) + 'Q' + x0 + ' ' + y0 + ' ' + (x0 + r) + ' ' + y0 + 'Z';
    return poly(sample(d).filter(function (q, i) { return i % 4 === 0; }).map(F));
  }
  var outward = function (p, t) { var n = [-t[1], t[0]]; return dot(n, sub(p, CEN)) < 0 ? mul(n, -1) : n; };

  /* how much of the frame is stitched: along the bottom, an L, two corners, or all the way round.
     cover(p) is 1 where the border runs and fades to 0 where it stops (rule 9: it thins out) */
  var COVERS = ['bottom', 'L', 'corners', 'full'];
  function makeCover(weights) {
    var r = rnd(), acc = 0, kind = 'full';
    for (var i = 0; i < 4; i++) { acc += weights[i]; if (r < acc) { kind = COVERS[i]; break; } }
    var side = rnd() < .5 ? PH[0] : PH[2], ck = Math.floor(rnd() * 2);
    var corners = ck ? [[PH[0], PH[1]], [PH[2], PH[3]]] : [[PH[2], PH[1]], [PH[0], PH[3]]];
    var bottom = function (p) { return Math.exp(-Math.max(0, PH[3] - 240 - p[1]) / 110); };
    var fn = {
      bottom: bottom,
      L: function (p) { var sd = Math.abs(p[0] - side) < 40 ? Math.exp(-Math.max(0, PH[1] + 260 - p[1]) / 140) : 0; return Math.max(bottom(p), sd); },
      corners: function (p) { var m = 0; corners.forEach(function (c) { m = Math.max(m, Math.exp(-Math.max(0, len(sub(p, c)) - 170) / 130)); }); return m; },
      full: function () { return 1; }
    }[kind];
    fn.kind = kind; return fn;
  }
  /* walk the border; fn returns the distance to the next piece */
  function walk(Pl, cover, fn) {
    var s = rnd() * 30, i = 0, start = s;
    while (s < Pl.L + start - 20) {
      var ss = s % Pl.L, p = at(Pl, ss), t = tangentAt(Pl, ss), wt = cover(p);
      if (wt < .06) { s += 24; continue; }
      s += fn(p, t, outward(p, t), wt, i++, ss);
    }
  }

  /* ================= pieces ================= */
  function kernel(c, sz) {
    var n = 3 + Math.floor(rnd() * 3), a0 = rnd() * TAU;
    var cols = [mix(C.cream, '#ffffff', .4), C.cream, mix(C.cream, C.lemon, .16), mix(C.cream, C.caramel, .22)];
    if (rnd() < .65) { var ha = a0 + Math.PI + J(.6); satin(teardrop(add(c, mul(dir(ha), sz * .26)), ha, sz * .34, sz * .24), ha + Math.PI / 2 + J(.3), C.caramel); }
    for (var i = 0; i < n; i++) {
      var a = a0 + i * TAU / n + J(.4), rr = sz * (.19 + rnd() * .12), pc = add(c, mul(dir(a), sz * (.15 + rnd() * .1)));
      var pg = ellipse(pc, rr, rr * (.7 + rnd() * .25), a + J(.5), 22);
      satin(pg, a + Math.PI / 2 + J(.6), null, pad(pg, pick(cols), .3));
    }
    var core = ellipse(c, sz * .16, sz * .14, rnd() * 3, 20);
    satin(core, rnd() * TAU, null, pad(core, cols[0], .2));
    for (var k = 0, kn = Math.floor(rnd() * 3); k < kn; k++) knot(add(c, mul(dir(rnd() * TAU), sz * (.1 + rnd() * .14))), w * (1 + rnd() * .3), pick(cols));
  }
  function unpopped(c, sz) { var a = rnd() * TAU; satin(teardrop(c, a, sz, sz * .66), a + Math.PI / 2, C.caramel); T(c, add(c, mul(dir(a), sz * .3)), mix(C.lemon, '#ffffff', .3), w * .7); }
  function disc(c, r, col, amt) { var pg = ellipse(c, r, r * (.94 + rnd() * .06), rnd() * 3, Math.max(16, Math.round(r * 2))); satin(pg, rnd() * TAU, null, pad(pg, col, amt == null ? .3 : amt)); }

  /* --- filled shapes: rows of stem stitch following the outline inward, like chain-stitch fills --- */
  /* her fill: satin split down the long axis, each half at its own angle, so the halves catch light differently */
  function fill(pg, col, inner) {
    pg = closeUp(pg);
    var c = centroid(pg), sxx = 0, syy = 0, sxy = 0;
    pg.forEach(function (p) { var dx = p[0] - c[0], dy = p[1] - c[1]; sxx += dx * dx; syy += dy * dy; sxy += dx * dy; });
    var ax = .5 * Math.atan2(2 * sxy, sxx - syy), n = [-Math.sin(ax), Math.cos(ax)];
    var A = halfPlane(pg, c, n), B = halfPlane(pg, c, mul(n, -1));
    if (A.length > 2) satin(A, ax + .72, null, pad(A, mix(col, inner || col, .4), .2));
    if (B.length > 2) satin(B, ax - .72, null, pad(B, mix(col, '#000000', .07), .2));
  }


  /* --- vegetables, after the reference: flat, each filled with rows that follow its shape --- */
  var V = { carrot: '#DC6A2E', coral: '#DB7E6C', pink: '#E39C90', green: '#7EB356', green2: '#4F9A5A', dark: '#2D6B44', purple: '#5A2E86', lilac: '#A98BCF', yellow: '#EAD24E', cream: '#EFE9DC', brown: '#8E5A2B' };
  function frond(p, base, tip, col) {
    var pts = p.pts(bez(base, [base[0], base[1] - 20], [tip[0] * .7, tip[1] * .7], tip, 16)), Pl = poly(pts);
    stem(pts, col, w);
    for (var s = Pl.L * .3, i = 0; s < Pl.L; s += 7, i++) { var q = at(Pl, s), a = ang(tangentAt(Pl, s)); daisy(q, a + (i % 2 ? .9 : -.9), 9 * p.s, col); }
  }
  var VEG = {
    carrot: function (p) {
      fill(p.path('M-14-40C-6-46 6-46 14-40C16 0 8 34 1 52C-1 54-3 52-4 50C-10 30-16 0-14-40Z'), V.carrot, mix(V.carrot, '#ffffff', .2));
      [[-16, -96], [2, -102], [18, -92]].forEach(function (t) { frond(p, [0, -44], t, V.dark); });
      [[-10, -10], [8, 8], [-6, 26]].forEach(function (q) { T(p(q[0], q[1]), p(q[0] + 8, q[1] + 2), mix(V.carrot, '#000000', .2), w * .8); });
    },
    turnip: function (p) {
      var bulb = sample('M0-34C22-34 34-16 32 4C30 22 16 34 0 36C-16 34-30 22-32 4C-34-16-22-34 0-34Z');
      fill(p.pts(bulb), V.cream);
      fill(p.pts(halfPlane(bulb, [0, 2], [.3, 1])), V.purple, mix(V.purple, V.lilac, .3));
      [[-4, 36, -8, 56], [2, 36, 6, 60], [0, 38, 0, 66]].forEach(function (l) { stem([p(l[0], l[1]), p(l[2], l[3])], V.green, w * .8); });
      leaf(p(-4, -34), p.a(-Math.PI / 2 - .5), 46 * p.s, 20 * p.s, V.green2, V.green); leaf(p(4, -34), p.a(-Math.PI / 2 + .4), 40 * p.s, 18 * p.s, V.green, V.green2);
    },
    peas: function (p) {
      fill(p.path('M-56 0C-34-18 34-18 58-4C34 14-34 16-56 0Z'), V.green, mix(V.green, '#ffffff', .15));
      for (var i = 0; i < 5; i++) disc(p(-30 + i * 14, -1), 6.5 * p.s, mix(V.green, '#ffffff', .3), .25);
      stem(p.pts(bez([58, -4], [66, -10], [70, -6], [74, -14], 8)), V.dark, w);
    },
    cucumber: function (p) {
      fill(p.path('M-12-50C2-56 14-46 12-32L10 34C8 52-8 54-12 38L-14-32C-16-42-16-48-12-50Z'), V.dark, V.green2);
      for (var i = 0; i < 9; i++) knot(p(-6 + (i % 3) * 7 + J(2), -36 + Math.floor(i / 3) * 24 + J(4)), w * 1.05, mix(V.cream, V.green, .25));
      stem([p(-2, -52), p(-8, -64), p(-2, -70)], V.green, w * .8);
    },
    eggplant: function (p) {
      fill(p.path('M-6-26C10-28 24-12 24 12C24 36 8 52-8 50C-24 48-28 32-24 12C-20-6-20-24-6-26Z'), V.purple, mix(V.purple, V.lilac, .35));
      satin(p.pts([[-16, -22], [-4, -38], [10, -24], [4, -14], [-6, -12]]), p.a(Math.PI / 2), null, pad(p.pts([[-16, -22], [-4, -38], [10, -24], [4, -14], [-6, -12]]), V.green2, .25));
      bandSatin(p.pts([[-4, -36], [-2, -52]]), 3 * p.s, V.dark, .2);
    },
    mushroom: function (p) {
      fill(p.path('M-38 6C-40-22-20-36 0-36C20-36 40-22 38 6C20 10-20 10-38 6Z'), V.pink, mix(V.pink, '#ffffff', .2));
      fill(p.path('M-12 6H12L14 40C8 44-8 44-14 40Z'), V.cream);
      for (var x = -26; x <= 26; x += 9) T(p(x * .5, 8), p(x, 4), mix(V.pink, '#000000', .15), w * .7);
    },
    tomato: function (p) {
      fill(p.path('M0-32C20-34 36-20 36 0C36 22 20 34 0 34C-20 34-36 22-36 0C-36-20-20-34 0-32Z'), V.coral, mix(V.coral, '#ffffff', .15));
      for (var i = 0; i < 5; i++) { var a = -Math.PI / 2 + i * TAU / 5, d = dir(a); satin(p.pts([[0, -18], [d[0] * 14 - d[1] * 4, -18 + d[1] * 14 + d[0] * 4], [d[0] * 20, -18 + d[1] * 20], [d[0] * 14 + d[1] * 4, -18 + d[1] * 14 - d[0] * 4]]), p.a(a + Math.PI / 2), V.dark); }
      knot(p(0, -18), w * 1.3, V.dark);
    },
    lemon: function (p) {
      fill(p.path('M-38 0C-34-20-16-28 4-28C22-28 34-16 40 0C34 16 22 26 4 26C-16 26-34 18-38 0Z'), V.yellow, mix(V.yellow, '#ffffff', .2));
      leaf(p(-36, -2), p.a(Math.PI + .5), 34 * p.s, 16 * p.s, V.green2, V.dark);
      for (var i = 0; i < 6; i++) knot(p(-6 + J(16), J(10)), w * .9, mix(V.purple, V.brown, .5));
    },
    onion: function (p) {
      fill(p.path('M0-42C4-32 30-26 32 4C32 26 16 36 0 36C-16 36-32 26-32 4C-30-26-4-32 0-42Z'), V.lilac, mix(V.lilac, '#ffffff', .15));
      [-18, -8, 2, 12, 22].forEach(function (x) { stem(p.pts(bez([x * .2, -36], [x * 1.1, -20], [x * 1.1, 20], [x * .4, 34], 14)), V.purple, w * .9); });
      for (var r = -10; r <= 10; r += 5) T(p(r * .4, 36), p(r, 46), V.brown, w * .7);
    },
    pepper: function (p) {
      fill(p.path('M-30-20C-30-34-14-36 0-30C14-36 30-34 30-20C32 0 30 24 20 34C10 40-10 40-20 34C-30 24-32 0-30-20Z'), V.green, mix(V.green, '#ffffff', .18));
      [-12, 12].forEach(function (x) { stem(p.pts(bez([x, -26], [x * 1.2, -6], [x * 1.1, 18], [x * .8, 32], 12)), mix(V.green, '#000000', .18), w * .9); });
      bandSatin(p.pts(bez([0, -30], [0, -40], [4, -44], [10, -46], 8)), 3 * p.s, V.dark, .2);
    }
  };

  /* --- mushrooms, read off her wreath:
     one colour per part, each part satin-stitched in a single direction (no split, no two-tone);
     caps stitched up and down with a slight slant, stems stitched across;
     a gill band in a muted colour under the cap; spots are big French knots, evenly spread;
     chunky simple shapes, fat off-white stems. --- */
  var MC = { red: '#B8392B', orange: '#C9573A', cream: '#ECE6D8', gill: '#B39878', choc: '#4A2B23', dark: '#3A2520', tan: '#B5874F', rust: '#7E3426', yellow: '#DDBE50', cap: '#8E7868', grey: '#9A8C80' };
  function inPg(pg, x, y) {
    var c = false;
    for (var i = 0, j = pg.length - 1; i < pg.length; j = i++) { var a = pg[i], b = pg[j]; if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) c = !c; }
    return c;
  }
  function dots(p, d, n, col, rr, gap) {   /* French knots spread evenly inside a cap, clear of the edge */
    var pg = sample(d), xs = pg.map(function (q) { return q[0]; }), ys = pg.map(function (q) { return q[1]; }), got = [], m = 6;
    var x0 = Math.min.apply(null, xs), x1 = Math.max.apply(null, xs), y0 = Math.min.apply(null, ys), y1 = Math.max.apply(null, ys);
    for (var t = 0; t < n * 60 && got.length < n; t++) {
      var x = x0 + rnd() * (x1 - x0), y = y0 + rnd() * (y1 - y0);
      if (!inPg(pg, x, y) || !inPg(pg, x - m, y) || !inPg(pg, x + m, y) || !inPg(pg, x, y - m) || !inPg(pg, x, y + m)) continue;
      if (got.some(function (q) { return Math.hypot(q[0] - x, q[1] - y) < (gap || 13); })) continue;
      got.push([x, y]); knot(p(x, y), (rr || 1.5) * w, col);
    }
  }
  function solid(p, d, col, a) { var pg = p.path(d); satin(pg, p.a(a), null, pad(pg, col, .12)); }   /* one colour, one direction */
  var CAP = Math.PI / 2 + .22, STALK = .06;
  function gillBand(p, d, col, rim, to) {
    solid(p, d, col, Math.PI / 2);
    if (rim) rim.forEach(function (x) { T(p(x[0], x[1]), p(to[0] + x[0] * .2, to[1]), mix(col, '#000000', .22), w * .65); });
  }
  function flecks(p, d, n, col) {   /* short pale straight stitches, like the cracks on a shiitake cap */
    var pg = sample(d), xs = pg.map(function (q) { return q[0]; }), ys = pg.map(function (q) { return q[1]; }), got = [], m = 7;
    var x0 = Math.min.apply(null, xs), x1 = Math.max.apply(null, xs), y0 = Math.min.apply(null, ys), y1 = Math.max.apply(null, ys), cx = (x0 + x1) / 2;
    for (var t = 0; t < n * 60 && got.length < n; t++) {
      var x = x0 + rnd() * (x1 - x0), y = y0 + rnd() * (y1 - y0);
      if (!inPg(pg, x - m, y) || !inPg(pg, x + m, y) || !inPg(pg, x, y - m) || !inPg(pg, x, y + m)) continue;
      if (got.some(function (q) { return Math.hypot(q[0] - x, q[1] - y) < 13; })) continue;
      got.push([x, y]);
      var a = Math.atan2(y - y1 - 10, x - cx) + J(.3), d2 = dir(a);
      T(p(x - d2[0] * 3.5, y - d2[1] * 3.5), p(x + d2[0] * 3.5, y + d2[1] * 3.5), col, w * .8);
    }
  }
  function cluster(p, n, spread, L0, L1, hw, capR, capCol) {   /* stems from one base, a cap on each */
    var tips = [];
    for (var i = 0; i < n; i++) {
      var a = -Math.PI / 2 + (i - (n - 1) / 2) * spread + J(.05), L = L0 + rnd() * (L1 - L0), b = [J(4), 46], tip = add(b, mul(dir(a), L));
      bandSatin(p.pts(bez(b, add(b, mul(dir(a), L * .4)), add(tip, [0, L * .25]), tip, 10)), hw * p.s, MC.cream, .15);
      tips.push(tip);
    }
    tips.forEach(function (t) {
      var r = capR * (.85 + rnd() * .3), pts = [];
      for (var i = 0; i <= 16; i++) { var a = Math.PI + i / 16 * Math.PI; pts.push(p(t[0] + r * Math.cos(a), t[1] + 2 + r * .8 * Math.sin(a))); }
      pts.push(p(t[0] + r * .9, t[1] + 4), p(t[0] - r * .9, t[1] + 4));
      satin(pts, p.a(CAP), null, pad(pts, capCol, .12));
    });
  }
  var MUSH = {   /* the ones people cook with */
    porcini: function (p) {   /* brown bun cap, fat bulbous stem */
      solid(p, 'M-14 4C-18 20-25 36-23 50C-18 61 18 61 23 50C25 36 18 20 14 4Z', mix(MC.cream, MC.tan, .18), STALK);
      solid(p, 'M-40 4C-22 11 22 11 40 4C30 14-30 14-40 4Z', '#D8C27E', Math.PI / 2);
      solid(p, 'M-44 4C-46-22-26-40 0-40C26-40 46-22 44 4C28 10-28 10-44 4Z', '#7A4A2C', CAP);
    },
    shiitake: function (p) {   /* dark cap with pale cracks, cream gills */
      solid(p, 'M-9 4C-10 16-11 26-12 38C-4 41 4 41 12 38C11 26 10 16 9 4Z', mix(MC.cream, MC.tan, .15), STALK);
      gillBand(p, 'M-44 0C-24 7 24 7 44 0C32 13-32 13-44 0Z', MC.cream, [[-36, 2], [-24, 5], [-12, 6], [0, 7], [12, 6], [24, 5], [36, 2]], [0, 11]);
      var cap = 'M-48 0C-48-20-26-33 0-33C26-33 48-20 48 0C30 5-30 5-48 0Z';
      solid(p, cap, '#5A3524', CAP);
      flecks(p, cap, 9, mix(MC.cream, '#5A3524', .15));
    },
    chanterelle: function (p) {   /* golden funnel, ridges running down the stem */
      var body = 'M-40-28C-28-36-10-32 0-35C12-38 30-36 42-27C34-16 16-2 10 10L9 46C3 49-3 49-9 46L-10 10C-16-2-34-16-40-28Z';
      solid(p, body, '#E2A445', Math.PI / 2);
      [[-32, -27], [-20, -29], [-8, -30], [4, -31], [16, -30], [28, -29], [36, -27]].forEach(function (x) { T(p(x[0], x[1]), p(x[0] * .2, 24), mix('#E2A445', '#7A4A2C', .35), w * .7, p(x[0] * .45, -6)); });
      solid(p, 'M-42-27C-30-42-10-37 0-41C12-45 32-41 44-27C30-33 12-31 0-33C-12-31-30-33-42-27Z', '#CF8A2E', CAP);
    },
    king: function (p) {   /* king oyster: thick white stem, small flat cap */
      solid(p, 'M-14-14C-17 8-16 30-19 52C-8 57 8 57 19 52C16 30 17 8 14-14Z', MC.cream, STALK);
      solid(p, 'M-27-12C-27-28-12-35 0-35C14-35 27-28 27-12C14-8-14-8-27-12Z', '#9A7552', CAP);
    },
    portobello: function (p) {   /* broad brown cap, dark gills */
      solid(p, 'M-12 4C-13 18-14 30-15 42C-5 46 5 46 15 42C14 30 13 18 12 4Z', MC.cream, STALK);
      gillBand(p, 'M-52-2C-28 8 28 8 52-2C36 14-36 14-52-2Z', '#4E3228', [[-44, 0], [-32, 4], [-20, 6], [-8, 7], [4, 7], [16, 6], [28, 4], [40, 1]], [0, 11]);
      solid(p, 'M-56-2C-56-20-30-31 0-31C30-31 56-20 56-2C30 5-30 5-56-2Z', '#8A6046', CAP);
    },
    morel: function (p) {   /* tan honeycomb cone */
      solid(p, 'M-13 6C-15 22-15 36-17 48C-6 53 6 53 17 48C15 36 15 22 13 6Z', MC.cream, STALK);
      var cap = 'M0-70C20-68 30-42 30-14C30 2 18 8 0 8C-18 8-30 2-30-14C-30-42-20-68 0-70Z';
      solid(p, cap, '#B08A5C', CAP);
      dots(p, cap, 14, '#5A3D2A', 1.35, 12);
    },
    shimeji: function (p) { cluster(p, 5, .24, 40, 62, 4.2, 12, '#7E6656'); },   /* brown beech: short stems, domed caps */
    enoki: function (p) { cluster(p, 8, .1, 74, 100, 2.6, 5.5, '#E0D3B6'); },     /* long thin stems, tiny pale caps */
    button: function (p) {   /* white button */
      solid(p, 'M-10 2C-11 16-12 28-13 40C-5 44 5 44 13 40C12 28 11 16 10 2Z', MC.cream, STALK);
      gillBand(p, 'M-28 1C-16 5 16 5 28 1C22 10-22 10-28 1Z', '#C9B9A2');
      solid(p, 'M-32 0C-32-21-18-31 0-31C18-31 32-21 32 0C18 4-18 4-32 0Z', '#DCD2BF', CAP);
    },
    cremini: function (p) {   /* brown button */
      solid(p, 'M-10 2C-11 16-12 28-13 40C-5 44 5 44 13 40C12 28 11 16 10 2Z', MC.cream, STALK);
      gillBand(p, 'M-28 1C-16 5 16 5 28 1C22 10-22 10-28 1Z', '#9C8068');
      solid(p, 'M-32 0C-32-22-18-32 0-32C18-32 32-22 32 0C18 4-18 4-32 0Z', '#8E6A4E', CAP);
    }
  };

  /* --- a French meadow in blue, white and red --- */
  function cornflower(c, r) {
    var n = 10, a0 = rnd() * TAU;
    for (var i = 0; i < n; i++) {
      var a = a0 + i * TAU / n + J(.08), d = dir(a), nn = [-d[1], d[0]], b = add(c, mul(d, r * .25)), e = add(c, mul(d, r));
      satin([b, add(e, mul(nn, r * .2)), add(e, mul(d, -r * .08)), sub(e, mul(nn, r * .2))], a + Math.PI / 2, mix(C.cobalt, '#ffffff', .1 + rnd() * .12));
      T(e, add(e, mul(dir(a + .35), r * .18)), C.cobalt, w * .7); T(e, add(e, mul(dir(a - .35), r * .18)), C.cobalt, w * .7);
    }
    for (var k = 0; k < 5; k++) knot(add(c, mul(dir(k * 1.3), r * .13)), w * 1.05, C.navy);
  }
  function daisyWhite(c, r) {
    var a0 = rnd() * TAU, n = 11;
    for (var i = 0; i < n; i++) daisy(add(c, mul(dir(a0 + i * TAU / n), r * .2)), a0 + i * TAU / n, r * .8, C.cream);
    knot(c, Math.max(w * 1.3, r * .22), C.lemon); knot(add(c, [r * .1, -r * .08]), w * 1.1, C.lemon);
  }
  function poppy(c, r) {
    var a0 = rnd() * TAU;
    for (var i = 0; i < 4; i++) { var a = a0 + i * TAU / 4 + J(.1), pg = ellipse(add(c, mul(dir(a), r * .45)), r * .56, r * .5, a, 28); satin(pg, a + Math.PI / 2 + J(.3), null, pad(pg, C.cherry, .3)); }
    knot(c, w * 1.6, C.ink);
    for (var k = 0; k < 8; k++) knot(add(c, mul(dir(k * TAU / 8), r * .25)), w * .85, C.ink);
  }
  function blade(c, a, L) { var e = add(c, mul(dir(a), L)), m = add(add(c, mul(dir(a), L * .5)), mul(dir(a + Math.PI / 2), L * .12 * J(1))); T(c, e, pick([C.leaf, C.leaf2]), w * 1.05, m); }

  /* --- code: glyphs drawn as padded satin strokes, in a 0..100 box --- */
  var GL = {
    '{': [['c', 'M62 8C44 8 46 22 46 34C46 44 42 48 32 50C42 52 46 56 46 66C46 78 44 92 62 92']],
    '}': [['c', 'M38 8C56 8 54 22 54 34C54 44 58 48 68 50C58 52 54 56 54 66C54 78 56 92 38 92']],
    '<': [['l', [[70, 14], [30, 50], [70, 86]]]], '>': [['l', [[30, 14], [70, 50], [30, 86]]]],
    '/': [['l', [[66, 8], [34, 92]]]],
    '(': [['c', 'M62 6C32 26 32 74 62 94']], ')': [['c', 'M38 6C68 26 68 74 38 94']],
    '[': [['l', [[64, 8], [38, 8], [38, 92], [64, 92]]]], ']': [['l', [[36, 8], [62, 8], [62, 92], [36, 92]]]],
    ';': [['dot', [50, 32]], ['dot', [50, 66]], ['c', 'M55 68C55 80 50 88 42 94']],
    '=': [['l', [[22, 38], [78, 38]]], ['l', [[22, 62], [78, 62]]]],
    '#': [['l', [[42, 12], [34, 88]]], ['l', [[66, 12], [58, 88]]], ['l', [[20, 36], [82, 36]]], ['l', [[18, 62], [80, 62]]]],
    '0': [['c', 'M50 10C70 10 74 30 74 50C74 70 70 90 50 90C30 90 26 70 26 50C26 30 30 10 50 10']],
    '1': [['l', [[34, 26], [54, 10], [54, 90]]], ['l', [[34, 90], [74, 90]]]]
  };
  function strokeBand(pts, hw) {
    var Pl = poly(pts), a = [], b = [];
    for (var s = 0; s <= Pl.L; s += 2) { var q = at(Pl, s), tg = tangentAt(Pl, s), n = [-tg[1], tg[0]]; a.push(add(q, mul(n, hw))); b.unshift(sub(q, mul(n, hw))); }
    return a.concat(b);
  }
  function glyph(ch, c, size, rot, col) {
    var p = placeAbs(c[0], c[1], size / 100, rot), hw = 7.5;
    var L = function (x, y) { return p(x - 50, y - 50); };
    GL[ch].forEach(function (g) {
      if (g[0] === 'dot') { disc(L(g[1][0], g[1][1]), hw * 1.35 * p.s, col, .32); return; }
      if (g[0] === 'l') {
        for (var i = 0; i + 1 < g[1].length; i++) {
          var A = L(g[1][i][0], g[1][i][1]), B = L(g[1][i + 1][0], g[1][i + 1][1]), d = unit(sub(B, A)), h = hw * p.s, e = h * .7;
          var pg = [add(sub(A, mul(d, e)), mul([-d[1], d[0]], h)), add(add(B, mul(d, e)), mul([-d[1], d[0]], h)), sub(add(B, mul(d, e)), mul([-d[1], d[0]], h)), sub(sub(A, mul(d, e)), mul([-d[1], d[0]], h))];
          satin(pg, ang(d) + Math.PI / 2 + .35 * (i % 2 ? -1 : 1), null, pad(pg, col, .3));
        }
        return;
      }
      var pts = sample(g[1]).map(function (q) { return L(q[0], q[1]); }), band = strokeBand(pts, hw * p.s);
      satin(band, rot + .4, null, pad(band, col, .3));
    });
  }
  var CODECOLS = [C.cobalt, C.cherry, C.mint, C.navy, C.orange, C.lemon];

  function handle(base, a, L, rad) {
    var hp = placeAbs(base[0], base[1], 1, a);
    var body = hp.path('M4 ' + (-rad + 3) + 'C' + (L * .5) + ' ' + (-rad - 1) + ' ' + L + ' ' + (-rad + 1) + ' ' + L + ' 0C' + L + ' ' + (rad - 1) + ' ' + (L * .5) + ' ' + (rad + 1) + ' 4 ' + (rad - 3) + 'Z');
    satin(body, a + Math.PI / 2 + .12, null, pad(body, C.wood, .3));
    [6, L - 9].forEach(function (x) { bandSatin([hp(x, -rad), hp(x, rad)], 4.2, mix(C.wood, '#000000', .38), .2); });
  }

  /* ================= the five words ================= */
  function cinephile() {   /* popcorn piled along the edge, spilling a little onto the photo */
    var Pl = perim(0), cover = makeCover([.45, .25, .15, .15]), ks = [];
    walk(Pl, cover, function (p, t, n, wt) {
      var sz = (40 + rnd() * 24) * (.55 + .45 * wt), q = add(p, add(mul(n, J(26) - 6), mul(t, J(8))));
      if (rnd() < wt) ks.push({ p: q, sz: sz, pop: rnd() > .1 });
      if (wt > .6 && rnd() < .55) ks.push({ p: add(q, add(mul(n, -30 - rnd() * 22), mul(t, J(24)))), sz: sz * (.75 + rnd() * .2), pop: true });
      return (24 + 50 * (1 - wt)) * (.8 + rnd() * .4);
    });
    ks.sort(function (a, b) { return a.p[1] - b.p[1]; }).forEach(function (k) { if (k.pop) kernel(k.p, k.sz); else unpopped(k.p, k.sz * .45); });
  }
  /* measure a vegetable once (its box at scale 1, upright), then take its stitches back out */
  var vegBox = {};
  function measure(k) {
    if (vegBox[k]) return vegBox[k];
    var nt = R.threads.length, nk = R.knots.length, nh = R.holes.length, xs = [], ys = [];
    (MUSH[k] || VEG[k])(placeAbs(W / 2, H / 2, 1, 0));   /* measured mid-canvas, where nothing gets clipped */
    R.threads.slice(nt).forEach(function (t) { xs.push(t.a[0] - W / 2, t.b[0] - W / 2); ys.push(t.a[1] - H / 2, t.b[1] - H / 2); });
    R.knots.slice(nk).forEach(function (q) { xs.push(q.p[0] - W / 2 - q.r, q.p[0] - W / 2 + q.r); ys.push(q.p[1] - H / 2 - q.r, q.p[1] - H / 2 + q.r); });
    R.threads.length = nt; R.knots.length = nk; R.holes.length = nh;
    var x0 = Math.min.apply(null, xs), x1 = Math.max.apply(null, xs), y0 = Math.min.apply(null, ys), y1 = Math.max.apply(null, ys);
    return (vegBox[k] = { w: x1 - x0, h: y1 - y0, c: [(x0 + x1) / 2, (y0 + y1) / 2] });
  }
  /* a gathered bunch, like her mushroom wreaths: greens behind, big vegetables overlapping,
     small ones in front, knots dotted through. Flat along the bottom, curling round the
     bottom-right corner of the photo. */
  function sprig(c, a, L, col) {
    var e = add(c, mul(dir(a), L)), m = add(add(c, mul(dir(a), L * .5)), mul(dir(a + Math.PI / 2), L * .14 * J(1)));
    var pts = bez(c, m, m, e, 12), Pl = poly(pts);
    stem(pts, col, w * .9);
    for (var s = Pl.L * .25, i = 0; s < Pl.L - 3; s += 8, i++) daisy(at(Pl, s), ang(tangentAt(Pl, s)) + (i % 2 ? .8 : -.8), 10 * (1 - .4 * s / Pl.L), col);
  }
  /* after her wreath: the mushrooms nest into each other. Each one slides along the ground until its
     outline almost touches its neighbour's, so a tall cap can lean over a short one and a wide cap
     tucks in beside a slim stem. Tall and wide alternate; greens come up through the joins. */
  function foodie() {
    var yb = PH[3] + 62, xR = PH[2] + 26, Lb = 540 + rnd() * 180, ROW = 4, F0 = { t: [1, 0], n: [0, 1] };
    var greens = [C.leaf, C.leaf2, V.dark, V.green2];
    var tall = ['king', 'enoki', 'morel', 'chanterelle'], wide = ['portobello', 'shiitake', 'porcini', 'shimeji'], small = ['button', 'cremini'], used = {};
    tall.concat(wide, small).forEach(function (k) { measure(k); });
    var take = function (list) { var l = list.filter(function (k) { return !used[k]; }); if (!l.length) l = list; var k = pick(l); used[k] = 1; return k; };
    var dot = function (u, v) { return u[0] * v[0] + u[1] * v[1]; };
    var stand = function (k, x, sc, rot, lift) {   /* draw k standing on the ground line, centred on x */
      var b = measure(k), co = Math.cos(rot), si = Math.sin(rot);
      var halfH = (Math.abs(si) * b.w + Math.abs(co) * b.h) / 2 * sc, halfW = (Math.abs(co) * b.w + Math.abs(si) * b.h) / 2 * sc;
      var cc = [(b.c[0] * co - b.c[1] * si) * sc, (b.c[0] * si + b.c[1] * co) * sc];
      MUSH[k](placeAbs(x - cc[0], yb + (lift || 0) - halfH - cc[1], sc, rot));
      return halfW;
    };
    var mark = function () { return [R.threads.length, R.knots.length, R.holes.length]; };
    var profile = function (m) {   /* leftmost and rightmost stitch in each 4px row */
      var lo = {}, hi = {}, pad2 = w * .7;
      var put = function (x, y) { var r = Math.floor(y / ROW); if (!(r in lo) || x - pad2 < lo[r]) lo[r] = x - pad2; if (!(r in hi) || x + pad2 > hi[r]) hi[r] = x + pad2; };
      R.threads.slice(m[0]).forEach(function (t) { var n = Math.ceil(len(sub(t.b, t.a)) / (ROW * .5)) + 1; for (var i = 0; i <= n; i++) put(t.a[0] + (t.b[0] - t.a[0]) * i / n, t.a[1] + (t.b[1] - t.a[1]) * i / n); });
      R.knots.slice(m[1]).forEach(function (q) { put(q.p[0] - q.r, q.p[1]); put(q.p[0] + q.r, q.p[1]); });
      return { lo: lo, hi: hi };
    };
    var shift = function (m, dx) {   /* slide everything drawn since m sideways (fresh arrays: points can be shared) */
      R.threads.slice(m[0]).forEach(function (t) { t.a = [t.a[0] + dx, t.a[1]]; t.b = [t.b[0] + dx, t.b[1]]; t.c = [t.c[0] + dx, t.c[1]]; });
      R.knots.slice(m[1]).forEach(function (q) { q.p = [q.p[0] + dx, q.p[1]]; });
      for (var i = m[2]; i < R.holes.length; i++) R.holes[i] = [R.holes[i][0] + dx, R.holes[i][1], R.holes[i][2]];
    };
    var ext = function (o) { var v = Object.keys(o).map(function (r) { return o[r]; }); return { min: Math.min.apply(null, v), max: Math.max.apply(null, v) }; };
    var tuft = function (q, size) {   /* greens fanning up from a point on the ground */
      var m = 3 + Math.floor(rnd() * 3);
      for (var i = 0; i < m; i++) {
        var side = i % 2 ? 1 : -1, a = -Math.PI / 2 + side * (.2 + rnd() * .6), r = rnd(), o = [side * 6, 0];
        if (r < .4) leaf(add(q, o), a, (44 + rnd() * 20) * size, (16 + rnd() * 6) * size, pick(greens), pick(greens));
        else if (r < .7) sprig(add(q, o), a, (58 + rnd() * 26) * size, pick(greens));
        else for (var b = 0; b < 5; b++) blade(add(q, o), a + (b - 2) * .17, (30 + rnd() * 20) * size);
      }
    };

    var wall = {}, joins = [], tallNext = rnd() < .5, first = true, left = xR;
    while (first || xR - left < Lb) {
      var wt = 1 - .45 * Math.min(1, (xR - left) / Lb);
      var k = take(tallNext ? tall : wide), sc = (1.12 + .42 * wt) * (.9 + rnd() * .2), rot = J(.07);
      tallNext = !tallNext;
      var m = mark(), hw = stand(k, W / 2, sc, rot);
      if (rnd() < .5) {   /* a little one in front, overlapping the stem */
        var k2 = take(small), sc2 = sc * (.55 + rnd() * .15), side = rnd() < .5 ? -1 : 1, hw2 = measure(k2).w / 2 * sc2;
        stand(k2, W / 2 + side * (hw * .5 + hw2 * .35), sc2, side * (.04 + rnd() * .1), 6);
      }
      var P = profile(m), dx;
      if (first) dx = xR - ext(P.hi).max;
      else {
        var gap = 5 + rnd() * 14; dx = Infinity;
        Object.keys(P.hi).forEach(function (r) { if (r in wall) dx = Math.min(dx, wall[r] - gap - P.hi[r]); });
        if (dx === Infinity) dx = ext(wall).min - gap - ext(P.hi).max;
        var foot = Math.floor((yb - 6) / ROW);   /* where the two meet on the ground */
        joins.push([((P.hi[foot] != null ? P.hi[foot] : ext(P.hi).max) + dx + (wall[foot] != null ? wall[foot] : left)) / 2, wt]);
      }
      shift(m, dx);
      Object.keys(P.lo).forEach(function (r) { var v = P.lo[r] + dx; if (!(r in wall) || v < wall[r]) wall[r] = v; });
      left = ext(P.lo).min + dx; first = false;
    }
    /* a second row, set higher and further back, peeking out over the joins. No morels here:
       knots are drawn last, so a morel's dots would show through whatever stands in front of it */
    var f1 = R.threads.length, back = tall.concat(wide).filter(function (k) { return k !== 'morel'; });
    joins.forEach(function (j) {
      if (rnd() < .4) return;
      stand(take(back), j[0] + J(10), (.82 + .3 * j[1]) * (.9 + rnd() * .2), J(.1), -(28 + rnd() * 18));
    });
    /* greens behind everything: draw them now, then reorder so they go down first, the back row next, the front row last */
    var b1 = R.threads.length;
    joins.forEach(function (j) { tuft([j[0], yb - 4], .85 + .4 * j[1]); });
    tuft([left + 4, yb - 4], .75); tuft([xR - 6, yb - 4], 1);
    R.threads = R.threads.slice(b1).concat(R.threads.slice(f1, b1), R.threads.slice(0, f1));
  }

  function francophile() {   /* bleuets, marguerites, coquelicots, packed close */
    var Pl = perim(0), cover = makeCover([.25, .3, .2, .25]), cyc = [cornflower, daisyWhite, poppy], j = Math.floor(rnd() * 3);
    walk(Pl, cover, function (p, t, n, wt) {
      var r = (18 + rnd() * 8) * (.6 + .4 * wt), q = add(p, add(mul(n, 8 + J(16)), mul(t, J(5))));
      if (rnd() > wt) return 30;
      for (var b = 0; b < 3; b++) blade(add(q, mul(n, -6)), ang(n) + J(.8), 18 + rnd() * 14);
      if (rnd() < .86) cyc[(j++ + (rnd() < .2 ? 1 : 0)) % 3](q, r);
      else leaf(q, ang(n) + J(.6), 26, 11, pick([C.leaf, C.leaf2]));
      if (wt > .5 && rnd() < .4) cyc[j % 3](add(q, add(mul(n, 26 + rnd() * 10), mul(t, 16))), r * .7);
      return r * (1.55 + rnd() * .5);
    });
  }
  function stemWord() {
    var m = cfg.motif || 'braces', Pl = perim(0);
    if (m === 'braces') {   /* the photo inside a pair of braces */
      var h = (PH[3] - PH[1]) * (.55 + rnd() * .45), cy = PH[3] - h / 2 - rnd() * (PH[3] - PH[1] - h);
      brace(PH[0] - 6, cy, h, 64, 1, C.navy, 15); brace(PH[2] + 6, cy, h, 64, -1, C.navy, 15);
      return;
    }
    if (m === 'tag') {   /* a small < /> sitting on the photo's top-right corner */
      var sz = 120 + rnd() * 40, cy2 = PH[1] - sz * .08, col = pick([C.navy, C.cobalt]);
      glyph('<', [PH[2] - sz * .96, cy2], sz, 0, col);   /* never mirrored, so it always reads < /> */
      glyph('/', [PH[2] - sz * .48, cy2], sz, 0, C.cherry);
      glyph('>', [PH[2] - sz * .02, cy2], sz, 0, col);
      return;
    }
    var cover = makeCover([.35, .3, .25, .1]);
    if (m === 'binary') {   /* a running line of 0s and 1s */
      walk(Pl, cover, function (p, t, n, wt) {
        if (rnd() > wt) return 30;
        var sz = 50 * (.7 + .3 * wt);
        glyph(rnd() < .5 ? '0' : '1', add(p, mul(n, 4)), sz, 0, rnd() < .1 ? C.cherry : pick([C.navy, C.cobalt, C.navy]));
        return sz * .82;
      });
      return;
    }
    var keys = Object.keys(GL).filter(function (k) { return k !== '0' && k !== '1'; }), lastG = '';   /* scattered punctuation */
    walk(Pl, cover, function (p, t, n, wt) {
      if (rnd() > wt) return 40;
      var g; do { g = pick(keys); } while (g === lastG); lastG = g;
      var sz = (95 + rnd() * 40) * (.65 + .35 * wt);
      glyph(g, add(p, add(mul(n, J(18) + 4), mul(t, J(6)))), sz, J(.35), pick(CODECOLS));
      return sz * (.62 + rnd() * .3);
    });
  }
  function brace(cx, cy, Hh, wd, side, col, hwMax) {
    var h = Hh / 2;
    var arm = function (sy) {
      var c = chain([[[wd * .5, -h], [wd * .1, -h], [0, -h + wd * .15], [0, -h + wd * .6]],
                     [[0, -h + wd * .6], [0, -h * .6], [0, -h * .3], [0, -wd * .7]],
                     [[0, -wd * .7], [0, -wd * .2], [-wd * .2, 0], [-wd * .55, 0]]], 24);
      var Pl = poly(c.map(function (q) { return [q[0], q[1] * sy]; })), a = [], b = [];
      for (var s = 0; s <= Pl.L; s += 3) {
        var t = s / Pl.L, q = at(Pl, s), tg = tangentAt(Pl, s), n = [-tg[1], tg[0]], hw = 2.5 + (hwMax - 2.5) * Math.pow(Math.sin(Math.PI * Math.min(1, t * 1.03)), .45);
        a.push(add(q, mul(n, hw))); b.unshift(sub(q, mul(n, hw)));
      }
      return a.concat(b).map(function (q) { return F([cx + q[0] * side, cy + q[1]]); });
    };
    [-1, 1].forEach(function (sy) { var pg = arm(sy); satin(pg, FA(side * sy * .45), null, pad(pg, col, .3)); });
  }
  function fitness() {   /* a jump rope couched along part of the edge, a handle at each end */
    var Pl = perim(16), cover = makeCover([.35, .4, 0, .25]), col = pick([C.cherry, C.cobalt, C.orange]), N = Math.ceil(Pl.L / 4), on = [];
    for (var i = 0; i < N; i++) on.push(cover(at(Pl, i * 4)) > .35);
    var s0, s1;
    if (on.every(Boolean)) { var c0 = Pl.L * rnd(); s0 = c0 + 40; s1 = c0 + Pl.L - 40; }
    else {   /* the longest run of the border that is on */
      var best = 0, bs = 0, run = 0, rs = 0;
      for (var k = 0; k < N * 2; k++) { if (on[k % N]) { if (!run) rs = k; run++; if (run > best && run <= N) { best = run; bs = rs; } } else run = 0; }
      s0 = bs * 4; s1 = (bs + best) * 4;
    }
    var rope = [], ph = rnd() * TAU;
    for (var s = s0; s <= s1; s += 4) { var q = at(Pl, s % Pl.L), tq = tangentAt(Pl, s % Pl.L), nq = [-tq[1], tq[0]]; rope.push(add(q, mul(nq, 5 * Math.sin(s / 170 + ph)))); }
    couch(rope, col, C.cream, w * 2.1);
    [[rope[0], rope[1]], [rope[rope.length - 1], rope[rope.length - 2]]].forEach(function (e) {
      handle(e[0], ang(add(mul(unit(sub(e[0], e[1])), .5), mul(unit(sub(e[0], CEN)), .5))) + J(.06), 118, 15);
    });
  }

  var WORDS = { stem: stemWord, cinephile: cinephile, foodie: foodie, francophile: francophile, fitness: fitness };
  WORDS[cfg.word]();
  R.flip = flip;
  return R;
}

/* ---------- paint ---------- */
var LOOK = { sheen: .42, shadow: .5, holes: .32, strands: 2 };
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

function render(cfg, canvas, img) {
  var SC = canvas.width / W, ctx = canvas.getContext('2d');
  var t0 = performance.now(), R = build(cfg), drnd = mulberry32((cfg.seed ^ 0x9E3779B9) >>> 0);
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(SC, 0, 0, SC, 0, 0);
  if (img) ctx.drawImage(img, PH[0], PH[1], PH[2] - PH[0], PH[3] - PH[1]);
  ctx.save();
  ctx.beginPath(); ctx.rect(CLIP[0], CLIP[1], CLIP[2] - CLIP[0], CLIP[3] - CLIP[1]); ctx.clip();   /* the embroidery stops where the photo does */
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
    if (drnd() < .3) {   /* the two strands didn't lie flat together: a hairline between them */
      ctx.beginPath(); strand(drnd() * .3 - .15, .03); ctx.lineWidth = Math.max(.25, th.w * .08); ctx.strokeStyle = rgba(dark, .38); ctx.stroke();
    }
    if (drnd() < .35) {   /* a stray fibre lifting off the edge */
      var fj = 1 + Math.floor(drnd() * (last - 1)), sd = drnd() < .5 ? 1 : -1, fn = [-g.tans[fj][1] * sd, g.tans[fj][0] * sd], fe = sd > 0 ? g.L[fj] : g.R[fj], fk = drnd() - .5, fl = th.w * (.35 + drnd() * .4);
      ctx.beginPath(); ctx.moveTo(fe[0], fe[1]); ctx.quadraticCurveTo(fe[0] + fn[0] * fl * .6, fe[1] + fn[1] * fl * .6, fe[0] + (fn[0] + g.tans[fj][0] * fk) * fl, fe[1] + (fn[1] + g.tans[fj][1] * fk) * fl);
      ctx.lineWidth = .3; ctx.strokeStyle = rgba(lite, .32); ctx.stroke();
    }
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
  ctx.restore();
  return { stitches: R.threads.length, knots: R.knots.length, ms: Math.round(performance.now() - t0) };
}

window.IAM = { render: render, W: W, H: H };
})();
