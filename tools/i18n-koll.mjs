// Kollar att varje t('…') i js/ har en engelsk text i js/i18n-en.js, plus namnen i data.js och kop.js och
// listorna med repliker (torget) och notiser. --lista skriver ut alla nycklar som saknas, en per rad, som JSON.
import fs from 'node:fs';
import { EN } from '../js/i18n-en.js';
import * as D from '../js/data.js';
const files = [...fs.readdirSync('js').filter((f) => f.endsWith('.js')).map((f) => 'js/' + f), ...fs.readdirSync('js/scenes').map((f) => 'js/scenes/' + f)].filter((f) => !f.includes('i18n'));
const keys = new Set();
for (const f of files) {
  const src = fs.readFileSync(f, 'utf8');
  for (const m of src.matchAll(/\bt\(\s*'((?:[^'\\]|\\.)*)'/g)) keys.add(m[1].replace(/\\'/g, "'"));
  // repliker och notiser som slås upp med t(lista[i])
  for (const m of src.matchAll(/(?:THANKS|MEH|tomorrow|back3)\s*[=:]\s*\[([^\]]*)\]/g)) for (const q of m[1].matchAll(/'((?:[^'\\]|\\.)*)'/g)) keys.add(q[1]);
  // guidens steg (menus.js GUIDE: text: '…')
  if (f.endsWith('menus.js')) for (const m of src.matchAll(/\btext: '((?:[^'\\]|\\.)*)'/g)) keys.add(m[1]);
}
for (const x of [...D.FORMS, ...D.GLAZES, ...D.STAGES, ...D.VILLAGERS]) keys.add(x.name);
for (const x of D.STAGES) keys.add(x.desc);
const kop = fs.readFileSync('js/kop.js', 'utf8');
for (const m of kop.matchAll(/(?:name|desc): '([^']+)'/g)) keys.add(m[1]);
const miss = [...keys].filter((k) => typeof EN[k] !== 'string');
if (process.argv.includes('--lista')) { console.log(JSON.stringify(miss, null, 1)); process.exit(0); }
const unused = Object.keys(EN).filter((k) => !keys.has(k));
console.log(miss.length ? 'SAKNAS (' + miss.length + '):\n' + miss.join('\n') : 'Alla texter har engelska.');
if (unused.length) console.log('Oanvända engelska texter: ' + unused.length);
process.exit(miss.length ? 1 : 0);
