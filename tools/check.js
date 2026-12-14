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

function run(name, build, theme, flat) {
  if (flat) {
    try { return WW.flat.selfTest(build); } catch (e) { problems.push(`${name}: ${e.message}\n    ${(e.stack || '').split('\n')[1] || ''}`); return 0; }
  }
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
        const shown = run(name, st.scene, l.theme, l.flat);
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
  /* Ziele: nehmen nur ihr Licht an */
  const ziel = (kind, x, y, angle = 0) => ({ kind, x, y, angle });
  r = O.trace([lamp(), ziel('ziel-weiss', 500, 300)], box);
  expect('weißes Ziel nimmt weißes Licht', r.targets.get([lamp(), ziel('ziel-weiss', 500, 300)][1]) === undefined && [...r.targets.values()][0] === 'ok');
  r = O.trace([lamp({ light: 'rot' }), ziel('ziel-weiss', 500, 300)], box);
  expect('weißes Ziel nimmt kein rotes Licht', [...r.targets.values()][0] === 'falsch');
  r = O.trace([lamp({ light: 'rot' }), ziel('ziel-rot', 500, 300)], box);
  expect('rotes Ziel nimmt rotes Licht', [...r.targets.values()][0] === 'ok');
  r = O.trace([lamp({ light: 'blau' }), ziel('ziel-rot', 500, 300)], box);
  expect('rotes Ziel nimmt kein blaues Licht', [...r.targets.values()][0] === 'falsch');
  r = O.trace([lamp(), ziel('ziel-rot', 500, 600)], box);
  expect('Ziel abseits bleibt offen', [...r.targets.values()][0] === 'offen');
  r = O.trace([lamp(), ziel('ziel-rot', 500, 300)], box);
  expect('Ziel hält das Licht auf', r.every((s) => s.b[0] <= 501));
  /* Mauer, Filter, Strahlteiler, Ziel mit mehreren Strahlen */
  r = O.trace([lamp(), { kind: 'wand', x: 400, y: 300, angle: 0, len: 100 }], box);
  expect('Mauer hält das Licht auf', r.length === 1 && r[0].b[0] < 401);
  r = O.trace([lamp(), { kind: 'filter-rot', x: 400, y: 300, angle: 0 }], box);
  expect('roter Filter macht weißes Licht rot', r.length === 2 && r[1].color === O.SPECTRUM[0].color && !r[1].white);
  r = O.trace([lamp({ light: 'blau' }), { kind: 'filter-rot', x: 400, y: 300, angle: 0 }], box);
  expect('roter Filter verschluckt blaues Licht', r.length === 1);
  r = O.trace([lamp({ light: 'rot' }), { kind: 'filter-rot', x: 400, y: 300, angle: 0 }], box);
  expect('roter Filter lässt rotes Licht durch', r.length === 2);
  r = O.trace([lamp(), { kind: 'strahlteiler', x: 400, y: 300, angle: Math.PI / 4 }], box);
  expect('Strahlteiler macht aus einem Strahl zwei', r.length === 3 && r.some((s) => s.a[0] > 399 && s.b[1] < 1) && r.some((s) => s.a[0] > 399 && s.b[0] > 1000));
  r = O.trace([lamp({ bundle: true }), ziel('ziel-weiss', 500, 300), ...[]], box);
  const need = { ...ziel('ziel-weiss', 500, 300), len: 20, need: 5 }, one = { ...need, need: 1 };
  expect('Ziel mit need wartet auf alle Strahlen', O.trace([lamp({ bundle: true }), need], box).targets.get(need) === 'offen' && O.trace([lamp({ bundle: true }), one], box).targets.get(one) === 'ok');
  /* Rätsel: Musterlösung löst, leere Werkbank nicht, kleine Fehler sind erlaubt */
  if (WW.puzzles) {
    /* auch Handy-Hochformat: Breite 700 (Mindestmaß), dafür deutlich höher */
    for (const [W, H] of [[700, 480], [700, 640], [700, 900], [1000, 600], [1400, 800]]) {
      for (const def of WW.puzzles.LEVELS) {
        const b = WW.puzzles.build(def, W, H), name = `Rätsel ${def.id} (${W}×${H})`;
        const ok = (objs) => WW.puzzles.solved(O.trace([b.lamp, ...b.walls, ...b.targets, ...objs], [0, 0, W, H]), b.targets);
        expect(name + ': Musterlösung löst es', ok(b.solution));
        expect(name + ': leere Werkbank löst es nicht', !ok([]));
        expect(name + ': Ziele liegen im Bild', b.targets.length > 0 && b.targets.every((t) => t.x > 0 && t.x < W && t.y > 0 && t.y < H));
        for (const d of [-8, 8]) {
          expect(name + ': 8 Punkte daneben geht noch', ok(b.solution.map((o) => ({ ...o, x: o.x + (o.kind === 'prisma' ? d : 0) }))));
        }
        for (const need of Object.keys(def.allowed)) expect(name + ': Lösung braucht ' + need, b.solution.some((o) => o.kind === need));
      }
    }
  }
  expect('ungültige Zahl in einem Strahl', all.every((s) => [...s.a, ...s.b, s.dist].every(Number.isFinite)));
}

/* Vorlesen: Text wird fürs Ohr aufbereitet */
if (WW.speech) {
  const said = {
    '6 CO₂ + 6 H₂O → C₆H₁₂O₆ + 6 O₂.': '6 C O 2 plus 6 H 2 O wird zu C 6 H 12 O 6 plus 6 O 2.',
    'Es ist 4:30 Uhr.': 'Es ist 4 Uhr 30.',
    'Vor etwa 13 000 Jahren.': 'Vor etwa 13000 Jahren.',
    'Etwa 365 ¼ Tage, also 29 ½ Tage.': 'Etwa 365 und ein Viertel Tage, also 29 einhalb Tage.',
    'Neumond → zunehmend → Vollmond': 'Neumond, dann zunehmend, dann Vollmond',
    'Probier 1-, 2- und 5-Cent-Münzen, 3-mal.': 'Probier 1, 2 und 5 Cent-Münzen, 3 mal.',
    'Es ist −3 Grad – brr!': 'Es ist minus 3 Grad, brr!',
    'ca. 30 km/h, z. B. 5 °C': 'circa 30 Kilometer pro Stunde, zum Beispiel 5 Grad Celsius',
    '13, 14, 15 …': '13, 14, 15 und so weiter.',
    'Rechts hell (bei uns).': 'Rechts hell, bei uns.',
    'Pluspol (+) und Punkt (●).': 'Pluspol und Punkt.',
    'Das Zeichen < heißt: −4 < 1.': 'Das Zeichen Kleiner-Zeichen heißt: minus 4 kleiner als 1.',
  };
  for (const [text, want] of Object.entries(said)) {
    const got = WW.speech.spoken(text);
    if (got !== want) problems.push(`Vorlesen: „${text}“ wird „${got}“ statt „${want}“`);
  }
  const p = WW.speech.partsOfHtml('<p>Eins <b>zwei</b>.</p><ul><li>drei &lt; vier</li></ul>Rest');
  if (JSON.stringify(p) !== '["Eins zwei.","drei < vier","Rest"]') problems.push('Vorlesen: Absätze falsch getrennt: ' + JSON.stringify(p));
  const s = WW.speech.sentences('Am 29. Februar ist Schaltjahr. Merke dir: Rechts hell!');
  if (s.length !== 2) problems.push('Vorlesen: Sätze falsch getrennt: ' + JSON.stringify(s));
  const v = (name, lang = 'de-DE') => WW.speech.score({ name, lang });
  if (!(v('Microsoft Katja Online (Natural) - German (Germany)') > v('Microsoft Hedda - German (Germany)'))) problems.push('Vorlesen: natürliche Stimme nicht bevorzugt');
  if (!(v('Anna (Premium)') > v('Anna') && v('Anna') > v('Grandma', 'de-DE'))) problems.push('Vorlesen: Stimmenreihenfolge auf dem Mac falsch');
}

/* Mischlabor: Säure, Base, Farbe, Schichten */
if (WW.mixing) {
  const X = WW.mixing, expect = (name, ok) => { if (!ok) problems.push('Mischlabor: ' + name); };
  const glass = (cont) => ({ cont: { ...cont } });
  const an = (cont) => X.analyse(glass(cont));
  expect('leeres Glas hat keinen pH-Wert', an({}).ph === null);
  expect('Wasser ist neutral', an({ wasser: 3 }).ph === 7 && an({ wasser: 3 }).kind === 'neutral');
  expect('Essig ist sauer', an({ essig: 1, wasser: 3 }).kind === 'sauer' && an({ essig: 1, wasser: 3 }).ph < 5);
  expect('mehr Essig ist saurer', an({ essig: 2, wasser: 2 }).ph < an({ essig: 1, wasser: 3 }).ph);
  expect('Zitrone ist saurer als Essig', an({ zitrone: 1, wasser: 2 }).ph < an({ essig: 1, wasser: 2 }).ph);
  expect('Natron in Wasser ist eine Base', an({ natron: 1, wasser: 3 }).kind === 'base' && an({ natron: 1, wasser: 3 }).ph < 9);
  expect('Natron ohne Flüssigkeit tut nichts', an({ natron: 2 }).ph === null && an({ natron: 2 }).reacted === 0);
  const b = an({ essig: 1, natron: 1, wasser: 2 });
  expect('Essig und Natron sprudeln', b.reacted > 0.9);
  expect('Essig 2 + Natron 1: Säure bleibt übrig', an({ essig: 2, natron: 1, wasser: 1 }).kind === 'sauer');
  expect('genau ausgeglichen ist neutral', an({ essig: 6, natron: 5, wasser: 1 }).kind === 'neutral');
  expect('Natron im Überschuss bleibt Base, Rest liegt unten', an({ natron: 4, wasser: 2 }).sedNatron > 0);
  expect('Salz löst sich in Wasser, nicht in Öl', an({ salz: 1, wasser: 2 }).sedSalz === 0 && an({ salz: 2, oel: 2 }).sedSalz === 2);
  const c = (cont) => X.analyse(glass(cont)).color.map(Math.round);
  const red = c({ kohl: 1, essig: 2, wasser: 1 }), vio = c({ kohl: 1, wasser: 3 }), blue = c({ kohl: 1, natron: 1, wasser: 3 });
  expect('Rotkohlsaft: sauer rot, neutral violett, Base blau', red[0] > 200 && red[2] < 130 && vio[0] > 90 && vio[0] < 170 && vio[2] > 190 && blue[2] > 200 && blue[0] < 100);
  expect('Öl gibt eine eigene Schicht', an({ oel: 2, wasser: 2 }).oil === 2 && an({ oel: 2, wasser: 2 }).V === 2);
  const g = glass({}); let full = 0;
  while (X.add(g, 'wasser') !== null) full++;
  expect('Glas fasst ' + X.CAP + ' Portionen', full === X.CAP && !X.canAdd(g, 'oel') && X.canAdd(g, 'natron'));
  const g2 = glass({ essig: 1, wasser: 1 });
  expect('Natron einfüllen meldet Sprudeln', X.add(g2, 'natron') > 0.9 && X.add(glass({ wasser: 1 }), 'salz') === 0);
  expect('Seife schäumt nur mit Gas', an({ seife: 1, wasser: 2 }).foam === 0 && an({ essig: 1, natron: 1, wasser: 2 }).foam === 0);
  expect('Seife + Essig + Natron gibt Schaum, mehr Seife mehr Schaum', an({ essig: 1, seife: 1, natron: 1 }).foam > 1 && an({ essig: 1, seife: 2, natron: 1 }).foam > an({ essig: 1, seife: 1, natron: 1 }).foam);
  expect('Schaum ist begrenzt', an({ essig: 3, seife: 2, natron: 4 }).foam <= X.FOAM_MAX);
  expect('Seife färbt Rotkohlsaft nicht um', an({ kohl: 1, seife: 1, wasser: 1 }).kind === 'neutral');
  expect('alle Sätze vorhanden', X.describe(glass({ essig: 1, natron: 1, kohl: 1, wasser: 2 }), true).every((k) => X.MSG[k]) && X.describe(glass({ essig: 2, natron: 2, seife: 2 }), true).every((k) => X.MSG[k]) && X.describe(glass({ seife: 1, wasser: 1 }), false).every((k) => X.MSG[k]));
}

/* Mischlabor-Rätsel: Musterlösung löst, Startgläser allein nicht, falsche Wege nicht */
if (WW.mixing && WW.mixing.LEVELS) {
  const X = WW.mixing, expect = (name, ok) => { if (!ok) problems.push('Mischlabor-Rätsel: ' + name); };
  const glasses = (def) => [0, 1, 2].map((i) => ({ cont: { ...((def.start || {})[i] || {}) }, stir: 0 }));
  const bad = ['kohl', 'natron', 'salz', 'wasser', 'saft', 'essig', 'zitrone', 'oel'];
  for (const def of X.LEVELS) {
    const name = def.id;
    expect(name + ': leere Gläser lösen es nicht', !def.check(glasses(def)).done);
    const gs = glasses(def), need = {};
    for (const [i, id] of def.solve) { need[id] = (need[id] || 0) + 1; expect(name + ': Lösung passt ins Glas', X.add(gs[i], id) !== null); }
    for (const g of gs) { if (g.show) X.finish(g); }
    expect(name + ': Musterlösung löst es', def.check(gs).done);
    for (const id of Object.keys(need)) expect(name + ': Lösung nutzt nur erlaubte Stoffe (' + id + ')', (def.allowed[id] || 0) >= need[id]);
    for (const id of Object.keys(def.allowed)) expect(name + ': allowed kennt ' + id, !!X.SUBS[id]);
    expect(name + ': Startgläser sind keine Lösung', !def.start || !def.check(glasses(def)).done);
  }
  /* Falsche Wege */
  const L = Object.fromEntries(X.LEVELS.map((l) => [l.id, l]));
  const fill = (def, ...pours) => { const gs = glasses(def); for (const [i, id] of pours) X.add(gs[i], id); return def.check(gs); };
  expect('Natron allein sprudelt nicht (mit Hinweis)', !fill(L.sprudel, [0, 'natron'], [0, 'wasser']).done && !!fill(L.sprudel, [0, 'natron']).note);
  expect('umgerührtes Öl ist keine Schicht (mit Hinweis)', (() => { const gs = glasses(L.schichten); X.add(gs[0], 'saft'); X.add(gs[0], 'oel'); gs[0].stir = 3; const r = L.schichten.check(gs); return !r.done && !!r.note; })());
  expect('Salz in Öl verschwindet nicht', !fill(L.salz, [0, 'oel'], [0, 'salz']).done);
  expect('Rotkohlsaft mit Wasser ist nicht rosa', !fill(L.rosa, [0, 'kohl'], [0, 'wasser']).done);
  expect('Rotkohlsaft ohne Natron ist nicht blau', !fill(L.blau, [0, 'kohl'], [0, 'essig']).done);
  expect('zu viel Natron ist nicht neutral', !fill(L.neutral, [0, 'natron'], [0, 'natron'], [0, 'natron']).done);
  expect('zu wenig Natron ist nicht neutral (mit Hinweis)', (() => { const r = fill(L.neutral, [0, 'natron']); return !r.done && !!r.note; })());
  expect('Mischlabor: 18 Stufen', X.LEVELS.length >= 18);
  expect('Sprudeln ohne Seife ist kein Schaum (mit Hinweis)', (() => { const r = fill(L.schaum, [0, 'essig'], [0, 'natron']); return !r.done && !!r.note; })());
  expect('eine Portion Seife gibt keinen Schaumberg (mit Hinweis)', (() => { const r = fill(L.schaumberg, [0, 'essig'], [0, 'essig'], [0, 'seife'], [0, 'natron'], [0, 'natron']); return !r.done && !!r.note; })());
  expect('wenig Gas ist nicht mehr Schaum', !fill(L.mehrschaum, [1, 'essig'], [1, 'seife'], [1, 'natron']).done);
  expect('zu rotes Orange zählt nicht', !fill(L.orange, [0, 'saft'], [0, 'saft'], [0, 'zitrone']).done && !fill(L.orange, [0, 'saft'], [0, 'zitrone']).done);
  expect('Saft ohne Natron sprudelt nicht', !fill(L.saftsprudel, [0, 'saft'], [0, 'wasser']).done);
  expect('Salz in 2 Wasser ohne Bodensatz ist nicht satt (mit Hinweis)', (() => { const r = fill(L.sattsalz, [0, 'wasser'], [0, 'wasser'], [0, 'salz']); return !r.done && !!r.note; })());
  expect('Natron mit zu wenig Wasser löst sich nicht ganz', (() => { const r = fill(L.natronwasser, [0, 'wasser'], [0, 'wasser'], [0, 'natron'], [0, 'natron']); return !r.done && !!r.note; })());
  expect('Salzwasser mit Essig ist nicht neutral', !fill(L.salzwasser, [0, 'kohl'], [0, 'essig'], [0, 'salz']).done);
  expect('Ölsprudel umgerührt gilt nicht', (() => { const gs = glasses(L.oelsprudel); for (const id of ['essig', 'oel', 'natron']) X.add(gs[0], id); gs[0].stir = 3; return !L.oelsprudel.check(gs).done; })());
  expect('Ölsprudel ohne Öl gilt nicht', !fill(L.oelsprudel, [0, 'essig'], [0, 'natron']).done);
  expect('drei Farben: nur ein Glas reicht nicht', !fill(L.ampel, [0, 'kohl'], [0, 'essig']).done && !fill(L.ampel, [0, 'kohl'], [1, 'kohl'], [2, 'kohl'], [2, 'natron']).done);
  expect('Essig statt Zitrone ist nicht röter', !fill(L.roeter, [1, 'kohl'], [1, 'wasser'], [1, 'essig']).done);
  expect('Base mit zu wenig Säure ist nicht neutral (mit Hinweis)', (() => { const r = fill(L.umgekehrt, [0, 'essig']); return !r.done && !!r.note; })());
  expect('Base mit zu viel Säure ist nicht neutral', !fill(L.umgekehrt, [0, 'essig'], [0, 'zitrone'], [0, 'essig']).done);
  expect('Mischlabor: 25 Stufen', X.LEVELS.length >= 25);
  expect('Cola-Fontäne: Wasser und Bonbons allein nicht (mit Hinweis)', (() => { const r = fill(L.fontaene, [0, 'wasser'], [0, 'mentos']); return !r.done && !!r.note; })());
  expect('Schwefel nass angezündet brennt nicht', !fill(L.blauflamme, [0, 'wasser'], [0, 'schwefel'], [0, 'flamme']).done);
  expect('Schwefel ohne Flamme brennt nicht', !fill(L.blauflamme, [0, 'schwefel']).done);
  expect('Kaliumpermanganat mit Wasser zündet nicht (mit Hinweis)', (() => { const r = fill(L.selbstzuender, [0, 'wasser'], [0, 'kmno4'], [0, 'glycerin']); return !r.done && !!r.note; })());
  expect('Natrium ohne Wasser macht keine Lauge', !fill(L.lauge, [0, 'kohl'], [0, 'natrium']).done);
  expect('Zahnpasta ohne Seife ist kein Schaumberg (mit Hinweis)', (() => { const r = fill(L.zahnpasta, [0, 'peroxid'], [0, 'peroxid'], [0, 'hefe']); return !r.done; })());
  expect('Lila Wasser: ohne Wasser löst sich nichts', !fill(L.lila, [0, 'kmno4']).done);
}

/* Mischlabor: spektakuläre Reaktionen (Shows) */
if (WW.mixing && WW.mixing.finish) {
  const X = WW.mixing, expect = (name, ok) => { if (!ok) problems.push('Mischlabor-Show: ' + name); };
  const glass = (cont) => ({ cont: { ...cont } });
  const run = (...ids) => { const g = glass({}); for (const id of ids) X.add(g, id); return g; };
  const kind = (g) => g.show && g.show.kind;
  expect('Kaliumpermanganat + Glycerin trocken zündet', kind(run('kmno4', 'glycerin')) === 'permanganat' && kind(run('glycerin', 'kmno4')) === 'permanganat');
  expect('mit Wasser zündet es nicht', kind(run('wasser', 'kmno4', 'glycerin')) !== 'permanganat' && X.describe(run('wasser', 'kmno4', 'glycerin'), false).includes('kmNass'));
  expect('Kaliumpermanganat färbt Wasser violett', (() => { const c = X.analyse(glass({ kmno4: 1, wasser: 2 })).color; return c[0] > 100 && c[1] < 80 && c[2] > 110; })());
  expect('Schwefel braucht Flamme und trockenes Glas', !kind(run('schwefel')) && kind(run('schwefel', 'flamme')) === 'schwefel' && !kind(run('wasser', 'schwefel', 'flamme')) && run('wasser', 'schwefel', 'flamme').hint === 'brenntNass');
  expect('Magnesium brennt, übrig bleibt Magnesiumoxid', (() => { const g = run('magnesium', 'flamme'); const k = kind(g); X.finish(g); return k === 'magnesium' && g.cont.mgo === 1 && !g.cont.magnesium && !g.show; })());
  expect('Flamme im leeren Glas oder ohne Brennbares tut nichts', run('flamme').hint === 'flammeLeer' && !kind(run('wasser', 'flamme')) && run('wasser', 'flamme').hint === 'flammeNichts');
  expect('Natrium mit Wasser gibt Lauge, Rotkohl wird blau', (() => { const g = run('kohl', 'wasser', 'natrium'); const k = kind(g); X.finish(g); const a = X.analyse(g); return k === 'natrium' && g.cont.lauge === 1 && !g.cont.natrium && a.kind === 'base' && a.ph > 8.5 && a.color[2] > 200; })());
  expect('Natrium trocken oder im Öl bleibt ruhig', !kind(run('natrium')) && !kind(run('oel', 'natrium')) && X.describe(run('oel', 'natrium'), false).includes('natriumOel'));
  expect('Säure macht Lauge unschädlich, ohne Sprudeln', (() => { const g = run('wasser', 'natrium'); X.finish(g); X.add(g, 'essig'); X.add(g, 'essig'); return X.analyse(g).reacted === 0 && X.analyse(g).kind !== 'base'; })());
  expect('Cola + Bonbons: Fontäne', kind(run('cola', 'mentos')) === 'fontaene' && !kind(run('wasser', 'mentos')));
  expect('Fontäne verbraucht die Bonbons', (() => { const g = run('cola', 'cola', 'cola', 'cola', 'mentos'); X.finish(g); return !g.cont.mentos && g.cont.cola === 1; })());
  expect('Peroxid + Hefe sprudelt, mit Seife Schaum', X.add(run('peroxid'), 'hefe') > 0.5 && X.analyse(run('peroxid', 'hefe')).foam === 0 && X.analyse(run('peroxid', 'peroxid', 'seife', 'seife', 'hefe')).foam > 2 && X.analyse(run('peroxid', 'peroxid', 'seife', 'seife', 'hefe')).foam <= X.FOAM_MAX);
  expect('Peroxid ohne Hefe tut nichts', X.analyse(run('peroxid', 'seife')).foam === 0 && X.analyse(run('peroxid', 'seife')).gasO2 === 0);
  expect('während einer Reaktion wartet das Glas', (() => { const g = run('kmno4', 'glycerin'); return X.add(g, 'wasser') === null && !X.canAdd(g, 'kmno4'); })());
  expect('Sätze und Infos zu allen Shows vorhanden', ['kmno4', 'schwefel', 'magnesium', 'natrium', 'cola', 'mentos', 'peroxid', 'hefe'].every((id) => X.SUBS[id]) && Object.keys(X.SHOWS).every((k) => X.MSG['show' + k[0].toUpperCase() + k.slice(1)]) && [run('kmno4', 'glycerin'), run('schwefel', 'flamme'), run('magnesium', 'flamme'), run('wasser', 'natrium'), run('cola', 'mentos'), run('peroxid', 'peroxid', 'seife', 'hefe'), run('flamme'), run('natrium')].every((g) => X.describe(g, true).every((k) => X.MSG[k])));
  expect('Mischlabor-Stoffe: Reste sind nicht im Inventar', ['braunstein', 'mgo', 'lauge'].every((id) => X.SUBS[id].hidden));
}

/* Stromlabor: Wann fließt Strom? */
if (WW.circuit) {
  const C = WW.circuit, expect = (name, ok) => { if (!ok) problems.push('Stromlabor: ' + name); };
  /* Batterie, Schalter und Lampe in einer Reihe, drei Kabel im Kreis */
  const build = (change = {}) => {
    const P = {
      bat: { kind: 'batterie', x: 100, y: 100, rot: 0 }, lamp: { kind: 'lampe', x: 400, y: 100, rot: 0 },
      sw: { kind: 'schalter', x: 250, y: 300, rot: 0, on: true },
    };
    for (const [k, v] of Object.entries(change)) if (P[k]) Object.assign(P[k], v);
    const W = [
      { a: [P.bat, 1], b: [P.lamp, 0] },   /* Plus → Lampe */
      { a: [P.lamp, 1], b: [P.sw, 1] },    /* Lampe → Schalter */
      { a: [P.sw, 0], b: [P.bat, 0] },     /* Schalter → Minus */
    ];
    return { P, W, parts: Object.values(P) };
  };
  const lampLight = (r) => [...r.live.entries()].filter(([p]) => p.kind === 'lampe').map(([, v]) => v)[0];
  let t = build(), r = C.analyze(t.parts, t.W);
  expect('geschlossener Kreis fließt', r.loops.length === 1 && r.loops[0].state === 'fliesst' && r.live.size === 3 && r.liveWires.size === 3);
  expect('Lampe leuchtet', lampLight(r) === 1);
  t = build({ sw: { on: false } }); r = C.analyze(t.parts, t.W);
  expect('Schalter aus sperrt', r.loops[0].state === 'gesperrt' && r.live.size === 0 && lampLight(r) === undefined);
  t = build({ sw: { kind: 'gummi' } }); r = C.analyze(t.parts, t.W);
  expect('Gummi sperrt', r.loops[0].state === 'gesperrt');
  t = build({ sw: { kind: 'klammer' } }); r = C.analyze(t.parts, t.W);
  expect('Büroklammer leitet', r.loops[0].state === 'fliesst');
  t = build(); r = C.analyze(t.parts, t.W.slice(0, 2));
  expect('fehlendes Kabel: offen', r.loops[0].state === 'offen' && r.live.size === 0);
  t = build(); t.W[0] = { a: [t.P.lamp, 0], b: [t.P.bat, 0] }; t.W[2] = { a: [t.P.sw, 0], b: [t.P.bat, 1] };
  r = C.analyze(t.parts, t.W);
  expect('Batterie falsch herum angeschlossen: Strom läuft andersherum', r.loops[0].state === 'fliesst' && r.loops[0].reversed === false);
  t = build(); r = C.analyze(t.parts.filter((p) => p !== t.P.sw), t.W);
  expect('Teil entfernt: Kabel zählen nicht mehr', r.loops[0].state === 'offen');
  /* Zweite Batterie in den Kreis: Schalter durch Batterie ersetzen */
  t = build({ sw: { kind: 'batterie' } }); t.W[1] = { a: [t.P.lamp, 1], b: [t.P.sw, 0] }; t.W[2] = { a: [t.P.sw, 1], b: [t.P.bat, 0] };
  r = C.analyze(t.parts, t.W);
  expect('zwei Batterien Plus→Minus leuchten heller', r.loops[0].state === 'fliesst' && r.loops[0].strength === 2 && lampLight(r) === 1.5);
  t = build({ sw: { kind: 'batterie' } }); r = C.analyze(t.parts, t.W);
  expect('Batterien gegeneinander heben sich auf', r.loops[0].state === 'gegeneinander' && r.live.size === 0);
  /* Zwei Lampen: Schalter durch Lampe ersetzen */
  t = build({ sw: { kind: 'lampe' } }); r = C.analyze(t.parts, t.W);
  expect('zwei Lampen leuchten schwächer', lampLight(r) === 0.5);
  /* Anschlusspunkte drehen mit */
  expect('Anschlusspunkte folgen der Drehung', Math.abs(C.pos({ x: 0, y: 0, rot: 1 }, 1)[1] - C.REACH) < 1e-9 && Math.abs(C.pos({ x: 0, y: 0, rot: 1 }, 0)[1] + C.REACH) < 1e-9);
  /* Elektromagnet im Kreis: wird magnetisch, Pole tauschen mit der Stromrichtung */
  t = build({ lamp: { kind: 'spule' } }); r = C.analyze(t.parts, t.W);
  expect('Elektromagnet im geschlossenen Kreis ist an', r.loops[0].state === 'fliesst' && r.poles.get(t.P.lamp) === 1);
  t = build({ lamp: { kind: 'spule' } }); t.W[0] = { a: [t.P.bat, 1], b: [t.P.lamp, 1] }; t.W[1] = { a: [t.P.lamp, 0], b: [t.P.sw, 1] };
  r = C.analyze(t.parts, t.W);
  expect('Elektromagnet andersherum angeschlossen: Pole getauscht', r.poles.get(t.P.lamp) === -1);
  t = build({ lamp: { kind: 'spule' }, sw: { on: false } }); r = C.analyze(t.parts, t.W);
  expect('Elektromagnet ohne Strom ist aus', r.poles.size === 0);
  const pts = WW.lab.layout(4, 30, 30, 90, 400, 300);
  expect('Ringmenü liegt im Bild', pts.every(([x, y]) => x >= 31 && y >= 31 && x <= 369 && y <= 269));
}

/* Zahlenwerkstatt: Rechnung (Bündeln, Tauschen, Grenzen) und Rätsel mit Musterlösung */
if (WW.stellen) {
  const X = WW.stellen, expect = (name, ok) => { if (!ok) problems.push('Zahlenwerkstatt: ' + name); };
  const st = (z, e) => ({ z, e });
  let s = st(0, 9);
  expect('Wert 10 · z + e', X.value(st(3, 4)) === 34);
  expect('9 Einer lassen sich nicht bündeln', !X.apply(s, 'bundle') && s.e === 9);
  X.apply(s, 'e'); X.apply(s, 'bundle');
  expect('10 Einer werden 1 Zehner', s.z === 1 && s.e === 0);
  expect('Zehner in 10 Einer tauschen', X.apply(s, 'unbundle') && s.z === 0 && s.e === 10);
  s = st(10, 0);
  expect('Mehr als 100 passt nicht', !X.apply(s, 'z') && !X.apply(s, 'e'));
  s = st(0, 0);
  expect('Nichts zum Wegnehmen', !X.apply(s, '-z') && !X.apply(s, '-e') && !X.apply(s, 'unbundle'));
  expect('Sätze für 0 bis 100', X.allSays().length === 101 && X.allSays()[100] === 'Auf der Tafel liegt <b>100</b>.');
  for (const def of X.LEVELS) {
    const name = def.id, start = def.start || { z: 0, e: 0 };
    expect(name + ': leere Tafel / Start löst es nicht', !def.check({ ...start }).done);
    const t = { ...start }, need = { z: 0, e: 0 };
    for (const a of def.solve) {
      expect(name + ': Handlung "' + a + '" geht', X.apply(t, a));
      if (a === 'z' || a === 'e') need[a]++;
    }
    expect(name + ': Musterlösung löst es', def.check(t).done);
    for (const k of ['z', 'e']) expect(name + ': Lösung nutzt nur erlaubte Teile (' + k + ')', need[k] <= (def.allowed[k] || 0));
    for (const k of Object.keys(def.allowed)) expect(name + ': allowed kennt ' + k, k === 'z' || k === 'e');
  }
}

/* Hebellabor: Hebelgesetz, Grenzen und Rätsel mit Musterlösung */
if (WW.lever) {
  const L = WW.lever, expect = (name, ok) => { if (!ok) problems.push('Hebellabor: ' + name); };
  let s = L.newState({ pivot: 0, items: [{ kind: 'w2', pos: -3, locked: true }] });
  expect('Links schwerer: Drehwirkung 6', L.sides(s).left === 6 && L.torque(s) === -6 && L.angle(s) < 0);
  expect('Gleiche Gewichte, gleicher Abstand: Gleichgewicht', L.add(s, 'w2', 3) && L.balanced(s) && L.angle(s) === 0);
  expect('Leichtes Gewicht muss weiter weg (4 kg · 2 = 2 kg · 4)', (() => { const t = L.newState({ items: [{ kind: 'stein', kg: 4, pos: -2, locked: true }] }); L.add(t, 'w2', 4); return L.balanced(t); })());
  expect('Drehpunkt verschieben ändert die Abstände', (() => { const t = L.newState({ items: [{ kind: 'w1', pos: -5 }, { kind: 'stein', kg: 4, pos: 5 }] }); L.movePivot(t, 1); L.movePivot(t, 1); L.movePivot(t, 1); return L.balanced(t) && t.pivot === 3; })());
  expect('Gewicht auf dem Drehpunkt dreht nichts', (() => { const t = L.newState({ items: [{ kind: 'w5', pos: 0 }] }); return L.torque(t) === 0; })());
  s = L.newState(null);
  for (let i = 0; i < 3; i++) L.add(s, 'w1', 2);
  expect('Höchstens drei Gewichte übereinander', !L.canAdd(s, 2) && !L.add(s, 'w1', 2));
  expect('Nicht über das Ende hinaus', !L.canAdd(s, 7) && !L.canAdd(s, -7) && !L.move(s, 0, 0 + 5));
  expect('Drehpunkt bleibt in den Grenzen', (() => { const t = L.newState(null); t.pivot = L.MAX_PIVOT; return !L.movePivot(t, 1) && L.movePivot(t, -1); })());
  expect('Feste Teile lassen sich nicht wegnehmen', (() => { const t = L.newState({ items: [{ kind: 'w1', pos: 1, locked: true }] }); return !L.remove(t, 0) && !L.move(t, 0, 1); })());
  for (const def of L.LEVELS) {
    const name = def.id;
    expect(name + ': Start allein löst es nicht', !def.check(L.newState(def.start)).done);
    const t = L.newState(def.start), need = {};
    for (const [a, x, y] of def.solve) {
      if (a === 'add') { expect(name + ': Gewicht ' + x + ' passt auf Rast ' + y, L.add(t, x, y)); need[x] = (need[x] || 0) + 1; }
      else { expect(name + ': Drehpunkt ' + x + ' erreichbar', Math.abs(x) <= L.MAX_PIVOT && (t.pivot = x) === x); expect(name + ': Drehpunkt ist frei', !!def.pivotFree); }
    }
    expect(name + ': Musterlösung löst es', def.check(t).done);
    for (const k of Object.keys(need)) expect(name + ': Lösung nutzt nur erlaubte Teile (' + k + ')', need[k] <= (def.allowed[k] || 0));
    for (const k of Object.keys(def.allowed)) expect(name + ': allowed kennt ' + k, L.ORDER.includes(k));
  }
}

/* Schattenlabor: Sonnenstand, Schatten und Rätsel mit Musterlösung */
if (WW.shadow) {
  const S = WW.shadow, expect = (name, ok) => { if (!ok) problems.push('Schattenlabor: ' + name); };
  const lens = []; for (let hr = S.H0; hr <= S.H1; hr++) lens.push(S.length('stab', hr));
  expect('Mittags ist der Schatten am kürzesten', lens.every((l, i) => l >= lens[5] - 1e-9 && (i === 5 || l > lens[5])));
  expect('Schatten morgens und abends gleich lang', Math.abs(S.length('baum', 9) - S.length('baum', 15)) < 1e-9);
  expect('Schatten fällt vormittags nach Westen, nachmittags nach Osten', S.tip('stab', 9)[0] < 0 && S.tip('stab', 15)[0] > 0 && S.dirName(12) === 'Norden');
  expect('Höherer Gegenstand, längerer Schatten', S.length('haus', 10) > S.length('baum', 10) && S.length('baum', 10) > S.length('stab', 10));
  expect('Stunden nur 7 bis 17', (() => { const t = S.newState(null); return !S.setHour(t, 6) && !S.setHour(t, 18) && !S.setHour(t, 9.5) && S.setHour(t, 17); })());
  expect('Zifferblatt: 12-Stunden-Zahlen', S.dialNumber(15) === 3 && S.dialNumber(12) === 12 && S.dialNumber(7) === 7);
  for (const def of S.LEVELS) {
    const name = def.id;
    expect(name + ': Start allein löst es nicht', !def.check(S.newState(def.start)).done);
    const t = S.newState(def.solve);
    expect(name + ': Musterlösung löst es', def.check(t).done);
    expect(name + ': Lösung nutzt einen erlaubten Gegenstand', def.allowed[def.solve.obj] > 0 && def.allowed[def.start.obj] > 0);
    expect(name + ': Stunde in den Grenzen', def.solve.hour >= S.H0 && def.solve.hour <= S.H1);
    for (const k of Object.keys(def.allowed)) expect(name + ': allowed kennt ' + k, S.ORDER.includes(k));
    if (def.flag) {
      /* Die Fahne darf nur von einer Lösung erreicht werden (Gegenstand + Stunde, die Spitze nah genug) */
      let n = 0;
      for (const obj of Object.keys(def.allowed)) for (let hr = S.H0; hr <= S.H1; hr++) if (def.check({ obj, hour: hr }).done) n++;
      expect(name + ': genau eine Lösung zur Fahne', n === 1);
    }
  }
}

/* Rätselmodus (js/lab.js): gemeinsame Regeln für alle Labore + der Baustein selbst */
if (WW.lab && WW.lab.riddles) {
  const expect = (name, ok) => { if (!ok) problems.push('Rätsel: ' + name); };
  /* Jedes Labor trägt seine Stufen hier ein: [Name, Stufen] */
  const labs = [['Lichtlabor', WW.puzzles && WW.puzzles.LEVELS], ['Stromlabor', WW.circuit && WW.circuit.LEVELS], ['Magnetlabor', WW.magnet && WW.magnet.LEVELS], ['Schwerkraftlabor', WW.motion && WW.motion.LEVELS], ['Pflanzenlabor', WW.plant && WW.plant.LEVELS], ['Mischlabor', WW.mixing && WW.mixing.LEVELS], ['Schwimmlabor', WW.buoyancy && WW.buoyancy.LEVELS], ['Zahlenwerkstatt', WW.stellen && WW.stellen.LEVELS], ['Hebellabor', WW.lever && WW.lever.LEVELS], ['Schattenlabor', WW.shadow && WW.shadow.LEVELS]].filter((l) => l[1]);
  for (const [lab, levels] of labs) {
    expect(lab + ': mindestens 4 Stufen', levels.length >= 4);
    expect(lab + ': Stufen-IDs sind einmalig', new Set(levels.map((l) => l.id)).size === levels.length);
    for (const l of levels) {
      expect(`${lab} ${l.id}: id, title, task, hint, allowed`, l.id && l.title && l.task && l.hint && l.allowed && typeof l.allowed === 'object');
      const texts = [l.title, l.task, l.hint, l.win, ...(l.texts || [])].filter(Boolean);
      expect(`${lab} ${l.id}: Texte sind Deutsch und ohne Rest`, texts.every((t) => !/undefined|\[object/.test(t)));
    }
  }
  /* Der Baustein mit einem Spielzeug-Labor, ohne Browser */
  const el = (tag, attrs = {}, ...kids) => {
    const e = { tag, hidden: !!attrs.hidden, textContent: '', innerHTML: '', onclick: attrs.onclick, kids, style: {}, toggles: {},
      classList: { toggle(c, on) { e.toggles[c] = on; }, add() {}, remove() {} } };
    return e;
  };
  const bench = el('div'), about = el('div');
  const levels = [
    { id: 'a', title: 'Eins', task: 'Aufgabe <b>eins</b>.', hint: 'Tipp eins.', allowed: { x: 1 } },
    { id: 'b', title: 'Zwei', task: 'Aufgabe zwei.', hint: 'Tipp zwei.', allowed: {}, win: 'Juhu!' },
  ];
  let ok = false, loaded = 0, freed = 0;
  const rd = WW.lab.riddles({
    h: el, id: 'test', levels, bench, about, refresh: () => rd.refresh(),
    load: () => { loaded++; return { built: true }; }, free: () => { freed++; },
    check: () => ({ done: ok, ok: 1, total: 2, note: 'Hinweis.' }),
  });
  expect('Baustein: anfangs frei, Teile unbegrenzt', rd.active === null && rd.limit('x') === null && !rd.full('x', 5));
  rd.modeBtn.onclick();
  expect('Baustein: Knopf startet erste Stufe', rd.active && rd.active.index === 0 && loaded === 1 && rd.active.built.built && rd.el.hidden === false && about.hidden === true);
  expect('Baustein: Inventar begrenzt', rd.limit('x') === 1 && rd.limit('y') === 0 && rd.full('x', 1) && !rd.full('x', 0));
  rd.judge();
  expect('Baustein: Fortschritt „Getroffen“', rd.el.kids[1].kids[2].innerHTML === 'Getroffen: <b>1</b> von <b>2</b>. Hinweis.' && !rd.active.won);
  ok = true; rd.judge();
  expect('Baustein: Erfolg wird gemerkt', rd.active.won && rd.solved.has('a') && rd.el.kids[1].kids[2].innerHTML === '⭐ Geschafft!' && bench.toggles.won === true);
  rd.start(1); ok = true; rd.judge();
  expect('Baustein: letzte Stufe, eigener Erfolgssatz', rd.active.last && rd.el.kids[1].kids[2].innerHTML.includes('alle'));
  rd.modeBtn.onclick();
  expect('Baustein: zurück zum freien Ausprobieren', rd.active === null && freed === 1 && about.hidden === false && rd.el.hidden === true);
  const texts = WW.lab.riddleTexts(levels, { maxTotal: 2 });
  expect('Baustein: Texte für die Vertonung', texts.includes('Rätsel 1: Eins') && texts.includes('Aufgabe <b>eins</b>. <i>Tipp:</i> Tipp eins.') && texts.includes('Getroffen: <b>1</b> von <b>2</b>.') && texts.includes('Juhu!'));
}

/* Stromlabor-Rätsel: Musterlösung löst, leeres Brett nicht, Fehlversuche nicht */
if (WW.circuit && WW.circuit.LEVELS) {
  const C = WW.circuit, expect = (name, ok) => { if (!ok) problems.push('Stromlabor-Rätsel: ' + name); };
  for (const [W, H] of [[700, 480], [1000, 600], [1400, 800]]) {
    for (const def of C.LEVELS) {
      const name = `${def.id} (${W}×${H})`;
      const state = () => {
        const b = def.make(W, H);
        return { b, parts: b.parts.slice(), wires: b.wires.slice() };
      };
      const judge = (st) => {
        const res = C.analyze(st.parts, st.wires);
        return def.check({ parts: st.parts, res, main: C.main(res) });
      };
      const st = state();
      expect(name + ': leeres Brett löst es nicht', !judge(st).done);
      const s = state(), sol = s.b.solve();
      s.parts.push(...sol.parts); s.wires.push(...sol.wires);
      expect(name + ': Musterlösung löst es', judge(s).done);
      expect(name + ': Teile liegen im Bild', s.parts.every((p) => p.x > 60 && p.x < W - 60 && p.y > 50 && p.y < H - 50));
      expect(name + ': feste Teile liegen im Bild', st.b.parts.every((p) => p.x > 60 && p.x < W - 60 && p.y > 50 && p.y < H - 50));
      for (const t of def.texts || []) expect(name + ': Hinweistext ohne Rest', !/undefined|\[object/.test(t));
      for (const p of sol.parts) expect(name + ': Lösung nutzt nur erlaubte Teile (' + p.kind + ')', (def.allowed[p.kind] || 0) >= sol.parts.filter((q) => q.kind === p.kind).length);
    }
  }
  /* Falsche Wege */
  {
    const lvl = (id) => C.LEVELS.find((l) => l.id === id), [lv3, lv4] = [lvl('leiter'), lvl('hell')];
    expect('mindestens 15 Stufen', C.LEVELS.length >= 15);
    const gummi = (() => {
      const b = lv3.make(700, 480), [bat, lamp] = b.parts, g = { kind: 'gummi', x: 350, y: 130, rot: 0 };
      const parts = [...b.parts, g], wires = [...b.wires, { a: [lamp, 1], b: [g, 1] }, { a: [g, 0], b: [bat, 0] }];
      const res = C.analyze(parts, wires);
      return lv3.check({ parts, res, main: C.main(res) });
    })();
    expect('Radiergummi löst „Leiter oder Nichtleiter“ nicht', !gummi.done);
    const gegen = (() => {
      const b = lv4.make(700, 480), [bat, lamp] = b.parts, b2 = { kind: 'batterie', x: 350, y: 130, rot: 0 };
      const parts = [...b.parts, b2], wires = [{ a: [bat, 1], b: [lamp, 0] }, { a: [lamp, 1], b: [b2, 1] }, { a: [b2, 0], b: [bat, 0] }];
      const res = C.analyze(parts, wires);
      return lv4.check({ parts, res, main: C.main(res) });
    })();
    expect('Batterien gegeneinander lösen „Heller leuchten“ nicht', !gegen.done);
    const direkt = (() => {
      const lv = lvl('schalter'), b = lv.make(700, 480), [bat, sw, lamp] = b.parts;
      sw.on = true;
      const wires = [{ a: [bat, 1], b: [lamp, 0] }, { a: [lamp, 1], b: [bat, 0] }];
      const res = C.analyze(b.parts, wires);
      return lv.check({ parts: b.parts, res, main: C.main(res) });
    })();
    expect('Kreis ohne Schalter löst „Der Schalter“ nicht (mit Hinweis)', !direkt.done && !!direkt.note);
    /* Neue Stufen: typische Fehlversuche lösen sie nicht */
    const tryIt = (id, extra, wiring) => {
      const lv = lvl(id), b = lv.make(700, 480), more = (extra || []).map((k) => ({ kind: k, x: 350, y: 130, rot: 0, on: true }));
      const parts = [...b.parts, ...more], wires = [...b.wires, ...wiring(b.parts, more)];
      const res = C.analyze(parts, wires);
      return lv.check({ parts, res, main: C.main(res) });
    };
    const ring = (list) => list.map(([p, e = 0], i) => { const [q, qe = 0] = list[(i + 1) % list.length]; return { a: [p, 1 - e], b: [q, qe] }; });
    expect('„Die Metallkette“: nur Büroklammer reicht nicht', !tryIt('kette', ['klammer'], ([bat, lamp], [k]) => ring([[bat], [lamp], [k]]).slice(1)).done);
    expect('„Die Metallkette“: Holz sperrt den Kreis', !tryIt('kette', ['holz', 'muenze'], ([bat, lamp], [h, m]) => [{ a: [lamp, 1], b: [h, 1] }, { a: [h, 0], b: [m, 1] }, { a: [m, 0], b: [bat, 0] }]).done);
    expect('„Nordpol links“: Nordpol rechts löst es nicht', !tryIt('pole', [], ([bat, coil]) => ring([[bat], [coil]])).done);
    expect('„Hell mit Schalter“: ohne zweite Batterie nicht', !tryIt('hellschalter', [], ([bat, sw, lamp]) => { sw.on = true; return ring([[bat], [sw], [lamp]]); }).done);
    expect('„Zwei Lampen“: mit einer Batterie nicht', !tryIt('zweilampen', [], ([bat, a, b]) => [{ a: [b, 1], b: [bat, 0] }]).done);
    expect('„Zwei Schalter“: nur ein Schalter im Kreis löst es nicht', !tryIt('zweischalter', [], ([bat, s1, s2, lamp]) => { s1.on = true; return ring([[bat], [s1], [lamp]]); }).done);
    expect('„Magnet zum Ausschalten“: Nordpol rechts löst es nicht', !tryIt('magnetschalter', [], ([bat, sw, coil]) => { sw.on = true; return ring([[bat], [sw], [coil]]); }).done);
    expect('„Magnet zum Ausschalten“: ohne Schalter löst es nicht', !tryIt('magnetschalter', [], ([bat, sw, coil]) => ring([[bat], [coil, 1]])).done);
    expect('„Drei Verbraucher“: mit zwei Batterien nicht', !tryIt('drei', ['batterie'], ([bat, lamp, fan, coil], [b1]) => ring([[bat], [lamp], [fan], [coil], [b1]])).done);
    expect('„Das große Kraftwerk“: Nordpol rechts löst es nicht', !tryIt('alles', ['batterie', 'batterie'], ([bat, sw, lamp, fan, coil], [b1, b2]) => { sw.on = true; return ring([[bat], [sw], [lamp], [fan], [coil], [b1], [b2]]); }).done);
  }
}

/* Magnetlabor-Rätsel: Musterlösung löst, leeres Brett nicht, Fehlversuche nicht */
if (WW.magnet && WW.magnet.LEVELS) {
  const M = WW.magnet, expect = (name, ok) => { if (!ok) problems.push('Magnetlabor-Rätsel: ' + name); };
  /* Aufbau + Teile simulieren; prüft nach jeder Sekunde und bei latch schon zwischendurch */
  const play = (def, W, H, extra, secs = 4) => {
    const b = def.make(W, H);
    b.parts.forEach((p) => { p.locked = true; });
    const sol = extra ? b.solve() : { parts: [] };
    const objs = [...b.parts, ...(extra ? sol.parts : [])];
    let contacts = [], done = false;
    for (let t = 0; t < secs; t += 1 / 120) {
      contacts = M.step(objs, 1 / 120, null, [40, 40, W - 40, H - 40]);
      if (def.latch && def.check({ objs }).done) done = true;
    }
    return { objs, done: done || def.check({ objs }).done, b };
  };
  for (const [W, H] of [[700, 480], [1000, 600], [1400, 800]]) {
    for (const def of M.LEVELS) {
      const name = `${def.id} (${W}×${H})`;
      expect(name + ': leeres Brett löst es nicht', !play(def, W, H, false).done);
      const s = play(def, W, H, true);
      expect(name + ': Musterlösung löst es', s.done);
      expect(name + ': Teile liegen im Bild', s.objs.every((p) => p.x > 50 && p.x < W - 50 && p.y > 50 && p.y < H - 50));
      const sol = def.make(W, H).solve();
      for (const p of sol.parts) expect(name + ': Lösung nutzt nur erlaubte Teile (' + p.kind + ')', (def.allowed[p.kind] || 0) >= sol.parts.filter((q) => q.kind === p.kind).length);
      expect(name + ': feste Teile bleiben liegen', s.objs.filter((o) => o.locked).every((o, i) => { const q = def.make(W, H).parts[i]; return Math.abs(o.x - q.x) < 1e-6 && Math.abs(o.y - q.y) < 1e-6; }));
    }
  }
  /* Falsche Wege */
  {
    const lv = (id) => M.LEVELS.find((l) => l.id === id), W = 700, H = 480;
    const wrong = (id, build) => {
      const def = lv(id), b = def.make(W, H);
      b.parts.forEach((p) => { p.locked = true; });
      const objs = [...b.parts, ...build(b.parts)];
      let contacts = [], done = false;
      for (let t = 0; t < 4; t += 1 / 120) { contacts = M.step(objs, 1 / 120, null, [40, 40, W - 40, H - 40]); if (def.latch && def.check({ objs }).done) done = true; }
      return done || def.check({ objs }).done;
    };
    const mk = (kind, x, y, extra) => ({ kind, x, y, angle: 0, vx: 0, vy: 0, on: true, turns: 2, flip: false, ...extra });
    expect('Kupfer und Gummi lösen „Was zieht der Magnet an?“ nicht', !wrong('eisen', ([m]) => [mk('kupfer', m.x + 90, m.y), mk('gummi', m.x - 90, m.y)]));
    expect('Klammer am Magneten ohne Holz löst „Durch das Holz“ nicht', !wrong('holz', ([m]) => [mk('klammer', m.x + 80, m.y), mk('holz', m.x + 70, m.y - 120)]));
    expect('Anziehende Pole lösen „Magnete stoßen sich ab“ nicht', !wrong('abstossen', ([m]) => [mk('stabmagnet', m.x + 190, m.y)]));
    expect('Magnet unter dem Kompass (Nordpol nach oben) löst „Nadel nach unten“ nicht', !wrong('kompass', ([c]) => [mk('stabmagnet', c.x, c.y + 130, { angle: -Math.PI / 2 })]));
    expect('Ausgeschalteter Elektromagnet löst „Strom macht Magnet“ nicht', !wrong('elektro', ([c]) => [mk('klammer', c.x + 95, c.y), mk('klammer', c.x - 95, c.y)]));
    expect('Ausgeschaltet löst „Plus und Minus tauschen“ nicht', !wrong('umpolen', ([coil]) => { coil.on = false; return []; }));
    expect('Anziehende Pole: zwei Magnete mit gleichen Polen lösen „Magnete ziehen sich an“ nicht', !wrong('anziehen', ([m]) => [mk('stabmagnet', m.x + 126, m.y, { angle: Math.PI })]));
    expect('Kompass am Nordpol löst „Wo liegt der Südpol?“ nicht', !wrong('suedpol', ([m]) => { const n = WW.magnet.poles(m).find((p) => p[2] > 0), d = Math.hypot(n[0] - m.x, n[1] - m.y); return [mk('kompass', n[0] + (n[0] - m.x) / d * 78, n[1] + (n[1] - m.y) / d * 78)]; }));
    expect('Klammer am Magneten statt am Nagel löst „Nagel wird zum Magneten“ nicht', !wrong('bruecke', ([m]) => [mk('nagel', m.x + 100, m.y), mk('klammer', m.x, m.y - 80)]));
    expect('Schwacher Elektromagnet löst „Viele Windungen“ nicht', !wrong('staerker', ([c]) => [mk('klammer', c.x + 95, c.y), mk('klammer', c.x - 95, c.y), mk('klammer', c.x + 30, c.y - 25)]));
    expect('Ein Klotz löst „Zwei Klötze dazwischen“ nicht', !wrong('holz2', ([m]) => [mk('holz', m.x + 91, m.y), mk('klammer', m.x + 62 + 58 + 24, m.y)]));
    expect('Kette ohne zweiten Nagel löst „Eine Kette aus Eisen“ nicht', !wrong('kette', ([m]) => [mk('nagel', m.x + 100, m.y), mk('klammer', m.x + 100 + 38 + 24, m.y)]));
    expect('Nicht umgepolt löst „Strom stößt den Magneten ab“ nicht', !wrong('abstoss-strom', () => []));
    expect('Nagel weit weg vom Hufeisen löst „Nagel zwischen den Polen“ nicht', !wrong('huf', ([m]) => [mk('nagel', m.x + 250, m.y - 150)]));
    expect('Magnet über beiden Kompassen (Nordpol links) löst „Zwei Nadeln nach links“ nicht', !wrong('zwei-kompasse', ([c]) => [mk('stabmagnet', c.x, c.y + 152, { angle: Math.PI })]));
  }
}

/* Magnetlabor: Feld, Anziehen, Abstoßen, Kompass, Elektromagnet */
if (WW.magnet) {
  const M = WW.magnet, expect = (name, ok) => { if (!ok) problems.push('Magnetlabor: ' + name); };
  const area = [0, 0, 2000, 2000];
  const run = (objs, secs = 3) => { let c = []; for (let t = 0; t < secs; t += 1 / 120) c = M.step(objs, 1 / 120, null, area); return c; };
  const bar = (x, angle = 0) => ({ kind: 'stabmagnet', x, y: 500, angle });
  /* Nordpol rechts: über der Mitte zeigt das Feld vom Nordpol zum Südpol, also nach links */
  let b = M.field([bar(500)], [500, 380]);
  expect('Feld läuft außen vom Nordpol zum Südpol', b[0] < 0 && Math.abs(b[1]) < 1e-9);
  /* Kompass rechts vom Nordpol zeigt vom Magneten weg */
  let c = { kind: 'kompass', x: 680, y: 500 };
  run([bar(500), c]);
  expect('Kompass zeigt vom Nordpol weg', c.needle > -0.6 && c.needle < 0.1);
  c = { kind: 'kompass', x: 500, y: 500 };
  run([c]);
  expect('Kompass ohne Magnet zeigt nach Norden (oben)', Math.abs(c.needle + Math.PI / 2) < 0.05);
  /* Nordpol vor Südpol: ziehen sich an und berühren sich */
  let m1 = bar(500), m2 = bar(700), con = run([m1, m2]);
  expect('verschiedene Pole ziehen sich an', con.length === 1 && Math.abs(m2.x - m1.x - 124) < 1);
  m1 = bar(500); m2 = bar(700, Math.PI); run([m1, m2]);
  expect('gleiche Pole stoßen sich ab', m2.x - m1.x > 260);
  m1 = bar(500); m2 = bar(1000); run([m1, m2]);
  expect('weit entfernte Magnete bleiben liegen', m1.x === 500 && m2.x === 1000);
  /* Eisen wird angezogen, Kupfer, Gummi und Holz nicht */
  for (const kind of ['klammer', 'nagel', 'kupfer', 'gummi', 'holz']) {
    const m = bar(500), o = { kind, x: 640, y: 500, angle: 0 }, con2 = run([m, o]);
    const iron = !!M.KINDS[kind].iron;
    expect(kind + (iron ? ' wird angezogen' : ' bleibt liegen'), iron ? con2.length === 1 : o.x === 640 && m.x === 500);
  }
  const far = { kind: 'klammer', x: 800, y: 500, angle: 0 };
  run([bar(500), far]);
  expect('Büroklammer weit weg bleibt liegen', far.x === 800);
  /* Elektromagnet: nur mit Strom ein Magnet, Umpolen tauscht die Pole */
  const coil = (o) => ({ kind: 'elektromagnet', x: 500, y: 500, angle: 0, turns: 2, ...o });
  expect('Elektromagnet aus hat kein Feld', M.field([coil({ on: false })], [500, 380])[0] === 0);
  const fOn = M.field([coil({ on: true })], [500, 380]), fFlip = M.field([coil({ on: true, flip: true })], [500, 380]);
  expect('Elektromagnet an hat ein Feld, Umpolen dreht es um', fOn[0] < 0 && fFlip[0] > 0);
  const weak = M.field([coil({ on: true, turns: 1 })], [500, 380])[0], strong = M.field([coil({ on: true, turns: 3 })], [500, 380])[0];
  expect('mehr Windungen: stärker', Math.abs(strong) > Math.abs(weak));
  const n = { kind: 'nagel', x: 640, y: 500, angle: 0 };
  expect('Elektromagnet an zieht Eisennagel an', run([coil({ on: true }), n]).length === 1);
  const n2 = { kind: 'nagel', x: 640, y: 500, angle: 0 };
  expect('Elektromagnet aus zieht nichts an', run([coil({ on: false }), n2]).length === 0 && n2.x === 640);
  /* Feldlinien enden am Südpol */
  const L = M.lines([bar(500)], [0, 0, 1000, 1000]);
  expect('Feldlinien laufen zum Südpol', L.length > 6 && L.filter((l) => l.end === 'sued' || l.end === 'magnet').length >= L.length / 2 && L.every((l) => l.pts.every((p) => p.every(Number.isFinite))));
}

/* Pflanzenlabor: Wächst die Pflanze, oder verkümmert sie? */
if (WW.plant) {
  const P = WW.plant, expect = (name, ok) => { if (!ok) problems.push('Pflanzenlabor: ' + name); };
  const base = { seed: 'bohne', soil: 'erde', light: 1, water: 1, temp: 20 };
  const at = (c, d) => P.simulate({ ...base, ...c }, d);
  const best = at({}, 30);
  expect('beste Bedingungen: blüht, gesund', best.stage === 'bluete' && best.health > 0.95 && best.flower > 0.8);
  expect('Wachstum nimmt mit der Zeit zu', [0, 5, 10, 15, 20].every((d, i, a) => !i || at({}, d).m >= at({}, a[i - 1]).m) && at({}, 0).stage === 'samen');
  expect('Dunkel: langer blasser Trieb, dann verkümmert', at({ light: 0 }, 8).etio && at({ light: 0 }, 8).stage === 'dunkel' && at({ light: 0 }, 30).dead && at({ light: 0 }, 30).m < 0.1);
  expect('Wenig Licht wächst langsamer', at({ light: 0.3 }, 20).m < best.m * 0.6 && !at({ light: 0.3 }, 30).dead);
  expect('Ohne Gießen: keimt kurz, dann vertrocknet', at({ water: 0 }, 30).dead && P.reason(at({ water: 0 }, 30), { ...base, water: 0 }) === 'trocken');
  expect('Zu viel Wasser schadet', at({ water: 2.5 }, 30).health < 0.6 && P.reason(at({ water: 2.5 }, 30), { ...base, water: 2.5 }) === 'nass');
  expect('Kälte: Samen keimt nicht', !at({ temp: 3 }, 30).germinated && P.reason(at({ temp: 3 }, 30), { ...base, temp: 3 }) === 'samenKalt');
  expect('Hitze: Samen keimt kaum', !at({ temp: 40 }, 15).germinated);
  expect('Sand wächst schlechter, Sand mit mehr Wasser besser', at({ soil: 'sand' }, 24).m < at({}, 24).m && at({ soil: 'sand', water: 1.6 }, 24).m > at({ soil: 'sand' }, 24).m);
  expect('Kresse ist schneller, Sonnenblume langsamer', at({ seed: 'kresse' }, 12).m > at({}, 12).m && at({ seed: 'sonnenblume' }, 12).m < at({}, 12).m);
  expect('Leerer Topf bleibt leer', at({ seed: null }, 30).stage === 'leer');
  expect('Alle Zahlen gültig', [0, 7, 30].every((d) => ['m', 'health', 'f', 'stretch', 'reserve'].every((k) => Number.isFinite(at({ temp: 28, light: 0.5 }, d)[k]))));
}

/* Pflanzenlabor-Rätsel: Musterlösung löst, Aufbau allein nicht, Fehlversuche nicht */
if (WW.plant && WW.plant.LEVELS) {
  const P = WW.plant, expect = (name, ok) => { if (!ok) problems.push('Pflanzenlabor-Rätsel: ' + name); };
  const judge = (def, st) => def.goal(P.simulate(P.cond(st), def.day));
  const fix = (def, parts, extra = {}) => { const b = def.make(); return { seed: b.seed, soil: b.soil, ...extra, parts: { ...b.parts, ...parts } }; };
  const L = Object.fromEntries(P.LEVELS.map((d) => [d.id, d]));
  for (const def of P.LEVELS) {
    const b = def.make(), sol = b.solve();
    expect(def.id + ': Aufbau allein löst es nicht', !judge(def, { seed: b.seed, soil: b.soil, parts: b.parts }));
    expect(def.id + ': Musterlösung löst es', judge(def, sol));
    expect(def.id + ': Texte für Hinweis vorhanden', def.texts && def.texts.length >= 1 && def.day > 0 && def.day <= P.DAYS);
    /* Die Lösung nutzt nur Erlaubtes oder Feste */
    for (const k of Object.keys(sol.parts)) expect(def.id + ': Lösung nutzt nur erlaubte Teile (' + k + ')', b.fixed.includes(k) || b.parts[k] || (def.allowed[k] || 0) > 0);
    if (sol.soil !== b.soil) expect(def.id + ': Erde der Lösung erlaubt', def.allowed[sol.soil] > 0);
    expect(def.id + ': feste Teile liegen im Aufbau', b.fixed.every((k) => k in b.parts));
  }
  expect('Licht: Lampe allein reicht nicht, Sonne schon', !judge(L.licht, fix(L.licht, { lampe: 'hell' })) && judge(L.licht, fix(L.licht, { sonne: 'hell' })) && !judge(L.licht, fix(L.licht, { sonne: 'schattig' })));
  expect('Wasser: wenig und viel reichen nicht', !judge(L.wasser, fix(L.wasser, { kanne: 'wenig' })) && !judge(L.wasser, fix(L.wasser, { kanne: 'viel' })) && judge(L.wasser, fix(L.wasser, { kanne: 'genug' })));
  expect('Wärme: Heizung und Eis reichen nicht, nichts schon', !judge(L.waerme, fix(L.waerme, { heizung: 'warm', eis: undefined })) && !judge(L.waerme, fix(L.waerme, { heizung: 'heiss', eis: undefined })) && !judge(L.waerme, fix(L.waerme, { eis: 'kuehl' })));
  expect('Erde: Lehm und Sand reichen nicht', !judge(L.erde, fix(L.erde, {}, { soil: 'lehm' })) && !judge(L.erde, fix(L.erde, {}, { soil: 'sand' })));
  expect('Dunkel: Kiste nötig, Tod zählt nicht', !judge(L.dunkel, fix(L.dunkel, {})) && !P.simulate(P.cond(fix(L.dunkel, { kiste: 'an' })), 12).etio === false);
  expect('Profi: ein Fehler genügt nicht', ['sonne', 'kanne', 'eis'].every((k) => {
    const st = L.profi.make().solve(); st.parts = { ...st.parts }; if (k === 'sonne') st.parts.sonne = 'schattig'; if (k === 'kanne') st.parts.kanne = 'wenig'; if (k === 'eis') st.parts.heizung = 'warm';
    return !judge(L.profi, st);
  }) && !judge(L.profi, { ...L.profi.make().solve(), soil: 'lehm' }));
  /* neue Stufen: Musterlösung löst (oben), Fehlversuche nicht, leeres Brett nicht */
  expect('Stufenzahl mindestens 15', P.LEVELS.length >= 15 && new Set(P.LEVELS.map((d) => d.id)).size === P.LEVELS.length);
  expect('Durst: wenig Wasser reicht nicht', !judge(L.durst, fix(L.durst, { kanne: 'wenig' })) && !judge(L.durst, fix(L.durst, { kanne: 'viel' })));
  expect('Schatten: schwache Lampe reicht nicht', !judge(L.schatten, fix(L.schatten, { lampe: 'schwach' })) && judge(L.schatten, fix(L.schatten, { lampe: 'hell' })));
  expect('Faul: viel Wasser im Lehm keimt nicht, wenig schon', !judge(L.faul, fix(L.faul, { kanne: 'viel' })) && judge(L.faul, fix(L.faul, { kanne: 'wenig' })));
  expect('Heiß: nur eins richten reicht nicht, Heizung warm auch nicht', !judge(L.heiss, fix(L.heiss, { heizung: undefined })) && !judge(L.heiss, fix(L.heiss, { kanne: 'genug' })) && !judge(L.heiss, fix(L.heiss, { kanne: 'genug', heizung: 'warm' })) && judge(L.heiss, fix(L.heiss, { kanne: 'genug', heizung: undefined })));
  expect('Sand: ohne und mit viel Dünger nicht, mit wenig schon', !judge(L.sand, fix(L.sand, {})) && !judge(L.sand, fix(L.sand, { duenger: 'viel' })) && judge(L.sand, fix(L.sand, { duenger: 'wenig' })));
  expect('Riesenbohne: viel und kein Dünger reichen nicht', !judge(L.zuviel, fix(L.zuviel, { duenger: undefined })) && !judge(L.zuviel, fix(L.zuviel, {})));
  expect('Schreibtisch: nur Lampe, schwache Lampe oder viel Dünger nicht', !judge(L.schreibtisch, fix(L.schreibtisch, { lampe: 'hell' })) && !judge(L.schreibtisch, fix(L.schreibtisch, { lampe: 'schwach', duenger: 'wenig' })) && !judge(L.schreibtisch, fix(L.schreibtisch, { lampe: 'hell', duenger: 'viel' })));
  const kr = L.kresse.make().solve(), wl = L.wettlauf.make().solve();
  expect('Kresse: jeder einzelne Fehler genügt, um zu scheitern', [{ duenger: undefined }, { kanne: 'wenig' }, { sonne: undefined }, { duenger: 'viel' }].every((p) => !judge(L.kresse, { ...kr, parts: { ...kr.parts, ...p } })) && !judge(L.kresse, { ...kr, soil: 'lehm' }) && !judge(L.kresse, { ...kr, soil: 'sand' }));
  expect('Wettlauf: jeder einzelne Fehler genügt, um zu scheitern', [{ duenger: undefined }, { kanne: 'viel' }, { kanne: 'wenig' }, { sonne: 'schattig' }, { heizung: 'warm' }, { duenger: 'viel' }].every((p) => !judge(L.wettlauf, { ...wl, parts: { ...wl.parts, ...p } })) && !judge(L.wettlauf, { ...wl, soil: 'lehm' }) && !judge(L.wettlauf, { ...wl, soil: 'sand' }));
  expect('Dünger: wenig hilft, viel verbrennt', P.simulate(P.cond({ seed: 'bohne', soil: 'erde', parts: { sonne: 'hell', kanne: 'genug', duenger: 'wenig' } }), 14).m > P.simulate(P.cond({ seed: 'bohne', soil: 'erde', parts: { sonne: 'hell', kanne: 'genug' } }), 14).m
    && P.reason(P.simulate(P.cond({ seed: 'bohne', soil: 'erde', parts: { sonne: 'hell', kanne: 'genug', duenger: 'viel' } }), 14), P.cond({ seed: 'bohne', soil: 'erde', parts: { sonne: 'hell', kanne: 'genug', duenger: 'viel' } })) === 'duengerViel');
}

/* Schwimmlabor: Was schwimmt, schwebt oder sinkt? Steigt der Pegel? */
if (WW.buoyancy) {
  const B = WW.buoyancy, expect = (name, ok) => { if (!ok) problems.push('Schwimmlabor: ' + name); };
  const settle = (kind, fluid, o = {}) => {
    const tank = { left: 0, right: 360, top: 0, bottom: 320, width: 360, fill: 176, fluid };
    const thing = { kind, x: 180, y: 60, vy: 0, tank: true, fill: 'leer', ...o };
    for (let i = 0; i < 120 * 12; i++) B.step(tank, 400, [thing], 1 / 120, null);
    const level = B.level(tank, [thing]), k = B.KINDS[kind];
    return { thing, level, tank, k, under: B.submerged(thing, level) / k.area, rise: tank.bottom - tank.fill - level };
  };
  let r = settle('holz', 'wasser');
  expect('Holz taucht zur Hälfte ein', Math.abs(r.under - 0.5) < 0.02 && r.thing.y + r.k.h / 2 < r.tank.bottom - 1);
  expect('Pegel steigt um verdrängte Fläche durch Breite', Math.abs(r.rise - r.under * r.k.area / r.tank.width) < 0.5 && r.rise > 3);
  r = settle('kork', 'wasser');
  expect('Korken schwimmt hoch oben', Math.abs(r.under - 0.24) < 0.02);
  r = settle('stein', 'salzwasser');
  expect('Stein liegt am Boden', Math.abs(r.thing.y + r.k.h / 2 - r.tank.bottom) < 0.01 && r.under === 1);
  expect('Ei sinkt in Wasser, schwimmt in Salzwasser', B.verdict({ kind: 'ei' }, 'wasser') === 'sinkt' && B.verdict({ kind: 'ei' }, 'salzwasser') === 'schwimmt');
  r = settle('ei', 'salzwasser');
  expect('Ei taucht in Salzwasser zu 9 Zehnteln ein', Math.abs(r.under - 0.9) < 0.02);
  expect('Knete: Kugel sinkt, Boot schwimmt, gleiche Masse', B.verdict({ kind: 'knetkugel' }, 'wasser') === 'sinkt' && B.verdict({ kind: 'knetboot' }, 'oel') === 'schwimmt'
    && Math.abs(B.density({ kind: 'knetboot' }) * B.KINDS.knetboot.area - B.density({ kind: 'knetkugel' }) * B.KINDS.knetkugel.area) < 1e-6);
  expect('U-Boot: Luft schwimmt, halb schwebt, voll sinkt', ['leer', 'halb', 'voll'].map((fill) => B.verdict({ kind: 'uboot', fill }, 'wasser')).join() === 'schwimmt,schwebt,sinkt');
  r = settle('uboot', 'wasser', { fill: 'halb', y: 200 });
  expect('schwebendes U-Boot bleibt unter Wasser stehen', r.under === 1 && Math.abs(r.thing.vy) < 0.5 && r.thing.y + r.k.h / 2 < r.tank.bottom - 1);
  r = settle('apfel', 'oel');
  const w = settle('apfel', 'wasser');
  expect('Apfel taucht in Öl tiefer ein als in Wasser', r.under > w.under + 0.05 && r.under < 1);
}

/* Schwimmlabor-Rätsel: Musterlösung löst, der Anfangsaufbau nicht, Fehlversuche nicht */
if (WW.buoyancy && WW.buoyancy.LEVELS) {
  const B = WW.buoyancy, expect = (name, ok) => { if (!ok) problems.push('Schwimmlabor-Rätsel: ' + name); };
  const setup = (def) => {
    const m = def.make();
    const tank = { left: 0, right: 360, top: 0, bottom: 320, width: 360, fill: 176, fluid: m.fluid };
    const items = m.items.map((i, n) => ({ kind: i.kind, x: i.side === 'l' ? -60 - n * 60 : 420 + n * 60, y: 380, vy: 0, tank: false, fill: 'leer', fixed: true }));
    return { tank, items };
  };
  const run = (st) => { for (let i = 0; i < 120 * 8; i++) B.step(st.tank, 400, st.items, 1 / 120, null); return st; };
  const judge = (def, st) => def.check({ items: st.items, tank: st.tank, held: null });
  const tankX = () => 300;
  for (const def of B.LEVELS) {
    expect(def.id + ': Anfang löst es nicht', !judge(def, run(setup(def))).done);
    const st = setup(def);
    def.solve(st.items, st.tank);
    expect(def.id + ': Musterlösung löst es', judge(def, run(st)).done);
  }
  /* Falsche Wege */
  {
    const L = Object.fromEntries(B.LEVELS.map((l) => [l.id, l]));
    const sort = L.sortieren, ei = L.ei, knete = L.knete, salz = L.salz, boot = L.schweben;
    expect('mindestens 15 Stufen', B.LEVELS.length >= 15);
    const into = (st, kind, x, y) => { const o = st.items.find((q) => q.kind === kind); o.tank = true; o.x = x; o.y = y; o.vy = 0; return o; };
    let st0 = setup(L.oel); L.oel.solve(st0.items, st0.tank); st0.tank.fluid = 'wasser'; run(st0);
    expect('Sortieren in Wasser löst „Im Öl“ nicht (mit Hinweis)', !judge(L.oel, st0).done && !!judge(L.oel, st0).note);
    st0 = setup(L.tiefer); into(st0, 'apfel', 180, 40); run(st0);
    expect('Apfel im Wasser löst „tiefer“ nicht (mit Hinweis)', !judge(L.tiefer, st0).done && !!judge(L.tiefer, st0).note);
    st0 = setup(L.eisoel); into(st0, 'eis', 180, 40); run(st0);
    expect('Eis im Wasser löst „schwebt“ nicht (mit Hinweis)', !judge(L.eisoel, st0).done && !!judge(L.eisoel, st0).note);
    st0 = setup(L.eischweben); into(st0, 'ei', 180, 40); st0.tank.fluid = 'salzwasser'; run(st0);
    expect('Ei in Salzwasser löst „schwebt“ nicht', !judge(L.eischweben, st0).done && !!judge(L.eischweben, st0).note);
    st0 = setup(L.eischweben); L.eischweben.solve(st0.items, st0.tank); st0.items[0].y = 300; run(st0);
    expect('Ei am Boden löst „schwebt“ nicht', !judge(L.eischweben, st0).done);
    st0 = setup(L.pegel); for (const k of ['stein', 'holz']) into(st0, k, k === 'stein' ? 120 : 250, 40); run(st0);
    expect('Stein und Holz lösen „Pegel“ nicht (mit Hinweis)', !judge(L.pegel, st0).done && !!judge(L.pegel, st0).note);
    st0 = setup(L.pegel); for (const k of ['stein', 'eisen', 'holz']) into(st0, k, k === 'stein' ? 90 : k === 'eisen' ? 190 : 280, 40); run(st0);
    expect('Alle drei lösen „Pegel“ nicht (zu hoch)', !judge(L.pegel, st0).done);
    st0 = setup(L.pegelknete); into(st0, 'knetkugel', 180, 40); run(st0);
    expect('Knetkugel löst „Pegel mit Knete“ nicht', !judge(L.pegelknete, st0).done && !!judge(L.pegelknete, st0).note);
    st0 = setup(L.eisberg); into(st0, 'eis', 180, 40); run(st0);
    expect('Eis im Wasser löst „Eisberg“ nicht (mit Hinweis)', !judge(L.eisberg, st0).done && !!judge(L.eisberg, st0).note);
    st0 = setup(L.schichten); L.schichten.solve(st0.items, st0.tank); st0.tank.fluid = 'wasser'; run(st0);
    expect('Drei Schichten in Wasser löst es nicht', !judge(L.schichten, st0).done);
    st0 = setup(L.schichten); L.schichten.solve(st0.items, st0.tank); st0.items.find((o) => o.kind === 'eisen').tank = false; run(st0);
    expect('Drei Schichten ohne Eisen löst es nicht (mit Hinweis)', !judge(L.schichten, st0).done && !!judge(L.schichten, st0).note);
    st0 = setup(L.taucher); L.taucher.solve(st0.items, st0.tank); const eisenT = st0.items.find((o) => o.kind === 'eisen'), steinT = st0.items.find((o) => o.kind === 'stein');
    eisenT.tank = false; steinT.tank = true; steinT.x = tankX(st0); steinT.y = 40; run(st0);
    expect('Taucher mit Stein statt Eisen löst es nicht (Pegel zu hoch)', !judge(L.taucher, st0).done && !!judge(L.taucher, st0).note);
    st0 = setup(L.finale); L.finale.solve(st0.items, st0.tank); const fe = st0.items.find((o) => o.kind === 'eisen'); fe.tank = true; fe.x = 300; fe.y = 40; run(st0);
    expect('Finale mit Eisen löst es nicht (Pegel zu hoch)', !judge(L.finale, st0).done);
    st0 = setup(L.finale); L.finale.solve(st0.items, st0.tank); st0.items.find((o) => o.kind === 'knetboot').kind = 'knetkugel'; run(st0);
    expect('Finale mit Knetkugel löst es nicht', !judge(L.finale, st0).done);
    let st = setup(sort);
    st.items.forEach((o, i) => { o.tank = true; o.x = 60 + i * 80; o.y = 40; });
    expect('Alles ins Becken löst „Schwimmt oder sinkt?“ nicht', !judge(sort, run(st)).done);
    st = setup(ei); st.items[0].tank = true; st.items[0].x = 180; st.items[0].y = 40; run(st);
    expect('Ei im Wasser löst es nicht (mit Hinweis)', !judge(ei, st).done && !!judge(ei, st).note);
    st = setup(knete); st.items[0].tank = true; st.items[0].x = 180; st.items[0].y = 40; run(st);
    expect('Knetkugel löst es nicht (mit Hinweis)', !judge(knete, st).done && !!judge(knete, st).note);
    st = setup(salz); salz.solve(st.items, st.tank); st.tank.fluid = 'wasser'; run(st);
    expect('Sortieren in Wasser löst „Im Salzwasser“ nicht', !judge(salz, st).done);
    st = setup(boot); boot.solve(st.items, st.tank); st.items[0].fill = 'leer'; run(st);
    expect('U-Boot mit Luft löst „schwebt“ nicht (mit Hinweis)', !judge(boot, st).done && !!judge(boot, st).note);
    st = setup(boot); boot.solve(st.items, st.tank); st.items[0].fill = 'voll'; run(st);
    expect('U-Boot voll Wasser löst „schwebt“ nicht', !judge(boot, st).done);
    st = setup(boot); boot.solve(st.items, st.tank); st.items[0].y = 100; st.items[0].vy = 0; st.items[0].y = 300; run(st);
    expect('U-Boot am Boden löst „schwebt“ nicht', !judge(boot, st).done);
  }
}

/* Schwerkraftlabor-Rätsel: Musterlösung löst, leere Werkbank und Fehlversuche nicht */
if (WW.motion && WW.motion.LEVELS) {
  const M = WW.motion, expect = (name, ok) => { if (!ok) problems.push('Schwerkraftlabor-Rätsel: ' + name); };
  const bench = (def, W, H) => M.resetBench(M.newBench(W, H), def.setup);
  for (const [W, H] of [[700, 480], [1000, 600], [1400, 800]]) {
    for (const def of M.LEVELS) {
      const name = `${def.id} (${W}×${H})`;
      const empty = bench(def, W, H);
      M.runBench(empty, def.secs);
      expect(name + ': leere Werkbank löst es nicht', !def.check(empty).done);
      const b = bench(def, W, H);
      def.solve(b);
      expect(name + ': Musterlösung nutzt nur erlaubte Dinge', b.items.every((o) => (def.allowed[o.kind] || 0) >= b.items.filter((q) => q.kind === o.kind).length));
      M.runBench(b, def.secs);
      expect(name + ': Musterlösung löst es', def.check(b).done);
      expect(name + ': alles bleibt im Bild', b.items.every((o) => Number.isFinite(o.x) && o.x > 0 && o.x < W && o.y > 0 && o.y < H));
      expect(name + ': Statussatz ist vertont', [def.check(empty)].every((r) => !r.status || def.texts.includes(r.status)));
    }
  }
  /* Falsche Wege */
  const L = Object.fromEntries(M.LEVELS.map((l) => [l.id, l]));
  const wrong = (id, prep, secs) => { const def = L[id], b = bench(def, 700, 480); prep(b); M.runBench(b, secs || def.secs); return def.check(b); };
  expect('Klotz auf Eis bleibt nicht liegen', !wrong('liegen', (b) => { const o = M.newThing('klotz', 0, 0); M.placeOnRamp(b.world, o, 60); b.items.push(o); }).done);
  expect('Klotz auf dem Boden gilt nicht', !wrong('liegen', (b) => { b.items.push(M.newThing('klotz', 600, 300)); }, 6).done);
  expect('Flache Rampe: Kugel ist zu langsam', !wrong('tempo', (b) => { const o = M.newThing('stahl', 0, 0); M.placeOnRamp(b.world, o, 40); b.items.push(o); }).done);
  expect('Langes Pendel schwingt zu langsam', !wrong('schnell', (b) => { b.pend.phi = 0.5; }).done);
  expect('Pendel auf der Erde ist nicht auf dem Mond', !wrong('mond', (b) => { b.pend.phi = 0.5; }, 25).done);
  expect('Feder auf der Erde fällt nicht wie die Kugel', !wrong('feder', (b) => { const w = b.world.floorY - 280; b.items.push(M.newThing('stahl', 400, w), M.newThing('feder', 500, w)); }, 25).done);
  const fl = (kinds, y, m) => (b) => kinds.forEach((k, i) => b.items.push(M.newThing(k, b.world.ramp.foot[0] + 60 + i * 90, b.world.floorY - y, m && m[i])));
  expect('Klotz auf Gummi rutscht nicht', !wrong('rutschen', (b) => { const o = M.newThing('klotz', 0, 0); M.placeOnRamp(b.world, o, 60); b.items.push(o); }).done);
  expect('Leichte Kugel schwingt mit kurzem Faden nicht als schwer', !wrong('schwerschnell', (b) => { b.pend.len = M.LENGTHS.kurz; b.pend.phi = 0.5; }).done);
  expect('Schwere Kugel am langen Faden ist zu langsam', !wrong('schwerschnell', (b) => { b.pend.mass = 'schwer'; b.pend.phi = 0.5; }).done);
  expect('Schwerfall: ohne Massen zählt nicht', !wrong('schwerfall', fl(['gummi', 'stahl'], 280)).done);
  expect('Schwerfall: aus verschiedenen Höhen nicht gleichzeitig', !wrong('schwerfall', (b) => { b.items.push(M.newThing('gummi', 400, b.world.floorY - 150, 'leicht'), M.newThing('stahl', 500, 30, 'schwer')); }, 8).done);
  expect('Fall auf der Erde ist nicht lang genug für den Mond', !wrong('mondfall', fl(['stahl'], 280)).done);
  expect('Mond, aber zu niedrig losgelassen', !wrong('mondfall', (b) => { b.world.planet = 'mond'; fl(['stahl'], 130)(b); }).done);
  expect('Rollen: auf Eis rutscht der Klotz', !wrong('rollen', (b) => { const k = M.newThing('klotz', 0, 0), s = M.newThing('stahl', 0, 0); M.placeOnRamp(b.world, k, 60); M.placeOnRamp(b.world, s, 200); b.items.push(k, s); }).done);
  expect('Mondtempo: flache Rampe ist zu langsam', !wrong('mondtempo', (b) => { const o = M.newThing('stahl', 0, 0); M.placeOnRamp(b.world, o, 40); b.items.push(o); }).done);
  expect('Mondtempo: Tempo von der Erde zählt nicht', !wrong('mondtempo', (b) => { b.world.planet = 'erde'; b.world.ramp.angle = 50; const o = M.newThing('stahl', 0, 0); M.placeOnRamp(b.world, o, 40); b.items.push(o); }).done);
  expect('Wettlauf: gleicher Start, die Stahlkugel gewinnt', !wrong('wettlauf', (b) => { const k = M.newThing('stahl', 0, 0), t = M.newThing('tischtennis', 0, 0); M.placeOnRamp(b.world, k, 100); M.placeOnRamp(b.world, t, 100); b.items.push(k, t); }, 8).done);
  expect('Fallzeit: zu niedrig', !wrong('fallzeit', fl(['stahl'], 140)).done);
  expect('Fallzeit: zu hoch', !wrong('fallzeit', fl(['stahl'], 400)).done);
  expect('Fallzeit: Mond zählt nicht', !wrong('fallzeit', (b) => { b.world.planet = 'mond'; fl(['stahl'], 230)(b); }, 8).done);
  expect('Feder und Kugel in verschiedenen Höhen sind nicht gleichzeitig', !wrong('feder', (b) => { b.world.planet = 'mond'; b.items.push(M.newThing('stahl', 400, b.world.floorY - 150), M.newThing('feder', 500, 30)); }, 8).done);
}

/* Schwerkraftlabor: Fallen, Rollen, Rutschen, Pendel; Erde und Mond */
if (WW.motion) {
  const M = WW.motion, expect = (name, ok) => { if (!ok) problems.push('Schwerkraftlabor: ' + name); };
  const mk = (planet, angle = 25, surface = 'holz') => ({ planet, floorY: 600, width: 900, ramp: { foot: [400, 600], len: 330, angle, surface } });
  const fall = (planet, kind, mass = 'mittel', h = 300) => {
    const w = mk(planet), o = M.newThing(kind, 700, 600 - M.radius({ kind, mass }) - h, mass);
    let t = 0;
    while (!o.contact && t < 20) { M.step(w, [o], 1 / 240, null); t += 1 / 240; }
    return t;
  };
  const exact = Math.sqrt(2 * 300 / M.gpx('mond'));
  expect('Fallzeit auf dem Mond stimmt mit t = √(2h/g)', Math.abs(fall('mond', 'stahl') - exact) / exact < 0.03);
  expect('Auf dem Mond fallen Feder und Kugel gleich schnell', Math.abs(fall('mond', 'feder') - fall('mond', 'stahl')) < 0.05);
  expect('Auf der Erde fällt die Feder viel langsamer', fall('erde', 'feder') > fall('erde', 'stahl') * 2.5);
  expect('Auf dem Mond dauert der Fall länger', fall('mond', 'stahl') > fall('erde', 'stahl') * 2.2);
  expect('In Luft fällt eine schwere Kugel etwas schneller als eine leichte', fall('erde', 'tischtennis', 'schwer') < fall('erde', 'tischtennis', 'leicht'));
  /* Auf die Rampe legen und rollen/rutschen lassen */
  const ride = (kind, angle, surface, mass = 'mittel', planet = 'erde', secs = 1.2) => {
    const w = mk(planet, angle, surface), G = M.rampGeom(w.ramp), r = M.radius({ kind, mass });
    const o = M.newThing(kind, G.T[0] + G.d[0] * 40 + G.n[0] * (r + 1), G.T[1] + G.d[1] * 40 + G.n[1] * (r + 1), mass);
    const x0 = [o.x, o.y];
    for (let i = 0; i < 240 * secs; i++) M.step(w, [o], 1 / 240, null);
    return { o, dist: Math.hypot(o.x - x0[0], o.y - x0[1]), v: Math.hypot(o.vx, o.vy) };
  };
  const g = M.gpx('erde'), sin25 = Math.sin(25 * Math.PI / 180);
  let r = ride('stahl', 25, 'holz', 'mittel', 'erde', 0.8);
  expect('Kugel rollt mit 5/7 · g · sin(Winkel)', Math.abs(r.v - (5 / 7) * g * sin25 * 0.8) / ((5 / 7) * g * sin25 * 0.8) < 0.06 && !r.o.slip);
  r = ride('stahl', 25, 'eis', 'mittel', 'erde', 0.8);
  const ice = g * (sin25 - 0.03 * Math.cos(25 * Math.PI / 180)) * 0.8;
  expect('Auf Eis rutscht die Kugel fast ohne Reibung und dreht sich kaum', Math.abs(r.v - ice) / ice < 0.05 && Math.abs(r.o.w * 20) < r.v * 0.3 && r.o.slip);
  expect('Rollen und Rutschen: schwere und leichte Kugel gleich schnell', Math.abs(ride('stahl', 25, 'holz', 'schwer').dist - ride('stahl', 25, 'holz', 'leicht').dist) < 3);
  r = ride('klotz', 10, 'holz', 'mittel', 'erde', 2);
  expect('Klotz bleibt bei flacher Rampe aus Holz liegen', r.dist < 2 && r.o.still);
  r = ride('klotz', 40, 'holz', 'mittel', 'erde', 1);
  expect('Klotz rutscht bei steiler Rampe aus Holz', r.dist > 100);
  r = ride('klotz', 30, 'gummi', 'mittel', 'erde', 2);
  expect('Auf Gummi bleibt der Klotz bei 30° liegen', r.dist < 6 && r.v === 0);
  r = ride('klotz', 30, 'eis', 'schwer', 'erde', 2);
  expect('Auf Eis rutscht der Klotz immer', r.dist > 200);
  r = ride('stahl', 25, 'holz', 'mittel', 'mond', 0.8);
  expect('Auf dem Mond rollt die Kugel langsamer', r.v < ride('stahl', 25, 'holz', 'mittel', 'erde', 0.8).v / 4);
  /* Rollt die Kugel unten auf den Boden, bleibt sie dran und fällt nicht durch */
  {
    const w = mk('erde'), G = M.rampGeom(w.ramp), r2 = M.radius({ kind: 'gummi', mass: 'mittel' });
    const o = M.newThing('stahl', G.T[0] + 30, G.T[1] - 25, 'mittel'); let low = 0;
    for (let i = 0; i < 240 * 20; i++) { M.step(w, [o], 1 / 240, null); low = Math.max(low, o.y + M.radius(o) - 600); }
    expect('Kugel bleibt über dem Boden und kommt zur Ruhe', low < 0.5 && o.still && Number.isFinite(o.x) && r2 > 0);
  }
  /* Gummiball springt, aber immer niedriger */
  {
    const w = mk('erde'), o = M.newThing('gummi', 700, 100, 'mittel'); let bounces = 0, top = [], was = false, minY = 1e9;
    for (let i = 0; i < 240 * 6; i++) {
      M.step(w, [o], 1 / 240, null);
      if (o.contact && !was) { bounces++; if (bounces > 1) top.push(minY); minY = 1e9; }
      was = !!o.contact; minY = Math.min(minY, o.y);
    }
    expect('Gummiball springt mehrmals, jedes Mal niedriger', bounces >= 4 && top.every((v, i) => !i || v > top[i - 1]));
  }
  /* Pendel: T = 2π √(L/g), unabhängig von der Masse, auf dem Mond viel langsamer */
  const swing = (planet, len, mass, secs = 30) => {
    const w = mk(planet), p = M.newPendulum([450, 40]);
    p.len = len; p.mass = mass; p.phi = 0.15;
    for (let i = 0; i < 240 * secs; i++) M.stepPendulum(w, p, 1 / 240, false);
    return p.period;
  };
  const T = (len, planet) => M.pendulumPeriod(len, M.gpx(planet));
  expect('Pendel: Schwingzeit stimmt (Erde, 240)', Math.abs(swing('erde', 240, 'mittel') - T(240, 'erde')) / T(240, 'erde') < 0.02);
  expect('Pendel: Schwingzeit stimmt (Erde, 120)', Math.abs(swing('erde', 120, 'mittel') - T(120, 'erde')) / T(120, 'erde') < 0.02);
  expect('Pendel: Masse ändert die Schwingzeit nicht', Math.abs(swing('erde', 240, 'leicht') - swing('erde', 240, 'schwer')) < 0.03);
  expect('Pendel: kurzer Faden schwingt schneller', swing('erde', 120, 'mittel') < swing('erde', 240, 'mittel') * 0.8);
  expect('Pendel: auf dem Mond √6-mal langsamer', Math.abs(swing('mond', 240, 'mittel', 60) / swing('erde', 240, 'mittel') - Math.sqrt(9.81 / 1.62)) < 0.08);
  {
    const w = mk('erde'), a = M.newPendulum([450, 40]), b = M.newPendulum([450, 40]);
    a.mass = 'leicht'; b.mass = 'schwer'; a.phi = b.phi = 0.5;
    for (let i = 0; i < 240 * 20; i++) { M.stepPendulum(w, a, 1 / 240, false); M.stepPendulum(w, b, 1 / 240, false); }
    expect('Pendel: in Luft schwingt das schwere länger', Math.abs(b.phi) + Math.abs(b.w) > 0 && Math.hypot(b.phi, b.w / 2) > Math.hypot(a.phi, a.w / 2));
  }
}

/* Schall- und Wellenlabor: Tonhöhe, Wellenlänge, Welle braucht Luft */
if (WW.sound) {
  const K = WW.sound, expect = (name, ok) => { if (!ok) problems.push('Schalllabor: ' + name); };
  expect('Saite: 40 cm geben 440 Hz, kürzer ist höher', Math.abs(K.stringFreq(40) - 440) < 0.01 && K.stringFreq(20) > K.stringFreq(40));
  expect('Wellenlänge von 440 Hz ist etwa 78 cm', Math.abs(K.wavelength(440) - 0.78) < 0.01);
  expect('Höherer Ton hat kürzere Welle', K.wavelength(880) < K.wavelength(440) && K.lambdaPx(880) < K.lambdaPx(440));
  expect('Ton a und c', K.note(440).name === 'A' && K.note(261.6).name === 'C' && K.note(880).name === 'A');
  expect('Gabeln: tief < mittel < hoch', K.FORKS.tief < K.FORKS.mittel && K.FORKS.mittel < K.FORKS.hoch);
  expect('Zupfen klingt ab, Lautsprecher bleibt', K.swing('saite', 0.5) > K.swing('saite', 4) && K.swing('lautsprecher', 5) === 1 && K.swing('saite', -1) === 0);
  const wave = (air, amp) => Math.max(...Array.from({ length: 200 }, (_, i) => Math.abs(K.particle(100, 5 + i * 0.01, amp, 100, 90, air))));
  expect('Welle: lauter = größerer Ausschlag', wave(1, 1) > 1.9 * wave(1, 0.5) - 1e-9);
  expect('Ohne Luft kommt nichts an', wave(K.AIR.leer, 1) === 0 && wave(K.AIR.halb, 1) < wave(K.AIR.voll, 1));
  expect('Welle braucht Zeit zum Ziel', K.particle(900, 5, 1, 100, 90, 1) === 0 && K.particle(900, 11, 1, 100, 90, 1) !== 0);
  expect('Regler im sicheren Bereich', K.FMIN >= 100 && K.FMAX <= 1000 && K.MASTER <= 0.2);
}

/* Schall- und Wellenlabor-Rätsel: Musterlösung löst, leere Kammer und Fehlversuche nicht */
if (WW.sound && WW.sound.LEVELS) {
  const K = WW.sound, expect = (name, ok) => { if (!ok) problems.push('Schalllabor-Rätsel: ' + name); };
  expect('mindestens 15 Stufen', K.LEVELS.length >= 15);
  expect('Stufen-IDs sind einmalig', new Set(K.LEVELS.map((l) => l.id)).size === K.LEVELS.length);
  for (const def of K.LEVELS) {
    const name = def.id;
    expect(name + ': id, title, task, hint, allowed, win', def.id && def.title && def.task && def.hint && def.win && def.allowed && typeof def.allowed === 'object');
    expect(name + ': Texte sind Deutsch und ohne Rest', [def.title, def.task, def.hint, def.win, ...(def.texts || [])].every((t) => t && !/undefined|\[object/.test(t)));
    expect(name + ': leere Kammer löst es nicht', !def.check({ src: null, air: 'voll' }).done);
    const sol = def.solve();
    expect(name + ': Musterlösung löst es', def.check(sol).done === true);
    expect(name + ': Lösung nutzt eine erlaubte Quelle', (def.allowed[sol.src.kind] || 0) >= 1);
    for (const kind of Object.keys(def.allowed)) expect(name + ': frisch eingesetzte Quelle (' + kind + ') löst es nicht', !def.check({ src: { kind, freq: 440, amp: 0.6, on: false, struck: false }, air: 'voll' }).done);
    def.wrong().forEach((w, i) => expect(name + ': Fehlversuch ' + (i + 1) + ' löst es nicht', !def.check(w).done));
    for (const st of [{ src: null, air: 'voll' }, sol, ...def.wrong()]) {
      const s = def.check(st).status;
      expect(name + ': Statustext steht in texts', s === undefined || s === '' || (def.texts || []).includes(s));
    }
  }
}

/* Gewächshaus-Rätsel (Tüftler-Raum): Musterlösung löst, leeres Brett und zu wenig Batterien nicht */
if (WW.garden && WW.circuit) {
  const C = WW.circuit, G = WW.garden, expect = (name, ok) => { if (!ok) problems.push('Gewächshaus: ' + name); };
  expect('mindestens 15 Stufen', G.LEVELS.length >= 15);
  expect('Stufen-IDs sind einmalig', new Set(G.LEVELS.map((l) => l.id)).size === G.LEVELS.length);
  for (const [W, H] of [[700, 480], [1000, 600], [1400, 800]]) {
    for (const def of G.LEVELS) {
      const name = `${def.id} (${W}×${H})`;
      const judge = (parts, wires) => { const res = C.analyze(parts, wires); return def.check({ parts, res, main: C.main(res) }); };
      expect(name + ': Pflichtfelder', def.id && def.title && def.task && def.hint && def.win && def.allowed && typeof def.allowed === 'object');
      const b = def.make(W, H);
      expect(name + ': leeres Brett löst es nicht', !judge(b.parts.slice(), []).done);
      expect(name + ': unverändertes Brett löst es nicht', !judge(b.parts.slice(), b.wires.slice()).done);
      const sol = b.solve();
      expect(name + ': Musterlösung löst es', judge([...b.parts, ...sol.parts], [...b.wires, ...sol.wires]).done === true);
      expect(name + ': feste Teile liegen im Bild', b.parts.every((p) => p.x > 60 && p.x < W - 60 && p.y > 50 && p.y < H - 50));
      for (const t of def.texts || []) expect(name + ': Hinweistext ohne Rest', !/undefined|\[object/.test(t));
      expect(name + ': Teile liegen im Bild', [...b.parts, ...sol.parts].every((p) => p.x > 60 && p.x < W - 60 && p.y > 50 && p.y < H - 50));
      for (const p of sol.parts) expect(name + ': Lösung nutzt nur erlaubte Teile (' + p.kind + ')', (def.allowed[p.kind] || 0) >= sol.parts.filter((q) => q.kind === p.kind).length);
    }
  }
  /* Zu wenig Strom: Lampe und Ventilator mit nur einer Batterie arbeiten nicht „voll“ */
  {
    const def = G.LEVELS.find((l) => l.id === 'beides'), b = def.make(700, 480), [bat, lamp, fan] = b.parts;
    const wires = [{ a: [bat, 1], b: [lamp, 0] }, { a: [lamp, 1], b: [fan, 0] }, { a: [fan, 1], b: [bat, 0] }];
    const res = C.analyze(b.parts, wires);
    expect('eine Batterie reicht für zwei Verbraucher nicht', !def.check({ parts: b.parts, res, main: C.main(res) }).done);
    const st = G.state(b.parts, res);
    expect('Pflanze: halbe Stärke bei einer Batterie', st.light === 0.5 && st.wind === 0.5);
  }
}

/* Knobelreihe (Tüftler-Raum): Musterlösung löst, Anfang und Fehlversuche nicht */
if (WW.knobel) {
  const K = WW.knobel, expect = (name, ok) => { if (!ok) problems.push('Knobelreihe: ' + name); };
  expect('mindestens 8 Stufen', K.LEVELS.length >= 8);
  expect('Stufen-IDs sind einmalig', new Set(K.LEVELS.map((l) => l.id)).size === K.LEVELS.length);
  expect('Stufen verbinden mehrere Bereiche', K.LEVELS.every((l) => l.labs && l.labs.length >= 2));
  for (const def of K.LEVELS) {
    const n = def.id;
    expect(n + ': Pflichtfelder', def.title && def.task && def.hint && def.win && def.picture && (def.kind === 'zahl' ? Number.isInteger(def.answer) && def.unit && def.no : def.tiles.length >= 3 && def.tiles.length <= 6));
    expect(n + ': Texte ohne Rest', [def.title, def.task, def.hint, def.win, def.no || '', ...(def.tiles || []).map((t) => t.label + (t.no || ''))].every((t) => !/undefined|\[object/.test(t)));
    const run = (taps) => { const st = K.fresh(); taps.forEach((i) => K.tap(def, st, i)); return K.judge(def, st); };
    if (def.kind === 'zahl') {
      const typed = (v) => { const st = K.fresh(); K.submit(def, st, v); return K.judge(def, st); };
      expect(n + ': Anfang löst es nicht', !K.judge(def, K.fresh()).done);
      expect(n + ': Musterlösung löst es', typed(K.solution(def)).done === true);
      expect(n + ': falsche Zahl löst es nicht und zeigt den Hinweis', !typed(String(def.answer + 1)).done && typed(String(def.answer + 1)).status === def.no);
      expect(n + ': Buchstaben lösen es nicht', !typed('abc').done && typed('abc').status === K.NOTNUM);
      continue;
    }
    expect(n + ': Anfang löst es nicht', !run([]).done);
    expect(n + ': Musterlösung löst es', run(K.solution(def)).done === true);
    if (def.kind === 'reihe') {
      expect(n + ': Positionen 1…n', def.tiles.map((t) => t.pos).sort().join() === def.tiles.map((t, i) => i + 1).join());
      const sol = K.solution(def);
      expect(n + ': falsche Reihenfolge löst es nicht', !run([sol[1], sol[0], ...sol.slice(2)]).done);
    } else {
      const ok = def.tiles.filter((t) => t.ok).length;
      expect(n + ': ' + (def.kind === 'wahl' ? 'genau eine' : 'mindestens zwei') + ' richtige Karten', def.kind === 'wahl' ? ok === 1 : ok >= 2);
      def.tiles.forEach((t, i) => { if (!t.ok) {
        expect(n + ': falsche Karte ' + i + ' hat Erklärung', !!t.no);
        expect(n + ': falsche Karte ' + i + ' löst es nicht', !run([...K.solution(def), i]).done && run([i]).status === t.no);
      } });
    }
  }
}

/* Vorlesen: Zu jedem Satz muss es eine aktuelle Aufnahme geben (python3 tools/vorlesen.py) */
if (!only.length) {
  try {
    const wanted = JSON.parse(require('child_process').execFileSync('node', [path.join(__dirname, 'vorlesen-texte.js')], { encoding: 'utf8', maxBuffer: 1 << 26 }));
    const listed = new Set([...fs.readFileSync(path.join(root, 'audio/index.js'), 'utf8').matchAll(/'([0-9a-f]{8})': 1/g)].map((m) => m[1]));
    const onDisk = new Set(fs.existsSync(path.join(root, 'audio')) ? fs.readdirSync(path.join(root, 'audio')).filter((f) => f.endsWith('.mp3')).map((f) => f.slice(0, -4)) : []);
    const missing = Object.keys(wanted).filter((k) => !listed.has(k) || !onDisk.has(k));
    const stale = [...onDisk].filter((k) => !wanted[k]);
    if (missing.length) problems.push(`Vorlesen: ${missing.length} Sätze ohne Audiodatei, z. B. „${wanted[missing[0]]}“. Bitte  python3 tools/vorlesen.py  ausführen und audio/ mit committen.`);
    if (stale.length) problems.push(`Vorlesen: ${stale.length} Audiodateien gehören zu Sätzen, die es nicht mehr gibt. Bitte  python3 tools/vorlesen.py  ausführen.`);
  } catch (e) { problems.push('Vorlesen: Audio-Prüfung fehlgeschlagen: ' + e.message.split('\n')[0]); }
}

console.log(`${files.length} Dateien, ${steps} Schritte geprüft`);
if (problems.length) { console.log(problems.join('\n')); process.exit(1); }
console.log('Alles in Ordnung.');
