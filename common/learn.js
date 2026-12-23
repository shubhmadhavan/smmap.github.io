/* =========================================================================
   SM-Map — Learn mode (Map_Game_2_dark.html)

   Click a feature to toggle its name. Reveal (R) shows every name.
   Sidebar (☰ / F4) lists everything; arrows + Enter highlight on the map.
   Press ? on the page for the full list of shortcuts.
   ========================================================================= */
(function () {
  'use strict';

  var SM = window.SM;

  // Vector styles. location_color.css (per map) overrides colours via CSS.
  var POINT_STYLE   = { radius: 4, weight: 2, fillOpacity: 1, className: 'point_leaflet' };
  var LINE_STYLE    = { color: '#60A6C2', weight: 3, opacity: 1, className: 'line_leaflet' };
  var OUTLINE_STYLE = { color: '#EDC1A0', weight: 3, opacity: 1, className: 'polygon_leaflet' };
  // Under-layer for points and lines (see drawFeatures)
  var UNDER_POINT   = { radius: 4, color: '#EDC1A0', weight: 2, fillColor: '#FF9B50', fillOpacity: 1, className: 'point_leaflet' };
  var UNDER_LINE    = { color: '#EDC1A0', weight: 3, opacity: 1, className: 'line_leaflet' };
  var LABEL         = { permanent: true, className: 'reveal-all-tooltip' };
  var TAP_RADIUS    = 20; // px: touch taps this close to a point still hit it

  SM.ready.then(init, SM.showError);

  function init() {
    var map = SM.createMap();
    SM.initChrome();

    var entries = SM.readEntries();
    var features = drawFeatures(map, entries);   // index-aligned with entries; added maps go at the end
    var state = { revealed: false, activeTip: null };

    /* ---------------------------------------------------------------------
       Labels
       --------------------------------------------------------------------- */

    // A shown name is drawn as a label (default) or, in card mode, as a card
    var cards = SM.createCards(map, { anchors: anchorsInView, obstacles: cardObstacles });
    var cardsOn = SM.store.get('cards') !== '0';   // cards unless labels were chosen

    function isShown(f) { return !!f.shown; }

    function render(f) {
      if (cardsOn) {
        f.tip.style.display = 'none';
        cards.show(f, !!f.shown);
        if (f.shown) cards.highlight(f, f.tip.classList.contains('highlighted'));
        return;
      }
      cards.show(f, false);
      var was = f.tip.style.display === 'block';
      f.tip.style.display = f.shown ? 'block' : 'none';
      // Labels are measured by Leaflet while hidden (width 0), so left-hand
      // labels would overlap their point until the next zoom. Re-place on show.
      if (f.shown && !was) f.layer.getTooltip()._updatePosition();
    }

    function setShown(f, show) {
      f.shown = show;
      render(f);
    }

    function anchorsInView() {
      var size = map.getSize(), out = [];
      features.forEach(function (f) {
        if (!f || !f.layer) return;
        var p = map.latLngToContainerPoint(f.anchor());
        if (p.x > -20 && p.y > -20 && p.x < size.x + 20 && p.y < size.y + 20) out.push(p);
      });
      return out;
    }

    function cardObstacles() {
      return Array.prototype.slice.call(document.querySelectorAll('.plate, .rail-top, .rail-bottom, #sidebar, .sidebar-popup'));
    }

    // Click on a feature: toggle its name and its "selected-path" style
    function toggleFeature(f) {
      if (!f.tip) return;
      var show = !isShown(f);
      setShown(f, show);
      f.paths().forEach(function (el) { if (el) el.classList.toggle('selected-path', show); });
    }

    function bindClicks(f) {
      if (!f) return;
      f.clickable.forEach(function (layer) {
        layer.on('click', function (e) {
          L.DomEvent.stopPropagation(e);
          // Alt + click keeps a feature painted (used by Paint India)
          if (e.originalEvent && e.originalEvent.altKey) layer.getElement().classList.toggle('persistent-hover');
          toggleFeature(f);
        });
      });
    }
    features.forEach(bindClicks);

    // Touch: a tap that just misses a small point still selects it
    var lastPointer = 'mouse';
    map.getContainer().addEventListener('pointerdown', function (e) { lastPointer = e.pointerType; }, true);
    map.on('click', function (e) {
      if (lastPointer === 'mouse') return;
      var best = null, bestDist = TAP_RADIUS;
      features.forEach(function (f) {
        if (!f || f.kind !== 'point') return;
        var d = map.latLngToContainerPoint(f.layer.getLatLng()).distanceTo(e.containerPoint);
        if (d < bestDist) { bestDist = d; best = f; }
      });
      if (best) toggleFeature(best);
    });

    /* ---------------------------------------------------------------------
       Reveal all (button / R)
       --------------------------------------------------------------------- */

    var revealBtn = document.querySelector('.reveal-all');

    function toggleReveal() {
      state.revealed = !state.revealed;
      features.forEach(function (f) { if (f && f.tip) setShown(f, state.revealed); });
      if (revealBtn) revealBtn.setAttribute('aria-pressed', state.revealed);
    }
    if (revealBtn) revealBtn.addEventListener('click', toggleReveal);

    /* ---------------------------------------------------------------------
       Info mode (ⓘ in the list / T / Ctrl+I): show the notes on the map
       --------------------------------------------------------------------- */

    var infoBtn = document.querySelector('.info-br');

    function setInfo(on) {
      document.body.classList.toggle('hide-ui', on);
      document.body.classList.toggle('toggle-active', on);
      if (infoBtn) infoBtn.setAttribute('aria-pressed', on);
      SM.store.set('ui-active', on ? '1' : '0');
      if (cardsOn) requestAnimationFrame(cards.refresh);
    }
    function toggleInfo() { setInfo(!document.body.classList.contains('hide-ui')); }
    if (infoBtn) infoBtn.addEventListener('click', toggleInfo);
    if (SM.store.get('ui-active') === '1') setInfo(true);

    /* ---------------------------------------------------------------------
       Sidebar list + notes popup
       --------------------------------------------------------------------- */

    var sidebar = document.getElementById('sidebar');
    var list = sidebar.querySelector('.map-data-list');
    var search = sidebar.querySelector('.sidebar-search');
    var listBtn = document.querySelector('.reveal-list');
    var items = [];
    var current = -1;
    var popup = null;
    var INDEX_KEY = 'sidebarIndex:' + SM.key;

    function sidebarOpen() { return sidebar.style.display !== 'none'; }

    function buildList() {
      if (!items.length) addItems(0);
    }

    // List items for entries[from] onwards
    function addItems(from, colour) {
      var frag = document.createDocumentFragment();
      entries.slice(from).forEach(function (en) {
        var li = document.createElement('li');
        li.textContent = en.label;
        li.tabIndex = -1;
        if (en.empty) li.classList.add('empty-item');
        if (!en.label) li.classList.add('blank');
        if (en.kind) li.classList.add('kind-' + en.kind);
        if (colour) { li.classList.add('added'); li.style.setProperty('--added', colour); }
        li.addEventListener('click', function () {
          var i = items.indexOf(li);
          highlight(i);
          setCurrent(i);
        });
        items.push(li);
        frag.appendChild(li);
      });
      list.appendChild(frag);
    }

    // Toggle the map label for list item i (bring it to the front)
    function highlight(i) {
      var f = features[i], li = items[i];
      if (!f || !f.tip) return;
      document.querySelectorAll('.leaflet-tooltip').forEach(function (el) { el.style.zIndex = 1; });
      f.tip.style.zIndex = 9999;
      var on = !li.classList.contains('highlighted');
      li.classList.toggle('highlighted', on);
      f.tip.classList.toggle('highlighted', on);
      if (on) setShown(f, true);
      else if (!state.revealed) setShown(f, false);
      if (cardsOn) cards.highlight(f, on);
    }

    function setCurrent(i) {
      if (current >= 0 && items[current]) items[current].classList.remove('focused');
      current = i;
      var li = items[i];
      if (!li) return;
      li.classList.add('focused');
      if (document.activeElement !== search) li.focus({ preventScroll: true });
      li.scrollIntoView({ block: 'nearest' });
      showPopup(entries[i].label, entries[i].info);
      if (!entries[i].from) SM.store.set(INDEX_KEY, i);
    }

    function visibleItems() {
      return items.filter(function (li) { return !li.hidden && !li.classList.contains('blank'); });
    }

    function step(dir) {
      openSidebar();
      var vis = visibleItems();
      if (!vis.length) return;
      var pos = vis.indexOf(items[current]);
      pos = pos === -1 ? (dir > 0 ? 0 : vis.length - 1) : (pos + dir + vis.length) % vis.length;
      setCurrent(items.indexOf(vis[pos]));
    }

    function clearPopup() {
      if (popup) { popup.remove(); popup = null; }
    }

    // The notes of the current item, one bullet each
    function showPopup(title, info) {
      clearPopup();
      var bullets = SM.notes(info);
      if (!bullets.length) return;
      popup = document.createElement('div');
      popup.className = 'sidebar-popup';
      popup.innerHTML = '<div class="popup-title"></div><ul></ul>';
      popup.firstChild.textContent = title;
      bullets.forEach(function (text) {
        var li = document.createElement('li');
        li.textContent = text;
        popup.lastChild.appendChild(li);
      });
      document.body.appendChild(popup);
    }

    function openSidebar() {
      if (sidebarOpen()) return;
      sidebar.style.display = 'flex';
      SM.store.set('sidebarVisible', 'true');
      buildList();
      if (listBtn) listBtn.classList.add('active');
    }

    function closeSidebar() {
      sidebar.style.display = 'none';
      SM.store.set('sidebarVisible', 'false');
      clearPopup();
      if (listBtn) listBtn.classList.remove('active');
      setFullList(false);
    }

    function toggleSidebar() { if (sidebarOpen()) closeSidebar(); else openSidebar(); }

    if (listBtn) listBtn.addEventListener('click', toggleSidebar);
    var closeBtn = sidebar.querySelector('.sidebar-close');
    if (closeBtn) closeBtn.addEventListener('click', closeSidebar);

    // Number of places (not headings) next to the list title
    function showCount() {
      var count = sidebar.querySelector('.sidebar-count');
      if (count) count.textContent = entries.filter(function (en) { return !en.empty; }).length;
    }
    showCount();

    // Filter box
    if (search) {
      search.addEventListener('input', function () {
        var q = search.value.trim().toLowerCase();
        var first = -1;
        items.forEach(function (li, i) {
          var hit = !q || (!entries[i].empty && entries[i].label.toLowerCase().indexOf(q) !== -1);
          li.hidden = !hit;
          if (hit && first === -1 && q) first = i;
        });
        if (first !== -1) setCurrent(first);
      });
      search.addEventListener('keydown', function (e) {
        if (e.key === 'Escape' && search.value) {
          e.stopPropagation();
          search.value = '';
          search.dispatchEvent(new Event('input'));
        }
      });
    }

    // Restore the sidebar as the user left it
    if (SM.store.get('sidebarVisible') === 'true') {
      openSidebar();
      var saved = parseInt(SM.store.get(INDEX_KEY), 10);
      if (saved >= 0 && saved < items.length) setCurrent(saved);
    }

    // Opened from the search on the index pages: ?selection=…&place=Name
    (function () {
      var wanted = new URLSearchParams(location.search).get('place');
      if (!wanted) return;
      var i = entries.findIndex(function (en) { return !en.empty && en.label === wanted.trim(); });
      if (i === -1) return;
      if (window.innerWidth > 900) openSidebar(); else buildList();
      highlight(i);
      setCurrent(i);
      var at = features[i] && features[i].anchor();
      SM_SHELL.onShown(function () { if (at && !map.getBounds().pad(-0.2).contains(at)) map.panTo(at); });
    })();

    /* ---------------------------------------------------------------------
       Right-click (or long-press, or the menu key) on a list entry
       --------------------------------------------------------------------- */

    var rowMenu = null;

    function closeRowMenu() {
      if (rowMenu) { rowMenu.remove(); rowMenu = null; }
    }

    function openRowMenu(li, x, y) {
      closeRowMenu();
      var name = entries[items.indexOf(li)].label;
      rowMenu = document.createElement('div');
      rowMenu.className = 'row-menu';
      rowMenu.setAttribute('role', 'menu');
      [['Search Google', 'https://www.google.com/search?q=', 'i-search'],
       ['Wikipedia', 'https://en.wikipedia.org/w/index.php?search=', 'i-book']].forEach(function (item) {
        var a = document.createElement('a');
        a.setAttribute('role', 'menuitem');
        a.href = item[1] + encodeURIComponent(name);
        a.target = '_blank';
        a.rel = 'noopener';
        a.innerHTML = '<svg class="icon"><use href="#' + item[2] + '"/></svg><span></span>';
        a.lastChild.textContent = item[0];
        a.addEventListener('click', closeRowMenu);
        rowMenu.appendChild(a);
      });
      var head = document.createElement('p');
      head.textContent = name;
      rowMenu.prepend(head);
      document.body.appendChild(rowMenu);
      var r = rowMenu.getBoundingClientRect();
      rowMenu.style.left = Math.max(8, Math.min(x, innerWidth - r.width - 8)) + 'px';
      rowMenu.style.top = Math.max(8, Math.min(y, innerHeight - r.height - 8)) + 'px';
      rowMenu.querySelector('a').focus({ focusVisible: false });
    }

    list.addEventListener('contextmenu', function (e) {
      var li = e.target.closest('li');
      if (!li || !items.length || items.indexOf(li) === -1 || li.classList.contains('blank')) return;
      e.preventDefault();
      if (rowMenu && touchPress) return;                       // the long-press already opened it
      var r = li.getBoundingClientRect();
      openRowMenu(li, e.clientX || r.left + 30, e.clientY || r.bottom);   // menu key: no pointer position
    });

    // iPhones send no contextmenu event, so time the press
    var touchPress = 0;
    list.addEventListener('touchstart', function (e) {
      var li = e.target.closest('li'), t = e.touches[0];
      clearTimeout(touchPress);
      touchPress = 0;
      if (!li || items.indexOf(li) === -1 || e.touches.length > 1) return;
      var x = t.clientX, y = t.clientY;
      touchPress = setTimeout(function () {
        openRowMenu(li, x, y);
        list.addEventListener('touchend', function (ev) { ev.preventDefault(); touchPress = 0; }, { once: true, passive: false });
      }, 550);
    }, { passive: true });
    ['touchmove', 'touchend', 'touchcancel'].forEach(function (type) {
      list.addEventListener(type, function () { clearTimeout(touchPress); if (!rowMenu) touchPress = 0; }, { passive: true });
    });

    document.addEventListener('pointerdown', function (e) { if (rowMenu && !rowMenu.contains(e.target)) closeRowMenu(); }, true);
    list.addEventListener('scroll', closeRowMenu);
    window.addEventListener('blur', closeRowMenu);

    /* ---------------------------------------------------------------------
       Add another map (+): its places join this map and the end of the list
       --------------------------------------------------------------------- */

    // Clear on both parchment and sea, and distinct from each other. A new map
    // gets the one that differs most from the colours already on the map; the
    // round button next to its name changes it (colour.js).
    var ADDED_COLOURS = ['#c8402f', '#7a3fb0', '#1f7a4d', '#d0790f', '#c2307f', '#2458c4', '#0f8c96'];
    var added = [];            // { key, title, colour, count }
    var ADDED_KEY = 'added:' + SM.key;

    function rememberAdded() {
      try { sessionStorage.setItem(ADDED_KEY, JSON.stringify(added.map(function (a) { return [a.key, a.colour]; }))); } catch (e) { /* ignore */ }
    }

    function rgb(colour) {
      if (colour[0] === '#') return [1, 3, 5].map(function (i) { return parseInt(colour.slice(i, i + 2), 16); });
      return (colour.match(/[\d.]+/g) || []).slice(0, 3).map(Number);
    }

    // How different two colours look (weighted RGB, "redmean")
    function apart(a, b) {
      var r = (a[0] + b[0]) / 2, d = a.map(function (v, i) { return v - b[i]; });
      return Math.sqrt((2 + r / 256) * d[0] * d[0] + 4 * d[1] * d[1] + (2 + (255 - r) / 256) * d[2] * d[2]);
    }

    function freeColour() {
      var seen = ownColours(Infinity), total = 0;
      Object.keys(seen).forEach(function (c) { total += seen[c]; });
      var taken = Object.keys(seen).filter(function (c) { return seen[c] > total * 0.1; }).map(rgb)
        .concat(added.map(function (a) { return rgb(a.colour); }));
      var best = ADDED_COLOURS[0], most = -1;
      ADDED_COLOURS.forEach(function (c) {
        var d = Math.min.apply(0, taken.map(function (t) { return apart(rgb(c), t); }).concat(999));
        if (d > most) { most = d; best = c; }
      });
      return best;
    }

    // Label text that can be read on that colour
    function textOn(colour) {
      var c = rgb(colour);
      return (c[0] * 299 + c[1] * 587 + c[2] * 114) / 1000 > 165 ? '#10111f' : '#ffffff';
    }

    function recolour(layer, colour) {
      layer.colour = colour;
      entries.forEach(function (en, i) {
        if (en.from !== layer.key) return;
        items[i].style.setProperty('--added', colour);
        var f = features[i];
        if (!f) return;
        f.colour = colour;
        f.clickable.forEach(function (l) { var el = l.getElement && l.getElement(); if (el) el.style.setProperty('--added', colour); });
        f.tip.style.setProperty('--added', colour);
        f.tip.style.setProperty('--on-added', textOn(colour));
        cards.recolour(f);
      });
      rememberAdded();
    }

    function addMap(key, quiet, colour) {
      if (key === SM.key || added.some(function (a) { return a.key === key; })) return Promise.resolve();
      return smLoadData(key).then(function (rows) {
        var layer = {
          key: key,
          title: SM_MAPS[key][1],
          colour: colour || freeColour()
        };
        added.push(layer);
        buildList();

        // A world map does not fit on the India image
        var world = key.indexOf('wld') !== -1;
        if (world && !SM.world) SM.useWorldBase();

        var places = SM.readEntries(rows, key + '/');
        // most files open with their own title; the heading already says it
        if (places[0] && places[0].empty && places[0].label.toLowerCase() === layer.title.toLowerCase()) places.shift();
        var fresh = [{ key: '', label: layer.title, info: '', empty: true, geom: null }].concat(places);
        fresh.forEach(function (en) { en.from = key; });
        var start = entries.length;
        var drawn = drawFeatures(map, fresh, layer.colour);
        entries.push.apply(entries, fresh);
        features.push.apply(features, drawn);
        drawn.forEach(function (f) {
          bindClicks(f);
          if (f && f.tip && state.revealed) setShown(f, true);
        });
        addItems(start, layer.colour);

        var head = items[start];
        head.classList.add('added-head');
        var dot = document.createElement('button');
        dot.className = 'btn added-colour';
        dot.title = 'Change the colour of ' + layer.title;
        dot.setAttribute('aria-label', dot.title);
        dot.setAttribute('aria-haspopup', 'dialog');
        dot.addEventListener('click', function (e) {
          e.stopPropagation();
          SM.pickColour(dot, layer.colour, layer.title, function (c) { recolour(layer, c); });
        });
        head.appendChild(dot);
        var bin = document.createElement('button');
        bin.className = 'btn';
        bin.title = 'Remove ' + layer.title;
        bin.setAttribute('aria-label', bin.title);
        bin.innerHTML = '<svg class="icon"><use href="#i-close"/></svg>';
        bin.addEventListener('click', function (e) { e.stopPropagation(); removeMap(key); });
        head.appendChild(bin);

        recolour(layer, layer.colour);
        layer.count = fresh.filter(function (en) { return !en.empty; }).length;
        showCount();
        rememberAdded();
        if (quiet) return;

        openSidebar();
        if (search && search.value) { search.value = ''; search.dispatchEvent(new Event('input')); }
        list.scrollTop = head.offsetTop - list.offsetTop;
        SM.toast(layer.title + ' added: ' + layer.count + ' places');

        // Make sure at least some of the new places are on screen
        var spots = drawn.filter(Boolean).map(function (f) { return f.anchor(); });
        if (spots.length && !spots.some(function (p) { return map.getBounds().contains(p); })) map.fitBounds(L.latLngBounds(spots), { padding: [60, 60] });
        else if (world && !SM.world) map.setView([20, 40], 2.5);
      }).catch(addFailed);
    }

    function addFailed(err) {
      console.error(err);
      SM.toast('That map could not be loaded. Check your connection and try again.');
    }

    function removeMap(key) {
      SM.closeColour();
      for (var i = entries.length - 1; i >= 0; i--) {
        if (entries[i].from !== key) continue;
        var f = features[i];
        if (f) {
          cards.show(f, false);
          f.clickable.concat(f.layer || []).forEach(function (l) { map.removeLayer(l); });
        }
        items[i].remove();
        entries.splice(i, 1);
        features.splice(i, 1);
        items.splice(i, 1);
      }
      added = added.filter(function (a) { return a.key !== key; });
      current = items.findIndex(function (li) { return li.classList.contains('focused'); });
      clearPopup();
      showCount();
      rememberAdded();
    }

    var importer = SM.createImporter({
      onPick: function (key) { addMap(key); },
      isOnMap: function (key) { return key === SM.key || added.some(function (a) { return a.key === key; }); }
    });
    var addBtn = sidebar.querySelector('.add-map');
    if (addBtn) addBtn.addEventListener('click', importer.open);

    // A reload keeps the maps added on this visit
    try {
      JSON.parse(sessionStorage.getItem(ADDED_KEY) || '[]').reduce(function (wait, saved) {
        return wait.then(function () { return addMap(saved[0], true, saved[1]); });
      }, Promise.resolve());
    } catch (e) { /* storage blocked */ }

    /* ---------------------------------------------------------------------
       Full-screen list (⛶ / Esc)
       --------------------------------------------------------------------- */

    var fullBtn = document.querySelector('.full-list');
    function setFullList(on) {
      document.body.classList.toggle('full-list-active', on);
      if (fullBtn) fullBtn.classList.toggle('active', on);
      if (on) openSidebar();
    }
    if (fullBtn) fullBtn.addEventListener('click', function () {
      setFullList(!document.body.classList.contains('full-list-active'));
    });

    /* ---------------------------------------------------------------------
       Nudge a label: click a shown label, then I / J / K / L
       --------------------------------------------------------------------- */

    var offsets = new WeakMap();
    document.addEventListener('pointerdown', function (e) {
      var tip = e.target.closest && e.target.closest('.reveal-all-tooltip');
      state.activeTip = tip && tip.style.display !== 'none' ? tip : null;
    });

    function moveTip(tip, x, y) {
      offsets.set(tip, { x: x, y: y });
      tip.style.translate = x + 'px ' + y + 'px'; // survives Leaflet repositioning
    }

    function nudge(tip, dx, dy) {
      var o = offsets.get(tip) || { x: 0, y: 0 };
      moveTip(tip, o.x + dx, o.y + dy);
    }

    // Drag a label to move it. A plain press no longer starts a text selection;
    // double-click still selects the label's text for copying.
    var tipPane = map.getPane('tooltipPane');
    var tipDrag = null;
    tipPane.addEventListener('mousedown', function (e) {
      if (e.detail === 1 && e.target.closest('.reveal-all-tooltip')) e.preventDefault();
    });
    tipPane.addEventListener('pointerdown', function (e) {
      var tip = e.target.closest('.reveal-all-tooltip');
      if (!tip || e.button !== 0) return;
      e.stopPropagation();
      state.activeTip = tip;
      var o = offsets.get(tip) || { x: 0, y: 0 };
      tipDrag = { tip: tip, x: e.clientX, y: e.clientY, ox: o.x, oy: o.y, moved: false, id: e.pointerId };
    });
    tipPane.addEventListener('pointermove', function (e) {
      if (!tipDrag) return;
      var mx = e.clientX - tipDrag.x, my = e.clientY - tipDrag.y;
      if (!tipDrag.moved) {
        if (Math.hypot(mx, my) < 4) return;
        tipDrag.moved = true;
        try { tipDrag.tip.setPointerCapture(tipDrag.id); } catch (err) { /* ignore */ }
        tipDrag.tip.classList.add('is-dragging');
        map.dragging.disable();
      }
      moveTip(tipDrag.tip, tipDrag.ox + mx, tipDrag.oy + my);
    });
    function endTipDrag() {
      if (!tipDrag) return;
      if (tipDrag.moved) map.dragging.enable();
      tipDrag.tip.classList.remove('is-dragging');
      tipDrag = null;
    }
    tipPane.addEventListener('pointerup', endTipDrag);
    tipPane.addEventListener('pointercancel', endTipDrag);

    // Double-click a label or card: select its text (ready for Ctrl/Cmd+C)
    map.getContainer().addEventListener('dblclick', function (e) {
      var el = e.target.closest('.reveal-all-tooltip, .sm-card');
      if (!el) return;
      e.preventDefault();
      var range = document.createRange();
      range.selectNodeContents(el.querySelector('.sm-card-title') || el);
      var sel = window.getSelection();
      sel.removeAllRanges();
      sel.addRange(range);
    });

    /* ---------------------------------------------------------------------
       Cards mode (C), card lines (Shift+C), re-arrange
       --------------------------------------------------------------------- */

    var cardsBtn = document.querySelector('.cards-btn');
    var nameBtns = document.querySelectorAll('[data-names]');
    var lineBtns = document.querySelectorAll('[data-line]');
    if (cardsBtn) SM.dropUp(cardsBtn, document.querySelector('.cards-pop'));
    var rearrangeBtn = document.querySelector('.rearrange-btn');

    function syncCardUi() {
      document.body.classList.toggle('cards-mode', cardsOn);
      nameBtns.forEach(function (b) { b.setAttribute('aria-pressed', (b.getAttribute('data-names') === 'cards') === cardsOn); });
      lineBtns.forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-line') === cards.line()); });
    }

    // What a place is seen as, as a solid colour: its filling, or its outline if that says more
    // (the filling is faint or white, or there is none)
    function colourOf(f) {
      var el = f.paths()[0], look = el && getComputedStyle(el);
      if (!look) return '';
      function solid(c, opacity) {
        var v = /^rgb/.test(c) && c.match(/[\d.]+/g).map(Number);
        return v ? { c: 'rgb(' + v.slice(0, 3).join(', ') + ')', a: (v.length > 3 ? v[3] : 1) * opacity, white: Math.min(v[0], v[1], v[2]) > 235 } : null;
      }
      var fill = f.kind === 'line' ? null : solid(look.fill, look.fillOpacity), line = solid(look.stroke, look.strokeOpacity);
      if (fill && !fill.a) fill = null;
      var useLine = line && line.a > 0.35 && !line.white && (!fill || fill.white || fill.a < 0.3);
      return useLine || !fill ? (line ? line.c : '') : fill.c;
    }

    // This map's own colours (not those of added maps) -> how often each occurs
    function ownColours(most) {
      var seen = {}, n = 0;
      for (var i = 0; i < features.length && n < most; i++) {
        var c = features[i] && !entries[i].from && colourOf(features[i]);
        if (!c) continue;
        seen[c] = (seen[c] || 0) + 1;
        n++;
      }
      return seen;
    }

    // The edge of a card has the main colour of the map's places
    function cardAccent() {
      var seen = ownColours(80), main = Object.keys(seen).sort(function (a, b) { return seen[b] - seen[a]; })[0];
      if (main) document.documentElement.style.setProperty('--card-accent', main);
      else document.documentElement.style.removeProperty('--card-accent');
    }
    new MutationObserver(function () { cardAccent(); setTimeout(cardAccent, 800); }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    cardAccent();
    setTimeout(cardAccent, 800);                                // colours ease in

    function setCards(on) {
      cardsOn = on;
      SM.store.set('cards', on ? '1' : '0');
      syncCardUi();
      features.forEach(function (f) { if (f && f.tip) render(f); });
    }

    nameBtns.forEach(function (b) {
      b.addEventListener('click', function () { setCards(b.getAttribute('data-names') === 'cards'); });
    });
    lineBtns.forEach(function (b) {
      b.addEventListener('click', function () { cards.setLine(b.getAttribute('data-line')); syncCardUi(); });
    });
    if (rearrangeBtn) rearrangeBtn.addEventListener('click', function () { cards.rearrange(); });
    document.addEventListener('sm:fontsize', function () { if (cardsOn) requestAnimationFrame(cards.refresh); });
    syncCardUi();

    /* ---------------------------------------------------------------------
       Shortcut help (?)
       --------------------------------------------------------------------- */

    var help = document.getElementById('help');
    function toggleHelp(force) {
      if (!help) return;
      help.hidden = typeof force === 'boolean' ? !force : !help.hidden;
    }
    if (help) help.addEventListener('click', function () { toggleHelp(false); });
    var helpBtn = document.querySelector('.help-btn');
    if (helpBtn) helpBtn.addEventListener('click', function () { toggleHelp(); });

    /* ---------------------------------------------------------------------
       Keyboard
       --------------------------------------------------------------------- */

    var NUDGE = { i: [0, -10], k: [0, 10], j: [-10, 0], l: [10, 0] };

    SM.onKey(function (e, key) {
      var mod = e.ctrlKey || e.metaKey;

      if (importer.isOpen()) return importer.key(e, key);
      if (rowMenu) {
        if (key === 'Escape') { closeRowMenu(); if (items[current]) items[current].focus(); return true; }
        if (key === 'ArrowDown' || key === 'ArrowUp') {
          var links = rowMenu.querySelectorAll('a');
          (document.activeElement === links[0] ? links[1] : links[0]).focus();
          return true;
        }
        return false;
      }

      if (mod && key === 'i') { toggleInfo(); return true; }
      if (mod || e.altKey) return false;

      var inSearch = e.target === search;
      var focusOnControl = !inSearch && e.target.closest && e.target.closest('button, a, input, select, textarea');
      var focusOnField = !inSearch && e.target.closest && e.target.closest('input, select, textarea');

      // Sidebar navigation works whether or not the list has focus
      if ((key === 'ArrowDown' || key === 'ArrowUp') && sidebarOpen() && !focusOnField) {
        step(key === 'ArrowDown' ? 1 : -1);
        return true;
      }
      if (key === 'Enter' && sidebarOpen() && current >= 0 && !focusOnControl) {
        items[current].click();
        return true;
      }
      if (key === 'F4' || (e.shiftKey && key === '$')) { toggleSidebar(); return true; }
      if (key === 'F3') {
        openSidebar();
        (items[current] || sidebar).focus();
        return true;
      }
      if (key === 'Escape') {
        if (help && !help.hidden) toggleHelp(false);
        else setFullList(false);
        state.activeTip = null;
        return false;
      }

      if (SM.isTyping(e)) return false;

      if (state.activeTip && NUDGE[key]) {
        nudge(state.activeTip, NUDGE[key][0], NUDGE[key][1]);
        return true;
      }
      switch (key) {
        case 'r': toggleReveal(); return true;
        case 'c':
          if (e.shiftKey) { if (!cardsOn) setCards(true); cards.nextLine(); syncCardUi(); }
          else setCards(!cardsOn);
          return true;
        case 't':
        case 'i': toggleInfo(); return true;
        case '?': toggleHelp(); return true;
        case '+': openSidebar(); importer.open(); return true;
        case '/':
          if (e.shiftKey) { toggleHelp(); return true; } // some layouts report Shift+/ as "/"
          openSidebar(); if (search) search.focus(); return true;
      }
      return false;
    });
  }

  /* -----------------------------------------------------------------------
     Draw the features.

     Pass 1 (data order): polygon outlines, plus an under-layer copy of every
     point and line. Points and lines have always been painted twice on this
     site, and the translucent fills / thin strokes in location_color.css were
     tuned against that look, so the under-layer is kept on purpose (it has no
     label and shares the feature's click handler).

     Pass 2 (data order): the clickable point / line layers and the anchors for
     polygon labels, each with a permanent label that starts hidden.

     colour: set for maps added with +. It replaces this map's own colours
     (see .added in app.css).
     ----------------------------------------------------------------------- */
  function drawFeatures(map, entries, colour) {
    function look(style, en) {
      var more = (colour ? ' added' : '') + (en ? SM.kindClass(en) : '');
      if (!more) return style;
      return L.extend({}, style, { className: style.className + more }, en && en.kind ? { smoothFactor: 0 } : null);
    }
    function paint(layer) {
      var el = colour && layer.getElement && layer.getElement();
      if (el) el.style.setProperty('--added', colour);
      return layer;
    }
    // Some seas and regions are stored as closed lines: tint their inside too
    function isLoop(pts) {
      var a = pts[0], b = pts[pts.length - 1];
      return pts.length > 3 && Math.abs(a[0] - b[0]) < 0.01 && Math.abs(a[1] - b[1]) < 0.01;
    }
    var features = entries.map(function () { return null; });
    var under = [];

    entries.forEach(function (en, i) {
      var g = en.geom;
      if (!g) return;
      if (Array.isArray(g)) {
        var parts = g.map(function (part) { return paint(L.polyline(part.coordinates, look(OUTLINE_STYLE, en)).addTo(map)); });
        features[i] = {
          kind: 'area',
          key: en.key, label: en.label, info: en.info,
          clickable: parts,
          paths: function () { return parts.map(function (p) { return p.getElement(); }); }
        };
      } else if (g.type === 'Point') {
        under[i] = paint(L.circleMarker(g.coordinates, look(UNDER_POINT)).addTo(map));
      } else if (g.type === 'LineString') {
        under[i] = paint(L.polyline(g.coordinates, look(UNDER_LINE, en)).addTo(map));
      }
    });

    entries.forEach(function (en, i) {
      var g = en.geom, layer = null, f = features[i];
      if (!g) return;

      if (Array.isArray(g)) {
        var c = SM.centroid(g);
        if (c) {
          layer = L.marker(c, {
            icon: L.divIcon({ className: 'reveal-all-tooltip-icon', html: '●', iconSize: [1, 1] })
          });
        }
      } else if (g.type === 'Point') {
        layer = L.circleMarker(g.coordinates, look(POINT_STYLE));
        f = features[i] = { kind: 'point', key: en.key, label: en.label, info: en.info, clickable: [layer, under[i]] };
      } else if (g.type === 'LineString') {
        layer = L.polyline(g.coordinates, look(LINE_STYLE, en));
        if (colour && isLoop(g.coordinates)) layer.options.className += ' loop';
        f = features[i] = { kind: 'line', key: en.key, label: en.label, info: en.info, clickable: [layer, under[i]] };
      }
      if (!layer) return;

      layer.bindTooltip(SM.labelHtml(en), LABEL).addTo(map);
      if (!Array.isArray(g)) paint(layer);
      f.colour = colour;
      f.flow = en.kind;
      f.layer = layer;
      f.tip = layer.getTooltip().getElement();
      f.tip.style.display = 'none';
      if (colour) { f.tip.classList.add('added'); f.tip.style.setProperty('--added', colour); }
      if (en.kind) f.clickable.push(paint(SM.flowHeads(map, en, look(LINE_STYLE, en).className)));
      if (!f.paths) f.paths = function () { return [layer.getElement()]; };
      // Where a card's leader starts: the point, a river's midpoint, or an area's centre
      f.anchor = function () { return f._anchor || (f._anchor = layer.getLatLng ? layer.getLatLng() : layer.getCenter()); };
    });

    return features;
  }
})();
