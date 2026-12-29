/* The hello's "I am also …" at the end of the bio: one identity at a time.
   The word rolls up out of its slot as the next rises in, every few seconds; it pauses while you
   point at it. With reduced motion the words only crossfade. */
(function () {
  var root = document.querySelector('[data-iam]');
  if (!root) return;
  var slot = root.querySelector('.hello__word');
  var WORDS = ['a proud woman in STEM', 'a cinephile', 'a foodie', 'a francophile', 'a fitness instructor'];   /* Saehui's words, as written */

  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var i = 0, timer = null, held = false, inView = true;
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
  function stop() { clearInterval(timer); timer = null; }
  function run() {
    stop();
    if (held || !inView || document.hidden) return;
    timer = setInterval(function () { i = (i + 1) % WORDS.length; roll(WORDS[i]); }, 2600);
  }

  slot.addEventListener('mouseenter', function () { held = true; stop(); });
  slot.addEventListener('mouseleave', function () { held = false; run(); });
  document.addEventListener('visibilitychange', run);
  if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { inView = es[0].isIntersecting; run(); }).observe(root);
  run();
})();
