/* Sammelt alle Sätze, die die App vorliest, als { schlüssel: satz } (JSON).
   Genutzt von tools/vorlesen.py. Gleiche Aufteilung wie beim Vorlesen in js/app.js. */
'use strict';
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');

global.window = global;
window.matchMedia = () => ({ matches: false });
const load = (f) => eval.call(null, fs.readFileSync(path.join(root, f), 'utf8') + '\n//# sourceURL=' + f);
const index = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
[...index.matchAll(/<script src="((?:js|topics)\/[^"]+)"/g)].map((m) => m[1]).filter((f) => f !== 'js/app.js').forEach(load);

const S = WW.speech;
const parts = [
  'Hallo! So klinge ich, wenn ich dir vorlese.', 'So schnell lese ich jetzt vor.',
  ...S.extra.flatMap((t) => S.partsOfHtml(t)),
];
for (const s of WW.sections) for (const t of s.topics) for (const l of t.lessons) for (const st of l.steps || []) {
  parts.push(st.title, ...S.partsOfHtml(st.text));
  if (st.fact) parts.push('Wusstest du?', ...S.partsOfHtml(st.fact));
}
const out = {};
for (const p of parts) for (const sentence of S.sentences(p)) {
  const k = S.key(sentence);
  if (out[k] && out[k] !== sentence) throw new Error('Gleicher Schlüssel für zwei Sätze: ' + sentence);
  out[k] = sentence;
}
process.stdout.write(JSON.stringify(out, null, 1));
