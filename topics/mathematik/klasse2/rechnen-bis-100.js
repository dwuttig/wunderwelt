/* Unterthema: Mathematik › Mathe Klasse 2 › Rechnen bis 100
   Zehner plus Zehner, über den Zehner, unter den Zehner, Verdoppeln, Sachaufgabe. */
(function (WW) {
  'use strict';
  const { models } = WW;
  const { bead, fly, plate, number, numberLine, jumper, sparkle, reached, sign } = models.math;
  const view = { radius: 2.5, pitch: 0.08 };

  /* Spalte aus zehn Kugeln (ein Zehner), links unten bei x */
  const column = (scene, tone, x, from, at) => Array.from({ length: 10 }, (_, i) => {
    const b = bead(scene, tone, 0.14);
    b.end = [x, -1.3 + i * 0.3, 0];
    b.start = from;
    b.at = at + i * 0.04;
    return b;
  });

  function zehnerPlus(scene) {
    const cols = [
      ...[0, 1, 2].map((k) => column(scene, 'amber', -2.4 + k * 0.7, [-3.4, 2.2, 0], 1 + k * 0.4)),
      ...[0, 1].map((k) => column(scene, 'coral', -2.4 + (3 + k) * 0.7, [3.4, 2.2, 0], 3.2 + k * 0.4)),
    ].flat();
    const sum = number(scene, '5 Zehner = 50', [-0.7, 1.7, 0], 'big');
    sparkle(scene);
    return (t) => {
      cols.forEach((b) => { b.pos = fly(b.start, b.end, t, b.at, b.at + 0.8, 0.3); b.visible = t > b.at; });
      sum.visible = t > 5.2;
      scene.calc(reached(t, [0.3, 1.2, 5.2, 6.2]));
    };
  }

  function ueberZehn(scene) {
    const x = numberLine(scene, 44, 54, { y: -0.3, spacing: 0.62 });
    const go = jumper(scene, x, 47, 6, -0.3);
    number(scene, 'Zehner', [x(50), 0.75, 0]);
    sparkle(scene);
    return (t) => {
      const n = go(t, 2, 1);
      scene.calc(reached(t, [0.3, 2, 4.2, 8]));
    };
  }

  function unterZehn(scene) {
    const x = numberLine(scene, 44, 54, { y: -0.3, spacing: 0.62 });
    const go = jumper(scene, x, 52, -7, -0.3);
    number(scene, 'Zehner', [x(50), 0.75, 0]);
    sparkle(scene);
    return (t) => {
      go(t, 2, 0.9);
      scene.calc(reached(t, [0.3, 2, 3.8, 9]));
    };
  }

  function doppelt(scene) {
    plate(scene, [-1.9, -0.1, -0.35], 1.55);
    plate(scene, [1.9, -0.1, -0.35], 1.55);
    const spot = (i, cx) => [cx + ((i % 4) - 1.5) * 0.52, 0.45 - Math.floor(i / 4) * 0.55, 0];
    const left = Array.from({ length: 7 }, (_, i) => ({ b: bead(scene, 'amber', 0.22), end: spot(i, -1.9), at: 1 + i * 0.25 }));
    const right = Array.from({ length: 7 }, (_, i) => ({ b: bead(scene, 'coral', 0.22), end: spot(i, 1.9), at: 4 + i * 0.25 }));
    const total = number(scene, '7 + 7 = 14', [0, 1.9, 0], 'big');
    sparkle(scene);
    return (t) => {
      [...left, ...right].forEach(({ b, end, at }) => { b.pos = fly([end[0], 3.2, 0], end, t, at, at + 0.6, 0); b.visible = t > at; });
      total.visible = t > 6.6;
      scene.calc(reached(t, [0.3, 3.2, 6.6, 8]));
    };
  }

  function bus(scene) {
    const x = numberLine(scene, 8, 16, { y: -0.3, spacing: 0.7 });
    const go = jumper(scene, x, 9, 5, -0.3);
    sparkle(scene);
    return (t) => {
      go(t, 3, 1);
      scene.calc(reached(t, [0.3, 1.6, 3, 8.6]));
    };
  }

  WW.addLesson({
    flat: true,
    section: 'mathematik', topic: 'klasse2', id: 'rechnen-bis-100',
    title: 'Rechnen bis 100', summary: 'Plus und Minus über den Zehner',
    view: { radius: 1.6 },
    art: sign([[-0.9, 0], [-0.45, 0], [0, 0], [0.45, 0], [0.9, 0], [0, 0.45], [0, 0.9], [0, -0.45], [0, -0.9]], 'coral'),
    steps: [
      {
        title: 'Zehner plus Zehner',
        text: '<p>Zehner rechnest du wie Einer: <b>3 Zehner</b> plus <b>2 Zehner</b> sind <b>5 Zehner</b>.</p><p>Hängst du eine Null an, hast du die Zahl: <b>30 + 20 = 50</b>.</p>',
        scene: zehnerPlus, view: { radius: 2.6, pitch: 0.05 },
        calc: ['30 + 20 = ?', '3 Zehner kommen zuerst.', '2 Zehner kommen dazu.', '30 + 20 = <b>50</b>'],
      },
      {
        title: 'Über den Zehner',
        text: '<p>Rechne in zwei Schritten: Erst bis zum nächsten <b>Zehner</b>, dann den <b>Rest</b>.</p><p>Bei <b>47 + 6</b> geht es zuerst 3 Schritte bis <b>50</b>. Dann noch 3 weiter.</p>',
        scene: ueberZehn, view,
        calc: ['47 + 6 = ?', 'Erst bis zum Zehner: 47 + <b>3</b> = 50', 'Rest von der 6: 6 − 3 = <b>3</b>', '50 + 3 = <b>53</b>'],
      },
      {
        title: 'Unter den Zehner',
        text: '<p>Bei <b>Minus</b> springst du nach <b>links</b>. Auch hier gehst du zuerst bis zum <b>Zehner</b>.</p><p>Bei <b>52 − 7</b> sind es erst 2 Schritte bis <b>50</b>, dann noch 5.</p>',
        fact: 'Probe: Rechne 45 + 7. Kommst du wieder bei 52 an, war es richtig.',
        scene: unterZehn, view,
        calc: ['52 − 7 = ?', 'Erst bis zum Zehner: 52 − <b>2</b> = 50', 'Rest von der 7: 7 − 2 = <b>5</b>', '50 − 5 = <b>45</b>'],
      },
      {
        title: 'Verdoppeln und Halbieren',
        text: '<p><b>Verdoppeln</b> heißt: Die Zahl noch einmal dazulegen. Das Doppelte von 7 ist <b>14</b>.</p><p><b>Halbieren</b> ist das Gegenteil: Teile in zwei gleiche Teile. Die Hälfte von 14 ist <b>7</b>.</p>',
        fact: 'Mit Verdoppeln rechnest du schnell: 7 + 8 ist ein Doppeltes plus 1.',
        scene: doppelt, view,
        calc: ['Das Doppelte von 7', '7 Kugeln liegen auf dem ersten Teller.', 'Noch einmal 7 auf den zweiten Teller.', '7 + 7 = <b>14</b>'],
      },
      {
        title: 'Sachaufgaben',
        text: '<p>Bei einer <b>Sachaufgabe</b> liest du erst genau. Dann fragst du dich: Wird es mehr oder weniger?</p><p>Im Bus sitzen <b>9 Kinder</b>. Dann steigen <b>5 Kinder</b> ein. Wie viele sind es jetzt?</p>',
        fact: 'Schreibe am Ende immer einen Antwortsatz.',
        scene: bus, view,
        calc: ['Im Bus sind 9 Kinder. 5 steigen ein.', 'Es kommen Kinder dazu, also: plus.', 'Rechnung: 9 + 5 = <b>14</b>', 'Antwort: Jetzt sind <b>14 Kinder</b> im Bus.'],
      },
    ],
  });
})(window.WW);
