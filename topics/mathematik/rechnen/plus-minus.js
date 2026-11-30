/* Unterthemen: Mathematik › Rechnen › Addition und Subtraktion */
(function (WW) {
  'use strict';
  const { models, V, smooth } = WW;
  const { bead, fly, plate, number, numberLine, jumper, sparkle, reached, sign } = models.math;

  const view = { radius: 2.5, pitch: 0.08 };

  /* Zehnerfeld: Platz k (0..19) in zwei Feldern mit je 2 Reihen zu 5 */
  const frameSlot = (k) => [((k % 5) - 2) * 0.55 + (k < 10 ? -1.65 : 1.65), (Math.floor(k / 5) % 2) ? -0.35 : 0.35, 0];
  function tenFrames(scene) {
    for (let k = 0; k < 20; k++) {
      const spot = bead(scene, 'ice', 0.06);
      spot.pos = V.add(frameSlot(k), [0, 0, -0.25]);
    }
  }

  /* Plätze für Zehnerstangen und Einer */
  const rodSlot = (rod, i, x0) => [x0 + rod * 0.36, -1.3 + i * 0.27, 0];
  const unitSlot = (i, x0) => [x0 + (i % 5) * 0.34, -1.3 + Math.floor(i / 5) * 0.34, 0];

  /* ================= Addition ================= */

  function zusammenlegen(scene) {
    plate(scene, [0, -0.1, -0.35], 1.75);
    const all = Array.from({ length: 7 }, (_, i) => {
      const b = bead(scene, i < 3 ? 'amber' : 'coral', 0.27);
      b.start = i < 3 ? [-3 + (i % 2) * 0.65, 0.75 - i * 0.65, 0] : [2.45 + ((i - 3) % 2) * 0.65, 0.7 - Math.floor((i - 3) / 2) * 0.8, 0];
      b.end = i < 4 ? [(i - 1.5) * 0.65, 0.3, 0] : [(i - 5) * 0.65, -0.5, 0];
      return b;
    });
    const count = number(scene, '', [0, 1.75, 0], 'big');
    sparkle(scene);
    return (t) => {
      let n = 0;
      all.forEach((b, i) => {
        const at = i < 3 ? 1.5 + i * 0.3 : 3.5 + (i - 3) * 0.8;
        b.pos = fly(b.start, b.end, t, at, at + 0.8);
        if (t > at + 0.7) n++;
      });
      count.setText(String(n));
      count.visible = n > 0;
      scene.calc(reached(t, [0.3, 3, 6.6, 7.6]));
    };
  }

  function plusStrahl(scene) {
    const x = numberLine(scene, 0, 10, { y: -0.3 });
    const go = jumper(scene, x, 5, 3, -0.3);
    sparkle(scene);
    return (t) => {
      const n = go(t, 2, 1.2);
      scene.calc(t < 1 ? 1 : 2 + Math.min(n, 3) + (t > 6.4));
    };
  }

  function ueberZehnPlus(scene) {
    tenFrames(scene);
    const all = Array.from({ length: 13 }, (_, i) => {
      const b = bead(scene, i < 8 ? 'amber' : 'coral', 0.2);
      b.start = i < 8 ? frameSlot(i) : [-0.8 + (i - 8) * 0.55, 1.55, 0];
      b.end = i < 8 ? frameSlot(i) : i < 10 ? frameSlot(i) : frameSlot(i);
      return b;
    });
    sparkle(scene);
    return (t) => {
      all.forEach((b, i) => {
        const at = i < 10 ? 2.2 + (i - 8) * 0.4 : 4.8 + (i - 10) * 0.4;
        b.pos = i < 8 ? b.start : fly(b.start, b.end, t, at, at + 0.9);
      });
      scene.calc(reached(t, [0.3, 3.6, 6.6, 7.8]));
    };
  }

  function schriftlichPlus(scene) {
    /* 27 + 15 */
    const items = [];
    const add = (tone, start, end, at) => { const b = bead(scene, tone, 0.125); items.push({ b, start, end, at }); return b; };
    for (let r = 0; r < 2; r++) for (let i = 0; i < 10; i++) add('amber', rodSlot(r, i, -3.1), rodSlot(r, i, -3.1), 0);
    for (let i = 0; i < 10; i++) add('coral', rodSlot(0, i, -1.7), rodSlot(2, i, -3.1), 7.2);
    /* Einer: 7 + 5 = 12, davon werden 10 zu einer neuen Stange */
    for (let i = 0; i < 12; i++) {
      const start = i < 7 ? unitSlot(i, 0.2) : unitSlot(i - 7, 2.15);
      const together = unitSlot(i, 0.6);
      const b = add(i < 7 ? 'amber' : 'coral', start, together, 1.5 + (i > 6 ? 0.4 : 0));
      if (i < 10) items[items.length - 1].then = { to: rodSlot(3, i, -3.1), at: 4.2 + i * 0.07 };
      else items[items.length - 1].then = { to: unitSlot(i - 10, 0.6), at: 5.4 };
      b.fresh = i < 10;
    }
    const a = number(scene, 'Zehner', [-2.55, 1.75, 0]);
    number(scene, 'Einer', [1.4, 1.75, 0]);
    sparkle(scene);
    return (t) => {
      items.forEach(({ b, start, end, at, then }) => {
        let p = at ? fly(start, end, t, at, at + 1) : start;
        if (then && t > then.at) p = fly(end, then.to, t, then.at, then.at + 1);
        b.pos = p;
        if (b.fresh) b.tone(t > 5.2 ? 'green' : b.pos[0] > 1.5 ? 'coral' : 'amber');
      });
      a.visible = true;
      scene.calc(reached(t, [0.3, 3, 5.6, 8.4, 9.4]));
    };
  }

  function plusNegativ(scene) {
    const x = numberLine(scene, -5, 5, { y: -0.3, spacing: 0.64 });
    const go = jumper(scene, x, -3, 5, -0.3);
    sparkle(scene);
    return (t) => {
      const n = go(t, 2, 1);
      scene.calc(t < 1 ? 1 : 2 + (n >= 3) + (n >= 5) + (t > 7.8));
    };
  }

  WW.addLesson({
    flat: true,
    section: 'mathematik', topic: 'rechnen', id: 'addition',
    title: 'Addition', summary: 'Plus: Es kommt etwas dazu',
    view: { radius: 1.6 },
    art: sign([[0, 0], [-0.55, 0], [-1.1, 0], [0.55, 0], [1.1, 0], [0, 0.55], [0, 1.1], [0, -0.55], [0, -1.1]]),
    steps: [
      {
        title: 'Zusammenlegen',
        text: '<p><b>Addieren</b> heißt: etwas kommt <b>dazu</b>. Das Zeichen dafür ist <b>+</b>.</p><p>Das Ergebnis heißt <b>Summe</b>.</p>',
        scene: zusammenlegen, view,
        calc: ['3 + 4 = ?', 'Hier sind 3 Kugeln.', 'Zähle weiter: 4, 5, 6, 7', '3 + 4 = <b>7</b>'],
      },
      {
        title: 'Am Zahlenstrahl',
        text: '<p>Bei <b>Plus</b> springst du nach <b>rechts</b>.</p><p>Starte bei der ersten Zahl und mache so viele Sprünge, wie die zweite Zahl sagt.</p>',
        fact: 'Beim Addieren darfst du die Zahlen tauschen: 5 + 3 ist genauso viel wie 3 + 5.',
        scene: plusStrahl, view,
        calc: ['5 + 3 = ?', 'Start bei 5', '1. Sprung: 6', '2. Sprung: 7', '3. Sprung: 8', '5 + 3 = <b>8</b>'],
      },
      {
        title: 'Über den Zehner',
        text: '<p>Ein Trick: Fülle zuerst den <b>Zehner</b> voll. Dann rechne den Rest dazu.</p>',
        scene: ueberZehnPlus, view,
        calc: ['8 + 5 = ?', 'Erst bis 10: 8 + <b>2</b> = 10', 'Rest von der 5: 10 + <b>3</b> = 13', '8 + 5 = <b>13</b>'],
      },
      {
        title: 'Zehner und Einer',
        text: '<p>Bei größeren Zahlen rechnest du zuerst die <b>Einer</b>, dann die <b>Zehner</b>.</p><p>Werden es mehr als 9 Einer, tauschst du 10 Einer in <b>1 Zehner</b>. Das ist der <b>Übertrag</b>.</p>',
        scene: schriftlichPlus, view: { radius: 2.55, pitch: 0.05 },
        calc: ['27 + 15 = ?', 'Einer: 7 + 5 = 12', '12 sind 1 Zehner und 2 Einer. Merke <b>1</b>.', 'Zehner: 2 + 1 + 1 = 4', '27 + 15 = <b>42</b>'],
        written: '   27\n+  15\n   1\n  ───\n   42',
      },
      {
        title: 'Plus mit Minuszahlen',
        text: '<p>Auch wenn du <b>unter null</b> startest, geht Plus nach <b>rechts</b>.</p>',
        fact: 'Beispiel: Draußen sind −3 Grad, und es wird 5 Grad wärmer.',
        scene: plusNegativ, view,
        calc: ['−3 + 5 = ?', 'Start bei −3', '3 Sprünge bis zur 0', 'Noch 2 Sprünge: 2', '−3 + 5 = <b>2</b>'],
      },
    ],
  });

  /* ================= Subtraktion ================= */

  function wegnehmen(scene) {
    plate(scene, [-0.9, -0.1, -0.35], 1.65);
    const all = Array.from({ length: 7 }, (_, i) => {
      const b = bead(scene, 'amber', 0.27);
      b.start = i < 4 ? [-0.9 + (i - 1.5) * 0.65, 0.3, 0] : [-0.9 + (i - 5) * 0.65, -0.5, 0];
      return b;
    });
    const count = number(scene, 7, [-0.9, 1.9, 0], 'big');
    sparkle(scene);
    return (t) => {
      let left = 7;
      for (let k = 0; k < 3; k++) {
        const i = 6 - k, at = 2 + k * 1.4;
        const b = all[i];
        b.pos = fly(b.start, [2.3 + k * 0.65, -0.9, 0], t, at, at + 1, 0.9);
        if (t > at) b.tone('ice');
        else b.tone('amber');
        if (t > at + 0.5) left--;
      }
      all.slice(0, 4).forEach((b) => { b.pos = b.start; });
      count.setText(String(left));
      scene.calc(reached(t, [0.3, 1.4, 5.6, 6.8]));
    };
  }

  function minusStrahl(scene) {
    const x = numberLine(scene, 0, 10, { y: -0.3 });
    const go = jumper(scene, x, 9, -4, -0.3);
    sparkle(scene);
    return (t) => {
      const n = go(t, 2, 1.2);
      scene.calc(t < 1 ? 1 : 2 + (n >= 2) + (n >= 4) + (t > 7.4));
    };
  }

  function ueberZehnMinus(scene) {
    tenFrames(scene);
    const all = Array.from({ length: 13 }, (_, i) => bead(scene, 'amber', 0.2));
    sparkle(scene);
    return (t) => {
      all.forEach((b, i) => {
        const k = 12 - i;           /* Reihenfolge beim Wegnehmen */
        const at = k < 3 ? 2 + k * 0.35 : 4.6 + (k - 3) * 0.45;
        const goes = k < 5;
        b.pos = goes ? fly(frameSlot(i), [1 + k * 0.5, -1.6, 0], t, at, at + 0.9, 0.7) : frameSlot(i);
        b.tone(goes && t > at ? 'ice' : 'amber');
      });
      scene.calc(reached(t, [0.3, 3.6, 6.4, 7.6]));
    };
  }

  function schriftlichMinus(scene) {
    /* 42 − 17: eine Zehnerstange wird zu 10 Einern */
    const items = [];
    for (let r = 0; r < 4; r++) {
      for (let i = 0; i < 10; i++) {
        const home = rodSlot(r, i, -3.1);
        const it = { b: bead(scene, 'amber', 0.125), moves: [], home };
        if (r === 3) it.moves.push({ to: unitSlot(i + 2, 0.4), at: 2.2 + i * 0.07 });
        if (r === 2) it.moves.push({ to: [-1.35, -1.3 + i * 0.27, 0], at: 7.2 + i * 0.03, gone: true });
        items.push(it);
      }
    }
    for (let i = 0; i < 2; i++) items.push({ b: bead(scene, 'amber', 0.125), moves: [], home: unitSlot(i, 0.4) });
    [11, 10, 9, 8, 7, 6, 5].forEach((slot, n) => {
      const it = slot < 2 ? items[40 + slot] : items[30 + slot - 2];
      it.moves.push({ to: [1.9 + (n % 4) * 0.32, 0.4 + Math.floor(n / 4) * 0.32, 0], at: 4.8 + n * 0.12, gone: true });
    });
    number(scene, 'Zehner', [-2.55, 1.75, 0]);
    number(scene, 'Einer', [1.1, 1.75, 0]);
    sparkle(scene);
    return (t) => {
      items.forEach(({ b, home, moves }) => {
        let from = home, pos = home, cold = false;
        for (const m of moves) {
          if (t > m.at) { pos = fly(from, m.to, t, m.at, m.at + 1); cold = !!m.gone; }
          from = m.to;
        }
        b.pos = pos;
        b.tone(cold ? 'ice' : 'amber');
        b.alpha = cold ? 0.5 : 1;
      });
      scene.calc(reached(t, [0.3, 1.8, 3.8, 6.4, 8.4, 9.4]));
    };
  }

  function minusUnterNull(scene) {
    const x = numberLine(scene, -5, 5, { y: -0.3, spacing: 0.64 });
    const go = jumper(scene, x, 3, -5, -0.3);
    sparkle(scene);
    return (t) => {
      const n = go(t, 2, 1);
      scene.calc(t < 1 ? 1 : 2 + (n >= 3) + (n >= 5) + (t > 7.8));
    };
  }

  WW.addLesson({
    flat: true,
    section: 'mathematik', topic: 'rechnen', id: 'subtraktion',
    title: 'Subtraktion', summary: 'Minus: Es wird weniger',
    view: { radius: 1.6 },
    art: sign([[-1.1, 0], [-0.55, 0], [0, 0], [0.55, 0], [1.1, 0]], 'ice'),
    steps: [
      {
        title: 'Wegnehmen',
        text: '<p><b>Subtrahieren</b> heißt: etwas <b>wegnehmen</b>. Das Zeichen dafür ist <b>−</b>.</p><p>Das Ergebnis heißt <b>Differenz</b>.</p>',
        scene: wegnehmen, view,
        calc: ['7 − 3 = ?', 'Nimm 3 Kugeln weg.', 'Es bleiben 4.', '7 − 3 = <b>4</b>'],
      },
      {
        title: 'Am Zahlenstrahl',
        text: '<p>Bei <b>Minus</b> springst du nach <b>links</b>.</p>',
        fact: 'Prüfe mit Plus: 5 + 4 = 9. Dann stimmt 9 − 4 = 5.',
        scene: minusStrahl, view,
        calc: ['9 − 4 = ?', 'Start bei 9', '2 Sprünge: 7', '4 Sprünge: 5', '9 − 4 = <b>5</b>'],
      },
      {
        title: 'Über den Zehner',
        text: '<p>Nimm zuerst so viel weg, dass genau <b>10</b> übrig sind. Dann nimm den Rest weg.</p>',
        scene: ueberZehnMinus, view,
        calc: ['13 − 5 = ?', 'Erst bis 10: 13 − <b>3</b> = 10', 'Rest von der 5: 10 − <b>2</b> = 8', '13 − 5 = <b>8</b>'],
      },
      {
        title: 'Zehner und Einer',
        text: '<p>Reichen die Einer nicht, tauschst du <b>1 Zehner</b> in <b>10 Einer</b>. Man sagt: Du <b>entbündelst</b>.</p>',
        fact: 'In der Schule lernst du vielleicht auch ein anderes Verfahren zum schriftlichen Minusrechnen. Das Ergebnis ist dasselbe.',
        scene: schriftlichMinus, view: { radius: 2.55, pitch: 0.05 },
        calc: ['42 − 17 = ?', '2 Einer minus 7 geht nicht.', '1 Zehner → 10 Einer: jetzt 12 Einer', 'Einer: 12 − 7 = 5', 'Zehner: 3 − 1 = 2', '42 − 17 = <b>25</b>'],
        written: '   3 12\n   4  2\n−  1  7\n   ────\n   2  5',
      },
      {
        title: 'Unter null',
        text: '<p>Nimmst du mehr weg, als du hast, landest du bei den <b>negativen Zahlen</b>.</p>',
        fact: 'Das ist wie bei Schulden: Du hast 3 Euro und brauchst 5. Dann fehlen dir 2 Euro.',
        scene: minusUnterNull, view,
        calc: ['3 − 5 = ?', 'Start bei 3', '3 Sprünge bis zur 0', 'Noch 2 Sprünge: −2', '3 − 5 = <b>−2</b>'],
      },
    ],
  });
})(window.WW);
