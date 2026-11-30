/* Unterthema: Chemie › Stoffe › Wasser (fest, flüssig, gasförmig) */
(function (WW) {
  'use strict';
  const { models, bubbles, cloud, node, geo, mat, smooth, mix, random, V } = WW;
  const { skin, solid, once, water, beam } = models;

  const F = WW.flat;
  const N = 40;
  const SIZE = 0.13;

  const rnd = random(211);
  const seeds = Array.from({ length: 48 }, () => Array.from({ length: 8 }, rnd));

  /* ---------- Wo sitzt Teilchen i? (nur abhängig von i und t) ---------- */

  /* Gitter-Maße: cols Spalten, Abstand dx/dy, unterste Reihe bei y0 */
  const MAIN = { cols: 8, rows: 5, dx: 0.44, dy: 0.46, x0: 0, y0: -1.45 };
  const LIQ = { cols: 8, rows: 5, dx: 0.46, dy: 0.36, x0: 0, y0: -1.5 };

  /* Eis: festes Gitter, die Teilchen zittern nur */
  function ice(i, t, shake = 1, P = MAIN) {
    const c = i % P.cols, r = Math.floor(i / P.cols);
    const j = P.dx * 0.05 * shake;
    return [
      P.x0 + (c - (P.cols - 1) / 2) * P.dx + Math.sin(t * 13 + i * 5) * j,
      P.y0 + r * P.dy + Math.sin(t * 15 + i * 3) * j,
      0,
    ];
  }

  /* Flüssig: dicht beisammen am Boden, rutschen aneinander vorbei */
  function liquid(i, t, P = LIQ) {
    const s = seeds[i % 48];
    const c = i % P.cols, r = Math.floor(i / P.cols);
    return [
      P.x0 + (c - (P.cols - 1) / 2) * P.dx + (r % 2) * P.dx * 0.25 - P.dx * 0.125 + Math.sin(t * (0.7 + s[0]) + s[1] * 6) * P.dx * 0.17,
      P.y0 + r * P.dy + Math.sin(t * (0.9 + s[2]) + s[3] * 6) * P.dy * 0.2,
      s[4],
    ];
  }

  const bounce = (x, half) => {
    const w = half * 2;
    const m = (((x + half) % (2 * w)) + 2 * w) % (2 * w);
    return (m < w ? m : 2 * w - m) - half;
  };

  /* Gas: schnell und weit verteilt, prallen an den Wänden ab */
  const BOX = { x0: 0, y0: 0, hx: 2.2, hy: 1.7 };
  function gas(i, t, B = BOX) {
    const s = seeds[i % 48];
    const v = B.speed || 1;
    return [
      B.x0 + bounce(s[0] * 20 + t * v * (0.9 + s[1]) * (i % 2 ? 1 : -1), B.hx),
      B.y0 + bounce(s[2] * 20 + t * v * (0.8 + s[3]) * (i % 3 ? 1 : -1), B.hy),
      s[4],
    ];
  }

  /* Wassermolekül von der Seite: ein rotes Sauerstoff-Atom, zwei helle Wasserstoff-Atome */
  function mol(size, o = {}) {
    const g = F.group({ scale: size, ...o });
    g.add(F.disc({ r: 1, color: '#e5685c', glow: 0.12 }));
    const a = 52.25 * Math.PI / 180;
    for (const sg of [-1, 1]) g.add(F.disc({ pos: [sg * Math.sin(a) * 1.15, -Math.cos(a) * 1.15, 0.1], r: 0.62, color: '#bfe6f4', glow: 0 }));
    return g;
  }

  function molecules(scene, count = N, scale = SIZE, offset = [0, 0, 0]) {
    return Array.from({ length: count }, (_, i) => {
      const m = scene.add(mol(scale));
      m.place = (p, t, spin) => {
        m.pos = [p[0] + offset[0], p[1] + offset[1], p[2] + offset[2]];
        const s = seeds[i % 48];
        m.rot = s[6] * 6 * Math.min(1, spin) + t * spin * s[1] * 1.4 + (i % 2) * Math.PI * Math.min(1, spin);
      };
      return m;
    });
  }

  /* Thermometer links; set(grad) */
  function thermometer(scene, x = -2.85) {
    const root = scene.add(F.group({ pos: [x, -0.15, 0], order: 3 }));
    root.add(F.rect({ pos: [0, 0.07], w: 0.3, h: 3.1, radius: 0.15, color: '#bfe0ee', stroke: '#e8fbff', strokeW: 0.03 })).alpha = 0.55;
    root.add(F.disc({ pos: [0, -1.55], r: 0.3, color: '#bfe0ee', glow: 0, flat: true })).alpha = 0.6;
    root.add(F.disc({ pos: [0, -1.55], r: 0.21, color: '#ff5a45', glow: 0.2, flat: true }));
    const fill = root.add(F.rect({ pos: [0, -1.4], w: 0.13, h: 1, color: '#ff5a45', radius: 0.06 }));
    const label = scene.label('', root, [0, 1.85, 0]);
    return (degrees) => {
      const h = 0.25 + WW.clamp((degrees + 20) / 140) * 2.7;
      fill.h = h; fill.pos = [0, -1.5 + h / 2, 0];
      label.setText(Math.round(degrees) + ' °C');
    };
  }

  /* Becherglas von der Seite */
  function beaker(scene) {
    const g = scene.add(F.group({ order: 1 }));
    g.add(F.rect({ pos: [0, -0.3], w: 4.04, h: 3.3, color: '#a9d6e6', radius: 0.12 })).alpha = 0.07;
    g.add(F.poly([[-2.12, 1.45], [-2.02, 1.35], [-2.02, -1.8], [-1.9, -1.95], [1.9, -1.95], [2.02, -1.8], [2.02, 1.35], [2.12, 1.45]], { stroke: '#cdeefa', w: 0.07, glow: 0.4 }));
    return g;
  }

  function surface(scene) {
    const body = scene.add(F.rect({ pos: [0, -0.89], w: 3.94, h: 2.02, color: '#3f9fd0', radius: 0.08, shine: 0.25, order: -2 }));
    body.alpha = 0.55;
    body.level = (top, a = 0.55) => { body.h = top + 1.9; body.pos = [0, -1.9 + body.h / 2, 0]; body.alpha = a; };
    return body;
  }

  /* Eisblock (Seitenansicht), unten auf dem Glasboden; set(anteil 0..1 erhalten) */
  function iceBlock(scene) {
    const b = scene.add(F.rect({ pos: [0, -0.62], w: 3.7, h: 2.35, color: '#a8dcf0', radius: 0.2, stroke: '#f0fcff', strokeW: 0.04, shine: 0.2, order: -2 }));
    b.alpha = 0.55;
    b.keep = (k, a = 0.55) => { b.h = Math.max(0.02, 2.35 * k); b.pos = [0, -1.8 + b.h / 2, 0]; b.alpha = a; b.visible = a > 0.02; };
    return b;
  }

  /* Haltekräfte zwischen Nachbarn im Eis */
  function bonds(scene, P = MAIN, count = N, w = 0.035) {
    const list = [];
    for (let i = 0; i < count; i++) {
      for (const [step, ok] of [[1, i % P.cols < P.cols - 1], [P.cols, i + P.cols < count]]) {
        if (!ok) continue;
        const b = scene.add(F.line(ice(i, 0, 0, P), ice(i + step, 0, 0, P), { color: '#6fb4d0', w, order: -1 }));
        list.push({ b, i, j: i + step });
      }
    }
    return list;
  }

  /* Glasrahmen (nur Umriss) */
  function outline(w, h, width, glow) {
    const x = w / 2, y = h / 2, c = 0.14, pts = [];
    for (const [cx, cy, a0] of [[x - c, y - c, 0], [-x + c, y - c, 90], [-x + c, -y + c, 180], [x - c, -y + c, 270]]) {
      for (let k = 0; k <= 4; k++) { const a = (a0 + k * 22.5) * Math.PI / 180; pts.push([cx + Math.cos(a) * c, cy + Math.sin(a) * c]); }
    }
    return F.poly(pts, { close: true, stroke: '#cdeefa', w: width, glow });
  }

  const glints = (scene) => scene.add(F.sparkles({ count: 18, seed: 45, spread: [4.5, 3.2], color: '#d6f1ff', size: 0.14, alpha: 0.5 }));

  /* ---------- 1. Teilchen ---------- */
  function teilchen(scene) {
    const big = scene.add(mol(1.0, { pos: [0, 0.2, 1], order: 1 }));
    const others = molecules(scene, 22, 0.15);
    glints(scene);
    scene.label('Sauerstoff', [0, 1.05, 0]);
    scene.label('Wasserstoff', [-1.04, -0.95, 0]);
    scene.label('Wasserstoff', [1.04, -0.95, 0]);
    return (t) => {
      big.rot = Math.sin(t * 0.7) * 0.07;
      others.forEach((m, i) => {
        const a = i * 2.4 + t * 0.12, r = 2.9 + (i % 3) * 0.35;
        m.place([Math.cos(a) * r, Math.sin(a) * r * 0.85, 0], t, 0.5);
      });
    };
  }

  /* ---------- 2. Eis ---------- */
  function fest(scene) {
    const ms = molecules(scene);
    bonds(scene);
    iceBlock(scene);
    const temp = thermometer(scene);
    glints(scene);
    scene.label('Eis: fest', [0, 1.2, 0]);
    return (t) => {
      ms.forEach((m, i) => m.place(ice(i, t), 0, 0));
      temp(-10);
    };
  }

  /* ---------- 3. Schmelzen (läuft einmal, am Ende flüssiges Wasser) ---------- */
  function schmelzen(scene) {
    const ms = molecules(scene);
    const links = bonds(scene);
    const block = iceBlock(scene);
    beaker(scene);
    const body = surface(scene);
    const temp = thermometer(scene);
    const heat = scene.add(F.cloud(1));
    glints(scene);
    const state = scene.label('Eis', [0, 1.7, 0]);
    return (t) => {
      const q = t;
      const progress = ms.map((m, i) => {
        const high = Math.floor(i / MAIN.cols) / (MAIN.rows - 1);
        const start = 3.2 + (1 - high) * 3.2 + seeds[i][0] * 0.8;
        return smooth(start, start + 1.8, q);
      });
      ms.forEach((m, i) => {
        const p = progress[i];
        m.place(V.lerp(ice(i, t, 1 + smooth(0, 3, q) * 1.8), liquid(i, t), p), t, p * 0.5);
      });
      links.forEach(({ b, i, j }) => { b.alpha = 1 - Math.max(progress[i], progress[j]); b.visible = b.alpha > 0.02; });
      const gone = smooth(3, 8.5, q);
      block.keep(1 - gone * 0.85, 0.55 * (1 - gone));
      body.level(0.12, 0.55 * gone);
      heat.set(0, [0, -2.5], 5, '#ff8438', smooth(0.5, 2, q) * (0.34 + 0.05 * Math.sin(t * 7)));
      temp(q < 3 ? mix(-10, 0, q / 3) : q < 8.5 ? 0 : mix(0, 20, smooth(8.5, 11, q)));
      state.setText(gone < 0.1 ? 'Eis' : gone < 0.9 ? 'Es schmilzt …' : 'Flüssiges Wasser');
    };
  }

  /* ---------- 4. Flüssig ---------- */
  function fluessig(scene) {
    const ms = molecules(scene);
    beaker(scene);
    surface(scene).level(0.12);
    const temp = thermometer(scene);
    glints(scene);
    scene.label('Wasser: flüssig', [0, 1.0, 0]);
    return (t) => {
      ms.forEach((m, i) => m.place(liquid(i, t), t, 0.5));
      temp(20);
    };
  }

  /* ---------- 5. Verdampfen (läuft einmal, 14 s) ---------- */
  function sieden(scene) {
    const ms = molecules(scene);
    beaker(scene);
    const body = surface(scene);
    const temp = thermometer(scene);
    const heat = scene.add(F.cloud(9));
    const steam = scene.add(F.cloud(36));
    const r = random(97);
    const pops = Array.from({ length: 36 }, () => ({ x: (r() - 0.5) * 3.4, p: r(), s: 0.14 + r() * 0.26 }));
    glints(scene);
    const state = scene.label('Es wird heiß …', [0.9, 0.75, 0]);
    return (t) => {
      const q = t;
      const hot = smooth(0, 4.5, q);
      const flyBox = { x0: 0, y0: 2.1, hx: 1.85, hy: 0.85 };
      ms.forEach((m, i) => {
        const fast = liquid(i, t + hot * Math.sin(t * 2.5 + i) * 0.6);
        const start = 4.5 + ((i * 17) % 32) * 0.28;
        const away = i % 3 === 0 ? 0 : smooth(start, start + 1.8, q);
        const g = gas(i, t, flyBox);
        m.place(V.lerp(fast, g, away), t, 0.5 + away);
      });
      const boil = smooth(4, 5.5, q);
      pops.forEach((b, i) => {
        const f = (b.p + t * 0.7) % 1;
        steam.set(i, [b.x + Math.sin(t * 4 + i) * 0.08, -1.8 + f * 1.95], b.s * (0.5 + f), '#e8fbff', boil * Math.sin(f * Math.PI));
      });
      for (let i = 0; i < 9; i++) {
        heat.set(i, [(i - 4) * 0.4, -2.3 + Math.sin(t * 9 + i * 2) * 0.07], 1.1, i % 2 ? '#ff7a2e' : '#ffb040', hot * 0.65);
      }
      body.level(0.12 - smooth(6, 14, q) * 0.4, 0.55);
      temp(mix(20, 100, hot));
      state.setText(q < 4.5 ? 'Es wird heiß …' : 'Das Wasser kocht!');
    };
  }

  /* ---------- 6. Gas ---------- */
  function gasfoermig(scene) {
    const ms = molecules(scene);
    const box = scene.add(F.group({ order: 1 }));
    box.add(F.rect({ w: 4.9, h: 3.9, color: '#a9d6e6', radius: 0.14 })).alpha = 0.07;
    box.add(outline(4.9, 3.9, 0.07, 0.4));
    const temp = thermometer(scene, -3.15);
    glints(scene);
    scene.label('Wasserdampf: gasförmig', [0, 2.35, 0]);
    return (t) => {
      ms.forEach((m, i) => m.place(gas(i, t), t, 1.5));
      temp(110);
    };
  }

  /* ---------- 7. Abkühlen (läuft einmal, Schluss: wieder Eis) ---------- */
  function abkuehlen(scene) {
    const ms = molecules(scene);
    const links = bonds(scene);
    const glass = beaker(scene);
    const body = surface(scene);
    const block = iceBlock(scene);
    const temp = thermometer(scene);
    const frost = scene.add(F.cloud(1));
    glints(scene);
    const state = scene.label('Wasserdampf', [0, 1.9, 0]);
    const air = { x0: 0, y0: -0.2, hx: 1.65, hy: 1.35 };
    return (t) => {
      const q = t;
      ms.forEach((m, i) => {
        const s = seeds[i];
        const wet = smooth(2 + s[0] * 3, 4 + s[0] * 3, q);
        const hard = smooth(9 + s[2] * 2, 11.5 + s[2] * 2, q);
        const p = V.lerp(V.lerp(gas(i, t, air), liquid(i, t), wet), ice(i, t, 0.8), hard);
        m.place(p, t * (1 - hard), mix(1.5, 0.5, wet) * (1 - hard));
      });
      const liquidShown = smooth(4, 7, q) * (1 - smooth(10, 13, q));
      body.level(0.12, 0.55 * liquidShown);
      glass.alpha = smooth(1.5, 3.5, q);
      const frozen = smooth(11.5, 13.5, q);
      block.keep(1, 0.55 * frozen);
      links.forEach(({ b }) => { b.alpha = frozen; b.visible = frozen > 0.02; });
      frost.set(0, [0, -0.6], 6, '#7fd0ff', smooth(8, 11, q) * 0.22);
      temp(q < 8 ? mix(110, 20, smooth(1, 6, q)) : mix(20, -10, smooth(8, 11, q)));
      state.setText(q < 4.5 ? 'Wasserdampf' : q < 7.5 ? 'Kondensieren: wieder flüssig' : q < 10 ? 'Wasser' : q < 13 ? 'Gefrieren …' : 'Wieder Eis');
    };
  }

  /* ---------- 8. Vergleich ---------- */
  function vergleich(scene) {
    const SM = { x0: 0, cols: 6, rows: 5, dx: 0.3, dy: 0.34, y0: -0.95 };
    const SL = { x0: 0, cols: 6, rows: 5, dx: 0.3, dy: 0.27, y0: -1.0 };
    const states = [
      { x: -2.65, name: 'Fest', count: 30, at: (i, t) => ice(i, t, 1, SM), bond: SM },
      { x: 0, name: 'Flüssig', count: 30, at: (i, t) => liquid(i, t, SL) },
      { x: 2.65, name: 'Gasförmig', count: 10, at: (i, t) => gas(i, t, { x0: 0, y0: 0, hx: 0.85, hy: 1.1, speed: 0.6 }) },
    ].map((s, k) => {
      const ms = molecules(scene, s.count, 0.085, [s.x, 0, 0]);
      const box = scene.add(F.group({ pos: [s.x, 0, 0], order: 1 }));
      box.add(F.rect({ w: 2.2, h: 2.6, color: '#a9d6e6', radius: 0.14 })).alpha = 0.07;
      box.add(outline(2.2, 2.6, 0.06, 0.3));
      if (s.bond) bonds(scene, s.bond, s.count, 0.025).forEach(({ b }) => { b.pos = [s.x, 0, 0]; });
      scene.label(s.name, [s.x, 1.7, 0]);
      return { ...s, ms, k };
    });
    glints(scene);
    return (t) => states.forEach(({ ms, at, k }) => ms.forEach((m, i) => m.place(at(i, t), t, [0, 0.5, 1.5][k])));
  }

  WW.addLesson({
    flat: true,
    section: 'chemie',
    topic: 'stoffe',
    id: 'wasser',
    title: 'Wasser',
    summary: 'Eis, Wasser und Dampf',
    view: { radius: 1.9 },
    art: (scene) => {
      const g = scene.add(node());
      g.add(node({ geo: once('iceCube', () => geo.roundedBox(1.9, 1.9, 1.9, 0.25)), mat: skin('#a8dcf0', '#f0fcff', 0.25, { noise: 0.4, noiseScale: 2.5, emissive: 0.1 }), order: 0.5 }));
      [[-0.4, 0.35, 0], [0.45, -0.1, 0.2], [-0.15, -0.5, -0.3]].forEach((p) => g.add(water({ pos: p, scale: 0.22 })));
      return (t) => { g.rot = [0.35, 0.6 + t * 0.2, 0.1]; };
    },
    steps: [
      {
        title: 'Wasser besteht aus Teilchen',
        text: '<p>Alles Wasser besteht aus unvorstellbar vielen winzigen <b>Teilchen</b>. Sie heißen <b>Wassermoleküle</b>.</p><p>Jedes Teilchen besteht aus einem <b>Sauerstoff</b>-Atom und zwei <b>Wasserstoff</b>-Atomen. Deshalb nennt man Wasser auch <b>H₂O</b>.</p>',
        fact: 'In einem einzigen Wassertropfen sind mehr Moleküle, als es Sandkörner an allen Stränden der Erde gibt – viel, viel mehr!',
        scene: teilchen, view: { radius: 3.5 },
      },
      {
        title: 'Fest: Eis',
        text: '<p>Ist Wasser kälter als <b>0 Grad</b>, wird es zu <b>Eis</b>.</p><p>Die Teilchen halten sich fest an ihrem Platz, in einem regelmäßigen Muster. Sie können nur ein bisschen <b>zittern</b>. Darum ist Eis hart.</p>',
        fact: 'Jede Schneeflocke ist aus Eis. Wegen des Musters der Teilchen hat sie meistens sechs Ecken oder Arme.',
        scene: fest, view: { radius: 3.3, target: [-0.45, -0.2] },
      },
      {
        title: 'Schmelzen',
        text: '<p>Wird Eis wärmer, zittern die Teilchen immer <b>stärker</b>.</p><p>Bei <b>0 Grad</b> reißen sie sich aus ihren festen Plätzen los. Das Eis <b>schmilzt</b> und wird zu flüssigem Wasser.</p>',
        fact: 'Solange noch Eis schmilzt, bleibt das Eiswasser bei etwa 0 Grad. Die Wärme wird zum Losreißen gebraucht.',
        scene: schmelzen, view: { radius: 3.3, target: [-0.45, -0.3] }, still: 13,
      },
      {
        title: 'Flüssig: Wasser',
        text: '<p>Im flüssigen Wasser bleiben die Teilchen dicht beisammen, aber sie <b>rutschen aneinander vorbei</b>.</p><p>Darum kann Wasser fließen und passt sich jeder Form an: im Glas, in der Pfütze oder in der Badewanne.</p>',
        fact: 'Dein Körper besteht zu mehr als der Hälfte aus Wasser.',
        scene: fluessig, view: { radius: 3.3, target: [-0.45, -0.3] },
      },
      {
        title: 'Verdampfen',
        text: '<p>Machst du das Wasser heiß, werden die Teilchen immer <b>schneller</b>.</p><p>Bei <b>100 Grad</b> kocht es. Überall entstehen Blasen, und viele Teilchen fliegen davon. Das Wasser <b>verdampft</b>.</p>',
        fact: 'Auch ohne Kochen verschwindet Wasser langsam in die Luft. Das nennt man Verdunsten – so trocknet eine Pfütze. Heißes Wasser fasst nur ein Erwachsener an!',
        scene: sieden, view: { radius: 3.9, target: [-0.45, 0.6] }, still: 14,
      },
      {
        title: 'Gasförmig: Wasserdampf',
        text: '<p>Als <b>Gas</b> sausen die Teilchen wild durch den Raum, weit voneinander entfernt.</p><p>Wasserdampf kann man <b>nicht sehen</b>. Er breitet sich überall aus.</p>',
        fact: 'Die weiße Wolke über dem Kochtopf ist kein Gas mehr. Das sind schon wieder winzige Wassertröpfchen. Als Dampf braucht Wasser rund 1700-mal so viel Platz.',
        scene: gasfoermig, view: { radius: 3.5, target: [-0.45, 0] },
      },
      {
        title: 'Und wieder zurück',
        text: '<p>Kühlt der Dampf ab, werden die Teilchen langsamer und finden zusammen: Er <b>kondensiert</b> zu Wasser.</p><p>Wird es kälter als 0 Grad, setzen sie sich wieder an feste Plätze: Das Wasser <b>gefriert</b>.</p>',
        fact: 'Nach dem Duschen ist der Spiegel beschlagen: Der Dampf ist am kühlen Glas zu Tröpfchen geworden.',
        scene: abkuehlen, view: { radius: 3.3, target: [-0.45, -0.1] }, still: 15,
      },
      {
        title: 'Dreimal Wasser',
        text: '<p>Eis, Wasser und Dampf sind <b>derselbe Stoff</b>. Die Teilchen bleiben immer gleich.</p><ul><li><b>Fest:</b> feste Plätze, nur zittern</li><li><b>Flüssig:</b> dicht beisammen, rutschen</li><li><b>Gasförmig:</b> weit verteilt, sausen</li></ul>',
        fact: 'In der Natur wandert Wasser im Kreis: Es verdunstet aus Meeren, bildet Wolken und fällt als Regen oder Schnee zurück.',
        scene: vergleich, view: { radius: 3.9 },
      },
    ],
  });
})(window.WW);
