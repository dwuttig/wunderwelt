/* Unterthema: Erdkunde › Wasser auf der Erde › Der Wasserkreislauf */
(function (WW) {
  'use strict';
  const { models, geo, node, mat, cloud, bubbles, random, V, smooth, mix, clamp, kit } = WW;
  const { skin, once, merge, sun, earth, beam } = models;

  /* ---------- Landschaft: links Meer, rechts Berg, dazwischen ein Fluss ---------- */
  const X0 = -2.7, X1 = 2.7, Z = 1.1, BOTTOM = -2.1, SEA = -1.05;
  const PEAK = [1.6, -0.35];
  const riverZ = (x) => 0.35 + 0.22 * Math.sin(x * 2.6);

  function height(x, z) {
    const base = mix(-1.7, -0.7, smooth(-2, 0.3, x)) + 0.1 * smooth(0.3, 2.7, x);
    const peak = 1.65 * Math.exp(-(Math.pow(x - PEAK[0], 2) / 0.6 + Math.pow(z - PEAK[1], 2) / 0.65));
    const side = 0.5 * Math.exp(-(Math.pow(x - 2.5, 2) / 0.25 + Math.pow(z + 0.6, 2) / 0.4));
    const bumps = 0.04 * Math.sin(x * 5 + z * 3) * Math.cos(z * 4 - x * 2) * smooth(-0.7, 0, x);
    const valley = 0.08 * Math.exp(-Math.pow((z - riverZ(x)) / 0.2, 2)) * smooth(-0.9, -0.5, x);
    return base + peak + side + bumps - valley;
  }
  const onGround = (x, z, lift = 0) => [x, height(x, z) + lift, z];

  const shape = (key, fn, nu, nv) => once('erd-w-' + key, () => geo.computeNormals(geo.surface(fn, nu, nv)));

  const land = (color, color2) => mat({ color, color2, blend: color2 ? 2.2 : 0, rim: '#202820', noise: 0.28, noiseScale: 5, spec: 0.08 });
  const MATS = () => once('erd-w-mats', () => ({
    grass: land('#44783a', '#5f8c3e'),
    soil: land('#5c3e2c', '#6e4c34'),
    rock: land('#6e625a', '#564c48'),
    snow: mat({ color: '#b4c2ce', rim: '#202830', noise: 0.12, noiseScale: 7, spec: 0.05 }),
    sea: skin('#1f6a9c', '#8fd0f0', 0.62, { rimAlpha: 0.2, noise: 0.2 }),
    deep: skin('#1d5f90', '#6ab0d8', 0.45, { rimAlpha: 0.1, noise: 0.15 }),
    river: mat({ color: '#3590c8', rim: '#406880', emissive: 0.1, noise: 0.25, noiseScale: 9 }),
    ground: skin('#2f86c4', '#7fc0e8', 0.7, { emissive: 0.1, rimAlpha: 0.1, noise: 0.45, noiseScale: 11 }),
    tree: land('#25562c'),
    cloud: mat({ color: '#a9b8c8', rim: '#2c3644', noise: 0.12, noiseScale: 4, spec: 0.05, emissive: 0.04 }),
    dark: mat({ color: '#75849a', rim: '#283040', noise: 0.15, noiseScale: 4, spec: 0.05 }),
  }));

  /* Oberkante des Grundwassers an der Schnittfläche vorne */
  const gwTop = (x) => Math.min(height(x, Z) - 0.22, mix(-1.14, -0.98, smooth(-0.6, 2.7, x)));

  function landscape(scene, { groundwater = false } = {}) {
    const m = MATS();
    const add = (g, material, o = {}) => scene.add(node({ geo: g, mat: material, ...o }));
    add(shape('terrain', (u, v) => onGround(mix(X0, X1, u), mix(Z, -Z, v)), 110, 50), m.grass);
    for (const [key, z] of [['front', Z], ['back', -Z]]) {
      add(shape(key, (u, v) => { const x = mix(X0, X1, u); return [x, mix(BOTTOM, height(x, z), v), z]; }, 110, 4), m.soil);
    }
    for (const [key, x] of [['left', X0], ['right', X1]]) {
      add(shape(key, (u, v) => { const z = mix(Z, -Z, u); return [x, mix(BOTTOM, height(x, z), v), z]; }, 50, 4), m.soil);
    }
    const patch = (key, radius, lift) => shape(key, (u, v) => {
      const a = u * Math.PI * 2, r = radius * (1 + 0.16 * Math.sin(a * 5) + 0.08 * Math.sin(a * 9)) * v;
      const x = clamp(PEAK[0] + Math.cos(a) * r, X0, X1), z = clamp(PEAK[1] + Math.sin(a) * r, -Z, Z);
      return onGround(x, z, lift);
    }, 72, 24);
    add(patch('rock', 0.72, 0.014), m.rock);
    add(patch('snow', 0.38, 0.03), m.snow);
    add(shape('river', (u, v) => {
      const x = mix(-0.75, 1.3, u), w = mix(0.13, 0.025, u);
      return [x, Math.max(SEA - 0.01, height(x, riverZ(x)) + 0.035), riverZ(x) + (v - 0.5) * 2 * w];
    }, 70, 4), m.river);
    add(once('erd-w-trees', () => {
      const cone = geo.lathe([[0.001, 0], [0.1, 0.02], [0.001, 0.32]], 12);
      return merge([[-0.15, -0.5], [0.05, -0.75], [0.25, -0.4], [0.45, -0.85], [0.15, -0.15], [0.75, 0.85], [0.95, 0.7], [2.35, 0.4], [2.15, 0.65], [2.5, 0.8], [-0.1, 0.8], [0.6, -0.65]]
        .map(([x, z], i) => ({ g: cone, m: WW.M.compose(onGround(x, z, -0.02), [0, 0, 0], Array(3).fill(0.8 + (i % 3) * 0.18)) })));
    }), m.tree);

    /* Meer mit sanften Wellen */
    const wave = (u, v, t) => {
      const x = mix(X0, -0.4, u), z = mix(Z, -Z, v);
      return [x, SEA + 0.02 * Math.sin(x * 6 + t * 2) * Math.cos(z * 4 + t * 1.3), z];
    };
    const top = shape('seaTop', (u, v) => wave(u, v, 0), 36, 20);
    add(top, m.sea, { order: 0.3 });
    const wall = (key, fn) => add(shape(key, fn, 40, 1), m.deep, { order: 0.35 });
    wall('seaFront', (u, v) => { const x = mix(X0, -0.45, u); return [x, mix(Math.min(SEA, height(x, Z)), SEA, v), Z + 0.012]; });
    wall('seaSide', (u, v) => { const z = mix(Z, -Z, u); return [X0 - 0.012, mix(height(X0, z), SEA, v), z]; });
    if (groundwater) {
      add(shape('groundwater', (u, v) => { const x = mix(-0.62, X1, u); return [x, mix(BOTTOM + 0.16, gwTop(x), v), Z + 0.014]; }, 60, 2), m.ground, { order: 0.4 });
    }
    scene.add(bubbles({ count: 14, inner: 4.5, outer: 7, size: 0.15, color: '#e8f6ff', seed: 311, alpha: 0.5 }));
    scene.onUpdate((t) => {
      let k = 0;
      for (let j = 0; j <= 20; j++) for (let i = 0; i <= 36; i++) { top.pos.set(wave(i / 36, j / 20, t), k); k += 3; }
      geo.computeNormals(top);
    });
  }

  /* Wolke aus runden Ballen */
  const puffs = () => once('erd-w-cloud', () => {
    const ball = geo.sphere(1, 18);
    return merge([[0, 0, 0, 0.34], [0.34, -0.05, 0.08, 0.26], [-0.34, -0.06, 0.02, 0.25], [0.12, 0.17, -0.08, 0.25], [-0.17, 0.11, 0.12, 0.22], [0.57, -0.11, -0.02, 0.16], [-0.58, -0.12, 0, 0.15]]
      .map(([x, y, z, r]) => ({ g: ball, m: WW.M.compose([x, y, z], [0, 0, 0], [r, r * 0.85, r]) })));
  });
  const wolke = (scene, pos, scale = 1, dark = false) => scene.add(node({ geo: puffs(), mat: MATS()[dark ? 'dark' : 'cloud'], pos, scale }));

  const SUN = [-2.15, 1.75, -0.4];
  const sunshine = (scene) => scene.add(sun({ pos: SUN, scale: 0.34 }));

  /* Wasserdampf steigt vom Meer auf (hier als Punkte sichtbar gemacht) */
  function vapour(scene, count = 60, seed = 321) {
    const c = scene.add(cloud(count));
    const r = random(seed);
    const list = Array.from({ length: count }, () => ({ x: -2.5 + r() * 1.7, z: (r() - 0.4) * 1.5, p: r(), s: 0.07 + r() * 0.08 }));
    return (t, { to = [-1.5, 1.35, 0], pull = 0.3, strength = 1 } = {}) => list.forEach((d, i) => {
      const f = (d.p + t * 0.17) % 1;
      const k = pull * f * f;
      c.set(i, [
        mix(d.x, to[0] + (d.x + 1.65) * 0.4, k) + Math.sin(t * 1.6 + i) * 0.06,
        mix(SEA + 0.05, to[1], f),
        mix(d.z, to[2], k),
      ], d.s, '#b8e4ff', Math.min(1, Math.sin(f * Math.PI) * 2.2) * strength * 0.85, 'bubble');
    });
  }

  /* Regen oder Schnee zwischen x0 und x1, bis zum Boden */
  function fall(scene, count, seed, x0, x1, from, snow = false) {
    const c = scene.add(cloud(count));
    const r = random(seed);
    const list = Array.from({ length: count }, () => ({ x: mix(x0, x1, r()), z: PEAK[1] + (r() - 0.3) * 1.3, p: r() }));
    return (t, strength = 1) => list.forEach((d, i) => {
      const f = (d.p + t * (snow ? 0.22 : 0.75)) % 1;
      const x = d.x + (snow ? Math.sin(t * 2 + i) * 0.07 : -0.08 * f);
      c.set(i, [x, mix(from, height(d.x, d.z) + 0.05, f), d.z], snow ? 0.09 : 0.1,
        snow ? '#e8f4ff' : '#6fc4ff', Math.min(1, Math.sin(f * Math.PI) * 3) * strength * (snow ? 0.8 : 1), snow ? 'glow' : 'bubble');
    });
  }

  const RIVER = [1.3, 1.0, 0.7, 0.4, 0.1, -0.25, -0.65, -1.1].map((x) => [x, Math.max(SEA + 0.02, height(x, riverZ(x)) + 0.08), riverZ(x)]);
  const riverFlow = (scene) => kit.flow(scene, RIVER, { count: 26, size: 0.11, color: '#c8f0ff', speed: 0.16, spread: 0.05 });

  /* ---------- 1. Der blaue Planet ---------- */
  function blau(scene) {
    const g = scene.add(earth({ pos: [0, 0.5, 0], scale: 1.2, sunDir: [-0.35, 0.4, 0.85] }));
    const drops = scene.add(cloud(100));
    scene.add(bubbles({ count: 22, inner: 3.6, outer: 6, size: 0.17, color: '#d6f1ff', seed: 331, alpha: 0.6 }));
    scene.label('Viel Wasser, weniger Land', [0, 1.65, 0]);
    const salt = scene.label('Salzwasser', [-1.05, -1.2, 0.2]);
    const sweet = scene.label('Süßwasser', [1.62, -1.2, 0.2]);
    return (t) => {
      const q = t % 12;
      g.globe.rot[1] = t * 0.3;
      const shown = smooth(0.5, 5, q) * 100;
      const mark = smooth(6, 7, q) * (1 - smooth(11.4, 12, q));
      /* 100 Tropfen: die letzten 3 sind Süßwasser */
      for (let i = 0; i < 100; i++) {
        const col = i % 20, row = Math.floor(i / 20);
        const fresh = i >= 97;
        const here = clamp(shown - i) * (1 - smooth(11.4, 12, q));
        const pulse = fresh ? 1 + mark * (0.45 + 0.2 * Math.sin(t * 5)) : 1;
        drops.set(i, [-1.805 + col * 0.19, -2 + row * 0.2, 0.2], 0.19 * pulse,
          fresh && mark > 0.1 ? '#ffd27a' : '#4fb0ff', here, 'bubble');
      }
      salt.visible = q > 5;
      sweet.visible = q > 6.5;
    };
  }

  /* ---------- 2. Verdunsten ---------- */
  function verdunsten(scene) {
    landscape(scene);
    sunshine(scene);
    const rays = [0, 1, 2].map(() => scene.add(beam('#ffc860', 0.018)));
    const warm = scene.add(cloud(3));
    const up = vapour(scene, 70);
    const salt = scene.add(cloud(26));
    const r = random(341);
    const grains = Array.from({ length: 26 }, () => [mix(-2.6, -1.1, r()), r(), r() * 6]);
    scene.label('Sonne', [SUN[0] + 0.15, SUN[1] + 0.2, SUN[2]]);
    scene.label('Wasserdampf steigt auf', [-1.0, 0.35, 0]);
    scene.label('Salz bleibt im Meer', [-1.7, -1.6, Z + 0.05]);
    return (t) => {
      rays.forEach((ray, i) => ray.set(SUN, [-2.35 + i * 0.65, SEA, 0.2], smooth(0, 1.5, t), 0.45, t + i * 0.3));
      for (let i = 0; i < 3; i++) warm.set(i, [-2.2 + i * 0.6, SEA + 0.05, 0.4], 1.0, '#ff9c40', smooth(0.8, 2.5, t) * (0.2 + 0.05 * Math.sin(t * 3 + i)));
      up(t, { pull: 0, strength: smooth(1.2, 3.5, t) });
      grains.forEach(([x, h, p], i) => {
        const floor = height(x, Z);
        salt.set(i, [x + Math.sin(t * 0.7 + p) * 0.05, mix(floor + 0.06, SEA - 0.09, h) + Math.sin(t + p) * 0.03, Z + 0.04], 0.06, '#f4f0e0', 0.8, 'glow');
      });
    };
  }

  /* ---------- 3. Wolken entstehen ---------- */
  function wolken(scene) {
    landscape(scene);
    sunshine(scene);
    const up = vapour(scene, 80, 351);
    const c = wolke(scene, [-1.2, 1.4, 0]);
    const cold = scene.add(cloud(1));
    cold.set(0, [-0.6, 1.5, -0.8], 3.2, '#5fa8ff', 0.2);
    const tiny = scene.add(cloud(26));
    const r = random(353);
    const spots = Array.from({ length: 26 }, () => [(r() - 0.5) * 1.5, (r() - 0.5) * 0.55, 0.38 + r() * 0.2, r() * 6]);
    scene.label('Oben ist es kalt', [0.55, 1.65, 0]);
    const l = scene.label('Tröpfchen bilden sich', [-1.2, 0.55, 0.3]);
    return (t) => {
      const q = t % 12;
      const grow = smooth(1.5, 8, q) * (1 - smooth(11, 12, q));
      up(t, { to: [-1.25, 1.3, 0], pull: 1 });
      c.setScale(0.05 + grow * 0.95);
      c.visible = grow > 0.02;
      spots.forEach(([x, y, z, p], i) => tiny.set(i, [-1.2 + x * grow, 1.4 + y * grow + Math.sin(t + p) * 0.03, z * grow + 0.05], 0.08, '#e0f4ff', grow * (0.55 + 0.35 * Math.sin(t * 3 + p)), 'bubble'));
      l.setText(q < 5 ? 'Tröpfchen bilden sich' : 'Eine Wolke!');
    };
  }

  /* ---------- 4. Wind ---------- */
  function wind(scene) {
    landscape(scene);
    sunshine(scene);
    const clouds = [0, 1].map(() => wolke(scene, [0, 1.4, 0]));
    const arrows = [0, 1, 2].map(() => kit.arrow(scene, [0, 0, 0], [0.5, 0, 0], '#8fc8f0', 0.028));
    const air = kit.flow(scene, [[-2.5, 0.35, 0.4], [-1.2, 0.3, 0.4], [-0.1, 0.35, 0.4], [0.7, 0.75, 0.3], [1.4, 1.2, 0.1], [2.5, 1.35, 0]], { count: 30, size: 0.1, color: '#d8f0ff', speed: 0.13, spread: 0.25 });
    scene.label('Wind', [-1.3, 0.8, 0.3]);
    scene.label('Die Luft muss über den Berg', [1.1, 0.4, 0.9]);
    return (t) => {
      air(t, 0.7);
      clouds.forEach((c, i) => {
        const f = (t / 11 + i * 0.5 + 0.15) % 1;
        const x = mix(-1.9, 1.8, f);
        c.pos = [x, 1.1 + 0.45 * smooth(-0.6, 1.2, x), i ? -0.35 : 0.15];
        c.setScale((i ? 0.65 : 0.85) * smooth(0, 0.14, f) * (1 - smooth(0.88, 1, f)) + 0.001);
      });
      arrows.forEach((a, i) => {
        const f = (t * 0.2 + i / 3) % 1;
        const x = mix(-2.3, -0.1, f), y = 0.45 + i * 0.13;
        a.set([x, y, 0.3], [x + 0.55 * Math.sin(f * Math.PI) + 0.05, y + 0.03, 0.3]);
      });
    };
  }

  /* ---------- 5. Regen und Schnee ---------- */
  function regen(scene) {
    landscape(scene);
    wolke(scene, [0.55, 1.45, -0.1], 0.9, true);
    const b = wolke(scene, [1.75, 1.6, -0.4], 0.95, true);
    const rain = fall(scene, 90, 361, -0.05, 1.05, 1.25);
    const snow = fall(scene, 60, 363, 1.25, 2.15, 1.45, true);
    scene.label('Regen', [-0.15, 0.35, 0.3]);
    scene.label('Schnee', [2.15, 0.95, -0.2]);
    return (t) => {
      rain(t, smooth(0, 1.5, t));
      snow(t, smooth(0, 1.5, t));
      b.pos = [1.75 + Math.sin(t * 0.4) * 0.07, 1.6, -0.4];
    };
  }

  /* ---------- 6. Flüsse und Grundwasser ---------- */
  function zurueck(scene) {
    landscape(scene, { groundwater: true });
    wolke(scene, [1.35, 1.6, -0.3], 0.8, true);
    const rain = fall(scene, 36, 371, 0.8, 1.9, 1.45);
    const river = riverFlow(scene);
    const seep = scene.add(cloud(24));
    const r = random(373);
    const holes = Array.from({ length: 24 }, () => [mix(0.15, 2.5, r()), r()]);
    const under = [[2.5, -1.35, Z + 0.06], [1.6, -1.55, Z + 0.06], [0.7, -1.45, Z + 0.06], [-0.1, -1.5, Z + 0.06], [-0.9, -1.25, Z + 0.06]];
    const slow = kit.flow(scene, under, { count: 22, size: 0.13, color: '#b0e4ff', speed: 0.06, spread: 0.18 });
    scene.label('Fluss', [0.25, height(0.25, riverZ(0.25)) + 0.1, riverZ(0.25)]);
    scene.label('Wasser versickert', [1.9, -0.75, Z + 0.06]);
    scene.label('Grundwasser', [0.65, -1.8, Z + 0.06]);
    scene.label('Meer', [-1.9, SEA, 0.3]);
    return (t) => {
      rain(t, 0.8);
      river(t);
      slow(t);
      holes.forEach(([x, p], i) => {
        const f = (p + t * 0.18) % 1;
        seep.set(i, [x, mix(height(x, Z) - 0.03, gwTop(x) - 0.08, f), Z + 0.05], 0.09, '#8fd4ff', Math.sin(f * Math.PI), 'bubble');
      });
    };
  }

  /* ---------- 7. Trinkwasser ---------- */
  function trinkwasser(scene) {
    landscape(scene, { groundwater: true });
    const wall = kit.paint('#c9a47c', 'matte'), roof = kit.paint('#9c4636', 'matte');
    const building = (x, z, w, roofed) => {
      const g = scene.add(node({ pos: onGround(x, z, 0.16) }));
      kit.box(g, [w, 0.4, 0.36], wall, [0, 0, 0], 'matte', 0.08);
      if (roofed) g.add(node({ geo: once('erd-w-roof', () => geo.lathe([[0.001, 0], [1, 0], [0.001, 0.8]], 4)), mat: roof, pos: [0, 0.19, 0], rot: [0, Math.PI / 4, 0], scale: [w * 0.82, 0.38, 0.32] }));
      else kit.box(g, [w * 1.08, 0.09, 0.42], roof, [0, 0.23, 0], 'matte', 0.15);
      kit.box(g, [0.1, 0.17, 0.03], '#4a2c20', [-w * 0.2, -0.09, 0.18], 'matte');
      kit.box(g, [0.11, 0.11, 0.03], '#d8a850', [w * 0.2, 0.02, 0.18], 'flat');
      return g;
    };
    const works = building(1.85, 0.82, 0.62, false);
    const home = building(0.35, 0.82, 0.46, true);
    /* Leitung: aus dem Grundwasser zum Wasserwerk und weiter zum Haus */
    const z = Z + 0.07;
    const path = [[1.95, -1.5, z], [1.95, -1.0, z], [1.95, height(1.95, Z) - 0.1, z], [1.55, height(1.55, Z) - 0.2, z], [1.0, height(1.0, Z) - 0.22, z], [0.4, height(0.4, Z) - 0.12, z], [0.35, height(0.35, 0.82) + 0.05, z]];
    kit.tube(scene, path, 0.045, '#8fa0ac', 'matte');
    const water = kit.flow(scene, path.map((p) => [p[0], p[1], p[2] + 0.06]), { count: 20, size: 0.14, color: '#a8e4ff', speed: 0.13 });
    const tap = scene.add(cloud(1));
    scene.label('Wasserwerk', works, [0.1, 0.35, 0]);
    scene.label('Dein Zuhause', home, [-0.15, 0.55, 0]);
    scene.label('Grundwasser', [0.65, -1.75, z]);
    return (t) => {
      water(t);
      tap.set(0, V.add(home.pos, [0.1, 0.02, 0.3]), 0.6, '#9fdcff', 0.35 + 0.2 * Math.sin(t * 3));
    };
  }

  /* ---------- 8. Der ganze Kreislauf ---------- */
  function kreislauf(scene) {
    landscape(scene, { groundwater: true });
    sunshine(scene);
    const up = vapour(scene, 46, 381);
    const moving = wolke(scene, [0, 1.5, 0], 0.7);
    const home = wolke(scene, [-1.35, 1.35, -0.2], 0.75);
    wolke(scene, [1.55, 1.55, -0.35], 0.85, true);
    const rain = fall(scene, 50, 383, 0.5, 1.4, 1.35);
    const snow = fall(scene, 26, 385, 1.45, 2.1, 1.4, true);
    const river = riverFlow(scene);
    const slow = kit.flow(scene, [[2.4, -1.35, Z + 0.06], [1.2, -1.55, Z + 0.06], [0, -1.5, Z + 0.06], [-0.9, -1.25, Z + 0.06]], { count: 14, size: 0.12, color: '#b0e4ff', speed: 0.07, spread: 0.15 });
    kit.arrow(scene, [-2.45, -0.65, 0.4], [-2.2, 0.8, 0.2], '#ffb868', 0.035);
    kit.arrow(scene, [-0.65, 1.7, 0], [0.55, 1.82, -0.1], '#8fc8f0', 0.035);
    kit.arrow(scene, [0.45, 0.95, 0.6], [0.3, 0.1, 0.65], '#6fb8f0', 0.035);
    kit.arrow(scene, [0.55, -0.35, 1.0], [-0.75, -0.65, 1.0], '#6ad8d0', 0.035);
    const names = [
      scene.label('1. Verdunsten', [-2.1, 0.05, 0.3]),
      scene.label('2. Wolken und Wind', [-0.15, 1.82, 0]),
      scene.label('3. Regen und Schnee', [1.1, 0.35, 0.5]),
      scene.label('4. Zurück ins Meer', [-0.3, -0.75, 1.05]),
    ];
    return (t) => {
      up(t, { pull: 0.8 });
      const f = (t / 10) % 1;
      moving.pos = [mix(-1.1, 1.4, f), 1.3 + 0.3 * f, 0.1];
      moving.setScale(0.7 * Math.sin(f * Math.PI) + 0.001);
      home.setScale(0.75 + Math.sin(t * 0.8) * 0.04);
      rain(t);
      snow(t);
      river(t);
      slow(t);
      /* Die vier Stationen erscheinen nacheinander und bleiben eine Weile stehen */
      const q = t % 16;
      names.forEach((l, i) => { l.visible = q > i * 2.5; });
    };
  }

  const view = { radius: 3.05, pitch: 0.24, target: [0, -0.1, 0] };

  WW.addLesson({
    section: 'erdkunde',
    topic: 'wasser',
    id: 'wasserkreislauf',
    title: 'Der Wasserkreislauf',
    summary: 'Wie Wasser im Kreis wandert',
    view: { radius: 1.75 },
    art: (scene) => {
      const c = wolke(scene, [0, 0.5, 0], 1.45);
      const rain = scene.add(cloud(24));
      const r = random(391);
      const list = Array.from({ length: 24 }, () => [(r() - 0.5) * 1.8, (r() - 0.5) * 0.6, r()]);
      scene.add(bubbles({ count: 20, inner: 2.2, outer: 4.2, size: 0.2, color: '#d6f1ff', seed: 393 }));
      return (t) => {
        c.pos = [Math.sin(t * 0.5) * 0.12, 0.5, 0];
        list.forEach(([x, z, p], i) => {
          const f = (p + t * 0.5) % 1;
          rain.set(i, [x, mix(0.15, -1.45, f), z], 0.2, '#6fc4ff', Math.sin(f * Math.PI), 'bubble');
        });
      };
    },
    steps: [
      {
        title: 'Die Erde ist voller Wasser',
        text: '<p>Aus dem Weltraum sieht die Erde <b>blau</b> aus. Mehr als zwei Drittel ihrer Oberfläche sind mit <b>Wasser</b> bedeckt.</p><p>Fast alles davon ist <b>Salzwasser</b> im Meer. Von 100 Tropfen sind nur etwa 3 <b>Süßwasser</b>, also Wasser mit ganz wenig Salz.</p>',
        fact: 'Vom Süßwasser steckt das meiste als Eis in Gletschern oder tief unter der Erde.',
        scene: blau, view: { radius: 2.35, pitch: 0.05, target: [0, -0.1, 0] },
      },
      {
        title: 'Die Sonne wärmt das Meer',
        text: '<p>Die <b>Sonne</b> scheint auf das Meer und wärmt das Wasser.</p><p>Ein Teil davon <b>verdunstet</b>: Er wird zu <b>Wasserdampf</b> und steigt in die Luft. Das Salz bleibt im Meer zurück.</p>',
        fact: 'Wasserdampf ist unsichtbar. Hier zeigen wir ihn als kleine Punkte, damit du ihn verfolgen kannst.',
        scene: verdunsten, view,
      },
      {
        title: 'Wolken entstehen',
        text: '<p>Je höher der Dampf steigt, desto <b>kälter</b> wird es.</p><p>Dann wird er wieder zu winzigen <b>Wassertröpfchen</b>. Das nennt man <b>Kondensieren</b>. Sehr viele Tröpfchen zusammen sind eine <b>Wolke</b>. Ganz weit oben sind es kleine Eiskristalle.</p>',
        fact: 'Nebel ist auch eine Wolke. Er liegt nur ganz unten am Boden.',
        scene: wolken, view,
      },
      {
        title: 'Der Wind trägt die Wolken',
        text: '<p>Der <b>Wind</b> schiebt die Wolken über das Land.</p><p>Kommt die Luft an einen <b>Berg</b>, muss sie nach oben. Dort ist es noch kälter, und noch mehr Tröpfchen entstehen.</p>',
        fact: 'Eine Wolkenfront kann an einem einzigen Tag hunderte Kilometer weit ziehen.',
        scene: wind, view,
      },
      {
        title: 'Regen und Schnee',
        text: '<p>In der Wolke werden manche Tröpfchen und Eiskristalle immer <b>größer</b>.</p><p>Werden sie zu schwer, fallen sie herunter: als <b>Regen</b>. Ist es kalt genug, kommt <b>Schnee</b> unten an.</p>',
        fact: 'Regentropfen sehen nicht spitz aus. Kleine Tropfen sind rund, große sind unten flach wie ein Brötchen.',
        scene: regen, view,
      },
      {
        title: 'Zurück zum Meer',
        text: '<p>Ein Teil des Wassers fließt in <b>Bächen</b> und <b>Flüssen</b> bergab.</p><p>Ein anderer Teil <b>versickert</b> im Boden und wird zu <b>Grundwasser</b>. Auch das wandert langsam weiter, bis in Flüsse und ins Meer.</p>',
        fact: 'Grundwasser ist meist kein See unter der Erde. Es steckt in kleinen Lücken zwischen Sand, Kies und Gestein.',
        scene: zurueck, view: { radius: 3.05, pitch: 0.28, target: [0, -0.2, 0] },
      },
      {
        title: 'Wasser ist kostbar',
        text: '<p>In Deutschland kommt das meiste <b>Trinkwasser</b> aus dem Grundwasser. Im <b>Wasserwerk</b> wird es geprüft und gereinigt.</p><p>Du kannst <b>Wasser sparen</b>: Dreh beim Zähneputzen den Hahn zu und dusche kurz. Schütte nie Farbe oder Öl in den Abfluss.</p>',
        fact: 'Jeder Mensch in Deutschland verbraucht zu Hause etwa 120 Liter Wasser am Tag. Getrunken wird davon nur ein kleiner Teil.',
        scene: trinkwasser, view: { radius: 3.05, pitch: 0.2, target: [0, -0.35, 0] },
      },
      {
        title: 'Immer im Kreis',
        text: '<p>Verdunsten, Wolken, Regen, Flüsse, Meer: Dann geht alles <b>von vorne</b> los. Das ist der <b>Wasserkreislauf</b>.</p><p>Auch über Seen, Wiesen und Bäumen verdunstet Wasser. Die <b>Sonne</b> hält den Kreislauf in Gang.</p>',
        fact: 'Wasser ist uralt. Vielleicht hat ein Dinosaurier schon einmal Wasser getrunken, das heute in deinem Glas ist.',
        scene: kreislauf, view,
      },
    ],
  });
})(window.WW);
