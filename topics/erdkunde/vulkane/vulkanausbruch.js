/* Unterthema: Erdkunde › Vulkane › Wie ein Vulkan ausbricht */
(function (WW) {
  'use strict';
  const { models, geo, node, mat, cloud, bubbles, random, V, smooth, mix, clamp, kit } = WW;
  const { skin, once, merge } = models;

  const shape = (key, fn, nu, nv) => once('erd-v-' + key, () => geo.computeNormals(geo.surface(fn, nu, nv)));
  const rock = (color, extra = {}) => mat({ color, rim: '#302018', noise: 0.35, noiseScale: 5, spec: 0.08, ...extra });
  const MATS = () => once('erd-v-mats', () => ({
    ground: rock('#4c342c'),
    cone: rock('#70503e'),
    back: rock('#503a32'),
    layer: rock('#9a7055', { noise: 0.2 }),
    empty: rock('#2a1a18'),
    magma: mat({ color: '#c84c14', color2: '#e87c20', blend: 3.5, rim: '#501800', emissive: 0.08, noise: 0.25, noiseScale: 6, spec: 0 }),
    mantle: mat({ color: '#8a3420', color2: '#a2461e', blend: 1.8, rim: '#401008', noise: 0.25, noiseScale: 3, spec: 0 }),
    plate: rock('#76665c'),
    plate2: rock('#8c6e50'),
    ash: skin('#625860', '#a89490', 0.72, { rimAlpha: 0.1, noise: 0.4, noiseScale: 3, spec: 0 }),
    green: rock('#3e7434', { rim: '#182810' }),
    dark: rock('#2c5428', { rim: '#102008' }),
    lake: mat({ color: '#2a688c', rim: '#78b0c8', noise: 0.18, noiseScale: 3, spec: 0.35 }),
  }));
  const put = (parent, geometry, material, o = {}) => parent.add(node({ geo: geometry, mat: material, ...o }));
  const glints = (scene) => scene.add(bubbles({ count: 14, inner: 4.3, outer: 7, size: 0.16, color: '#ffa850', seed: 411, alpha: 0.6 }));

  /* Block mit Dicke: top(u) und bottom(u) liefern [x, y], Tiefe von z0 bis z1 */
  function block(key, top, bottom, z0, z1, n = 40) {
    return once('erd-v-' + key, () => {
      const face = (fn, nu) => ({ g: geo.computeNormals(geo.surface(fn, nu, 1)), m: WW.M.identity() });
      const at = (p, z) => [p[0], p[1], z];
      const between = (u, v) => [mix(bottom(u)[0], top(u)[0], v), mix(bottom(u)[1], top(u)[1], v)];
      const side = (z) => face((u, v) => at(between(u, v), z), n);
      const lid = (edge) => face((u, v) => at(edge(u), mix(z0, z1, v)), n);
      const end = (u) => face((s, v) => at(between(u, s), mix(z0, z1, v)), 1);
      return merge([side(z0), side(z1), lid(top), lid(bottom), end(0), end(1)]);
    });
  }
  const line = (x0, x1, y) => (u) => [mix(x0, x1, u), y];

  /* ---------- 1. Die Schichten der Erde ---------- */
  const R = 1.9;
  const CUT = Math.PI / 3;   /* vorne ist ein Stück herausgeschnitten: ±60° */
  const onBall = (r, theta, a) => [r * Math.sin(theta) * Math.sin(a), r * Math.cos(theta), r * Math.sin(theta) * Math.cos(a)];
  const LAYERS = [
    { key: 'inner', from: 0.001, to: 0.2, color: '#d4ac4c', color2: '#c89838' },
    { key: 'outer', from: 0.2, to: 0.55, color: '#bc641c', color2: '#d07c1c' },
    { key: 'mantle', from: 0.55, to: 0.955, color: '#76281e', color2: '#90361e' },
    { key: 'crust', from: 0.955, to: 1, color: '#94805e', color2: '#74604a' },
  ];

  function schichten(scene) {
    const g = scene.add(node());
    put(g, shape('globe', (u, v) => onBall(R, (1 - v) * Math.PI, mix(CUT, Math.PI * 2 - CUT, u)), 80, 48),
      once('erd-v-skin', () => mat({ color: '#245c8c', color2: '#4c7c40', blend: 1.5, rim: '#3870a0', noise: 0.12, spec: 0.12 })));
    for (const a of [-CUT, CUT]) {
      for (const l of LAYERS) {
        put(g, shape('face' + l.key + (a > 0 ? 'r' : 'l'), (u, v) => onBall(R * mix(l.from, l.to, v), u * Math.PI, a), 48, 4),
          once('erd-v-m' + l.key, () => mat({ color: l.color, color2: l.color2, blend: 3, rim: '#201008', noise: 0.22, noiseScale: 4, spec: 0 })));
      }
    }
    const core = scene.add(cloud(1));
    const dots = scene.add(cloud(88));
    glints(scene);
    scene.label('Kruste', onBall(R * 0.98, 0.55, CUT));
    scene.label('Mantel', onBall(R * 0.77, 1.25, CUT));
    scene.label('Äußerer Kern', onBall(R * 0.4, 2.0, -CUT));
    scene.label('Innerer Kern', [0, 0.05, 0.1]);
    return (t) => {
      core.set(0, [0, 0, 0.35], 1.4, '#ffb848', 0.22 + 0.04 * Math.sin(t * 2));
      let k = 0;
      for (const a of [-CUT, CUT]) {
        /* Punkte ein kleines Stück vor die Schnittfläche setzen */
        const off = V.mul([-Math.cos(a), 0, Math.sin(a)], a > 0 ? 0.03 : -0.03);
        /* Mantel: festes Gestein, das ganz langsam im Kreis wandert */
        for (let loop = 0; loop < 2; loop++) {
          for (let i = 0; i < 14; i++) {
            const w = (i / 14) * Math.PI * 2 + t * 0.22 * (loop ? -1 : 1);
            const p = onBall(R * (0.755 + 0.14 * Math.cos(w)), (loop ? 2.15 : 1.0) + 0.45 * Math.sin(w), a);
            dots.set(k++, V.add(p, off), 0.1, '#ffb070', 0.75);
          }
        }
        /* Äußerer Kern: flüssiges Metall, das strömt */
        for (let i = 0; i < 16; i++) {
          const w = ((i / 16) * Math.PI + t * 0.12) % Math.PI;
          const p = onBall(R * (0.375 + 0.1 * Math.sin(i * 2.4 + t)), w, a);
          dots.set(k++, V.add(p, off), 0.09, '#ffe08a', Math.sin(w) * 0.8);
        }
      }
    };
  }

  /* ---------- 2. Erdplatten ---------- */
  const SLAB = [[-1.05, 0, 0], [-0.35, 0, 0], [0.3, -0.04, 0], [0.85, -0.35, 0], [1.45, -0.85, 0], [2.0, -1.35, 0]];
  const slabTop = (u) => kit.along(SLAB, u);

  function platten(scene) {
    const m = MATS();
    put(scene, block('mantleBlock', line(-2.6, 2.6, -0.3), line(-2.6, 2.6, -1.9), -0.7, 0.4), m.mantle);
    put(scene, block('plateA', line(-2.6, -1.35, 0), line(-2.6, -1.35, -0.42), -0.65, 0.65), m.plate);
    put(scene, block('plateB', slabTop, (u) => { const p = slabTop(u); return [p[0] - 0.2 * smooth(0.35, 0.8, u), p[1] - 0.4]; }, -0.65, 0.65), m.plate);
    /* Obere Platte mit Vulkan; ihre Unterseite liegt schräg auf der abtauchenden */
    put(scene, block('plateC', line(0.32, 2.6, 0.02), (u) => { const x = mix(0.34, 2.6, u); return [x, Math.max(-0.45, 0.01 - (x - 0.34) * 0.62)]; }, -0.68, 0.68), m.plate2);
    put(scene, once('erd-v-smallCone', () => geo.lathe([[0.001, 0], [0.62, 0], [0.35, 0.22], [0.13, 0.58], [0.07, 0.54], [0.001, 0.48]], 32)), m.cone, { pos: [1.65, 0.01, 0] });
    const arrows = [-1, 1, -1].map(() => kit.arrow(scene, [0, 0, 0], [0.5, 0, 0], '#ffd27a', 0.035));
    const stripes = scene.add(cloud(20));
    const ridge = kit.flow(scene, [[-1.2, -1.75, 0.72], [-1.27, -1.2, 0.72], [-1.18, -0.6, 0.72], [-1.2, 0, 0.72]], { count: 16, size: 0.22, color: '#ff9030', kind: 'glow', speed: 0.17, spread: 0.12 });
    const rise = kit.flow(scene, [[1.45, -1.1, 0.74], [1.6, -0.75, 0.74], [1.55, -0.35, 0.74], [1.65, 0.05, 0.74], [1.65, 0.55, 0.3]], { count: 16, size: 0.2, color: '#ff9030', kind: 'glow', speed: 0.17, spread: 0.1 });
    const glow = scene.add(cloud(3));
    glints(scene);
    scene.label('Platten driften auseinander', [-1.3, 0.55, 0]);
    scene.label('Vulkan', [1.65, 0.65, 0]);
    scene.label('Eine Platte taucht ab', [0.75, -1.4, 0.75]);
    scene.label('Mantel', [-0.45, -1.65, 0.45]);
    return (t) => {
      const push = Math.sin((t % 3) / 3 * Math.PI) * 0.15;
      [[-1.65, -1], [-0.95, 1], [2.55, -1]].forEach(([x, dir], i) => {
        const a = x + dir * push, y = i === 2 ? 0.28 : 0.2;
        arrows[i].set([a, y, 0.5], [a + dir * 0.4, y, 0.5]);
      });
      /* Streifen auf der Vorderseite zeigen, wie die Platten wandern */
      for (let i = 0; i < 10; i++) {
        const f = (i / 10 + t * 0.045) % 1;
        const fade = Math.sin(f * Math.PI);
        stripes.set(i, [mix(-1.4, -2.55, f), -0.2, 0.7], 0.13, '#ffe0b8', fade * 0.8);
        const p = slabTop(f);
        stripes.set(10 + i, [p[0] - 0.1 * smooth(0.35, 0.8, f), p[1] - 0.2, 0.7], 0.13, '#ffe0b8', fade * 0.8);
      }
      ridge(t);
      rise(t);
      glow.set(0, [-1.22, -0.05, 0.5], 0.8, '#ff7820', 0.45 + 0.1 * Math.sin(t * 3));
      glow.set(1, [1.45, -1.05, 0.72], 0.7, '#ff7820', 0.4);
      glow.set(2, [1.65, 0.6, 0], 0.55, '#ff9030', 0.4 + 0.15 * Math.sin(t * 2));
    };
  }

  /* ---------- Aufgeschnittener Vulkan (Schritte 3 bis 6) ---------- */
  const G = -0.65, TOP = 0.9, FOOT = 2.1, RIM = 0.38;
  const radiusAt = (v) => RIM + (FOOT - RIM) * Math.pow(1 - v, 1.5);
  const surfaceY = (x) => {
    const a = Math.abs(x);
    if (a <= RIM) return TOP - 0.3 * (1 - (a / RIM) ** 2);
    return mix(G, TOP, 1 - Math.pow(clamp((a - RIM) / (FOOT - RIM)), 1 / 1.5));
  };
  const CHAMBER = [0, -1.45, 0];
  const VENT = TOP - 0.32;
  const PIPE_FOOT = CHAMBER[1] + 0.3;

  function volcano(scene) {
    const m = MATS();
    put(scene, block('ground', line(-2.55, 2.55, G), line(-2.55, 2.55, -2.2), -1.5, 0), m.ground);
    /* Hintere Hälfte als Körper, vorne die Schnittfläche */
    const profile = [...Array.from({ length: 15 }, (_, i) => [radiusAt(i / 14), mix(G, TOP, i / 14)]), [0.26, TOP - 0.14], [0.12, VENT + 0.04], [0.001, VENT]];
    put(scene, shape('coneBack', (u, v) => {
      const p = profile[Math.round(v * (profile.length - 1))], a = u * Math.PI;
      return [Math.cos(a) * p[0], p[1], -Math.sin(a) * p[0]];
    }, 40, profile.length - 1), m.back);
    put(scene, shape('coneCut', (u, v) => { const x = mix(-FOOT, FOOT, u); return [x, mix(G, surfaceY(x), v), 0.004]; }, 120, 1), m.cone);
    /* Alte Schichten aus Lava und Asche */
    [0.82, 0.63, 0.45].forEach((k, n) => [-1, 1].forEach((s) => put(scene, once(`erd-v-strata${n}${s}`, () => geo.tube(
      Array.from({ length: 8 }, (_, i) => {
        const v = i / 7 * 0.93, x = Math.max(0.19, radiusAt(v) * k);
        const y = Math.min(mix(G, TOP, v) - (1 - k) * 0.25 * (1 - v), surfaceY(x) - 0.06);
        return [s * x, Math.max(G + 0.03, y), 0.012];
      }), 0.016, 40, 6)), m.layer)));
    const chamber = put(scene, shape('chamber', (u, v) => {
      const a = u * Math.PI * 2, r = v * (1 + 0.09 * Math.sin(a * 3 + 1) + 0.05 * Math.sin(a * 7));
      return [Math.cos(a) * r, Math.sin(a) * r, 0];
    }, 56, 4), m.magma, { pos: [CHAMBER[0], CHAMBER[1], 0.03], scale: [1, 0.46, 1] });
    const pipeShape = shape('pipe', (u, v) => [mix(-1, 1, u) * (1 + 0.22 * Math.sin(v * 17)) * (1 + 0.6 * smooth(0.85, 1, v)) + 0.25 * Math.sin(v * 9) * (1 - v), v, 0], 2, 40);
    /* Der leere Schlot ist dunkel, darin steigt das Magma */
    put(scene, pipeShape, m.empty, { pos: [0, PIPE_FOOT, 0.018], scale: [0.12, VENT + 0.01 - PIPE_FOOT, 1] });
    const pipe = put(scene, pipeShape, m.magma, { pos: [0, PIPE_FOOT, 0.024], scale: [0.1, 0.5, 1] });
    const glow = scene.add(cloud(2));
    return {
      /* fill: Größe der Kammer, level: Höhe im Schlot (0..1), heat: Leuchten */
      set(t, { fill = 1, level = 0, heat = 1, throb = 0 } = {}) {
        const s = fill * (1 + throb * Math.sin(t * 7));
        chamber.setScale([1.05 * s, 0.48 * s, 1]);
        pipe.visible = level > 0.01;
        pipe.scale = [0.09 * (1 + throb * Math.sin(t * 7 + 1) * 2), Math.max(0.001, level * (VENT + 0.02 - PIPE_FOOT)), 1];
        glow.set(0, [CHAMBER[0], CHAMBER[1], 0.3], 2.2 * s, '#ff6a18', 0.28 * heat);
        glow.set(1, [0, VENT + 0.15, 0.2], 1.1, '#ff8428', smooth(0.9, 1, level) * heat * 0.45);
      },
    };
  }

  const BELOW = [[0.25, -2.35, 0.08], [-0.2, -2.1, 0.08], [0.1, -1.85, 0.08], [0, -1.55, 0.08]];

  /* ---------- 3. Magmakammer ---------- */
  function kammer(scene) {
    const v = volcano(scene);
    const up = kit.flow(scene, BELOW, { count: 18, size: 0.22, color: '#ffa040', kind: 'glow', speed: 0.18, spread: 0.2 });
    glints(scene);
    scene.label('Magmakammer', [-0.75, -1.3, 0.1]);
    scene.label('Magma steigt auf', [0.65, -2.0, 0.1]);
    scene.label('Schlot', [0.1, -0.25, 0.1]);
    scene.label('Krater', [0.2, 0.85, 0]);
    return (t) => {
      const q = t % 12;
      const grow = smooth(0.5, 9.5, q) * (1 - smooth(11, 12, q));
      v.set(t, { fill: 0.45 + 0.55 * grow, heat: 0.6 + grow * 0.5 });
      up(t);
    };
  }

  /* ---------- 4. Gas macht Druck ---------- */
  function druck(scene) {
    const v = volcano(scene);
    const gas = scene.add(cloud(46));
    const r = random(421);
    const list = Array.from({ length: 46 }, () => [r() * 2 - 1, r() * 2 - 1, r()]);
    const arrows = [[-1, 0], [1, 0], [-0.7, 0.75], [0.7, 0.75]].map((d) => ({ d, n: kit.arrow(scene, [0, 0, 0], [0.4, 0, 0], '#ffe0a0', 0.03) }));
    glints(scene);
    scene.label('Gasblasen', [-0.1, -0.2, 0.1]);
    const l = scene.label('Der Druck steigt', [1.35, -1.25, 0.1]);
    return (t) => {
      const q = t % 11;
      const p = smooth(0.5, 8, q) * (1 - smooth(10, 11, q));
      const level = 0.1 + p * 0.78;
      v.set(t, { level, heat: 0.8 + p * 0.4, throb: 0.025 * p });
      list.forEach(([x, y, ph], i) => {
        const f = (ph + t * 0.2) % 1;
        /* in der Kammer klein, im Schlot nach oben immer größer */
        const inPipe = i % 2;
        const pos = inPipe
          ? [x * 0.05, PIPE_FOOT + f * level * (VENT - PIPE_FOOT), 0.07]
          : [x * 0.75, CHAMBER[1] + y * 0.22 + f * 0.12, 0.08];
        gas.set(i, pos, (inPipe ? 0.07 + f * 0.13 : 0.1) * (0.7 + p * 0.5), '#ffe8b0', Math.min(1, Math.sin(f * Math.PI) * 2) * (0.35 + 0.65 * p), 'bubble');
      });
      const beat = 0.08 * Math.sin(t * 5);
      arrows.forEach(({ d, n }) => {
        const start = [d[0] * (1.12 + beat), CHAMBER[1] + d[1] * (0.52 + beat), 0.1];
        n.set(start, V.add(start, V.mul([d[0], d[1], 0], 0.18 + 0.25 * p)));
        n.visible = p > 0.15;
      });
      l.visible = p > 0.3;
    };
  }

  /* Lava läuft in kleinen Stücken die Hänge hinab; jedes hat ein eigenes Material */
  function streams(scene, parts = 16, thick = 0.065) {
    return [-1, 1].map((s) => Array.from({ length: parts }, (_, i) => {
      const at = (k) => {
        const x = s * mix(RIM - 0.04, s < 0 ? 1.85 : 1.6, k / parts);
        return [x, surfaceY(x) + 0.035, 0.05];
      };
      return put(scene, once(`erd-v-lava${s}-${parts}-${thick}-${i}`, () => geo.tube([at(i), at(i + 0.5), at(i + 1.15)], thick * (1 - 0.35 * i / parts), 8, 10)),
        { ...MATS().magma });
    }));
  }

  /* Aschewolke aus dunklen Ballen: update(t, stärke, Fußpunkt, Größe) */
  function ashCloud(parent, count = 16) {
    const ball = once('erd-v-puff', () => geo.sphere(1, 18, geo.wobble(0.14, 4, 6)));
    const r = random(431);
    const list = Array.from({ length: count }, (_, i) => ({ n: put(parent, ball, MATS().ash, { order: 0.4 }), p: i / count, x: r() - 0.5, z: r() - 0.5 }));
    return (t, strength = 1, base = [0, TOP, -0.15], size = 1) => list.forEach(({ n, p, x, z }, i) => {
      const f = (p + t * 0.16) % 1;
      n.visible = strength > 0.02;
      n.pos = V.add(base, [(x * 0.9 * f + 0.65 * f * f) * size, (0.1 + 1.05 * Math.pow(f, 0.8)) * size, z * 0.6 * f * size]);
      n.rot = [t * 0.2 + i, t * 0.3 + i * 2, 0];
      n.setScale((0.12 + 0.3 * f) * size * (0.4 + 0.6 * strength));
      n.alpha = strength * smooth(0, 0.08, f) * (1 - smooth(0.7, 1, f));
    });
  }

  /* ---------- 5. Ausbruch ---------- */
  function ausbruch(scene) {
    const v = volcano(scene);
    const lava = streams(scene);
    const ash = ashCloud(scene);
    const sparks = scene.add(cloud(60));
    const r = random(441);
    const list = Array.from({ length: 60 }, () => [(r() - 0.5) * 2, r() - 0.5, r(), r()]);
    const up = kit.flow(scene, [[0, CHAMBER[1], 0.09], [0.03, -0.7, 0.09], [0, 0, 0.09], [0, VENT + 0.1, 0.09]], { count: 18, size: 0.17, color: '#ffc060', kind: 'glow', speed: 0.5 });
    glints(scene);
    const ashLabel = scene.label('Asche', [-0.35, 1.65, 0]);
    const lavaLabel = scene.label('Lava', [-1.05, surfaceY(-1.05) + 0.08, 0.08]);
    scene.label('Magma', [-0.65, -1.35, 0.1]);
    return (t) => {
      const q = t % 14;
      const start = smooth(0.5, 2, q);
      const power = start * (1 - smooth(10.5, 13, q));
      v.set(t, { level: mix(0.85, 1, start) - 0.15 * smooth(12, 14, q), fill: 1 - 0.18 * smooth(2, 12, q) * (1 - smooth(13, 14, q)), heat: 0.8 + power * 0.4 });
      up(t, power);
      ash(t, smooth(1.2, 3.5, q) * (1 - smooth(11.5, 13.5, q)));
      list.forEach(([x, z, p, s], i) => {
        const f = (p + t * (0.55 + s * 0.3)) % 1;
        const px = x * 0.85 * f, y = VENT + 0.1 + (2.3 + s) * f - (2.2 + s) * f * f;
        sparks.set(i, [px, Math.max(y, surfaceY(px) + 0.03), 0.1 + z * 0.3 * f], 0.1 + s * 0.1, i % 4 ? '#ff8020' : '#ffcc60', power * Math.min(1, (1 - f) * 3), 'glow');
      });
      const run = smooth(1.5, 9, q);
      lava.forEach((side) => side.forEach((n, i) => {
        n.visible = run * side.length > i + 0.05 && q < 13.4;
        n.alpha = 1 - smooth(12.6, 13.4, q);
      }));
      ashLabel.visible = q > 3 && q < 12;
      lavaLabel.visible = run > 0.55 && q < 13;
    };
  }

  /* ---------- 6. Lava wird zu Gestein ---------- */
  function gestein(scene) {
    const v = volcano(scene);
    const lava = streams(scene, 16, 0.085);
    const steam = scene.add(cloud(24));
    const r = random(451);
    const list = Array.from({ length: 24 }, (_, i) => [i % 2 ? 1 : -1, mix(0.5, 1.7, r()), r()]);
    glints(scene);
    const hot = scene.label('Heiße Lava', [-0.75, surfaceY(-0.75) + 0.1, 0.08]);
    const cold = scene.label('Neues Gestein', [1.15, surfaceY(1.15) + 0.1, 0.08]);
    const warm = [0.82, 0.34, 0.07], dull = [0.21, 0.18, 0.19];
    return (t) => {
      const q = t % 15;
      const run = smooth(0.3, 5, q);
      const away = smooth(14.2, 15, q);
      v.set(t, { level: 0.75 - 0.35 * smooth(5, 11, q) + 0.35 * away, heat: 0.7 });
      lava.forEach((side) => side.forEach((n, i) => {
        /* unten kühlt die Lava zuerst ab */
        const k = smooth(0, 1.8, q - 5 - (1 - i / side.length) * 4);
        n.visible = run * side.length > i + 0.05;
        n.alpha = 1 - away;
        n.mat.color = V.lerp(warm, dull, k);
        n.mat.color2 = V.lerp([0.91, 0.49, 0.13], [0.33, 0.28, 0.28], k);
        n.mat.emissive = 0.08 * (1 - k);
        n.mat.rim = V.lerp([0.31, 0.09, 0], [0.16, 0.13, 0.14], k);
      }));
      list.forEach(([s, x, p], i) => {
        const f = (p + t * 0.3) % 1;
        const strength = smooth(4, 6, q) * (1 - smooth(10, 12.5, q));
        steam.set(i, [s * x + Math.sin(t + i) * 0.08, surfaceY(s * x) + 0.1 + f * 0.6, 0.1], 0.14 + f * 0.2, '#c8c0c0', Math.sin(f * Math.PI) * strength * 0.45, 'bubble');
      });
      hot.visible = q > 2 && q < 7;
      cold.visible = q > 9 && q < 14;
    };
  }

  /* ---------- 7. Vulkanarten und fruchtbare Erde ---------- */
  function arten(scene) {
    const m = MATS();
    const base = -0.75;
    put(scene, block('meadow', line(-2.6, 2.6, base), line(-2.6, 2.6, base - 0.55), -1.1, 1.1), m.ground);
    put(scene, block('grass', line(-2.58, 2.58, base + 0.03), line(-2.58, 2.58, base - 0.03), -1.08, 1.12), m.green);
    const shield = [[1.28, 0], [1.05, 0.14], [0.75, 0.31], [0.42, 0.43], [0.2, 0.47], [0.14, 0.43], [0.001, 0.41]];
    const steep = [[1.08, 0], [0.75, 0.3], [0.48, 0.7], [0.29, 1.15], [0.19, 1.45], [0.12, 1.4], [0.001, 1.28]];
    [[shield, -1.3], [steep, 1.3]].forEach(([p, x], k) => put(scene, once('erd-v-type' + k, () => geo.lathe(p, 40)), m.cone, { pos: [x, base, -0.1] }));
    /* Dünne Lava fließt weit, zähe nur ein kurzes Stück */
    const flows = [-1, 1].map((s) => kit.flow(scene, [[-1.3 + s * 0.17, base + 0.5, 0.05], [-1.3 + s * 0.55, base + 0.42, 0.28], [-1.3 + s * 0.95, base + 0.23, 0.38], [-1.3 + s * 1.22, base + 0.09, 0.42]], { count: 18, size: 0.17, color: '#ff8c28', kind: 'glow', speed: 0.22 }));
    const thick = kit.flow(scene, [[1.3, base + 1.47, 0.08], [1.16, base + 1.23, 0.15], [1.08, base + 0.98, 0.24]], { count: 8, size: 0.19, color: '#ff8c28', kind: 'glow', speed: 0.07 });
    const ash = ashCloud(scene, 12);
    const tree = once('erd-v-tree', () => {
      const crown = geo.sphere(1, 12);
      return merge([[0, 0.17, 0, 0.11], [0.07, 0.12, 0.03, 0.08], [-0.07, 0.11, 0, 0.08]].map(([x, y, z, r]) => ({ g: crown, m: WW.M.compose([x, y, z], [0, 0, 0], [r, r, r]) })));
    });
    const trees = [[-2.35, 0.75], [-1.9, 0.95], [-0.45, 0.85], [-0.1, 0.55], [0.15, 0.95], [0.45, 0.65], [2.3, 0.7], [1.95, 0.95], [-1.15, 1.0], [1.15, 1.0], [0.05, 0.1]]
      .map(([x, z], i) => put(scene, tree, i % 2 ? m.green : m.dark, { pos: [x, base + 0.02, z] }));
    const fruit = scene.add(cloud(trees.length));
    glints(scene);
    scene.label('Schildvulkan: flach', [-1.4, base + 0.65, 0]);
    scene.label('Schichtvulkan: steil', [0.85, base + 2.0, 0]);
    scene.label('Fruchtbare Erde', [0.1, base - 0.3, 1.15]);
    return (t) => {
      flows.forEach((f) => f(t));
      thick(t);
      ash(t, 0.85, [1.3, base + 1.45, -0.1], 0.65);
      const q = t % 13;
      trees.forEach((n, i) => {
        const g = smooth(0.5 + i * 0.35, 2.5 + i * 0.35, q) * (1 - smooth(12.2, 13, q));
        n.visible = g > 0.02;
        n.setScale(g * (1 + (i % 3) * 0.18));
        fruit.set(i, V.add(n.pos, [0.03, 0.22 * g, 0.15]), 0.09, i % 3 ? '#ffb030' : '#ff6048', smooth(6, 8, q - i * 0.15) * g, 'bubble');
      });
    };
  }

  /* ---------- 8. Vulkane in Deutschland: Laacher See ---------- */
  const LAKE = -0.5;
  /* Höhe der Landschaft: Mulde in der Mitte, ringsum ein Rand */
  const eifel = (r, a) => {
    const wave = 0.07 * Math.sin(a * 5) * Math.sin(r * 3) + 0.04 * Math.sin(a * 11 + r * 5);
    const y = r < 1.25 ? -0.85 + 0.75 * Math.pow(r / 1.25, 3) : -0.55 + 0.45 * Math.exp(-Math.pow((r - 1.25) / 0.55, 2));
    return y + wave * smooth(0.8, 1.2, r);
  };
  const ring = (r, a, lift = 0) => [Math.cos(a) * r, eifel(r, a) + lift, Math.sin(a) * r];

  function deutschland(scene) {
    const m = MATS();
    /* Winkel von 0 bis 2π (ganzzahlige Wellen, daher ohne Naht) */
    put(scene, shape('eifel', (u, v) => ring(0.001 + v * 2.45, u * Math.PI * 2), 90, 44), m.green);
    put(scene, shape('eifelSide', (u, v) => { const p = ring(2.45, u * Math.PI * 2); return [p[0], mix(-1.15, p[1], v), p[2]]; }, 90, 1), m.ground);
    put(scene, shape('lake', (u, v) => { const a = u * Math.PI * 2; return [Math.cos(a) * v * 1.04, LAKE, -Math.sin(a) * v * 1.04]; }, 64, 6), m.lake);
    const hill = once('erd-v-hill', () => geo.lathe([[0.45, 0], [0.28, 0.18], [0.13, 0.36], [0.08, 0.33], [0.001, 0.3]], 24));
    const hills = [[1.95, 3.7], [2.0, 5.6], [1.9, 0.9]].map(([r, a]) => put(scene, hill, m.dark, { pos: ring(r, a, -0.08) }));
    put(scene, once('erd-v-forest', () => {
      const cone = geo.lathe([[0.001, 0], [0.09, 0.01], [0.001, 0.27]], 10);
      const r = random(461);
      return merge(Array.from({ length: 80 }, (_, i) => {
        const a = i * 2.4, d = 1.13 + r() * 0.65, s = 0.65 + r() * 0.55;
        return { g: cone, m: WW.M.compose(ring(d, a, -0.02), [0, 0, 0], [s, s, s]) };
      }));
    }), m.dark);
    const gas = scene.add(cloud(30));
    const r = random(463);
    const list = Array.from({ length: 30 }, () => [0.68 + r() * 0.24, 0.75 + (r() - 0.5) * 0.7, r()]);
    const deep = scene.add(cloud(1));
    glints(scene);
    scene.label('Laacher See', [-0.2, LAKE, -0.1]);
    scene.label('Gasblasen', [Math.cos(0.75) * 0.82, LAKE + 0.15, Math.sin(0.75) * 0.82]);
    scene.label('Alter Vulkankegel', hills[0], [0, 0.4, 0]);
    scene.label('Rand der Mulde', ring(1.28, -1.1, 0.15));
    return (t) => {
      list.forEach(([d, a, p], i) => {
        const f = (p + t * 0.45) % 1;
        gas.set(i, [Math.cos(a) * d, LAKE + 0.02 + f * 0.28, Math.sin(a) * d], 0.06 + f * 0.07, '#d8f4ff', Math.sin(f * Math.PI), 'bubble');
      });
      deep.set(0, [0, LAKE + 0.1, 0], 1.6, '#60b8e8', 0.1 + 0.04 * Math.sin(t * 0.8));
    };
  }

  const cutView = { radius: 2.8, pitch: 0.1, target: [0, -0.3, 0] };

  WW.addLesson({
    section: 'erdkunde',
    topic: 'vulkane',
    id: 'vulkanausbruch',
    title: 'Wie ein Vulkan ausbricht',
    summary: 'Magma, Lava und Asche',
    view: { radius: 1.75 },
    art: (scene) => {
      const g = scene.add(node({ pos: [0, -0.55, 0] }));
      put(g, once('erd-v-artCone', () => geo.lathe([[0.001, -0.6], [1.5, -0.6], [1.0, -0.25], [0.62, 0.25], [0.4, 0.75], [0.28, 0.72], [0.001, 0.55]], 44)), MATS().cone);
      put(g, once('erd-v-artLava', () => geo.sphere(1, 24)), MATS().magma, { pos: [0, 0.68, 0], scale: [0.3, 0.1, 0.3] });
      const ash = ashCloud(g, 10);
      const sparks = g.add(cloud(18));
      scene.add(bubbles({ count: 18, inner: 2.2, outer: 4.2, size: 0.18, color: '#ffa040', seed: 471 }));
      return (t) => {
        g.rot[1] = Math.sin(t * 0.3) * 0.4;
        ash(t, 1, [0, 0.7, 0], 0.9);
        for (let i = 0; i < 18; i++) {
          const f = (i * 0.618 + t * 0.5) % 1, a = i * 2.4;
          sparks.set(i, [Math.cos(a) * f * 0.75, 0.75 + 1.9 * f - 1.9 * f * f, Math.sin(a) * f * 0.6 + 0.1], 0.2, '#ff9430', 1 - f * f, 'glow');
        }
      };
    },
    steps: [
      {
        title: 'Ein Blick in die Erde',
        text: '<p>Außen hat die Erde eine feste, dünne <b>Kruste</b>. Darauf stehst du.</p><p>Darunter liegt der <b>Mantel</b>. Er ist sehr heiß und trotzdem fast überall <b>festes Gestein</b>. Es bewegt sich nur ganz, ganz langsam. In der Mitte ist der <b>Kern</b> aus Metall: außen flüssig, innen fest.</p>',
        fact: 'Wäre die Erde ein Apfel, dann wäre die Kruste ungefähr so dünn wie seine Schale. Im Bild ist sie dicker gezeichnet.',
        scene: schichten, view: { radius: 2.4, pitch: 0.2 },
      },
      {
        title: 'Riesige Erdplatten',
        text: '<p>Die Kruste und der oberste Teil des Mantels sind in große Stücke zerbrochen: die <b>Erdplatten</b>. Sie bewegen sich sehr langsam.</p><p>Wo Platten auseinanderdriften oder eine unter die andere taucht, schmilzt in der Tiefe etwas Gestein. So entsteht <b>Magma</b>. Dort gibt es die meisten Vulkane.</p>',
        fact: 'Europa und Nordamerika entfernen sich jedes Jahr etwa 2 Zentimeter voneinander. Das ist ungefähr so langsam, wie Fingernägel wachsen.',
        scene: platten, view: { radius: 2.9, pitch: 0.12, target: [0, -0.5, 0] },
      },
      {
        title: 'Die Magmakammer füllt sich',
        text: '<p><b>Magma</b> ist geschmolzenes Gestein. Es ist leichter als das feste Gestein ringsum und steigt deshalb nach oben.</p><p>Einige Kilometer unter dem Vulkan sammelt es sich in der <b>Magmakammer</b>. Das kann sehr viele Jahre dauern.</p>',
        fact: 'Eine Magmakammer ist meist kein hohler See. Oft ist sie eher wie ein nasser Schwamm: Gestein mit geschmolzenem Gestein in den Lücken.',
        scene: kammer, view: cutView,
      },
      {
        title: 'Gas macht Druck',
        text: '<p>Im Magma stecken <b>Gase</b>. Je höher es steigt, desto mehr <b>Blasen</b> bilden sich.</p><p>Die Blasen brauchen Platz. Der <b>Druck</b> wird immer größer, so wie in einer geschüttelten Sprudelflasche.</p>',
        fact: 'Forscher messen kleine Erdbeben und prüfen, ob sich der Berg wölbt. So können sie die Menschen oft rechtzeitig warnen.',
        scene: druck, view: cutView,
      },
      {
        title: 'Der Vulkan bricht aus',
        text: '<p>Wird der Druck zu groß, schießt das Magma durch den <b>Schlot</b> nach oben.</p><p>Sobald es draußen ist, nennt man es <b>Lava</b>. Oft fliegt auch <b>Asche</b> in die Luft. Das sind winzige Stückchen aus Gestein.</p>',
        fact: 'Frische Lava ist ungefähr 700 bis 1200 Grad heiß. Das ist viel heißer als in einem Backofen!',
        scene: ausbruch, view: { radius: 2.85, pitch: 0.1, target: [0, -0.2, 0] },
      },
      {
        title: 'Aus Lava wird Stein',
        text: '<p>An der Luft <b>kühlt</b> die Lava ab. Sie wird dunkel und <b>hart</b>.</p><p>Bei jedem Ausbruch kommt eine neue <b>Schicht</b> aus Lava oder Asche dazu. So kann ein Vulkan über lange Zeit immer höher wachsen.</p>',
        fact: 'Bimsstein ist Gestein aus einem Vulkan. Er hat so viele Löcher voller Gas, dass er auf Wasser schwimmen kann.',
        scene: gestein, view: cutView,
      },
      {
        title: 'Flach oder steil',
        text: '<p>Dünne Lava fließt weit. So entsteht ein flacher <b>Schildvulkan</b>. Zähe Lava und Asche türmen sich zu einem steilen <b>Schichtvulkan</b>.</p><p>Nach langer Zeit wird aus Asche und Gestein <b>fruchtbare Erde</b>. Darum bauen Menschen an vielen Vulkanen Obst und Wein an.</p>',
        fact: 'Der Mauna Loa auf Hawaii ist ein Schildvulkan. Vom Meeresboden aus gemessen ist er höher als der Mount Everest.',
        scene: arten, view: { radius: 2.9, pitch: 0.18, target: [0, -0.15, 0] },
      },
      {
        title: 'Vulkane in Deutschland',
        text: '<p>Auch bei uns gibt es Vulkane, zum Beispiel in der <b>Eifel</b>. Der letzte große Ausbruch dort war vor etwa <b>13 000 Jahren</b>.</p><p>Dabei sackte der Boden ein. In dieser Mulde liegt heute der <b>Laacher See</b>. Der Vulkan <b>ruht</b>: Er ist lange still, könnte aber irgendwann wieder aufwachen.</p>',
        fact: 'Im Laacher See blubbert bis heute Gas aus der Tiefe. Forscher beobachten die Eifel genau. Zurzeit deutet nichts auf einen baldigen Ausbruch hin.',
        scene: deutschland, view: { radius: 2.75, pitch: 0.6, target: [0, -0.5, 0] },
      },
    ],
  });
})(window.WW);
