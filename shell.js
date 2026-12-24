/* =========================================================================
   SM-Map — moving between the index pages, and opening a map from one

   Index pages change in place: the others are fetched in the background, so a
   click on the home page only has to zoom and fade (`show`).

   A map runs in a frame over the index page. On a click:
   1. The section's picture grows until it lies exactly where the map will be
      (the map's first view is worked out here, see `view`), while the map
      loads in the frame underneath.
   2. The tint lifts, and the picture fades into the real map below it.
   3. The map is told that it is alone on screen; its toolbars then start to go.
   Going back runs the same film backwards. The address changes with it
   (common/routes.js), so links, reload, back and forward all work.
   ========================================================================= */
window.SM_STAGE = (function () {
  'use strict';

  var R = window.SM_ROUTES, html = document.documentElement;
  // ms: into a map, back out, into the live map; and from the home page into a tab
  var ZOOM = 700, UNZOOM = 560, FADE = 540, TAB_ZOOM = 400, TAB_SWAP = 230, TAB_FADE = 320;
  var PICS = R.ROOT + 'Map_Images/open/';
  var tab = R.TABS[R.page], title = document.title;
  var tabs = {};                               // the index pages by tab: { nodes, title, links, y }
  var now = null;                              // the open map: { r, frame, ready, sec }
  var busy = false, turn = 0;
  var coming = null;                           // the tab being changed to

  /* ---- Where things are ---------------------------------------------------- */

  function px(lat, lng, zoom) {                // Web Mercator, as Leaflet has it
    var size = 256 * Math.pow(2, zoom), s = Math.sin(lat * Math.PI / 180);
    return { x: size * (lng / 360 + 0.5), y: size * (0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) };
  }

  // Largest zoom (in halves) at which a box fits the window, or fills it: map.getBoundsZoom
  function fit(box, w, h, fill) {
    var a = px(box[1][0], box[0][1], 0), b = px(box[0][0], box[1][1], 0);
    var sx = w / (b.x - a.x), sy = h / (b.y - a.y);
    var z = Math.round(Math.log2(fill ? Math.max(sx, sy) : Math.min(sx, sy)) * 200) / 200;
    return Math.max(0, fill ? Math.ceil(z * 2) / 2 : Math.floor(z * 2) / 2);
  }

  var INDIA = [[-2.0, 36.78], [41.33, 121.216]];                // the India image (IMAGE_BOUNDS in core.js)

  /* The first view of a map, in window pixels.
     win = its frame, pic = where the section's picture lies, live = the sharp pictures of it */
  function view(key) {
    var W = innerWidth, H = innerHeight;
    if (key === 'globe') {                                      // the globe fills the shorter side
      var u = Math.min(W - 40, H - 68) / 416;                   // its margins, see globe.js
      return { win: { x: 0, y: 0, w: W, h: H, r: 0 }, pic: { x: (W - 800 * u) / 2, y: (H - 450 * u) / 2, w: 800 * u, h: 450 * u }, live: [], back: '#0c2233' };
    }
    var edge = W <= 760 ? 6 : 10, w = W - 2 * edge, h = H - 2 * edge;
    var phone = matchMedia('(max-width: 768px)').matches || /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
    var world = key.indexOf('wld') !== -1, z, c;
    if (world) { z = 2; c = px(0, 0, z); }
    else {
      z = 5; c = [20.5937, 80.9629];
      if (phone) {
        z = 4; c = [20.0760, 80.9629];
        var closer = Math.min(fit(INDIA, w, h, true), fit([[6.5, 68], [35.7, 97.4]], w, h));
        if (closer > z) { z = closer; c = [22, 82.7]; }
      }
      c = px(c[0], c[1], z);
    }
    var ox = edge - Math.round(c.x - w / 2), oy = edge - Math.round(c.y - h / 2);
    function at(l, t, wide, high) { return { x: ox + l, y: oy + t, w: wide, h: high }; }
    var pic, base, spots;
    if (world) {
      var mid = px(28, 12, 2);
      pic = at(mid.x - 505, mid.y - 284, 1010, 568);            // see tools/take_pictures.py
      base = at(512 - 1280, 0, 2560, 1024);
      spots = at(512 - 700, 0, 1400, 1024);
    } else {
      var a = px(INDIA[1][0], INDIA[0][1], z), b = px(INDIA[0][0], INDIA[1][1], z);
      pic = base = spots = at(a.x, a.y, b.x - a.x, b.y - a.y);
    }
    base.src = PICS + (world ? 'world.webp' : 'india.webp');
    if (!world) spots = { x: base.x, y: base.y, w: base.w, h: base.h };
    spots.src = PICS + encodeURIComponent(key.replace('–', '-')) + '.webp';
    return { win: { x: edge, y: edge, w: w, h: h, r: W <= 760 ? 10 : 14 }, pic: pic,
      // zoomed out on a phone, the section's picture already has the places at the right size
      live: !world && z < 4.75 ? [] : [base, spots], back: world ? '#969d9f' : 'linear-gradient(135deg, #1e1e2f, #2c2c54)' };
  }

  // The section's picture as it lies on the page now
  function onPage(sec) {
    var img = sec.querySelector('img'), b = img.getBoundingClientRect(), s = sec.getBoundingClientRect();
    var at = getComputedStyle(img).objectPosition.split(' ').map(parseFloat);
    var nw = img.naturalWidth || 16, nh = img.naturalHeight || 9, k = Math.max(b.width / nw, b.height / nh);
    return {
      win: { x: s.left, y: s.top, w: s.width, h: s.height },
      pic: { x: b.left + (b.width - nw * k) * at[0] / 100, y: b.top + (b.height - nh * k) * at[1] / 100, w: nw * k, h: nh * k }
    };
  }

  /* ---- The stage: section and map drawn as one ------------------------------ */

  function box(parent, tag, css) {
    var el = document.createElement(tag);
    el.style.cssText = 'position:absolute;' + css;
    parent.appendChild(el);
    return el;
  }
  function place(r, o) { return 'left:' + (r.x - o.x) + 'px;top:' + (r.y - o.y) + 'px;width:' + r.w + 'px;height:' + r.h + 'px;max-width:none;'; }

  // Starts and ends softly, without overshoot
  function ease(t) { var w = 8.5; return (1 - (1 + w * t) * Math.exp(-w * t)) / (1 - (1 + w) * Math.exp(-w)); }

  function build(sec, to) {
    var from = onPage(sec), T = to.win;
    var el = document.createElement('div');
    el.className = 'stage';
    el.setAttribute('aria-hidden', 'true');
    var st = { el: el };
    st.back = box(el, 'i', 'inset:0;background:#10111f;');
    var win = box(el, 'div', place(T, { x: 0, y: 0 }) + 'overflow:hidden;isolation:isolate;transform-origin:0 0;border-radius:' + T.r + 'px;background:' + to.back);
    var inner = box(win, 'div', 'left:0;top:0;width:100%;height:100%;transform-origin:0 0;');

    var live = to.live.map(function (l) {
      var i = box(inner, 'img', place(l, T));
      i.alt = '';
      i.src = l.src;
      return i.decode ? i.decode() : new Promise(function (ok, no) { i.onload = ok; i.onerror = no; });
    });
    st.thumb = box(inner, 'img', place(to.pic, T));
    st.thumb.alt = '';
    st.thumb.decoding = 'sync';
    st.thumb.src = sec.querySelector('img').src;
    st.live = live.length ? Promise.all(live) : Promise.reject();
    st.live.catch(function () {});

    var look = getComputedStyle(sec, '::before');
    st.duotone = +look.opacity;
    st.tint = box(win, 'i', 'inset:0;mix-blend-mode:color;background:' + look.backgroundColor + ';opacity:' + st.duotone);
    st.shadeAt = +getComputedStyle(sec.querySelector('.sec-shade')).opacity;
    st.shade = box(win, 'i', 'inset:0;background:#10111f;opacity:' + st.shadeAt);

    // Both rectangles travel in straight lines; written out step by step so that
    // the browser can run them away from the page's own work
    var A = [], B = [], N = 48, P = to.pic;
    for (var i = 0; i <= N; i++) {
      var e = ease(i / N), mix = function (a, b) { return a + (b - a) * e; };
      var x = mix(from.win.x, T.x), y = mix(from.win.y, T.y), sx = mix(from.win.w, T.w) / T.w, sy = mix(from.win.h, T.h) / T.h;
      var kx = mix(from.pic.w, P.w) / P.w, ky = mix(from.pic.h, P.h) / P.h;
      A.push({ transform: 'translate(' + (x - T.x) + 'px,' + (y - T.y) + 'px) scale(' + sx + ',' + sy + ')' });
      B.push({ transform: 'translate(' + (mix(from.pic.x, P.x) + kx * (T.x - P.x) - x) / sx + 'px,' + (mix(from.pic.y, P.y) + ky * (T.y - P.y) - y) / sy + 'px) scale(' + kx / sx + ',' + ky / sy + ')' });
    }
    st.play = function (back, ms) {
      var how = { duration: ms || (back ? UNZOOM : ZOOM), direction: back ? 'reverse' : 'normal', fill: 'both' };
      inner.animate(B, how);
      return win.animate(A, how);
    };
    document.body.appendChild(el);
    return st;
  }

  function fade(el, a, b, ms, wait) { return el.animate([{ opacity: a }, { opacity: b }], { duration: ms, delay: wait || 0, easing: 'ease-in-out', fill: 'both' }); }
  function after(anim) { return new Promise(function (ok) { anim.onfinish = anim.oncancel = ok; }); }
  function frames(n) { return new Promise(function (ok) { (function step() { if (n-- > 0 && !document.hidden) requestAnimationFrame(step); else ok(); })(); }); }

  /* ---- The map's frame ------------------------------------------------------- */

  function load(r, sec) {
    var f = document.createElement('iframe'), m = { r: r, frame: f, sec: sec };
    f.name = 'sm-map';
    f.className = 'map-frame';
    f.title = 'Map';
    f.allow = 'fullscreen; clipboard-write';
    f.style.opacity = 0;
    f.src = R.file(r);
    m.ready = new Promise(function (ok) { m.tell = ok; });
    setTimeout(m.tell, 10000);
    document.body.appendChild(f);
    return m;
  }

  function shown(m) {
    if (now !== m) return;
    busy = false;
    m.frame.contentWindow.postMessage({ sm: 'shown' }, '*');
    m.frame.focus();
  }

  window.addEventListener('message', function (e) {
    var m = now;
    if (!m || !e.data || e.source !== m.frame.contentWindow) return;
    if (e.data.sm === 'ready') { document.title = e.data.title || title; m.tell(); }
    else if (e.data.sm === 'home') home();
    else if (e.data.sm === 'go') { var r = R.fromHref(e.data.href); if (r) go(r); }
  });

  // Will the map open in the look its pictures were taken in?
  function plainLook(key) {
    try {
      if (key === 'globe') return true;
      var tiles = localStorage.getItem('tileTheme') || 'classic';
      if (key.indexOf('wld') !== -1) return tiles === 'classic';
      return localStorage.getItem('baseMap') !== 'tiles' && !/^isToggled/.test(localStorage.getItem('activeTheme') || '');
    } catch (e) { return true; }
  }

  /* ---- Open and close ---------------------------------------------------------- */

  function same(a, b) { return a && b && R.toHash(a) === R.toHash(b); }

  function open(r, sec) {
    var my = ++turn, old = now, m;
    document.querySelectorAll('.stage').forEach(function (s) { s.remove(); });
    busy = true;

    if (old) {                                                  // Learn <-> Quiz <-> Guessr, or another map
      m = now = load(r, old.r.key === r.key ? old.sec : null);
      m.ready.then(function () { return frames(2); }).then(function () {
        if (my !== turn) return;
        return after(fade(m.frame, 0, 1, 380)).then(function () { old.frame.remove(); shown(m); });
      });
      return;
    }

    if (!sec) {                                                 // by address or from the search: out of the dark
      m = now = load(r);
      var veil = document.createElement('div');
      veil.className = 'stage';
      veil.style.background = '#10111f';
      document.body.appendChild(veil);
      var dark = html.classList.contains('in-map') ? Promise.resolve() : after(fade(veil, 0, 1, 240));
      Promise.all([dark.then(function () { if (my === turn) { html.classList.add('in-map'); m.frame.style.opacity = 1; } }), m.ready]).then(function () { return frames(2); }).then(function () {
        if (my !== turn) return;
        after(fade(veil, 1, 0, FADE)).then(function () { veil.remove(); shown(m); });
      });
      return;
    }

    var st = build(sec, view(r.key));
    fade(st.back, 0, 1, ZOOM * 0.6, ZOOM * 0.12);
    var grown = after(st.play());
    if (plainLook(r.key)) {                                     // else the tint goes straight over into the chosen theme
      fade(st.tint, st.duotone, 0, 470, ZOOM * 0.72);
      fade(st.shade, st.shadeAt, 0, 470, ZOOM * 0.55);
    }
    m = now = { r: r, sec: sec, frame: { remove: function () {} }, ready: null };
    // big dots of the small picture -> the map's own, on the way
    var t0 = performance.now();
    st.live.then(function () { if (my === turn) fade(st.thumb, 1, 0, 360, Math.max(0, 140 - (performance.now() - t0))); }, function () {});
    // let the zoom get going before the map starts to load
    frames(3).then(function () {
      if (my !== turn) return;
      m = now = load(r, sec);
      Promise.all([grown.then(function () {
        if (my !== turn) return;
        html.classList.add('in-map');
        m.frame.style.opacity = 1;
      }), m.ready]).then(function () { return frames(2); }).then(function () {
        if (my !== turn) return;
        after(fade(st.el, 1, 0, FADE, 110)).then(function () { st.el.remove(); shown(m); });
      });
    });
  }

  function close() {
    var m = now;
    if (!m) return;                                              // popstate and hashchange both call
    var my = ++turn;
    now = null;
    busy = true;
    document.title = title;
    document.querySelectorAll('.stage').forEach(function (s) { s.remove(); });
    var sec = m.sec || find(m.r.key);
    if (sec) sec.scrollIntoView({ block: 'nearest', behavior: 'instant' });
    function finish() { m.frame.remove(); if (my === turn) busy = false; }
    if (!sec || !m.frame.style) {
      html.classList.remove('in-map');
      if (m.frame.style) after(fade(m.frame, 1, 0, 300)).then(finish); else finish();
      return;
    }
    var st = build(sec, view(m.r.key));
    var wait = st.play(true);
    wait.pause();
    st.el.querySelectorAll('div').forEach(function (d) { d.getAnimations().forEach(function (a) { a.pause(); }); });
    st.tint.style.opacity = st.shade.style.opacity = 0;
    after(fade(st.el, 0, 1, 240)).then(function () {
      if (my !== turn) return;
      html.classList.remove('in-map');
      m.frame.remove();
      st.el.querySelectorAll('div').forEach(function (d) { d.getAnimations().forEach(function (a) { a.play(); }); });
      fade(st.back, 1, 0, UNZOOM * 0.6);
      fade(st.tint, 0, st.duotone, UNZOOM * 0.8);
      fade(st.shade, 0, st.shadeAt, UNZOOM * 0.8);
      return after(wait).then(function () { return after(fade(st.el, 1, 0, 160)); }).then(function () {
        st.el.remove();
        finish();
        if (my === turn) sec.focus({ preventScroll: true });
      });
    });
  }

  /* ---- Address ------------------------------------------------------------------- */

  // state.d = how many maps ago the index page was; state.direct = the map was opened by its address
  function go(r, sec) {
    if (now && same(now.r, r)) return;
    var s = history.state || {};
    history.pushState({ d: now ? (s.d || 0) + 1 : 1, direct: now ? s.direct : false }, '', R.address(r));
    open(r, sec);
  }

  function home() {
    var s = history.state || {};
    if (!s.direct && s.d) { history.go(-s.d); return; }
    if (now && now.r.t !== tab) { goTab(now.r.t); return; }
    history.pushState(null, '', R.address({ t: tab }));
    close();
  }

  function follow() {                                           // back, forward, or an address typed in
    var r = R.fromHash(location.hash);
    if (coming !== null) {                                      // changed their mind half way
      if (!r.key && coming === r.t) return;
      turn++;
      coming = null;
      busy = false;
      document.querySelectorAll('.stage').forEach(function (s) { s.remove(); });
    }
    if (r.key) { if (!now || !same(now.r, r)) open(r, now ? null : find(r.key)); }
    else if (r.t === tab || !R.online) close();
    else {
      if (now) { now.frame.remove(); now = null; html.classList.remove('in-map'); }
      show(r.t);
    }
  }
  window.addEventListener('popstate', follow);
  window.addEventListener('hashchange', follow);

  /* ---- Sections --------------------------------------------------------------------- */

  function linksIn(root) {
    var links = [];
    root.querySelectorAll('.sec').forEach(function (sec) {
      var r = R.fromHref(sec.href);
      if (!r) return;
      links.push({ sec: sec, r: r });
      if (R.online) sec.href = R.address(r);                    // for copying, or a new tab
    });
    return links;
  }
  function find(key) { var l = tabs[tab].links.filter(function (l) { return l.r.key === key; })[0]; return l && l.sec; }
  function routeOf(sec) { var l = tabs[tab].links.filter(function (l) { return l.sec === sec; })[0]; return l && l.r; }

  /* ---- Index pages, changed in place ------------------------------------------------ */

  // What belongs to one index page: its links, heading and sections
  function nodesOf(doc) { return Array.prototype.slice.call(doc.querySelectorAll('body > .hub-nav, body > h1, body > .sheet')); }

  tabs[tab] = { nodes: nodesOf(document), title: title, links: linksIn(document), y: 0 };

  // Fetch a page and get it ready; its pictures start to load right away
  var asked = {};
  function prepare(t) {
    if (tabs[t]) return Promise.resolve(tabs[t]);
    return asked[t] || (asked[t] = fetch(R.tabFile(t)).then(function (res) {
      if (!res.ok) throw new Error(res.status);
      return res.text();
    }).then(function (text) {
      var doc = new DOMParser().parseFromString(text, 'text/html');
      var nodes = nodesOf(doc).map(function (n) { return document.adoptNode(n); });
      var main = nodes[nodes.length - 1];
      main.querySelectorAll('img').forEach(function (img) { img.decoding = 'sync'; });   // painted together with the page
      tabs[t] = { nodes: nodes, title: doc.title, links: linksIn(main), y: 0 };
      api.dress(main);
      return tabs[t];
    }).catch(function (e) { delete asked[t]; throw e; }));
  }

  function put(t) {
    var page = tabs[t];
    tabs[tab].y = window.scrollY;
    tabs[tab].nodes.forEach(function (n) { n.remove(); });
    page.nodes.forEach(function (n) { document.body.appendChild(n); });
    tab = t;
    title = document.title = page.title;
    window.scrollTo(0, page.y);
    api.changed(page.nodes[page.nodes.length - 1]);
  }

  // With a section, its picture grows over the window and fades into the page
  function show(t, sec) {
    var my = ++turn, ready = prepare(t), st, grown;
    busy = true;
    coming = t;
    document.querySelectorAll('.stage').forEach(function (s) { s.remove(); });
    if (sec) {
      var img = sec.querySelector('img'), at = getComputedStyle(img).objectPosition.split(' ').map(parseFloat);
      var W = innerWidth, H = innerHeight, nw = img.naturalWidth || 16, nh = img.naturalHeight || 9, k = Math.max(W / nw, H / nh) * 1.04;
      st = build(sec, { win: { x: 0, y: 0, w: W, h: H, r: 0 }, pic: { x: (W - nw * k) * at[0] / 100, y: (H - nh * k) * at[1] / 100, w: nw * k, h: nh * k }, live: [], back: '#10111f' });
      st.back.remove();
      // the picture all but fills the window at TAB_SWAP: the page fades in while it settles
      st.play(false, TAB_ZOOM);
      grown = new Promise(function (ok) { setTimeout(ok, TAB_SWAP); });
    }
    Promise.all([ready, grown]).then(function () {
      if (my !== turn) return;
      put(t);
      coming = null;
      busy = false;                                             // usable while the picture is still fading
      if (st) {
        st.el.style.pointerEvents = 'none';
        // pictures that have arrived are unpacked first; never longer than a moment
        var pics = Array.prototype.filter.call(document.querySelectorAll('.sec img'), function (i) { return i.complete && i.decode; });
        return Promise.race([
          Promise.all(pics.map(function (i) { return i.decode().catch(function () {}); })),
          new Promise(function (ok) { setTimeout(ok, 160); })
        ]).then(function () { return after(fade(st.el, 1, 0, TAB_FADE)); }).then(function () { st.el.remove(); });
      }
      fade(tabs[t].nodes[tabs[t].nodes.length - 1], 0, 1, 140);
    }).catch(function () { if (my === turn) location.href = R.tabFile(t); });
  }

  function goTab(t, sec) {
    if (!R.online) { location.href = R.tabFile(t); return; }    // from disk pages cannot be fetched
    if (now) { now.frame.remove(); now = null; html.classList.remove('in-map'); }
    if (t === tab) return;
    history.pushState(null, '', R.address({ t: t }));
    show(t, sec);
  }

  // The tab an address leads to, or null: index-2.html -> 'world-geo', index.html -> ''
  function tabOfHref(href) {
    var m = /\/index(?:-(\d))?\.html$/.exec(new URL(href, location.href).pathname);
    return m ? R.TABS[+m[1] || 0] : null;
  }

  // Once this page is quiet, get the others: whole with a mouse, otherwise only when touched
  function prepareAll() {
    var link = navigator.connection || {};
    if (!R.online || link.saveData || !matchMedia('(hover: hover)').matches) return;
    R.TABS.reduce(function (wait, t) {
      return wait.then(function () { return prepare(t); }).then(function (page) {
        return Promise.all(Array.prototype.map.call(page.nodes[page.nodes.length - 1].querySelectorAll('img'), function (img) {
          return img.complete ? null : new Promise(function (ok) { img.addEventListener('load', ok); img.addEventListener('error', ok); });
        }));
      }).catch(function () {});
    }, Promise.resolve());
  }
  window.addEventListener('load', function () { setTimeout(prepareAll, 150); });

  // Fetch the sharp picture as soon as a section is pointed at, the shared ones when all is quiet
  var fetched = {};
  function warm(key) {
    view(key).live.forEach(function (l) { if (!fetched[l.src]) { fetched[l.src] = new Image(); fetched[l.src].src = l.src; } });
  }
  ['pointerover', 'focusin', 'pointerdown'].forEach(function (type) {
    document.addEventListener(type, function (e) {
      var a = e.target.closest && e.target.closest('.sec, .hub-nav a'), r = a && routeOf(a), t = a && !r && R.online ? tabOfHref(a.href) : null;
      if (r) warm(r.key);
      if (t !== null) prepare(t).catch(function () {});
    }, { passive: true });
  });
  window.addEventListener('load', function () { var l = tabs[tab].links[1]; if (l && !now) warm(l.r.key); });

  // dress and changed are filled in by index.js
  var api = {
    go: go, find: find, routeOf: routeOf, view: view, goTab: goTab, tabOfHref: tabOfHref,
    busy: function () { return busy || !!now; },
    dress: function () {}, changed: function () {}
  };

  var first = R.fromHash(location.hash);
  if (first.key) {
    history.replaceState({ d: 0, direct: true }, '', R.address(first));
    open(first);
  } else {
    html.classList.remove('in-map');
    if (tab && R.online) history.replaceState(history.state, '', R.address({ t: tab }));
  }

  return api;
})();
