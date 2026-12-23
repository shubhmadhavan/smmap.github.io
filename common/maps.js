/* =========================================================================
   SM-Map registry + resource loader
   -------------------------------------------------------------------------
   One entry per map:  selection-key: [folder, title, flags]
   Each folder holds  map_data.js  (var mapData = [ ["Name", "info", "WKT"], … ])
                 and  location_color.css
   flags: "draft" = not linked from the hub pages yet (skipped by rng.html)

   To add a map: create the folder, add one line here, add a card to an
   index-N.html page. Then run  node tools/build_places.js  so the "add a map"
   window can show and search its places, and tools/take_pictures.py for its
   pictures. The title gives the map its address (common/routes.js).
   ========================================================================= */
var SM_MAPS = {
  // Indian Geography
  "riv_1":   ["Map_Geography/Map_Rivers", "Rivers"],
  "dm_1":    ["Map_Geography/Map_Reservoirs", "Reservoirs & Dams"],
  "wf_1":    ["Map_Geography/Map_Waterfalls", "Waterfalls"],
  "gl_1":    ["Map_Geography/Map_Glaciers", "Glaciers"],
  "np_1":    ["Map_Geography/Map_National_Park", "National Parks"],
  "tr_1":    ["Map_Geography/Map_Tiger_Res", "Tiger Reserves"],
  "rs_1":    ["Map_Geography/Map_Ramsar", "Ramsar Sites"],
  "mt_1":    ["Map_Geography/Map_Mountains", "Mountains"],
  "mt_2":    ["Map_Geography/Map_Passes", "Passes"],
  "tribes":  ["Map_Geography/Map_Tribes", "Tribes"],
  "paint":   ["Map_Geography/Map_Paint_India", "Paint India"],

  // World Geography (keys containing "wld" use the world tile map)
  "wld_1":     ["Map_Geography/Map_World", "Countries"],
  "wld_2":     ["Map_Geography/Map_World_Latitudes", "Major Coordinates"],
  "wld_orgs":  ["Map_Geography/Map_World_Orgs", "Organisation HQs"],
  "wld_5":     ["Map_Geography/Map_World_Rivers", "Rivers of the World"],
  "wld_6":     ["Map_Geography/Map_World_Seas", "Seas"],
  "wld_lakes": ["Map_Geography/Map_World_Lakes", "Lakes"],
  "wld_3":     ["Map_Geography/Map_World_Mountains_Fold", "Fold Mountains"],
  "wld_4":     ["Map_Geography/Map_World_Mountains_Block", "Block Mountains"],
  "wld_7":     ["Map_Geography/Map_World_Rivers", "Ocean Currents", "draft"],
  "wld_8":     ["Map_Geography/Map_World_Conflicts", "Conflict Zones", "draft"],
  "wld_coal":    ["Map_Geography/Map_World_Coal", "Coalfields"],
  "wld_oil":     ["Map_Geography/Map_World_Petroleum", "Petroleum"],
  "wld_gas":     ["Map_Geography/Map_World_Natural_Gas", "Natural Gas"],
  "wld_shale":   ["Map_Geography/Map_World_Shale_Gas", "Shale Gas"],
  "wld_bauxite": ["Map_Geography/Map_World_Bauxite", "Bauxite"],

  // Resources & Infra
  "coal":        ["Map_Economy/Map_2.1_Coal", "Coal"],
  "crude":       ["Map_Economy/Map_2.2_Oil_Fields", "Oil Fields (Crude)"],
  "natural_gas": ["Map_Economy/Map_2.3_Natural_Gas", "Natural Gas"],
  "iron":        ["Map_Economy/Map_1.1_Iron_Ore", "Iron Ore"],
  "iron_steel":  ["Map_Economy/Map_1.11_Iron_Steel_Indus", "Iron & Steel Industries"],
  "manganese":   ["Map_Economy/Map_1.2_Manganese", "Manganese"],
  "bauxite":     ["Map_Economy/Map_1.3_Bauxite", "Bauxite"],
  "mica":        ["Map_Economy/Map_1.4_Mica", "Mica"],
  "nuclear":     ["Map_Economy/Map_3.1_NPP", "Nuclear Power Plants"],
  "ports":       ["Map_Economy/Map_3.2_Ports", "Ports"],
  "airports":    ["Map_Economy/Map_3.5_Airports", "Airports (UDAN)"],

  // Ancient & Medieval History
  "Palaeolithic": ["Map_History/Map_0.1_Palaeolithic", "Palaeolithic"],
  "Mesolithic":   ["Map_History/Map_0.2_Mesolithic", "Mesolithic"],
  "Neolithic":    ["Map_History/Map_0.3_Neolithic", "Neolithic"],
  "Chalcolithic": ["Map_History/Map_0.4_Chalcolithic_Sites", "Chalcolithic"],
  "AncHist_1":    ["Map_History/Map_1.1_Harappa", "Harappan"],
  "AncHist_2":    ["Map_History/Map_1.2_Mahajanapadas", "Mahajanapadas"],
  "AncHist_2.1":  ["Map_History/Map_1.2_Ancient_Rivers", "Ancient Rivers"],
  "AncHist_3":    ["Map_History/Map_1.3_Ashokan_Edicts", "Ashokan Edicts"],
  "AncHist_4":    ["Map_History/Map_1.4_Ancient_Ports", "Ancient Ports"],
  "AncHist_5":    ["Map_History/Map_1.5_Bhakti", "Bhakti Saints"],
  "AncHist_6":    ["Map_History/Map_1.6_UNESCO", "UNESCO WHS"],

  // Modern History
  "Por_1":   ["Map_History/Map_3.1_Portuguese", "Portuguese (1500)"],
  "Dutch_1": ["Map_History/Map_3.2_Dutch", "Dutch (1605)"],
  "Eng_1":   ["Map_History/Map_3.3_English", "English (1612)"],
  "Dan_1":   ["Map_History/Map_3.3_Danish", "Danes (1620)"],
  "Fra_1":   ["Map_History/Map_3.4_French", "French (1667)"],
  "Civil_Revolts":      ["Map_History/Map_1760_Civil", "Civil Revolts"],
  "Peasant_Revolts":    ["Map_History/Map_1825_Peasants", "Peasant Revolts"],
  "Tribal_Revolts":     ["Map_History/Map_1768_Tribals", "Tribal Revolts"],
  "Tribal_Revolts–NER": ["Map_History/Map_1833_Tribals–NER", "Tribal Revolts – NER"],
  "Sepoys":             ["Map_History/Map_1764_Sepoys", "Sepoy Mutinies (before 1857)"],
  "1857":               ["Map_History/Map_1857", "Great Revolt of 1857"]
};

// Raise this after editing data or colours, so returning visitors get the new files
var SM_VERSION = '2';

/* Load one map's rows. Every map_data.js sets the global `mapData`, so it is
   read as soon as its script has run. Used for the page's own map and for maps
   added with the + button. Works from disk too (no fetch). */
function smLoadData(key) {
  return new Promise(function (resolve, reject) {
    var entry = SM_MAPS[key];
    if (!entry) { reject(new Error('Unknown map: "' + key + '"')); return; }
    var s = document.createElement('script');
    s.src = '../' + entry[0] + '/map_data.js?v=' + SM_VERSION;
    s.onload = function () { resolve(window.mapData); };
    s.onerror = function () { s.remove(); reject(new Error('Could not load ' + entry[1])); };
    document.head.appendChild(s);
  });
}

/* -------------------------------------------------------------------------
   Loader. Runs synchronously from <head> so the map's colours and data start
   downloading in parallel with Leaflet, before the page has finished parsing.
   Exposes SM_BOOT = { key, title, world, data, ready: Promise }.
   Pages without a map (e.g. rng.html) set  window.SM_NO_LOAD = true  first.
   ------------------------------------------------------------------------- */
var SM_BOOT = (function () {
  if (window.SM_NO_LOAD) return null;

  if (/\/Map_World_3D\//.test(location.pathname)) return null;    // the globe has its own data

  var key = new URLSearchParams(location.search).get('selection') || '';
  var entry = SM_MAPS[key];
  var boot = { key: key, title: entry ? entry[1] : '', world: key.indexOf('wld') !== -1, ready: null };

  // Apply the saved map style before first paint (no flash of the default)
  try {
    var ui = { isToggled4: 'green', isToggled1: 'beige' }[localStorage.getItem('activeTheme')];
    var tilesBase = localStorage.getItem('baseMap') === 'tiles' || key.indexOf('wld') !== -1;
    if (ui && !tilesBase) document.documentElement.setAttribute('data-theme', ui);
  } catch (e) { /* storage blocked: keep default */ }

  if (!entry) {
    boot.ready = Promise.reject(new Error('Unknown map: "' + key + '"'));
    boot.ready.catch(function () {});
    return boot;
  }

  document.title = entry[1] + ' · SM-Map';

  var css = document.createElement('link');
  css.rel = 'stylesheet';
  css.href = '../' + entry[0] + '/location_color.css?v=' + SM_VERSION;
  document.head.appendChild(css);

  boot.ready = smLoadData(key).then(function (rows) { boot.data = rows; });
  boot.ready.catch(function () {});
  return boot;
})();
