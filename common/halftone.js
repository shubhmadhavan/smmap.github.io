/* =========================================================================
   SM-Map — Halftone

   Prints dots over the base map, under the places: big dots where the map is
   dark, small ones where it is light, in the map's own colours.

   A small copy of what is in view (image or tiles) is sent to a WebGL shader,
   which draws one round dot per cell of a 45° screen. The dots stay glued to
   the map while it is dragged and keep their size when it is zoomed.
   ========================================================================= */
(function () {
  'use strict';

  var SAMPLE = 4;          // screen pixels per pixel of the small copy
  var PITCH = 6;           // distance between dots, in pixels

  var VERT = 'attribute vec2 a; void main() { gl_Position = vec4(a, 0.0, 1.0); }';
  var FRAG = [
    'precision highp float;',
    'uniform sampler2D map, lut;',
    'uniform vec2 size, origin;',      // px
    'uniform float dpr, pitch, lo, hi, light, strength;',
    'uniform vec3 ink;',
    'const mat2 R = mat2(0.70711, 0.70711, -0.70711, 0.70711);',
    'float tone(vec2 p) {',
    '  vec4 c = texture2D(map, p / size);',
    '  float l = dot(c.rgb, vec3(0.299, 0.587, 0.114)) / max(c.a, 0.01);',
    '  l = texture2D(lut, vec2(l * 0.996 + 0.002, 0.5)).r;',
    '  return clamp((l - lo) / (hi - lo), 0.0, 1.0);',
    '}',
    'void main() {',
    '  vec2 p = vec2(gl_FragCoord.x, size.y * dpr - gl_FragCoord.y) / dpr;',
    '  vec2 q = R * (p - origin) / pitch;',
    '  vec2 cell = floor(q) + 0.5;',
    '  vec2 c = (cell * R) * pitch + origin;',          // centre of this dot, back in px
    '  float a = texture2D(map, clamp(c, vec2(1.0), size - 1.0) / size).a;',
    '  if (a < 0.5) discard;',
    '  c = clamp(c, vec2(1.0), size - 1.0);',
    // the tone right here, softened by its surroundings: seas shade off towards the coast
    '  float t = tone(c) * 0.6;',
    '  t += 0.1 * (tone(c + vec2(26.0, 0.0)) + tone(c - vec2(26.0, 0.0)) + tone(c + vec2(0.0, 26.0)) + tone(c - vec2(0.0, 26.0)));',
    '  float amount = light > 0.5 ? t : 1.0 - t;',
    '  float r = 0.66 * sqrt(amount) - 0.10;',
    '  float edge = 0.75 / (pitch * dpr);',
    '  float dot_ = r <= 0.0 ? 0.0 : 1.0 - smoothstep(r - edge, r + edge, length(q - cell));',
    '  float alpha = dot_ * strength;',
    '  gl_FragColor = vec4(ink * alpha, alpha);',
    '}'
  ].join('\n');

  /* opts.draw(ctx, scale) paints the visible base map; returns false if nothing is ready yet */
  window.SMHalftone = function (map, opts) {
    var pane = map.createPane('halftonePane');
    pane.style.zIndex = 250;                       // above the base map, below the places
    pane.style.pointerEvents = 'none';

    var canvas = L.DomUtil.create('canvas', 'halftone leaflet-zoom-animated', pane);
    var small = document.createElement('canvas'), ctx = small.getContext('2d');
    var gl = canvas.getContext('webgl', { premultipliedAlpha: true, antialias: false, depth: false });
    var on = false, look = null, prog = null, loc = {}, topLeft = null, zoomAt = null, broken = !gl;

    function shader(type, src) {
      var s = gl.createShader(type);
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
      return s;
    }

    function texture(unit) {
      var t = gl.createTexture();
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    }

    function setup() {
      prog = gl.createProgram();
      gl.attachShader(prog, shader(gl.VERTEX_SHADER, VERT));
      gl.attachShader(prog, shader(gl.FRAGMENT_SHADER, FRAG));
      gl.linkProgram(prog);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error('halftone: link failed');
      gl.useProgram(prog);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      var a = gl.getAttribLocation(prog, 'a');
      gl.enableVertexAttribArray(a);
      gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
      ['map', 'lut', 'size', 'origin', 'dpr', 'pitch', 'lo', 'hi', 'light', 'strength', 'ink'].forEach(function (n) {
        loc[n] = gl.getUniformLocation(prog, n);
      });
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      texture(0);
      texture(1);
      gl.uniform1i(loc.map, 0);
      gl.uniform1i(loc.lut, 1);
    }

    function applyLook() {
      if (!look || !prog) return;
      var bytes = new Uint8Array(256 * 4);
      for (var i = 0; i < 256; i++) {
        var v = Math.round(255 * Math.max(0, Math.min(1, look.lut ? look.lut(i / 255) : i / 255)));
        bytes[i * 4] = bytes[i * 4 + 1] = bytes[i * 4 + 2] = v;
        bytes[i * 4 + 3] = 255;
      }
      gl.activeTexture(gl.TEXTURE1);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 256, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, bytes);
      gl.uniform1f(loc.lo, look.lo);
      gl.uniform1f(loc.hi, look.hi);
      gl.uniform1f(loc.light, look.light ? 1 : 0);
      gl.uniform1f(loc.strength, look.strength);
      gl.uniform3fv(loc.ink, look.ink);
    }

    // No WebGL, or the page was opened from disk (images can't be read): an even dot screen
    function fallBack() {
      broken = true;
      canvas.remove();
      canvas = L.DomUtil.create('div', 'halftone halftone-plain', pane);
      render();
    }

    function render() {
      if (!on || !look) return;
      var size = map.getSize();
      if (!size.x || !size.y) return;
      var corner = map.containerPointToLayerPoint([0, 0]);

      if (broken) {
        canvas.style.width = size.x + 24 + 'px';
        canvas.style.height = size.y + 24 + 'px';
        L.DomUtil.setPosition(canvas, L.point(Math.floor(corner.x / 6) * 6 - 6, Math.floor(corner.y / 6) * 6 - 6));
        return;
      }
      try {
        if (!prog) { setup(); applyLook(); }
        var dpr = Math.min(2, window.devicePixelRatio || 1);
        var W = Math.round(size.x * dpr), H = Math.round(size.y * dpr);
        if (canvas.width !== W || canvas.height !== H) {
          canvas.width = W;
          canvas.height = H;
          canvas.style.width = size.x + 'px';
          canvas.style.height = size.y + 'px';
          gl.viewport(0, 0, W, H);
        }
        var sw = Math.ceil(size.x / SAMPLE), sh = Math.ceil(size.y / SAMPLE);
        if (small.width !== sw || small.height !== sh) { small.width = sw; small.height = sh; }
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.clearRect(0, 0, sw, sh);
        ctx.setTransform(sw / size.x, 0, 0, sh / size.y, 0, 0);
        ctx.imageSmoothingQuality = 'medium';
        var ready = opts.draw(ctx);
        if (look.smooth) dropLettering(sw, sh);

        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT);
        if (ready !== false) {
          gl.activeTexture(gl.TEXTURE0);
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, small);
          gl.uniform2f(loc.size, size.x, size.y);
          var period = PITCH * Math.SQRT2;            // the screen repeats, so the offset can stay small
          gl.uniform2f(loc.origin, -(corner.x % period), -(corner.y % period));
          gl.uniform1f(loc.dpr, dpr);
          gl.uniform1f(loc.pitch, PITCH);
          gl.drawArrays(gl.TRIANGLES, 0, 3);
        }
        topLeft = map.containerPointToLatLng([0, 0]);
        zoomAt = map.getZoom();
        L.DomUtil.setPosition(canvas, corner);
      } catch (e) {
        console.warn('Halftone: using the plain dot screen.', e.message);
        fallBack();
      }
    }

    // Let light areas grow over thin dark lines, so place names printed on the tiles stay clear of dots
    function dropLettering(w, h) {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.globalCompositeOperation = 'lighten';
      [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (d) { ctx.drawImage(small, 0, 0, w, h, d[0], d[1], w, h); });
      ctx.globalCompositeOperation = 'source-over';
    }

    // Several tiles arriving together need one redraw
    var frame = 0;
    function soon() {
      if (!frame) frame = requestAnimationFrame(function () { frame = 0; render(); });
    }

    map.on('move moveend zoomend viewreset resize', render);
    // Leaflet's own zoom animation (buttons, F / G): scale along with the map, then redraw
    map.on('zoomanim', function (e) {
      if (!on || broken || !topLeft) return;
      var to = map._latLngToNewLayerPoint(topLeft, e.zoom, e.center);
      L.DomUtil.setTransform(canvas, to, map.getZoomScale(e.zoom, zoomAt));
    });
    canvas.addEventListener('webglcontextlost', function (e) { e.preventDefault(); prog = null; });
    canvas.addEventListener('webglcontextrestored', soon);

    return {
      set: function (show) {
        on = show;
        pane.style.display = show ? '' : 'none';
        if (show) render();
      },
      // { lo, hi: tones of the darkest and lightest areas, lut, light, ink: [r, g, b], strength }
      look: function (l) { look = l; applyLook(); soon(); },
      refresh: soon
    };
  };
})();
