/* Unterthema: Mathematik › Mathe Klasse 2 › Das kleine Einmaleins
   2er-, 5er- und 10er-Reihe, Tauschaufgaben und Geteilt. */
(function (WW) {
  'use strict';
  const { models } = WW;
  const { bead, fly, plate, number, sparkle, reached, sign } = models.math;
  const view = { radius: 2.5, pitch: 0.08 };

  /* n Teller mit je k Kugeln; at(i) ist der Zeitpunkt der i-ten Kugel */
  function groups(scene, n, k, tone, { radius = 0.8, size = 0.2, gap = 1.9, start = 1, each = 0.18, y = -0.1 } = {}) {
    const all = [];
    const names = [];
    for (let g = 0; g < n; g++) {
      const cx = (g - (n - 1) / 2) * gap;
      plate(scene, [cx, y, -0.35], radius);
      for (let i = 0; i < k; i++) {
        const a = (i / k) * Math.PI * 2 + 0.4, r = k === 1 ? 0 : radius * 0.45;
        all.push({ b: bead(scene, tone, size), end: [cx + Math.cos(a) * r, y + Math.sin(a) * r, 0], at: start + (g * k + i) * each });
      }
      names.push(number(scene, String((g + 1) * k), [cx, y - radius - 0.4, 0]));
    }
    return { all, names, step: k * each, start, n };
  }
  const play = (t, G) => {
    G.all.forEach(({ b, end, at }) => { b.pos = fly([end[0], 3.2, 0], end, t, at, at + 0.5, 0); b.visible = t > at; });
    G.names.forEach((l, g) => { l.visible = t > G.start + (g + 1) * G.step + 0.4; });
  };

  function zweier(scene) {
    const G = groups(scene, 5, 2, 'amber', { gap: 1.55, radius: 0.6, size: 0.2, each: 0.3 });
    sparkle(scene);
    return (t) => { play(t, G); scene.calc(reached(t, [0.3, 1, 5.6, 7])); };
  }
  function fuenfer(scene) {
    const G = groups(scene, 4, 5, 'coral', { gap: 1.9, radius: 0.8, size: 0.17, each: 0.2 });
    sparkle(scene);
    return (t) => { play(t, G); scene.calc(reached(t, [0.3, 1, 6, 7.4])); };
  }
  function zehner(scene) {
    const G = groups(scene, 3, 10, 'green', { gap: 2.5, radius: 1.05, size: 0.15, each: 0.12 });
    sparkle(scene);
    return (t) => { play(t, G); scene.calc(reached(t, [0.3, 1, 5, 6.4])); };
  }

  /* 3 Reihen zu 4 drehen sich zu 4 Reihen zu 3 */
  function tausch(scene) {
    const beads = Array.from({ length: 12 }, (_, i) => {
      const b = bead(scene, i < 6 ? 'amber' : 'coral', 0.27);
      const r = Math.floor(i / 4), c = i % 4;
      b.a = [(c - 1.5) * 0.8, (1 - r) * 0.8, 0];     /* 3 Reihen zu 4 */
      b.b = [(r - 1) * 0.8, (1.5 - c) * 0.8, 0];     /* 4 Reihen zu 3 (gedreht) */
      return b;
    });
    const l1 = number(scene, '3 · 4 = 12', [0, 2.2, 0], 'big');
    const l2 = number(scene, '4 · 3 = 12', [0, 2.2, 0], 'big');
    sparkle(scene);
    return (t) => {
      beads.forEach((b, i) => { b.pos = fly(b.a, b.b, t, 3.5, 5, 0.5); b.visible = t > 0.3 + i * 0.1; });
      l1.visible = t > 2 && t < 4.5; l2.visible = t > 5.2;
      scene.calc(reached(t, [0.3, 2, 5.2, 6.6]));
    };
  }

  /* 12 Kugeln gerecht auf 3 Teller verteilen */
  function geteilt(scene) {
    const xs = [-2.4, 0, 2.4];
    xs.forEach((x) => plate(scene, [x, -0.5, -0.35], 0.95));
    const all = Array.from({ length: 12 }, (_, i) => {
      const b = bead(scene, 'amber', 0.2);
      const g = i % 3, k = Math.floor(i / 3);
      b.start = [(i - 5.5) * 0.4, 1.7, 0];
      b.end = [xs[g] + ((k % 2) - 0.5) * 0.6, -0.5 + (Math.floor(k / 2) - 0.5) * 0.55, 0];
      b.at = 1.8 + i * 0.35;
      return b;
    });
    const tag = number(scene, '12 : 3 = 4', [0, 2.4, 0], 'big');
    sparkle(scene);
    return (t) => {
      all.forEach((b) => { b.pos = fly(b.start, b.end, t, b.at, b.at + 0.7, 0.3); });
      tag.visible = t > 6.4;
      scene.calc(reached(t, [0.3, 1.8, 6.4, 7.6]));
    };
  }

  WW.addLesson({
    flat: true,
    section: 'mathematik', topic: 'klasse2', id: 'einmaleins',
    title: 'Das kleine Einmaleins', summary: '2er, 5er und 10er-Reihe',
    view: { radius: 1.6 },
    art: sign([[-0.9, 0.9], [-0.9, 0.45], [-0.45, 0.9], [-0.45, 0.45], [0.45, -0.45], [0.45, -0.9], [0.9, -0.45], [0.9, -0.9], [0, 0]], 'amber'),
    steps: [
      {
        title: 'Die 2er-Reihe',
        text: '<p>Auf jedem Teller liegen <b>2</b> Kugeln. Die Reihe heißt: <b>2, 4, 6, 8, 10</b>.</p><p>Statt 2 + 2 + 2 rechnest du kurz <b>3 · 2 = 6</b>. Das Zeichen · heißt „mal“.</p>',
        fact: 'Die 2er-Reihe sind alle geraden Zahlen.',
        scene: zweier, view,
        calc: ['5 · 2 = ?', 'Auf jedem Teller liegen 2 Kugeln.', 'Zähle in Zweiern: 2, 4, 6, 8, 10', '5 · 2 = <b>10</b>'],
      },
      {
        title: 'Die 5er-Reihe',
        text: '<p>Eine Hand hat <b>5</b> Finger. Die Reihe heißt: <b>5, 10, 15, 20</b>.</p><p>Die Ergebnisse enden immer auf <b>5</b> oder <b>0</b>.</p>',
        fact: 'Auf einer Uhr springt der Minutenzeiger in Fünferschritten von Zahl zu Zahl.',
        scene: fuenfer, view,
        calc: ['4 · 5 = ?', 'Auf jedem Teller liegen 5 Kugeln.', 'Zähle in Fünfern: 5, 10, 15, 20', '4 · 5 = <b>20</b>'],
      },
      {
        title: 'Die 10er-Reihe',
        text: '<p>Hier liegen auf jedem Teller <b>10</b> Kugeln. Die Reihe heißt: <b>10, 20, 30</b>.</p><p>Bei <b>mal 10</b> hängst du einfach eine <b>Null</b> an die Zahl.</p>',
        scene: zehner, view: { radius: 2.7, pitch: 0.08 },
        calc: ['3 · 10 = ?', 'Auf jedem Teller liegen 10 Kugeln.', 'Zähle in Zehnern: 10, 20, 30', '3 · 10 = <b>30</b>'],
      },
      {
        title: 'Tauschaufgaben',
        text: '<p>Dreh das Bild: Aus <b>3 Reihen mit 4</b> werden <b>4 Reihen mit 3</b>. Es bleiben <b>12</b> Kugeln.</p><p>Beim Malnehmen darfst du die Zahlen <b>tauschen</b>.</p>',
        fact: 'Mit Tauschaufgaben lernst du die Reihen schneller: Wenn du 3 · 4 weißt, weißt du auch 4 · 3.',
        scene: tausch, view,
        calc: ['3 · 4 = ?', '3 Reihen mit je 4 Kugeln: 3 · 4 = <b>12</b>', 'Dreh das Bild: 4 Reihen mit je 3.', '4 · 3 = <b>12</b>'],
      },
      {
        title: 'Geteilt',
        text: '<p><b>Teilen</b> heißt: gerecht verteilen. Alle bekommen <b>gleich viel</b>.</p><p>12 Kugeln auf 3 Teller sind <b>4</b> auf jedem Teller. Das Zeichen : heißt „geteilt“.</p>',
        fact: 'Geteilt ist die Umkehraufgabe zu Mal: Aus 3 · 4 = 12 wird 12 : 3 = 4.',
        scene: geteilt, view,
        calc: ['12 : 3 = ?', 'Verteile die Kugeln reihum.', 'Jeder Teller hat gleich viele: 4.', '12 : 3 = <b>4</b>'],
      },
    ],
  });
})(window.WW);
