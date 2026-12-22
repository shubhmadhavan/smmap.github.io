/* =========================================================================
   SM-Map — "Add another map" window (Learn mode, + in the list)

   Lists every map of the site with a few of its places. Type to search map
   and place names, arrow keys + Enter or a click to add one.
   ========================================================================= */
(function () {
  'use strict';

  var SM = window.SM;
  var SAMPLES = 4;

  // The same sections as the hub pages
  var GROUPS = [
    ['Indian Geography',       function (key, dir) { return /^Map_Geography/.test(dir) && key.indexOf('wld') === -1; }],
    ['World Geography',        function (key) { return key.indexOf('wld') !== -1; }],
    ['Resources & Infra',      function (key, dir) { return /^Map_Economy/.test(dir); }],
    ['Ancient & Medieval History', function (key, dir) { return /^Map_History\/Map_[01]\./.test(dir); }],
    ['Modern History',         function () { return true; }]
  ];

  // opts.onPick(key), opts.isOnMap(key)
  SM.createImporter = function (opts) {
    var box = document.getElementById('add-map');
    var input = box.querySelector('.add-search'), list = box.querySelector('.add-list');
    var maps = [], options = [], active = -1, returnTo = null, places = null;

    Object.keys(SM_MAPS).forEach(function (key) {
      var m = SM_MAPS[key];
      if (m[2] === 'draft') return;
      maps.push({ key: key, title: m[1], group: GROUPS.findIndex(function (g) { return g[1](key, m[0]); }) });
    });
    maps.sort(function (a, b) { return a.group - b.group; });

    function loadPlaces() {
      if (places) return;
      places = window.SM_PLACES || {};
      if (window.SM_PLACES) return;
      var s = document.createElement('script');
      s.src = 'places.js?v=' + SM_VERSION;
      s.onload = function () { places = window.SM_PLACES || {}; draw(); };
      document.head.appendChild(s);                 // without it the list still works, minus the samples
    }

    function sample(names) {
      var pool = names.slice(), out = [];
      while (pool.length && out.length < SAMPLES) out.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
      return out;
    }

    function draw() {
      var q = input.value.trim().toLowerCase();
      list.textContent = '';
      options = [];
      var group = -1;

      maps.forEach(function (m) {
        var names = (places && places[m.key]) || [];
        var hits = q ? names.filter(function (n) { return n.toLowerCase().indexOf(q) !== -1; }) : [];
        var inTitle = m.title.toLowerCase().indexOf(q) !== -1 || GROUPS[m.group][0].toLowerCase().indexOf(q) !== -1;
        if (q && !inTitle && !hits.length) return;

        if (m.group !== group) {
          group = m.group;
          var h = document.createElement('p');
          h.className = 'pop-head';
          h.textContent = GROUPS[group][0];
          list.appendChild(h);
        }

        if (!m.sample || (!m.sample.length && names.length)) m.sample = sample(names);
        var show = hits.length ? hits.slice(0, SAMPLES) : m.sample;
        var more = (hits.length || names.length) - show.length;

        var b = document.createElement('button');
        b.type = 'button';
        b.id = 'add-' + options.length;
        b.className = 'add-option';
        b.tabIndex = -1;
        b.setAttribute('role', 'option');
        b.setAttribute('aria-selected', 'false');
        b.disabled = opts.isOnMap(m.key);
        b.innerHTML = '<span class="add-name"></span><small></small>';
        b.firstChild.textContent = m.title;
        b.lastChild.textContent = b.disabled ? 'Already on the map'
          : show.length ? 'includes ' + show.join(', ') + (more > 0 ? ' and ' + more + ' more' : '') : '';
        b.addEventListener('click', function () { choose(m.key); });
        b.addEventListener('pointermove', function () { if (!b.disabled) mark(options.indexOf(b), true); });
        list.appendChild(b);
        if (!b.disabled) options.push(b);
      });

      if (!options.length) {
        var none = document.createElement('p');
        none.className = 'add-none';
        none.textContent = q ? 'No map or place matches “' + input.value.trim() + '”.' : 'Every map is already here.';
        list.appendChild(none);
      }
      mark(options.length ? 0 : -1);
    }

    function mark(i, byMouse) {
      if (options[active]) options[active].setAttribute('aria-selected', 'false');
      active = i;
      var b = options[i];
      if (!b) { input.removeAttribute('aria-activedescendant'); return; }
      b.setAttribute('aria-selected', 'true');
      input.setAttribute('aria-activedescendant', b.id);
      if (!byMouse) {
        if (i === 0) list.scrollTop = 0; else b.scrollIntoView({ block: 'nearest' });
      }
    }

    function choose(key) {
      close();
      opts.onPick(key);
    }

    function open() {
      returnTo = document.activeElement;
      maps.forEach(function (m) { m.sample = null; });    // new samples every time
      input.value = '';
      box.hidden = false;
      loadPlaces();
      draw();
      input.focus();
    }

    function close() {
      box.hidden = true;
      if (returnTo && returnTo.isConnected) returnTo.focus({ preventScroll: true, focusVisible: false });
    }

    input.addEventListener('input', draw);
    box.addEventListener('pointerdown', function (e) { if (e.target === box) { e.preventDefault(); close(); } });

    return {
      open: open,
      isOpen: function () { return !box.hidden; },
      // Keys while the window is open; true = handled
      key: function (e, key) {
        if (key === 'Escape') { close(); return true; }
        if (key === 'Enter') { if (options[active]) options[active].click(); return true; }
        if (key === 'ArrowDown' || key === 'ArrowUp') {
          if (options.length) mark((active + (key === 'ArrowDown' ? 1 : -1) + options.length) % options.length);
          return true;
        }
        if (key === 'Tab') return true;                    // nothing else to reach in here
        if (document.activeElement !== input) input.focus();
        return false;
      }
    };
  };
})();
