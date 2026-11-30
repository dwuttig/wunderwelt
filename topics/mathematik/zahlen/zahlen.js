/* Unterthema: Mathematik › Zahlen › Positive und negative Zahlen
   Rechenschritte stehen in "calc"; scene.calc(n) deckt die ersten n Zeilen auf.
   Die Bilder laufen einmal ab und bleiben dann stehen. */
(function (WW) {
  'use strict';
  const { models, geo, node, mat, cloud, V, clamp, smooth, mix } = WW;
  const { skin, solid, once, beam } = models;
  const { bead, fly, plate, number, numberLine, jumper, sparkle, reached } = models.math;

  const view = { radius: 2.5, pitch: 0.08 };

  /* ---------- 1. Zählen ---------- */
  function zaehlen(scene) {
    const beads = Array.from({ length: 10 }, (_, i) => {
      const b = bead(scene, i < 5 ? 'amber' : 'coral', 0.27);
      b.home = [(i % 5 - 2) * 0.85, i < 5 ? 0.45 : -0.65, 0];
      return b;
    });
    const nums = beads.map((b, i) => number(scene, i + 1, V.add(b.home, [0, -0.5, 0])));
    sparkle(scene);
    return (t) => {
      beads.forEach((b, i) => {
        const at = 0.5 + i * 0.7;
        b.pos = fly([b.home[0], 3.2, 0], b.home, t, at, at + 0.6, 0);
        b.visible = t > at;
        nums[i].visible = t > at + 0.5;
      });
      scene.calc(reached(t, [0.8, 3.9, 7.4]));
    };
  }

  /* ---------- 2. Die Null ---------- */
  function null0(scene) {
    plate(scene, [0, 0, -0.3], 1.6);
    const beads = [[-0.75, 0.2], [0, -0.2], [0.75, 0.2]].map(([x, y]) => { const b = bead(scene, 'amber', 0.3); b.home = [x, y, 0]; return b; });
    const total = number(scene, 3, [0, 1.95, 0], 'big');
    sparkle(scene);
    return (t) => {
      let left = 3;
      beads.forEach((b, i) => {
        const at = 1.8 + (2 - i) * 1.8;
        b.pos = fly(b.home, [4.5, 1.8, 0], t, at, at + 1.2, 0.8);
        b.alpha = 1 - smooth(at + 0.7, at + 1.2, t);
        if (t > at + 0.8) left--;
      });
      total.setText(String(left));
      scene.calc(1 + reached(t, [2.6, 4.4, 6.2]));
    };
  }

  /* ---------- 3. Zehner und Einer ---------- */
  function stellen(scene) {
    const beads = Array.from({ length: 23 }, (_, i) => {
      const b = bead(scene, i < 20 ? 'amber' : 'coral', 0.14);
      b.loose = [((i * 7) % 23 - 11) * 0.28, (((i * 11) % 7) - 3) * 0.4, 0];
      b.home = i < 20 ? [-1.9 + Math.floor(i / 10) * 0.75, -1.25 + (i % 10) * 0.29, 0] : [0.9 + (i - 20) * 0.6, -0.5, 0];
      return b;
    });
    const tens = number(scene, '2 Zehner', [-1.52, 1.85, 0]);
    const ones = number(scene, '3 Einer', [1.5, 0.15, 0]);
    sparkle(scene);
    return (t) => {
      beads.forEach((b, i) => {
        const at = i < 10 ? 1.2 : i < 20 ? 3 : 4.8;
        b.pos = fly(b.loose, b.home, t, at + (i % 10) * 0.07, at + 1 + (i % 10) * 0.07, 0.2);
      });
      tens.visible = t > 4;
      ones.visible = t > 6;
      scene.calc(reached(t, [0.3, 4.4, 6.4, 8]));
    };
  }

  /* ---------- 4. Zahlenstrahl ---------- */
  function strahl(scene) {
    const x = numberLine(scene, 0, 10, { y: -0.2, spacing: 0.62 });
    const go = jumper(scene, x, 0, 10, -0.2);
    sparkle(scene);
    return (t) => {
      const n = go(t, 1, 0.75);
      scene.calc(1 + (n >= 5) + (n >= 10));
    };
  }

  /* ---------- 5. Unter null ---------- */
  function negativ(scene) {
    const x = numberLine(scene, -5, 5, { y: -0.3, spacing: 0.64 });
    const go = jumper(scene, x, 3, -8, -0.3);
    number(scene, 'Negative Zahlen', [x(-3), 1.2, 0], 'cold');
    number(scene, 'Positive Zahlen', [x(3), 1.2, 0]);
    sparkle(scene);
    return (t) => {
      const n = go(t, 1.2, 0.95);
      scene.calc(1 + (n >= 3) + (n >= 4) + (n >= 8));
    };
  }

  /* ---------- 6. Thermometer ---------- */
  function thermometer(scene) {
    const F = WW.flat;
    const y = (d) => d * 0.17;
    const warm = '#ff5a45', cold = '#4ab0f0';
    const heat = scene.add(F.cloud(1));
    scene.add(F.rect({ pos: [0, 0.05], w: 0.52, h: 3.95, color: '#bfe0ee', radius: 0.26, glow: 0.15, order: 1 })).alpha = 0.3;
    scene.add(F.rect({ pos: [0, 0.05], w: 0.34, h: 3.8, color: '#10222e', radius: 0.17, order: 1.1 }));
    const column = scene.add(F.rect({ pos: [0, 0], w: 0.13, h: 1, color: warm, radius: 0.06, glow: 0.4, order: 1.3 }));
    const bulb = scene.add(F.disc({ pos: [0, -1.95], r: 0.36, color: warm, glow: 0.5, order: 1.4 }));
    [10, 5, 0, -5, -10].forEach((d) => {
      scene.add(F.line([-0.4, y(d)], [-0.28, y(d)], { color: d < 0 ? '#9fdcff' : '#ffe6c6', w: 0.03, order: 1.5 }));
      number(scene, d + ' °C', [-0.95, y(d), 0], d < 0 ? 'cold' : '');
    });
    const snow = scene.add(F.cloud(40));
    const now = number(scene, '', [1.5, 0, 0], 'big');
    sparkle(scene);
    return (t) => {
      const degrees = t < 5 ? mix(8, 0, smooth(1.2, 4.2, t)) : mix(0, -6, smooth(5.2, 8, t));
      const top = y(degrees), base = -1.9;
      column.h = top - base; column.pos = [0, (top + base) / 2, 0];
      column.color = bulb.color = degrees < -0.5 ? cold : warm;
      now.target = [1.5, y(degrees), 0];
      now.setText(Math.round(degrees).toString().replace('-', '−') + ' °C');
      const freeze = smooth(4.5, 7, t);
      for (let i = 0; i < 40; i++) {
        const f = ((i * 0.137) + t * 0.12) % 1;
        snow.set(i, [Math.sin(i * 12.3) * 3.2, 2.4 - f * 4.6], 0.2, '#e8f8ff', freeze * Math.sin(f * Math.PI));
      }
      heat.set(0, [2.8, 1.3], 4.5, '#ffb050', 0.6 * (1 - freeze));
      scene.calc(reached(t, [0.5, 4.2, 8]));
    };
  }

  /* ---------- 7. Aufzug ---------- */
  function aufzug(scene) {
    const F = WW.flat;
    const y = (f) => (f - 0.5) * 0.74;
    for (let f = -2; f <= 3; f++) {
      scene.add(F.rect({ pos: [0.2, y(f) - 0.34], w: 3.4, h: 0.07, color: f < 0 ? '#4a90b8' : '#d89058', radius: 0.035, glow: 0.2 }));
      number(scene, f, [-1.95, y(f), 0], f < 0 ? 'cold' : '');
    }
    const car = scene.add(F.group({ pos: [0.2, 0], order: 2 }));
    car.add(F.rect({ w: 0.8, h: 0.62, color: '#ffd27a', radius: 0.12, glow: 0.4, shine: 0.25 }));
    const rider = car.add(F.disc({ r: 0.18, color: '#f0766a', pos: [0, -0.08] }));
    number(scene, 'Keller', [2.6, y(-1.5), 0], 'cold');
    number(scene, 'Erdgeschoss', [2.8, y(0), 0]);
    sparkle(scene);
    return (t) => {
      const floor = t < 5 ? mix(2, -2, smooth(1.2, 4.8, t)) : mix(-2, 1, smooth(5.8, 8.2, t));
      car.pos = [0.2, y(floor), 0];
      scene.calc(reached(t, [0.5, 4.8, 8.2]));
    };
  }

  /* ---------- 8. Größer, kleiner ---------- */
  function vergleichen(scene) {
    const x = numberLine(scene, -5, 5, { y: -0.4, spacing: 0.64 });
    const marks = [[-4, 'ice'], [-1, 'ice'], [3, 'amber']].map(([n, tone]) => {
      const b = bead(scene, tone, 0.24);
      b.n = n;
      return b;
    });
    number(scene, '← kleiner', [x(-3.3), 1.5, 0], 'cold');
    number(scene, 'größer →', [x(3.3), 1.5, 0]);
    sparkle(scene);
    return (t) => {
      marks.forEach((b, i) => {
        const at = 0.8 + i * 1.8;
        b.pos = fly([x(b.n), 3.2, 0], [x(b.n), -0.05, 0], t, at, at + 0.8, 0);
        b.visible = t > at;
      });
      scene.calc(reached(t, [1.6, 3.4, 5.2, 7]));
    };
  }

  WW.addLesson({
    section: 'mathematik',
    topic: 'zahlen',
    id: 'positiv-negativ',
    flat: true,
    title: 'Positive und negative Zahlen',
    summary: 'Von minus bis plus',
    view: { radius: 1.6 },
    art: models.math.sign([[-0.9, 0.55], [-0.35, 0.55], [-0.62, 0.82], [-0.62, 0.28], [0.35, -0.55], [0.65, -0.55], [0.95, -0.55]]),
    steps: [
      {
        title: 'Mit Zahlen zählen',
        text: '<p><b>Zahlen</b> sagen dir, wie viele es sind.</p><p>Beim Zählen kommt immer <b>eins dazu</b>: 1, 2, 3 und so weiter. Es gibt keine größte Zahl!</p>',
        fact: 'Unsere zehn Ziffern 0 bis 9 stammen ursprünglich aus Indien.',
        scene: zaehlen, view,
        calc: ['1, 2, 3, 4, 5', '6, 7, 8, 9, 10', '<b>10 Kugeln</b>'],
      },
      {
        title: 'Die Null',
        text: '<p>Nimmst du alles weg, bleibt <b>nichts</b> übrig. Dafür gibt es die Zahl <b>0</b>.</p>',
        fact: 'Die Null wurde erst viel später erfunden als die anderen Zahlen.',
        scene: null0, view,
        calc: ['3 Kugeln liegen da.', '3 − 1 = 2', '2 − 1 = 1', '1 − 1 = <b>0</b>'],
      },
      {
        title: 'Zehner und Einer',
        text: '<p>Große Zahlen bündeln wir: <b>10 Einer</b> sind <b>1 Zehner</b>.</p><p>In der Zahl <b>23</b> steht die 2 für zwei Zehner und die 3 für drei Einer.</p>',
        fact: '10 Zehner sind 1 Hunderter, und 10 Hunderter sind 1 Tausender.',
        scene: stellen, view,
        calc: ['Wie viele sind es?', '2 Zehner = 20', '3 Einer = 3', '20 + 3 = <b>23</b>'],
      },
      {
        title: 'Der Zahlenstrahl',
        text: '<p>Auf dem <b>Zahlenstrahl</b> stehen die Zahlen der Reihe nach.</p><p>Nach <b>rechts</b> werden sie immer <b>größer</b>. Jeder Sprung ist genau 1.</p>',
        scene: strahl, view,
        calc: ['Start bei 0', '5 Sprünge: du bist bei <b>5</b>', '10 Sprünge: du bist bei <b>10</b>'],
      },
      {
        title: 'Zahlen unter null',
        text: '<p>Links von der Null geht es weiter! Dort wohnen die <b>negativen Zahlen</b>. Sie haben ein <b>Minuszeichen</b>: −1, −2, −3.</p><p>Die Zahlen rechts von der Null heißen <b>positiv</b>. Die Null ist weder positiv noch negativ.</p>',
        fact: 'Man spricht −3 als „minus drei“.',
        scene: negativ, view,
        calc: ['Start bei 3', '3 Schritte nach links: <b>0</b>', 'Noch 1 Schritt: <b>−1</b>', 'Noch 4 Schritte: <b>−5</b>'],
      },
      {
        title: 'Frostig: das Thermometer',
        text: '<p>An kalten Tagen zeigt das Thermometer Zahlen <b>unter null</b>.</p><p>−6 Grad ist <b>kälter</b> als −2 Grad.</p>',
        fact: 'Bei 0 Grad Celsius gefriert Wasser.',
        scene: thermometer, view: { radius: 2.4, pitch: 0.03 },
        calc: ['Warm: <b>8 °C</b>', 'Es wird kalt: <b>0 °C</b>', 'Frost: <b>−6 °C</b>'],
      },
      {
        title: 'Im Aufzug',
        text: '<p>Im Haus ist das <b>Erdgeschoss</b> die 0. Nach oben zählst du 1, 2, 3.</p><p>Nach unten in den <b>Keller</b> geht es mit −1 und −2.</p>',
        scene: aufzug, view: { radius: 2.45, pitch: 0.12 },
        calc: ['Du bist im Stockwerk <b>2</b>.', '4 Stockwerke runter: 2 − 4 = <b>−2</b>', '3 Stockwerke hoch: −2 + 3 = <b>1</b>'],
      },
      {
        title: 'Größer oder kleiner?',
        text: '<p>Weiter <b>links</b> auf dem Zahlenstrahl heißt <b>kleiner</b>. Weiter rechts heißt <b>größer</b>.</p><p>Das Zeichen <b>&lt;</b> bedeutet „ist kleiner als“.</p>',
        fact: 'Bei negativen Zahlen aufpassen: −4 ist kleiner als −1, obwohl 4 größer ist als 1.',
        scene: vergleichen, view,
        calc: ['−4 liegt ganz links.', '−4 &lt; −1', '−1 &lt; 3', '<b>−4 &lt; −1 &lt; 3</b>'],
      },
    ],
  });
})(window.WW);
