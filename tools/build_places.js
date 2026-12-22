// Collects the place names of every map into common/places.js, which the
// "Add another map" window uses for its samples and search.
// Run from the project folder after changing a map:   node tools/build_places.js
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

fs.writeFileSync(path.join(root, 'common/places.js'),
  '// Made by tools/build_places.js. Do not edit by hand.\nwindow.SM_PLACES = {\n' + lines.join(',\n') + '\n};\n');
console.log(lines.length + ' maps written');
