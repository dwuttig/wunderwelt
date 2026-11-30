/* Unterthema: Mathematik › Mathe Klasse 2 › Messen, Geld und Formen
   Zentimeter und Meter, Euro und Cent, Spiegelbilder, Rechteck und Quadrat. */
(function (WW) {
  'use strict';
  const { models, V, smooth } = WW;
  const { bead, fly, number, numberLine, sparkle, reached, sign } = models.math;
  const { kit } = WW;
  const view = { radius: 2.5, pitch: 0.08 };

  /* Lineal 0 bis 10 cm mit einem Stift, der 7 cm lang ist */
  function zentimeter(scene) {
    const sp = 0.62;
    const x = numberLine(scene, 0, 10, { y: -0.4, spacing: sp });
    const pencil = kit.box(scene, [7 * sp, 0.36, 0.2], '#f0b84e', [x(0) + 3.5 * sp, 0.55, 0], 'solid', 0.3);
    const tip = kit.box(scene, [0.3, 0.3, 0.2], '#d8685c', [x(7) + 0.15, 0.55, 0], 'solid', 0.3);
    const tag = number(scene, '7 cm', [x(3.5), 1.4, 0], 'big');
    sparkle(scene);
    return (t) => {
      const p = smooth(1, 3, t);
      pencil.pos = [x(0) + 3.5 * sp, 2.4 - 1.85 * p, 0];
      tip.pos = [x(7) + 0.15, 2.4 - 1.85 * p, 0];
      tag.visible = t > 3.4;
      scene.calc(reached(t, [0.3, 3, 4]));
    };
  }

  /* zehn Stäbe zu je 10 cm ergeben einen Meter */
  function meter(scene) {
    const w = 0.55;
    const bars = Array.from({ length: 10 }, (_, i) => ({
      b: kit.box(scene, [w - 0.04, 0.32, 0.2], i % 2 ? '#f0766a' : '#ffb04e', [0, 0, 0], 'solid', 0.3),
      end: [(i - 4.5) * w, 0, 0],
      start: [(i % 5 - 2) * 1.1, 2.2 - Math.floor(i / 5) * 0.5, 0],
      at: 1 + i * 0.4,
    }));
    const tens = number(scene, '10 cm', [bars[0].end[0], 0.6, 0]);
    const tag = number(scene, '1 m = 100 cm', [0, -0.8, 0], 'big');
    sparkle(scene);
    return (t) => {
      bars.forEach(({ b, start, end, at }) => { b.pos = fly(start, end, t, at, at + 0.8, 0.3); });
      tens.visible = t > 1.8; tag.visible = t > 6;
      scene.calc(reached(t, [0.3, 1.8, 6, 7]));
    };
  }

  /* Münzen: 50 ct + 20 ct + 20 ct + 10 ct = 1 Euro */
  function geld(scene) {
    const coins = [[50, '#e8b84e', 0.62], [20, '#e8b84e', 0.5], [20, '#e8b84e', 0.5], [10, '#e8b84e', 0.42]];
    let sum = 0;
    const items = coins.map(([value, color, r], i) => {
      sum += value;
      const c = kit.lathe(scene, [[0.001, -0.05], [r, -0.05], [r, 0.05], [0.001, 0.05]], color, [0, 0, 0], 'solid');
      c.rot = [Math.PI / 2, 0, 0];
      const x = (i - 1.5) * 1.5 - 0.1;
      const tag = number(scene, value + ' ct', [x, -0.95, 0]);
      return { c, x, at: 1 + i * 1.2, sum, tag };
    });
    const total = number(scene, '', [0, 1.8, 0], 'big');
    sparkle(scene);
    return (t) => {
      let shown = 0;
      items.forEach(({ c, x, at, sum: s, tag }) => {
        c.pos = fly([x, 2.8, 0], [x, 0.1, 0], t, at, at + 0.7, 0);
        c.visible = t > at; tag.visible = t > at + 0.6;
        if (t > at + 0.6) shown = s;
      });
      total.setText(shown === 100 ? '100 ct = 1 €' : shown + ' ct');
      total.visible = shown > 0;
      scene.calc(reached(t, [0.3, 2.2, 5.8, 7]));
    };
  }

  /* Spiegelbild: Die rechte Hälfte entsteht an der Spiegellinie */
  function spiegel(scene) {
    const line = scene.add(WW.models.beam('#ffffff', 0.03));
    line.set([0, -2, 0], [0, 2, 0]);
    line.children[1].visible = false;
    const pts = [[-0.5, 1.4], [-1.2, 0.7], [-0.6, 0.1], [-1.5, -0.4], [-0.7, -1.0], [-1.1, -1.5], [-0.4, -0.3]];
    const left = pts.map(([x, y], i) => { const b = bead(scene, 'amber', 0.2); b.pos = [x, y, 0]; b.visible = true; b.at = 0.8 + i * 0.3; return b; });
    const right = pts.map(([x, y], i) => { const b = bead(scene, 'coral', 0.2); b.home = [-x, y, 0]; b.at = 4 + i * 0.3; return b; });
    const tag = number(scene, 'Spiegellinie', [0, 2.3, 0]);
    sparkle(scene);
    return (t) => {
      left.forEach((b) => { b.visible = t > b.at; });
      right.forEach((b) => { b.pos = fly([-b.home[0] * 0.3, b.home[1], 0], b.home, t, b.at, b.at + 0.8, 0.2); b.visible = t > b.at; });
      scene.calc(reached(t, [0.3, 3.8, 6.8]));
    };
  }

  /* Quadrat und Rechteck */
  function vierecke(scene) {
    const sq = kit.box(scene, [1.5, 1.5, 0.12], '#3f98b0', [-1.9, 0.2, 0], 'solid', 0.12);
    const re = kit.box(scene, [2.4, 1.3 * 0.9, 0.12], '#e0a048', [1.7, 0.2, 0], 'solid', 0.12);
    const a = number(scene, 'Quadrat: 4 gleich lange Seiten', [-1.9, -1.2, 0]);
    const b = number(scene, 'Rechteck: gegenüber gleich lang', [1.7, -1.2, 0]);
    sparkle(scene);
    return (t) => {
      sq.rot[1] = Math.sin(t * 0.8) * 0.25; re.rot[1] = Math.sin(t * 0.8 + 1) * 0.25;
      const p = smooth(0.4, 1.4, t);
      sq.pos = [-1.9, 0.2 + (1 - p) * 2.5, 0]; re.pos = [1.7, 0.2 + (1 - p) * 2.5, 0];
      a.visible = t > 1.6; b.visible = t > 3.6;
      scene.calc(reached(t, [0.3, 1.6, 3.6, 5]));
    };
  }

  WW.addLesson({
    section: 'mathematik', topic: 'klasse2', id: 'messen-und-geld',
    title: 'Messen, Geld und Formen', summary: 'Zentimeter, Euro, Spiegelbilder, Rechteck',
    view: { radius: 1.6 },
    art: sign([[-1, 0], [-0.5, 0], [0, 0], [0.5, 0], [1, 0], [-1, 0.45], [0, 0.45], [1, 0.45]], 'green'),
    steps: [
      {
        title: 'Zentimeter',
        text: '<p>Mit einem <b>Lineal</b> misst du die Länge. Die kleinen Striche sind <b>Zentimeter</b>, kurz <b>cm</b>.</p><p>Lege das Ende genau an die <b>0</b>. Dann liest du am anderen Ende die Länge ab.</p>',
        fact: 'Dein Daumen ist ungefähr 2 cm breit.',
        scene: zentimeter, view,
        calc: ['Wie lang ist der Stift?', 'Das Ende liegt an der 0.', 'Die Spitze liegt bei 7: Der Stift ist <b>7 cm</b> lang.'],
      },
      {
        title: 'Meter',
        text: '<p>Für lange Wege nimmst du den <b>Meter</b>, kurz <b>m</b>.</p><p><b>1 m</b> sind <b>100 cm</b>. Zehn Stäbe mit je 10 cm sind zusammen einen Meter lang.</p>',
        fact: 'Ein Schritt von dir ist ungefähr einen halben Meter lang.',
        scene: meter, view,
        calc: ['Wie viele Zentimeter sind 1 m?', '1 Stab ist 10 cm lang.', '10 Stäbe: 10 · 10 = 100', '1 m = <b>100 cm</b>'],
      },
      {
        title: 'Euro und Cent',
        text: '<p>Unser Geld heißt <b>Euro</b>, kurz <b>€</b>. Kleines Geld heißt <b>Cent</b>, kurz <b>ct</b>.</p><p><b>1 €</b> sind <b>100 ct</b>. Hier legst du 50 ct, 20 ct, 20 ct und 10 ct zusammen.</p>',
        fact: 'Die kleinste Münze ist 1 Cent. Die größte Münze ist 2 Euro.',
        scene: geld, view,
        calc: ['Wie viel Geld ist das?', '50 + 20 = 70', '70 + 20 + 10 = 100', '100 ct = <b>1 €</b>'],
      },
      {
        title: 'Spiegelbilder',
        text: '<p>Ein Bild ist <b>symmetrisch</b>, wenn man es an einer <b>Spiegellinie</b> falten kann und beide Hälften genau aufeinander liegen.</p><p>Die rechte Seite ist das Spiegelbild der linken.</p>',
        fact: 'Ein Schmetterling ist symmetrisch. Seine Flügel sind links und rechts gleich.',
        scene: spiegel, view,
        calc: ['Das ist die linke Hälfte.', 'Spiegle jeden Punkt an der Linie.', 'Links und rechts sind jetzt gleich.'],
      },
      {
        title: 'Quadrat und Rechteck',
        text: '<p>Beide Figuren haben <b>4 Ecken</b> und <b>4 Seiten</b>. Alle Ecken sind <b>rechte Winkel</b>.</p><p>Beim <b>Quadrat</b> sind alle Seiten gleich lang. Beim <b>Rechteck</b> sind die Seiten gegenüber gleich lang.</p>',
        fact: 'Jedes Quadrat ist auch ein besonderes Rechteck.',
        scene: vierecke, view,
        calc: ['Beide haben 4 Ecken.', 'Quadrat: alle 4 Seiten gleich lang.', 'Rechteck: je 2 Seiten gleich lang.', 'Beide haben 4 rechte Winkel.'],
      },
    ],
  });
})(window.WW);
