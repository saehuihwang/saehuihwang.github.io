/* =========================================================
   press-mount.js — production.

   Takes the config saved out of /lab/press/ and applies it to the
   real page. One job:

     [data-press-plate]  a two-ink separation of a project image

   Everything here is PROGRESSIVE ENHANCEMENT. The
   <img> stays in the DOM and stay correct with JavaScript off, with
   the canvas off, or to a screen reader. The ink is decoration over
   content that already works — which, on this site in particular,
   is not a nicety.
   ========================================================= */
(function () {
  'use strict';

  var CFG = window.PRESS;
  if (!CFG || !window.Press) return;

  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* --- one palette, taken from the latest saved config -------------
     Production reads the palette from one place so the site cannot
     end up with four inks on a two-ink system. */
  function palette() {
    var p = (CFG.mark || CFG.plate).paper;
    return {
      ground: p.ground,
      inkA: p.inkA,
      inkB: p.inkB,
      overlapLift: p.overlapLift,
      lightAngle: p.lightAngle,
      lightFalloff: p.lightFalloff,
      grain: p.grain
    };
  }

  function configFor(mode) {
    var saved = CFG[mode];
    if (!saved) return null;
    var c = JSON.parse(JSON.stringify(saved));
    c.paper = palette();
    return c;
  }

  function dpr() { return Math.min(2, window.devicePixelRatio || 1); }

  /* ---------------------------------------------------------
     Plates
     --------------------------------------------------------- */

  function mountPlate(img) {
    var cfg = configFor('plate');
    if (!cfg) return;

    var run = function () {
      var box = img.getBoundingClientRect();
      var w = Math.round(box.width), h = Math.round(box.height);
      if (!w || !h) return;

      cfg.seed = hash(img.getAttribute('src') || '');

      var c = document.createElement('canvas');
      var k = dpr();
      c.width = w * k; c.height = h * k;
      c.className = 'plate__ink';
      c.setAttribute('aria-hidden', 'true');
      var ctx = c.getContext('2d');
      ctx.setTransform(k, 0, 0, k, 0, 0);

      // The separation fills its frame here: the paper margin belongs
      // to the page, not to every thumbnail.
      var local = JSON.parse(JSON.stringify(cfg));
      local.plate.margin = 0;
      local.plate.leadMargin = 0;
      local.plate.regMarks = false;
      local.plate.fit = 'cover';

      try {
        window.Press.render(ctx, w, h, local, img);
      } catch (e) {
        return; // a cross-origin image taints the canvas; leave the photo
      }
      img.parentNode.classList.add('plate--inked');
      img.parentNode.appendChild(c);
    };

    if (img.complete && img.naturalWidth) run();
    else img.addEventListener('load', run, { once: true });
  }

  function hash(str) {
    var h = 2166136261;
    for (var i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return (h >>> 0) % 1000000007;
  }

  /* ---------------------------------------------------------
     Mount, lazily. A separation is ~100ms of canvas work, so it
     waits until the thumbnail is near the viewport.
     --------------------------------------------------------- */

  function init() {
    var plates = [].slice.call(document.querySelectorAll('[data-press-plate]'));
    if (!plates.length) return;

    if (!('IntersectionObserver' in window)) {
      plates.forEach(mountPlate);
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        io.unobserve(e.target);
        mountPlate(e.target);
      });
    }, { rootMargin: '300px' });
    plates.forEach(function (p) { io.observe(p); });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  // Re-strike on resize so a plate never shows at the wrong scale.
  var t = null;
  window.addEventListener('resize', function () {
    if (reduce) return;
    clearTimeout(t);
    t = setTimeout(function () {
      [].forEach.call(document.querySelectorAll('.plate__ink'), function (c) { c.remove(); });
      [].forEach.call(document.querySelectorAll('[data-press-plate]'), mountPlate);
    }, 250);
  });
})();
