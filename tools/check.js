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
      if (l.play && l.steps) problems.push(`${s.id}/${t.id}/${l.id}: play und steps zugleich`);
      (l.steps || []).forEach((st, i) => {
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
/* Lichtlabor: Spiegel, Linsen und Prisma rechnen richtig */
if (WW.optics) {
  const O = WW.optics, box = [0, 0, 1200, 700];
  const lamp = (o) => ({ kind: 'lampe', x: 100, y: 300, angle: 0, ...o });
  const deg = (r) => Math.atan2(r.b[1] - r.a[1], r.b[0] - r.a[0]) * 180 / Math.PI;
  /* Wo kreuzt ein Strahl die Achse y = 300? */
  const cross = (r) => r.a[0] + (300 - r.a[1]) * (r.b[0] - r.a[0]) / (r.b[1] - r.a[1]);
  const expect = (name, ok) => { if (!ok) problems.push('Lichtlabor: ' + name); };
  const all = [];
  let r = O.trace([lamp(), { kind: 'spiegel', x: 400, y: 300, angle: Math.PI / 4 }], box);
  all.push(...r);
  expect('Spiegel unter 45° lenkt um 90° ab', r.length === 2 && Math.abs(Math.abs(deg(r[1])) - 90) < 0.01);
  r = O.trace([lamp(), { kind: 'prisma', x: 400, y: 320, angle: 0.3 }], box);
  all.push(...r);
  const fan = r.filter((s) => !s.white && s.a[0] > 420).slice(-6).map(deg);
  expect('Prisma fächert weißes Licht in 6 Farben auf', fan.length === 6 && fan.every((a, i) => !i || a > fan[i - 1]));
  r = O.trace([lamp({ light: 'rot' }), { kind: 'prisma', x: 400, y: 320, angle: 0.3 }], box);
  expect('rotes Licht bleibt im Prisma ein Strahl', r.length === 3);
  for (const [kind, f, x] of [['sammellinse', 1, 400], ['zerstreuungslinse', -1, 400], ['hohlspiegel', -1, 600]]) {
    r = O.trace([lamp({ bundle: true }), { kind, x, y: 300, angle: 0 }], box);
    all.push(...r);
    const foci = r.filter((s) => s.dist > 0 && (kind === 'hohlspiegel' || s.a[0] > x + 2) && Math.abs(s.b[1] - s.a[1]) > 1e-6).map((s) => cross(s) - x);
    expect(kind + ' hat einen Brennpunkt', foci.length >= 4 && foci.every((v) => Math.sign(v) === f && Math.abs(Math.abs(v) - 170) < 25));
  }
  expect('ungültige Zahl in einem Strahl', all.every((s) => [...s.a, ...s.b, s.dist].every(Number.isFinite)));
}


/* Stromlabor: Wann fließt Strom? */
if (WW.circuit) {
  const C = WW.circuit, expect = (name, ok) => { if (!ok) problems.push('Stromlabor: ' + name); };
  /* Ein Rechteck: Batterie oben, Lampe rechts, Schalter links */
  const ring = (change = {}) => [
    { kind: 'batterie', col: 1, row: 0, rot: 0 }, { kind: 'kabel', col: 2, row: 0, rot: 0 },
    { kind: 'ecke', col: 3, row: 0, rot: 1 }, { kind: 'lampe', col: 3, row: 1, rot: 1 },
    { kind: 'ecke', col: 3, row: 2, rot: 2 }, { kind: 'kabel', col: 2, row: 2, rot: 0 },
    { kind: 'kabel', col: 1, row: 2, rot: 0 }, { kind: 'ecke', col: 0, row: 2, rot: 3 },
    { kind: 'schalter', col: 0, row: 1, rot: 1, on: true }, { kind: 'ecke', col: 0, row: 0, rot: 0 },
  ].map((p) => ({ ...p, ...(change[p.kind + p.col + p.row] || {}) }));
  const lampLight = (r) => [...r.live.entries()].filter(([p]) => p.kind === 'lampe').map(([, v]) => v)[0];
  let r = C.analyze(ring());
  expect('geschlossener Kreis fließt', r.loops.length === 1 && r.loops[0].state === 'fliesst' && r.live.size === 10);
  expect('Lampe leuchtet', lampLight(r) === 1);
  r = C.analyze(ring({ schalter01: { on: false } }));
  expect('offener Schalter sperrt', r.loops[0].state === 'gesperrt' && r.live.size === 0 && lampLight(r) === undefined);
  r = C.analyze(ring({ kabel20: { kind: 'gummi' } }));
  expect('Gummi sperrt', r.loops[0].state === 'gesperrt');
  r = C.analyze(ring({ kabel20: { kind: 'klammer' } }));
  expect('Büroklammer leitet', r.loops[0].state === 'fliesst');
  r = C.analyze(ring().filter((p) => !(p.col === 1 && p.row === 2)));
  expect('Lücke macht den Kreis offen', r.loops[0].state === 'offen' && r.live.size === 0);
  r = C.analyze(ring({ ecke30: { rot: 2 } }));
  expect('falsch gedrehte Ecke macht den Kreis offen', r.loops[0].state === 'offen');
  r = C.analyze(ring({ batterie10: { rot: 2 } }));
  expect('umgedrehte Batterie: Strom läuft andersherum', r.loops[0].state === 'fliesst' && r.loops[0].reversed === false);
  r = C.analyze(ring({ kabel12: { kind: 'batterie', rot: 2 } }));
  expect('zwei Batterien in einer Richtung leuchten heller', r.loops[0].state === 'fliesst' && r.loops[0].strength === 2 && lampLight(r) === 1.5);
  r = C.analyze(ring({ kabel12: { kind: 'batterie', rot: 0 } }));
  expect('Batterien gegeneinander heben sich auf', r.loops[0].state === 'gegeneinander' && r.live.size === 0);
  r = C.analyze(ring({ kabel22: { kind: 'lampe' } }));
  expect('zwei Lampen leuchten schwächer', lampLight(r) === 0.5);
  const pts = WW.lab.layout(4, 30, 30, 90, 400, 300);
  expect('Ringmenü liegt im Bild', pts.every(([x, y]) => x >= 31 && y >= 31 && x <= 369 && y <= 269));
}

console.log(`${files.length} Dateien, ${steps} Schritte geprüft`);
if (problems.length) { console.log(problems.join('\n')); process.exit(1); }
console.log('Alles in Ordnung.');
