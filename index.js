/* =========================================================================
   SM-Map navigator pages (index.html and index-1 … index-5)

   - Prints each section's image as a one-ink halftone
   - Keyboard: 1–9 (or two digits quickly) opens a section, arrow keys move,
     Enter opens, letters find a section by name, Shift + 1–5 switches page,
     Esc goes back to all maps
   ========================================================================= */
(function () {
  'use strict';

  var sheet = document.querySelector('.sheet');
  var secs = Array.prototype.slice.call(document.querySelectorAll('.sec'));
  var INK = [16, 17, 31];
  var GLIDE = 700;

  /* ---- Seams ------------------------------------------------------------ */

  // A small seeded generator: every seam is different, but the same on each visit
  function seeded(seed) {
    return function () {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };
  }

  // Straight on one side, ragged on the other
  function tear(rnd, vertical) {
    var pts = vertical ? ['0 0'] : ['0 0'], n = vertical ? 26 : 70, x = 0.7;
    for (var i = 0; i <= n; i++) {
      x = Math.max(0.35, Math.min(1, x + (rnd() - 0.5) * 0.55));
      var a = (100 * i / n).toFixed(1) + '%', b = (100 * x).toFixed(0) + '%';
      pts.push(vertical ? b + ' ' + a : a + ' ' + b);
    }
    pts.push(vertical ? '0 100%' : '100% 0');
    return 'polygon(' + pts.join(',') + ')';
  }

  document.querySelectorAll('.row').forEach(function (row, r) {
    row.style.setProperty('--tear', tear(seeded(r * 97 + 11), false));
    row.querySelectorAll('.sec').forEach(function (sec, c) {
      sec.dataset.ink = sheet.classList.contains('home') ? r * 3 + c : (c + r * 2) % 5;
      sec.style.setProperty('--tear', tear(seeded(r * 131 + c * 17 + 5), true));
      sec.style.setProperty('--tilt', ((r + c) % 2 ? 1.3 : -1.6) + 'deg');
      sec.style.setProperty('--type', (100 / row.querySelectorAll('.sec').length * 0.088 + 0.35).toFixed(2) + 'vw');
    });
  });

  secs.forEach(function (sec, i) {
    var key = document.createElement('span');
    key.className = 'sec-key';
    key.setAttribute('aria-hidden', 'true');
    key.textContent = i + 1;
    sec.appendChild(key);
  });

  // Slabs hug their text: a wrapped title otherwise keeps the full line width
  function hugLabels() {
    secs.forEach(function (sec) {
      var label = sec.querySelector('.sec-label');
      label.style.width = '';
      var range = document.createRange(), css = getComputedStyle(label);
      range.selectNodeContents(label);
      if (range.getClientRects().length < 2) return;
      label.style.width = Math.ceil(range.getBoundingClientRect().width / (sec.matches(':hover') ? 1.06 : 1) +
        parseFloat(css.paddingLeft) + parseFloat(css.paddingRight)) + 1 + 'px';
    });
  }
  if (document.fonts && document.fonts.load) document.fonts.load('20px "Rozha One"').then(hugLabels, hugLabels);
  else hugLabels();

  /* ---- Halftone --------------------------------------------------------- */

  // Clustered dots on a 45° screen: the darker the picture, the bigger the dot
  function print(sec) {
    var img = sec.querySelector('img');
    if (!img || !img.complete || !img.naturalWidth) return;
    var n = sec.parentNode.querySelectorAll('.sec').length;
    var w = Math.round(Math.max(sec.offsetWidth, sheet.clientWidth / n) * 1.5);
    var h = Math.round(sec.offsetHeight * 1.3);
    w = Math.min(w, sheet.clientWidth);
    if (!w || !h) return;

    var dpr = Math.min(2, window.devicePixelRatio || 1);
    var W = Math.round(w * dpr), H = Math.round(h * dpr);
    var canvas = sec.querySelector('canvas') || document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    canvas.style.width = w + 'px';
    canvas.style.height = h + 'px';
    var g = canvas.getContext('2d', { willReadFrequently: true });

    // cover, keeping India / the middle of the world in view
    var s = Math.max(W / img.naturalWidth, H / img.naturalHeight);
    var iw = img.naturalWidth * s, ih = img.naturalHeight * s;
    g.drawImage(img, (W - iw) / 2, (H - ih) * 0.42, iw, ih);

    var data;
    try { data = g.getImageData(0, 0, W, H); }
    catch (e) { return; }                       // opened from disk: the CSS version stays
    var px = data.data, N = W * H, lum = new Float32Array(N), hist = new Uint32Array(256), i;
    for (i = 0; i < N; i++) {
      var v = 0.3 * px[i * 4] + 0.59 * px[i * 4 + 1] + 0.11 * px[i * 4 + 2];
      lum[i] = v;
      hist[v | 0]++;
    }
    // stretch the tones so pale and dark pictures print alike
    var lo = 0, hi = 255, seen = 0;
    while (lo < 250 && (seen += hist[lo]) < N * 0.02) lo++;
    seen = 0;
    while (hi > lo + 20 && (seen += hist[hi]) < N * 0.02) hi--;

    var tint = getComputedStyle(sec).getPropertyValue('--tint').trim();
    tint = [1, 3, 5].map(function (k) { return parseInt(tint.slice(k, k + 2), 16); });

    var f = Math.PI * 2 / (6.4 * dpr) * Math.SQRT1_2, soft = 1 / (0.34 / dpr + 0.12);
    var cosA = new Float32Array(W + H), cosB = new Float32Array(W + H);
    for (i = 0; i < W + H; i++) { cosA[i] = Math.cos(i * f); cosB[i] = Math.cos((i - H) * f); }
    for (var y = 0, p = 0; y < H; y++) {
      for (var x = 0; x < W; x++, p++) {
        var t = (lum[p] - lo) / (hi - lo);
        t = t < 0 ? 0 : t > 1 ? 1 : t;
        var screen = 0.5 + 0.25 * (cosA[x + y] + cosB[x - y + H]);
        var dot = (t * 1.12 - 0.02 - screen) * soft + 0.5;
        dot = dot < 0 ? 0 : dot > 1 ? 1 : dot;
        var m = dot * 0.72 + t * 0.28, q = p * 4;     // mostly dots, a little plain tone
        px[q] = INK[0] + (tint[0] - INK[0]) * m;
        px[q + 1] = INK[1] + (tint[1] - INK[1]) * m;
        px[q + 2] = INK[2] + (tint[2] - INK[2]) * m;
      }
    }
    g.putImageData(data, 0, 0);
    if (!canvas.parentNode) sec.insertBefore(canvas, img.nextSibling);
    requestAnimationFrame(function () { sec.classList.add('printed'); });
  }

  secs.forEach(function (sec) {
    var img = sec.querySelector('img');
    if (!img) return;
    if (img.complete) print(sec); else img.addEventListener('load', function () { print(sec); });
  });

  var resizeTimer = 0, lastW = innerWidth, lastH = innerHeight;
  window.addEventListener('resize', function () {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(function () {
      // phone toolbars sliding in and out are not worth a reprint
      if (innerWidth === lastW && Math.abs(innerHeight - lastH) < 130) return;
      lastW = innerWidth; lastH = innerHeight;
      secs.forEach(print);
      hugLabels();
    }, 250);
  });

  /* ---- Opening a section ------------------------------------------------- */

  function open(sec) {
    if (sheet.classList.contains('going')) return;
    var c = sec.querySelector('canvas');
    if (c) sec.style.setProperty('--fill', Math.max(sheet.clientWidth / c.offsetWidth, innerHeight / c.offsetHeight, 1.15).toFixed(3));
    sec.classList.add('open');
    sec.parentNode.classList.add('open');
    sheet.classList.add('going');
    setTimeout(function () { location.href = sec.href; }, GLIDE);
  }

  sheet.addEventListener('click', function (e) {
    var sec = e.target.closest('.sec');
    if (!sec || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    open(sec);
  });

  // Back button: close up again
  window.addEventListener('pageshow', function () {
    sheet.classList.remove('going');
    document.querySelectorAll('.open, .picked').forEach(function (el) { el.classList.remove('open', 'picked'); });
  });

  // Phones: scroll the section links so the current one is in view
  var here = document.querySelector('.hub-sections [aria-current]');
  var strip = document.querySelector('.hub-nav');
  if (here && strip) strip.scrollLeft = Math.max(0, here.offsetLeft - 40);

  /* ---- Keyboard ---------------------------------------------------------- */

  var pages = Array.prototype.slice.call(document.querySelectorAll('.hub-sections a'));
  pages.forEach(function (a, i) { a.title = 'Shift + ' + (i + 1); });
  var digits = '', digitTimer = 0, query = '', queryTimer = 0;

  function pick(sec) {
    secs.forEach(function (s) { s.classList.toggle('picked', s === sec); });
    if (sec) sec.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }

  function current() {
    return document.querySelector('.sec.picked') || (document.activeElement.closest && document.activeElement.closest('.sec'));
  }

  // Nearest section in that direction, by position on screen
  function move(dx, dy) {
    var from = current();
    if (!from) { secs[0].focus(); return; }
    pick(null);
    var a = from.getBoundingClientRect(), best = null, bestD = Infinity;
    secs.forEach(function (s) {
      if (s === from) return;
      var b = s.getBoundingClientRect();
      var x = b.left + b.width / 2 - a.left - a.width / 2, y = b.top + b.height / 2 - a.top - a.height / 2;
      var ahead = dx ? x * dx : y * dy, side = Math.abs(dx ? y : x);
      if (ahead < 8 || (dx && side > a.height / 2)) return;
      var d = ahead + side * 2;
      if (d < bestD) { bestD = d; best = s; }
    });
    // at the end of a row, left and right carry on to the next one
    if (!best && dx) best = secs[(secs.indexOf(from) + dx + secs.length) % secs.length];
    (best || from).focus();
    (best || from).scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }

  function find() {
    pick(query ? secs.filter(function (s) {
      return s.querySelector('.sec-label').textContent.toLowerCase().indexOf(query) !== -1;
    })[0] : null);
  }

  document.addEventListener('keydown', function (e) {
    if (e.ctrlKey || e.metaKey || e.altKey) return;

    var digit = /^(?:Digit|Numpad)(\d)$/.exec(e.code || '');
    if (e.shiftKey && digit) {                                  // Shift + 1–5: another page
      var page = pages[digit[1] - 1];
      if (page) { e.preventDefault(); location.href = page.href; }
      return;
    }
    if (digit) {
      digits += digit[1];
      clearTimeout(digitTimer);
      var now = secs[parseInt(digits, 10) - 1];
      if (now) pick(now);
      digitTimer = setTimeout(function () {
        var sec = secs[parseInt(digits, 10) - 1];
        digits = '';
        if (sec) open(sec);
      }, secs.length > 9 ? 420 : 200);
      return;
    }

    var arrow = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (arrow) { e.preventDefault(); move(arrow[0], arrow[1]); return; }

    if (e.key === 'Enter') {
      var match = document.querySelector('.sec.picked');
      if (match) { e.preventDefault(); open(match); }
      return;
    }
    if (e.key === 'Escape') {
      if (query || document.querySelector('.sec.picked')) { query = ''; pick(null); return; }
      if (pages.length) location.href = 'index.html';
      return;
    }
    if (e.key === 'Backspace' && query) { e.preventDefault(); query = query.slice(0, -1); find(); return; }

    if (e.key.length === 1 && (query || e.key !== ' ')) {      // type a name to find it
      if (e.key === ' ') e.preventDefault();
      query += e.key.toLowerCase();
      clearTimeout(queryTimer);
      queryTimer = setTimeout(function () { query = ''; }, 1500);
      find();
    }
  });
})();
