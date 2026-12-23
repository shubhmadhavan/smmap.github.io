/* =========================================================================
   SM-Map — arriving from an index page

   The index page leaves the opened section's picture in sessionStorage (see
   `leave` in index.js). This page starts out showing exactly that picture,
   slides it onto the same spot of the real map, and fades it away once the
   map underneath is ready. Without a picture (reload, search, a direct link)
   the page simply opens, or fades in from the dark.

   Loaded in <head>, before anything is drawn.
   ========================================================================= */
window.SM_ARRIVE = (function () {
  'use strict';

  var MOVE = 800, FADE = 750;          // ms: picture onto the map, picture into the map
  var EASE = 'cubic-bezier(0.3, 0.1, 0.2, 1)';
  var none = { settle: function () {}, done: function () {} };

  var from = null;
  try {
    from = JSON.parse(sessionStorage.getItem('arrive'));
    sessionStorage.removeItem('arrive');
  } catch (e) { /* storage blocked: open plainly */ }
  if (!from || Date.now() - from.at > 15000) return none;

  function box(parent, tag, css) {
    var el = document.createElement(tag);
    el.style.cssText = css;
    parent.appendChild(el);
    return el;
  }

  var root = document.documentElement;
  var cover = box(root, 'div', 'position:fixed;inset:0;z-index:100000;overflow:hidden;background:#10111f;transition:opacity ' + FADE + 'ms ease-in-out');
  cover.setAttribute('aria-hidden', 'true');
  var frame, img, tint, shade, bars = [], p = from.picture;

  if (p) {
    // Nothing else is drawn until the picture is, so the browser goes from one to the other without a blank
    root.classList.add('arriving');
    var show = function () { root.classList.remove('arriving'); };
    frame = box(cover, 'div', 'position:absolute;inset:0;isolation:isolate;background:' + (from.mean || '#10111f'));
    img = box(frame, 'img', 'position:absolute;max-width:none;transform-origin:0 0;transition:transform ' + MOVE + 'ms ' + EASE + ';left:' + p.x + 'px;top:' + p.y + 'px;width:' + p.w + 'px;height:' + p.h + 'px');
    img.alt = '';
    img.decoding = 'sync';
    img.onload = img.onerror = show;
    img.src = from.src;
    if (img.complete) show();
    setTimeout(show, 400);
    tint = box(frame, 'i', 'position:absolute;inset:0;mix-blend-mode:color;transition:opacity ' + MOVE + 'ms ease;background:' + from.tint + ';opacity:' + from.duotone);
    // What was around the section: four dark bars that draw back to the map's frame
    ['top', 'right', 'bottom', 'left'].forEach(function (side, i) {
      var flat = i % 2 === 0, from_ = Math.max(0, from.clip[i]), size = Math.max(from_, 10);
      bars.push({ size: size, axis: flat ? 'scaleY(' : 'scaleX(', el: box(cover, 'i',
        'position:absolute;background:#10111f;' + side + ':0;' + (flat ? 'left:0;right:0;height:' : 'top:0;bottom:0;width:') + size + 'px;' +
        'transform-origin:' + side + ';transform:' + (flat ? 'scaleY(' : 'scaleX(') + from_ / size + ');transition:transform ' + MOVE + 'ms ' + EASE) });
    });
    shade = box(frame, 'i', 'position:absolute;inset:0;transition:opacity ' + MOVE + 'ms ease;background:#10111f;opacity:' + from.shade);
  }

  var settled = 0, leaving = false;

  // at = { x, y, w, h }: where the picture lies on the real map, in window pixels;
  // edge: the width of the page's frame; around: what shows beyond the picture
  function settle(at, edge, around) {
    if (settled || leaving) return;
    settled = performance.now();
    if (!p) return;
    void frame.offsetWidth;
    if (around) frame.style.background = around;
    bars.forEach(function (b) { b.el.style.transform = b.axis + edge / b.size + ')'; });
    if (at) img.style.transform = 'translate(' + (at.x - p.x) + 'px,' + (at.y - p.y) + 'px) scale(' + at.w / p.w + ',' + at.h / p.h + ')';
    tint.style.opacity = shade.style.opacity = 0;
  }

  function done() {
    if (leaving) return;
    leaving = true;
    // let the picture come to rest first
    setTimeout(function () {
      cover.style.pointerEvents = 'none';
      cover.style.opacity = 0;
      setTimeout(function () { cover.remove(); }, FADE + 100);
    }, p && settled ? Math.max(0, MOVE * 0.8 - (performance.now() - settled)) : 0);
  }

  setTimeout(done, 7000);              // whatever happens, do not stay in the way
  return { settle: settle, done: done };
})();
