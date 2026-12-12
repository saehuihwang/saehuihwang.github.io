/* =========================================================
   Site behaviour. Progressive enhancement only: every page is
   complete without it (the `js` class on <html> is what hides
   staged content until it arrives). All motion respects
   prefers-reduced-motion.
   ========================================================= */
(function () {
  'use strict';
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var each = function (sel, fn, root) { Array.prototype.forEach.call((root || document).querySelectorAll(sel), fn); };
  // #capture: everything arrives at once at a fixed height, for full-page screenshots
  if (location.hash === '#capture') {
    reduce = true;
    each('.hello, .lost', function (el) { el.style.minHeight = '820px'; });
    each('.film', function (el) { el.style.height = '820px'; });
  }

  /* ---- light or dark ---- */
  each('.theme', function (btn) {
    btn.addEventListener('click', function () {
      var next = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      document.documentElement.setAttribute('data-theme', next);
      try { localStorage.setItem('theme', next); } catch (e) {}
    });
  });

  /* ---- staging: each group arrives in order, pens draw themselves ---- */
  each('[data-stage-group]', function (g) {
    each('[data-stage]', function (k, i) { k.style.setProperty('--i', Math.min(i, 8)); }, g);
  });
  function drawPens(root) {
    var pens = root.matches('svg.pen') ? [root] : root.querySelectorAll('svg.pen');
    Array.prototype.forEach.call(pens, function (svg) {
      if (svg.classList.contains('is-drawn')) return;
      var base = parseFloat(getComputedStyle(root).getPropertyValue('--i') || 0) * 70 + 120;
      each('path', function (p, i) { p.style.setProperty('--d', Math.round(base + Math.min(i, 30) * 22)); }, svg);
      svg.classList.add('is-drawn');
    });
  }
  var canWatch = 'IntersectionObserver' in window;
  var io = canWatch && new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (!e.isIntersecting) return;
      e.target.classList.add('is-in');
      drawPens(e.target);
      io.unobserve(e.target);
    });
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0 });
  each('[data-stage]', function (el) {
    if (reduce || !canWatch) { el.classList.add('is-in'); drawPens(el); } else io.observe(el);
  });
  each('svg.pen', function (svg) {               // pens outside a staged element still draw on arrival
    if (svg.closest('[data-stage]')) return;
    if (reduce || !canWatch) { svg.classList.add('is-drawn'); return; }
    var o = new IntersectionObserver(function (es) { if (es[0].isIntersecting) { drawPens(svg); o.disconnect(); } }, { threshold: .3 });
    o.observe(svg);
  });

  /* ---- the rail: the lit bit of track follows where you are ---- */
  var nav = document.querySelector('.rail__nav'), dot = document.querySelector('.rail__dot');
  function light(a) {
    if (!nav || !dot) return;
    if (!a) { dot.style.opacity = 0; return; }
    each('a', function (x) { x.removeAttribute('aria-current'); }, nav);
    a.setAttribute('aria-current', 'page');
    dot.style.opacity = 1;
    dot.style.height = a.offsetHeight + 'px';
    dot.style.transform = 'translateY(' + a.offsetTop + 'px)';
  }
  if (nav) {
    light(nav.querySelector('[aria-current]'));
    var spies = [].slice.call(nav.querySelectorAll('[data-spy]'))
      .map(function (a) { return { a: a, el: document.getElementById(a.dataset.spy) }; })
      .filter(function (s) { return s.el; });
    if (spies.length > 1) {
      var ticking = false;
      var tick = function () {
        ticking = false;
        var y = window.innerHeight * 0.4, cur = spies[0];
        spies.forEach(function (s) { if (s.el.getBoundingClientRect().top < y) cur = s; });
        if (cur.a.getAttribute('aria-current') !== 'page') light(cur.a);
      };
      window.addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(tick); } }, { passive: true });
      tick();
    }
    window.addEventListener('resize', function () { light(nav.querySelector('[aria-current]')); });
  }

  /* ---- right now at Stanford ---- */
  var clock = document.querySelector('.clock'), sky = document.querySelector('.sky');
  function now() {
    var d = new Date();
    clock.textContent = d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', timeZone: 'America/Los_Angeles' }).toLowerCase();
    var h = +d.toLocaleString('en-US', { hour: 'numeric', hourCycle: 'h23', timeZone: 'America/Los_Angeles' });
    sky.innerHTML = (h >= 6 && h < 19)
      ? '<svg viewBox="0 0 16 16" fill="none" stroke="#E96629" stroke-width="1.3" stroke-linecap="round"><circle cx="8" cy="8" r="3"/><path d="M8 1.5v1.6M8 12.9v1.6M1.5 8h1.6M12.9 8h1.6M3.4 3.4l1.1 1.1M11.5 11.5l1.1 1.1M3.4 12.6l1.1-1.1M11.5 4.5l1.1-1.1"/></svg>'
      : '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round"><path d="M12.5 10.2A5.2 5.2 0 0 1 5.8 3.5a5.2 5.2 0 1 0 6.7 6.7Z"/></svg>';
  }
  if (clock && sky) { now(); setInterval(now, 30000); }

  /* ---- project pages: show the layout grid (G) ---- */
  var key = document.querySelector('.gridkey');
  if (key) {
    var toggleGrid = function () { key.setAttribute('aria-pressed', String(document.body.classList.toggle('show-grid'))); };
    key.addEventListener('click', toggleGrid);
    window.addEventListener('keydown', function (e) {
      if ((e.key === 'g' || e.key === 'G') && !e.metaKey && !e.ctrlKey && !e.altKey && !/input|textarea|select/i.test(e.target.tagName) && !e.target.isContentEditable) toggleGrid();
    });
  }

  /* ---- films: one at a time, the title sets itself as it arrives ---- */
  var films = [].slice.call(document.querySelectorAll('.film'));
  if (films.length) {
    var dots = [].slice.call(document.querySelectorAll('.film__dots i'));
    if (canWatch) {
      var fio = new IntersectionObserver(function (es) {
        es.forEach(function (e) {
          if (e.isIntersecting) {
            e.target.classList.add('is-in');
            var i = films.indexOf(e.target);
            dots.forEach(function (d, j) { d.classList.toggle('on', i === j); });
          } else if (!reduce) {
            e.target.classList.remove('is-in');      // so it sets again when you come back
          }
        });
      }, { threshold: 0.55 });
      films.forEach(function (f) { fio.observe(f); });
    } else films.forEach(function (f) { f.classList.add('is-in'); });
    // the rail turns white while a film is under it
    var railY = function () { return window.innerWidth <= 860 ? 30 : window.innerHeight / 2; };
    var onFilm = function () {
      var y = railY();
      document.body.classList.toggle('on-dark', films.some(function (f) { var r = f.getBoundingClientRect(); return r.top <= y && r.bottom > y; }));
    };
    window.addEventListener('scroll', onFilm, { passive: true }); window.addEventListener('resize', onFilm); onFilm();
    films.forEach(function (f) {
      var btn = f.querySelector('.film__play');
      if (!btn) return;
      btn.addEventListener('click', function () {
        if (f.querySelector('iframe')) return;
        var ifr = document.createElement('iframe');
        ifr.src = 'https://www.youtube-nocookie.com/embed/' + f.dataset.id + '?autoplay=1&rel=0';
        ifr.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen'; ifr.allowFullscreen = true;
        ifr.title = btn.getAttribute('aria-label');
        f.appendChild(ifr);
      });
    });
  }

  /* ---- grid clips play like GIFs, but hold still under reduced motion ---- */
  if (reduce) [].forEach.call(document.querySelectorAll('.ex video'), function (v) { v.removeAttribute('autoplay'); v.pause(); });

  /* ---- the Watson essay: chapter colours, pinned strips ---- */
  var essay = document.querySelector('.essay');
  if (essay) {
    var chs = [].slice.call(essay.querySelectorAll('.es-cover, .es-ch'));
    var strips = [].slice.call(essay.querySelectorAll('.es-ch--strip'));
    var bar = document.querySelector('.es-progress i');
    var wide = window.matchMedia('(min-width: 861px)');
    var cur = null;
    var paint = function (force) {
      var mid = window.innerHeight / 2, at = chs[0];
      chs.forEach(function (c) { if (c.getBoundingClientRect().top <= mid) at = c; });
      if (at === cur && !force) return;
      cur = at;
      if (at.classList.contains('es-ch')) essay.style.backgroundColor = getComputedStyle(at).getPropertyValue('--chbg').trim();
      // the rail sits at mid-height on a wide screen and at the top on a phone
      var railAt = wide.matches ? at : chs.filter(function (c) { return c.getBoundingClientRect().top <= 30; }).pop() || chs[0];
      document.body.classList.toggle('on-dark', railAt.dataset.tone === 'dark');
    };
    var layoutStrips = function () {
      strips.forEach(function (sec) {
        var track = sec.querySelector('.es-track');
        var on = wide.matches && !reduce;
        sec.classList.toggle('is-pinned', on);
        sec.style.height = '';
        track.style.transform = '';
        if (!on) return;
        sec._dist = Math.max(0, track.scrollWidth - window.innerWidth + 40);
        sec.style.height = (window.innerHeight + sec._dist) + 'px';
      });
    };
    var move = function () {
      var vh = window.innerHeight;
      strips.forEach(function (sec) {
        if (!sec.classList.contains('is-pinned')) return;
        var t = Math.min(1, Math.max(0, -sec.getBoundingClientRect().top / (sec._dist || 1)));
        sec.querySelector('.es-track').style.transform = 'translate3d(' + (-t * sec._dist).toFixed(1) + 'px,0,0)';
      });
      if (bar) {
        var h = essay.offsetHeight - vh, top = -essay.getBoundingClientRect().top;
        bar.style.transform = 'scaleX(' + Math.min(1, Math.max(0, top / (h || 1))).toFixed(4) + ')';
      }
      paint();
    };
    var et = false;
    window.addEventListener('scroll', function () { if (!et) { et = true; requestAnimationFrame(function () { et = false; move(); }); } }, { passive: true });
    window.addEventListener('resize', function () { layoutStrips(); move(); paint(true); });
    each('.theme', function (b) { b.addEventListener('click', function () { setTimeout(function () { paint(true); }, 0); }); });
    each('img', function (img) { if (!img.complete) img.addEventListener('load', function () { layoutStrips(); move(); }, { once: true }); }, essay);
    layoutStrips(); move(); paint(true);
  }

  /* ---- project filters: show only the projects with that tag ---- */
  each('.ex-filters', function (bar) {
    var list = bar.nextElementSibling;
    if (!list) return;
    bar.addEventListener('click', function (e) {
      var b = e.target.closest('button');
      if (!b) return;
      var f = b.dataset.filter;
      each('button', function (x) { x.setAttribute('aria-pressed', String(x === b)); }, bar);
      each('.ex__item', function (it) {
        var show = !f || (' ' + it.dataset.tags + ' ').indexOf(' ' + f + ' ') > -1;
        it.hidden = !show;
        if (show) { it.classList.add('is-in'); drawPens(it); }
      }, list);
    });
  });

  /* ---- image galleries (dots) ---- */
  each('[data-gallery]', function (root) {
    var track = root.querySelector('[data-gallery-track]');
    var dots = [].slice.call(root.querySelectorAll('[data-gallery-dot]'));
    if (!track || !dots.length) return;
    dots.forEach(function (d, i) {
      d.addEventListener('click', function () {
        var s = track.children[i];
        if (s) track.scrollTo({ left: s.offsetLeft - track.offsetLeft, behavior: reduce ? 'auto' : 'smooth' });
      });
    });
    track.addEventListener('scroll', function () {
      requestAnimationFrame(function () {
        var mid = track.scrollLeft + track.clientWidth / 2, active = 0;
        [].slice.call(track.children).forEach(function (s, i) { if (s.offsetLeft - track.offsetLeft <= mid) active = i; });
        dots.forEach(function (d, i) { if (i === active) d.setAttribute('aria-current', 'true'); else d.removeAttribute('aria-current'); });
      });
    }, { passive: true });
  });

  /* ---- vertical decks: the slide nearest the middle comes forward ---- */
  var slides = [].slice.call(document.querySelectorAll('.deck__slide'));
  if (slides.length) {
    var dt = false;
    var focus = function () {
      dt = false;
      var mid = window.innerHeight / 2, best = null, bd = Infinity;
      slides.forEach(function (el) { var r = el.getBoundingClientRect(), d = Math.abs(r.top + r.height / 2 - mid); if (d < bd) { bd = d; best = el; } });
      slides.forEach(function (el) { el.classList.toggle('is-focus', el === best); });
    };
    window.addEventListener('scroll', function () { if (!dt) { dt = true; requestAnimationFrame(focus); } }, { passive: true });
    focus();
  }
})();
