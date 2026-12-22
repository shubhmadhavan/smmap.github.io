/* =========================================================================
   SM-Map — Countries (3D)

   An amCharts globe. A theme sets everything at once: country colours
   (neighbours always differ), ocean, borders, grid and the sky behind.
   ========================================================================= */
am5.ready(function () {
  'use strict';

  var $ = function (id) { return document.getElementById(id); };
  var store = {
    get: function (k) { try { return localStorage.getItem('globe:' + k); } catch (e) { return null; } },
    set: function (k, v) { try { localStorage.setItem('globe:' + k, v); } catch (e) { /* storage blocked */ } }
  };

  /* ---- Themes -------------------------------------------------------------
     land: country colours. main: tints the sky, the ocean and the dots.
     Optional: sea [centre, rim], pick (selected country), pattern.
     ----------------------------------------------------------------------- */
  var THEMES = [
    { id: 'atlas',      name: 'Atlas',       main: '#2a9db0', land: ['#ece3cf', '#d9caa6', '#c9b68c', '#e3d3b4', '#bfae8b'], sea: ['#2591a5', '#0b4a5a'], pick: '#cf5b45' },
    { id: 'adaptive',   name: 'Adaptive',    main: '#4150a0', land: ['#5666c0', '#8a52a3', '#c35a83', '#e3764f', '#6d86d6'], pick: '#ffd166' },
    { id: 'monochrome', name: 'Monochrome',  main: '#384594', land: ['#7c90e6', '#5a6ed0', '#4152a8', '#94a5ee', '#6a7dd1'], pick: '#ffb454' },
    { id: 'classic',    name: 'Classic',     main: '#6794dc', land: ['#67b7dc', '#6794dc', '#6771dc', '#8067dc', '#a367dc'], pick: '#ffd166' },
    { id: 'material',   name: 'Material',    main: '#3f51b5', land: ['#f44336', '#9c27b0', '#3f51b5', '#03a9f4', '#009688', '#ff9800'], pick: '#ffeb3b' },
    { id: 'kelly',      name: 'Kelly',       main: '#875692', land: ['#f3c300', '#875692', '#f38400', '#a1caf1', '#be0032', '#008856'], pick: '#ffffff' },
    { id: 'colorblind', name: 'Colour-blind safe', main: '#0072b2', land: ['#e69f00', '#56b4e9', '#009e73', '#0072b2', '#cc79a7'], pick: '#f0e442' },
    { id: 'dataviz',    name: 'Dataviz',     main: '#902c2d', land: ['#4a5a86', '#902c2d', '#d5433d', '#f07a5c', '#7c89ad'], pick: '#ffd166' },
    { id: 'pastel',     name: 'Pastel',      main: '#c0a3dc', land: ['#e39aa6', '#b7d38f', '#c0a3dc', '#e6c079', '#9cc6d8'], pick: '#6a4c93' },
    { id: 'nord',       name: 'Nord',        main: '#5e81ac', land: ['#81a1c1', '#ebcb8b', '#bf616a', '#88c0d0', '#a3be8c', '#b48ead'], pick: '#d08770' },
    { id: 'patterns',   name: 'Patterns',    main: '#8a8a8a', land: ['#d8d8d8', '#b4b4b4', '#969696', '#c6c6c6', '#7e7e7e'], pattern: true, pick: '#e0624f' }
  ];

  var theme = THEMES.filter(function (t) { return t.id === store.get('theme'); })[0] || THEMES[0];
  var dark = store.get('dark') !== '0', dots = store.get('dots') !== '0', satellite = false, picked = null;
  var oceanOpacity = 1, gridOpacity = 0.14, pickColour = null;

  /* ---- Colours -------------------------------------------------------------- */

  function rgb(h) { return [1, 3, 5].map(function (i) { return parseInt(h.slice(i, i + 2), 16); }); }
  function mix(a, b, t) {
    var x = rgb(a), y = rgb(b);
    return '#' + x.map(function (v, i) { return Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0'); }).join('');
  }
  var colour = function (h) { return am5.color(parseInt(h.slice(1), 16)); };
  var NIGHT = '#0d0f1c', PAPER = '#f6f1e6';

  /* ---- Chart ---------------------------------------------------------------- */

  var root = am5.Root.new('chartdiv', { renderer: am5.SVGRenderer });
  root.setThemes([am5themes_Animated.new(root)]);

  var chart = root.container.children.push(am5map.MapChart.new(root, {
    panX: 'rotateX',
    panY: 'rotateY',
    boxZoom: 'shift',
    minZoomLevel: 0.5,
    projection: am5map.geoOrthographic(),
    rotationX: 20,
    rotationY: -35,
    homeRotationX: -78,
    homeRotationY: -20,
    paddingTop: 34, paddingBottom: 34, paddingLeft: 20, paddingRight: 20
  }));

  var ocean = chart.series.push(am5map.MapPolygonSeries.new(root, {}));
  ocean.mapPolygons.template.setAll({ strokeOpacity: 0, interactive: false });
  ocean.data.push({ geometry: am5map.getGeoRectangle(90, 180, -90, -180) });

  var photo = chart.series.push(am5map.MapRasterSeries.new(root, { visible: false, affectsBounds: false }));

  var grid = chart.series.push(am5map.GraticuleSeries.new(root, { step: 10 }));

  var countries = chart.series.push(am5map.MapPolygonSeries.new(root, { geoJSON: am5geodata_worldLow }));
  var land = countries.mapPolygons.template;
  land.setAll({ tooltipText: '{name}', interactive: true, strokeWidth: 0.6, cursorOverStyle: 'pointer' });
  land.states.create('hover', {});

  land.events.on('click', function (e) {
    var polygon = e.target;
    var was = picked;
    picked = picked === polygon ? null : polygon;
    [was, picked].forEach(function (p) { if (p) paintOne(p); });
    $('country').textContent = picked ? picked.dataItem.dataContext.name : '';
    if (!picked) return;
    var c = picked.geoCentroid();
    var ease = am5.ease.inOut(am5.ease.cubic);
    chart.animate({ key: 'rotationX', to: nearestTurn(-c.longitude), duration: 1300, easing: ease });
    chart.animate({ key: 'rotationY', to: -c.latitude, duration: 1300, easing: ease });
  });

  // Turn the short way round
  function nearestTurn(to) {
    var from = chart.get('rotationX', 0);
    return to + 360 * Math.round((from - to) / 360);
  }

  /* ---- Give neighbours different colours --------------------------------------
     Countries that share border points in the geodata are neighbours; the ones
     with most neighbours choose first.
     ----------------------------------------------------------------------- */
  var NEIGHBOURS = (function () {
    var at = {}, near = {};
    am5geodata_worldLow.features.forEach(function (f) {
      near[f.id] = {};
      (function walk(c) {
        if (typeof c[0] === 'number') {
          var k = c[0].toFixed(2) + ',' + c[1].toFixed(2);
          (at[k] = at[k] || {})[f.id] = 1;
        } else c.forEach(walk);
      })(f.geometry.coordinates);
    });
    Object.keys(at).forEach(function (k) {
      var ids = Object.keys(at[k]);
      ids.forEach(function (a) { ids.forEach(function (b) { if (a !== b) near[a][b] = 1; }); });
    });
    return near;
  })();

  function assignColours(count) {
    var out = {}, used = [];
    for (var i = 0; i < count; i++) used.push(0);
    Object.keys(NEIGHBOURS)
      .sort(function (a, b) { return Object.keys(NEIGHBOURS[b]).length - Object.keys(NEIGHBOURS[a]).length; })
      .forEach(function (id) {
        var taken = Object.keys(NEIGHBOURS[id]).map(function (n) { return out[n]; });
        var best = -1;
        for (var c = 0; c < count; c++) if (taken.indexOf(c) === -1 && (best < 0 || used[c] < used[best])) best = c;
        if (best < 0) best = 0;
        used[best]++;
        out[id] = best;
      });
    return out;
  }

  /* ---- Painting --------------------------------------------------------------- */

  var turn = {}, patterns = [];

  function paintOne(polygon) {
    var i = turn[polygon.dataItem.get('id')] || 0, on = polygon === picked;
    var fill = on ? (pickColour || theme.pick) : dark && theme.id !== 'patterns' ? mix(theme.land[i], NIGHT, 0.12) : theme.land[i];
    var look = {
      fill: colour(fill),
      fillOpacity: satellite ? (on ? 0.55 : 0) : 1,
      fillPattern: theme.pattern && !satellite && !on ? patterns[i] : undefined,
      stroke: colour(satellite ? '#ffffff' : theme.id === 'atlas' ? '#7d6a48' : dark ? NIGHT : '#ffffff'),
      strokeOpacity: satellite ? 0.55 : 0.85,
      strokeWidth: satellite && on ? 2 : 0.6
    };
    polygon.setAll(look);
    var rest = polygon.states.lookup('default') || polygon.states.create('default', {});
    rest.setAll(look);
    var over = polygon.states.lookup('hover') || polygon.states.create('hover', {});
    over.setAll({ fill: colour(mix(fill, dark ? '#ffffff' : '#000000', 0.22)), fillOpacity: satellite ? 0.3 : 1 });
  }

  function paint() {
    turn = assignColours(theme.land.length);
    if (theme.pattern && !patterns.length) {
      patterns = [
        am5.LinePattern.new(root, { color: colour('#4a4a4a'), rotation: 45, width: 60, height: 60, gap: 4, strokeWidth: 1 }),
        am5.LinePattern.new(root, { color: colour('#3a3a3a'), rotation: -45, width: 60, height: 60, gap: 6, strokeWidth: 1.5 }),
        am5.CirclePattern.new(root, { color: colour('#3a3a3a'), radius: 1.3, gap: 5, checkered: true }),
        am5.LinePattern.new(root, { color: colour('#4a4a4a'), rotation: 0, width: 60, height: 60, gap: 5, strokeWidth: 1 }),
        am5.RectanglePattern.new(root, { color: colour('#2e2e2e'), maxWidth: 2.5, maxHeight: 2.5, gap: 5, checkered: true })
      ];
    }
    countries.mapPolygons.each(paintOne);

    var sea = theme.sea || (dark
      ? [mix(NIGHT, theme.main, 0.42), mix(NIGHT, theme.main, 0.12)]
      : [mix('#ffffff', theme.main, 0.1), mix('#ffffff', theme.main, 0.42)]);
    if (theme.sea && dark) sea = [mix(sea[0], NIGHT, 0.15), mix(sea[1], NIGHT, 0.25)];
    ocean.mapPolygons.each(function (p) {
      p.set('fillGradient', am5.RadialGradient.new(root, {
        stops: [{ color: colour(sea[0]) }, { color: colour(mix(sea[0], sea[1], 0.35)), offset: 0.6 }, { color: colour(sea[1]) }]
      }));
      p.setAll({ fill: colour(sea[0]), fillOpacity: satellite ? 0 : oceanOpacity });
    });
    paintGrid();

    document.body.style.background = dark ? NIGHT : PAPER;
    document.documentElement.dataset.theme = dark || satellite ? '' : 'beige';
    drawSky();
    syncMenu();
  }

  function paintGrid() {
    var c = colour(satellite || dark || theme.sea ? '#ffffff' : mix(theme.main, '#000000', 0.4));
    grid.mapLines.template.setAll({ stroke: c, strokeOpacity: gridOpacity });
    grid.mapLines.each(function (l) { l.setAll({ stroke: c, strokeOpacity: gridOpacity }); });
  }

  /* ---- Sky: a halftone glow around the globe, and stars at night ------------ */

  function drawSky() {
    var canvas = $('sky'), dpr = Math.min(2, window.devicePixelRatio || 1);
    var w = innerWidth, h = innerHeight, g = canvas.getContext('2d');
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    g.scale(dpr, dpr);

    var night = dark || satellite, base = night ? NIGHT : PAPER;
    var cx = w / 2, cy = h / 2, r = Math.min(w - 40, h - 68) / 2, far = Math.hypot(cx, cy);
    var glow = g.createRadialGradient(cx, cy, r * 0.8, cx, cy, far);
    glow.addColorStop(0, mix(base, theme.main, night ? 0.5 : 0.42));
    glow.addColorStop(0.35, mix(base, theme.main, night ? 0.24 : 0.2));
    glow.addColorStop(1, mix(base, theme.main, night ? 0.05 : 0.06));
    g.fillStyle = glow;
    g.fillRect(0, 0, w, h);

    if (night) {
      var seed = 7, rnd = function () { return (seed = (seed * 16807) % 2147483647) / 2147483647; };
      for (var i = 0; i < w * h / 5200; i++) {
        var size = rnd();
        g.fillStyle = 'rgba(255, 250, 235, ' + (0.25 + 0.6 * rnd()).toFixed(2) + ')';
        g.beginPath();
        g.arc(rnd() * w, rnd() * h, size > 0.96 ? 1.5 : 0.35 + size * 0.6, 0, 7);
        g.fill();
      }
    }
    if (!dots) return;

    // Rows of dots that shrink with distance from the globe
    var step = 11;
    g.fillStyle = night ? mix(NIGHT, theme.main, 0.72) : mix(PAPER, theme.main, 0.55);
    g.beginPath();
    for (var y = 0, row = 0; y < h + step; y += step / 2, row++) {
      for (var x = row % 2 ? step / 2 : 0; x < w + step; x += step) {
        var d = Math.hypot(x - cx, y - cy);
        if (d < r - 4) continue;
        var t = 1 - (d - r) / (far - r) * 1.25;
        if (t <= 0.04) continue;
        var rad = 4.3 * Math.pow(t, 1.5);
        g.moveTo(x + rad, y);
        g.arc(x, y, rad, 0, 7);
      }
    }
    g.fill();
  }

  /* ---- Menu ------------------------------------------------------------------- */

  function strip(t) {
    return '<span class="theme-strip">' + t.land.slice(0, 4).map(function (c) { return '<i style="background:' + c + '"></i>'; }).join('') + '</span>';
  }

  $('themes').innerHTML = THEMES.map(function (t) {
    return '<button role="menuitemradio" data-theme-id="' + t.id + '">' + strip(t) + '<span>' + t.name + '</span></button>';
  }).join('');

  function syncMenu() {
    $('theme-btn').innerHTML = strip(theme);
    $('theme-btn').title = 'Theme: ' + theme.name + ' (T for the next one)';
    document.querySelectorAll('[data-theme-id]').forEach(function (b) {
      b.setAttribute('aria-checked', b.getAttribute('data-theme-id') === theme.id);
    });
    $('opt-dark').setAttribute('aria-checked', dark);
    $('opt-sat').setAttribute('aria-checked', satellite);
    $('opt-dots').setAttribute('aria-checked', dots);
    $('opt-selected').value = pickColour || theme.pick;
  }

  function setTheme(t) {
    theme = t;
    pickColour = null;
    store.set('theme', t.id);
    if (satellite) setSatellite(false); else paint();
  }

  function setSatellite(on) {
    satellite = on;
    if (on) photo.set('src', './themes/earthDay2048.jpg');
    photo.set('visible', on);
    credit.set('visible', on);
    paint();
  }

  var credit = chart.children.push(am5.Label.new(root, {
    text: 'Imagery: NASA Earth Observatory', fontSize: 12, fill: am5.color(0xffffff), fillOpacity: 0.6,
    x: am5.p100, centerX: am5.p100, dx: -10, y: am5.p100, centerY: am5.p100, visible: false
  }));

  $('themes').addEventListener('click', function (e) {
    var b = e.target.closest('[data-theme-id]');
    if (b) setTheme(THEMES.filter(function (t) { return t.id === b.getAttribute('data-theme-id'); })[0]);
  });
  $('opt-dark').addEventListener('click', function () { dark = !dark; store.set('dark', dark ? '1' : '0'); paint(); });
  $('opt-dots').addEventListener('click', function () { dots = !dots; store.set('dots', dots ? '1' : '0'); drawSky(); syncMenu(); });
  $('opt-sat').addEventListener('click', function () { setSatellite(!satellite); });
  $('opt-selected').addEventListener('input', function (e) { pickColour = e.target.value; if (picked) paintOne(picked); });
  $('opt-ocean').addEventListener('input', function (e) {
    oceanOpacity = +e.target.value;
    ocean.mapPolygons.each(function (p) { p.set('fillOpacity', satellite ? 0 : oceanOpacity); });
  });
  $('opt-grid').addEventListener('input', function (e) { gridOpacity = +e.target.value; paintGrid(); });

  var pop = $('theme-pop'), btn = $('theme-btn');
  function toggleMenu(show) {
    pop.hidden = !show;
    btn.setAttribute('aria-expanded', show);
    if (show) {
      var on = pop.querySelector('[aria-checked="true"]');
      on.focus({ focusVisible: false });
      on.scrollIntoView({ block: 'nearest' });
    }
  }
  btn.addEventListener('click', function () { toggleMenu(pop.hidden); });
  document.addEventListener('pointerdown', function (e) { if (!pop.hidden && !e.target.closest('.drop')) toggleMenu(false); }, true);

  /* ---- Zoom, home, keys ---------------------------------------------------------- */

  function home() { chart.goHome(1000); }
  $('zoom-in').addEventListener('click', function () { chart.zoomIn(); });
  $('zoom-out').addEventListener('click', function () { chart.zoomOut(); });
  $('zoom-home').addEventListener('click', home);

  document.addEventListener('keydown', function (e) {
    var key = e.key.toLowerCase();
    if ((e.ctrlKey || e.metaKey) && key === 'h') { e.preventDefault(); location.href = '../../index.html'; return; }
    if (e.ctrlKey || e.metaKey || e.altKey || e.target.matches('input')) return;
    if (key === 'escape') { if (!pop.hidden) { toggleMenu(false); btn.focus(); } }
    else if (key === 'f' || key === '+') chart.zoomIn();
    else if (key === 'g' || key === '-') chart.zoomOut();
    else if (key === '0') home();
    else if (key === 't') setTheme(THEMES[(THEMES.indexOf(theme) + 1) % THEMES.length]);
    else if (!pop.hidden && (key === 'arrowdown' || key === 'arrowup')) {
      var all = Array.prototype.slice.call(pop.querySelectorAll('button'));
      var i = all.indexOf(document.activeElement) + (key === 'arrowdown' ? 1 : -1);
      e.preventDefault();
      all[(i + all.length) % all.length].focus();
    }
  });

  /* ---- Toolbars fade out, as on the other maps (see core.js) ---------------------- */

  var timer = 0, touch = matchMedia('(pointer: coarse)').matches;
  function show() { clearTimeout(timer); document.body.classList.remove('chrome-away'); }
  function hide(ms) {
    clearTimeout(timer);
    timer = setTimeout(function () {
      if (pop.hidden && !document.querySelector(':is(.plate, .rail) :focus-visible')) document.body.classList.add('chrome-away');
    }, ms);
  }
  if (!touch) {
    document.addEventListener('pointermove', function (e) {
      if (e.buttons) return;
      var side = Math.max(innerWidth * 0.2, 110);
      if (e.clientX < side || e.clientX > innerWidth - side || e.target.closest('.plate, .rail')) show();
      else if (!document.body.classList.contains('chrome-away')) {
        if (pop.hidden && document.activeElement.closest('.plate, .rail')) document.activeElement.blur();
        hide(500);
      }
    });
    document.addEventListener('focusin', function (e) { if (e.target.closest('.plate, .rail') && e.target.matches(':focus-visible')) show(); });
  }

  /* ---- Go ----------------------------------------------------------------------------- */

  countries.events.once('datavalidated', paint);
  paint();
  addEventListener('resize', drawSky);
  chart.appear(900, 100);
  setTimeout(function () { home(); if (!touch) hide(1000); }, 700);
});
