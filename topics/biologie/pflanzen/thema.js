/* Thema: Biologie › Pflanzen – mit den Modellen, die alle Unterthemen nutzen. */
(function (WW) {
  'use strict';
  const { models, geo, node, mat, cloud, bubbles, random, V, M, clamp } = WW;
  const { skin, solid, once, merge } = models;

  const green = () => once('leafMat', () => skin('#5fb54a', '#d8ff9c', 0.72, { emissive: 0.1, rimAlpha: 0.25, noise: 0.25, noiseScale: 5 }));
  const stemMat = () => once('stemMat', () => solid('#79b84e', '#e4ffb0', { emissive: 0.12 }));
  const rootMat = () => once('rootMat', () => solid('#ecd3a6', '#fff4dc', { emissive: 0.18 }));
  const ball = () => once('ball40', () => geo.sphere(1, 40));

  /* Punkt auf einer Kurve durch die Punktliste (t = 0..1) */
  function along(p, t) {
    const n = p.length - 1;
    const i = Math.min(n - 1, Math.floor(clamp(t) * n)), f = clamp(t) * n - i;
    const a = p[Math.max(0, i - 1)], b = p[i], c = p[i + 1], d = p[Math.min(n, i + 2)];
    return [0, 1, 2].map((k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * f + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * f * f + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * f * f * f));
  }

  /* Schlauch, der wächst: set(0..1) */
  function growTube(points, radius, material) {
    const build = (g) => geo.tube(Array.from({ length: 14 }, (_, i) => along(points, (i / 13) * g)), (v) => radius * (1.15 - 0.6 * v), 48, 10);
    const shape = build(1);
    const n = node({ geo: shape, mat: material });
    let current = 1;
    n.set = (g) => {
      g = clamp(g);
      n.visible = g > 0.01;
      if (!n.visible || Math.abs(g - current) < 0.003) return;
      current = g;
      const next = build(g);
      shape.pos.set(next.pos);
      shape.nrm.set(next.nrm);
      shape.dirty = true;
    };
    n.tip = (g) => along(points, g);
    return n;
  }

  const blade = (key, width, lift) => once(key, () => geo.computeNormals(geo.surface((u, v) => {
    const w = Math.sin(Math.PI * Math.pow(u, 0.75)) * width;
    const s = v * 2 - 1;
    return [u * 1.4, lift * Math.sin(Math.PI * u * 0.9) + 0.14 * s * s * w / width, s * w];
  }, 28, 10)));

  /* Blatt: Stiel bei (0,0,0), zeigt nach +x, Länge 1.4 */
  function leaf(o = {}) {
    const g = node(o);
    g.add(node({ geo: blade('leaf', 0.45, 0.18), mat: o.mat || green() }));
    g.add(node({ geo: once('veins', () => merge([
      [[0, 0, 0], [0.5, 0.18, 0], [0.95, 0.15, 0], [1.35, 0.07, 0]],
      ...[0.3, 0.55, 0.8].flatMap((x) => [-1, 1].map((s) => [[x, 0.14, 0], [x + 0.18, 0.18, s * 0.17], [x + 0.32, 0.2, s * 0.31]])),
    ].map((p, i) => ({ g: geo.tube(p, i ? 0.012 : 0.028, 24, 6), m: M.identity() })))), mat: solid('#c8f090', '#f4ffd8', { emissive: 0.2 }) }));
    return g;
  }

  /* Blüte, Mitte bei (0,0,0), öffnet nach +y. set(offen 0..1) */
  function flower(o = {}) {
    const g = node(o);
    const color = o.color || '#f39aa8';
    const petalMat = skin(color, '#f8c8d0', 0.55, { emissive: 0.04, rimAlpha: 0.25 });
    const petals = [0, 1, 2, 3, 4].map((i) => {
      const turn = g.add(node({ rot: [0, i * Math.PI * 0.4, 0] }));
      const p = turn.add(node({ pos: [0.2, 0, 0] }));
      p.add(node({ geo: blade('petal', 0.55, 0.28), mat: petalMat }));
      return p;
    });
    g.petals = petals;
    g.petalMat = petalMat;
    /* Staubblätter */
    g.stamens = g.add(node());
    const filament = once('filament', () => geo.tube([[0.15, 0, 0], [0.34, 0.4, 0], [0.5, 0.78, 0]], 0.022, 20, 6));
    const anther = solid('#ffcc3f', '#fff2b0', { emissive: 0.35 });
    for (let i = 0; i < 7; i++) {
      const s = g.stamens.add(node({ rot: [0, i * Math.PI * 2 / 7 + 0.3, 0] }));
      s.add(node({ geo: filament, mat: solid('#ffe8b8', '#ffffff', { emissive: 0.2 }) }));
      s.add(node({ geo: ball(), mat: anther, pos: [0.52, 0.82, 0], scale: [0.07, 0.11, 0.07] }));
    }
    /* Stempel: Fruchtknoten, Griffel, Narbe */
    g.ovary = g.add(node({ geo: ball(), mat: skin('#8cc860', '#e8ffb8', 0.4, { emissive: 0.1 }), pos: [0, 0.12, 0], scale: [0.24, 0.3, 0.24], order: 0.2 }));
    g.egg = g.add(node({ geo: ball(), mat: solid('#fff0c0', '#ffffff', { emissive: 0.4 }), pos: [0, 0.1, 0], scale: 0.09 }));
    g.style = g.add(node({ geo: once('style', () => geo.tube([[0, 0.38, 0], [0, 0.7, 0], [0, 1.02, 0]], 0.055, 20, 10)), mat: skin('#a8d870', '#f0ffc8', 0.45, { emissive: 0.15 }), order: 0.3 }));
    g.stigma = g.add(node({ geo: ball(), mat: solid('#d8e860', '#ffffd0', { emissive: 0.25 }), pos: [0, 1.07, 0], scale: [0.14, 0.08, 0.14] }));
    g.set = (open) => petals.forEach((p) => { p.rot[2] = 1.45 - open * 1.2; });
    g.set(1);
    return g;
  }

  /* Biene, blickt nach +x. set(zeit) lässt die Flügel schlagen. */
  function bee(o = {}) {
    const g = node(o);
    const yellow = solid('#ffbf33', '#fff0b0', { emissive: 0.18, noise: 0.3, noiseScale: 9 });
    const dark = mat({ color: '#3a2a22', rim: '#c89860', noise: 0.3, noiseScale: 9 });
    [[-0.5, 0.19, dark], [-0.34, 0.27, yellow], [-0.18, 0.3, dark], [-0.02, 0.28, yellow]].forEach(([x, r, m]) =>
      g.add(node({ geo: ball(), mat: m, pos: [x, 0, 0], scale: [0.12, r, r] })));
    g.add(node({ geo: ball(), mat: yellow, pos: [0.24, 0.03, 0], scale: 0.23 }));
    g.add(node({ geo: ball(), mat: dark, pos: [0.52, 0.04, 0], scale: 0.17 }));
    [-1, 1].forEach((s) => {
      g.add(node({ geo: ball(), mat: mat({ color: '#101418', spec: 0.9 }), pos: [0.62, 0.08, s * 0.1], scale: 0.07 }));
      g.add(node({ geo: once('antenna' + s, () => geo.tube([[0.6, 0.16, s * 0.06], [0.74, 0.36, s * 0.12], [0.92, 0.38, s * 0.18]], 0.015, 16, 6)), mat: dark }));
      [-0.1, 0.15, 0.36].forEach((x, i) => g.add(node({ geo: once('leg' + i + s, () => geo.tube([[x, -0.18, s * 0.1], [x + 0.05, -0.38, s * 0.24], [x - 0.02, -0.52, s * 0.28]], 0.022, 12, 6)), mat: dark })));
    });
    const wings = [-1, 1].map((s) => {
      const w = g.add(node({ pos: [0.15, 0.22, s * 0.08] }));
      w.add(node({ geo: ball(), mat: skin('#d8f2ff', '#ffffff', 0.18, { noise: 0 }), pos: [-0.18, 0.04, s * 0.38], rot: [0, s * 0.5, 0], scale: [0.22, 0.015, 0.45] }));
      w.side = s;
      return w;
    });
    g.set = (t) => wings.forEach((w) => { w.rot[0] = w.side * (-0.35 + Math.sin(t * 38) * 0.45); });
    g.set(0);
    return g;
  }

  /* Durchscheinende Erde mit Krümeln; Oberfläche bei y = top */
  function soil(scene, top = -0.5, height = 2.2, width = 5.6) {
    const box = scene.add(node({
      geo: once('soil' + height + width, () => geo.roundedBox(width, height, 2.6, 0.12)),
      mat: skin('#7a4e34', '#d29a70', 0.2, { noise: 0.6, noiseScale: 3.5, rimAlpha: 0.2 }), pos: [0, top - height / 2, 0], order: -0.6,
    }));
    const total = 260;
    const crumbs = scene.add(cloud(total));
    const r = random(131);
    for (let i = 0; i < total; i++) {
      const y = i < 90 ? top - r() * 0.08 : top - r() * height * 0.95;
      crumbs.set(i, [(r() - 0.5) * width * 0.95, y, (r() - 0.5) * 2.4], 0.05 + r() * 0.09, i % 3 ? '#c08458' : '#e8b484', 0.45, 'bubble');
    }
    return box;
  }

  const plantGreen = { leaf, flower, bee, soil, growTube, along, stemMat, rootMat, leafGreen: green };
  Object.assign(models, plantGreen);

  WW.addTopic({
    section: 'biologie',
    id: 'pflanzen',
    theme: 'garten',
    title: 'Pflanzen',
    summary: 'Wie Pflanzen leben und wachsen',
    view: { radius: 1.8 },
    art: (scene) => {
      const f = scene.add(flower({ pos: [0, -0.35, 0], scale: 1.05, rot: [0.55, 0, 0] }));
      scene.add(bubbles({ count: 28, inner: 2.2, outer: 4.5, size: 0.22, color: '#eaffc8', seed: 141 }));
      return (t) => { f.rot[1] = t * 0.18; };
    },
  });
})(window.WW);
