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
    /* the lit window moves; its stitches stay put. The track's pattern starts 4px down,
       so shifting the dot's mask back by however far the dot moved lands it on the track's own. */
    var y = a.offsetTop;
    dot.style.height = a.offsetHeight + 'px';
    dot.style.transform = 'translateY(' + y + 'px)';
    dot.style.webkitMaskPosition = dot.style.maskPosition = 'center ' + (4 - y) + 'px';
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

  /* ---- projects: masonry that reads left to right ----
     Each entry spans as many 4px grid rows as it is tall, plus the gap,
     so the grid packs like columns but keeps the `order` across rows. */
  each('.ex', function (list) {
    if (!window.ResizeObserver) return;
    var GAP = 48, ROW = 4;
    list.classList.add('is-rows');
    // offsetHeight, not a bounding rect: a card measured while it is
    // still growing in from scale(.6) would book 60% of the rows it
    // needs and spill over the card below for good.
    function size(it) { it.style.gridRowEnd = 'span ' + Math.ceil((it.offsetHeight + GAP) / ROW); }
    function place() {
      // Drop our own columns before counting them. A `grid-column: 2` left
      // over from a wider screen makes a second, implicit track, so reading
      // the grid back would answer "two columns" on a one-column screen and
      // keep answering it: the real track collapses to 0px and every entry
      // in it grows tall enough to run over the one below.
      var mine = [];
      each('.ex__item', function (it) {
        if (it.classList.contains('is-leaving')) return;
        it.style.gridColumn = '';
        if (!it.hidden) mine.push(it);
      }, list);
      var n = getComputedStyle(list).gridTemplateColumns.split(' ').length;
      mine.forEach(function (it, i) { it.style.gridColumn = String(i % n + 1); });
      // Heights are measured after the columns are settled: a card is a
      // different height in one column than in three, and its row span has
      // to come from the width it actually has.
      mine.forEach(size);
      seenW = list.clientWidth;
    }
    // The grid watches its own width as well as each entry's height, so a
    // column count that changes without a resize event -- a zoom, a
    // scrollbar arriving, a font landing late -- is laid out again rather
    // than left in the column count it had before.
    var seenW = -1;
    var ro = new ResizeObserver(function (es) {
      var again = false;
      es.forEach(function (e) {
        if (e.target === list) { if (list.clientWidth !== seenW) again = true; }
        else if (!e.target.hidden) size(e.target);
      });
      if (again) place();
    });
    each('.ex__item', function (it) { ro.observe(it); }, list);
    ro.observe(list);
    place();
    // after a filter, lay the new set out now (not a frame later), so its
    // final places can be measured for the glide
    list.addEventListener('ex:filtered', place);
    window.addEventListener('resize', place);
  });

  /* ---- project filters: show only the projects with that tag ----
     After jieruifang.com/explorations (MixItUp's defaults): cards that leave
     fade and shrink where they stood, cards that arrive fade and grow, and
     the ones that stay glide to their new places while the grid's height
     follows. A click mid-way starts from wherever the cards are. */
  each('.ex-filters', function (bar) {
    var list = bar.nextElementSibling;
    if (!list) return;
    var DUR = 550, EASE = 'cubic-bezier(.45, 0, .2, 1)', OUT = 'scale(.6)';
    var settle = function (it) {            // a leaving card, done with at once
      if (it._out) { it._out.cancel(); it._out = null; }
      it.classList.remove('is-leaving');
      it.style.position = it.style.left = it.style.top = it.style.width = '';
    };
    bar.addEventListener('click', function (e) {
      var b = e.target.closest('button');
      if (!b || b.getAttribute('aria-pressed') === 'true') return;
      var f = b.dataset.filter;
      each('button', function (x) { x.setAttribute('aria-pressed', String(x === b)); }, bar);
      var items = [].slice.call(list.querySelectorAll('.ex__item'));
      var move = !reduce && !!list.animate;
      var lr = list.getBoundingClientRect(), h0 = lr.height, first = new Map();
      // where everything is now, glides in flight included, then stop them
      items.forEach(function (it) {
        if (!it.hidden && !it.classList.contains('is-leaving')) first.set(it, it.getBoundingClientRect());
        if (it._glide) { it._glide.cancel(); it._glide = null; }
        if (it.classList.contains('is-leaving')) { settle(it); it.hidden = true; }
      });
      if (list._grow) { list._grow.cancel(); list._grow = null; }
      items.forEach(function (it) {
        var show = !f || (' ' + it.dataset.tags + ' ').indexOf(' ' + f + ' ') > -1;
        if (!show && first.has(it) && move) {   // leaves from where it stands
          var r = first.get(it);
          it.classList.add('is-leaving');
          it.style.position = 'absolute'; it.style.gridColumn = 'auto';
          it.style.left = (r.left - lr.left) + 'px'; it.style.top = (r.top - lr.top) + 'px'; it.style.width = r.width + 'px';
          it._out = it.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: OUT }], { duration: DUR * .55, easing: 'ease-out', fill: 'forwards' });
          it._out.onfinish = function () { settle(it); it.hidden = true; };
        } else it.hidden = !show;
        if (show && !it.classList.contains('is-in')) {   // arrive without the page's blur-in on top
          it.style.transition = 'none'; it.classList.add('is-in'); it.offsetWidth; it.style.transition = '';
          drawPens(it);
        }
      });
      list.dispatchEvent(new Event('ex:filtered'));
      if (!move) return;
      var h1 = list.getBoundingClientRect().height;
      if (Math.abs(h1 - h0) > 1) list._grow = list.animate([{ height: h0 + 'px' }, { height: h1 + 'px' }], { duration: DUR, easing: EASE });
      // and once the motion stops, lay the settled set out again. A click
      // part-way through measures cards that are still on their way, so the
      // spans it works out can be short; this is the pass that is always
      // taken with everything standing still.
      clearTimeout(list._settle);
      list._settle = setTimeout(function () { list.dispatchEvent(new Event('ex:filtered')); }, DUR + 60);
      items.forEach(function (it) {
        if (it.hidden || it.classList.contains('is-leaving')) return;
        var from = first.get(it), to = it.getBoundingClientRect();
        if (!from) {
          it._glide = it.animate([{ opacity: 0, transform: OUT }, { opacity: 1, transform: 'none' }], { duration: DUR, easing: EASE });
        } else if (Math.abs(from.left - to.left) + Math.abs(from.top - to.top) > 1) {
          it._glide = it.animate([{ transform: 'translate(' + (from.left - to.left) + 'px, ' + (from.top - to.top) + 'px)' }, { transform: 'none' }], { duration: DUR, easing: EASE });
        }
      });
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

  /* ---- home: the wheel glides from section to section ----
     After urjasrivastava.com, but the long sections stay readable: when
     the next section's top is within a screen, one wheel tick glides to
     it; until then (inside Research or Projects) the page scrolls as
     usual. Each film is its own stop. Wheel only, so touch, keys and the
     scrollbar are untouched; off under reduced motion. */
  if (document.body.classList.contains('is-home') && !reduce) {
    var stops = function () {
      return [].slice.call(document.querySelectorAll('#hello, #research, #projects, .home-films .film, #hi'))
        .map(function (el) { return Math.round(el.getBoundingClientRect().top + window.scrollY); });
    };
    var glide = null, settling = false, last = 0, QUIET = 140, DUR = 850;
    var ease = function (t) { return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
    var stop = function () { if (glide) { cancelAnimationFrame(glide.raf); glide = null; } };
    var go = function (to) {
      var from = window.scrollY, t0 = performance.now();
      glide = {};
      (function frame(now) {
        var k = Math.min(1, (now - t0) / DUR);
        window.scrollTo({ top: from + (to - from) * ease(k), behavior: 'instant' });
        if (k < 1) glide.raf = requestAnimationFrame(frame); else { glide = null; settling = true; }
      })(t0);
    };
    window.addEventListener('wheel', function (e) {
      if (e.ctrlKey || Math.abs(e.deltaY) < Math.abs(e.deltaX)) return;   // pinch-zoom, sideways
      var now = performance.now(), gap = now - last;
      last = now;
      // swallow the rest of the gesture (trackpad momentum) during a glide
      // and until the wheel has been still for a moment after it
      if (glide) { e.preventDefault(); return; }
      if (settling) { if (gap < QUIET) { e.preventDefault(); return; } settling = false; }
      var y = window.scrollY, vh = window.innerHeight, down = e.deltaY > 0, to = null;
      stops().forEach(function (s) {
        if (down ? (s > y + 1 && s - y <= vh + 2 && to === null) : (s < y - 1 && y - s <= vh + 2)) to = s;
      });
      if (to === null) return;                                             // reading inside a long section
      to = Math.min(to, document.documentElement.scrollHeight - vh);
      if (Math.abs(to - y) < 2) return;
      e.preventDefault();
      go(to);
    }, { passive: false });
    ['keydown', 'mousedown', 'touchstart'].forEach(function (ev) { window.addEventListener(ev, stop, { passive: true }); });
  }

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
