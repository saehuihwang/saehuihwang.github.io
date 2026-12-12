/* v2 prototype — staging, pen drawings, the rail, films. Lab only. */
(function () {
  'use strict';
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  // #capture — everything arrived at once, at a fixed height (for full-page screenshots)
  var capture = location.hash === '#capture';
  if (capture) {
    reduce = true;
    var h = document.querySelector('.hello'); if (h) h.style.minHeight = '820px';
    [].forEach.call(document.querySelectorAll('.film'), function (f) { f.style.height = '820px'; });
  }

  /* ---- pen drawings: the papercut objects, as one ink line ---- */
  function rng(a) { return function () { a = (a + 0x6D2B79F5) >>> 0; var t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  if (window.PaperMotifs) {
    [].forEach.call(document.querySelectorAll('svg.pen[data-motif]'), function (svg) {
      var pieces = window.PaperMotifs.build(svg.dataset.motif, rng(7), { x0: -60, y0: -60, x1: 60, y1: 60 }).pieces;
      var html = '';
      pieces.forEach(function (p) {
        if (p.scene) return;
        p.rings.forEach(function (ring) {
          var cls = p.sheet === 'orange' ? 'class="hot" ' : '';
          var inside = function (q) { return Math.abs(q[0]) < 54 && Math.abs(q[1]) < 54; };
          if (ring.every(inside)) {
            html += '<path pathLength="1" ' + cls + 'd="M' + ring.map(function (q) { return q[0].toFixed(1) + ' ' + q[1].toFixed(1); }).join(' L') + ' Z"/>';
            return;
          }
          // a band that bleeds off the frame (sea, ground): draw only the edge you can see
          var run = [];
          ring.concat([ring[0]]).forEach(function (q) {
            if (inside(q)) { run.push(q); return; }
            if (run.length > 1) html += '<path pathLength="1" ' + cls + 'd="M' + run.map(function (r) { return r[0].toFixed(1) + ' ' + r[1].toFixed(1); }).join(' L') + '"/>';
            run = [];
          });
          if (run.length > 1) html += '<path pathLength="1" ' + cls + 'd="M' + run.map(function (r) { return r[0].toFixed(1) + ' ' + r[1].toFixed(1); }).join(' L') + '"/>';
        });
      });
      svg.innerHTML = html;
    });
  }

  /* ---- staging: each group arrives in order ---- */
  [].forEach.call(document.querySelectorAll('[data-stage-group]'), function (g) {
    var kids = g.querySelectorAll('[data-stage]');
    [].forEach.call(kids, function (k, i) { k.style.setProperty('--i', Math.min(i, 8)); });
  });
  function drawPens(root) {
    var pens = root.matches && root.matches('svg.pen') ? [root] : root.querySelectorAll('svg.pen');
    [].forEach.call(pens, function (svg) {
      if (svg.classList.contains('is-drawn')) return;
      var base = parseFloat(getComputedStyle(root).getPropertyValue('--i') || 0) * 70 + 120;
      [].forEach.call(svg.querySelectorAll('path'), function (p, i) { p.style.setProperty('--d', Math.round(base + Math.min(i, 30) * 22)); });
      svg.classList.add('is-drawn');
    });
  }
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (!e.isIntersecting) return;
      e.target.classList.add('is-in');
      drawPens(e.target);
      io.unobserve(e.target);
    });
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });
  [].forEach.call(document.querySelectorAll('[data-stage]'), function (el) {
    if (reduce) { el.classList.add('is-in'); drawPens(el); } else io.observe(el);
  });
  // pens that aren't inside a staged element still draw when they arrive
  [].forEach.call(document.querySelectorAll('svg.pen'), function (svg) {
    if (svg.closest('[data-stage]')) return;
    if (reduce) { svg.classList.add('is-drawn'); return; }
    var o = new IntersectionObserver(function (es) { if (es[0].isIntersecting) { drawPens(svg); o.disconnect(); } }, { threshold: .3 });
    o.observe(svg);
  });

  /* ---- the rail: the lit bit of track follows where you are ---- */
  var nav = document.querySelector('.rail__nav'), dot = document.querySelector('.rail__dot');
  function light(a) {
    if (!a || !dot) return;
    [].forEach.call(nav.querySelectorAll('a'), function (x) { x.removeAttribute('aria-current'); });
    a.setAttribute('aria-current', 'page');
    dot.style.height = a.offsetHeight + 'px';
    dot.style.transform = 'translateY(' + a.offsetTop + 'px)';
  }
  if (nav) {
    light(nav.querySelector('[aria-current]') || nav.querySelector('a'));
    var spies = [].slice.call(nav.querySelectorAll('[data-spy]')).map(function (a) { return { a: a, el: document.getElementById(a.dataset.spy) }; })
      .filter(function (s) { return s.el && !s.el.classList.contains('film'); });
    if (spies.length > 1) {
      var tick = function () {
        var y = window.innerHeight * 0.4, cur = spies[0];
        spies.forEach(function (s) { if (s.el.getBoundingClientRect().top < y) cur = s; });
        if (cur.a.getAttribute('aria-current') !== 'page') light(cur.a);
      };
      window.addEventListener('scroll', tick, { passive: true }); tick();
    }
    window.addEventListener('resize', function () { light(nav.querySelector('[aria-current]')); });
  }

  /* ---- right now at Stanford ---- */
  var clock = document.querySelector('.clock'), sky = document.querySelector('.sky');
  function now() {
    if (!clock) return;
    var d = new Date();
    clock.textContent = d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', timeZone: 'America/Los_Angeles' }).toLowerCase();
    var h = +d.toLocaleString('en-US', { hour: 'numeric', hour12: false, timeZone: 'America/Los_Angeles' });
    var day = h >= 6 && h < 19;
    sky.innerHTML = day
      ? '<svg viewBox="0 0 16 16" fill="none" stroke="#E96629" stroke-width="1.3" stroke-linecap="round"><circle cx="8" cy="8" r="3"/><path d="M8 1.5v1.6M8 12.9v1.6M1.5 8h1.6M12.9 8h1.6M3.4 3.4l1.1 1.1M11.5 11.5l1.1 1.1M3.4 12.6l1.1-1.1M11.5 4.5l1.1-1.1"/></svg>'
      : '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round"><path d="M12.5 10.2A5.2 5.2 0 0 1 5.8 3.5a5.2 5.2 0 1 0 6.7 6.7Z"/></svg>';
  }
  now(); setInterval(now, 30000);

  /* ---- project page: show the grid ---- */
  var key = document.querySelector('.gridkey');
  function toggleGrid() { var on = document.body.classList.toggle('show-grid'); if (key) key.setAttribute('aria-pressed', String(on)); }
  if (key) key.addEventListener('click', toggleGrid);
  window.addEventListener('keydown', function (e) {
    if (key && (e.key === 'g' || e.key === 'G') && !e.metaKey && !e.ctrlKey && !/input|textarea/i.test(e.target.tagName)) toggleGrid();
  });

  /* ---- films: one at a time, the title sets itself as it arrives ---- */
  var films = [].slice.call(document.querySelectorAll('.film'));
  if (films.length) {
    var dots = [].slice.call(document.querySelectorAll('.film__dots i'));
    var fio = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (e.isIntersecting) {
          e.target.classList.add('is-in');
          var i = films.indexOf(e.target);
          dots.forEach(function (d, j) { d.classList.toggle('on', i === j); });
        } else if (!reduce) {
          e.target.classList.remove('is-in');      // so it sets again next time you come back
        }
      });
    }, { threshold: 0.55 });
    films.forEach(function (f) { fio.observe(f); });
    films.forEach(function (f) {
      f.querySelector('.film__play').addEventListener('click', function () {
        var ifr = document.createElement('iframe');
        ifr.src = 'https://www.youtube-nocookie.com/embed/' + f.dataset.id + '?autoplay=1&rel=0';
        ifr.allow = 'autoplay; encrypted-media; picture-in-picture'; ifr.allowFullscreen = true;
        ifr.title = f.querySelector('.film__title').textContent;
        f.appendChild(ifr);
      });
    });
  }
})();
