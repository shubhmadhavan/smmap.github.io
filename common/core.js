/* =========================================================================
   SM-Map core — shared by the Learn page (Map_Game_2_dark.html)
   and the Quiz page (Map_Game_dark.html).

   - Leaflet map + India base image / world tiles
   - WKT parsing (POINT, LINESTRING, POLYGON, GEOMETRYCOLLECTION)
   - Themes (base image + stylesheet), font size, shared keyboard shortcuts
   ========================================================================= */
(function () {
  'use strict';

  var boot = window.SM_BOOT || { key: '', world: false, ready: Promise.reject(new Error('maps.js missing')) };

  /* ---- Constants -------------------------------------------------------- */


  // Lat/Lng of the India base image's corners. Every India_OS_*.jpg shares
  // these bounds, so coordinates line up whichever theme is active.
  var IMAGE_BOUNDS = [[-2.0, 36.78], [41.33, 121.216]];
  var DEFAULT_IMAGE = '../Map_Images/India_OS_dark.jpg';
  var TILES = '../Map_Images/map_tiles/{z}_{x}_{y}.png';   // zoom 0–6, enlarged beyond

  /* Tile themes (same as Cartouche): each recolours the tiles with a "gradient map".
     The tiles have three brightness bands (labels dark, water ~0.85, land ~0.98) with
     borders in between, so each band gets its own colour. pal = [land, water, border, label].
     "classic" keeps the world maps' original look (CSS filters in app.css). */
  var TILE_THEMES = {
    classic:   { name: 'Classic',   note: 'The original world map look', sw: ['#d3d8da', '#7d8a92'] },
    atlas:     { name: 'Atlas',     note: 'Ink on cream',        pal: ['#f6f1e6', '#cdd7d6', '#d8b3a6', '#6b6255'], sw: ['#f6f1e6', '#b4361f'] },
    gazette:   { name: 'Gazette',   note: 'Antique broadsheet',  pal: ['#efe2c3', '#cbb894', '#9c7c55', '#5a4228'], sw: ['#e9dcc0', '#8a3a12'] },
    nocturne:  { name: 'Nocturne',  note: 'Dark, amber leaders', pal: ['#26282e', '#111216', '#4f473b', '#a59d8d'], sw: ['#1b1d22', '#e8b04a'] },
    blueprint: { name: 'Blueprint', note: 'Drafting table',      pal: ['#1f4d8f', '#133a74', '#88aade', '#dbe6ff'], sw: ['#173a6b', '#ffffff'] },
    verdant:   { name: 'Verdant',   note: 'Soft greens',         pal: ['#edf0da', '#b7d2d4', '#b3c494', '#4d5c44'], sw: ['#dfe6d0', '#2f6b3a'] },
    chart:     { name: 'Chart',     note: 'Nautical blues',      pal: ['#f4efe1', '#a7c3d8', '#c4a283', '#33475e'], sw: ['#cfdcc0', '#1f4e79'] },
    ember:     { name: 'Ember',     note: 'Charcoal & gold',     pal: ['#2b2723', '#131517', '#6e5730', '#c9b48a'], sw: ['#2c2a26', '#ffd25a'] },
    graphite:  { name: 'Graphite',  note: 'Stark monochrome',    pal: ['#ffffff', '#dedede', '#a9a9a9', '#4a4a4a'], sw: ['#e4e4e4', '#111111'] },
    coast:     { name: 'Coast',     note: 'Clean & colourful',   pal: ['#fbfaf5', '#9fd0de', '#e3b3be', '#3b5560'], sw: ['#eaf0f2', '#0b6e99'] },
    original:  { name: 'Original',  note: 'Tiles as they are',   sw: ['#fafaf8', '#d4dadc'] }
  };
  var HOME = '../index.html';


  // India map styles: base image + interface colours (html[data-theme], see app.css).
  // Ctrl/Alt/Cmd + 1-4 picks one. The ids are the localStorage values used since the
  // first version, so saved choices carry over ("default" is stored as nothing).
  // tones: brightness of the sea and of the land, for the halftone.
  var THEMES = [
    { id: 'default',    key: '4', name: 'Standard', note: 'Parchment land, teal sea', icon: 2, image: DEFAULT_IMAGE, ui: 'default', tones: [0.41, 0.84] },
    { id: 'isToggled3', key: '1', name: 'Grey',     note: 'Relief with rivers',       icon: 3, image: '../Map_Images/India_OS_Grey.jpg',  ui: 'default', tones: [0.39, 0.83] },
    { id: 'isToggled4', key: '2', name: 'Green',    note: 'Physical greens',          icon: 4, image: '../Map_Images/India_OS_Green.jpg', ui: 'green', tones: [0.42, 0.90] },
    { id: 'isToggled1', key: '3', name: 'Beige',    note: 'Old paper',                icon: 1, image: '../Map_Images/India_OS_baige.jpg', ui: 'beige', tones: [0.52, 0.85] }
  ];

  var FONT = { min: 9, max: 17, fallback: 10 };

  /* ---- Small helpers ---------------------------------------------------- */


  var store = {
    get: function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set: function (k, v) { try { localStorage.setItem(k, v); } catch (e) {} },
    del: function (k) { try { localStorage.removeItem(k); } catch (e) {} }
  };


  // Drop consecutive identical points
  function dedupe(pts, min) {
    var out = pts.filter(function (p, i) {
      return i === 0 || p[0] !== pts[i - 1][0] || p[1] !== pts[i - 1][1];
    });
    return out.length >= min ? out : pts;   // never collapse a shape away
  }

  function isTyping(e) {
    var t = e.target;
    return !!t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName));
  }

  function escapeHtml(text) {
    return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  // "one; two." -> ["one", "two"]
  function notes(info) {
    return (info || '').split(';').map(function (s) { return s.trim(); }).filter(Boolean)
      .map(function (s, i, all) { return i === all.length - 1 ? s.replace(/\.+$/, '') : s; });
  }

  // A label's markup: the name, then its notes (shown in info mode, see .nl in app.css)
  function labelHtml(entry) {
    var list = notes(entry.info);
    return escapeHtml(entry.label) +
      (list.length ? '<br><span class="nl">' + list.map(escapeHtml).join('.<br>') + '</span>' : '');
  }

  var isPhone = window.matchMedia('(max-width: 768px)').matches ||
                /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);

  /* ---- WKT parsing ------------------------------------------------------
     Kept behaviour-identical to the original parser: WKT stores "lon lat",
     Leaflet wants [lat, lon]. POLYGON rings become closed LineStrings flagged
     isPolygonBoundary (drawn as outlines, filled by location_color.css).
     ----------------------------------------------------------------------- */
  function toLatLng(pair) {
    var p = pair.split(' ');
    return [parseFloat(p[1]), parseFloat(p[0])];
  }

  function parseGeometry(wkt) {
    var type = wkt.split(' ')[0];

    if (type === 'GEOMETRYCOLLECTION') {
      var polys = wkt.match(/(POLYGON) \(\([^)]+\)\)/g);
      if (!polys) return [];
      var out = [];
      polys.forEach(function (g) {
        var parsed = parseGeometry(g.trim());
        if (Array.isArray(parsed)) out.push.apply(out, parsed);
        else if (parsed) out.push(parsed);
      });
      return out;
    }

    if (type === 'POINT') {
      var c = wkt.replace(type, '').trim().slice(1, -1).split(', ')[0];
      return { type: 'Point', coordinates: toLatLng(c) };
    }

    if (type === 'POLYGON') {
      var rings = wkt.match(/\(\(.+?\)\)/g);
      if (!rings) return null;
      return rings.map(function (ring) {
        return {
          type: 'LineString',
          coordinates: dedupe(ring.replace(/[()]/g, '').split(', ').map(toLatLng), 4),
          isPolygonBoundary: true
        };
      });
    }

    if (type === 'LINESTRING') {
      return {
        type: 'LineString',
        coordinates: dedupe(wkt.replace(type, '').trim().slice(1, -1).split(', ').map(toLatLng), 2)
      };
    }

    return null;
  }

  // Average of every vertex (same label anchor the original used)
  function centroid(parts) {
    var lat = 0, lng = 0, n = 0;
    parts.forEach(function (g) {
      var pts = g.type === 'Point' ? [g.coordinates] : g.coordinates;
      pts.forEach(function (p) { lat += p[0]; lng += p[1]; n++; });
    });
    return n ? [lat / n, lng / n] : null;
  }

  /* Turn a map's rows  ["Name", "info; more info", "WKT"]  into entries:
     { key, label, info, empty, geom }   geom = parsed geometry, or null for headings.
     key is unique within the map (used to remember where cards were dragged). */
  function readEntries(rows, prefix) {
    var seen = {};
    return (rows || boot.data || []).map(function (row) {
      var name = row[0] || '', wkt = (row[2] || '').trim();
      var key = (prefix || '') + name;
      seen[key] = (seen[key] || 0) + 1;
      if (seen[key] > 1) key += ' #' + seen[key];
      return {
        key: key,
        label: name,
        info: row[1] || '',
        empty: !wkt,                        // headings / notes in the list
        geom: wkt ? parseGeometry(wkt) : null
      };
    });
  }

  /* ---- Map -------------------------------------------------------------- */

  var map = null, overlay = null, tiles = null, halftone = null;
  var halftoneOn = store.get('halftone') !== '0';
  var tileMode = boot.world || store.get('baseMap') === 'tiles';

  function createMap() {
    map = L.map('map', { doubleClickZoom: false, zoomSnap: 0.5, zoomDelta: 0.5, zoomControl: false, scrollWheelZoom: false })
      .setView(isPhone ? [20.0760, 80.9629] : [20.5937, 80.9629], isPhone ? 4 : 5);
    window.map = map; // handy from the console

    if (boot.world) {
      document.body.classList.add('world-map');
      map.setView([0, 0], 2);
      map.setMaxZoom(6.3);
    } else if (isPhone) {
      // Tall phone screens: zoom in towards filling the height, but keep all of India in view
      var fill = map.getBoundsZoom(IMAGE_BOUNDS, true);
      var india = map.getBoundsZoom([[6.5, 68], [35.7, 97.4]]);
      var z = Math.min(fill, india);
      if (z > map.getZoom()) map.setView([22, 82.7], z, { animate: false });
    }
    map.createPane('basePane').style.zIndex = 150;  // the India image, under tiles, dots and places
    buildTileFilters();
    if (window.SMHalftone) halftone = window.SMHalftone(map, { draw: drawBase });
    setBase(tileMode, false);
    setHalftone(halftoneOn);

    // Keep Leaflet's size in sync when late CSS / mobile bars / rotation resize the container
    var pending = 0;
    function refresh() {
      cancelAnimationFrame(pending);
      pending = requestAnimationFrame(function () { map.invalidateSize(); });
    }
    if (window.ResizeObserver) new ResizeObserver(refresh).observe(map.getContainer());
    window.addEventListener('load', refresh);
    window.addEventListener('orientationchange', function () { setTimeout(refresh, 300); });
    document.addEventListener('visibilitychange', function () { if (!document.hidden) refresh(); });

    // Let the user select tooltip text without dragging the map
    var tipPane = map.getPane('tooltipPane');
    tipPane.addEventListener('pointerover', function (e) {
      if (e.target.closest('.leaflet-tooltip')) map.dragging.disable();
    });
    tipPane.addEventListener('pointerout', function (e) {
      var to = e.relatedTarget;
      if (!(to && to.closest && to.closest('.leaflet-tooltip'))) map.dragging.enable();
    });

    smoothWheelZoom(map);
    initThemeMenu();
    return map;
  }

  /* ---- Smooth wheel / trackpad zoom --------------------------------------
     Leaflet's built-in wheel zoom jumps half a level per notch with a short
     animation, which stutters when events arrive quickly (trackpads, fast
     wheels). Instead, glide towards the target zoom on every animation frame,
     keeping the point under the cursor still. Layers are only scaled while
     gliding and re-drawn once at the end, like Leaflet's own zoom animation.
     ----------------------------------------------------------------------- */
  function smoothWheelZoom(map) {
    var PX_PER_LEVEL = 150;  // one mouse-wheel notch (~100px) is about two-thirds of a level
    var PINCH_BOOST = 4;     // trackpad pinch (ctrl + wheel) sends small deltas
    var EASE = 0.78;         // share of the distance left after each 60 Hz frame
    var target = null, anchorPt = null, anchorLL = null, raf = 0, last = 0;

    function finish() {
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
      if (target !== null) { target = null; map._moveEnd(true); }
    }

    function step(now) {
      if (map._animatingZoom) { finish(); return; }
      var dt = Math.min(64, now - last);
      last = now;
      var z = map.getZoom();
      var next = z + (target - z) * (1 - Math.pow(EASE, dt / 16.7));
      var done = Math.abs(target - next) < 0.002;
      if (done) next = target;
      // keep the point under the cursor fixed
      var centerPx = map.project(anchorLL, next).subtract(anchorPt).add(map.getSize().divideBy(2));
      map._move(map.unproject(centerPx, next), next);
      if (done) { raf = 0; finish(); }
      else raf = requestAnimationFrame(step);
    }

    map.getContainer().addEventListener('wheel', function (e) {
      e.preventDefault();
      // scroll distance in pixels, the same on every OS (lines / pages converted)
      var d = -e.deltaY * (e.deltaMode === 1 ? 33 : e.deltaMode === 2 ? 100 : 1);
      if (!d) return;
      if (e.ctrlKey) d *= PINCH_BOOST;
      d = Math.max(-PX_PER_LEVEL, Math.min(PX_PER_LEVEL, d));  // at most 1 level per event
      if (target === null) {
        map._stop();
        target = map.getZoom();
        map._moveStart(true, false);
      }
      target = Math.max(map.getMinZoom(), Math.min(map.getMaxZoom(), target + d / PX_PER_LEVEL));
      anchorPt = map.mouseEventToContainerPoint(e);
      anchorLL = map.containerPointToLatLng(anchorPt);
      if (!raf) { last = performance.now(); raf = requestAnimationFrame(step); }
    }, { passive: false });

    map.on('dragstart', finish);  // grabbing the map stops the glide
  }

  /* ---- Base map: India image or tiles (B) -------------------------------- */

  // remember = false: for this visit only (first load, or a world map added to an India map)
  function setBase(useTiles, remember) {
    if (boot.world) useTiles = true;
    tileMode = useTiles;
    document.body.classList.toggle('tiles-base', useTiles);
    if (!boot.world && remember !== false) store.set('baseMap', useTiles ? 'tiles' : 'image');

    if (useTiles) {
      if (overlay) { map.removeLayer(overlay); overlay = null; }
      if (!tiles) {
        tiles = L.tileLayer(TILES, boot.world
          ? { attribution: '&copy; CARTO' }
          : { attribution: '&copy; CARTO', maxNativeZoom: 6, maxZoom: 12 });
        tiles.on('tileload', function () { if (halftone) halftone.refresh(); });
      }
      if (!map.hasLayer(tiles)) tiles.addTo(map);
      document.documentElement.removeAttribute('data-theme'); // the interface keeps its night colours
      applyTileTheme(tileThemeKey());
    } else {
      if (tiles && map.hasLayer(tiles)) map.removeLayer(tiles);
      map.getPane('tilePane').style.filter = '';
      document.body.classList.remove('tiles-classic', 'tiles-themed');
      if (!overlay) {
        overlay = L.imageOverlay(activeTheme().image, IMAGE_BOUNDS, { pane: 'basePane' }).addTo(map);
        overlay.on('load', function () { map.invalidateSize(); shrinkImage(); });
      }
      applyTheme(activeTheme());
    }
  }

  function toggleBase() { if (!boot.world) setBase(!tileMode); }

  /* ---- Halftone ---------------------------------------------------------- */

  // The India images are 7680 px wide; the dots only need a quarter of that
  var baseCopy = null;
  function shrinkImage() {
    var img = overlay && overlay.getElement();
    if (!img || !img.naturalWidth) return;
    var c = document.createElement('canvas');
    c.width = 1920;
    c.height = Math.round(1920 * img.naturalHeight / img.naturalWidth);
    var g = c.getContext('2d');
    g.imageSmoothingQuality = 'high';
    g.drawImage(img, 0, 0, c.width, c.height);
    baseCopy = c;
    if (halftone) halftone.refresh();
  }

  // Paint what is in view, in container pixels, for the halftone to read
  function drawBase(g) {
    if (!tileMode) {
      if (!baseCopy) return false;
      var a = map.latLngToContainerPoint([IMAGE_BOUNDS[1][0], IMAGE_BOUNDS[0][1]]);
      var b = map.latLngToContainerPoint([IMAGE_BOUNDS[0][0], IMAGE_BOUNDS[1][1]]);
      g.drawImage(baseCopy, a.x, a.y, b.x - a.x, b.y - a.y);
      return true;
    }
    var offset = map.getPixelOrigin().subtract(map._getMapPanePos()), any = false;
    Object.keys(tiles._tiles).map(function (k) { return tiles._tiles[k]; })
      .sort(function (p, q) { return p.coords.z - q.coords.z; })
      .forEach(function (t) {
        if (!t.el.complete || !t.el.naturalWidth) return;
        var s = 256 * map.getZoomScale(map.getZoom(), t.coords.z);
        g.drawImage(t.el, t.coords.x * s - offset.x, t.coords.y * s - offset.y, s + 0.5, s + 0.5);
        any = true;
      });
    return any;
  }

  var luminance = function (rgb) { return 0.299 * rgb[0] + 0.587 * rgb[1] + 0.114 * rgb[2]; };

  // Which tones count as dark and light, and the colour of the dots, for the map on screen
  function halftoneLook() {
    if (!tileMode) {
      var th = activeTheme();
      return { lo: th.tones[0], hi: th.tones[1], ink: [0.03, 0.05, 0.12], strength: 0.42 };
    }
    var key = tileThemeKey(), t = TILE_THEMES[key];
    if (!t.pal) {                                    // classic / original: the tiles' own two tones
      var classic = key === 'classic';
      var f = function (v) { return classic ? (v * 0.68 - 0.5) * 1.9 + 0.5 : v; };
      return { smooth: true, lo: f(0.84), hi: f(0.98), lut: f, ink: [0.06, 0.09, 0.16], strength: classic ? 0.36 : 0.22 };
    }
    var stops = tileStops(t.pal), land = luminance(hexRGB(t.pal[0])), water = luminance(hexRGB(t.pal[1]));
    var lut = function (v) { return luminance(stops(v)); };
    if (Math.max(land, water) < 0.36) {              // night themes: glowing dots on the land
      return { lo: water, hi: land + (land - water) * 0.6, lut: lut, light: true, ink: hexRGB(t.pal[3]), strength: 0.34 };
    }
    var ink = hexRGB(t.pal[3]);
    if (luminance(ink) > 0.6) ink = hexRGB('#071a3a');   // blueprint: its labels are white, print in deep blue
    return { smooth: true, lo: Math.min(land, water), hi: Math.max(land, water), lut: lut, ink: ink, strength: 0.42 };
  }

  function setHalftone(show, save) {
    halftoneOn = show;
    if (save) store.set('halftone', show ? '1' : '0');
    document.body.classList.toggle('halftone-on', show);
    if (halftone) { if (map) halftone.look(halftoneLook()); halftone.set(show); }
    var sw = document.querySelector('.theme-pop [role="switch"]');
    if (sw) sw.setAttribute('aria-checked', show);
  }

  /* ---- Tile themes ------------------------------------------------------- */

  function hexRGB(h) { return [1, 3, 5].map(function (i) { return parseInt(h.slice(i, i + 2), 16) / 255; }); }

  // Palette -> function from a tile's brightness (0-1) to its colour
  function tileStops(pal) {
    var c = pal.map(hexRGB), land = c[0], water = c[1], border = c[2], label = c[3];
    var stops = [[0, label], [0.7, label], [0.83, water], [0.875, water], [0.925, border], [0.962, land], [1, land]];
    return function (x) {
      var k = 0;
      while (k < stops.length - 2 && x > stops[k + 1][0]) k++;
      var x0 = stops[k][0], c0 = stops[k][1], x1 = stops[k + 1][0], c1 = stops[k + 1][1];
      var f = x1 === x0 ? 0 : Math.max(0, Math.min(1, (x - x0) / (x1 - x0)));
      return c0.map(function (v, j) { return v + (c1[j] - v) * f; });
    };
  }

  // One <filter> per palette theme (gradient map over the tiles' brightness), as in Cartouche
  function buildTileFilters() {
    if (document.getElementById('tile-filters')) return;
    var N = 160, defs = '';
    Object.keys(TILE_THEMES).forEach(function (key) {
      var t = TILE_THEMES[key];
      if (!t.pal) return;
      var colourAt = tileStops(t.pal), ch = [[], [], []];
      for (var i = 0; i < N; i++) {
        colourAt(i / (N - 1)).forEach(function (v, j) { ch[j].push(v.toFixed(4)); });
      }
      defs += '<filter id="tf-' + key + '" color-interpolation-filters="sRGB" x="0" y="0" width="100%" height="100%">' +
        '<feColorMatrix type="matrix" values=".2126 .7152 .0722 0 0 .2126 .7152 .0722 0 0 .2126 .7152 .0722 0 0 0 0 0 1 0"/>' +
        '<feComponentTransfer>' + ['R', 'G', 'B'].map(function (n, j) {
          return '<feFunc' + n + ' type="table" tableValues="' + ch[j].join(' ') + '"/>';
        }).join('') + '</feComponentTransfer></filter>';
    });
    var svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.id = 'tile-filters';
    svg.setAttribute('width', '0');
    svg.setAttribute('height', '0');
    svg.setAttribute('aria-hidden', 'true');
    svg.style.position = 'absolute';
    svg.innerHTML = '<defs>' + defs + '</defs>';
    document.body.prepend(svg);
  }

  // World maps start in Classic (their original look); India tile maps in Atlas
  function tileThemeKey() {
    var k = store.get('tileTheme');
    return TILE_THEMES[k] ? k : (boot.world ? 'classic' : 'atlas');
  }

  function swatch(t) {
    return 'linear-gradient(135deg, ' + t.sw[0] + ' 52%, ' + t.sw[1] + ' 52%)';
  }

  function applyTileTheme(key, save) {
    var t = TILE_THEMES[key] || TILE_THEMES.atlas;
    if (save) store.set('tileTheme', key);
    if (tileMode) {
      document.body.classList.toggle('tiles-classic', key === 'classic');
      document.body.classList.toggle('tiles-themed', key !== 'classic');
      map.getPane('tilePane').style.filter = t.pal ? 'url(#tf-' + key + ')' : '';
      if (halftone) halftone.look(halftoneLook());
      syncThemeMenu();
    }
  }

  /* ---- Map styles (India image) ------------------------------------------ */

  function activeTheme() {
    var id = store.get('activeTheme');
    for (var i = 0; i < THEMES.length; i++) if (THEMES[i].id === id) return THEMES[i];
    if (id) store.del('activeTheme');
    return THEMES[0];
  }

  function applyTheme(theme) {
    if (theme === THEMES[0]) store.del('activeTheme'); else store.set('activeTheme', theme.id);
    if (tileMode) return;
    if (theme.ui === 'default') document.documentElement.removeAttribute('data-theme');
    else document.documentElement.setAttribute('data-theme', theme.ui);
    if (overlay && overlay._url !== theme.image) { baseCopy = null; overlay.setUrl(theme.image); }
    if (halftone) halftone.look(halftoneLook());
    syncThemeMenu();
  }

  // From the menu or Ctrl + 1-4: also brings the India image back from the tile map
  function pickIndia(theme) {
    if (boot.world) return;
    store[theme === THEMES[0] ? 'del' : 'set']('activeTheme', theme.id);
    if (tileMode) setBase(false); else applyTheme(theme);
  }

  function pickTile(key) {
    store.set('tileTheme', key);
    if (tileMode) applyTileTheme(key); else setBase(true);
  }

  /* ---- Theme menu: every map style in one list ----------------------------- */

  function initThemeMenu() {
    var btn = document.querySelector('.theme-btn'), pop = document.querySelector('.theme-pop');
    if (!btn || !pop) return;

    function option(attr, id, face, t) {
      return '<button role="menuitemradio" aria-checked="false" ' + attr + '="' + id + '">' + face +
        '<span>' + t.name + '<small>' + t.note + '</small></span></button>';
    }
    var india = boot.world ? '' : '<p class="pop-head">India map</p>' + THEMES.map(function (t) {
      return option('data-theme-id', t.id, '<img src="../Map_Images/india_icon_' + t.icon + '.png" alt="">', t);
    }).join('');
    var world = '<p class="pop-head">' + (boot.world ? 'World map' : 'Tile map') + '</p>' + Object.keys(TILE_THEMES).map(function (key) {
      var t = TILE_THEMES[key];
      return option('data-tile-theme', key, '<i class="tile-swatch" style="background:' + swatch(t) + '"></i>', t);
    }).join('');

    pop.innerHTML = '<div class="pop-scroll">' + india + world + '</div>' +
      '<button class="pop-switch" role="switch" aria-checked="' + halftoneOn + '"><span>Halftone dots</span><i class="switch"></i></button>';

    pop.addEventListener('click', function (e) {
      var b = e.target.closest('button');
      if (!b) return;
      if (b.hasAttribute('data-theme-id')) {
        var id = b.getAttribute('data-theme-id');
        pickIndia(THEMES.filter(function (t) { return t.id === id; })[0]);
      } else if (b.hasAttribute('data-tile-theme')) pickTile(b.getAttribute('data-tile-theme'));
      else setHalftone(!halftoneOn, true);
    });
    dropUp(btn, pop);
    syncThemeMenu();
  }

  function syncThemeMenu() {
    var btn = document.querySelector('.theme-btn');
    if (!btn) return;
    var india = activeTheme(), tileKey = tileThemeKey();
    btn.title = 'Map theme: ' + (tileMode ? TILE_THEMES[tileKey] : india).name;
    btn.innerHTML = tileMode
      ? '<i class="tile-swatch" style="background:' + swatch(TILE_THEMES[tileKey]) + '"></i>'
      : '<img src="../Map_Images/india_icon_' + india.icon + '.png" alt="">';
    document.querySelectorAll('[data-theme-id]').forEach(function (b) {
      b.setAttribute('aria-checked', !tileMode && b.getAttribute('data-theme-id') === india.id);
    });
    document.querySelectorAll('[data-tile-theme]').forEach(function (b) {
      b.setAttribute('aria-checked', tileMode && b.getAttribute('data-tile-theme') === tileKey);
    });
  }

  /* ---- Drop-up menus -------------------------------------------------------- */

  var openPop = null;   // { btn, pop }

  function closePop(refocus) {
    if (!openPop) return;
    var was = openPop;
    openPop = null;
    was.pop.hidden = true;
    was.btn.setAttribute('aria-expanded', 'false');
    if (refocus) was.btn.focus();
    chromeActivity();
  }

  function dropUp(btn, pop) {
    btn.setAttribute('aria-haspopup', 'true');
    btn.setAttribute('aria-expanded', 'false');
    btn.addEventListener('click', function () {
      if (openPop && openPop.btn === btn) { closePop(); return; }
      closePop();
      pop.hidden = false;
      btn.setAttribute('aria-expanded', 'true');
      openPop = { btn: btn, pop: pop };
      var on = pop.querySelector('[aria-checked="true"]:not([role="switch"]), [aria-pressed="true"]') || pop.querySelector('button');
      if (on) on.focus({ focusVisible: false });
      if (on) on.scrollIntoView({ block: 'nearest' });
      chromeActivity();
    });
  }

  document.addEventListener('pointerdown', function (e) {
    if (openPop && !openPop.pop.contains(e.target) && !openPop.btn.contains(e.target)) closePop();
  }, true);

  // Arrow keys move through an open menu, Esc closes it. Returns true when used.
  function popKey(key) {
    if (!openPop) return false;
    if (key === 'Escape') { closePop(true); return true; }
    if (key !== 'ArrowDown' && key !== 'ArrowUp') return false;
    var items = Array.prototype.slice.call(openPop.pop.querySelectorAll('button:not(:disabled)'));
    var i = items.indexOf(document.activeElement) + (key === 'ArrowDown' ? 1 : -1);
    items[(i + items.length) % items.length].focus();
    return true;
  }

  /* ---- Toolbars that get out of the way -------------------------------------
     A second after the map is ready the title and toolbars fade out. They ease
     back in when the mouse is over the left or right fifth of the window (on
     small windows also near the top and bottom), while a menu is open, or when
     a control is reached with Tab.
     Touch screens: tap an empty bit of map, or the small button in the corner.
     ----------------------------------------------------------------------- */

  var EDGE = 0.2, chromeTimer = 0, chromeReady = false;
  var touch = window.matchMedia('(pointer: coarse)').matches;

  function showChrome() {
    clearTimeout(chromeTimer);
    document.body.classList.remove('chrome-away');
  }

  function hideChrome(after) {
    clearTimeout(chromeTimer);
    if (!chromeReady) return;
    chromeTimer = setTimeout(function () {
      if (openPop || document.querySelector(':is(.plate, .rail) :focus-visible')) return;
      document.body.classList.add('chrome-away');
      if (!touch) edgeHint();
    }, after);
  }

  // Something in the toolbars was used: keep them for now
  function chromeActivity() {
    showChrome();
    if (touch) hideChrome(6000);
  }

  function inEdge(e) {
    var w = window.innerWidth, h = window.innerHeight;
    var side = Math.max(w * EDGE, 110);
    if (e.clientX < side || e.clientX > w - side) return true;
    return w < 900 && (e.clientY < 80 || e.clientY > h - 80);
  }

  // Said once, the first time the toolbars leave
  function edgeHint() {
    if (store.get('edgeHint')) return;
    store.set('edgeHint', '1');
    toast('Move to the left or right edge to bring the tools back', 5200);
  }

  function initAutoHide() {
    var overChrome = '.plate, .rail';
    if (touch) {
      var handle = document.createElement('button');
      handle.className = 'chrome-handle';
      handle.setAttribute('aria-label', 'Show tools');
      handle.innerHTML = '<svg class="icon" viewBox="0 0 24 24"><path d="M4 8h9M17 8h3M4 16h3M11 16h9"/><circle cx="15" cy="8" r="2"/><circle cx="9" cy="16" r="2"/></svg>';
      handle.addEventListener('click', chromeActivity);
      document.body.appendChild(handle);
      document.addEventListener('pointerdown', function (e) { if (e.target.closest(overChrome)) chromeActivity(); }, true);
      map.on('dragstart', function () { hideChrome(0); });
      // Guessr uses taps to drop the pin
      if (!document.body.classList.contains('guessr')) {
        map.on('click', function (e) {
          if (e.originalEvent && e.originalEvent.target.closest('.leaflet-interactive, .leaflet-tooltip, .sm-card')) return;
          if (document.body.classList.contains('chrome-away')) chromeActivity(); else hideChrome(0);
        });
      }
    } else {
      document.addEventListener('pointermove', function (e) {
        if (e.buttons) return;                                  // dragging the map or a card
        if (inEdge(e) || e.target.closest(overChrome)) showChrome();
        else if (!document.body.classList.contains('chrome-away')) {
          var focused = document.activeElement;                 // a used button should not hold the toolbars open
          if (!openPop && focused && focused.closest(overChrome)) focused.blur();
          hideChrome(500);
        }
      });
      document.documentElement.addEventListener('pointerleave', function () { hideChrome(500); });
    }
    document.addEventListener('focusin', function (e) {
      if (e.target.closest(overChrome) && e.target.matches(':focus-visible')) showChrome();
    });
    document.addEventListener('focusout', function (e) { if (e.target.closest(overChrome)) hideChrome(touch ? 6000 : 900); });

    function start() { setTimeout(function () { chromeReady = true; hideChrome(0); }, touch ? 2500 : 1000); }
    if (document.readyState === 'complete') start(); else window.addEventListener('load', start);
  }

  /* ---- Short message at the bottom ------------------------------------------ */

  var toastEl = null, toastTimer = 0;
  function toast(text, ms) {
    if (!toastEl) {
      toastEl = document.createElement('div');
      toastEl.className = 'toast';
      toastEl.setAttribute('role', 'status');
      document.body.appendChild(toastEl);
      void toastEl.offsetWidth;
    }
    toastEl.textContent = text;
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove('show'); }, ms || 3200);
  }

  /* ---- Font size (Z, or the names menu) -------------------------------------- */

  var fontSize = Math.max(FONT.min, Math.min(FONT.max, parseInt(store.get('fontSize'), 10) || FONT.fallback));
  function applyFont(size) {
    fontSize = size;
    document.documentElement.style.setProperty('--tooltip-font-size', size + 'px');
    store.set('fontSize', size);
    var out = document.querySelector('.font-size');
    if (out) out.textContent = size;
    var less = document.querySelector('.font-less'), more = document.querySelector('.font-more');
    if (less) less.disabled = size <= FONT.min;
    if (more) more.disabled = size >= FONT.max;
    document.dispatchEvent(new Event('sm:fontsize'));
  }
  function nextFont() { applyFont(fontSize >= FONT.max ? FONT.min : fontSize + 1); }
  applyFont(fontSize);

  /* ---- Navigation (WASD / FG / D-pad) ----------------------------------- */

  var STEP = 200, FAST = STEP * 1.2;
  var PAN = { w: [0, -STEP], s: [0, STEP], a: [-STEP, 0], d: [STEP, 0] };

  function pan(dir) { if (map) map.panBy(PAN[dir], { animate: true }); }

  function bindDpad() {
    var dirs = { up: 'w', down: 's', left: 'a', right: 'd' };
    Object.keys(dirs).forEach(function (cls) {
      var b = document.querySelector('.arrow-btn.' + cls);
      if (b) b.addEventListener('click', function () { pan(dirs[cls]); });
    });
  }

  /* ---- Shared keyboard shortcuts ----------------------------------------
     Page scripts register extra keys through SM.onKey(fn); fn returns true
     when it handled the key. Browser shortcuts (Ctrl/Cmd + C, F, R, T, …)
     are never swallowed.
     ----------------------------------------------------------------------- */
  var keyHandlers = [];

  document.addEventListener('keydown', function (e) {
    var key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    var mod = e.ctrlKey || e.metaKey;

    if (mod && key === 'h') { e.preventDefault(); location.href = HOME; return; }
    if (popKey(key)) { e.preventDefault(); e.stopPropagation(); return; }

    if (mod || e.altKey) {
      // Ctrl / Alt / Cmd + 1-4: India map styles (e.code so Option+digit works on macOS)
      var digit = /^Digit([1-4])$/.exec(e.code || '');
      digit = digit ? digit[1] : e.key;
      var theme = THEMES.filter(function (t) { return t.key === digit; })[0];
      if (theme && !boot.world) {      // picking the active one again returns to the standard map
        e.preventDefault();
        pickIndia(!tileMode && activeTheme() === theme ? THEMES[0] : theme);
        return;
      }
    }

    for (var i = 0; i < keyHandlers.length; i++) {
      if (keyHandlers[i](e, key)) { e.preventDefault(); e.stopPropagation(); return; }
    }

    if (mod || e.altKey || isTyping(e) || !map) return;

    if (key === 'z') { nextFont(); return; }
    if (key === 'b') { toggleBase(); return; }
    if (key === 'f') { e.preventDefault(); map.zoomIn(); return; }
    if (key === 'g') { e.preventDefault(); map.zoomOut(); return; }
    if (PAN[key]) {
      e.preventDefault();
      if (e.shiftKey && key === 'w') map.zoomIn();
      else if (e.shiftKey && key === 's') map.zoomOut();
      else if (e.shiftKey) map.panBy([PAN[key][0] / STEP * FAST, 0], { animate: true });
      else pan(key);
    }
  }, true); // capture: runs before Leaflet's own arrow-key handler

  /* ---- iOS: stop the page itself pinch-zooming (the map still zooms) ---- */

  if (/iPhone|iPad/.test(navigator.userAgent)) {
    document.addEventListener('touchstart', function (e) {
      if (e.touches.length > 1) e.preventDefault();
    }, { passive: false });
  }
  ['gesturestart', 'gesturechange', 'gestureend'].forEach(function (t) {
    document.addEventListener(t, function (e) { e.preventDefault(); });
  });

  /* ---- Page chrome shared by both modes --------------------------------- */

  function initChrome() {
    // Title plate + Learn / Quiz switch for the same map
    var title = document.querySelector('.map-title');
    if (title && boot.title) title.textContent = boot.title;
    document.querySelectorAll('.mode-switch a[data-page]').forEach(function (a) {
      a.href = a.getAttribute('data-page') + (boot.key ? '?selection=' + encodeURIComponent(boot.key) : '');
    });

    var less = document.querySelector('.font-less'), more = document.querySelector('.font-more');
    if (less) less.addEventListener('click', function () { applyFont(fontSize - 1); });
    if (more) more.addEventListener('click', function () { applyFont(fontSize + 1); });
    applyFont(fontSize);

    var zin = document.querySelector('.zoom-in'), zout = document.querySelector('.zoom-out');
    if (zin) zin.addEventListener('click', function () { if (map) map.zoomIn(); });
    if (zout) zout.addEventListener('click', function () { if (map) map.zoomOut(); });

    bindDpad();
    initAutoHide();
  }

  function showError(err) {
    var box = document.getElementById('map');
    if (!box) return;
    box.classList.add('map-error');
    box.innerHTML = '<div class="map-error-box"><p></p><p><a href="' + HOME + '">Back to the map list</a></p></div>';
    box.querySelector('p').textContent = (err && err.message) || 'This map could not be loaded.';
    console.error(err);
  }

  /* ---- Public API ------------------------------------------------------- */

  window.SM = {
    key: boot.key,
    title: boot.title,
    world: boot.world,
    ready: boot.ready,
    isPhone: isPhone,
    store: store,
    isTyping: isTyping,
    notes: notes,
    labelHtml: labelHtml,
    dropUp: dropUp,
    toast: toast,
    useWorldBase: function () { if (!tileMode) setBase(true, false); },
    parseGeometry: parseGeometry,
    centroid: centroid,
    readEntries: readEntries,
    createMap: createMap,
    initChrome: initChrome,
    showError: showError,
    onKey: function (fn) { keyHandlers.push(fn); }
  };
})();
