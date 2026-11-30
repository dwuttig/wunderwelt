/* Unterthemen: Mathematik › Rechnen › Multiplikation und Division */
(function (WW) {
  'use strict';
  const { models, cloud, V, smooth, mix } = WW;
  const { bead, fly, plate, number, sparkle, reached, sign } = models.math;

  const view = { radius: 2.5, pitch: 0.08 };
  const TONE = ['amber', 'coral', 'green', 'ice', 'amber'];
  const cluster = (i, n, r = 0.38) => n === 1 ? [0, 0, 0] : [Math.cos(i / n * Math.PI * 2 + 0.6) * r, Math.sin(i / n * Math.PI * 2 + 0.6) * r, 0];

  /* ================= Multiplikation ================= */

  function gruppen(scene) {
    const xs = [-2.4, 0, 2.4];
    xs.forEach((x) => plate(scene, [x, -0.1, -0.35], 0.95));
    const all = [];
    xs.forEach((x, g) => { for (let i = 0; i < 4; i++) all.push({ b: bead(scene, TONE[g], 0.23), end: V.add([x, -0.1, 0], cluster(i, 4, 0.45)), at: 1 + g * 2 + i * 0.2 }); });
    const sums = xs.map((x, g) => number(scene, (g + 1) * 4, [x, 1.35, 0], 'big'));
    sparkle(scene);
    return (t) => {
      all.forEach(({ b, end, at }) => { b.pos = fly([end[0], 3.2, 0], end, t, at, at + 0.6, 0); b.visible = t > at; });
      sums.forEach((s, g) => { s.visible = t > 2.2 + g * 2; });
      scene.calc(reached(t, [0.3, 2.2, 4.2, 6.2, 7.6]));
    };
  }

  function tauschen(scene) {
    const grid = Array.from({ length: 12 }, (_, i) => bead(scene, TONE[Math.floor(i / 4)], 0.25));
    const top = number(scene, '', [0, 1.85, 0], 'big');
    sparkle(scene);
    return (t) => {
      const turn = smooth(3.2, 5.8, t) * Math.PI / 2;
      grid.forEach((b, i) => {
        const x = (i % 4 - 1.5) * 0.7, y = (1 - Math.floor(i / 4)) * 0.7;
        b.pos = [x * Math.cos(turn) - y * Math.sin(turn), x * Math.sin(turn) + y * Math.cos(turn), 0];
      });
      top.setText(t < 4.5 ? '3 Reihen mit je 4' : '4 Reihen mit je 3');
      scene.calc(reached(t, [0.3, 1.8, 6, 7.4]));
    };
  }

  function zerlegen(scene) {
    const grid = Array.from({ length: 42 }, (_, i) => bead(scene, 'amber', 0.16));
    const a = number(scene, '5 · 7 = 35', [2.55, 0.45, 0]);
    const b6 = number(scene, '1 · 7 = 7', [2.55, -1.2, 0]);
    sparkle(scene);
    return (t) => {
      const split = smooth(2.2, 3.4, t) * (1 - smooth(7.6, 8.8, t));
      grid.forEach((b, i) => {
        const row = Math.floor(i / 7), col = i % 7;
        b.pos = [(col - 3) * 0.44 - 0.9, 1.05 - row * 0.4 - (row === 5 ? split * 0.45 : 0), 0];
        b.tone(row === 5 && t > 2.2 ? 'ice' : 'amber');
      });
      a.visible = t > 3.8 && t < 7.6;
      b6.visible = t > 5.2 && t < 7.6;
      b6.target = [2.55, -0.95 - split * 0.45, 0];
      scene.calc(reached(t, [0.3, 2.4, 3.8, 5.2, 6.8, 8.6]));
    };
  }

  function grossMal(scene) {
    /* 4 · 23 */
    const items = [];
    for (let g = 0; g < 4; g++) {
      const y = 1.35 - g * 0.8;
      for (let i = 0; i < 23; i++) {
        const ten = i < 20;
        const start = ten ? [-3.1 + (i % 10) * 0.22 + Math.floor(i / 10) * 2.35, y, 0] : [2 + (i - 20) * 0.3, y, 0];
        const end = ten
          ? [-3.35 + ((g * 2 + Math.floor(i / 10)) % 8) * 0.5, -1.15 + (i % 10) * 0.25, 0]
          : [1.45 + ((g * 3 + i - 20) % 4) * 0.42, -1.15 + Math.floor((g * 3 + i - 20) / 4) * 0.42, 0];
        items.push({ b: bead(scene, ten ? 'amber' : 'coral', 0.105), start, end, at: (ten ? 3 : 5.4) + g * 0.2 });
      }
    }
    const tens = number(scene, '8 Zehner = 80', [-1.6, 1.8, 0]);
    const ones = number(scene, '12 Einer = 12', [2.1, 1.1, 0]);
    sparkle(scene);
    return (t) => {
      items.forEach(({ b, start, end, at }) => { b.pos = fly(start, end, t, at, at + 1.2, 0.2); });
      tens.visible = t > 4.8;
      ones.visible = t > 7.2;
      scene.calc(reached(t, [0.3, 1.5, 4.8, 7.2, 8.8]));
    };
  }

  function malMinus(scene) {
    const xs = [-2.4, 0, 2.4];
    xs.forEach((x) => plate(scene, [x, -0.1, -0.35], 0.95));
    const all = [];
    xs.forEach((x, g) => { for (let i = 0; i < 2; i++) all.push({ b: bead(scene, 'ice', 0.28), end: [x + (i - 0.5) * 0.75, -0.1, 0], at: 1.4 + g * 1.6 + i * 0.2 }); });
    const marks = all.map(({ end }) => number(scene, '−1', V.add(end, [0, 0, 0.35]), 'cold'));
    sparkle(scene);
    return (t) => {
      all.forEach(({ b, end, at }, i) => { b.pos = fly([end[0], 3.2, 0], end, t, at, at + 0.6, 0); b.visible = t > at; marks[i].visible = t > at + 0.6; });
      scene.calc(reached(t, [0.3, 2.2, 5.4, 6.8]));
    };
  }

  WW.addLesson({
    flat: true,
    section: 'mathematik', topic: 'rechnen', id: 'multiplikation',
    title: 'Multiplikation', summary: 'Mal: gleiche Gruppen',
    view: { radius: 1.6 },
    art: sign([[0, 0], [-0.5, 0.5], [-1, 1], [0.5, 0.5], [1, 1], [-0.5, -0.5], [-1, -1], [0.5, -0.5], [1, -1]], 'coral'),
    steps: [
      {
        title: 'Gleich große Gruppen',
        text: '<p><b>Multiplizieren</b> heißt: dieselbe Zahl mehrmals zusammenzählen. Das Zeichen dafür ist <b>·</b> und heißt „mal“.</p><p>Das Ergebnis heißt <b>Produkt</b>.</p>',
        scene: gruppen, view,
        calc: ['3 · 4 = ?', '1 Teller: 4', '2 Teller: 4 + 4 = 8', '3 Teller: 4 + 4 + 4 = 12', '3 · 4 = <b>12</b>'],
      },
      {
        title: 'Tauschaufgaben',
        text: '<p>Dreh das Bild – es bleiben gleich viele Kugeln!</p><p>Beim Malnehmen darfst du die Zahlen <b>tauschen</b>.</p>',
        scene: tauschen, view,
        calc: ['3 · 4 = ?', '3 Reihen mit je 4: <b>12</b>', 'Gedreht: 4 Reihen mit je 3: <b>12</b>', '3 · 4 = 4 · 3 = <b>12</b>'],
      },
      {
        title: 'Schwere Aufgaben zerlegen',
        text: '<p>Zerlege eine schwere Aufgabe in <b>zwei leichte</b>. Rechne beide und zähle sie zusammen.</p>',
        fact: 'Die Mal-Aufgaben mit 1, 2, 5 und 10 sind gute Helfer.',
        scene: zerlegen, view: { radius: 2.35, pitch: 0.05, target: [0.1, -0.15, 0] },
        calc: ['6 · 7 = ?', '6 Reihen sind 5 Reihen und 1 Reihe.', '5 · 7 = 35', '1 · 7 = 7', '35 + 7 = 42', '6 · 7 = <b>42</b>'],
      },
      {
        title: 'Große Zahlen',
        text: '<p>Nimm zuerst die <b>Zehner</b> mal, dann die <b>Einer</b>. Am Ende zählst du beides zusammen.</p>',
        scene: grossMal, view: { radius: 2.55, pitch: 0.03, target: [-0.1, 0.1, 0] },
        calc: ['4 · 23 = ?', '23 = 20 + 3', 'Zehner: 4 · 20 = 80', 'Einer: 4 · 3 = 12', '80 + 12 = <b>92</b>'],
        written: '  23 · 4\n  ──────\n      92',
      },
      {
        title: 'Mal mit Minuszahlen',
        text: '<p>Auch negative Zahlen kannst du vervielfachen: <b>3-mal</b> eine <b>−2</b>.</p>',
        fact: 'Merke: Jede Zahl mal 0 ergibt 0. Jede Zahl mal 1 bleibt gleich.',
        scene: malMinus, view,
        calc: ['3 · (−2) = ?', '(−2) + (−2) + (−2)', 'Zusammen fehlen 6.', '3 · (−2) = <b>−6</b>'],
      },
    ],
  });

  /* ================= Division ================= */

  /* Kugeln einzeln reihum auf Teller verteilen */
  function deal(scene, total, plates, per, xs, times, extra) {
    const radius = plates > 3 ? 0.72 : 0.95;
    const dishes = xs.map((x) => plate(scene, [x, -0.9, -0.35], radius));
    const all = Array.from({ length: total }, (_, i) => {
      const start = [((i % per.row) - (per.row - 1) / 2) * 0.46, 1.5 - Math.floor(i / per.row) * 0.46, 0];
      let end;
      if (i < plates * per.each) end = V.add([xs[i % plates], -0.9, 0], cluster(Math.floor(i / plates), per.each, radius * 0.47));
      else end = extra(i - plates * per.each);
      return { b: bead(scene, i < plates * per.each ? 'amber' : 'ice', 0.19), start, end, i };
    });
    return { all, dishes, update: (t) => all.forEach(({ b, start, end, i }) => {
      const at = times(i);
      b.pos = at === null ? start : fly(start, end, t, at, at + 0.7, 0.35);
    }) };
  }

  function verteilen(scene) {
    const d = deal(scene, 12, 3, { row: 6, each: 4 }, [-2.4, 0, 2.4], (i) => 1.5 + i * 0.5);
    ['Mia', 'Ben', 'Lea'].forEach((n, i) => number(scene, n, [[-2.4, 0, 2.4][i], -2.1, 0]));
    sparkle(scene);
    return (t) => {
      d.update(t);
      scene.calc(reached(t, [0.3, 3.4, 6, 8, 9]));
    };
  }

  function buendeln(scene) {
    const xs = [-2.4, 0, 2.4];
    const dishes = xs.map((x) => plate(scene, [x, -0.9, -0.35], 0.95));
    const all = Array.from({ length: 15 }, (_, i) => ({
      b: bead(scene, TONE[Math.floor(i / 5)], 0.19),
      start: [((i % 5) - 2) * 0.46, 1.5 - Math.floor(i / 5) * 0.46, 0],
      end: V.add([xs[Math.floor(i / 5)], -0.9, 0], cluster(i % 5, 5, 0.5)),
      at: 1.5 + Math.floor(i / 5) * 2.2 + (i % 5) * 0.08,
    }));
    const names = xs.map((x, i) => number(scene, 'Gruppe ' + (i + 1), [x, -2.1, 0]));
    sparkle(scene);
    return (t) => {
      all.forEach(({ b, start, end, at }) => { b.pos = fly(start, end, t, at, at + 1, 0.3); });
      dishes.forEach((p, i) => { p.alpha = names[i].visible = smooth(1.2 + i * 2.2, 1.6 + i * 2.2, t) > 0.5; p.alpha = smooth(1.2 + i * 2.2, 1.6 + i * 2.2, t); });
      scene.calc(reached(t, [0.3, 2.8, 5, 7.2, 8.2]));
    };
  }

  function rest(scene) {
    const xs = [-2.75, -1.2, 0.35, 1.9];
    const d = deal(scene, 14, 4, { row: 7, each: 3 }, xs, (i) => i < 12 ? 1.5 + i * 0.4 : 7, (k) => [3.25, -0.65 - k * 0.5, 0]);
    const r = number(scene, 'Rest', [3.25, -2.05, 0], 'cold');
    sparkle(scene);
    return (t) => {
      d.update(t);
      r.visible = t > 7.6;
      scene.calc(reached(t, [0.3, 3.2, 6.4, 7.8, 9]));
    };
  }

  function umkehr(scene) {
    const xs = [-2.4, 0, 2.4];
    xs.forEach((x) => plate(scene, [x, -0.7, -0.35], 0.95));
    const all = Array.from({ length: 12 }, (_, i) => ({
      b: bead(scene, TONE[i % 3], 0.22),
      home: V.add([xs[i % 3], -0.7, 0], cluster(Math.floor(i / 3), 4, 0.45)),
      pile: [((i % 6) - 2.5) * 0.55, 1.35 - Math.floor(i / 6) * 0.55, 0],
    }));
    const top = number(scene, '', [0, 2.05, 0], 'big');
    sparkle(scene);
    return (t) => {
      const back = smooth(4, 6, t);
      all.forEach(({ b, home, pile }, i) => {
        b.pos = t < 4 ? fly(pile, home, t, 1 + i * 0.12, 1.8 + i * 0.12, 0.3) : fly(home, pile, t, 4 + i * 0.1, 5 + i * 0.1, 0.5);
      });
      top.setText(back > 0.5 ? 'mal: zusammenlegen' : 'geteilt: verteilen');
      top.target = [0, back > 0.5 ? -2 : 2.05, 0];
      scene.calc(reached(t, [0.3, 3.2, 6.4, 7.8]));
    };
  }

  function grossGeteilt(scene) {
    /* 72 : 3 */
    const xs = [-2.4, 0, 2.4];
    xs.forEach((x) => plate(scene, [x, -0.85, -0.45], 1.12));
    const items = [];
    for (let r = 0; r < 7; r++) {
      for (let i = 0; i < 10; i++) {
        const start = [-1.85 + r * 0.45, 0.65 + i * 0.17, 0];
        const it = { b: bead(scene, 'amber', 0.082), start, moves: [] };
        if (r < 6) it.moves.push({ to: [xs[r % 3] - 0.5 + Math.floor(r / 3) * 0.24, -1.55 + i * 0.16, 0], at: 1.6 + r * 0.4 });
        else {
          it.moves.push({ to: [-1.3 + (i % 6) * 0.3, 1.5 - Math.floor(i / 6) * 0.3, 0], at: 5 });
          const k = i;
          it.moves.push({ to: null, k, at: 6.8 + k * 0.1 });
        }
        items.push(it);
      }
    }
    for (let i = 0; i < 2; i++) {
      const start = [1.75 + i * 0.3, 0.65, 0];
      items.push({ b: bead(scene, 'coral', 0.082), start, moves: [
        { to: [-1.3 + ((10 + i) % 6) * 0.3, 1.2, 0], at: 5 },
        { to: null, k: 10 + i, at: 6.8 + (10 + i) * 0.1 }] });
    }
    for (const it of items) {
      for (const m of it.moves) if (!m.to) m.to = [xs[m.k % 3] + 0.15 + (Math.floor(m.k / 3) % 2) * 0.24, -1.4 + Math.floor(m.k / 6) * 0.3, 0];
    }
    const sums = xs.map((x) => number(scene, 24, [x, -2.15, 0], 'big'));
    sparkle(scene);
    return (t) => {
      items.forEach(({ b, start, moves }) => {
        let from = start, pos = start;
        for (const m of moves) { if (t > m.at) pos = fly(from, m.to, t, m.at, m.at + 0.9, 0.2); from = m.to; }
        b.pos = pos;
      });
      sums.forEach((s) => { s.visible = t > 9; });
      scene.calc(reached(t, [0.3, 1.6, 4.4, 5.8, 8, 9.4]));
    };
  }

  WW.addLesson({
    flat: true,
    section: 'mathematik', topic: 'rechnen', id: 'division',
    title: 'Division', summary: 'Geteilt: gerecht verteilen',
    view: { radius: 1.6 },
    art: sign([[-1.1, 0], [-0.55, 0], [0, 0], [0.55, 0], [1.1, 0], [0, 0.8], [0, -0.8]], 'green'),
    steps: [
      {
        title: 'Gerecht verteilen',
        text: '<p><b>Dividieren</b> heißt: <b>gerecht aufteilen</b>. Das Zeichen dafür ist <b>:</b> und heißt „geteilt durch“.</p><p>Das Ergebnis heißt <b>Quotient</b>.</p>',
        scene: verteilen, view: { radius: 2.55, pitch: 0.06, target: [0, -0.15, 0] },
        calc: ['12 : 3 = ?', 'Reihum bekommt jeder eine Kugel.', 'Immer weiter …', 'Jeder hat 4 Kugeln.', '12 : 3 = <b>4</b>'],
      },
      {
        title: 'Gruppen bilden',
        text: '<p>Du kannst auch fragen: <b>Wie oft passt</b> eine Zahl in die andere?</p>',
        scene: buendeln, view: { radius: 2.55, pitch: 0.06, target: [0, -0.15, 0] },
        calc: ['15 : 5 = ?', '1. Gruppe: 15 − 5 = 10', '2. Gruppe: 10 − 5 = 5', '3. Gruppe: 5 − 5 = 0', '15 : 5 = <b>3</b>'],
      },
      {
        title: 'Wenn etwas übrig bleibt',
        text: '<p>Manchmal geht es nicht genau auf. Was übrig bleibt, heißt <b>Rest</b>.</p>',
        scene: rest, view: { radius: 2.55, pitch: 0.06, target: [0.1, -0.15, 0] },
        calc: ['14 : 4 = ?', 'Verteile reihum auf 4 Teller.', 'Jeder Teller hat 3: 4 · 3 = 12', '14 − 12 = 2 bleiben übrig.', '14 : 4 = <b>3 Rest 2</b>'],
      },
      {
        title: 'Mal und geteilt gehören zusammen',
        text: '<p>Geteilt ist das <b>Gegenteil</b> von Mal. So kannst du jede Aufgabe <b>überprüfen</b>.</p>',
        fact: 'Durch 0 kann man nicht teilen. Auf null Teller kann man nichts verteilen.',
        scene: umkehr, view: { radius: 2.55, pitch: 0.06 },
        calc: ['12 : 3 = ?', '12 : 3 = <b>4</b>', 'Probe: 4 · 3 = 12', 'Es stimmt!'],
      },
      {
        title: 'Große Zahlen teilen',
        text: '<p>Teile zuerst die <b>Zehner</b>. Bleibt ein Zehner übrig, tausche ihn in <b>10 Einer</b> und teile weiter.</p>',
        scene: grossGeteilt, view: { radius: 2.6, pitch: 0.03, target: [0, 0, 0] },
        calc: ['72 : 3 = ?', '7 Zehner : 3 = 2 Zehner, Rest 1 Zehner', 'Jeder Teller: 20', 'Übrig: 1 Zehner und 2 Einer = 12', '12 : 3 = 4', '72 : 3 = 20 + 4 = <b>24</b>'],
        written: ' 72 : 3 = 24\n−6\n ──\n 12\n−12\n ──\n  0',
      },
    ],
  });
})(window.WW);
