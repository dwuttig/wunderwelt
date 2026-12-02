/* Unterthema: Mathematik › Mathe Klasse 1 › Zählen bis 20
   Zählen, Zehnerfeld, Würfelbilder, Mengen vergleichen. Die Bilder laufen einmal ab. */
(function (WW) {
  'use strict';
  const { models, V } = WW;
  const { bead, fly, plate, number, sparkle, reached, sign } = models.math;
  const F = WW.flat;
  const view = { radius: 2.5, pitch: 0.05 };

  /* Zehnerfeld: Platz k (0..9) in 2 Reihen zu 5, Mitte bei cx, cy */
  const slot = (k, cx, cy) => [cx + ((k % 5) - 2) * 0.55, cy + (k < 5 ? 0.3 : -0.3), 0];
  function frame(scene, cx, cy) {
    scene.add(F.rect({ pos: [cx, cy, -0.3], w: 3.1, h: 1.45, color: '#a9d6e6', radius: 0.12, stroke: '#e8b078' }));
    for (let k = 0; k < 10; k++) bead(scene, 'ice', 0.06).pos = V.add(slot(k, cx, cy), [0, 0, -0.2]);
  }

  /* Eine Zahl nach der anderen */
  function zaehlen(scene) {
    const home = (i) => [((i % 10) - 4.5) * 0.52, i < 10 ? 0.55 : -0.9, 0];
    const all = Array.from({ length: 20 }, (_, i) => {
      const b = bead(scene, i < 10 ? 'amber' : 'coral', 0.2);
      b.home = home(i); b.at = 1 + i * 0.4;
      return b;
    });
    const tags = all.map((b, i) => number(scene, i + 1, [b.home[0], b.home[1] - 0.4, 0]));
    const ten = number(scene, '10', [0, 1.5, 0], 'big');
    const twenty = number(scene, '20', [0, -1.95, 0], 'big');
    sparkle(scene);
    return (t) => {
      all.forEach((b, i) => {
        b.pos = fly([b.home[0], 3.2, 0], b.home, t, b.at, b.at + 0.5, 0);
        b.visible = t > b.at;
        tags[i].visible = t > b.at + 0.4;
      });
      ten.visible = t > 5.2; twenty.visible = t > 9.4;
      scene.calc(reached(t, [0.3, 1.2, 5.2, 9.4]));
    };
  }

  /* 10 füllen das erste Feld, der Rest kommt ins zweite */
  function zehnerFeld(scene) {
    frame(scene, 0, 0.95); frame(scene, 0, -0.85);
    const all = Array.from({ length: 17 }, (_, i) => {
      const b = bead(scene, i < 10 ? 'amber' : 'coral', 0.2);
      b.end = i < 10 ? slot(i, 0, 0.95) : slot(i - 10, 0, -0.85);
      b.at = 1 + i * 0.35;
      return b;
    });
    const a = number(scene, '10', [2.0, 0.95, 0]);
    const b7 = number(scene, '7', [2.0, -0.85, 0]);
    const sum = number(scene, '10 + 7 = 17', [0, 2.2, 0], 'big');
    sparkle(scene);
    return (t) => {
      all.forEach((b) => { b.pos = fly([b.end[0], 3.2, 0], b.end, t, b.at, b.at + 0.5, 0); b.visible = t > b.at; });
      a.visible = t > 4.8; b7.visible = t > 7.4; sum.visible = t > 7.8;
      scene.calc(reached(t, [0.3, 1, 4.8, 7.8]));
    };
  }

  /* Augenzahl der Würfel: Lage der Punkte */
  const PIPS = {
    1: [[0, 0]],
    2: [[-1, 1], [1, -1]],
    3: [[-1, 1], [0, 0], [1, -1]],
    4: [[-1, 1], [1, 1], [-1, -1], [1, -1]],
    5: [[-1, 1], [1, 1], [0, 0], [-1, -1], [1, -1]],
    6: [[-1, 1], [1, 1], [-1, 0], [1, 0], [-1, -1], [1, -1]],
  };
  function wuerfel(scene) {
    const dice = [1, 2, 3, 4, 5, 6].map((n, i) => {
      const x = ((i % 3) - 1) * 1.6, y = i < 3 ? 0.95 : -1.15;
      const g = scene.add(F.group({ pos: [x, y, 0] }));
      g.add(F.rect({ w: 1.15, h: 1.15, color: '#f4ecd8', radius: 0.2, stroke: '#e8b078' }));
      PIPS[n].forEach((p) => g.add(F.disc({ pos: [p[0] * 0.3, p[1] * 0.3, 0], r: 0.11, color: n === 6 ? '#58b8e0' : '#f0766a', glow: 0.2 })));
      return { g, tag: number(scene, n, [x, y - 0.8, 0]), at: 1 + i * 1.1 };
    });
    sparkle(scene);
    return (t) => {
      dice.forEach(({ g, tag, at }) => { g.visible = t > at; g.alpha = Math.min(1, (t - at) * 2); tag.visible = t > at + 0.5; });
      scene.calc(reached(t, [0.3, 1, 4.2, 8]));
    };
  }

  /* Wo ist mehr? 8 gegen 5 */
  function vergleichen(scene) {
    plate(scene, [-1.35, -0.1, -0.35], 1.2);
    plate(scene, [1.35, -0.1, -0.35], 1.2);
    const spot = (i, cx) => [cx + ((i % 4) - 1.5) * 0.4, 0.4 - Math.floor(i / 4) * 0.5, 0];
    const left = Array.from({ length: 8 }, (_, i) => ({ b: bead(scene, 'amber', 0.22), end: spot(i, -1.35), at: 1 + i * 0.25 }));
    const right = Array.from({ length: 5 }, (_, i) => ({ b: bead(scene, 'coral', 0.22), end: spot(i, 1.35), at: 4 + i * 0.25 }));
    const nl = number(scene, '8', [-1.35, -1.55, 0], 'big');
    const nr = number(scene, '5', [1.35, -1.55, 0], 'big');
    const more = number(scene, '8 ist mehr als 5', [0, 1.95, 0], 'big');
    sparkle(scene);
    return (t) => {
      [...left, ...right].forEach(({ b, end, at }) => { b.pos = fly([end[0], 3.2, 0], end, t, at, at + 0.6, 0); b.visible = t > at; });
      nl.visible = t > 3.2; nr.visible = t > 5.6; more.visible = t > 6.6;
      scene.calc(reached(t, [0.3, 3.2, 5.6, 6.8]));
    };
  }

  WW.addLesson({
    flat: true,
    section: 'mathematik', topic: 'klasse1', id: 'zaehlen-bis-20',
    title: 'Zählen bis 20', summary: 'Mengen, Zehnerfeld und Würfel',
    view: { radius: 1.6 },
    art: sign([[-1.1, 0.4], [-0.55, 0.4], [0, 0.4], [0.55, 0.4], [1.1, 0.4], [-1.1, -0.4], [-0.55, -0.4], [0, -0.4]], 'coral'),
    steps: [
      {
        title: 'Eins, zwei, drei …',
        text: '<p>Beim <b>Zählen</b> sagst du zu jedem Ding eine Zahl. Immer eins weiter: 1, 2, 3 …</p><p>Zehn Kugeln sind eine volle Reihe. Dann geht es mit <b>11</b> weiter, bis <b>20</b>.</p>',
        fact: 'Zeige beim Zählen mit dem Finger auf jedes Ding. So zählst du keins doppelt.',
        scene: zaehlen, view,
        calc: ['Wie viele Kugeln sind es?', 'Zähle jede Kugel einmal.', 'Die erste Reihe hat <b>10</b> Kugeln.', 'Mit der zweiten Reihe sind es <b>20</b>.'],
      },
      {
        title: 'Das Zehnerfeld',
        text: '<p>Das <b>Zehnerfeld</b> hat 10 Plätze, in zwei Reihen zu je 5. So siehst du eine Menge auf einen Blick.</p><p>Ist das erste Feld voll, brauchst du ein zweites. <b>17</b> sind also 10 und 7.</p>',
        scene: zehnerFeld, view,
        calc: ['Wie viele sind es?', 'Das erste Feld ist voll: <b>10</b>.', 'Im zweiten Feld liegen 7.', '10 + 7 = <b>17</b>'],
      },
      {
        title: 'Würfelbilder',
        text: '<p>Auf einem Würfel sind die <b>Punkte</b> immer gleich angeordnet. Du musst sie nicht zählen, du erkennst sie sofort.</p><p>Zwei Würfel zusammen zeigen höchstens <b>12</b>.</p>',
        fact: 'Auf gegenüberliegenden Seiten eines Würfels ergeben die Punkte immer 7: 1 und 6, 2 und 5, 3 und 4.',
        scene: wuerfel, view,
        calc: ['Würfelbilder erkennen', 'Die 1 hat einen Punkt in der Mitte.', 'Die 4 hat in jeder Ecke einen Punkt.', 'Die 6 hat zwei volle Reihen.'],
      },
      {
        title: 'Mehr oder weniger?',
        text: '<p>Welche Menge ist <b>größer</b>? Lege beide Mengen nebeneinander und zähle.</p><p><b>8</b> Kugeln sind <b>mehr</b> als <b>5</b> Kugeln. Und 5 sind <b>weniger</b> als 8.</p>',
        scene: vergleichen, view,
        calc: ['Wo sind mehr Kugeln?', 'Links liegen 8 Kugeln.', 'Rechts liegen 5 Kugeln.', '8 ist <b>mehr</b> als 5.'],
      },
    ],
  });
})(window.WW);
