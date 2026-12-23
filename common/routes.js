/* =========================================================================
   SM-Map — addresses

   Every page and map has one address on the site's front page:
     #t=world-geo                                  a tab (index-2.html)
     #t=world-geo,m=major-coordinates              a map
     #t=world-geo,m=major-coordinates,g=quiz       its game: quiz or guesser
     #t=indian-geo,m=rivers,p=Koshi                a map with one place shown
   Tab and map names come from SM_MAPS (maps.js), so a new map gets its address
   by itself.

   Maps run in a frame on top of their index page (shell.js), so nothing has to
   load again between the two. This file is read by both sides:
   - index pages: sends an address to the right tab
   - map pages:   opened on their own (old links) they move to the new address;
                  inside the frame they report to the index page (SM_SHELL)
   Loaded in <head>, right after maps.js.
   ========================================================================= */
window.SM_ROUTES = (function () {
  'use strict';

  var TABS = ['', 'indian-geo', 'world-geo', 'resources-infra', 'ancient-medieval', 'modern-history'];   // index-1 … index-5
  var GAMES = { quiz: 'Map_Game_dark.html', guesser: 'Map_Guessr.html' };
  var GLOBE = 'Map_Geography/Map_World_3D/index.html';
  var ROOT = new URL('..', document.currentScript.src).href;
  var online = /^http/.test(location.protocol);

  function slug(text) {
    return text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f'’]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  }

  function tabOf(key) {
    if (key === 'globe' || key.indexOf('wld') !== -1) return TABS[2];
    var folder = SM_MAPS[key][0];
    if (/^Map_Geography/.test(folder)) return TABS[1];
    if (/^Map_Economy/.test(folder)) return TABS[3];
    return /^Map_History\/Map_[0-2]\./.test(folder) ? TABS[4] : TABS[5];
  }

  var maps = Object.keys(SM_MAPS).map(function (key) { return { key: key, t: tabOf(key), m: slug(SM_MAPS[key][1]) }; });
  maps.push({ key: 'globe', t: TABS[2], m: 'countries-3d' });

  // -> { t, key, g, p }; key only if the address names a map that exists
  function fromHash(hash) {
    var got = {};
    (hash || '').replace(/^#/, '').split(/[,&]/).forEach(function (part) {
      var i = part.indexOf('=');
      if (i > 0) try { got[part.slice(0, i)] = decodeURIComponent(part.slice(i + 1)); } catch (e) { /* broken % code */ }
    });
    var r = { t: TABS.indexOf(got.t) > 0 ? got.t : '' };
    var hit = got.m && (maps.filter(function (x) { return x.m === got.m && x.t === r.t; })[0] || maps.filter(function (x) { return x.m === got.m; })[0]);
    if (!hit) return r;
    r.key = hit.key;
    r.t = hit.t;
    var g = got.g === 'guessr' ? 'guesser' : got.g;
    if (GAMES[g] && r.key !== 'globe') r.g = g;
    if (got.p) r.p = got.p;
    return r;
  }

  function toHash(r) {
    if (!r.key) return r.t ? '#t=' + r.t : '';
    var hit = maps.filter(function (x) { return x.key === r.key; })[0];
    return '#t=' + hit.t + ',m=' + hit.m + (r.g ? ',g=' + r.g : '') + (r.p ? ',p=' + encodeURIComponent(r.p) : '');
  }

  // The map a link inside the site opens, or null
  function fromHref(href) {
    var u = new URL(href, location.href), q = u.searchParams, r = { key: q.get('selection') };
    if (u.pathname.indexOf('/Map_World_3D/') !== -1) r.key = 'globe';
    else if (!/\/Map_G(ame_2_dark|ame_dark|uessr)\.html$/.test(u.pathname) || !SM_MAPS[r.key]) return null;
    r.t = tabOf(r.key);
    Object.keys(GAMES).forEach(function (g) { if (u.pathname.slice(-GAMES[g].length) === GAMES[g]) r.g = g; });
    if (q.get('place')) r.p = q.get('place');
    return r;
  }

  function file(r) {
    if (r.key === 'globe') return ROOT + GLOBE;
    return ROOT + 'common/' + (GAMES[r.g] || 'Map_Game_2_dark.html') + '?selection=' + encodeURIComponent(r.key) + (r.p ? '&place=' + encodeURIComponent(r.p) : '');
  }

  function tabFile(t) { return ROOT + (TABS.indexOf(t) > 0 ? 'index-' + TABS.indexOf(t) : 'index') + '.html'; }

  // Opened from disk a page can only change what follows its own #
  function address(r) { var h = toHash(r); return online ? ROOT + h : location.pathname + h; }

  return { TABS: TABS, ROOT: ROOT, online: online, fromHash: fromHash, toHash: toHash, fromHref: fromHref, file: file, tabFile: tabFile, address: address };
})();

(function () {
  'use strict';

  var R = window.SM_ROUTES;

  /* ---- Index pages ------------------------------------------------------- */

  var index = /(?:^|\/)index(?:-(\d))?\.html$/.exec(location.pathname);
  if (window.SM_NO_LOAD) {
    R.page = index && index[1] ? +index[1] : 0;
    var want = R.fromHash(location.hash);
    if (want.t && want.t !== R.TABS[R.page]) location.replace(R.tabFile(want.t) + R.toHash(want));
    if (want.t !== R.TABS[R.page] || want.key) if (want.t) document.documentElement.classList.add('in-map');   // no flash of the index
    return;
  }

  /* ---- Map pages --------------------------------------------------------- */

  var framed = window.parent !== window && window.name === 'sm-map';
  var self = R.fromHref(location.href);
  if (!framed && window.parent === window && self && !/[?&]solo=/.test(location.search)) {
    location.replace(R.tabFile(self.t) + R.toHash(self));
    return;
  }

  var waiting = [], shown = false, told = false;
  function tell(what, more) { window.parent.postMessage(Object.assign({ sm: what }, more), '*'); }
  function show() {
    if (shown) return;
    shown = true;
    waiting.forEach(function (fn) { fn(); });
  }

  window.SM_SHELL = {
    // The map is drawn: the picture above it may go
    ready: function () {
      if (told) return;
      told = true;
      if (framed) tell('ready', { title: document.title }); else show();
    },
    // Runs once the map is all that is on screen
    onShown: function (fn) { if (shown) fn(); else waiting.push(fn); },
    home: function () { if (framed) tell('home'); else location.href = R.tabFile(self && self.t); }
  };

  if (!framed) return;
  window.addEventListener('message', function (e) { if (e.source === window.parent && e.data && e.data.sm === 'shown') show(); });
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href]');
    if (!a || a.target || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || a.href.indexOf(R.ROOT) !== 0) return;
    e.preventDefault();
    if (a.getAttribute('aria-current')) return;
    if (R.fromHref(a.href)) tell('go', { href: a.href }); else tell('home');
  });
  setTimeout(function () { window.SM_SHELL.ready(); }, 9000);   // whatever happens, do not stay hidden
})();
