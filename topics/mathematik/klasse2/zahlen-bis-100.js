/* Unterthema: Mathematik › Mathe Klasse 2 › Zahlen bis 100
   Hunderterfeld, Zehner und Einer, Nachbarzehner, gerade und ungerade, größer und kleiner.
   Die Bilder laufen einmal ab und bleiben dann stehen. */
(function (WW) {
  'use strict';
  const { models, V } = WW;
  const { bead, fly, number, numberLine, jumper, sparkle, reached, sign } = models.math;
  const view = { radius: 2.5, pitch: 0.08 };

  /* Eine Reihe aus Kugeln fliegt von oben an ihren Platz */
  const drop = (b, t, at, arc = 0) => { b.pos = fly([b.home[0], 3.4, 0], b.home, t, at, at + 0.6, arc); b.visible = t > at; };

  function hundert(scene) {
    const rows = Array.from({ length: 10 }, (_, r) => Array.from({ length: 10 }, (_, c) => {
      const b = bead(scene, r % 2 ? 'coral' : 'amber', 0.17);
      b.home = [(c - 4.5) * 0.45 - 0.5, (4.5 - r) * 0.4 - 0.2, 0];
      return b;
    }));
    const tags = rows.map((_, r) => number(scene, (r + 1) * 10, [2.35, (4.5 - r) * 0.4 - 0.2, 0]));
    sparkle(scene);
    return (t) => {
      rows.forEach((row, r) => {
        row.forEach((b, c) => drop(b, t, 1 + r * 0.5 + c * 0.03));
        tags[r].visible = t > 1.7 + r * 0.5;
      });
      scene.calc(reached(t, [0.3, 1.2, 3, 7]));
    };
  }

  function zehnerEiner(scene) {
    const beads = Array.from({ length: 47 }, (_, i) => {
      const ten = i < 40;
      const b = bead(scene, ten ? 'amber' : 'coral', ten ? 0.14 : 0.2);
      b.loose = [((i * 7) % 47 - 23) * 0.12, 2.6 - ((i * 11) % 5) * 0.2, 0];
      b.home = ten ? [-2.6 + Math.floor(i / 10) * 0.7, -1.3 + (i % 10) * 0.3, 0] : [1.1 + ((i - 40) % 4) * 0.55, -0.2 - Math.floor((i - 40) / 4) * 0.55, 0];
      b.at = ten ? 1 + (i % 10) * 0.05 + Math.floor(i / 10) * 0.9 : 5 + (i - 40) * 0.25;
      return b;
    });
    const tens = number(scene, '4 Zehner = 40', [-1.4, 1.95, 0]);
    const ones = number(scene, '7 Einer = 7', [1.9, 0.9, 0]);
    const big = number(scene, '47', [1.9, -2, 0], 'big');
    sparkle(scene);
    return (t) => {
      beads.forEach((b) => { b.pos = fly(b.loose, b.home, t, b.at, b.at + 0.9, 0.3); });
      tens.visible = t > 4.4; ones.visible = t > 7; big.visible = t > 7.8;
      scene.calc(reached(t, [0.3, 4.4, 7, 7.8]));
    };
  }

  function nachbarn(scene) {
    const x = numberLine(scene, 40, 50, { y: -0.3, spacing: 0.62 });
    const go = jumper(scene, x, 47, 3, -0.3);
    number(scene, 'Zehner', [x(40), 0.7, 0]);
    number(scene, 'Zehner', [x(50), 0.7, 0]);
    sparkle(scene);
    return (t) => {
      go(t, 2.5, 1);
      scene.calc(reached(t, [0.3, 2.5, 6, 7.5]));
    };
  }

  function gerade(scene) {
    const make = (n, y, tone) => Array.from({ length: n }, (_, i) => {
      const b = bead(scene, tone, 0.24);
      b.start = [(i - (n - 1) / 2) * 0.62, y, 0];
      const pair = Math.floor(i / 2), side = i % 2 ? 0.28 : -0.28;
      b.end = [(pair - 1.5) * 1.3 + side, y, 0];
      return b;
    });
    const a = make(8, 1.1, 'amber'), b = make(7, -0.9, 'amber');
    b[6].tone('ice');
    const tagA = number(scene, '8 ist gerade', [2.9, 1.1, 0]);
    const tagB = number(scene, '7 ist ungerade', [2.9, -0.9, 0], 'cold');
    sparkle(scene);
    return (t) => {
      [...a, ...b].forEach((k) => { k.pos = fly(k.start, k.end, t, 1.5, 3, 0.2); });
      b[6].pos = fly(b[6].start, [0.9, -0.9, 0], t, 1.5, 3, 0.2);
      tagA.visible = t > 3.4; tagB.visible = t > 5;
      scene.calc(reached(t, [0.3, 3.2, 4.8]));
    };
  }

  function vergleich(scene) {
    const build = (tens, ones, x0) => {
      const out = [];
      for (let i = 0; i < tens * 10 + ones; i++) {
        const ten = i < tens * 10;
        const b = bead(scene, ten ? 'amber' : 'coral', 0.12);
        b.home = ten ? [x0 + Math.floor(i / 10) * 0.34, -1.2 + (i % 10) * 0.28, 0] : [x0 + (i - tens * 10) * 0.34, -1.55, 0];
        b.at = ten ? 1 + Math.floor(i / 10) * 0.5 : 3 + (i - tens * 10) * 0.2;
        out.push(b);
      }
      return out;
    };
    const all = [...build(3, 5, -3.4), ...build(5, 3, 1.1)];
    const l = number(scene, '35', [-2.6, 1.9, 0], 'big'), r = number(scene, '53', [2.1, 1.9, 0], 'big');
    const sign = number(scene, '<', [0, 0.4, 0], 'big');
    sparkle(scene);
    return (t) => {
      all.forEach((b) => { b.pos = fly([b.home[0], 3.4, 0], b.home, t, b.at, b.at + 0.6, 0); b.visible = t > b.at; });
      l.visible = r.visible = t > 4.5; sign.visible = t > 7;
      scene.calc(reached(t, [0.3, 4.5, 7, 8.2]));
    };
  }

  WW.addLesson({
    flat: true,
    section: 'mathematik', topic: 'klasse2', id: 'zahlen-bis-100',
    title: 'Zahlen bis 100', summary: 'Zehner, Einer, Nachbarn, gerade und ungerade',
    view: { radius: 1.6 },
    art: sign([[-0.9, 0.9], [-0.45, 0.9], [0, 0.9], [0.45, 0.9], [0.9, 0.9], [-0.9, 0.45], [-0.45, 0.45], [0, 0.45], [0.45, 0.45], [0.9, 0.45], [-0.9, 0], [-0.45, 0], [0, 0], [0.45, 0], [0.9, 0]], 'amber'),
    steps: [
      {
        title: 'Das Hunderterfeld',
        text: '<p>Hier siehst du <b>100</b> Kugeln. Sie liegen in <b>10 Reihen</b>, in jeder Reihe sind <b>10</b>.</p><p>Zähle in Zehnerschritten: <b>10, 20, 30</b> und so weiter bis <b>100</b>.</p>',
        fact: 'Hundert ist die kleinste Zahl mit drei Stellen.',
        scene: hundert, view,
        calc: ['Wie viele Kugeln sind das?', '1 Reihe hat 10 Kugeln.', 'Zähle in Zehnern: 10, 20, 30 … 100', '10 Reihen mit je 10 sind <b>100</b>.'],
      },
      {
        title: 'Zehner und Einer',
        text: '<p>Jede Zahl bis 100 besteht aus <b>Zehnern</b> und <b>Einern</b>.</p><p>Bei <b>47</b> sind es 4 Zehner und 7 Einer. Die Zehner stehen vorn, die Einer hinten.</p>',
        scene: zehnerEiner, view: { radius: 2.7, pitch: 0.05 },
        calc: ['47 = ?', '4 Zehner sind 40.', '7 Einer sind 7.', '40 + 7 = <b>47</b>'],
      },
      {
        title: 'Nachbarzehner',
        text: '<p>Auf dem Zahlenstrahl liegt jede Zahl zwischen zwei <b>Zehnern</b>. Das sind ihre <b>Nachbarzehner</b>.</p><p>Die 47 liegt zwischen <b>40</b> und <b>50</b>. Bis 50 sind es nur 3 Schritte. Darum ist 50 der nähere Zehner.</p>',
        fact: 'Beim Runden schaut man auf den nächsten Zehner. Die 47 rundet man auf 50.',
        scene: nachbarn, view,
        calc: ['Welcher Zehner liegt bei 47 am nächsten?', 'Bis 50 sind es 3 Schritte.', 'Bis 40 wären es 7 Schritte.', '47 liegt näher an <b>50</b>.'],
      },
      {
        title: 'Gerade und ungerade',
        text: '<p>Bilde aus den Kugeln <b>Paare</b>. Hat jede Kugel einen Partner, ist die Zahl <b>gerade</b>.</p><p>Bleibt eine Kugel allein übrig, ist die Zahl <b>ungerade</b>.</p>',
        fact: 'Gerade Zahlen hören immer mit 0, 2, 4, 6 oder 8 auf.',
        scene: gerade, view,
        calc: ['Bilde Paare.', '8 Kugeln: Jede hat einen Partner. 8 ist <b>gerade</b>.', '7 Kugeln: Eine bleibt allein. 7 ist <b>ungerade</b>.'],
      },
      {
        title: 'Größer oder kleiner?',
        text: '<p>Vergleiche zuerst die <b>Zehner</b>. Hat eine Zahl mehr Zehner, ist sie größer.</p><p>Das Zeichen <b>&lt;</b> bedeutet „ist kleiner als“. Das Zeichen <b>&gt;</b> bedeutet „ist größer als“.</p>',
        fact: 'Sind die Zehner gleich, entscheiden die Einer.',
        scene: vergleich, view,
        calc: ['Was ist größer: 35 oder 53?', '35 hat 3 Zehner, 53 hat 5 Zehner.', '3 Zehner sind weniger als 5 Zehner.', '35 &lt; 53'],
      },
    ],
  });
})(window.WW);
