/* =========================================================================
   SM-Map navigator pages (index.html and index-1 … index-5)

   - Cuts the torn seams between sections and gives each one its tint and number
   - Keyboard: 1–9 (or two digits quickly) opens a section, arrow keys move,
     Enter opens, Shift + 1–5 switches page, Esc goes back to all maps
   - Search: start typing (or press /) to find any map or place
   ========================================================================= */
(function () {
  'use strict';

  var sheet = document.querySelector('.sheet');
  var secs = Array.prototype.slice.call(document.querySelectorAll('.sec'));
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
    });
  });

  secs.forEach(function (sec, i) {
    var shade = document.createElement('span');
    shade.className = 'sec-shade';
    sec.insertBefore(shade, sec.querySelector('.sec-label'));

    var key = document.createElement('span');
    key.className = 'sec-key';
    key.setAttribute('aria-hidden', 'true');
    key.textContent = i + 1;
    sec.insertBefore(key, sec.querySelector('.sec-label'));
  });

  // Opened from the home page: its picture fades into this page once the sections have theirs
  if (window.SM_ARRIVE) {
    Promise.all(secs.map(function (sec) {
      var img = sec.querySelector('img');
      return img.decode ? img.decode().catch(function () {}) : null;
    })).then(SM_ARRIVE.done);
  }

  /* ---- Opening a section ------------------------------------------------- */

  // Home page: hands the opened section's picture to the next page, which starts from it (common/arrive.js)
  function leave(sec) {
    var note = { at: Date.now() };
    if (sec) {
      var img = sec.querySelector('img'), look = getComputedStyle(img);
      img.style.transform = look.transform;                     // hold still while the page changes
      img.style.transition = 'none';
      var b = img.getBoundingClientRect(), s = sec.getBoundingClientRect(), at = look.objectPosition.split(' ').map(parseFloat);
      var scale = Math.max(b.width / img.naturalWidth, b.height / img.naturalHeight);
      var w = img.naturalWidth * scale, h = img.naturalHeight * scale;
      note.src = img.currentSrc || img.src;
      try {                                                     // the picture itself, so that it is there at once
        var c = document.createElement('canvas'), pen = c.getContext('2d');
        c.width = c.height = 1;
        pen.drawImage(img, 0, 0, 1, 1);
        note.mean = 'rgb(' + Array.prototype.slice.call(pen.getImageData(0, 0, 1, 1).data, 0, 3).join(',') + ')';
        c.width = img.naturalWidth;
        c.height = img.naturalHeight;
        pen.drawImage(img, 0, 0);
        note.src = c.toDataURL('image/jpeg', 0.85);
      } catch (e) { /* opened from disk: the file is used */ }
      note.picture = { x: b.left + (b.width - w) * at[0] / 100, y: b.top + (b.height - h) * at[1] / 100, w: w, h: h };
      note.clip = [s.top, innerWidth - s.right, innerHeight - s.bottom, s.left];
      note.tint = getComputedStyle(sec, '::before').backgroundColor;
      note.duotone = getComputedStyle(sec, '::before').opacity;
      note.shade = getComputedStyle(sec.querySelector('.sec-shade')).opacity;
      if (!w) note = { at: note.at };
    }
    try { sessionStorage.setItem('arrive', JSON.stringify(note)); } catch (e) { /* the map just opens */ }
  }

  function open(sec, place) {
    if (sheet.classList.contains('going') || SM_STAGE.busy()) return;
    var map = SM_STAGE.routeOf(sec);
    if (map) {                                                  // a map opens on top of this page (shell.js)
      pick(null);
      SM_STAGE.go(place ? { t: map.t, key: map.key, p: place } : map, sec);
      return;
    }
    sec.classList.add('open');
    sec.parentNode.classList.add('open');
    sheet.classList.add('going');
    document.body.classList.add('going-on');
    setTimeout(function () {
      leave(sec);
      location.href = sec.href;
    }, GLIDE + 40);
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
    document.body.classList.remove('going-on', 'gone');
    secs.forEach(function (sec) { sec.querySelector('img').removeAttribute('style'); });
    closeSearch();
    document.querySelectorAll('.open, .picked').forEach(function (el) { el.classList.remove('open', 'picked'); });
  });

  // Phones: scroll the section links so the current one is in view
  var here = document.querySelector('.hub-sections [aria-current]');
  var strip = document.querySelector('.hub-nav');
  if (here && strip) strip.scrollLeft = Math.max(0, here.offsetLeft - 80);

  /* ---- Keyboard ---------------------------------------------------------- */

  var pages = Array.prototype.slice.call(document.querySelectorAll('.hub-sections a'));
  pages.forEach(function (a, i) { a.title = 'Shift + ' + (i + 1); });
  var digits = '', digitTimer = 0;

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

  document.addEventListener('keydown', function (e) {
    if (SM_STAGE.busy()) return;
    if (e.ctrlKey || e.metaKey || e.altKey || finder.contains(e.target)) return;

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
      if (document.querySelector('.sec.picked')) { pick(null); return; }
      if (pages.length) location.href = 'index.html';
      return;
    }
    if (e.key === '/') { e.preventDefault(); openSearch(); return; }
    // Any letter starts a search: the box takes focus now, so the letter lands in it
    if (e.key.length === 1 && e.key !== ' ' || e.key === 'Process') openSearch();
  });

  /* ---- Search ------------------------------------------------------------
     Finds pages, maps and the places on them. The names come from
     common/places.js (made by tools/build_places.js).
     ------------------------------------------------------------------------ */

  var MOST = 30;                                                // results shown at once
  var finder = document.createElement('div');
  finder.className = 'finder';
  finder.setAttribute('role', 'search');
  finder.innerHTML =
    '<div class="finder-bar">' +
      '<button class="finder-btn" type="button" tabindex="-1" aria-hidden="true" title="Search: just start typing">' +
        '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6"/><path d="M15 15l5.5 5.5"/></svg></button>' +
      '<input class="finder-input" type="text" placeholder="Search maps and places" role="combobox" aria-label="Search maps and places" ' +
        'aria-expanded="false" aria-controls="finder-list" aria-autocomplete="list" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="go">' +
    '</div>' +
    '<ul class="finder-list" id="finder-list" role="listbox" aria-label="Results" hidden></ul>' +
    '<p class="finder-none" role="status" hidden></p>';
  document.body.prepend(finder);

  var input = finder.querySelector('.finder-input');
  var results = finder.querySelector('.finder-list');
  var none = finder.querySelector('.finder-none');
  var index = null, hits = [], active = -1;

  // Lower case, without accents or punctuation
  function plain(text) {
    return text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f'’.]/g, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
  }

  function buildIndex() {
    index = [];
    var byKey = {};
    window.SM_SECTIONS.forEach(function (s) {
      var key = /[?&]selection=([^&]+)/.exec(s[1]);
      if (key) byKey[decodeURIComponent(key[1])] = s;
      index.push({ name: s[0], note: s[3] || 'All its maps', href: s[1], text: plain(s[0]), more: plain(s[2] + ' ' + s[3]), rank: 0 });
    });
    Object.keys(window.SM_PLACES).forEach(function (key) {
      var s = byKey[key];
      if (!s) return;
      window.SM_PLACES[key].forEach(function (name) {
        index.push({ name: name, note: s[0], href: s[1] + '&place=' + encodeURIComponent(name), text: plain(name), more: plain(s[0]), rank: 0.5 });
      });
    });
  }

  var loading = false;
  function loadNames() {
    if (index || loading) return;
    loading = true;
    var s = document.createElement('script');
    s.src = 'common/places.js?v=4';
    s.onload = function () { buildIndex(); if (input.value) search(); };
    s.onerror = function () { loading = false; s.remove(); };
    document.head.appendChild(s);
  }
  if (document.readyState === 'complete') loadNames(); else window.addEventListener('load', loadNames);

  // Lower is better, -1 is no match. Every word typed has to be there.
  function score(item, q, words) {
    var all = ' ' + item.text + ' ' + item.more;
    var inName = true;
    for (var i = 0; i < words.length; i++) {
      if (all.indexOf(words[i]) === -1) return -1;
      if (item.text.indexOf(words[i]) === -1) inName = false;
    }
    if (item.text === q) return item.rank;
    if (item.text.indexOf(q) === 0) return 1 + item.rank;
    if ((' ' + item.text).indexOf(' ' + q) !== -1) return 2 + item.rank;
    return (inName ? 3 : 4) + item.rank;
  }

  function search() {
    var q = plain(input.value);
    hits = [];
    if (q && index) {
      var words = q.split(' ');
      index.forEach(function (item, i) {
        var s = score(item, q, words);
        if (s !== -1) hits.push({ item: item, score: s, i: i });
      });
      hits.sort(function (a, b) { return a.score - b.score || a.i - b.i; });
      hits = hits.slice(0, MOST).map(function (h) { return h.item; });
    }
    results.textContent = '';
    hits.forEach(function (item, i) {
      var li = document.createElement('li');
      li.id = 'finder-' + i;
      li.setAttribute('role', 'option');
      var a = document.createElement('a');
      a.href = item.href;
      a.tabIndex = -1;
      a.draggable = false;
      a.className = item.rank ? 'place' : 'map';
      a.innerHTML = '<span class="finder-name"></span><span class="finder-note"></span>';
      a.firstChild.textContent = item.name;
      a.lastChild.textContent = item.note;
      li.appendChild(a);
      results.appendChild(li);
    });
    results.hidden = !hits.length;
    results.scrollTop = 0;
    none.hidden = !(q && index && !hits.length);
    none.textContent = none.hidden ? '' : 'No map or place called “' + input.value.trim() + '”';
    input.setAttribute('aria-expanded', String(!!hits.length));
    choose(hits.length ? 0 : -1);
  }

  function choose(i, still) {
    if (results.children[active]) results.children[active].removeAttribute('aria-selected');
    active = i;
    var li = results.children[i];
    if (!li) { input.removeAttribute('aria-activedescendant'); return; }
    li.setAttribute('aria-selected', 'true');
    input.setAttribute('aria-activedescendant', li.id);
    if (!still) li.scrollIntoView({ block: 'nearest' });
  }

  function go(item) {
    var map = SM_ROUTES.fromHref(item.href);
    var here = map ? SM_STAGE.find(map.key) : secs.filter(function (s) { return s.getAttribute('href') === item.href; })[0];
    closeSearch();
    if (map && !here) { SM_STAGE.go(map); return; }             // a map from another page
    if (here) { open(here, map && map.p); return; }                           // on this page: open its section
    document.body.classList.add('gone');                        // a page from elsewhere: through the dark
    setTimeout(function () { leave(); location.href = item.href; }, 260);
  }

  function openSearch() {
    if (sheet.classList.contains('going')) return;
    loadNames();
    pick(null);
    finder.classList.add('on');
    input.focus();
  }

  function closeSearch() {
    finder.classList.remove('on');
    input.value = '';
    search();
    input.blur();
  }

  finder.querySelector('.finder-btn').addEventListener('click', openSearch);
  input.addEventListener('focus', function () { finder.classList.add('on'); });
  input.addEventListener('input', search);
  input.addEventListener('keydown', function (e) {
    if (e.isComposing) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      if (hits.length) choose((active + (e.key === 'ArrowDown' ? 1 : -1) + hits.length) % hits.length);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (hits[active]) go(hits[active]);
    } else if (e.key === 'Escape') {
      e.preventDefault();
      closeSearch();
    } else if (e.key === 'Tab') closeSearch();
  });
  results.addEventListener('mousemove', function (e) {
    var li = e.target.closest('li');
    if (li) choose(Array.prototype.indexOf.call(results.children, li), true);
  });
  results.addEventListener('mousedown', function (e) { if (!e.button) e.preventDefault(); });   // the box keeps the focus
  results.addEventListener('click', function (e) {
    var li = e.target.closest('li');
    if (!li || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    go(hits[Array.prototype.indexOf.call(results.children, li)]);
  });
  document.addEventListener('pointerdown', function (e) {
    if (finder.classList.contains('on') && !finder.contains(e.target)) closeSearch();
  });
})();
