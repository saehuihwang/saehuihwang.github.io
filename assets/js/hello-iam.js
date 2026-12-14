/* The hello's "I am …" at the end of the bio: one identity at a time, each with its own embroidery round the photo.
   The stitches are drawn by assets/js/iam.js; the kept version of each word comes from
   _data/hello-iam.json (made in lab/hello-photo/iam/). A word without a kept version uses
   the first variation the lab shows for it.
   The word rolls up out of its slot as the next rises in, every few seconds; it pauses while you
   point at the photo or the word. With reduced motion the words only crossfade. */
(function () {
  var root = document.querySelector('[data-iam]');
  if (!root || !window.IAM) return;
  var photo = root.querySelector('.hello__photo'), base = photo.querySelector('img'), slot = root.querySelector('.hello__word');
  var kept = {};
  try { kept = JSON.parse(document.getElementById('hello-iam').textContent) || {}; } catch (e) {}
  var WORDS = [   /* Saehui's words, as written */
    { id: 'stem', word: 'a proud woman in STEM', cfg: { word: 'stem', seed: 1000, motif: 'braces' } },
    { id: 'cinephile', word: 'a cinephile', cfg: { word: 'cinephile', seed: 1100 } },
    { id: 'foodie', word: 'a foodie', cfg: { word: 'foodie', seed: 1200 } },
    { id: 'francophile', word: 'a francophile', cfg: { word: 'francophile', seed: 1300 } },
    { id: 'fitness', word: 'a fitness instructor', cfg: { word: 'fitness', seed: 1400 } }
  ];
  WORDS.forEach(function (w) { if (kept[w.id]) w.cfg = kept[w.id]; });

  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var n = WORDS.length, i = 0, timer = null, held = false, inView = true, painted = [];
  var canvases = WORDS.map(function () {
    var c = document.createElement('canvas'); c.setAttribute('aria-hidden', 'true'); photo.appendChild(c); return c;
  });

  function paint(k) {
    if (painted[k]) return;
    var c = canvases[k], px = Math.min(1860, Math.round(photo.clientWidth * (window.devicePixelRatio || 1)));
    c.width = px; c.height = Math.round(px * IAM.H / IAM.W);
    IAM.render(WORDS[k].cfg, c, base);
    painted[k] = true;
  }
  var EASE = 'cubic-bezier(.19, 1, .22, 1)', ROLL = 520;
  function roll(text) {   /* the old word rises out of the slot, the new one rises in from below */
    var old = slot.lastElementChild, next = document.createElement('span');
    if (!old || old.textContent === text) { slot.textContent = ''; next.textContent = text; slot.appendChild(next); return; }
    slot.style.width = old.offsetWidth + 'px';
    old.classList.add('is-out');
    next.textContent = text; slot.appendChild(next);
    var to = next.offsetWidth;
    requestAnimationFrame(function () { slot.style.width = to + 'px'; });
    var move = !reduce;
    old.animate(move ? [{ transform: 'none', opacity: 1, filter: 'blur(0)' }, { transform: 'translateY(-100%)', opacity: 0, filter: 'blur(2px)' }]
                     : [{ opacity: 1 }, { opacity: 0 }], { duration: move ? ROLL * .8 : 220, easing: EASE, fill: 'forwards' })
       .onfinish = function () { old.remove(); };
    next.animate(move ? [{ transform: 'translateY(100%)', opacity: 0, filter: 'blur(2px)' }, { transform: 'none', opacity: 1, filter: 'blur(0)' }]
                      : [{ opacity: 0 }, { opacity: 1 }], { duration: move ? ROLL : 220, easing: EASE });
    setTimeout(function () { if (slot.lastElementChild === next) slot.style.width = ''; }, ROLL + 80);
  }
  function show(k) {
    i = (k + n) % n; paint(i);
    canvases.forEach(function (c, m) { c.classList.toggle('is-on', m === i); });
    roll(WORDS[i].word);
  }
  function stop() { clearInterval(timer); timer = null; }
  function run() {
    stop();
    if (held || !inView || document.hidden) return;
    timer = setInterval(function () { show(i + 1); }, 2600);
  }
  /* draw the next one while nobody is waiting on it */
  var later = window.requestIdleCallback || function (f) { return setTimeout(f, 200); };
  function paintAhead() { for (var k = 0; k < n; k++) if (!painted[k]) { later(function () { paint(k); paintAhead(); }); return; } }

  [photo, slot].forEach(function (el) {
    el.addEventListener('mouseenter', function () { held = true; stop(); });
    el.addEventListener('mouseleave', function () { held = false; run(); });
  });
  document.addEventListener('visibilitychange', run);
  if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { inView = es[0].isIntersecting; run(); }).observe(root);

  function go() { show(0); run(); paintAhead(); }
  if (base.complete && base.naturalWidth) go(); else base.addEventListener('load', go);
})();
