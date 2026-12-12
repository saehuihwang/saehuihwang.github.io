/* =========================================================
   press/render.js — the deliverable.

   render(ctx, w, h, config) is a pure function of config.
   Every random value comes from a PRNG seeded with config.seed,
   so a saved config reproduces its image exactly.

   Nothing in production imports this file until a config is
   harvested. See RULES in DESIGN.md for why each constant is
   what it is.
   ========================================================= */
(function (root) {
  'use strict';

  /* ---------------------------------------------------------
     Seeded randomness
     --------------------------------------------------------- */

  function mulberry32(a) {
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // Integer hash -> [0,1). Used for lattice noise so the field is
  // reproducible at any sample point without storing it.
  function hash2(x, y, seed) {
    var h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(seed | 0, 2654435761);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  }

  function smoothstep(t) { return t * t * (3 - 2 * t); }

  // Bilinear value noise on an integer lattice.
  function valueNoise(x, y, seed) {
    var xi = Math.floor(x), yi = Math.floor(y);
    var xf = smoothstep(x - xi), yf = smoothstep(y - yi);
    var a = hash2(xi, yi, seed), b = hash2(xi + 1, yi, seed);
    var c = hash2(xi, yi + 1, seed), d = hash2(xi + 1, yi + 1, seed);
    return (a * (1 - xf) + b * xf) * (1 - yf) + (c * (1 - xf) + d * xf) * yf;
  }

  // Fractal noise. `gain` below 0.5 keeps the long wavelengths dominant,
  // which is what the physical processes actually produce.
  function fbm2(x, y, seed, octaves, lacunarity, gain) {
    var sum = 0, amp = 1, norm = 0, fx = x, fy = y;
    for (var i = 0; i < octaves; i++) {
      sum += amp * valueNoise(fx, fy, seed + i * 1013);
      norm += amp;
      amp *= gain;
      fx *= lacunarity; fy *= lacunarity;
    }
    return sum / norm;
  }

  // 1-D fractal noise sampled in ARC LENGTH, not in normalised t.
  // This is what makes undulation count scale with stroke length.
  function fbm1(x, seed, octaves, gain) {
    var sum = 0, amp = 1, norm = 0, f = x;
    for (var i = 0; i < octaves; i++) {
      var xi = Math.floor(f), xf = smoothstep(f - xi);
      var a = hash2(xi, 0, seed + i * 7919), b = hash2(xi + 1, 0, seed + i * 7919);
      sum += amp * (a * (1 - xf) + b * xf);
      norm += amp;
      amp *= gain; f *= 2;
    }
    return (sum / norm) * 2 - 1; // -1..1
  }

  /* ---------------------------------------------------------
     Colour
     --------------------------------------------------------- */

  function hexToRgb(hex) {
    var h = hex.replace('#', '');
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    return { r: parseInt(h.slice(0, 2), 16), g: parseInt(h.slice(2, 4), 16), b: parseInt(h.slice(4, 6), 16) };
  }

  function rgbToHex(c) {
    function p(v) { return ('0' + Math.max(0, Math.min(255, Math.round(v))).toString(16)).slice(-2); }
    return '#' + p(c.r) + p(c.g) + p(c.b);
  }

  // The honest overprint. A true multiply is too dark: the second ink
  // absorbs less because the first coat partly sealed the fibre.
  // `relief` lifts the product back toward the lighter of the two.
  function overprint(a, b, relief) {
    var A = hexToRgb(a), B = hexToRgb(b);
    var m = { r: A.r * B.r / 255, g: A.g * B.g / 255, b: A.b * B.b / 255 };
    var lift = relief == null ? 0.15 : relief;
    return rgbToHex({
      r: m.r + (Math.max(A.r, B.r) - m.r) * lift,
      g: m.g + (Math.max(A.g, B.g) - m.g) * lift,
      b: m.b + (Math.max(A.b, B.b) - m.b) * lift
    });
  }

  // Thin ink is both paler AND warmer. `t` 0 = full film, 1 = starved.
  function thinnedInk(hex, t, ground) {
    var ink = hexToRgb(hex), bg = hexToRgb(ground);
    var k = t * 0.55;                       // lift toward the paper
    var r = ink.r + (bg.r - ink.r) * k;
    var g = ink.g + (bg.g - ink.g) * k;
    var b = ink.b + (bg.b - ink.b) * k;
    var warm = t * 10;                      // a few degrees warmer
    return { r: r + warm, g: g + warm * 0.35, b: b - warm * 0.5 };
  }

  /* ---------------------------------------------------------
     Paper
     The ground is not a texture. It is a very low-contrast
     luminance gradient plus ink that is never pure black.
     --------------------------------------------------------- */

  function drawPaper(ctx, w, h, cfg) {
    var p = cfg.paper;
    ctx.save();
    ctx.fillStyle = p.ground;
    ctx.fillRect(0, 0, w, h);

    // 2-4% luminance ramp. A real sheet is never evenly lit.
    var a = (p.lightAngle * Math.PI) / 180;
    var dx = Math.cos(a), dy = Math.sin(a);
    var cx = w / 2, cy = h / 2, r = Math.max(w, h) * 0.75;
    var g = ctx.createLinearGradient(cx - dx * r, cy - dy * r, cx + dx * r, cy + dy * r);
    var k = p.lightFalloff / 100;
    g.addColorStop(0, 'rgba(255,255,255,' + k + ')');
    g.addColorStop(0.5, 'rgba(255,255,255,0)');
    g.addColorStop(1, 'rgba(0,0,0,' + k * 0.9 + ')');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
  }

  // Optional, and off by default. A tiled grain supplies the one thing
  // paper's appearance least consists of: high-frequency noise at
  // fixed opacity. Capped well below where it starts reading as dirt.
  function drawGrain(ctx, w, h, cfg) {
    var amt = cfg.paper.grain;
    if (amt <= 0) return;
    var tile = 220;
    var off = makeCanvas(tile, tile);
    var octx = off.getContext('2d');
    var img = octx.createImageData(tile, tile);
    var d = img.data;
    for (var i = 0; i < tile * tile; i++) {
      var v = hash2(i % tile, (i / tile) | 0, cfg.seed) * 255;
      d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = v;
      d[i * 4 + 3] = 255;
    }
    octx.putImageData(img, 0, 0);
    ctx.save();
    ctx.globalAlpha = amt;
    ctx.globalCompositeOperation = 'multiply';
    var pat = ctx.createPattern(off, 'repeat');
    ctx.fillStyle = pat;
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
  }

  function makeCanvas(w, h) {
    var c = document.createElement('canvas');
    c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h));
    return c;
  }

  /* =========================================================
     MODE: STAMP
     A hand-applied ink impression.

     The load-bearing fact: rubber is compliant, so under hand
     pressure the face spreads sideways and squeezes ink out to
     the PERIMETER of every stroke. A real impression is darker
     at the edge of a stroke than in its middle. That is the
     inverse of a drop shadow, and it is why no blur appears
     anywhere in this function.
     ========================================================= */

  function renderStamp(ctx, w, h, cfg) {
    var s = cfg.stamp, p = cfg.paper;
    var rnd = mulberry32(cfg.seed);
    var SS = 2;                                   // supersample

    // --- geometry ---------------------------------------------------
    var dim = measureDie(ctx, s);
    var tw = dim.tw, hasSub = dim.hasSub, dieW = dim.dieW, dieH = dim.dieH;

    var cw = Math.ceil((dieW + 44) * SS), ch = Math.ceil((dieH + 44) * SS);
    var art = makeCanvas(cw, ch);
    var actx = art.getContext('2d');
    actx.scale(SS, SS);
    actx.translate(22, 22);

    // --- the die artwork, drawn in solid white ----------------------
    actx.fillStyle = '#fff'; actx.strokeStyle = '#fff';
    actx.lineJoin = 'round'; actx.lineCap = 'round';

    if (s.shape !== 'none') {
      actx.lineWidth = s.borderWeight;
      actx.beginPath();
      if (s.shape === 'circle') {
        actx.arc(dieW / 2, dieH / 2, dieW / 2 - s.borderWeight / 2, 0, Math.PI * 2);
      } else {
        roundRect(actx, s.borderWeight / 2, s.borderWeight / 2,
          dieW - s.borderWeight, dieH - s.borderWeight, s.shape === 'round' ? 7 : 0);
      }
      actx.stroke();
    }

    // Main line. Rounded terminals: rubber cannot hold a sharp corner.
    actx.textBaseline = 'middle';
    actx.font = dieFont(s, 1);
    var mainY = hasSub ? dieH / 2 - s.size * 0.38 : dieH / 2;
    fillTracked(actx, s.text.toUpperCase(), dieW / 2 - tw / 2, mainY, s.tracking, s.size * s.gain);

    // The dater field. Separate rubber bands on a spindle: a plainer
    // condensed face, out of register with the frame, different density.
    var subMask = null;
    if (hasSub) {
      var sub = makeCanvas(cw, ch);
      var sctx = sub.getContext('2d');
      sctx.scale(SS, SS); sctx.translate(22, 22);
      sctx.fillStyle = '#fff'; sctx.textBaseline = 'middle';
      sctx.font = '500 ' + (s.size * 0.62) + 'px "Archivo Narrow", "Roboto Condensed", sans-serif';
      var sw = measureTracked(sctx, s.sub.toUpperCase(), s.tracking * 0.7);
      var bandDX = (rnd() - 0.5) * 2 * s.bandSlip;
      var bandDY = (rnd() - 0.5) * 2 * s.bandSlip;
      sctx.translate(dieW / 2 + bandDX, dieH / 2 + s.size * 0.46 + bandDY);
      sctx.rotate(((rnd() - 0.5) * 1.0 * Math.PI) / 180);
      sctx.strokeStyle = '#fff';
      fillTracked(sctx, s.sub.toUpperCase(), -sw / 2, 0, s.tracking * 0.7, s.size * s.gain * 0.8);
      // Band edges print as faint hairlines above and below the channel.
      if (s.bandEdges) {
        sctx.globalAlpha = 0.5;
        sctx.fillRect(-dieW / 2 + s.borderWeight + 4, -s.size * 0.46, dieW - s.borderWeight * 2 - 8, 0.6);
        sctx.fillRect(-dieW / 2 + s.borderWeight + 4, s.size * 0.46, dieW - s.borderWeight * 2 - 8, 0.6);
        sctx.globalAlpha = 1;
      }
      subMask = sctx.getImageData(0, 0, cw, ch);
      actx.drawImage(sub, 0, 0, cw / SS, ch / SS);
    }

    // --- border breaks ----------------------------------------------
    // 3-7 of them, jagged at both ends, never at the corners, and at
    // least 60% of the broken length falls in the low-pressure half.
    // Smooth-edged damage is the forensic signature of a duplicate.
    if (s.shape !== 'none' && s.borderBreaks > 0) {
      actx.globalCompositeOperation = 'destination-out';
      var theta = (s.pressureAngle * Math.PI) / 180;
      for (var i = 0; i < s.borderBreaks; i++) {
        var biasToWorn = rnd() < 0.68;
        var ang = biasToWorn
          ? theta + Math.PI + (rnd() - 0.5) * Math.PI
          : rnd() * Math.PI * 2;
        var pt = pointOnDie(ang, dieW, dieH, s.shape);
        var len = 3 + rnd() * 11;
        jaggedBite(actx, pt.x, pt.y, len, s.borderWeight * 2.4, ang, rnd);
      }
      actx.globalCompositeOperation = 'source-over';
    }

    // --- the ink simulation ------------------------------------------
    var src = actx.getImageData(0, 0, cw, ch);
    var out = actx.createImageData(cw, ch);
    inkPass(src, out, subMask, cw, ch, SS, cfg, s, p);

    var inked = makeCanvas(cw, ch);
    inked.getContext('2d').putImageData(out, 0, 0);

    // --- peripheral printing -----------------------------------------
    // Stray marks outside the artwork, on the high-pressure side.
    // The cheapest single thing that stops a mark reading as a graphic.
    if (s.peripheral > 0) {
      var pctx = inked.getContext('2d');
      pctx.save(); pctx.scale(SS, SS); pctx.translate(22, 22);
      var ink = hexToRgb(s.useInkB ? p.inkB : p.inkA);
      pctx.fillStyle = 'rgb(' + ink.r + ',' + ink.g + ',' + ink.b + ')';
      var th = (s.pressureAngle * Math.PI) / 180;
      for (var k = 0; k < s.peripheral; k++) {
        var a2 = th + (rnd() - 0.5) * 1.5;
        var pp = pointOnDie(a2, dieW, dieH, s.shape === 'none' ? 'rect' : s.shape);
        var ox = pp.x + Math.cos(a2) * (1 + rnd() * 5);
        var oy = pp.y + Math.sin(a2) * (1 + rnd() * 5);
        pctx.globalAlpha = 0.35 + rnd() * 0.5;
        pctx.beginPath();
        pctx.ellipse(ox, oy, 0.3 + rnd() * 1.1, 0.3 + rnd() * 0.9, rnd() * 3.14, 0, 6.3);
        pctx.fill();
      }
      // One mark in four shows a hairline from the die's trimmed edge.
      if (rnd() < 0.25) {
        pctx.globalAlpha = 0.18;
        var side = Math.floor(rnd() * 2);
        pctx.fillRect(side ? -2 : dieW + 1, 4 + rnd() * (dieH - 12), 0.8, 4 + rnd() * 14);
      }
      pctx.restore();
    }

    // --- strike -------------------------------------------------------
    // Rotation origin sits outside the mark, so rotating also displaces:
    // the forearm pivots somewhere out near the wrist.
    ctx.save();
    ctx.globalCompositeOperation = 'multiply';
    var pivotX = w / 2 - dieW * s.pivotDist;
    var pivotY = h / 2 + dieH * s.pivotDist * 0.6;
    ctx.translate(pivotX, pivotY);
    ctx.rotate((s.rotation * Math.PI) / 180);
    ctx.translate(-pivotX, -pivotY);
    ctx.drawImage(inked, w / 2 - dieW / 2 - 22, h / 2 - dieH / 2 - 22, cw / SS, ch / SS);
    ctx.restore();

    return { dieW: dieW, dieH: dieH };
  }

  // How big the die is. Pulled out of renderStamp so a caller can size
  // a canvas to the mark before drawing it.
  function measureDie(ctx, s) {
    var padX = 26, padY = 15;
    ctx.save();
    ctx.font = dieFont(s, 1);
    var tw = measureTracked(ctx, s.text.toUpperCase(), s.tracking);
    ctx.restore();
    var hasSub = !!(s.sub && s.sub.length > 0);
    var dieW = Math.max(tw + padX * 2, 120);
    var dieH = s.size + padY * 2 + (hasSub ? s.size * 0.8 : 0);
    if (s.shape === 'circle') { dieW = dieH = Math.max(dieW, dieH) * 1.05; }
    return { dieW: dieW, dieH: dieH, tw: tw, hasSub: hasSub };
  }

  // The per-pixel ink model.
  //
  // Alpha is BIMODAL: coverage is on or off, and breakup happens by
  // subtracting opaque shapes. What varies continuously is the COLOUR,
  // because ink film thickness changes hue and lightness, not coverage.
  function inkPass(src, out, subMask, cw, ch, SS, cfg, s, p) {
    var S = src.data, O = out.data, M = subMask ? subMask.data : null;

    // Edge weight. A small box blur stands in for an erosion: interior
    // pixels blur to ~1, perimeter pixels stay below it. The difference
    // is the squeeze ring.
    var blur = boxBlurAlpha(S, cw, ch, Math.max(1, Math.round(s.ringWidth * SS)));

    var inkHex = s.useInkB ? p.inkB : p.inkA;
    var theta = (s.pressureAngle * Math.PI) / 180;
    var ux = Math.cos(theta), uy = Math.sin(theta);
    var diag = Math.sqrt(cw * cw + ch * ch);
    var seed = cfg.seed;

    // Two noise scales, never one. Interior speckle is paper-fibre
    // scale and makes rounded isolated voids; edge breakup is coarser
    // and takes jagged bites out of the outline.
    var fineScale = 1 / (s.speckleScale * SS);
    var coarseScale = 1 / (s.biteScale * SS);

    for (var y = 0; y < ch; y++) {
      for (var x = 0; x < cw; x++) {
        var i = (y * cw + x) * 4;
        var a = S[i + 3] / 255;
        if (a < 0.02) { O[i + 3] = 0; continue; }

        // Pressure field: one direction for the whole mark, falling
        // from the heel to the toe. Everything obeys it.
        var proj = ((x - cw / 2) * ux + (y - ch / 2) * uy) / diag + 0.5;
        var press = 1 - (1 - s.pressureLow / 100) * proj;
        press = Math.max(0.05, Math.min(1, press));

        var edgeW = Math.max(0, a - blur[y * cw + x]);

        // Interior speckle — rounded voids where the sheet's valleys are.
        var nf = valueNoise(x * fineScale, y * fineScale, seed + 11);
        var speckleCut = 1 - s.speckle * (0.35 + 0.65 * (1 - press));
        var voided = nf > speckleCut;

        // Edge breakup — jagged bites, only near the outline.
        if (!voided && edgeW > 0.04) {
          var nc = fbm2(x * coarseScale, y * coarseScale, seed + 29, 3, 2.1, 0.55);
          if (nc > 1 - s.bite * (0.4 + 0.6 * (1 - press))) voided = true;
        }

        // Dropout — one coherent starved region with a smooth boundary,
        // where the hand rocked the die off the paper.
        if (!voided && s.dropout > 0) {
          var nd = fbm2(x * 0.0035 / SS, y * 0.0035 / SS, seed + 53, 2, 2, 0.5);
          if (nd + (press - 1) * 1.4 < s.dropout - 0.62) voided = true;
        }

        if (voided) { O[i + 3] = 0; continue; }

        // Colour. The squeeze ring lives here, not in the alpha.
        // The base film is what the hand laid down, starved toward the
        // toe of the rock; the ring is an ADDITION at the perimeter,
        // not a reduction everywhere else. Getting that the wrong way
        // round is what makes a mark read as outlined text.
        var base = s.inkLevel * (1 - (1 - press) * s.inkStarve);
        var film = base + s.ring * edgeW * 2.6;
        var t = Math.max(0, Math.min(1, 1 - film));

        // The dater field prints at its own density: different part,
        // different wear, different height.
        if (M && M[i + 3] > 40) t = Math.max(0, Math.min(1, t + s.bandDensity));

        var c = thinnedInk(inkHex, t, p.ground);
        O[i] = c.r; O[i + 1] = c.g; O[i + 2] = c.b;
        // Coverage carries through from the artwork's own antialiasing
        // at supersample resolution; the downsample turns a hard
        // physical boundary into a clean screen edge.
        O[i + 3] = S[i + 3];
      }
    }
  }

  function boxBlurAlpha(data, w, h, r) {
    var a = new Float32Array(w * h), tmp = new Float32Array(w * h);
    for (var i = 0; i < w * h; i++) a[i] = data[i * 4 + 3] / 255;
    var n = r * 2 + 1, x, y, k, sum;
    for (y = 0; y < h; y++) {
      sum = 0;
      for (k = -r; k <= r; k++) sum += a[y * w + Math.max(0, Math.min(w - 1, k))];
      for (x = 0; x < w; x++) {
        tmp[y * w + x] = sum / n;
        sum -= a[y * w + Math.max(0, Math.min(w - 1, x - r))];
        sum += a[y * w + Math.max(0, Math.min(w - 1, x + r + 1))];
      }
    }
    for (x = 0; x < w; x++) {
      sum = 0;
      for (k = -r; k <= r; k++) sum += tmp[Math.max(0, Math.min(h - 1, k)) * w + x];
      for (y = 0; y < h; y++) {
        a[y * w + x] = sum / n;
        sum -= tmp[Math.max(0, Math.min(h - 1, y - r)) * w + x];
        sum += tmp[Math.max(0, Math.min(h - 1, y + r + 1)) * w + x];
      }
    }
    return a;
  }

  function dieFont(s, scale) {
    var fam = s.face === 'condensed'
      ? '"Archivo Narrow", "Roboto Condensed", sans-serif'
      : s.face === 'serif'
        ? '"Instrument Serif", Georgia, serif'
        : '"Instrument Sans", "Helvetica Neue", sans-serif';
    return (s.weight || 600) + ' ' + s.size * (scale || 1) + 'px ' + fam;
  }

  function measureTracked(ctx, str, tracking) {
    var wsum = 0;
    for (var i = 0; i < str.length; i++) wsum += ctx.measureText(str[i]).width + tracking;
    return wsum - tracking;
  }

  // Stroke gain. The rubber spreads under load, so the printed stroke
  // is wider than the die's and every terminal rounds off — a rubber
  // die cannot hold a sharp corner. Thin elements gain proportionally
  // more, which is why hairlines fatten before they plug.
  function fillTracked(ctx, str, x, y, tracking, gain) {
    var cx = x;
    if (gain > 0) { ctx.lineWidth = gain; ctx.lineJoin = 'round'; ctx.lineCap = 'round'; }
    for (var i = 0; i < str.length; i++) {
      ctx.fillText(str[i], cx, y);
      if (gain > 0) ctx.strokeText(str[i], cx, y);
      cx += ctx.measureText(str[i]).width + tracking;
    }
  }

  function roundRect(ctx, x, y, w, h, r) {
    if (!r) { ctx.rect(x, y, w, h); return; }
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function pointOnDie(ang, w, h, shape) {
    if (shape === 'circle') {
      var r = w / 2;
      return { x: w / 2 + Math.cos(ang) * r, y: h / 2 + Math.sin(ang) * r };
    }
    // Project the angle onto the rectangle's perimeter.
    var dx = Math.cos(ang), dy = Math.sin(ang);
    var sx = dx === 0 ? 1e9 : (w / 2) / Math.abs(dx);
    var sy = dy === 0 ? 1e9 : (h / 2) / Math.abs(dy);
    var t = Math.min(sx, sy);
    return { x: w / 2 + dx * t, y: h / 2 + dy * t };
  }

  // A bite out of the border. Every vertex is jittered BOTH along the
  // rule and across it, so the two ends of the gap are as ragged as its
  // sides. This matters more than it looks: a duplicate reproduces
  // damage with smooth edges, an original die leaves rough, jagged
  // ones — so square-cut ends are the signature of a fake.
  function jaggedBite(ctx, x, y, len, wid, ang, rnd) {
    var steps = 9;
    var tx = -Math.sin(ang), ty = Math.cos(ang);   // along the rule
    var nx = Math.cos(ang), ny = Math.sin(ang);    // across it
    ctx.beginPath();
    for (var i = 0; i <= steps; i++) {
      var t = (i / steps - 0.5) * (1 + (rnd() - 0.5) * 0.45);
      var d = (rnd() - 0.25) * wid;
      var jx = x + tx * t * len + nx * d, jy = y + ty * t * len + ny * d;
      i === 0 ? ctx.moveTo(jx, jy) : ctx.lineTo(jx, jy);
    }
    for (var j = steps; j >= 0; j--) {
      var t2 = (j / steps - 0.5) * (1 + (rnd() - 0.5) * 0.45);
      var d2 = (rnd() + 0.35) * wid;
      ctx.lineTo(x + tx * t2 * len - nx * d2, y + ty * t2 * len - ny * d2);
    }
    ctx.closePath();
    ctx.fill();
  }

  /* =========================================================
     MODE: PLATE
     A two-ink risograph separation.

     Built as separations, not as a filter: each ink gets its own
     screen at its own angle, each plate drifts rigidly as one
     body, and both composite onto paper that has its own colour.
     ========================================================= */

  function renderPlate(ctx, w, h, cfg, image) {
    var pl = cfg.plate, p = cfg.paper;
    var rnd = mulberry32(cfg.seed);

    // No bleed. A riso sheet always shows paper margin, and the lead
    // edge margin is bigger than the others.
    var m = pl.margin, lead = pl.leadMargin;
    var areaX = m, areaY = lead, areaW = w - m * 2, areaH = h - lead - m;
    if (!image) {
      ctx.save();
      ctx.strokeStyle = 'rgba(0,0,0,.18)'; ctx.setLineDash([4, 4]);
      ctx.strokeRect(areaX, areaY, areaW, areaH);
      ctx.fillStyle = 'rgba(0,0,0,.35)';
      ctx.font = '13px "Instrument Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('drop an image, or pick one from the panel', w / 2, h / 2);
      ctx.restore();
      return;
    }

    // Fit, preserving aspect. 'cover' fills a fixed frame, which is what
    // a thumbnail needs so the separation and the photograph beneath it
    // crop identically; the lab's full sheet uses 'contain'.
    var scale = pl.fit === 'cover'
      ? Math.max(areaW / image.width, areaH / image.height)
      : Math.min(areaW / image.width, areaH / image.height);
    var iw = Math.round(image.width * scale), ih = Math.round(image.height * scale);
    var ix = areaX + (areaW - iw) / 2, iy = areaY + (areaH - ih) / 2;

    // Sample the source once at plate resolution.
    var samp = makeCanvas(iw, ih);
    var sctx = samp.getContext('2d');
    sctx.drawImage(image, 0, 0, iw, ih);
    var sdata = sctx.getImageData(0, 0, iw, ih).data;

    // Levels, applied before separating. This is a real prepress step,
    // not a filter: studios tell you to raise contrast before sending,
    // because a straight greyscale conversion prints too pale and a
    // dark original floods every plate.
    function lumAt(x, y) {
      x = Math.max(0, Math.min(iw - 1, x | 0));
      y = Math.max(0, Math.min(ih - 1, y | 0));
      var i = (y * iw + x) * 4;
      var l = (0.2126 * sdata[i] + 0.7152 * sdata[i + 1] + 0.0722 * sdata[i + 2]) / 255;
      l = (l - 0.5) * pl.contrast + 0.5 + pl.exposure;
      return Math.max(0, Math.min(1, l));
    }

    var inks = [
      { hex: p.inkA, angle: pl.angleA, gamma: pl.splitA, dir: 0 },
      { hex: p.inkB, angle: pl.angleB, gamma: pl.splitB, dir: 1 }
    ];

    // A cover fit overflows its frame, so the sheet has to clip it.
    ctx.save();
    if (pl.fit === 'cover') {
      ctx.beginPath();
      ctx.rect(areaX, areaY, areaW, areaH);
      ctx.clip();
    }

    for (var n = 0; n < inks.length; n++) {
      var ink = inks[n];
      var plate = makeCanvas(iw + 40, ih + 40);
      var pctx = plate.getContext('2d');
      pctx.translate(20, 20);
      pctx.fillStyle = ink.hex;

      var pitch = 96 / pl.lpi;                   // px between dot centres
      var ang = (ink.angle * Math.PI) / 180;
      var ca = Math.cos(ang), sa = Math.sin(ang);
      var reach = Math.ceil(Math.sqrt(iw * iw + ih * ih) / pitch) + 2;

      for (var gy = -reach; gy <= reach; gy++) {
        for (var gx = -reach; gx <= reach; gx++) {
          // Cell centre, rotated into image space.
          var cx = (gx * pitch) * ca - (gy * pitch) * sa + iw / 2;
          var cy = (gx * pitch) * sa + (gy * pitch) * ca + ih / 2;
          if (cx < -pitch || cy < -pitch || cx > iw + pitch || cy > ih + pitch) continue;

          var l = lumAt(cx, cy);
          var cov = Math.pow(1 - l, ink.gamma);

          // Dot gain. Uncoated stock prints a 50% tint at about 70%.
          cov = cov + pl.dotGain * cov * (1 - cov);

          // Flats are never flat: mottle at fibre scale plus streaking
          // along the feed axis with a long period.
          var mot = (fbm2(cx * 0.035, cy * 0.035, cfg.seed + n * 97, 3, 2, 0.5) - 0.5) * pl.mottle;
          var str = (valueNoise(cx * 0.004, 0, cfg.seed + n * 131) - 0.5) * pl.streak;
          cov = cov + mot + str;

          // The sheet lightens at the extreme lead edge.
          cov *= 1 - 0.3 * Math.max(0, 1 - cy / 26);

          // Tonal range is clamped: nothing above ~88% survives without
          // flooding, nothing under ~4% prints at all.
          cov = Math.max(0, Math.min(pl.ceiling, cov));
          if (cov < 0.04) continue;

          // Quantise the dot: a halftone cell has only so many
          // addressable positions, so radius steps rather than ramps.
          var steps = 14;
          var q = Math.round(cov * steps) / steps;
          var r = Math.sqrt(q) * pitch * 0.62;
          if (r < 0.18) continue;

          pctx.beginPath();
          pctx.arc(cx, cy, r, 0, 6.3);
          pctx.fill();
        }
      }

      // Misregistration. Rigid and per-plate: the whole ink layer moves
      // as one body, plus a fraction of a degree of skew. Never
      // per-element, never symmetric.
      var dx = n === 0 ? 0 : pl.misregX;
      var dy = n === 0 ? 0 : pl.misregY;
      var rot = n === 0 ? 0 : pl.misregRot;

      ctx.save();
      ctx.globalCompositeOperation = 'multiply';
      ctx.globalAlpha = pl.inkLevel;
      ctx.translate(ix + iw / 2 + dx, iy + ih / 2 + dy);
      ctx.rotate((rot * Math.PI) / 180);
      ctx.drawImage(plate, -iw / 2 - 20, -ih / 2 - 20);
      ctx.restore();
    }

    ctx.restore();

    // Registration marks in the margin, the way a proof sheet carries them.
    if (pl.regMarks) {
      ctx.save();
      ctx.strokeStyle = 'rgba(0,0,0,.3)';
      ctx.lineWidth = 0.5;
      [[areaX, areaY], [areaX + areaW, areaY], [areaX, areaY + areaH], [areaX + areaW, areaY + areaH]]
        .forEach(function (pt, idx) {
          var sx = idx % 2 ? -1 : 1, sy = idx > 1 ? -1 : 1;
          ctx.beginPath();
          ctx.moveTo(pt[0] - sx * 9, pt[1]); ctx.lineTo(pt[0] - sx * 2, pt[1]);
          ctx.moveTo(pt[0], pt[1] - sy * 9); ctx.lineTo(pt[0], pt[1] - sy * 2);
          ctx.stroke();
        });
      ctx.restore();
    }
  }

  /* =========================================================
     MODE: MARK
     The pen annotation layer.

     A real pen line has a SMOOTH CENTRELINE and ROUGH EDGES.
     All the high-frequency content lives in the two edges, which
     are noised independently; the path itself carries only the
     arc bias and a long-wavelength drift. Blur one of these at
     2px and it is still visibly, gently curved — which is the
     test a filter-wobbled line fails.
     ========================================================= */

  var MARK_KINDS = ['underline', 'wavy', 'bracket', 'circle', 'leader', 'tick', 'caret', 'strike'];

  function renderMarks(ctx, w, h, cfg) {
    var mk = cfg.mark, p = cfg.paper;
    var rnd = mulberry32(cfg.seed);
    var ink = mk.useInkB ? p.inkB : p.inkA;

    // Every mark on the page shares one arc-bias sign. This is the term
    // that makes a sheet read as ONE hand rather than twenty.
    var sign = mk.biasSign >= 0 ? 1 : -1;

    if (mk.kind !== 'sheet') {
      drawMark(ctx, mk.kind, w / 2, h / 2, Math.min(w * 0.6, 460), cfg, ink, sign, rnd);
      return;
    }

    // A sheet of every mark at once: the only honest way to judge
    // whether they read as one hand.
    var cols = 2, rows = 4;
    for (var i = 0; i < MARK_KINDS.length; i++) {
      var cx = (w / cols) * (i % cols) + w / cols / 2;
      var cy = (h / rows) * Math.floor(i / cols) + h / rows / 2;
      ctx.save();
      ctx.fillStyle = 'rgba(0,0,0,.33)';
      ctx.font = '10px "Archivo Narrow", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(MARK_KINDS[i].toUpperCase(), cx, cy + h / rows / 2 - 14);
      ctx.restore();
      drawMark(ctx, MARK_KINDS[i], cx, cy, Math.min(w / cols - 90, 300), cfg, ink, sign, rnd);
    }
  }

  function drawMark(ctx, kind, cx, cy, len, cfg, ink, sign, rnd) {
    var mk = cfg.mark;
    var seed = Math.floor(rnd() * 1e9);

    switch (kind) {
      case 'underline':
        strokePath(ctx, lineSpine(cx - len / 2, cy, cx + len / 2, cy, rnd, mk), cfg, ink, sign, seed, 'taper');
        break;
      case 'wavy':
        // The Grinnell distinction: a wavy underline and a straight one
        // mean different things. Worth keeping as two marks, not one.
        strokePath(ctx, wavySpine(cx, cy, len, mk, seed), cfg, ink, sign, seed, 'taper');
        break;
      case 'strike':
        strokePath(ctx, lineSpine(cx - len / 2, cy, cx + len / 2, cy, rnd, mk), cfg, ink, sign, seed, 'blunt');
        break;
      case 'bracket': {
        // Three strokes, arms of unequal length, splayed, spine bowed.
        var hh = len * 0.42, armT = len * (0.12 + rnd() * 0.06), armB = len * (0.12 + rnd() * 0.06);
        var x0 = cx - len * 0.22;
        strokePath(ctx, lineSpine(x0, cy - hh / 2, x0, cy + hh / 2, rnd, mk), cfg, ink, sign, seed, 'blunt');
        strokePath(ctx, lineSpine(x0 - 1.5, cy - hh / 2, x0 + armT, cy - hh / 2 - 2, rnd, mk), cfg, ink, sign, seed + 7, 'taper');
        strokePath(ctx, lineSpine(x0 - 1.5, cy + hh / 2, x0 + armB, cy + hh / 2 + 3, rnd, mk), cfg, ink, sign, seed + 13, 'taper');
        break;
      }
      case 'circle':
        // A tilted ellipse that does not close, finishing with a
        // tangential tail. One fast motion; the hand cannot land on
        // its own start.
        strokePath(ctx, ellipseSpine(cx, cy, len * 0.46, len * 0.2, rnd, mk), cfg, ink, sign, seed, 'tail');
        break;
      case 'leader': {
        // Thin, angled, arrowhead of two unequal strokes at unequal
        // angles. Never a symmetric isoceles triangle.
        var ax = cx + len * 0.34, ay = cy - len * 0.1;
        var bx = cx - len * 0.34, by = cy + len * 0.12;
        strokePath(ctx, lineSpine(ax, ay, bx, by, rnd, mk), cfg, ink, sign, seed, 'blunt');
        var th = Math.atan2(by - ay, bx - ax);
        var l1 = 9 + rnd() * 5, l2 = 9 + rnd() * 5;
        var s1 = 0.38 + rnd() * 0.2, s2 = 0.38 + rnd() * 0.2;
        strokePath(ctx, lineSpine(bx, by, bx - Math.cos(th - s1) * l1, by - Math.sin(th - s1) * l1, rnd, mk), cfg, ink, sign, seed + 3, 'taper');
        strokePath(ctx, lineSpine(bx, by, bx - Math.cos(th + s2) * l2, by - Math.sin(th + s2) * l2, rnd, mk), cfg, ink, sign, seed + 5, 'taper');
        break;
      }
      case 'tick': {
        var t1 = len * 0.12, t2 = len * 0.24;
        strokePath(ctx, lineSpine(cx - t1, cy, cx - t1 * 0.1, cy + t1 * 0.8, rnd, mk), cfg, ink, sign, seed, 'blunt');
        strokePath(ctx, lineSpine(cx - t1 * 0.15, cy + t1 * 0.85, cx + t2 * 0.7, cy - t2 * 0.7, rnd, mk), cfg, ink, sign, seed + 2, 'taper');
        break;
      }
      case 'caret': {
        var cwid = len * 0.1;
        strokePath(ctx, lineSpine(cx - cwid, cy + cwid * 0.9, cx, cy - cwid * 0.8, rnd, mk), cfg, ink, sign, seed, 'blunt');
        strokePath(ctx, lineSpine(cx, cy - cwid * 0.8, cx + cwid * 1.15, cy + cwid, rnd, mk), cfg, ink, sign, seed + 4, 'taper');
        break;
      }
    }
  }

  // --- spines (the ideal path, before bias, drift and edge noise) ---

  function lineSpine(x0, y0, x1, y1, rnd, mk) {
    // The hand overshoots its target, unevenly, and more at the exit.
    var dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy);
    var ux = dx / L, uy = dy / L;
    var o0 = L * mk.overshoot * (0.3 + rnd() * 0.5);
    var o1 = L * mk.overshoot * (0.6 + rnd() * 0.8);
    return { kind: 'line', x0: x0 - ux * o0, y0: y0 - uy * o0, x1: x1 + ux * o1, y1: y1 + uy * o1 };
  }

  function wavySpine(cx, cy, len, mk, seed) {
    return { kind: 'wavy', cx: cx, cy: cy, len: len, seed: seed };
  }

  function ellipseSpine(cx, cy, rx, ry, rnd, mk) {
    return {
      kind: 'ellipse', cx: cx, cy: cy, rx: rx, ry: ry,
      tilt: (-8 + rnd() * 16) * Math.PI / 180,
      start: rnd() * 6.28,
      // Overlaps itself, or gaps. Then a tail flies off tangentially.
      sweep: 6.283 + (rnd() < 0.62 ? 0.09 + rnd() * 0.17 : -(0.05 + rnd() * 0.12)),
      tail: 0.18 + rnd() * 0.22
    };
  }

  function samplePoints(spine, n) {
    var pts = [], i, t;
    if (spine.kind === 'line') {
      for (i = 0; i <= n; i++) {
        t = i / n;
        pts.push({ x: spine.x0 + (spine.x1 - spine.x0) * t, y: spine.y0 + (spine.y1 - spine.y0) * t });
      }
    } else if (spine.kind === 'wavy') {
      // A wavy underline is drawn, not generated. The period is set by
      // the hand's speed, so the cycle count scales with length — and
      // neither the amplitude nor the phase is constant, because a
      // clean sine is the loudest tell in the whole category.
      var cycles = Math.max(3, Math.round(spine.len / 26));
      for (i = 0; i <= n; i++) {
        t = i / n;
        var phase = t * cycles * 6.283 + fbm1(t * 3.1, spine.seed + 61, 2, 0.5) * 0.85;
        var amp = 2.6 * (1 + fbm1(t * 2.3, spine.seed + 83, 2, 0.5) * 0.4);
        pts.push({
          x: spine.cx - spine.len / 2 + spine.len * t,
          y: spine.cy + Math.sin(phase) * amp
        });
      }
    } else {
      var total = spine.sweep + spine.tail;
      for (i = 0; i <= n; i++) {
        var a = spine.start + (i / n) * total;
        var rx = spine.rx, ry = spine.ry;
        // The tail leaves the ellipse: radius grows past the sweep.
        var past = Math.max(0, (i / n) * total - spine.sweep);
        var grow = 1 + past * 1.1;
        var px = Math.cos(a) * rx * grow, py = Math.sin(a) * ry * grow;
        pts.push({
          x: spine.cx + px * Math.cos(spine.tilt) - py * Math.sin(spine.tilt),
          y: spine.cy + px * Math.sin(spine.tilt) + py * Math.cos(spine.tilt)
        });
      }
    }
    return pts;
  }

  function strokePath(ctx, spine, cfg, inkHex, sign, seed, ending) {
    var mk = cfg.mark;
    var N = 120;
    var pts = samplePoints(spine, N);

    // Arc length, so noise is sampled in rendered units and the
    // undulation count scales with the length of the stroke.
    var arc = [0], i;
    for (i = 1; i <= N; i++) arc[i] = arc[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
    var L = arc[N];
    if (L < 2) return;

    // Deviation budget, as a fraction of length and with a hard ceiling.
    var devMax = Math.min(L * mk.drift / 100, 2.6);
    var biasMax = L * mk.bias / 100 * sign;

    var left = [], right = [], dens = [];
    for (i = 0; i <= N; i++) {
      var t = i / N;
      var prev = pts[Math.max(0, i - 1)], next = pts[Math.min(N, i + 1)];
      var tx = next.x - prev.x, ty = next.y - prev.y;
      var tl = Math.hypot(tx, ty) || 1;
      var nx = -ty / tl, ny = tx / tl;

      // Low-frequency drift, base octave = the whole stroke.
      var drift = fbm1(arc[i] / L * 2.2, seed, 3, 0.45) * devMax;
      // Arc bias: a single consistent bow, same sign across the page.
      var bias = Math.sin(t * Math.PI) * biasMax;
      var off = drift + bias;

      var cxp = pts[i].x + nx * off, cyp = pts[i].y + ny * off;

      // Width. Entry ramps quadratically over a short distance; the
      // exit is a long cubic taper or a blunt stop — never the same
      // treatment at both ends.
      var wmul = 1;
      var inLen = 0.09, outLen = ending === 'taper' ? 0.24 : ending === 'tail' ? 0.3 : 0.03;
      if (t < inLen) { var u = t / inLen; wmul *= u * (2 - u); }
      if (t > 1 - outLen) {
        var v = (t - (1 - outLen)) / outLen;
        wmul *= ending === 'blunt' ? 1 : (1 - (v * v * v));
      }
      // Pressure peaks past the midpoint, not at it.
      var swell = 1 + (mk.widthRatio - 1) * Math.exp(-Math.pow((t - 0.6) / 0.42, 2));
      var hw = (mk.weight * swell * wmul) / 2;
      hw = Math.max(0.12, hw);

      // Edge noise, uncorrelated left and right. Correlated edge noise
      // is just centreline wobble wearing a costume.
      var eL = fbm1(arc[i] / 2.4, seed + 311, 2, 0.5) * mk.edgeRough;
      var eR = fbm1(arc[i] / 2.4, seed + 977, 2, 0.5) * mk.edgeRough;

      left.push({ x: cxp + nx * (hw + eL), y: cyp + ny * (hw + eL) });
      right.push({ x: cxp - nx * (hw + eR), y: cyp - ny * (hw + eR) });

      // Density: the hand slows where the path curves, and slow means
      // more ink. A blunt stop pools.
      var curv = i > 0 && i < N
        ? Math.abs(Math.atan2(next.y - pts[i].y, next.x - pts[i].x) - Math.atan2(pts[i].y - prev.y, pts[i].x - prev.x))
        : 0;
      var d = 0.78 + Math.min(0.22, curv * 2.2);
      if (ending === 'blunt' && t > 0.97) d = 1;
      dens.push(d);
    }

    // The shape, filled once so the alpha is uniform.
    ctx.save();
    ctx.globalCompositeOperation = 'multiply';
    ctx.beginPath();
    ctx.moveTo(left[0].x, left[0].y);
    for (i = 1; i <= N; i++) ctx.lineTo(left[i].x, left[i].y);
    for (i = N; i >= 0; i--) ctx.lineTo(right[i].x, right[i].y);
    ctx.closePath();
    var ink = hexToRgb(inkHex);
    ctx.fillStyle = 'rgba(' + ink.r + ',' + ink.g + ',' + ink.b + ',' + mk.inkLevel + ')';
    ctx.fill();

    // Density varies along the stroke; coverage does not. Painted with
    // source-atop so it only lands where ink already is.
    ctx.globalCompositeOperation = 'source-atop';
    for (i = 0; i < N; i++) {
      var a0 = left[i], b0 = right[i], a1 = left[i + 1], b1 = right[i + 1];
      ctx.beginPath();
      ctx.moveTo(a0.x, a0.y); ctx.lineTo(a1.x, a1.y);
      ctx.lineTo(b1.x, b1.y); ctx.lineTo(b0.x, b0.y);
      ctx.closePath();
      var k = dens[i];
      ctx.fillStyle = 'rgba(' + Math.round(ink.r + (255 - ink.r) * (1 - k) * 0.9) + ','
        + Math.round(ink.g + (255 - ink.g) * (1 - k) * 0.9) + ','
        + Math.round(ink.b + (255 - ink.b) * (1 - k) * 0.9) + ',1)';
      ctx.fill();
    }

    // Running dry: the centreline and the width survive, but the edges
    // go ragged and the interior opens into flecks. Appears first in
    // the fast, flat sections.
    if (mk.dryness > 0) {
      ctx.globalCompositeOperation = 'destination-out';
      var rr = mulberry32(seed + 4242);
      var count = Math.round(L * mk.dryness * 0.5);
      for (i = 0; i < count; i++) {
        var tt = 0.25 + rr() * 0.75;
        var idx = Math.round(tt * N);
        var pL = left[idx], pR = right[idx];
        var f = rr();
        ctx.beginPath();
        ctx.ellipse(pL.x + (pR.x - pL.x) * f, pL.y + (pR.y - pL.y) * f,
          0.25 + rr() * 0.6, 0.25 + rr() * 0.5, rr() * 3.1, 0, 6.3);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  /* ---------------------------------------------------------
     The one entry point. Pure in config.
     --------------------------------------------------------- */

  function render(ctx, w, h, cfg, image) {
    ctx.clearRect(0, 0, w, h);
    drawPaper(ctx, w, h, cfg);
    if (cfg.mode === 'stamp') renderStamp(ctx, w, h, cfg);
    else if (cfg.mode === 'plate') renderPlate(ctx, w, h, cfg, image);
    else renderMarks(ctx, w, h, cfg);
    drawGrain(ctx, w, h, cfg);
  }

  root.Press = {
    render: render,
    renderStamp: renderStamp,
    measureDie: measureDie,
    overprint: overprint,
    mulberry32: mulberry32,
    MARK_KINDS: MARK_KINDS
  };
})(window);
