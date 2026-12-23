// Collects the place names of every map, and every section of the index pages,
// into common/places.js. The "Add another map" window and the search on the
// index pages read it.
// Run from the project folder after changing a map or an index page:   node tools/build_places.js
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const root = path.join(__dirname, '..');
const box = { window: { SM_NO_LOAD: true } };
vm.createContext(box);
vm.runInContext(fs.readFileSync(path.join(root, 'common/maps.js'), 'utf8'), box);

const lines = Object.entries(box.SM_MAPS).map(([key, [folder]]) => {
  const src = fs.readFileSync(path.join(root, folder, 'map_data.js'), 'utf8');
  const rows = vm.runInNewContext(src + ';mapData');
  const names = [...new Set(rows.filter((r) => r[2]).map((r) => r[0]))];
  return JSON.stringify(key) + ': ' + JSON.stringify(names);
});

// [name, link, group, page], in page order
const text = (s) => s.replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').trim();
const sections = [];
const home = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const link = /<h2 class="row-name">([^]*?)<\/h2>|<a class="sec" href="([^"]+)"[^]*?<span class="sec-label">([^]*?)<\/span>/g;
const pages = [...home.matchAll(link)].map((m) => [text(m[3]), m[2]]);
pages.forEach(([name, href]) => sections.push([name, href, '', '']));
pages.forEach(([name, href]) => {
  let group = '';
  for (const m of fs.readFileSync(path.join(root, href), 'utf8').matchAll(link)) {
    if (m[1] !== undefined) group = text(m[1]);
    else sections.push([text(m[3]), m[2].replace(/&amp;/g, '&'), group, name]);
  }
});

fs.writeFileSync(path.join(root, 'common/places.js'),
  '// Made by tools/build_places.js. Do not edit by hand.\nwindow.SM_PLACES = {\n' + lines.join(',\n') + '\n};\n' +
  'window.SM_SECTIONS = [\n' + sections.map((s) => JSON.stringify(s)).join(',\n') + '\n];\n');
console.log(lines.length + ' maps and ' + sections.length + ' sections written');
