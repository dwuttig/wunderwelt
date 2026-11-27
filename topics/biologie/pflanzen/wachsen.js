/* Unterthema: Biologie › Pflanzen › Wachsen */
(function (WW) {
  'use strict';
  const { models, geo, node, cloud, bubbles, random, V, smooth, mix } = WW;
  const { skin, solid, once, merge, leaf, flower, soil, growTube, along, stemMat, rootMat, sun, beam } = models;

  const glints = (scene) => scene.add(bubbles({ count: 20, inner: 4, outer: 7, size: 0.18, color: '#eaffc8', seed: 151, alpha: 0.6 }));
  const ball = () => once('ball40', () => geo.sphere(1, 40));

  const SEED = [0, -1.15, 0];
  const STEM = [[0, -1.1, 0], [0.16, -0.7, 0], [0.02, -0.2, 0], [-0.08, 0.55, 0], [0.07, 1.25, 0], [0, 1.9, 0]];
  const ROOT = [[0, -1.25, 0], [-0.08, -1.65, 0.05], [0.07, -2.05, 0], [-0.03, -2.55, 0]];
  const SIDE = [
    [[-0.05, -1.55, 0], [-0.5, -1.7, 0.2], [-0.95, -2.05, 0.3], [-1.15, -2.35, 0.3]],
    [[0.02, -1.75, 0], [0.5, -1.9, -0.1], [0.85, -2.3, -0.2], [1.2, -2.45, -0.2]],
    [[0, -2.0, 0], [-0.35, -2.2, -0.3], [-0.55, -2.5, -0.45]],
  ];
  const LEAVES = [
    { at: 0.5, angle: 0.15, size: 0.75, from: 0.5 },
    { at: 0.66, angle: Math.PI - 0.1, size: 0.85, from: 0.66 },
    { at: 0.82, angle: -0.5, size: 0.7, from: 0.82 },
    { at: 0.9, angle: Math.PI + 0.5, size: 0.55, from: 0.9 },
  ];

  /* Ganze Pflanze. set({ root, stem, seedLeaves, bud, seed }) mit Werten 0..1 */
  function plant(scene) {
    const roots = [growTube(ROOT, 0.07, rootMat()), ...SIDE.map((p) => growTube(p, 0.035, rootMat()))].map((r) => scene.add(r));
    const seed = scene.add(node({ geo: ball(), mat: skin('#c98a4e', '#ffe0b0', 0.8, { emissive: 0.15, noise: 0.35, noiseScale: 6 }), pos: SEED, scale: [0.3, 0.22, 0.22], rot: [0, 0, 0.5] }));
    const stem = scene.add(growTube(STEM, 0.085, stemMat()));
    const starters = [0, Math.PI].map((a) => scene.add(leaf({ rot: [0, a, 0] })));
    const leaves = LEAVES.map((l) => ({ ...l, n: scene.add(leaf({ rot: [0, l.angle, 0.35] })) }));
    const top = scene.add(flower({ scale: 0.55 }));
    return {
      seed, top, roots,
      set({ root = 0, stem: s = 0, seedLeaves = 0, bud = 0, open = 0, size = 1 }) {
        roots[0].set(root);
        roots.slice(1).forEach((r, i) => r.set((root - 0.45 - i * 0.12) / 0.45));
        stem.set(s);
        const high = Math.min(s, 0.42);
        starters.forEach((n, i) => {
          n.visible = s > 0.15;
          n.pos = along(STEM, high);
          n.rot = [0, i * Math.PI, mix(1.35, 0.25, seedLeaves)];
          n.setScale(0.18 + 0.28 * seedLeaves);
        });
        leaves.forEach((l) => {
          const g = smooth(l.from, l.from + 0.18, s);
          l.n.visible = g > 0.02;
          l.n.pos = along(STEM, l.at);
          l.n.rot = [0, l.angle, mix(1.2, 0.3, g)];
          l.n.setScale(l.size * g * size);
        });
        top.visible = bud > 0.02;
        top.pos = along(STEM, s);
        top.setScale(0.55 * bud);
        top.set(open);
      },
    };
  }

  function drops(scene, count, seed) {
    const c = scene.add(cloud(count));
    const r = random(seed);
    const list = Array.from({ length: count }, () => ({ x: (r() - 0.5) * 3.6, z: (r() - 0.5) * 1.8, p: r(), s: 0.12 + r() * 0.14 }));
    return (t, strength = 1, from = 1.8, to = -1.2) => list.forEach((d, i) => {
      const f = (d.p + t * 0.32) % 1;
      c.set(i, [d.x * (1 - f * 0.55), mix(from, to, f), d.z * (1 - f * 0.5)], d.s, '#a8e4ff', Math.sin(f * Math.PI) * strength, 'bubble');
    });
  }

  /* ---------- 1. Der Samen ---------- */
  function samen(scene) {
    const g = scene.add(node({ rot: [0, 0, 0.2] }));
    g.add(node({ geo: ball(), mat: skin('#c98a4e', '#ffe0b0', 0.2, { cut: [0, 0, 1, 0.2], rimAlpha: 0.75, noise: 0.35, noiseScale: 4 }), scale: [2, 1.4, 1.15], order: 0.5 }));
    const store = g.add(node({ geo: ball(), mat: skin('#ffe2a0', '#fff6d8', 0.4, { emissive: 0.18, noise: 0.4, noiseScale: 7 }), pos: [0.35, -0.15, -0.15], scale: [1.35, 0.9, 0.6] }));
    const baby = g.add(node({ pos: [-0.85, 0.05, 0.35] }));
    baby.add(node({ geo: once('embryo', () => geo.tube([[-0.45, -0.55, 0], [-0.25, -0.15, 0], [0, 0.15, 0], [0.25, 0.3, 0]], (v) => 0.17 - 0.05 * v, 40, 12)), mat: solid('#b4e070', '#f4ffc8', { emissive: 0.3 }) }));
    const l1 = baby.add(leaf({ pos: [0.2, 0.28, 0], scale: 0.55, rot: [1.1, 0, 0.35] }));
    baby.add(leaf({ pos: [0.2, 0.28, 0], scale: 0.45, rot: [1.35, 0, -0.15] }));
    glints(scene);
    scene.label('Schale', g, [-0.4, 1.4, 0.2]);
    scene.label('Winzige Pflanze', baby, [-0.1, 0.2, 0.2]);
    scene.label('Vorrat zum Essen', store, [0.35, -0.1, 0.8]);
    return (t) => {
      g.rot[1] = Math.sin(t * 0.35) * 0.3;
      l1.rot[2] = 0.35 + Math.sin(t * 1.3) * 0.06;
    };
  }

  /* ---------- 2. Aufwachen ---------- */
  function erwachen(scene) {
    const p = plant(scene);
    const water = drops(scene, 70, 161);
    soil(scene);
    const warm = scene.add(cloud(1));
    const s = scene.add(sun({ pos: [-2.7, 1.7, -0.5], scale: 0.4 }));
    glints(scene);
    scene.label('Wasser', [1.3, 0.8, 0]);
    scene.label('Wärme', s, [0, 1.2, 0]);
    const l = scene.label('Samen', [0, -0.9, 0.3]);
    return (t) => {
      const q = t % 10;
      const wake = smooth(2.5, 7, q) * (1 - smooth(9.4, 10, q));
      p.set({});
      p.seed.setScale([0.3 * (1 + wake * 0.4), 0.22 * (1 + wake * 0.4), 0.22 * (1 + wake * 0.4)]);
      water(t, 0.9);
      warm.set(0, SEED, 1.4 + wake * 0.5, '#ffbc60', wake * (0.5 + 0.12 * Math.sin(t * 4)));
      l.setText(q < 4.5 ? 'Samen' : 'Er quillt auf');
    };
  }

  /* ---------- 3. Wurzel ---------- */
  function wurzel(scene) {
    const p = plant(scene);
    soil(scene);
    glints(scene);
    const tip = scene.add(cloud(1));
    const l = scene.label('Wurzel', [0, -1.5, 0.3]);
    scene.label('Samen', [0.1, -0.95, 0.3]);
    return (t) => {
      const q = t % 10;
      const g = smooth(0.6, 7.5, q) * (1 - smooth(9.3, 10, q));
      p.set({ root: g });
      const end = along(ROOT, g);
      tip.set(0, end, 0.55, '#fff2c8', g > 0.02 ? 0.8 : 0);
      l.target = V.add(end, [-0.05, 0.05, 0.2]);
      l.visible = g > 0.15;
    };
  }

  /* ---------- 4. Spross ---------- */
  function spross(scene) {
    const p = plant(scene);
    soil(scene);
    scene.add(sun({ pos: [-2.7, 2.1, -0.8], scale: 0.4 }));
    glints(scene);
    const l = scene.label('Spross', [0, 0, 0]);
    const k = scene.label('Keimblätter', [0, 0, 0]);
    return (t) => {
      const q = t % 11;
      const back = 1 - smooth(10.3, 11, q);
      const g = smooth(0.6, 6.5, q) * 0.42 * back;
      const unfold = smooth(5.5, 8, q) * back;
      p.set({ root: 1, stem: g, seedLeaves: unfold });
      p.seed.setScale([0.3 - unfold * 0.14, 0.22 - unfold * 0.1, 0.22 - unfold * 0.1]);
      const end = along(STEM, g);
      l.target = V.add(along(STEM, g * 0.6), [-0.12, 0, 0.15]);
      l.visible = g > 0.12;
      k.target = V.add(end, [0.45, 0.3, 0]);
      k.visible = unfold > 0.5;
    };
  }

  /* ---------- 5. Trinken ---------- */
  function trinken(scene) {
    const p = plant(scene);
    soil(scene);
    glints(scene);
    const total = 46;
    const c = scene.add(cloud(total));
    scene.label('Wurzeln saugen Wasser', [-1.15, -2.3, 0.4]);
    scene.label('Es steigt nach oben', [0.15, 0.2, 0.2]);
    scene.label('Bis in die Blätter', [-0.8, 1.1, 0]);
    return (t) => {
      p.set({ root: 1, stem: 0.95, seedLeaves: 1 });
      for (let i = 0; i < total; i++) {
        const f = (i / total + t * 0.14) % 1;
        const path = SIDE[i % SIDE.length];
        let pos;
        if (f < 0.35) pos = along(path, 1 - f / 0.35);
        else if (f < 0.8) pos = along(STEM, mix(0, LEAVES[i % 2].at, (f - 0.35) / 0.45));
        else {
          const l = LEAVES[i % 2], d = (f - 0.8) / 0.2 * l.size;
          pos = V.add(along(STEM, l.at), [Math.cos(l.angle) * d, d * 0.4, -Math.sin(l.angle) * d]);
        }
        c.set(i, V.add(pos, [0, 0, 0.12]), 0.19, '#a8e4ff', Math.min(1, Math.sin(f * Math.PI) * 3), 'bubble');
      }
    };
  }

  /* ---------- 6. Groß werden ---------- */
  function gross(scene) {
    const p = plant(scene);
    soil(scene);
    const s = scene.add(sun({ pos: [-2.6, 2.2, -0.8], scale: 0.42 }));
    const rays = [0, 1, 2].map(() => scene.add(beam('#ffd27a', 0.022)));
    glints(scene);
    const l = scene.label('Neue Blätter', [0, 0, 0]);
    const top = scene.label('Spitze wächst', [0, 0, 0]);
    return (t) => {
      const q = t % 13;
      const back = smooth(12.2, 13, q);
      const g = mix(mix(0.42, 1, smooth(0.8, 9, q)), 0.42, back);
      p.set({ root: 1, stem: g, seedLeaves: 1, bud: smooth(8.5, 11, q) * (1 - back) });
      rays.forEach((r, i) => r.set(s.pos, [-0.7 + i * 0.2, 1.1 - i * 0.55, 0], 1, 0.55, t));
      const end = along(STEM, g);
      top.target = V.add(end, [0, 0.28, 0]);
      top.visible = q < 8.5;
      l.target = V.add(along(STEM, 0.66), [-0.85, 0.35, 0]);
      l.visible = g > 0.85;
    };
  }

  /* ---------- 7. Blüte ---------- */
  function bluehen(scene) {
    const p = plant(scene);
    soil(scene);
    scene.add(sun({ pos: [-2.6, 2.2, -0.8], scale: 0.42 }));
    glints(scene);
    const l = scene.label('Knospe', [0, 2.35, 0]);
    return (t) => {
      const q = t % 11;
      const open = smooth(2, 6.5, q) * (1 - smooth(10, 11, q));
      p.set({ root: 1, stem: 1, seedLeaves: 1, bud: 1 + open * 0.35, open });
      p.top.rot = [0.5 * open, t * 0.15, 0];
      l.setText(open > 0.6 ? 'Blüte' : 'Knospe');
    };
  }

  const view = { radius: 2.75, pitch: 0.1, target: [0, -0.15, 0] };

  WW.addLesson({
    section: 'biologie',
    topic: 'pflanzen',
    id: 'wachsen',
    title: 'Wachsen',
    summary: 'Vom Samen zur großen Pflanze',
    view: { radius: 1.8 },
    art: (scene) => {
      const g = scene.add(node({ pos: [0, -0.9, 0] }));
      g.add(node({ geo: ball(), mat: skin('#c98a4e', '#ffe0b0', 0.85, { emissive: 0.2 }), scale: [0.55, 0.4, 0.4], rot: [0, 0, 0.4] }));
      g.add(node({ geo: once('artStem', () => geo.tube([[0, 0.1, 0], [0.2, 0.7, 0], [-0.05, 1.2, 0], [0, 1.65, 0]], 0.11, 40, 12)), mat: stemMat() }));
      [0, Math.PI].forEach((a) => g.add(leaf({ pos: [0, 1.62, 0], rot: [0.5, a, 0.35], scale: 0.9 })));
      scene.add(bubbles({ count: 24, inner: 2.2, outer: 4.5, size: 0.22, color: '#eaffc8', seed: 171 }));
      return (t) => { g.rot[1] = Math.sin(t * 0.4) * 0.6; };
    },
    steps: [
      {
        title: 'Alles beginnt im Samen',
        text: '<p>In jedem <b>Samen</b> schläft eine winzige Pflanze. Man nennt sie <b>Keimling</b>.</p><p>Sie hat ihr eigenes Essenspaket dabei: einen <b>Vorrat</b> für die erste Zeit. Außen schützt sie eine harte <b>Schale</b>.</p>',
        fact: 'Manche Samen können sehr lange warten. Ein etwa 2000 Jahre alter Dattelkern ist tatsächlich noch gekeimt.',
        scene: samen, view: { radius: 2.4, pitch: 0.08 },
      },
      {
        title: 'Der Samen wacht auf',
        text: '<p>Damit der Samen erwacht, braucht er <b>Wasser</b>, <b>Wärme</b> und <b>Luft</b>.</p><p>Er saugt sich voll und wird dicker. Bald platzt die Schale auf. Das nennt man <b>Keimen</b>.</p>',
        fact: 'Du kannst das selbst sehen: Lege Bohnen oder Kressesamen auf feuchte Watte.',
        scene: erwachen, view,
      },
      {
        title: 'Zuerst kommt die Wurzel',
        text: '<p>Als Erstes wächst eine <b>Wurzel</b> nach unten in die Erde.</p><p>Sie hält die Pflanze fest und sucht <b>Wasser</b>.</p>',
        fact: 'Die Wurzel merkt, wo unten ist. Auch wenn der Samen verkehrt herum liegt, wächst sie nach unten.',
        scene: wurzel, view,
      },
      {
        title: 'Der Spross streckt sich zum Licht',
        text: '<p>Dann schiebt sich der <b>Spross</b> nach oben, bis er aus der Erde schaut.</p><p>Die ersten kleinen Blätter heißen <b>Keimblätter</b>. Bis hierhin hat die Pflanze von ihrem Vorrat gelebt.</p>',
        fact: 'Pflanzen drehen sich zum Licht. Stell einen Topf ans Fenster und beobachte ihn ein paar Tage.',
        scene: spross, view,
      },
      {
        title: 'Trinken mit den Wurzeln',
        text: '<p>Die Wurzeln nehmen <b>Wasser</b> und <b>Nährsalze</b> aus der Erde auf.</p><p>Durch feine Röhrchen im Stängel steigt alles nach oben bis in die Blätter.</p>',
        fact: 'Stelle eine weiße Blume in Wasser mit Lebensmittelfarbe. Nach einiger Zeit färben sich die Blütenblätter!',
        scene: trinken, view,
      },
      {
        title: 'Größer und größer',
        text: '<p>Jetzt macht die Pflanze ihr Essen selbst, mit Hilfe von <b>Sonnenlicht</b>.</p><p>An den <b>Spitzen</b> entstehen immer neue Zellen. So wird sie länger und bekommt neue Blätter.</p>',
        fact: 'Manche Bambusarten wachsen fast einen Meter an einem einzigen Tag.',
        scene: gross, view,
      },
      {
        title: 'Die Blüte öffnet sich',
        text: '<p>Ist die Pflanze groß genug, bildet sie eine <b>Knospe</b>. Daraus entfaltet sich eine <b>Blüte</b>.</p><p>Mit der Blüte kann die Pflanze neue Samen machen. Wie das geht, erfährst du im Thema <b>Vermehren</b>.</p>',
        fact: 'Auch Gräser und viele Bäume blühen. Ihre Blüten sind oft klein und unauffällig.',
        scene: bluehen, view,
      },
    ],
  });
})(window.WW);
