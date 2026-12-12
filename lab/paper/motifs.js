/* =========================================================
   paper/motifs.js — one object per project (rule 7).

   Each motif is drawn once, in a 100-unit box centred on (0,0),
   y down. A piece is { rings, sheet, z, shade?, scene?, tear?,
   group? }:
     rings  outer outline first, then holes (filled even-odd)
     sheet  one of the stocks in render.js
     z      height on the spacers, 1 = just above the ground
     shade  a fold facet: negative = turned away from the lamp
     scene  dropped in Cut-out and Papercut (backdrops, horizons)
     tear   allowed to tear (only one per image actually does)
     group  pieces placed down together by hand share a nudge

   `r` is the motif's seeded random stream: small choices (which
   bar is orange, how tall) vary per seed; the object never does.
   ========================================================= */
(function () {
  'use strict';

  /* ---- shapes ---- */
  function rect(x, y, w, h) { return [[x, y], [x + w, y], [x + w, y + h], [x, y + h]]; }
  function arcPts(cx, cy, rx, ry, a0, a1, n) {
    var out = [];
    for (var i = 0; i <= n; i++) { var a = a0 + (a1 - a0) * i / n; out.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]); }
    return out;
  }
  function ellipse(cx, cy, rx, ry, n) { var p = arcPts(cx, cy, rx, ry, 0, Math.PI * 2, n || 56); p.pop(); return p; }
  function circle(cx, cy, r, n) { return ellipse(cx, cy, r, r, n || Math.max(20, Math.round(r * 6))); }
  function rrect(x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    var q = Math.PI / 2;
    return [].concat(
      arcPts(x + w - r, y + r, r, r, -q, 0, 6),
      arcPts(x + w - r, y + h - r, r, r, 0, q, 6),
      arcPts(x + r, y + h - r, r, r, q, 2 * q, 6),
      arcPts(x + r, y + r, r, r, 2 * q, 3 * q, 6));
  }
  function rotate(pts, cx, cy, a) {
    var c = Math.cos(a), s = Math.sin(a);
    return pts.map(function (p) { var dx = p[0] - cx, dy = p[1] - cy; return [cx + dx * c - dy * s, cy + dx * s + dy * c]; });
  }
  function bez(p0, p1, p2, p3, n) {
    var out = [];
    for (var i = 0; i <= n; i++) {
      var t = i / n, m = 1 - t;
      out.push([m * m * m * p0[0] + 3 * m * m * t * p1[0] + 3 * m * t * t * p2[0] + t * t * t * p3[0],
                m * m * m * p0[1] + 3 * m * m * t * p1[1] + 3 * m * t * t * p2[1] + t * t * t * p3[1]]);
    }
    return out;
  }
  // a strip of paper of width w along a polyline
  function ribbon(pts, w, closed) {
    var n = pts.length, A = [], B = [];
    for (var i = 0; i < n; i++) {
      var prev = closed ? pts[(i - 1 + n) % n] : pts[Math.max(i - 1, 0)];
      var next = closed ? pts[(i + 1) % n] : pts[Math.min(i + 1, n - 1)];
      var dx = next[0] - prev[0], dy = next[1] - prev[1], d = Math.hypot(dx, dy) || 1;
      var nx = -dy / d * w / 2, ny = dx / d * w / 2;
      A.push([pts[i][0] + nx, pts[i][1] + ny]); B.push([pts[i][0] - nx, pts[i][1] - ny]);
    }
    return closed ? [A, B] : [A.concat(B.reverse())];
  }
  function limb(a, b, w) {   // a link with rounded ends
    var ang = Math.atan2(b[1] - a[1], b[0] - a[0]), q = Math.PI / 2;
    return [].concat(arcPts(b[0], b[1], w / 2, w / 2, ang - q, ang + q, 10), arcPts(a[0], a[1], w / 2, w / 2, ang + q, ang + 3 * q, 10));
  }
  function along(pts, step, closed) {   // evenly spaced points along a path
    var seg = pts.slice(); if (closed) seg.push(pts[0]);
    var out = [], carry = 0;
    for (var i = 0; i < seg.length - 1; i++) {
      var a = seg[i], b = seg[i + 1], d = Math.hypot(b[0] - a[0], b[1] - a[1]), t = carry;
      while (t <= d) { out.push([a[0] + (b[0] - a[0]) * t / d, a[1] + (b[1] - a[1]) * t / d]); t += step; }
      carry = t - d;
    }
    return out;
  }
  function wave(frame, y, amp, len, phase, n) {   // a band from y to the bottom, wavy top
    var x0 = frame.x0 - 6, x1 = frame.x1 + 6, pts = [];
    for (var i = 0; i <= n; i++) { var x = x0 + (x1 - x0) * i / n; pts.push([x, y + Math.sin((x / len) * Math.PI * 2 + phase) * amp]); }
    pts.push([x1, frame.y1 + 60], [x0, frame.y1 + 60]);   // deep bleed: a tilted camera lifts it
    return pts;
  }
  function pick(r, arr) { return arr[Math.floor(r() * arr.length) % arr.length]; }
  function P(rings, sheet, z, o) {
    var p = { rings: Array.isArray(rings[0][0]) ? rings : [rings], sheet: sheet, z: z };
    if (o) for (var k in o) p[k] = o[k];
    return p;
  }

  /* ---- the fourteen ---- */
  var M = {};

  M['blv-data-statistics-codesign'] = function (r) {
    var out = [P(rrect(-40, -40, 80, 78, 2), 'white', 1, { scene: true })];
    out.push(P(rect(-34, 27, 68, 2.6), 'ink', 2));
    var hs = [24 + r() * 8, 40 + r() * 8, 30 + r() * 8];
    if (r() < 0.5) hs.reverse();
    var hot = Math.floor(r() * 3) % 3, cols = ['deep', 'blue', 'deep'];
    for (var i = 0; i < 3; i++) {
      var x = -29 + i * 21, top = 27 - hs[i];
      out.push(P(rect(x, top, 16, hs[i]), i === hot ? 'orange' : cols[i], 3, { group: 'bar' + i }));
      for (var j = 0; j < 3; j++) out.push(P(circle(x + 3.5 + j * 4.5, top + 3.6, 1.45), 'white', 4, { group: 'bar' + i }));
    }
    return out;
  };

  M['capsmith'] = function (r) {
    var out = [P([[-10, 26], [10, 26], [16, 38], [-16, 38]], 'deep', 1, { scene: true })];
    out.push(P(rrect(-42, -32, 84, 60, 4), 'ink', 2));
    out.push(P(rrect(-38, -28, 76, 48, 2), 'blue', 3));
    out.push(P(rect(-38, 4, 76, 14), 'cream', 4));
    var a = 44 + r() * 14, b = 26 + r() * 16;
    out.push(P(rect(-a / 2, 7.6, a, 2.3), 'ink', 4.6, { group: 'cap' }));
    out.push(P(rect(-b / 2, 12.4, b, 2.3), 'ink', 4.6, { group: 'cap' }));
    var played = 18 + r() * 40;
    out.push(P(rect(-36, 22.6, 72, 1.3), 'mist', 2.6));
    out.push(P(rect(-36, 22.6, played, 1.3), 'orange', 2.9, { group: 'play' }));
    out.push(P(circle(-36 + played, 23.25, 2), 'orange', 2.9, { group: 'play' }));
    return out;
  };

  M['vibrotactile-touchscreen-modeling'] = function (r) {
    var out = [P(circle(0, 0, 40, 120), 'mist', 1, { scene: true })];
    out.push(P(rrect(-21, -42, 42, 84, 7), 'ink', 2));
    out.push(P(rrect(-18, -35, 36, 68, 3), 'blue', 3));
    var cx = (r() - 0.5) * 6, cy = 2 + (r() - 0.5) * 10;
    var radii = [14, 9.5, 5];
    radii.forEach(function (rad, i) {
      out.push(P([circle(cx, cy, rad + 0.8, 72), circle(cx, cy, rad - 0.8, 72)], 'white', 3.5 + i * 0.45));
    });
    out.push(P(circle(cx, cy, 2.6), 'orange', 5));
    return out;
  };

  M['event-driven-spatiotemporal-media'] = function (r) {
    var out = [P(rrect(-46, -34, 92, 68, 3), 'cream', 1, { scene: true })];
    var loop = [];
    for (var i = 0; i < 160; i++) {
      var t = i / 160 * Math.PI * 2;
      loop.push([36 * Math.cos(t) + 4 * Math.cos(3 * t), 22 * Math.sin(t) + 3 * Math.sin(2 * t)]);
    }
    out.push(P(ribbon(loop, 3.2, true), 'deep', 2));
    var ts = [0.12 + r() * 0.1, 0.45 + r() * 0.1, 0.75 + r() * 0.1], hot = Math.floor(r() * 3) % 3;
    ts.forEach(function (tt, k) {
      var q = loop[Math.floor(tt * loop.length)];
      out.push(P([circle(q[0], q[1], 6.4), circle(q[0], q[1], 4.8)], 'white', 3, { group: 'ev' + k }));
      out.push(P(circle(q[0], q[1], 2.6), k === hot ? 'orange' : 'white', 3.8, { group: 'ev' + k }));
    });
    return out;
  };

  M['legged-robots-cutaneous-inflation'] = function (r, F) {
    var out = [P(rect(F.x0 - 6, 34, F.x1 - F.x0 + 12, F.y1 - 34 + 60), 'kraft', 1, { scene: true })];
    var hip = [0, -36], knee = [-10 - r() * 4, -6], foot = [8, 28];
    out.push(P(rrect(-15, -46, 30, 14, 3), 'ink', 2.4));
    out.push(P(limb(hip, knee, 9), 'deep', 3));
    out.push(P(limb(knee, foot, 8), 'blue', 3));
    out.push(P(ellipse(11, 31, 10, 3.6), 'ink', 2.6));
    // the inflatable skin: three quilted pillows around the shin
    var ang = Math.atan2(foot[1] - knee[1], foot[0] - knee[0]);
    for (var i = 0; i < 3; i++) {
      var t = 0.24 + i * 0.22, c = [knee[0] + (foot[0] - knee[0]) * t, knee[1] + (foot[1] - knee[1]) * t];
      out.push(P(rotate(ellipse(c[0], c[1], 4.6, 9.4), c[0], c[1], ang), 'orange', 4, { group: 'skin' }));
    }
    out.push(P(circle(knee[0], knee[1], 5.6), 'white', 4.4));
    out.push(P(circle(knee[0], knee[1], 2), 'ink', 4.8));
    return out;
  };

  M['ar-sculpture-garden'] = function (r, F) {
    var out = [P(wave(F, 24, 2.2, 70, r() * 6, 60), 'deep', 1, { scene: true, tear: true })];
    out.push(P(rect(-14, 8, 28, 26), 'white', 3, { shade: -0.07 }));
    out.push(P([[-14, 8], [14, 8], [18, 3.5], [-10, 3.5]], 'white', 3, { shade: 0.03 }));
    // the sculpture: real on the left, augmented (dotted) on the right
    var form = pick(r, ['cairn', 'arch', 'drop']), solid = [], outline = [];
    if (form === 'cairn') {
      [[2, -1.5, 11, 5.5], [2, -12, 8, 4.6], [2, -20.5, 5.2, 3.6]].forEach(function (e) {
        solid.push(arcPts(e[0], e[1], e[2], e[3], Math.PI / 2, Math.PI * 1.5, 24));
        outline.push(arcPts(e[0], e[1], e[2], e[3], -Math.PI / 2, Math.PI / 2, 24));
      });
    } else if (form === 'arch') {
      solid.push([].concat(arcPts(2, 3.5, 16, 26, Math.PI, Math.PI * 1.5, 24), arcPts(2, 3.5, 8, 17, Math.PI * 1.5, Math.PI, 24)));
      outline.push(arcPts(2, 3.5, 16, 26, Math.PI * 1.5, Math.PI * 2, 24));
      outline.push(arcPts(2, 3.5, 8, 17, Math.PI * 1.5, Math.PI * 2, 24));
    } else {
      var drop = function (s) { return bez([2, 3.5], [2 + 15 * s, 2], [2 + 6 * s, -18], [2, -30], 30); };
      solid.push(drop(-1).concat([[2, 3.5]]));
      outline.push(drop(1));
    }
    solid.forEach(function (p) { out.push(P(p, 'blue', 4, { group: 'sculpt' })); });
    outline.forEach(function (p) {
      along(p, 3.4).forEach(function (q) { out.push(P(circle(q[0], q[1], 1.05), 'orange', 5, { group: 'ar' })); });
    });
    return out;
  };

  M['flap-memory-tool'] = function (r) {
    var out = [P(rrect(-44, -46, 88, 84, 3), 'cream', 1, { scene: true })];
    out.push(P(circle(-18, -38, 2.4), 'ink', 3));
    out.push(P([circle(-18, -30, 5.2), circle(-18, -30, 3.6)], 'ink', 3.4));
    // the key, hanging from its ring
    var key = [];
    out.push(P([circle(-18, -15, 9.5), circle(-18, -18, 3.4)], 'deep', 3, { group: 'key' }));
    out.push(P(rect(-20.6, -6, 5.2, 38), 'deep', 3, { group: 'key' }));
    out.push(P(rect(-15.6, 20, 5, 4), 'deep', 3, { group: 'key' }));
    out.push(P(rect(-15.6, 26.5, 7, 4), 'deep', 3, { group: 'key' }));
    // the augmented tag: drawn in dots, floating above everything
    var tx = 6 + r() * 4, ty = -30 + r() * 6;
    var tag = rrect(tx, ty, 26, 18, 3);
    along(tag, 3.2, true).forEach(function (q) { out.push(P(rect(q[0] - 0.9, q[1] - 0.9, 1.8, 1.8), 'orange', 5, { group: 'tag' })); });
    along(bez([-13, -30], [-6, -36], [tx - 6, ty + 2], [tx, ty + 9], 20), 3.2).forEach(function (q) {
      out.push(P(circle(q[0], q[1], 0.75), 'orange', 5, { group: 'tag' }));
    });
    return out;
  };

  M['cyclic-voltammetry'] = function (r) {
    var out = [P(rrect(-46, -40, 92, 80, 2), 'white', 1, { scene: true })];
    for (var g = -40; g <= 40; g += 10) {
      out.push(P(rect(g - 0.25, -36, 0.5, 72), 'mist', 1.2, { scene: true, group: 'grid' }));
      if (g > -40 && g < 40) out.push(P(rect(-42, g * 0.9 - 0.25, 84, 0.5), 'mist', 1.2, { scene: true, group: 'grid' }));
    }
    out.push(P(rect(-42, 0, 84, 1.2), 'ink', 2));
    out.push(P(rect(-42, -36, 1.2, 72), 'ink', 2));
    function asym(x, c, wl, wr) { var w = x < c ? wl : wr; return Math.exp(-Math.pow((x - c) / w, 2)); }
    var pf = 6 + (r() - 0.5) * 6, pr = -6 + (r() - 0.5) * 6, loop = [];
    for (var x = -36; x <= 38; x += 1) loop.push([x, -(3 + 27 * asym(x, pf, 6, 17) + 0.06 * (x + 36))]);
    for (var x2 = 38; x2 >= -36; x2 -= 1) loop.push([x2, 3 + 21 * asym(x2, pr, 17, 6) - 0.04 * (x2 + 36)]);
    out.push(P(ribbon(loop, 2.6, true), 'blue', 3));
    var top = loop.reduce(function (a, b) { return b[1] < a[1] ? b : a; });
    out.push(P(circle(top[0], top[1], 2.6), 'orange', 4));
    return out;
  };

  M['dyson-airwrap-stand'] = function (r) {
    var out = [P(circle(0, 0, 40, 120), 'mist', 1, { scene: true })];
    out.push(P(ellipse(0, 32, 30, 6.5), 'deep', 2));
    out.push(P(rect(-4.5, -28, 9, 60), 'blue', 3, { shade: -0.05 }));
    // the bent shelf: one fold, a lit top facet and a shaded front face
    var top = [[-27, -13], [27, -13], [31, -20], [-23, -20]];
    var holes = [-14, 0, 14].map(function (x) { return ellipse(x + 2, -16.5, 4.2, 1.8, 28).reverse(); });
    out.push(P([top].concat(holes), 'blue', 3.6, { shade: 0.12, group: 'shelf' }));
    out.push(P(rect(-27, -13, 54, 4), 'blue', 3.6, { shade: -0.14, group: 'shelf' }));
    var hot = r() < 0.5 ? 0 : 2, xs = [-14, 14];
    xs.forEach(function (x, i) {
      out.push(P(rrect(x - 1.5, -42 + i * 4, 7, 26 - i * 4, 3.5), (i * 2 === hot) ? 'orange' : 'white', 4.3));
    });
    return out;
  };

  M['high-altitude-balloon'] = function (r, F) {
    var out = [];
    out.push(P(circle(0, 186, 146, 240), 'mist', 1, { scene: true }));
    out.push(P(circle(0, 190, 145, 240), 'blue', 1.6, { scene: true }));
    var bx = (r() - 0.5) * 8;
    out.push(P(circle(bx, -16, 22, 90), 'white', 4));
    out.push(P([[bx - 3, 5], [bx + 3, 5], [bx + 1.5, 9], [bx - 1.5, 9]], 'white', 4, { shade: -0.08 }));
    out.push(P(ribbon([[bx, 9], [bx + 0.6, 17], [bx - 0.4, 25]], 0.7), 'ink', 4));
    out.push(P(rrect(bx - 4.2, 25, 8.4, 7.2, 1), 'orange', 4.5));
    return out;
  };

  M['portable-electrocardiogram'] = function (r) {
    var out = [P(rrect(-46, -30, 92, 56, 3), 'cream', 1, { scene: true })];
    // the strip, with one fold where it curls off the end
    out.push(P(rect(-18, -12, 50, 17), 'white', 2.4));
    out.push(P([[32, -12], [42, -14], [44, 3], [32, 5]], 'white', 2.4, { shade: -0.1 }));
    var y0 = -3.5, beat = [[-16, y0], [-6, y0], [-3, y0 - 2.2], [0, y0], [2, y0 + 1.6], [4.5, y0 - 9.5], [7, y0 + 3.2], [9, y0], [14, y0 - 3], [19, y0], [30, y0]];
    var dense = [];
    for (var i = 0; i < beat.length - 1; i++) dense.push(beat[i]);
    dense.push(beat[beat.length - 1]);
    out.push(P(ribbon(dense, 1.15), 'orange', 3));
    out.push(P(rrect(-42, -22, 26, 36, 4), 'deep', 3.4));
    out.push(P(rrect(-38, -18, 18, 10, 1.5), 'mist', 3.9));
    out.push(P(circle(-29, 4.5, 3), 'white', 3.9));
    return out;
  };

  M['silly-bots'] = function (r) {
    var out = [P(circle(0, 0, 42, 120), 'mist', 1, { scene: true })];
    out.push(P(rrect(-24, 28, 48, 8, 2), 'ink', 2));
    out.push(P(rrect(-14, -6, 28, 34, 3), 'blue', 3));
    out.push(P(circle(-8, 22, 1.4), 'white', 3.4, { group: 'screws' }));
    out.push(P(circle(8, 22, 1.4), 'white', 3.4, { group: 'screws' }));
    var a = -0.75 - r() * 0.5, hub = [14, 4], tip = [hub[0] + Math.cos(a) * 22, hub[1] + Math.sin(a) * 22];
    out.push(P(limb(hub, tip, 4.4), 'white', 4));
    out.push(P(circle(hub[0], hub[1], 4), 'white', 4));
    out.push(P(rrect(-12, -30, 24, 22, 4), 'deep', 3.6));
    out.push(P(circle(0, -18.5, 5.2, 40), 'orange', 5));
    return out;
  };

  M['travel-assistant-blv'] = function (r) {
    var out = [P(circle(0, 0, 42, 120), 'mist', 1, { scene: true })];
    out.push(P(ribbon(bez([-27, 0], [-34, -14], [-40, -24], [-48, -40], 30), 0.9), 'ink', 3.4));
    var tag = [[-21, -15], [17, -15], [17, 15], [-21, 15], [-33, 6], [-33, -6]];
    out.push(P([tag, circle(-26, 0, 2.6).reverse()], 'kraft', 3));
    out.push(P([circle(-26, 0, 4.4), circle(-26, 0, 2.6)], 'white', 3.6));
    out.push(P(rect(8, -15, 9, 30), 'deep', 3.2));
    var n = r() < 0.5 ? 2 : 3;
    for (var i = 0; i < n; i++) {
      var r0 = 10 + i * 6.5, a = 0.62 - i * 0.06;
      var band = arcPts(20, 0, r0 + 2.4, r0 + 2.4, -a, a, 20).concat(arcPts(20, 0, r0, r0, a, -a, 20));
      out.push(P(band, 'orange', 4, { group: 'sound' }));
    }
    return out;
  };

  M['watson-fellowship'] = function (r, F) {
    var out = [P(wave(F, 8, 1.6, 46, r() * 6, 80), 'mist', 1, { scene: true })];
    out.push(P([[-40, 4], [40, 4], [33, 18], [-35, 18]], 'ink', 2.4));
    out.push(P(rect(-34, -16, 10, 20), 'white', 3.2));
    out.push(P(rect(-32.5, -12.5, 7, 2.2), 'deep', 3.6));
    var cols = ['blue', 'deep', 'mist', 'white', 'kraft', 'blue', 'deep', 'mist', 'kraft'];
    // shuffle, then exactly one orange box
    for (var i = cols.length - 1; i > 0; i--) { var j = Math.floor(r() * (i + 1)); var t = cols[i]; cols[i] = cols[j]; cols[j] = t; }
    var hot = Math.floor(r() * 10), k = 0;
    for (var row = 0; row < 2; row++) for (var c = 0; c < 5; c++) {
      var idx = row * 5 + c;
      if (row === 1 && (c === 0 || c === 4) && r() < 0.5) continue;
      var col = idx === hot ? 'orange' : cols[k++ % cols.length];
      out.push(P(rect(-20 + c * 11.2, -4 - row * 7.6, 10.4, 7), col, 3 + row * 0.5));
    }
    out.push(P(wave(F, 15, 1.8, 30, r() * 6, 90), 'blue', 4, { tear: true }));
    return out;
  };

  var ORDER = [
    'blv-data-statistics-codesign', 'capsmith', 'vibrotactile-touchscreen-modeling',
    'event-driven-spatiotemporal-media', 'legged-robots-cutaneous-inflation',
    'ar-sculpture-garden', 'flap-memory-tool', 'cyclic-voltammetry', 'dyson-airwrap-stand',
    'high-altitude-balloon', 'portable-electrocardiogram', 'silly-bots',
    'travel-assistant-blv', 'watson-fellowship'
  ];
  var LABEL = {
    'blv-data-statistics-codesign': 'BLV statistics',
    'capsmith': 'CapSmith',
    'vibrotactile-touchscreen-modeling': 'Vibrotactile',
    'event-driven-spatiotemporal-media': 'Spatiotemporal',
    'legged-robots-cutaneous-inflation': 'Robot skin',
    'ar-sculpture-garden': 'AR garden',
    'flap-memory-tool': 'AR memory',
    'cyclic-voltammetry': 'Voltammetry',
    'dyson-airwrap-stand': 'Dyson stand',
    'high-altitude-balloon': 'Balloon',
    'portable-electrocardiogram': 'ECG',
    'silly-bots': 'Silly Bots',
    'travel-assistant-blv': 'Travel assistant',
    'watson-fellowship': 'Watson year'
  };
  var CATEGORY = {};
  ORDER.forEach(function (s, i) { CATEGORY[s] = i < 5 ? 'research' : 'misc'; });

  window.PaperMotifs = {
    ORDER: ORDER, LABEL: LABEL, CATEGORY: CATEGORY,
    build: function (slug, r, frame) { return { pieces: (M[slug] || M['silly-bots'])(r, frame) }; }
  };
})();
