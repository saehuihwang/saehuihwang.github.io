/* Research posters: three ideas per paper. Each poster is a function
   returning markup; posters.css styles it; fit() sets the big words. */
(function () {
  'use strict';

  var fitl = function (l) { return '<span class="fit"><span>' + l + '</span></span>'; };
  var H = function (lines, cls) { return '<div class="stack ' + (cls || '') + '" aria-hidden="true">' + lines.map(fitl).join('') + '</div>'; };
  var T = function (s, cls) { return '<p class="ttl ' + (cls || '') + '">' + s + '</p>'; };
  var art = function (inner, cls) { return '<div class="art ' + (cls || '') + '" aria-hidden="true">' + inner + '</div>'; };
  var svg = function (vb, inner) { return '<svg viewBox="' + vb + '" preserveAspectRatio="xMidYMid meet">' + inner + '</svg>'; };
  var img = function (src, cls, style) { return '<img class="obj ' + (cls || '') + '" src="img/' + src + '.png" alt="" style="' + (style || '') + '">'; };
  function poster(paper, ground, inner, outside, cls) {
    return '<article class="poster ' + (cls || '') + '" data-ground="' + ground + '" aria-label="' + paper.title.replace(/<[^>]+>/g, '') + '"><div class="in">' + inner + '</div>' + (outside || '') + '</article>';
  }
  function foot(p, extra) {
    return '<div class="p-foot"><p class="au' + (p.many ? ' many' : '') + '">' + p.authors + '</p><p class="ven"><span>' + p.venue + '</span>' + (p.year ? '<span>' + p.year + '</span>' : '') + '</p></div>';
  }
  var rnd = (function (s) { return function () { s = (s * 1664525 + 1013904223) % 4294967296; return s / 4294967296; }; })(20261214);
  var arrow = function (id) { return '<defs><marker id="' + id + '" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path class="ink" d="M0 0L10 5L0 10z"/></marker></defs>'; };
  var num = function (x, y, n) { return '<circle class="ink" cx="' + x + '" cy="' + y + '" r="12"/><text class="lbl" x="' + x + '" y="' + (y + 4.5) + '" text-anchor="middle" style="fill:var(--g);font-size:13px">' + n + '</text>'; };
  var bot = function (x, y, acc) { return '<rect class="' + (acc ? 'acc' : 'ink') + '" x="' + (x - 11) + '" y="' + (y - 11) + '" width="22" height="22" rx="5"/>'; };

  /* ---------------- 1 · Event Driven Presentation ---------------- */
  var E = { title: 'Event Driven Presentation of Spatiotemporal Media for Blind and Low-Vision Audiences', authors: '<b>Saehui Hwang</b>, Sean Follmer', venue: 'Under submission' };
  var eWords = ['Event Driven', 'Presentation'], eRest = 'of Spatiotemporal Media for Blind and Low-Vision Audiences';

  function e1() { // the words themselves cut into events
    var slice = '<div class="slice">' + eWords.map(fitl).join('') + '</div>';
    return poster(E, 'navy',
      '<div class="e-slices stack" aria-hidden="true">' + slice + slice + slice +
        '<i class="cut" style="left:calc(36.5% - .55cqw)"></i><i class="cut" style="left:calc(67.5% - .55cqw)"></i></div>' +
      T(eRest, 'gap3') +
      art(svg('0 0 400 90',
        '<path class="s-ink" stroke-width="3.5" stroke-linecap="round" d="M0 52C30 22 60 82 96 52S150 22 180 52 236 82 266 52 330 22 360 52 392 70 400 60"/>' +
        '<rect class="acc" x="144" y="18" width="4.4" height="66"/><rect class="acc" x="268" y="18" width="4.4" height="66"/>' +
        '<text class="lbl" style="font-size:15px" x="72" y="12" text-anchor="middle">1</text><text class="lbl" style="font-size:15px" x="208" y="12" text-anchor="middle">2</text><text class="lbl" style="font-size:15px" x="334" y="12" text-anchor="middle">3</text>')) +
      foot(E));
  }
  function court(withPlay) {
    return '<rect class="s-ink" stroke-width="3" x="8" y="8" width="384" height="244" rx="3"/>' +
      '<rect class="s-ink" stroke-width="3" x="150" y="8" width="100" height="118"/><circle class="s-ink" stroke-width="3" cx="200" cy="126" r="40"/>' +
      '<path class="s-ink" stroke-width="3" d="M46 8V64A156 156 0 0 0 354 64V8"/><path class="s-ink" stroke-width="3" d="M178 22H222"/><circle class="s-ink" stroke-width="3" cx="200" cy="32" r="8"/>';
  }
  function e2() { // the tabletop court: robots run the play, numbered by event
    return poster(E, 'orange',
      H(eWords) + T(eRest, 'gap2') +
      art(svg('0 0 400 260', arrow('ar-e2') + court() +
        '<path class="s-ink" stroke-width="3" stroke-dasharray="2 8" stroke-linecap="round" marker-end="url(#ar-e2)" d="M96 196Q190 150 286 172"/>' +
        '<path class="s-ink" stroke-width="3" stroke-dasharray="2 8" stroke-linecap="round" marker-end="url(#ar-e2)" d="M236 110L262 142"/>' +
        '<path class="s-ink" stroke-width="3" stroke-dasharray="2 8" stroke-linecap="round" marker-end="url(#ar-e2)" d="M300 160Q290 90 216 52"/>' +
        bot(84, 204) + bot(300, 172, 1) + bot(230, 102) + bot(120, 92) +
        num(186, 156, 1) + num(268, 118, 2) + num(300, 96, 3)), 'gap2') +
      foot(E));
  }
  function e3() { // the play as a sequence of event frames
    var P = [ // three robots per frame: [x, y], the one that moves is accent
      { r: [[28, 98], [96, 84], [70, 50]], move: 0, path: 'M38 94Q66 80 86 84' },
      { r: [[28, 98], [96, 84], [70, 50]], move: 2, path: 'M70 60L82 74' },
      { r: [[28, 98], [96, 84], [82, 76]], move: 1, path: 'M96 74Q90 40 66 26' }
    ];
    var frames = P.map(function (f, i) {
      var x = i * 140;
      return '<g transform="translate(' + x + ' 6)"><rect class="s-ink" stroke-width="2.6" x="0" y="0" width="120" height="120" rx="8"/>' +
        '<path class="s-faint" stroke-width="2" d="M40 0V46H80V0M52 12H68"/>' +
        '<path class="s-ink" stroke-width="2.6" stroke-dasharray="2 6" stroke-linecap="round" marker-end="url(#ar-e3)" d="' + f.path + '"/>' +
        f.r.map(function (p, j) { return '<rect class="' + (j === f.move ? 'acc' : 'ink') + '" x="' + (p[0] - 8) + '" y="' + (p[1] - 8) + '" width="16" height="16" rx="4"/>'; }).join('') +
        '<text class="lbl" style="font-size:15px" x="60" y="148" text-anchor="middle">' + (i + 1) + '</text></g>';
    }).join('');
    return poster(E, 'cream', H(eWords) + T(eRest, 'gap2') + art(svg('0 0 400 160', arrow('ar-e3') + frames), 'gap3') + foot(E));
  }

  /* ---------------- 2 · CapSmith ---------------- */
  var C = { title: 'CapSmith: Contextual Refinement of Additive Text Captions for Video Storytelling', authors: '<b>Saehui Hwang</b>, Jean-Peïc Chou, Anh Truong', venue: 'C&amp;C ’26' };
  var cRest = 'Contextual Refinement of Additive Text Captions for Video Storytelling';
  var variants = ['you busy?', 'attention pls', 'sup hooman', 'don’t mind me'];

  function c1() { // the draft on the cat, its variations stacked above it
    return poster(C, 'orange',
      H(['CapSmith']) + T(cRest, 'gap1') +
      '<p class="au gap2">' + C.authors + '</p><p class="ven"><span>' + C.venue + '</span></p>' +
      '<div class="c-caps" aria-hidden="true">' + variants.map(function (v) { return '<span>' + v + '</span>'; }).join('') + '<strong>whatchadoin?</strong></div>',
      img('cat', '', 'left:0;bottom:0;width:100cqw'));
  }
  function c2() { // one draft, read for context and intent, branches into variations
    var ys = [28, 92, 158, 222];
    var chips = ys.map(function (y, i) {
      return '<path class="s-faint" stroke-width="2.4" d="M136 125C190 125 180 ' + y + ' 232 ' + y + '"/>' +
        '<rect class="acc" x="232" y="' + (y - 19) + '" width="168" height="38" rx="19"/>' +
        '<text x="316" y="' + (y + 6) + '" text-anchor="middle" style="fill:var(--g);font:italic 600 17px var(--display)">' + variants[i] + '</text>';
    }).join('');
    return poster(C, 'navy',
      H(['CapSmith']) + T(cRest, 'gap1') +
      art(svg('0 0 400 250', chips +
        '<rect class="s-ink" stroke-width="2.6" x="0" y="104" width="136" height="42" rx="21"/>' +
        '<text x="68" y="131" text-anchor="middle" style="fill:var(--t);font:italic 600 18px var(--display)">whatchadoin?</text>' +
        '<text class="lbl" x="0" y="80" style="font-size:11px;fill:var(--m)">Subject: Cat</text>' +
        '<text class="lbl" x="0" y="178" style="font-size:11px;fill:var(--m)">Augment: imagined</text><text class="lbl" x="0" y="193" style="font-size:11px;fill:var(--m)">inner thought</text>'), 'gap3') +
      foot(C));
  }
  function c3() { // the caption lives in the script, next to the line it answers
    return poster(C, 'cream',
      H(['CapSmith']) + T(cRest, 'gap1') +
      '<p class="c-script gap3"><span class="who">MAN<i>delighted</i></span>Morning, everyone. I just rolled out of bed . . . I’m still half-asleep. My cat woke me up earlier than I wanted . . . There you are.<mark>whatchadoin?</mark>Wanna say hi to the camera?</p>' +
      foot(C));
  }

  function c4() { // the paper's cat, four times, each frame with one of the suggested captions
    var cells = variants.map(function (v) { return '<figure class="c-cell"><img src="img/cat-frame.jpg" alt=""><figcaption>' + v + '</figcaption></figure>'; }).join('');
    return poster(C, 'orange', H(['CapSmith']) + T(cRest, 'gap1') + '<div class="c-grid" aria-hidden="true">' + cells + '</div>' + foot(C));
  }

  /* ---------------- 3 · Data and Statistics, Co-Design ---------------- */
  var D = { title: 'Promoting Comprehension and Engagement in Introductory Data and Statistics for Blind and Low-Vision Students: A Co-Design Study', many: true,
    authors: 'Danyang Fan, Olivia Tomassetti, Aya Mouallem, Gene S-H Kim, Shloke Nirav Patel, <b>Saehui Hwang</b>, Patricia Leader, Danielle Sugrue, Tristen Chen, Darren Reese Ou, Victor R Lee, Lakshmi Balasubramanian, Hariharan Subramonyam, Sile O’Modhrain, Sean Follmer', venue: 'CHI ’25' };
  var dPre = 'Promoting Comprehension and Engagement in Introductory', dPost = 'for Blind and Low-Vision Students: A <em>Co-Design</em> Study';

  function d1() { // tactile blocks make the histogram, standing on the words
    return poster(D, 'orange',
      T(dPre, 's') + '<div style="height:20cqw"></div>' +
      '<div class="d-word">' + img('blv-bars', 'bars') + H(['Data and', 'Statistics']) + '</div>' +
      T(dPost, 's em gap2') + foot(D));
  }
  function d2() { // four people around one table of materials
    var seats = [[200, 22, 'statistics teacher', 'middle', 0, -18], [372, 130, 'TVI', 'end', -2, -24], [200, 238, 'BLV student', 'start', 22, 5], [28, 130, 'BLV student', 'start', 2, -24]];
    return poster(D, 'navy',
      H(['Co-Design']) + T(dPre + ' <em>Data and Statistics</em> for Blind and Low-Vision Students', 's em gap2') +
      art(svg('0 0 400 260', '<circle class="s-ink" stroke-width="3" cx="200" cy="130" r="86"/>' +
        seats.map(function (s) { return '<circle class="acc" cx="' + s[0] + '" cy="' + s[1] + '" r="13"/><text class="lbl" style="font-size:12px" x="' + (s[0] + s[4]) + '" y="' + (s[1] + s[5]) + '" text-anchor="' + s[3] + '">' + s[2] + '</text>'; }).join('')) +
        img('blv-blocks', '', 'left:50%;top:50%;height:40%;transform:translate(-50%,-50%)'), 'gap2') +
      foot(D));
  }
  function d3() { // the mean, found by balancing blocks on a finger
    return poster(D, 'cream',
      T(dPre, 's') + '<div class="gap2">' + H(['Data and', 'Statistics']) + '</div>' +
      art(img('blv-ruler', '', 'left:-6cqw;width:100cqw;top:50%;transform:translateY(-50%)')) +
      T(dPost, 's em') + foot(D));
  }

  /* ---------------- 4 · Computational Modeling ---------------- */
  var V = { title: 'Computational Modeling of Non-Visual Vibrotactile Touchscreen Exploration', authors: '<b>Saehui Hwang</b>, Robert J. Moss, Danyang Fan, Sean Follmer', venue: 'CHI EA ’25' };
  var vWords = ['Computational', 'Modeling'], vRest = 'of Non-Visual Vibrotactile Touchscreen Exploration';
  var tri = '200,30 340,262 60,262';

  function v1() { // a finger traces the hidden triangle and circles a corner
    return poster(V, 'cream', H(vWords) + T(vRest, 'gap1') +
      art(svg('0 0 400 290',
        '<polygon class="s-acc" stroke-width="14" stroke-linejoin="round" points="' + tri + '"/>' +
        '<path class="s-ink" stroke-width="3.4" stroke-dasharray="1 9" stroke-linecap="round" d="M30 284C70 270 76 236 104 214S150 196 160 160 172 92 190 68C214 40 232 20 206 8 178 -2 168 34 198 44 232 54 240 20 212 12 188 6 182 32 202 34"/>' +
        '<circle class="s-acc" stroke-width="3" cx="200" cy="30" r="30" opacity=".55"/><circle class="s-acc" stroke-width="3" cx="200" cy="30" r="48" opacity=".28"/>' +
        '<circle class="ink" cx="202" cy="34" r="10"/>'), 'gap2') + foot(V));
  }
  function v2() { // the model's belief: many guessed triangles, one emerging
    var guesses = '';
    for (var i = 0; i < 64; i++) {
      var j = function (v, a) { return v + (rnd() - .5) * a; };
      guesses += '<polygon class="s-faint" stroke-width="1.6" stroke-linejoin="round" points="' +
        [j(200, 110), j(30, 60), j(340, 120), j(262, 70), j(60, 120), j(262, 70)].map(function (n) { return n.toFixed(1); }).join(' ') + '"/>';
    }
    return poster(V, 'navy', H(vWords) + T(vRest, 'gap1') +
      art(svg('0 0 400 290', guesses + '<polygon class="s-acc" stroke-width="10" stroke-linejoin="round" points="' + tri + '"/>'), 'gap2') + foot(V));
  }
  var HEAT = [[.76,.35,.17,.09,.04,0,0,0,0,0],[.5,.43,.33,.28,.17,.06,.01,0,0,0],[.28,.47,.46,.35,.18,.09,.02,0,0,0],[.12,.31,.43,.48,.37,.36,.06,0,0,0],[.04,.15,.31,.65,.87,.66,.16,.01,0,0],[0,.02,.38,.88,1,.82,.33,.03,0,0],[0,.28,.72,.56,.41,.67,.74,.22,0,0],[0,.67,.98,.76,.75,.76,1,.67,0,0],[0,0,0,0,0,0,0,0,0,0]];
  function v3() { // where the finger spent its time, cell by cell (values from the paper's figure)
    var cells = '';
    HEAT.forEach(function (row, r) { row.forEach(function (v, c) {
      cells += '<rect class="ink" x="' + (c * 34) + '" y="' + (r * 34) + '" width="30" height="30" rx="3" opacity="' + (0.08 + Math.pow(v, .8) * .92).toFixed(2) + '"/>';
    }); });
    return poster(V, 'orange', H(vWords) + T(vRest, 'gap1') + art(svg('0 0 336 302', cells), 'gap2') + foot(V));
  }

  /* ---------------- 5 · Cutaneous Inflation and Sensation ---------------- */
  var R = { title: 'Environmental Adaptability of Legged Robots with Cutaneous Inflation and Sensation', authors: 'Taekyoung Kim, Sudong Lee, Shinwon Chang, <b>Saehui Hwang</b>, Yong-Lae Park', venue: 'Adv. Intell. Syst.', year: '2023' };
  var rWords = ['Cutaneous', 'Inflation', 'and Sensation'], rWords2 = ['Cutaneous Inflation', 'and Sensation'], rPre = 'Environmental Adaptability of Legged Robots with';

  function r1() { // soft, inflated letters; the robot in its skin walks behind them
    return poster(R, 'navy', T(rPre) +
      art(img('robot-side', '', 'left:20cqw;bottom:-19cqw;width:58cqw;z-index:0'), '') +
      '<div class="r-word soft">' + H(rWords) + '</div>' + foot(R));
  }
  function r2() { // the skin floats it: the robot swims
    return poster(R, 'cream', T(rPre) + '<div class="soft gap2">' + H(rWords2) + '</div>' +
      art(img('robot-side', '', 'left:50%;bottom:6%;height:96%;transform:translateX(-50%)') +
        svg('0 0 400 120', '<path class="ink" opacity=".86" d="M-40 56C0 40 40 72 80 56S160 40 200 56 280 72 320 56 400 40 440 56V200H-40Z"/>' +
          '<path class="s-ink" style="stroke:var(--g)" stroke-width="3" stroke-linecap="round" opacity=".5" d="M20 86C50 76 80 96 110 86M220 100C250 90 280 110 310 100"/>'), 'gap2') +
      foot(R));
  }
  function r3() { // the skin feels: a bump shows up as a spike in the signal
    var pts = [], x;
    for (x = 0; x <= 300; x += 6) {
      var y = 60 + Math.sin(x / 9) * 2 + (rnd() - .5) * 4;
      [[70, 46], [150, 30], [232, 52]].forEach(function (s) { var d = Math.abs(x - s[0]); if (d < 16) y -= s[1] * (1 - d / 16); });
      pts.push(x + ' ' + y.toFixed(1));
    }
    return poster(R, 'orange', T(rPre) + '<div class="gap2">' + H(rWords2) + '</div>' +
      art(svg('0 0 400 90', '<polyline class="s-ink" stroke-width="3.2" stroke-linejoin="round" stroke-linecap="round" points="' + pts.join(' ') + '"/>' +
        '<circle class="acc" cx="150" cy="30" r="7"/>') +
        img('robot-front', '', 'right:0;bottom:-1cqw;height:96%'), 'gap2') +
      foot(R));
  }

  window.RESEARCH_POSTERS = [
    { slug: 'event-driven-spatiotemporal-media', pick: 2, name: 'Event Driven Presentation', v: [
      { name: 'Cut into events', note: 'The words themselves are cut where one event ends and the next begins; the continuous line below breaks at the same places.', html: e1 },
      { name: 'The tabletop court', note: 'Robots on a half court run the play, each move numbered as its own event.', html: e2 },
      { name: 'One play, three frames', note: 'The play shown as a sequence of event frames, the moving robot in accent.', html: e3 } ] },
    { slug: 'capsmith', pick: 3, name: 'CapSmith', v: [
      { name: 'The draft and its takes', note: 'The paper’s cat with the draft caption, the suggested variations stacked above it.', html: c1 },
      { name: 'Read, then vary', note: 'One draft, read for context and intent (labels from the paper), branches into variations.', html: c2 },
      { name: 'In the script', note: 'The caption sits in the script panel, next to the line it answers (lines from the paper’s figure).', html: c3 },
      { name: 'Four takes on one frame', note: 'The paper’s cat frame four times, each with one of the suggested captions where the draft sat.', html: c4 } ] },
    { slug: 'blv-data-statistics-codesign', pick: 2, name: 'Data and Statistics, Co-Design', v: [
      { name: 'A histogram of blocks', note: 'The tactile blocks from the study stand on the words as a histogram.', html: d1 },
      { name: 'Around one table', note: 'The co-design partners from the abstract around one table of tactile materials.', html: d2 },
      { name: 'Balanced on a finger', note: 'The study’s photo of blocks balanced on a ruler: the mean is where it balances.', html: d3 } ] },
    { slug: 'vibrotactile-touchscreen-modeling', pick: 1, name: 'Computational Modeling', v: [
      { name: 'Circling a corner', note: 'A finger traces the hidden triangle and circles a corner, the strategy the model reproduces.', html: v1 },
      { name: 'The belief narrows', note: 'Many guessed triangles, one emerging: the model’s belief about the shape.', html: v2 },
      { name: 'Where the finger went', note: 'Time spent per cell, from the paper’s heatmap.', html: v3 } ] },
    { slug: 'legged-robots-cutaneous-inflation', pick: 0, name: 'Cutaneous Inflation and Sensation', v: [
      { name: 'Inflated letters', note: 'The letters are set soft and round; the robot in its skin walks behind them.', html: r1 },
      { name: 'It floats', note: 'The skin’s buoyancy lets the robot swim.', html: r2 },
      { name: 'It feels', note: 'Contact shows up as a spike in the skin’s signal.', html: r3 } ] }
  ];

  // set each .fit line exactly as wide as its poster's column
  window.fitPosters = function (root) {
    (root || document).querySelectorAll('.poster .fit').forEach(function (el) {
      var inner = el.firstElementChild, box = el.closest('.in');
      var cs = getComputedStyle(box), avail = box.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
      if (!avail) return;
      el.style.fontSize = '100px';
      el.style.fontSize = (100 * avail / inner.getBoundingClientRect().width) + 'px';
    });
  };
})();
