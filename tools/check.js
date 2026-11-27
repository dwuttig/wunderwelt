/* Prüft alle Themen ohne Browser:  node tools/check.js [teil-des-pfads ...]
   Baut jede Szene auf, lässt 20 Sekunden ablaufen und meldet Fehler,
   ungültige Zahlen und nicht aufgedeckte Rechenzeilen.
   Mit Pfad-Teilen werden nur passende Dateien aus topics/ geladen. */
'use strict';
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');

global.window = global;
window.matchMedia = () => ({ matches: false });
const element = () => ({ classList: { add() {} } });
const load = (f) => eval.call(null, fs.readFileSync(path.join(root, f), 'utf8') + '\n//# sourceURL=' + f);

const index = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const shared = [...index.matchAll(/<script src="(js\/[^"]+)"/g)].map((m) => m[1]).filter((f) => f !== 'js/app.js');
shared.forEach(load);

const walk = (d) => fs.readdirSync(path.join(root, d), { withFileTypes: true })
  .flatMap((e) => e.isDirectory() ? walk(d + '/' + e.name) : [d + '/' + e.name]);
const only = process.argv.slice(2);
const files = walk('topics').filter((f) => f.endsWith('.js'))
  /* thema.js zuerst */
  .sort((a, b) => (b.endsWith('thema.js') - a.endsWith('thema.js')) || a.localeCompare(b))
  .filter((f) => !only.length || only.some((o) => f.includes(o)) || f.endsWith('thema.js'));
const problems = [];
for (const f of files) { try { load(f); } catch (e) { problems.push(f + ': ' + e.message); } }

function run(name, build, theme) {
  const nodes = [], updaters = [], labels = [];
  let shown = 0;
  WW.decor = (WW.themes[theme] || {}).decor;
  if (!WW.themes[theme]) problems.push(name + ': unbekannte Welt ' + theme);
  const add = (n) => { if (!n) throw new Error('add() ohne Knoten'); nodes.push(n); if (n.update) updaters.push(n.update); return n; };
  const label = (text, target, offset = [0, 0, 0]) => {
    if (!target) throw new Error('label ohne Ziel: ' + text);
    const l = { el: element(), target, offset, visible: true, setText() {} };
    labels.push(l);
    return l;
  };
  const scene = { add, hud: add, window: add, label, hudLabel: label, caption() {}, calc: (n) => { shown = Math.max(shown, n); }, onUpdate: (u) => updaters.push(u) };
  const check = (n) => {
    const values = [...n.pos, ...n.rot, ...n.scale, n.alpha, ...(n.basis || [])];
    if (n.cloud) for (const v of n.cloud.data) values.push(v);
    if (n.geo) for (let i = 0; i < n.geo.pos.length; i += 97) values.push(n.geo.pos[i]);
    if (values.some((v) => !Number.isFinite(v))) throw new Error('ungültige Zahl (NaN/Infinity/undefined)');
    n.children.forEach(check);
  };
  try {
    const update = build(scene);
    if (update) updaters.push(update);
    for (let t = 0; t <= 20; t += 0.2) {
      updaters.forEach((u) => u(t, 0.05));
      nodes.forEach(check);
      for (const l of labels) if (Array.isArray(l.target) && [...l.target, ...l.offset].some((v) => !Number.isFinite(v))) throw new Error('Schild mit ungültiger Position');
    }
  } catch (e) {
    problems.push(`${name}: ${e.message}\n    ${(e.stack || '').split('\n')[1] || ''}`);
  }
  return shown;
}

let steps = 0;
const selected = (l) => !only.length || only.some((o) => files.some((f) => f.includes(o) && f.endsWith('/' + l.id + '.js')));
for (const s of WW.sections) {
  for (const t of s.topics) {
    run(`${s.id}/${t.id} Kachel`, t.art, t.theme);
    for (const l of t.lessons) {
      run(`${s.id}/${t.id}/${l.id} Kachel`, l.art, l.theme);
      l.steps.forEach((st, i) => {
        const name = `${s.id}/${t.id}/${l.id} Schritt ${i + 1} (${st.title})`;
        for (const key of ['title', 'text', 'scene']) if (!st[key]) problems.push(name + ': ' + key + ' fehlt');
        if (!st.scene) return;
        const shown = run(name, st.scene, l.theme);
        if (st.calc && shown !== st.calc.length) problems.push(`${name}: calc zeigt ${shown} von ${st.calc.length} Zeilen`);
        steps++;
      });
    }
  }
}
console.log(`${files.length} Dateien, ${steps} Schritte geprüft`);
if (problems.length) { console.log(problems.join('\n')); process.exit(1); }
console.log('Alles in Ordnung.');
