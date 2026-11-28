/* Unterthema: Biologie › Krankheiten › Bakterien */
(function (WW) {
  'use strict';
  const { models, kit, geo, node, cloud, bubbles, random, V, smooth, mix, sphereDirections } = WW;
  const { virus, cell, skin, solid, once, coil } = models;

  const glints = (scene, o) => scene.add(bubbles({ count: 22, inner: 4.2, outer: 7, size: 0.2, seed: 311, alpha: 0.6, ...o }));

  /* ---------- Bakterium: Stäbchen, liegt entlang x, Länge ca. 2.7 ----------
     simple: nur Hülle und Erbgut (für viele Kopien); tail: mit Geißel.
     swim(t) lässt die Geißel schlagen. */
  const GREEN = '#58b890', RIM = '#c8ffe0';
  const body = () => once('bio-bac-wall', () => geo.capsule(1.6, 0.55));
  const dna = () => once('bio-bac-dna', () => coil(41, 0.6, 34));
  const tailShape = () => once('bio-bac-tail', () => geo.tube(Array.from({ length: 36 }, (_, i) => {
    const f = i / 35, a = f * Math.PI * 5.2, r = 0.24 * smooth(0, 0.18, f);
    return [-1.3 - f * 1.9, Math.sin(a) * r, Math.cos(a) * r - r * (1 - smooth(0, 0.2, f))];
  }), 0.035, 140, 8));

  function bacterium(o = {}) {
    const g = node(o);
    const color = o.color || GREEN;
    g.wall = g.add(node({ geo: body(), mat: skin(color, o.rim || RIM, o.simple ? 0.45 : 0.24, { emissive: 0.08, noise: 0.3, noiseScale: 5 }), order: 0.2 }));
    g.dna = g.add(node({ geo: dna(), mat: solid('#ffd766', '#fff6d0', { emissive: 0.5 }), scale: [1.55, 0.55, 0.55] }));
    if (o.tail) g.tail = g.add(node({ geo: tailShape(), mat: solid('#a8e8c8', '#e8fff4', { emissive: 0.2 }) }));
    g.swim = (t) => { if (g.tail) g.tail.rot[0] = t * 6; };
    return g;
  }

  /* Kugelbakterien in einer Kette (wie die Scharlach-Erreger) */
  function chain(parent, pos, count, size, color) {
    const g = parent.add(node({ pos }));
    const shape = once('bio-coccus', () => geo.sphere(1, 20));
    const m = skin(color, '#ffd8f0', 0.65, { emissive: 0.15 });
    for (let i = 0; i < count; i++) g.add(node({ geo: shape, mat: m, pos: [(i - (count - 1) / 2) * size * 1.75, Math.sin(i * 1.1) * size * 0.8, 0], scale: size }));
    return g;
  }

  /* ---------- 1. Was ist ein Bakterium? ---------- */
  function was(scene) {
    const big = scene.add(bacterium({ tail: true, scale: 1.15, pos: [0.4, 0.15, 0.2] }));
    const friends = [
      { n: scene.add(bacterium({ simple: true, tail: true, scale: 0.35 })), p: [-1.3, 1.5, -0.8], r: 0.4 },
      { n: scene.add(bacterium({ simple: true, scale: 0.3, color: '#8ab8e0' })), p: [1.7, -1.4, -0.5], r: -0.7 },
      { n: scene.add(chain(scene, [0, 0, 0], 5, 0.17, '#c080c0')), p: [-1.4, -1.35, -0.2], r: 0.3 },
    ];
    glints(scene);
    scene.label('Ein Bakterium', big, [0.2, 0.55, 0.3]);
    scene.label('Andere Formen', friends[2].n, [0, 0.35, 0]);
    scene.label('Geißel', big, [-2.05, -0.15, 0]);
    return (t) => {
      big.swim(t);
      big.rot = [Math.sin(t * 0.5) * 0.15, Math.sin(t * 0.35) * 0.25, 0.12 + Math.sin(t * 0.6) * 0.06];
      big.pos = [0.4 + Math.sin(t * 0.4) * 0.15, 0.15 + Math.sin(t * 0.8) * 0.08, 0.2];
      friends.forEach((f, i) => {
        f.n.pos = V.add(f.p, [Math.sin(t * 0.7 + i * 2) * 0.2, Math.cos(t * 0.6 + i) * 0.15, 0]);
        f.n.rot = [0, Math.sin(t * 0.4 + i) * 0.3, f.r + Math.sin(t * 0.5 + i) * 0.2];
        if (f.n.swim) f.n.swim(t);
      });
    };
  }

  /* ---------- 2. Größenvergleich: Zelle 20, Bakterium 2, Virus 0,1 (Tausendstel mm) ---------- */
  function groesse(scene) {
    const big = scene.add(cell({ pos: [-1.2, -0.35, 0], scale: 1.75 }));
    const bacPos = [1.15, -0.65, 0.4];
    const small = scene.add(bacterium({ simple: true, pos: bacPos, scale: 0.13 }));
    const virusPos = [1.75, -1.2, 0.4];
    const tiny = scene.add(virus({ simple: true, pos: virusPos, scale: 0.009 }));
    const lensPos = [1.55, 1.2, 0];
    const lens = scene.add(node({ pos: lensPos }));
    lens.add(node({ geo: once('bio-lens', () => geo.torus(1.05, 0.035)), mat: solid('#d9eef5', '#ffffff', { emissive: 0.2 }), rot: [Math.PI / 2, 0, 0] }));
    const zoomBac = lens.add(bacterium({ simple: true, pos: [-0.15, 0.2, 0], scale: 0.5, rot: [0, 0, 0.35] }));
    const zoomVirus = lens.add(virus({ simple: true, pos: [0.35, -0.55, 0], scale: 0.03 }));
    const marker = scene.add(cloud(2));
    [[[-0.95, -0.45, 0], bacPos], [[0.6, -0.87, 0], virusPos]].forEach(([from, to]) => scene.add(node({
      geo: geo.tube([V.add(lensPos, from), to], 0.008, 16, 6), mat: skin('#d9eef5', '#ffffff', 0.3, { emissive: 0.3 }),
    })));
    glints(scene);
    scene.label('Körperzelle', big, [-0.1, 0.8, 0.5]);
    scene.label('Bakterium', bacPos);
    scene.label('Virus', virusPos, [0.1, -0.05, 0]);
    scene.label('Vergrößert', lens, [0, 0.95, 0]);
    scene.label('Virus', zoomVirus, [0, 0, 0]);
    return (t) => {
      marker.set(0, bacPos, 0.6 + 0.1 * Math.sin(t * 3), '#b8ffd8', 0.35);
      marker.set(1, virusPos, 0.25 + 0.12 * Math.sin(t * 3 + 2), '#ff9d7a', 0.9);
      small.rot[2] = 0.35 + Math.sin(t * 0.8) * 0.2;
      zoomBac.rot[1] = Math.sin(t * 0.5) * 0.3;
      tiny.rot[1] = t;
      zoomVirus.rot[1] = t * 0.6;
    };
  }

  /* ---------- 3. Aufbau ---------- */
  function aufbau(scene) {
    const g = scene.add(node({ pos: [0.45, 0, 0] }));
    const layer = (key, make, m, order) => g.add(node({ geo: once(key, make), mat: m, order }));
    const wall = layer('bio-cut-wall', () => geo.capsule(1.9, 0.9), skin('#58b890', RIM, 0.34, { cut: [0, 0, 1, 0.1], rimAlpha: 0.6, noise: 0.3, noiseScale: 5 }), 0.5);
    layer('bio-cut-membrane', () => geo.capsule(1.8, 0.74), skin('#e8c870', '#fff4c8', 0.2, { cut: [0, 0, 1, 0.1], rimAlpha: 0.55 }), 0.4);
    const genes = g.add(node({ geo: dna(), mat: solid('#ffb050', '#fff0c0', { emissive: 0.45 }), scale: [1.9, 0.8, 0.65] }));
    const tail = g.add(node({ geo: tailShape(), mat: solid('#a8e8c8', '#e8fff4', { emissive: 0.2 }), pos: [-0.32, 0, 0] }));
    const dots = g.add(cloud(60));
    const r = random(321);
    const list = Array.from({ length: 60 }, () => [(r() - 0.5) * 2.7, (r() - 0.5) * 1.05, (r() - 0.7) * 0.7, r() * 6]);
    glints(scene);
    scene.label('Zellwand', g, [0.9, 0.9, 0]);
    scene.label('Zellhaut', g, [-0.8, 0.72, 0.1]);
    scene.label('Erbgut', genes, [0.15, 0, 0.5]);
    scene.label('Werkbänke', g, [0.9, -0.45, 0.35]);
    scene.label('Geißel', g, [-2.45, -0.2, 0]);
    return (t) => {
      g.rot[1] = Math.sin(t * 0.35) * 0.25;
      g.rot[0] = Math.sin(t * 0.5) * 0.08;
      tail.rot[0] = t * 6;
      wall.setScale(1 + Math.sin(t * 1.5) * 0.008);
      list.forEach((d, i) => dots.set(i, [d[0] + Math.sin(t * 0.8 + d[3]) * 0.07, d[1] + Math.cos(t + d[3]) * 0.07, d[2]], 0.11, '#a8e4ee', 0.85, 'bubble'));
    };
  }

  /* ---------- 4. Teilen ---------- */
  /* Plätze je Generation; Bakterium k hat die Kinder 2k und 2k+1 */
  const PLACES = [
    [[0, 0]],
    [[-1.15, 0], [1.15, 0]],
    [[-1.15, 0.8], [-1.15, -0.8], [1.15, 0.8], [1.15, -0.8]],
    [[-1.7, 0.8], [-0.6, 0.8], [-1.7, -0.8], [-0.6, -0.8], [0.6, 0.8], [1.7, 0.8], [0.6, -0.8], [1.7, -0.8]],
  ];
  PLACES.push(PLACES[3].flatMap(([x, y]) => [[x, y + 0.4], [x, y - 0.4]]));
  const SIZES = [0.9, 0.62, 0.48, 0.36, 0.32];

  function teilen(scene) {
    const all = Array.from({ length: 16 }, () => scene.add(bacterium({ simple: true })));
    const flash = scene.add(cloud(16));
    glints(scene);
    const clock = scene.label('', [0, 1.7, 0]);
    const count = scene.label('', [0, -1.95, 0]);
    return (t) => {
      const q = t % 15;
      const gen = Math.max(0, Math.min(4, Math.floor((q - 0.5) / 2.6)));
      const local = q - 0.5 - gen * 2.6;
      /* 0..1: erst strecken, dann trennen */
      const grow = gen < 4 ? smooth(0.5, 1.4, local) : 0;
      const split = gen < 4 ? smooth(1.4, 2.5, local) : 0;
      const show = smooth(0, 0.5, q) * (1 - smooth(14.4, 15, q));
      all.forEach((n, i) => {
        const parent = i >> (4 - gen);
        const child = gen < 4 ? i >> (3 - gen) : parent;
        const dividing = split > 0.001;
        const span = 1 << (4 - gen - (dividing ? 1 : 0));
        n.visible = i % span === 0;
        const from = PLACES[gen][parent];
        const to = dividing ? PLACES[gen + 1][child] : from;
        const wobble = Math.sin(t * 1.4 + i) * 0.03;
        n.pos = [mix(from[0], to[0], split), mix(from[1], to[1], split) + wobble, 0];
        const s = dividing ? mix(SIZES[gen], SIZES[gen + 1], split) : SIZES[gen];
        const stretch = dividing ? mix(1.35, 1, split) : 1 + grow * 0.35;
        n.setScale([s * stretch, s, s]);
        n.alpha = show;
        const spark = gen < 4 ? Math.max(0, 1 - Math.abs(local - 1.45) * 2.5) : 0;
        flash.set(i, n.pos, 0.5 + spark * 0.9, '#d8ffe8', n.visible ? spark * 0.7 * show : 0);
      });
      const done = gen < 4 && local > 2 ? gen + 1 : gen;
      clock.setText(done ? 'Nach ' + done * 20 + ' Minuten' : 'Am Anfang');
      count.setText(done ? (1 << done) + ' Bakterien' : '1 Bakterium');
    };
  }

  /* ---------- 5. Nützliche Bakterien ---------- */
  function helfer(scene) {
    /* Joghurtglas */
    const glass = scene.add(node({ pos: [-1.45, 0.65, 0] }));
    kit.lathe(glass, [[0.001, -0.75], [0.6, -0.72], [0.66, -0.55], [0.76, 0.6], [0.8, 0.68]], skin('#c8e8f0', '#ffffff', 0.08, { rimAlpha: 0.45, noise: 0 }), [0, 0, 0]).order = 0.5;
    kit.lathe(glass, [[0.001, -0.7], [0.55, -0.66], [0.6, -0.5], [0.66, 0.2], [0.45, 0.28], [0.001, 0.33]], skin('#d8d0bc', '#fff8e8', 0.8, { rimAlpha: 0.1, emissive: 0 }), [0, 0, 0]);
    /* Darmschlinge */
    const gut = scene.add(node({ pos: [1.45, 0.65, 0] }));
    kit.tube(gut, [[-0.95, 0.65, 0], [-0.2, 0.75, 0], [0.55, 0.35, 0], [0.1, -0.05, 0], [-0.55, -0.3, 0], [0, -0.7, 0], [0.9, -0.55, 0]], 0.27, skin('#e08088', '#ffc8c0', 0.2, { rimAlpha: 0.55 })).order = 0.5;
    /* Komposthaufen */
    const heap = scene.add(node({ pos: [0, -1.35, 0] }));
    const r = random(331);
    const colors = ['#6a4428', '#58381f', '#7a8c34', '#a87830', '#4a7028'];
    for (let i = 0; i < 40; i++) {
      const x = (r() - 0.5) * 2.4, top = 0.75 * (1 - Math.pow(x / 1.3, 2));
      const c = colors[i % colors.length], flat = i % 5 > 1;
      kit.ball(heap, c, [x, -0.45 + r() * top, (r() - 0.5) * 0.9], flat ? [0.3, 0.07, 0.18] : [0.24, 0.18, 0.22], 'matte').rot = [r() - 0.5, r() * 3, (r() - 0.5) * 1.4];
    }
    const homes = [
      [-1.75, 0.55, 0.75], [-1.2, 0.85, 0.75], [-1.35, 0.2, 0.75],
      [0.85, 1.35, 0.3], [1.75, 0.95, 0.35], [1.05, 0.4, 0.3], [1.65, 0, 0.35],
      [-0.75, -1.25, 0.75], [0.1, -0.95, 0.75], [0.8, -1.4, 0.75],
    ];
    const helpers = homes.map((p, i) => scene.add(bacterium({ simple: true, scale: 0.15, color: ['#68d0a0', '#80c8f0', '#e0c860'][i % 3] })));
    const sparks = scene.add(cloud(24));
    const spots = Array.from({ length: 24 }, (_, i) => [homes[i % homes.length], r(), r() - 0.5]);
    glints(scene);
    scene.label('Joghurt', glass, [0, 0.75, 0]);
    scene.label('In deinem Darm', gut, [0.15, 0.95, 0]);
    scene.label('Kompost', heap, [1.05, 0.05, 0.5]);
    return (t) => {
      helpers.forEach((n, i) => {
        n.pos = V.add(homes[i], [Math.sin(t * 0.9 + i * 2) * 0.15, Math.cos(t * 0.7 + i) * 0.1, 0]);
        n.rot = [t * 0.5 + i, Math.sin(t * 0.4 + i) * 0.5, i + Math.sin(t * 0.6 + i) * 0.4];
      });
      spots.forEach(([p, phase, dx], i) => {
        const f = (phase + t * 0.25) % 1;
        sparks.set(i, [p[0] + dx * 0.5, p[1] + f * 0.5, p[2]], 0.15, '#e8ffb0', Math.sin(f * Math.PI) * 0.85, 'glow');
      });
    };
  }

  /* ---------- Zahn (Krone oben, Wurzeln unten, ca. 2.6 hoch) ---------- */
  function tooth(parent, pos, scale) {
    const g = parent.add(node({ pos, scale }));
    const m = skin('#b4ae9c', '#383838', 1, { rimAlpha: 0, noise: 0.08, spec: 0.35, emissive: 0 });
    kit.box(g, [1.8, 1.45, 1.3], m, [0, 0.45, 0], undefined, 0.42);
    [[-0.52, -0.3], [0.52, -0.3], [-0.52, 0.3], [0.52, 0.3]].forEach(([x, z]) => kit.ball(g, m, [x, 1.05, z], [0.42, 0.28, 0.34]));
    [-1, 1].forEach((s) => kit.tube(g, [[s * 0.45, 0, 0], [s * 0.55, -0.65, 0], [s * 0.42, -1.25, 0]], 0.3, m));
    return g;
  }

  /* ---------- 6. Krankmachende Bakterien ---------- */
  function krank(scene) {
    const th = tooth(scene, [-1.15, -0.25, 0], 1);
    kit.box(scene, [2.5, 0.65, 1.55], skin('#c05862', '#ffb0b0', 0.55), [-1.15, -0.75, 0], 'glass', 0.35);
    const hole = th.add(node({ geo: once('bio-hole', () => geo.sphere(1, 24, geo.wobble(0.2, 5, 41))), mat: skin('#5a3418', '#a87848', 0.95, { rimAlpha: 0.1, emissive: 0 }), pos: [0.2, 0.5, 0.64] }));
    const seats = [[-0.55, 0.75, 0.75], [0.6, 0.85, 0.72], [-0.2, 0.2, 0.8], [0.65, 0.2, 0.75], [-0.6, 0.25, 0.72], [0.05, 0.95, 0.75]];
    const bugs = seats.map(() => chain(th, [0, 0, 0], 4, 0.085, '#b068c8'));
    const sugar = [0, 1, 2].map(() => kit.box(scene, [0.34, 0.34, 0.34], '#d8e0e8', [0, 0, 0], 'matte', 0.12));
    const acid = scene.add(cloud(26));
    const r = random(341);
    const drops = Array.from({ length: 26 }, () => [(r() - 0.5) * 1.5, r(), r() * 0.3]);
    /* Scharlach-Bakterien: lange Kugelketten */
    const strep = [[1.45, 0.85, 0], [1.75, -0.05, 0.3], [1.35, -0.9, 0]].map((p, i) => chain(scene, p, 6 - i % 2, 0.15, '#d86888'));
    glints(scene);
    const s = scene.label('Zucker', [-2.15, 1.45, 0.5]);
    scene.label('Karies-Bakterien', th, [-0.5, 0.75, 0.9]);
    const h = scene.label('Loch im Zahn', th, [0.25, 0.4, 0.95]);
    scene.label('Scharlach-Bakterien', [1.5, 1.1, 0]);
    return (t) => {
      const q = t % 12;
      const reset = 1 - smooth(11.2, 12, q);
      sugar.forEach((n, i) => {
        const p = smooth(0.4 + i * 0.5, 2.4 + i * 0.5, q);
        n.pos = V.lerp([-2.5 + i * 0.7, 2.1 + i * 0.1, 0.9], [-1.6 + i * 0.45, 0.4 + (i % 2) * 0.35, 0.95], p);
        n.rot = [p * 3 + i, p * 2, i];
        const eaten = smooth(3.4, 5.4, q);
        n.setScale(1 - eaten * 0.85);
        n.alpha = smooth(0, 0.5, q) * (1 - smooth(4.6, 5.4, q));
      });
      bugs.forEach((n, i) => {
        n.pos = V.add(seats[i], [Math.sin(t * 1.3 + i) * 0.05, Math.cos(t * 1.1 + i * 2) * 0.05, 0]);
        n.rot = [0, 0, i * 1.1 + Math.sin(t * 0.8 + i) * 0.2];
      });
      const sour = smooth(4, 6, q) * reset;
      drops.forEach((d, i) => {
        const f = (d[1] + t * 0.45) % 1;
        acid.set(i, [-1.15 + d[0], 0.75 - f * 0.65 + d[2], 0.95], 0.15, '#c8f050', sour * Math.sin(f * Math.PI), 'bubble');
      });
      const dig = smooth(5.5, 10, q) * reset;
      hole.visible = dig > 0.03;
      hole.setScale([0.36 * dig, 0.3 * dig, 0.12 * dig]);
      strep.forEach((n, i) => {
        n.pos[1] = [0.85, -0.05, -0.9][i] + Math.sin(t * 0.8 + i * 2) * 0.1;
        n.rot = [t * 0.3 + i, 0, (i - 1) * 0.5 + Math.sin(t * 0.5 + i) * 0.25];
      });
      s.visible = q > 1 && q < 4.8;
      h.visible = dig > 0.5;
    };
  }

  /* ---------- 7. Antibiotika ---------- */
  function antibiotika(scene) {
    const homes = [[-1.45, 0.5, 0], [-1.1, -0.55, 0.4], [-1.55, -1.55, -0.2]];
    const bugs = homes.map((p, i) => scene.add(bacterium({ simple: true, pos: p, scale: 0.44, rot: [0, 0, (i - 1) * 0.4] })));
    const vPos = [1.45, -0.55, 0];
    const v = scene.add(virus({ simple: true, pos: vPos, scale: 0.65 }));
    const pill = scene.add(node({ pos: [0, 1.75, 0] }));
    pill.add(node({ geo: once('bio-pill', () => geo.capsule(0.6, 0.27)), mat: solid('#d87858', '#ffd8c0', { emissive: 0.1, spec: 0.4 }) }));
    const N = 70;
    const meds = scene.add(cloud(N));
    const bits = scene.add(cloud(72));
    const r = random(351);
    const shards = sphereDirections(24);
    const jit = Array.from({ length: N }, () => [r() - 0.5, r() - 0.5, r() - 0.5, r()]);
    glints(scene);
    const pl = scene.label('Antibiotikum', pill, [0, 0.15, 0]);
    const bl = scene.label('Bakterien', [-1.55, 0.95, 0]);
    const vl = scene.label('Virus', v, [0, 1.3, 0]);
    return (t) => {
      const q = t % 12;
      const show = smooth(0, 0.6, q) * (1 - smooth(11.3, 12, q));
      pill.pos[1] = 1.75 + Math.sin(t * 1.5) * 0.06;
      pill.rot = [0, 0, 0.35 + Math.sin(t * 0.7) * 0.2];
      for (let i = 0; i < N; i++) {
        const side = i % 2;
        const f = (t * 0.28 + jit[i][3]) % 1;
        const target = side ? vPos : homes[(i >> 1) % 3];
        const hit = V.add(target, [jit[i][0] * 0.8, jit[i][1] * 0.6, jit[i][2] * 0.6 + 0.35]);
        let p = V.lerp(pill.pos, hit, Math.min(1, f / 0.75));
        /* Am Virus prallen die Teilchen einfach ab */
        if (side) {
          const out = V.norm(V.add(V.sub(pill.pos, vPos), [jit[i][0] * 2 + 1, jit[i][1], jit[i][2]]));
          const near = V.add(vPos, V.mul(V.norm(V.sub(pill.pos, vPos)), 1.05));
          p = f < 0.7 ? V.lerp(pill.pos, near, f / 0.7) : V.add(near, V.mul(out, (f - 0.7) * 3));
        }
        meds.set(i, p, 0.14, '#ffc080', smooth(1, 2.2, q) * Math.sin(f * Math.PI) * show, 'bubble');
      }
      bugs.forEach((n, i) => {
        const burst = smooth(4.5 + i * 1.3, 5.8 + i * 1.3, q);
        const swell = smooth(3.2 + i * 1.3, 4.6 + i * 1.3, q);
        n.pos = V.add(homes[i], [Math.sin(t * 6 + i) * 0.04 * swell * (1 - burst), Math.sin(t * 0.8 + i) * 0.06, 0]);
        n.wall.setScale([1 + swell * 0.05, 1 + swell * 0.3 + burst * 0.5, 1 + swell * 0.3 + burst * 0.5]);
        n.alpha = show * (1 - burst);
        const fly = smooth(4.5 + i * 1.3, 7 + i * 1.3, q);
        shards.forEach((d, k) => bits.set(i * 24 + k, V.add(homes[i], [d[0] * (0.4 + fly * 0.8), d[1] * (0.25 + fly * 0.7), d[2] * 0.4]), 0.13, '#a8f0c8', burst * (1 - fly) * show, 'bubble'));
      });
      v.rot[1] = t * 0.3;
      v.alpha = show;
      pl.visible = q < 11;
      bl.setText(q > 8 ? 'Bakterien: kaputt' : 'Bakterien');
      vl.setText(q > 5 ? 'Virus: bleibt heil' : 'Virus');
    };
  }

  /* ---------- 8. Sauber bleiben ---------- */
  function sauber(scene) {
    const xs = [-1.65, 0, 1.65];
    xs.forEach((x) => tooth(scene, [x, -0.85, 0], 0.82));
    kit.box(scene, [5, 0.7, 1.4], skin('#c05862', '#ffb0b0', 0.55), [0, -1.4, 0], 'glass', 0.3);
    const brush = scene.add(node());
    kit.box(brush, [1.5, 0.28, 0.65], '#3898c8', [0, 0.62, 0], 'solid', 0.35);
    kit.tube(brush, [[0.65, 0.65, 0], [1.4, 0.82, 0], [2.0, 1.3, 0]], 0.13, '#3898c8', 'solid');
    const bristle = skin('#a8c4d0', '#506878', 0.8, { emissive: 0, rimAlpha: 0.15 });
    for (let i = 0; i < 7; i++) for (const z of [-0.18, 0.18]) kit.rod(brush, [-0.6 + i * 0.2, 0.55, z], [-0.6 + i * 0.2, 0.05, z], 0.055, bristle);
    const r = random(361);
    const bugs = Array.from({ length: 18 }, (_, i) => {
      const n = chain(scene, [0, 0, 0], 3, 0.075, '#b068c8');
      n.home = [mix(-2.2, 2.2, i / 17) + (r() - 0.5) * 0.15, -0.9 + r() * 0.75, 0.68];
      n.a = r() * 3;
      return n;
    });
    const foam = scene.add(cloud(55));
    const puffs = Array.from({ length: 55 }, () => [r() - 0.5, r(), r() * 0.5, 0.14 + r() * r() * 0.4]);
    glints(scene);
    const bl = scene.label('Zahnbürste', brush, [0.1, 0.8, 0]);
    const kl = scene.label('Bakterien', [-1.7, -1.15, 0.9]);
    return (t) => {
      const q = t % 12;
      const sweep = smooth(1, 9, q);
      const x = mix(-1.9, 1.9, sweep) + Math.sin(q * 8) * 0.22;
      const lift = smooth(9.2, 10.5, q);
      brush.pos = [x, 0.23 + lift * 0.8, 0.3];
      brush.alpha = smooth(0, 0.6, q) * (1 - smooth(11.3, 12, q));
      bugs.forEach((n, i) => {
        const when = 1.2 + (i / 17) * 7.6;
        const gone = smooth(when, when + 0.9, q);
        n.pos = V.add(n.home, [gone * 0.3 * Math.sin(i * 3), -gone * 0.9, gone * 0.4]);
        n.rot = [0, 0, n.a + gone * 4 + Math.sin(t + i) * 0.15];
        n.alpha = (1 - gone) * smooth(0, 0.6, q);
      });
      puffs.forEach((p, i) => {
        const f = (p[1] + t * 0.5) % 1;
        foam.set(i, [x + p[0] * 1.7 - f * 0.3, 0.15 + lift * 0.4 + f * 0.65 - p[2], 0.75], p[3], '#cdefff', smooth(1, 1.8, q) * (1 - smooth(9.2, 10.4, q)) * Math.sin(f * Math.PI) * 0.75, 'bubble');
      });
      kl.visible = q < 4;
      bl.setText(q > 9.5 ? 'Alles sauber!' : 'Zahnbürste');
    };
  }

  WW.addLesson({
    section: 'biologie',
    topic: 'krankheiten',
    id: 'bakterien',
    title: 'Bakterien',
    summary: 'Winzige Lebewesen: Helfer und Störenfriede',
    view: { radius: 1.75 },
    art: (scene) => {
      const b = scene.add(bacterium({ tail: true, scale: 0.7, pos: [0.4, 0, 0] }));
      scene.add(bubbles({ count: 28, inner: 2.2, outer: 4.5, size: 0.22, seed: 371 }));
      return (t) => {
        b.swim(t);
        b.rot = [0, Math.sin(t * 0.35) * 0.4, 0.4];
      };
    },
    steps: [
      {
        title: 'Was ist ein Bakterium?',
        text: '<p>Ein <b>Bakterium</b> ist ein winziges <b>Lebewesen</b>. Es besteht aus nur <b>einer einzigen Zelle</b>.</p><p>Mehrere davon heißen <b>Bakterien</b>. Sie sind fast überall: in der Erde, im Wasser, auf deiner Haut und in deinem Bauch.</p>',
        fact: 'Bakterien haben verschiedene Formen: Manche sehen aus wie Stäbchen, andere wie Kugeln oder Spiralen.',
        scene: was, view: { radius: 2.65, pitch: 0.08 },
      },
      {
        title: 'Wie klein sind Bakterien?',
        text: '<p>Bakterien sind so klein, dass du sie nur mit einem <b>Mikroskop</b> sehen kannst.</p><p>Ein typisches Bakterium ist etwa <b>10-mal kleiner</b> als eine Zelle deines Körpers.</p><p>Ein <b>Virus</b> ist noch viel kleiner, hier etwa 20-mal kleiner als das Bakterium.</p>',
        fact: 'Ungefähr 500 Bakterien hintereinander sind zusammen nur 1 Millimeter lang.',
        scene: groesse, view: { radius: 3.0, pitch: 0.06 },
      },
      {
        title: 'So ist es gebaut',
        text: '<p>Außen schützt eine feste <b>Zellwand</b>. Darunter liegt die dünne <b>Zellhaut</b>.</p><p>Innen schwimmt das <b>Erbgut</b>. Das ist der Bauplan. Winzige <b>Werkbänke</b> bauen danach alles, was gebraucht wird.</p><p>Manche Bakterien haben eine <b>Geißel</b>. Damit schwimmen sie.</p>',
        fact: 'Bakterien haben keinen Zellkern. Ihr Erbgut liegt einfach mitten in der Zelle.',
        scene: aufbau, view: { radius: 2.9, pitch: 0.08 },
      },
      {
        title: 'Aus eins mach zwei',
        text: '<p>Bakterien vermehren sich durch <b>Teilung</b>: Eines wird länger und teilt sich in zwei.</p><p>Bei guten Bedingungen schaffen manche das alle <b>20 Minuten</b>. Dafür brauchen sie Nahrung, Feuchtigkeit und die passende Wärme.</p>',
        fact: 'Ginge das 7 Stunden lang so weiter, wären es über 2 Millionen. In Wirklichkeit wird vorher das Futter knapp.',
        scene: teilen, view: { radius: 2.55, pitch: 0.05 },
      },
      {
        title: 'Nützliche Helfer',
        text: '<p>Die meisten Bakterien machen dich nicht krank. Viele sind sogar <b>nützlich</b>.</p><p>Im <b>Darm</b> helfen sie beim Verdauen. Aus Milch machen sie <b>Joghurt</b>. Im <b>Kompost</b> verwandeln sie zusammen mit anderen Lebewesen alte Pflanzenreste in gute Erde.</p>',
        fact: 'In und auf deinem Körper leben Billionen Bakterien. Ohne sie ginge es dir schlechter.',
        scene: helfer, view: { radius: 2.75, pitch: 0.1, target: [0, -0.1, 0] },
      },
      {
        title: 'Manche machen krank',
        text: '<p>Einige Bakterien können <b>krank</b> machen.</p><p>Bestimmte Bakterien im Mund fressen Zucker und bilden <b>Säure</b>. Die greift die Zähne an. So entsteht <b>Karies</b>, ein Loch im Zahn.</p><p>Andere Bakterien lösen <b>Scharlach</b> aus: mit Halsweh, Fieber und oft rotem Ausschlag.</p>',
        fact: 'Karies tut am Anfang oft nicht weh. Darum schaut die Zahnärztin oder der Zahnarzt regelmäßig nach.',
        scene: krank, view: { radius: 2.8, pitch: 0.08 },
      },
      {
        title: 'Antibiotika',
        text: '<p>Gegen manche Bakterien helfen <b>Antibiotika</b>. Diese Medikamente töten Bakterien oder stoppen ihre Vermehrung.</p><p>Gegen <b>Viren</b> wirken sie <b>nicht</b>. Bei Schnupfen und Grippe helfen sie also nicht.</p><p>Nimm sie nur, wenn eine Ärztin oder ein Arzt sie verschreibt, und genau so, wie es dir gesagt wird.</p>',
        fact: 'Das erste Antibiotikum, Penicillin, wurde 1928 entdeckt: In einer Schale wuchsen rund um einen Schimmelpilz keine Bakterien.',
        scene: antibiotika, view: { radius: 2.8, pitch: 0.06 },
      },
      {
        title: 'Sauber bleiben',
        text: '<p>So machst du es krank machenden Bakterien schwer:</p><ul><li><b>Zähne putzen</b>, morgens und abends</li><li><b>Hände waschen</b> mit Seife, vor dem Essen und nach dem Klo</li><li>Obst und Gemüse <b>waschen</b></li><li>Wunden <b>sauber</b> halten</li></ul>',
        fact: 'Im Kühlschrank vermehren sich die meisten Bakterien viel langsamer. Darum bleibt Essen dort länger frisch.',
        scene: sauber, view: { radius: 2.8, pitch: 0.1 },
      },
    ],
  });
})(window.WW);
