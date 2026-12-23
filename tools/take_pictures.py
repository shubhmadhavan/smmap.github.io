"""Takes the index pages' pictures from the maps themselves.

  pip install playwright pillow && playwright install chromium
  python3 tools/take_pictures.py            all maps
  python3 tools/take_pictures.py riv_1      only these

Run it from the project folder after adding a map, or after changing its places
or colours. For every section it writes
  Map_Images/sections/<key>.jpg   what the section shows: the whole map area
  Map_Images/open/<key>.webp      the places alone, at the size they have when the map opens
and, when run for all maps, the base maps open/india.webp and open/world.webp.
shell.js lays them exactly over the real map, so keep the numbers below as they are there.
"""
import functools, http.server, io, os, re, sys, threading
from urllib.parse import quote, unquote
from PIL import Image
from playwright.sync_api import sync_playwright

root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
small, large = (os.path.join(root, 'Map_Images', d) for d in ('sections', 'open'))
os.makedirs(large, exist_ok=True)

class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass

server = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=root))
threading.Thread(target=server.serve_forever, daemon=True).start()
site = f'http://127.0.0.1:{server.server_port}/'

keys = []
for i in range(1, 6):
    page = open(os.path.join(root, f'index-{i}.html'), encoding='utf-8').read()
    keys += [unquote(k) for k in re.findall(r'class="sec" href="common/[^"]*selection=([^"&]+)"', page)]
only = sys.argv[1:]
wanted = [k for k in keys if not only or k in only]

BARE = '''.plate,.rail,.toast,.sidebar,.sidebar-popup,.chrome-handle{display:none!important}
#map{inset:0!important;border-radius:0!important;box-shadow:none!important}'''
PLACES = BARE + '''html,body,#map{background:none!important} body::before,body::after{display:none!important}
.leaflet-tile-pane,.leaflet-base-pane{display:none!important}'''
SPOTS = '.leaflet-overlay-pane,.leaflet-marker-pane,.leaflet-tooltip-pane,.leaflet-shadow-pane,.leaflet-popup-pane{display:none!important}'
HOME = ('np_1', 'wld_1', 'coal', 'AncHist_2', 'Por_1')      # also on the home page, where sections are larger
INDIA = '[[-2.0,36.78],[41.33,121.216]]'

def shot(page, **how): return Image.open(io.BytesIO(page.screenshot(type='png', **how)))

with sync_playwright() as p:
    browser = p.chromium.launch()

    def visit(key, w, h, scale, css, view):
        c = browser.new_context(viewport={'width': w, 'height': h}, device_scale_factor=scale)
        page = c.new_page()
        page.add_init_script("localStorage.clear();localStorage.edgeHint='1'")
        page.goto(site + 'common/Map_Game_2_dark.html?solo=1&selection=' + quote(key))
        page.add_style_tag(content=css)
        page.wait_for_function("window.map && document.querySelector('.leaflet-overlay-pane path')")
        page.evaluate("v => { map.options.zoomSnap = 0; map.invalidateSize({ animate: false }); map.setView(v[0], v[1], { animate: false }); }", view)
        page.wait_for_load_state('networkidle')
        page.wait_for_timeout(700)
        return c, page

    # the middle of the India image, half way in the projection
    probe, page = visit('riv_1', 800, 450, 1, BARE, [[20, 80], 5])
    mid = page.evaluate(f"(() => {{ const b = {INDIA}, m = map.project(b[0], 5).add(map.project(b[1], 5)).divideBy(2), l = map.unproject(m, 5); return [l.lat, l.lng]; }})()")
    wide, high = page.evaluate(f"(() => {{ const b = {INDIA}, a = map.project(b[0], 5), c = map.project(b[1], 5); return [c.x - a.x, a.y - c.y]; }})()")
    probe.close()
    W, H = round(wide), round(high)
    print('India image at zoom 5:', wide, high)

    for key in wanted:
        world, name = 'wld' in key, key.replace('–', '-')
        # as in the section: places drawn larger, so that they can be seen in a small picture
        import math
        view = [[28, 12], 2 + math.log2(800 / 1010)] if world else [mid, 5 + math.log2(800 / wide)]
        c, page = visit(key, 800, 450, 2, BARE, view)
        shot(page).convert('RGB').resize((1400, 788) if key in HOME else (1000, 563), Image.LANCZOS).save(os.path.join(small, name + '.jpg'), quality=80, progressive=True, optimize=True)
        c.close()
        # as on the map
        size = (1400, 1024) if world else (W, H)
        c, page = visit(key, *size, 1.5, PLACES, [[0, 0], 2] if world else [mid, 5])
        shot(page, omit_background=True).save(os.path.join(large, name + '.webp'), quality=82, method=6)
        c.close()

    if not only:
        c, page = visit('riv_1', W, H, 1.5, BARE + SPOTS, [mid, 5])
        shot(page).convert('RGB').save(os.path.join(large, 'india.webp'), quality=74, method=6)
        c.close()
        c, page = visit('wld_1', 2560, 1024, 1, BARE + SPOTS, [[0, 0], 2])
        shot(page).convert('RGB').save(os.path.join(large, 'world.webp'), quality=84, method=6)
        c.close()
        c = browser.new_context(viewport={'width': 1600, 'height': 900})
        page = c.new_page()
        page.goto(site + 'Map_Geography/Map_World_3D/index.html?solo=1')
        page.add_style_tag(content='.plate,.rail{display:none!important}')
        page.wait_for_timeout(5000)
        shot(page).convert('RGB').resize((1400, 788), Image.LANCZOS).save(os.path.join(small, 'globe.jpg'), quality=84, progressive=True)
        c.close()

print(len(wanted), 'maps done')
