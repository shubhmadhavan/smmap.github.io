/* =========================================================================
   SM-Map — colour picker (the round button of a map added with +)

   SM.pickColour(button, '#c8402f', title, onChange)
   A field for depth, a strip for the hue, and a box that takes hex, rgb() or
   any other CSS colour. onChange('#rrggbb') runs on every change.
   ========================================================================= */
(function () {
  'use strict';

  var SM = window.SM, open = null;
  var clamp = function (v) { return Math.max(0, Math.min(1, v)); };

  function toRGB(hex) { return [1, 3, 5].map(function (i) { return parseInt(hex.slice(i, i + 2), 16); }); }

  function toHSV(hex) {
    var c = toRGB(hex).map(function (v) { return v / 255; });
    var max = Math.max.apply(0, c), d = max - Math.min.apply(0, c), h = 0;
    if (d) h = max === c[0] ? ((c[1] - c[2]) / d + 6) % 6 : max === c[1] ? (c[2] - c[0]) / d + 2 : (c[0] - c[1]) / d + 4;
    return { h: h / 6, s: max ? d / max : 0, v: max };
  }

  function toHex(c) {
    return '#' + [5, 3, 1].map(function (n) {
      var k = (n + c.h * 6) % 6;
      return Math.round(255 * (c.v - c.v * c.s * Math.max(0, Math.min(k, 4 - k, 1)))).toString(16).padStart(2, '0');
    }).join('');
  }

  // "#c84", "c8402f", "rgb(200, 64, 47)", "200 64 47", "teal" -> "#rrggbb", or null
  function read(text) {
    text = text.trim();
    if (/^([\da-f]{3}|[\da-f]{6})$/i.test(text)) text = '#' + text;
    else if (/^\d{1,3}[\s,]+\d{1,3}[\s,]+\d{1,3}$/.test(text)) text = 'rgb(' + text.split(/[\s,]+/).join(',') + ')';
    if (!text || !window.CSS || !CSS.supports('color', text)) return null;
    var pen = document.createElement('canvas').getContext('2d');
    pen.fillStyle = text;
    pen.fillRect(0, 0, 1, 1);
    var px = pen.getImageData(0, 0, 1, 1).data;
    if (!px[3]) return null;
    return '#' + [px[0], px[1], px[2]].map(function (v) { return v.toString(16).padStart(2, '0'); }).join('');
  }

  function close() {
    if (!open) return;
    open.box.remove();
    open.button.setAttribute('aria-expanded', 'false');
    open = null;
  }

  SM.closeColour = close;
  SM.pickColour = function (button, colour, title, onChange) {
    var again = open && open.button === button;
    close();
    if (again) return;

    var now = toHSV(colour);
    var box = document.createElement('div');
    box.className = 'colour-pop';
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-label', 'Colour of ' + title);
    box.innerHTML =
      '<div class="colour-field" role="slider" tabindex="0" aria-label="Depth: arrow keys change it"><i></i></div>' +
      '<input class="colour-hue" type="range" min="0" max="360" step="1" aria-label="Hue">' +
      '<div class="colour-row"><i class="colour-now"></i>' +
      '<input class="colour-text" type="text" aria-label="Hex or rgb" placeholder="#c8402f or rgb(200, 64, 47)" spellcheck="false" autocomplete="off"></div>';
    document.body.appendChild(box);
    open = { box: box, button: button };
    button.setAttribute('aria-expanded', 'true');

    var field = box.querySelector('.colour-field'), knob = field.firstChild;
    var hue = box.querySelector('.colour-hue'), text = box.querySelector('.colour-text');

    function draw(keepText) {
      var hex = toHex(now);
      field.style.backgroundColor = toHex({ h: now.h, s: 1, v: 1 });
      knob.style.left = now.s * 100 + '%';
      knob.style.top = (1 - now.v) * 100 + '%';
      knob.style.backgroundColor = hex;
      field.setAttribute('aria-valuetext', hex);
      hue.value = now.h * 360;
      box.querySelector('.colour-now').style.background = hex;
      if (!keepText) text.value = hex;
      text.classList.remove('wrong');
      return hex;
    }
    function change(keepText) { onChange(draw(keepText)); }

    function drag(e) {
      var r = field.getBoundingClientRect();
      now.s = clamp((e.clientX - r.left) / r.width);
      now.v = 1 - clamp((e.clientY - r.top) / r.height);
      change();
    }
    field.addEventListener('pointerdown', function (e) { field.setPointerCapture(e.pointerId); drag(e); });
    field.addEventListener('pointermove', function (e) { if (field.hasPointerCapture(e.pointerId)) drag(e); });
    field.addEventListener('keydown', function (e) {
      var d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key];
      if (!d) return;
      e.preventDefault();
      now.s = clamp(now.s + d[0] * 0.03);
      now.v = clamp(now.v + d[1] * 0.03);
      change();
    });
    hue.addEventListener('input', function () { now.h = Math.min(hue.value, 359.9) / 360; change(); });
    text.addEventListener('input', function () {
      var hex = read(text.value);
      text.classList.toggle('wrong', !hex);
      if (!hex) return;
      now = toHSV(hex);
      draw(true);
      onChange(hex);
    });
    text.addEventListener('focus', function () { text.select(); });
    text.addEventListener('change', function () { draw(); });
    box.addEventListener('keydown', function (e) {
      e.stopPropagation();                                 // no map shortcuts from in here
      if (e.key === 'Escape' || (e.key === 'Enter' && e.target === text)) { close(); button.focus({ preventScroll: true }); }
    });

    // Beside the list where there is room, else under the button
    draw();
    var b = button.getBoundingClientRect(), side = document.getElementById('sidebar').getBoundingClientRect();
    var w = box.offsetWidth, h = box.offsetHeight;
    var x = side.left - w - 10 > 8 ? side.left - w - 10 : innerWidth - w - 8;
    var y = side.left - w - 10 > 8 ? b.top - 20 : b.bottom + 8;
    box.style.left = x + 'px';
    box.style.top = Math.max(8, Math.min(y, innerHeight - h - 8)) + 'px';
  };

  document.addEventListener('pointerdown', function (e) {
    if (open && !open.box.contains(e.target) && !open.button.contains(e.target)) close();
  }, true);
})();
