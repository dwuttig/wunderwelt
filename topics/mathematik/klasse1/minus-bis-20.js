/* Unterthema: Mathematik › Mathe Klasse 1 › Minus bis 20
   Wegnehmen, Rückwärtszählen, Ergänzen, Plus und Minus als Familie, über die Zehn.
   Die Bilder laufen einmal ab. */
(function (WW) {
  'use strict';
  const { models, V } = WW;
  const { bead, fly, plate, number, numberLine, jumper, sparkle, reached, sign } = models.math;
  const F = WW.flat;
  const view = { radius: 2.5, pitch: 0.05 };

  /* Zehnerfeld: Platz k (0..9) in 2 Reihen zu 5 */
  const slot = (k, cx, cy) => [cx + ((k % 5) - 2) * 0.55, cy + (k < 5 ? 0.3 : -0.3), 0];

  /* 9 Kugeln im Zehnerfeld, 4 werden weggenommen */
  function wegnehmen(scene) {
    scene.add(F.rect({ pos: [0, 0.2, -0.3], w: 3.1, h: 1.45, color: '#a9d6e6', radius: 0.12, stroke: '#e8b078' }));
    for (let k = 0; k < 10; k++) bead(scene, 'ice', 0.06).pos = V.add(slot(k, 0, 0.2), [0, 0, -0.2]);
    const all = Array.from({ length: 9 }, (_, i) => {
      const gone = i >= 5;
      const b = bead(scene, gone ? 'coral' : 'amber', 0.2);
      b.home = slot(i, 0, 0.2);
      b.at = 1 + i * 0.12;
      b.out = [3.3, 1.7 - (i - 5) * 0.2, 0];
      b.leave = 4.2 + (i - 5) * 0.5;
      b.gone = gone;
      return b;
    });
    const left = number(scene, '5', [0, -1.2, 0], 'big');
    sparkle(scene);
    return (t) => {
      all.forEach((b) => {
        b.pos = t < b.at + 0.7 ? fly([b.home[0], 3.2, 0], b.home, t, b.at, b.at + 0.5, 0) : b.gone ? fly(b.home, b.out, t, b.leave, b.leave + 0.8, 0.4) : b.home;
        b.visible = t > b.at && !(b.gone && t > b.leave + 0.8);
      });
      left.visible = t > 6.8;
      scene.calc(reached(t, [0.3, 1.8, 4.2, 6.8]));
    };
  }

  /* Rückwärts hüpfen */
  function rueckwaerts(scene) {
    const x = numberLine(scene, 5, 12, { y: -0.3, spacing: 0.75 });
    const go = jumper(scene, x, 11, -4, -0.3);
    sparkle(scene);
    return (t) => {
      const n = go(t, 2, 1);
      scene.calc(t < 1 ? 1 : 2 + (n >= 2) + (n >= 4) + (t > 6.6));
    };
  }

  /* Ergänzen: Wie weit ist es von 9 bis 12? */
  function ergaenzen(scene) {
    const x = numberLine(scene, 8, 13, { y: -0.3, spacing: 0.9 });
    const go = jumper(scene, x, 9, 3, -0.3);
    number(scene, '12 − 9', [0, 1.7, 0], 'big');
    sparkle(scene);
    return (t) => {
      go(t, 2, 1);
      scene.calc(reached(t, [0.3, 2, 5.2, 6.6]));
    };
  }

  /* Plus und Minus gehören zusammen: 3, 5 und 8 */
  function familie(scene) {
    plate(scene, [-1.3, 0.3, -0.35], 1.05);
    plate(scene, [1.3, 0.3, -0.35], 1.05);
    const spot = (i, cx) => [cx + ((i % 3) - 1) * 0.42, 0.7 - Math.floor(i / 3) * 0.45, 0];
    const left = Array.from({ length: 3 }, (_, i) => ({ b: bead(scene, 'amber', 0.22), end: spot(i, -1.3), at: 1 + i * 0.3 }));
    const right = Array.from({ length: 5 }, (_, i) => ({ b: bead(scene, 'coral', 0.22), end: spot(i, 1.3), at: 2.4 + i * 0.3 }));
    const lines = ['3 + 5 = 8', '5 + 3 = 8', '8 − 5 = 3', '8 − 3 = 5'].map((s, i) => number(scene, s, [(i % 2 ? 1.25 : -1.25), -1.3 - Math.floor(i / 2) * 0.6, 0], 'big'));
    sparkle(scene);
    return (t) => {
      [...left, ...right].forEach(({ b, end, at }) => { b.pos = fly([end[0], 3.2, 0], end, t, at, at + 0.6, 0); b.visible = t > at; });
      lines.forEach((l, i) => { l.visible = t > 4.6 + i * 0.9; });
      scene.calc(reached(t, [0.3, 2.4, 4.6, 8.2]));
    };
  }

  /* Über die Zehn: 14 − 6 */
  function ueberDieZehn(scene) {
    const x = numberLine(scene, 6, 14, { y: -0.3, spacing: 0.68 });
    const go = jumper(scene, x, 14, -6, -0.3);
    number(scene, 'Zehn', [x(10), 0.75, 0]);
    sparkle(scene);
    return (t) => {
      go(t, 2, 0.9);
      scene.calc(reached(t, [0.3, 2, 5, 8.6]));
    };
  }

  WW.addLesson({
    flat: true,
    section: 'mathematik', topic: 'klasse1', id: 'minus-bis-20',
    title: 'Minus bis 20', summary: 'Wegnehmen, rückwärts und ergänzen',
    view: { radius: 1.6 },
    art: sign([[-1.1, 0], [-0.55, 0], [0, 0], [0.55, 0], [1.1, 0]], 'ice'),
    steps: [
      {
        title: 'Wegnehmen',
        text: '<p><b>Minus</b> heißt: etwas <b>wegnehmen</b>. Das Zeichen dafür ist <b>−</b>.</p><p>Du hast 9 Kugeln und nimmst 4 weg. Dann bleiben <b>5</b> übrig.</p>',
        scene: wegnehmen, view,
        calc: ['9 − 4 = ?', '9 Kugeln liegen im Feld.', 'Nimm 4 Kugeln weg.', '9 − 4 = <b>5</b>'],
      },
      {
        title: 'Rückwärts zählen',
        text: '<p>Bei <b>Minus</b> zählst du <b>rückwärts</b>. Du hüpfst auf dem Zahlenstrahl nach <b>links</b>.</p><p>Von 11 vier Schritte zurück: 10, 9, 8, <b>7</b>.</p>',
        fact: 'Zähle die Sprünge mit den Fingern mit. Dann weißt du, wann du anhalten musst.',
        scene: rueckwaerts, view,
        calc: ['11 − 4 = ?', 'Start bei 11', '2 Sprünge zurück: 9', '4 Sprünge zurück: 7', '11 − 4 = <b>7</b>'],
      },
      {
        title: 'Ergänzen',
        text: '<p>Manchmal ist <b>ergänzen</b> leichter als wegnehmen. Frage dich: Wie viel fehlt von der kleinen bis zur großen Zahl?</p><p>Von <b>9</b> bis <b>12</b> sind es <b>3</b> Schritte. Also ist 12 − 9 = 3.</p>',
        fact: 'Das ist praktisch, wenn die beiden Zahlen nah beieinander liegen.',
        scene: ergaenzen, view,
        calc: ['12 − 9 = ?', 'Start bei 9. Wie weit bis 12?', '3 Schritte nach rechts', '12 − 9 = <b>3</b>'],
      },
      {
        title: 'Plus und Minus gehören zusammen',
        text: '<p>Drei Zahlen bilden eine <b>Familie</b>: 3, 5 und 8. Aus ihnen machst du <b>vier Aufgaben</b>: zwei mit Plus und zwei mit Minus.</p><p>Mit Plus kannst du jede Minusaufgabe <b>prüfen</b>.</p>',
        fact: 'Rechne 8 − 5 = 3? Probe: 3 + 5 = 8. Es stimmt.',
        scene: familie, view,
        calc: ['Die Familie 3, 5 und 8', '3 Kugeln und 5 Kugeln', 'Plus: 3 + 5 = 8 und 5 + 3 = 8', 'Minus: 8 − 5 = 3 und 8 − 3 = 5'],
      },
      {
        title: 'Über die Zehn',
        text: '<p>Geht es über die <b>Zehn</b> hinweg, rechnest du in zwei Schritten. Erst bis zur 10, dann den Rest.</p><p>Bei <b>14 − 6</b> sind es erst 4 Schritte bis <b>10</b>. Dann noch 2 weiter.</p>',
        fact: 'Dieser Trick hilft dir später auch bei großen Zahlen.',
        scene: ueberDieZehn, view,
        calc: ['14 − 6 = ?', 'Erst bis zur Zehn: 14 − <b>4</b> = 10', 'Rest von der 6: 6 − 4 = <b>2</b>', '10 − 2 = <b>8</b>'],
      },
    ],
  });
})(window.WW);
