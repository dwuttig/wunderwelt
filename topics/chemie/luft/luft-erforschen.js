/* Unterthema: Chemie › Luft › Luft erforschen */
(function (WW) {
  'use strict';
  const { models, kit, cloud, node, geo, mat, smooth, mix, clamp, random, V, M } = WW;
  const { skin, solid, once, merge, earth } = models;

  const ball16 = () => once('che-ball16', () => geo.sphere(1, 16));

  /* ---------- Luftteilchen: ein Teilchen = ein Knoten ---------- */

  /* Zwei verbundene Atome (Stickstoff N2, Sauerstoff O2), Radius ca. 1.5 */
  const pair = () => once('che-pair', () => merge([-1, 1].map((s) => ({ g: ball16(), m: M.compose([s * 0.55, 0, 0], [0, 0, 0], [0.8, 0.8, 0.8]) }))));

  const KINDS = {
    n: { shape: pair, color: '#8ec2ff', rim: '#ffffff' },
    o: { shape: pair, color: '#ff735c', rim: '#ffd0c0' },
    a: { shape: () => ball16(), color: '#ffd45c', rim: '#fff2c0' },
  };

  function particle(parent, kind, scale, pos = [0, 0, 0]) {
    const k = KINDS[kind];
    const material = once('che-mat-' + kind, () => solid(k.color, k.rim, { emissive: 0.14 }));
    return parent.add(node({ geo: k.shape(), mat: material, scale, pos }));
  }

  /* Hin und her zwischen -half und +half */
  const bounce = (x, half) => {
    const w = half * 2;
    const m = (((x + half) % (2 * w)) + 2 * w) % (2 * w);
    return (m < w ? m : 2 * w - m) - half;
  };

  const spots = (count, seed) => {
    const r = random(seed);
    return Array.from({ length: count }, () => Array.from({ length: 7 }, r));
  };

  const drift = (s, t, hx, hy, hz) => [
    bounce(s[0] * 20 + t * (0.15 + s[1] * 0.25) * (s[6] > 0.5 ? 1 : -1), hx),
    bounce(s[2] * 20 + t * (0.12 + s[3] * 0.22), hy),
    bounce(s[4] * 20 + t * (0.08 + s[5] * 0.15), hz),
  ];

  const tumble = (m, s, t) => { m.rot = [s[1] * 6 + t * s[3], s[3] * 6 + t * s[5] * 0.6, s[5] * 6 + t * s[1] * 0.8]; };

  /* Die Mischung für ein Bild: etwa 4 von 5 Teilchen sind Stickstoff */
  const kindOf = (i) => i % 5 === 2 ? 'o' : 'n';

  /* ---------- 1. Unsichtbar, aber da ---------- */
  function unsichtbar(scene) {
    const seeds = spots(70, 311);
    const parts = seeds.map((s, i) => particle(scene, kindOf(i), 0.075));
    const lens = scene.add(node());
    lens.add(node({ geo: once('che-lens', () => geo.torus(0.72, 0.055)), mat: solid('#ffd27a', '#fff2c4', { emissive: 0.2 }), rot: [Math.PI / 2, 0, 0] }));
    lens.add(node({ geo: once('che-lensGlass', () => geo.sphere(0.7, 32)), mat: skin('#d6f1ff', '#ffffff', 0.025, { noise: 0, rimAlpha: 0.15 }), scale: [1, 1, 0.12], order: 0.5 }));
    kit.rod(lens, [0.52, -0.52, 0], [1.0, -1.0, 0], 0.09, '#c8864a');
    const hint = scene.label('Hier ist doch nichts?', [0, 1.5, 0]);
    scene.label('Zauberlupe', lens, [0, 0.76, 0]);
    return (t) => {
      const q = t % 15;
      const all = smooth(9, 10.5, q) * (1 - smooth(14, 15, q));
      const a = q * 0.75;
      const center = [Math.sin(a) * 0.85, Math.sin(a * 1.7 + 0.4) * 0.55 - 0.1, 0.45];
      lens.pos = center;
      lens.alpha = 1 - all;
      lens.visible = all < 0.99;
      parts.forEach((m, i) => {
        const p = drift(seeds[i], t, 1.8, 1.65, 0.3);
        m.pos = p;
        tumble(m, seeds[i], t);
        const seen = smooth(0.72, 0.55, Math.hypot(p[0] - center[0], p[1] - center[1]));
        m.alpha = Math.max(seen, all);
        m.visible = m.alpha > 0.02;
      });
      hint.setText(q < 3 ? 'Hier ist doch nichts?' : q < 9.5 ? 'Doch! Lauter winzige Teilchen' : 'Überall ist Luft!');
    };
  }

  /* ---------- 2. Luft braucht Platz ---------- */
  function platz(scene) {
    const R = 0.55, H = 0.7, LEVEL = 0.15;
    kit.box(scene, [3.7, 2.45, 1.7], skin('#bfe4f4', '#ffffff', 0.025, { noise: 0, rimAlpha: 0.25 }), [0, -0.62, 0], 'ghost', 0.1);
    for (const z of [-0.8, 0.8]) kit.rod(scene, [-1.76, LEVEL, z], [1.76, LEVEL, z], 0.022, '#d6f4ff', 'flat');
    for (const x of [-1.76, 1.76]) kit.rod(scene, [x, LEVEL, -0.8], [x, LEVEL, 0.8], 0.022, '#d6f4ff', 'flat');

    /* Wasser aus vielen Pünktchen: Wo Luft ist, fehlen sie */
    const r = random(317);
    const drops = [];
    for (let i = 0; i < 14; i++) {
      for (let j = 0; j < 9; j++) {
        for (let k = 0; k < 3; k++) {
          drops.push([-1.66 + i * 0.255 + (r() - 0.5) * 0.12, LEVEL - 0.12 - j * 0.2 + (r() - 0.5) * 0.08, (k - 1) * 0.42 + (r() - 0.5) * 0.18, r() * 6]);
        }
      }
    }
    const water = scene.add(cloud(drops.length));

    const glass = scene.add(node());
    glass.add(node({
      geo: once('che-cup', () => geo.lathe([[R + 0.04, -H], [R, -H + 0.03], [R, H - 0.08], [R - 0.08, H], [0.001, H]], 40)),
      mat: skin('#e4f6ff', '#ffffff', 0.07, { noise: 0, rimAlpha: 0.55 }), order: 0.6,
    }));
    glass.add(node({ geo: once('che-cupRim', () => geo.torus(R + 0.03, 0.03, 64, 8)), mat: solid('#e4f8ff', '#ffffff', { emissive: 0.25 }), pos: [0, -H, 0] }));
    const dry = solid('#fff6dc', '#ffffff', { emissive: 0.18, noise: 0.4, noiseScale: 9 });
    const wet = solid('#8a9a9a', '#c0d8e0', { emissive: 0.02, noise: 0.5, noiseScale: 9 });
    const paper = glass.add(node({ geo: once('che-paper', () => geo.sphere(1, 24, geo.wobble(0.16, 5, 4))), mat: dry, pos: [0, H - 0.3, 0], scale: [0.36, 0.23, 0.36] }));
    const seeds = spots(16, 331);
    const air = seeds.map((s, i) => particle(glass, kindOf(i), 0.055));
    const escape = scene.add(cloud(14));
    const state = scene.label('Glas mit der Öffnung nach unten', [0, 1.65, 0]);
    const paperLabel = scene.label('Papier', paper);

    return (t) => {
      const q = t % 18;
      const down = smooth(1, 4, q) * (1 - smooth(8, 10, q)) + smooth(10.5, 12.5, q) * (1 - smooth(16.5, 18, q));
      const tilt = smooth(12.5, 13.8, q) * (1 - smooth(16.2, 17, q));
      const flood = smooth(13, 15.8, q) * (1 - smooth(16.8, 17.2, q));
      const pos = [0, mix(1.0, -0.75, down), 0];
      const a = tilt * 1.15;
      glass.pos = pos;
      glass.rot = [0, 0, a];
      /* Wasserstand im Glas (in Koordinaten des Glases) */
      const under = clamp((LEVEL - (pos[1] - H)) / 1.55);
      const fill = -H + under * 0.1 + flood * (2 * H - 0.05);
      const c = Math.cos(a), s = Math.sin(a);
      drops.forEach(([x, y, z, f], i) => {
        const px = x + Math.sin(t * 1.3 + f) * 0.035, py = y + Math.cos(t * 1.1 + f) * 0.025;
        const dx = px - pos[0], dy = py - pos[1];
        const lx = dx * c + dy * s, ly = -dx * s + dy * c;
        const inAir = Math.hypot(lx, z) < R + 0.03 && ly > fill && ly < H + 0.03;
        water.set(i, [px, py, z], 0.12, '#58c4ff', inAir ? 0 : 0.4, 'glow');
      });
      air.forEach((m, i) => {
        const p = drift(seeds[i], t * 1.6, 0.36, 0.5, 0.3);
        const low = Math.max(fill + 0.1, -H + 0.1);
        const y = mix(low, H - 0.1, (p[1] + 0.5) / 1);
        m.pos = [p[0], y, p[2]];
        tumble(m, seeds[i], t);
        m.alpha = 1 - smooth(i / 20, i / 20 + 0.2, flood);
        m.visible = m.alpha > 0.02;
      });
      paper.mat = flood > 0.75 ? wet : dry;
      /* Blasen steigen vom unteren Rand nach oben */
      const bubbling = smooth(13, 13.4, q) * (1 - smooth(15.6, 16.4, q));
      const lip = [pos[0] + R * c + H * s, pos[1] + R * s - H * c, 0];
      for (let i = 0; i < 14; i++) {
        const f = (i / 14 + t * 0.85) % 1;
        escape.set(i, [lip[0] + 0.05 + Math.sin(i * 2.3 + t * 5) * 0.1, mix(lip[1] + 0.1, LEVEL + 0.1, f), Math.cos(i * 1.7) * 0.15],
          0.15 + (i % 4) * 0.05, '#ffffff', bubbling * Math.min(1, Math.sin(f * Math.PI) * 3) * 0.75, 'bubble');
      }
      paperLabel.visible = q < 1 || (q > 4 && q < 8) || q > 15.2;
      paperLabel.setText(flood > 0.75 ? 'Jetzt ist das Papier nass' : down > 0.9 ? 'Das Papier bleibt trocken!' : 'Trockenes Papier');
      state.setText(q < 4 ? 'Das Glas gerade eintauchen …' : q < 8 ? 'Die Luft lässt kein Wasser hinein' : q < 10.5 ? 'Wieder heraus' : q < 13 ? 'Und jetzt schräg halten …' : 'Die Luft blubbert hinaus');
    };
  }

  /* ---------- 3. Ein Gemisch: 100 Teilchen ---------- */
  function gemisch(scene) {
    const seeds = spots(100, 347);
    /* Feste Plätze nach Sorte: 78 Stickstoff, 21 Sauerstoff, 1 Argon */
    const place = (i) => {
      if (i < 78) return [(i % 13 - 6) * 0.27, 1.5 - Math.floor(i / 13) * 0.26, 0];
      if (i < 99) {
        const k = i - 78, row = k < 11 ? 0 : 1;
        return [row ? (k - 11 - 4.5) * 0.27 : (k - 5) * 0.27, -0.55 - row * 0.28, 0];
      }
      return [0, -1.65, 0];
    };
    const parts = seeds.map((s, i) => particle(scene, i < 78 ? 'n' : i < 99 ? 'o' : 'a', i === 99 ? 0.13 : 0.082));
    const halo = scene.add(cloud(1));
    const mixed = scene.label('Luft: bunt gemischt', [0, 1.75, 0]);
    const names = [
      scene.label('78 Stickstoff', [0, 1.6, 0.2]),
      scene.label('21 Sauerstoff', [0, -0.42, 0.2]),
      scene.label('1 anderes (Argon)', [0, -1.52, 0.2]),
    ];
    return (t) => {
      const q = t % 15;
      const sorted = (k) => smooth(3.5 + k, 5.5 + k, q) * (1 - smooth(13 + k * 0.5, 14.3 + k * 0.5, q));
      parts.forEach((m, i) => {
        const s = seeds[i];
        const p = sorted(s[6]);
        m.pos = V.lerp(drift(s, t * 1.5, 1.75, 1.6, 0.5), place(i), p);
        tumble(m, s, t * (1 - p));
        m.rot = V.mul(m.rot, 1 - p);
      });
      const last = parts[99].pos;
      halo.set(0, last, 0.7, '#ffcf4a', 0.45 + 0.15 * Math.sin(t * 5));
      const shown = q > 6 && q < 13;
      names.forEach((l) => { l.visible = shown; });
      mixed.visible = q < 4;
    };
  }

  /* ---------- 4. Luft wiegt etwas ---------- */
  function gewicht(scene) {
    const PIVOT = 1.15, ARM = 1.25;
    kit.rod(scene, [0, -0.35, -0.1], [0, PIVOT, -0.1], 0.06, '#c8864a');
    kit.box(scene, [0.9, 0.14, 0.5], '#c8864a', [0, -0.4, -0.1], 'solid', 0.3);
    kit.ball(scene, '#ffd27a', [0, PIVOT, 0], 0.12);
    const beam = kit.rod(scene, [-ARM, PIVOT, 0], [ARM, PIVOT, 0], 0.045, '#ffd27a');
    const shape = once('che-balloon', () => geo.sphere(1, 28, (d) => 1 - 0.14 * Math.pow(Math.max(0, -d[1]), 3)));
    const sides = [-1, 1].map((s) => {
      const string = kit.rod(scene, [s * ARM, PIVOT, 0], [s * ARM, PIVOT - 0.4, 0], 0.014, '#f0f8ff', 'flat');
      const body = scene.add(node({ geo: shape, mat: skin(s < 0 ? '#ff6a58' : '#ffb347', '#ffe0d0', 0.45, { emissive: 0.1, noise: 0, rimAlpha: 0.4 }), order: 0.3 }));
      const knot = kit.ball(scene, s < 0 ? '#d84a3c' : '#d88a2c', [0, 0, 0], 0.06);
      return { s, string, body, knot };
    });
    const needle = scene.add(node());
    kit.rod(needle, [0, 0, 0], [0.5, -0.12, 0], 0.016, '#f4faff', 'flat');
    kit.ball(needle, '#ff5a70', [0.54, -0.13, 0], 0.07);
    const hiss = scene.add(cloud(16));

    /* 1 Liter Luft als Würfel */
    kit.box(scene, [0.78, 0.78, 0.78], skin('#d6f1ff', '#ffffff', 0.05, { noise: 0, rimAlpha: 0.5 }), [0, -1.35, 0.3], 'ghost', 0.1);
    const seeds = spots(14, 353);
    const inside = seeds.map((s, i) => particle(scene, kindOf(i), 0.06));
    scene.label('1 Liter Luft: etwa 1,2 Gramm', [0, -0.95, 0.6]);
    const state = scene.label('Gleich schwer', [0, 1.35, 0]);
    const empty = scene.label('Luft ist raus', sides[1].body, [0, -1, 0]);
    const full = scene.label('voll: schwerer', sides[0].body, [0, -1, 0]);

    return (t) => {
      const q = t % 14;
      const back = smooth(12.5, 14, q);
      const out = smooth(3.5, 7, q) * (1 - back);
      const tilt = smooth(3.8, 7.2, q) * (1 - back) * 0.2 + Math.sin(t * 2.2) * 0.008 * (1 - out);
      const end = (s) => [s * ARM * Math.cos(tilt), PIVOT + s * ARM * Math.sin(tilt), 0];
      beam.set(end(-1), end(1));
      sides.forEach(({ s, string, body, knot }) => {
        const e = end(s);
        const gone = s > 0 ? out : 0;
        const size = [mix(0.46, 0.15, gone), mix(0.55, 0.26, gone), mix(0.46, 0.12, gone)];
        const y = e[1] - 0.35;
        string.set(e, [e[0], y, 0]);
        knot.pos = [e[0], y, 0];
        body.pos = [e[0], y - size[1] * 0.9, 0];
        body.scale = size;
      });
      const prick = smooth(2.2, 3.4, q) * (1 - smooth(7, 8, q));
      const spot = V.add(sides[1].knot.pos, [0.14, -0.08, 0.2]);
      needle.pos = V.lerp([1.55, -0.1, 0.4], spot, prick);
      needle.alpha = smooth(1.8, 2.4, q) * (1 - smooth(7.5, 8.2, q));
      const leaking = smooth(3.4, 3.8, q) * (1 - smooth(6.4, 7.2, q));
      for (let i = 0; i < 16; i++) {
        const f = (i / 16 + t * 1.1) % 1;
        hiss.set(i, [spot[0] + f * 0.45, spot[1] - f * (0.2 + (i % 5) * 0.12), 0.2 + Math.sin(i * 3) * 0.15 * f], 0.13, '#ffffff', leaking * (1 - f) * 0.7, 'bubble');
      }
      inside.forEach((m, i) => {
        const p = drift(seeds[i], t, 0.27, 0.27, 0.27);
        m.pos = [p[0], p[1] - 1.35, p[2] + 0.3];
        tumble(m, seeds[i], t);
      });
      state.setText(q < 3.4 || q > 13 ? 'Gleich schwer' : q < 7 ? 'Pffff …' : 'Die volle Seite sinkt');
      full.visible = out > 0.8;
      empty.visible = out > 0.8;
    };
  }

  /* ---------- Heißluftballon ---------- */
  const PROFILE = [[0.24, -0.4], [0.34, -0.25], [0.58, 0.05], [0.76, 0.4], [0.8, 0.66], [0.7, 0.96], [0.48, 1.17], [0.22, 1.28], [0.001, 1.31]];

  function hotAir(parent) {
    const g = parent.add(node());
    g.add(node({ geo: once('che-envelope', () => geo.lathe(PROFILE, 40)), mat: skin('#ff8a50', '#ffe0b0', 0.2, { noise: 0, rimAlpha: 0.45, emissive: 0.05 }), order: 0.4 }));
    g.add(node({
      geo: once('che-stripes', () => merge(Array.from({ length: 10 }, (_, k) => {
        const a = k / 10 * Math.PI * 2;
        return { g: geo.tube(PROFILE.map(([r, y]) => [Math.cos(a) * r, y, Math.sin(a) * r]), 0.022, 32, 6), m: M.identity() };
      }))),
      mat: solid('#ffd27a', '#fff2c4', { emissive: 0.15 }),
    }));
    g.add(node({ geo: once('che-mouth', () => geo.torus(0.24, 0.035, 48, 8)), mat: solid('#e8604a', '#ffc8b0'), pos: [0, -0.4, 0] }));
    kit.box(g, [0.42, 0.3, 0.42], '#b87840', [0, -0.88, 0], 'solid', 0.2);
    for (const [x, z] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) kit.rod(g, [x * 0.18, -0.76, z * 0.18], [x * 0.17, -0.4, z * 0.17], 0.012, '#f4e0c0', 'flat');
    g.flame = g.add(cloud(5));
    g.burn = (strength, t) => {
      for (let i = 0; i < 5; i++) {
        const f = (i / 5 + t * 2.4) % 1;
        g.flame.set(i, [Math.sin(t * 11 + i * 2) * 0.04, -0.66 + f * 0.34, 0], 0.4 * (1 - f * 0.6), i % 2 ? '#ff8020' : '#ffc040', strength * (1 - f * 0.5) * 0.85);
      }
    };
    return g;
  }

  /* ---------- 5. Warme Luft steigt auf ---------- */
  function warm(scene) {
    kit.box(scene, [3.6, 0.18, 1.3], '#4f9a58', [0, -1.82, 0], 'matte', 0.3);
    const balloon = hotAir(scene);
    const seeds = spots(34, 359);
    const inner = seeds.map((s, i) => particle(balloon, kindOf(i), 0.05));
    const air = spots(26, 367);
    const outer = air.map((s, i) => particle(scene, kindOf(i), 0.045));
    const state = scene.label('Am Boden', balloon, [0, 0.5, 0.85]);
    const flameLabel = scene.label('Flamme', balloon, [-0.75, -0.75, 0]);
    return (t) => {
      const q = t % 19;
      const hot = smooth(1, 5, q) * (1 - smooth(11.5, 15.5, q));
      const rise = smooth(4, 9, q) * (1 - smooth(12.5, 17.5, q));
      const flame = smooth(0.5, 1.2, q) * (1 - smooth(10.5, 11.3, q));
      const y = mix(-0.7, 0.28, rise) + Math.sin(t * 1.4) * 0.03 * rise;
      balloon.pos = [Math.sin(t * 0.5) * 0.12 * rise, y, 0];
      balloon.burn(flame * (q > 7 ? 0.7 : 1), t);
      inner.forEach((m, i) => {
        const s = seeds[i];
        const p = drift(s, t * (0.8 + hot * 2.2), 0.46, 0.5, 0.4);
        const home = [p[0], 0.5 + p[1], p[2]];
        tumble(m, s, t * (1 + hot * 2));
        /* Ein Teil der Teilchen wird unten hinausgedrängt */
        const leaves = i % 5 < 2;
        const away = leaves ? smooth(i / 60, i / 60 + 0.45, hot) : 0;
        const side = i % 2 ? 1 : -1;
        const target = [side * (0.6 + s[2] * 0.5), -0.75 - s[4] * 0.2, s[5] * 0.4];
        m.pos = away < 0.5 ? V.lerp(home, [side * 0.1, -0.38, 0], away * 2) : V.lerp([side * 0.1, -0.38, 0], target, away * 2 - 1);
        m.alpha = 1 - smooth(0.75, 1, away);
        m.visible = m.alpha > 0.02;
      });
      outer.forEach((m, i) => {
        const s = air[i];
        const side = i % 2 ? 1 : -1;
        m.pos = [side * (1.15 + s[0] * 0.65) + Math.sin(t * 0.7 + s[1] * 6) * 0.08, -1.5 + ((i >> 1) / 13) * 2.9 + Math.sin(t * 0.9 + s[3] * 6) * 0.1, (s[4] - 0.5) * 0.7];
        tumble(m, s, t * 0.6);
        m.alpha = 0.8;
      });
      state.setText(q < 1 || q > 17.5 ? 'Am Boden' : q < 5 ? 'Die Luft wird heiß' : q < 11 ? 'Leichter: Er steigt!' : 'Die Luft kühlt ab: Er sinkt');
      flameLabel.visible = flame > 0.5;
    };
  }

  /* ---------- 6. Wind ---------- */
  function wind(scene) {
    kit.box(scene, [2.5, 0.2, 1.3], '#4f9a58', [-0.65, -1.45, 0], 'matte', 0.2);
    kit.box(scene, [1.3, 0.2, 1.3], '#d8a860', [1.2, -1.45, 0], 'matte', 0.2);
    const sun = scene.add(cloud(2));
    sun.set(0, [1.45, 1.55, -0.3], 0.9, '#ffd860', 0.9);
    sun.set(1, [1.45, 1.55, -0.3], 1.7, '#ffa030', 0.3);
    kit.ball(scene, mat({ color: '#ffd450', flat: true }), [1.45, 1.55, -0.3], 0.2);

    /* Windrad */
    const hub = [-0.35, -0.35, 0.5];
    kit.rod(scene, [hub[0], -1.38, 0.4], [hub[0], hub[1], 0.4], 0.045, '#f0d8b0');
    const wheel = scene.add(node({ pos: hub }));
    const colors = ['#ff6a58', '#ffd24a', '#7ee08a', '#c890ff'];
    colors.forEach((color, k) => {
      const arm = wheel.add(node({ rot: [0, 0, k * Math.PI / 2] }));
      arm.add(node({ geo: once('che-blade', () => geo.capsule(0.44, 0.13)), mat: kit.paint(color), pos: [0.31, 0.08, 0], rot: [0, 0, 0.3], scale: [1, 1, 0.3] }));
    });
    kit.ball(wheel, '#ffffff', [0, 0, 0.08], 0.09);

    /* Grasbüschel biegen sich im Wind */
    const blades = Array.from({ length: 14 }, (_, i) => kit.rod(scene, [0, 0, 0], [0, 0.3, 0], 0.025, '#7ccc6a'));
    const path = [[-1.7, -0.75, 0], [-0.7, -0.92, 0.1], [0.45, -0.95, 0.1], [1.15, -0.65, 0], [1.35, 0.1, 0], [1.1, 0.8, 0], [0.2, 1.05, -0.1], [-0.9, 0.95, -0.1], [-1.6, 0.4, 0], [-1.7, -0.75, 0]];
    const N = 70;
    const stream = scene.add(cloud(N));
    const r = random(373);
    const jitter = Array.from({ length: N }, () => [(r() - 0.5) * 0.28, (r() - 0.5) * 0.28, (r() - 0.5) * 0.5]);
    const heat = scene.add(cloud(7));
    scene.label('Warme Luft steigt auf', [1.2, 0.2, 0.3]);
    scene.label('Wind: kühle Luft strömt nach', [-0.55, -1.75, 0.7]);
    scene.label('Oben kühlt sie ab', [-0.4, 1.1, 0]);
    return (t) => {
      for (let i = 0; i < N; i++) {
        const f = (i / N + t * 0.11) % 1;
        const p = V.add(kit.along(path, f), jitter[i]);
        const hot = smooth(0.24, 0.38, f) * (1 - smooth(0.52, 0.68, f));
        stream.set(i, p, 0.17, hot > 0.5 ? '#ffb050' : '#e8f8ff', 0.8, 'bubble');
      }
      for (let i = 0; i < 7; i++) {
        heat.set(i, [0.75 + i * 0.16, -1.25 + Math.sin(t * 3 + i * 2) * 0.05, 0.3], 0.45, '#ff9830', 0.4);
      }
      const gust = 1 + 0.25 * Math.sin(t * 1.3);
      wheel.rot[2] = -(t * 3.6 - Math.cos(t * 1.3) * 0.7);
      blades.forEach((b, i) => {
        const x = -1.75 + i * 0.16 + (i % 3) * 0.02, z = 0.25 + (i % 4) * 0.1;
        const bend = (0.5 + 0.2 * Math.sin(t * 4 + i)) * gust;
        b.set([x, -1.37, z], [x + Math.sin(bend) * 0.28, -1.37 + Math.cos(bend) * 0.28, z]);
      });
    };
  }

  /* ---------- 7. Die Lufthülle der Erde ---------- */
  function huelle(scene) {
    const E = 1.2, A = 1.45;
    const world = scene.add(earth({ scale: E, sunDir: [-0.55, 0.35, 0.75] }));
    scene.add(node({ geo: once('che-atmo', () => geo.sphere(1, 40)), mat: skin('#7cc8ff', '#d8f2ff', 0.025, { noise: 0, rimAlpha: 0.38, rimPower: 2 }), scale: A, order: 0.6 }));
    const N = 110;
    const ring = scene.add(cloud(N));
    const r = random(379);
    const air = Array.from({ length: N }, (_, i) => ({ a: i / N * Math.PI * 2 + r() * 0.05, h: Math.pow(r(), 1.8), v: 0.04 + r() * 0.05 }));
    /* Sternschnuppen: kleine Brocken verglühen in der Lufthülle */
    const rocks = [0.75, 2.45, 5.55].map((a, k) => ({ a, k, trail: scene.add(cloud(9)) }));
    const stars = scene.add(cloud(24));
    for (let i = 0; i < 24; i++) {
      const a = r() * Math.PI * 2, d = 1.75 + r() * 0.5;
      stars.set(i, [Math.cos(a) * d, Math.sin(a) * d, -1.2], 0.05 + r() * 0.05, '#ffffff', 0.7);
    }
    scene.label('Erde', [0, 0, E + 0.05]);
    scene.label('Lufthülle: die Atmosphäre', [0, A, 0]);
    scene.label('Sternschnuppe', [Math.cos(5.55) * 1.5, Math.sin(5.55) * 1.5, 0.2]);
    return (t) => {
      world.rot = [0.25, t * 0.12, 0];
      air.forEach((p, i) => {
        const a = p.a + t * p.v, d = E + 0.04 + p.h * (A - E - 0.04);
        ring.set(i, [Math.cos(a) * d, Math.sin(a) * d, 0], 0.09, '#cfeeff', 0.75 * (1 - p.h * 0.75));
      });
      rocks.forEach(({ a, k, trail }) => {
        const f = ((t + k * 1.5) % 4.5) / 2;
        const slant = 0.5;
        for (let i = 0; i < 9; i++) {
          const g = f - i * 0.035;
          const d = mix(2.05, E + 0.12, clamp(g));
          const turn = a + (clamp(g) - 0.5) * slant;
          const burning = smooth(A + 0.08, A - 0.05, d);
          const alive = g > 0 && g < 1 ? 1 - smooth(0.78, 1, f) : 0;
          trail.set(i, [Math.cos(turn) * d, Math.sin(turn) * d, 0.15], (0.1 + burning * 0.22) * (1 - i / 11),
            burning > 0.4 ? '#ffb040' : '#d8d0c8', alive * (i ? 0.2 + burning * 0.7 : 0.95) * (1 - i / 10));
        }
      });
    };
  }

  WW.addLesson({
    section: 'chemie',
    topic: 'luft',
    id: 'luft-erforschen',
    title: 'Luft',
    summary: 'Unsichtbar und doch da',
    view: { radius: 1.7 },
    art: (scene) => {
      const g = scene.add(node());
      const balloon = hotAir(g);
      balloon.setScale(1.25);
      return (t) => {
        balloon.pos = [0, -0.1 + Math.sin(t * 0.8) * 0.08, 0];
        balloon.rot[1] = t * 0.25;
        balloon.burn(0.9, t);
      };
    },
    steps: [
      {
        title: 'Unsichtbar, aber da',
        text: '<p><b>Luft</b> kannst du nicht sehen. Trotzdem ist sie überall um dich herum.</p><p>Sie besteht aus unvorstellbar vielen winzigen <b>Teilchen</b>. Sie sausen ständig umher.</p><p>Wedle mit der Hand: Du <b>spürst</b> die Luft!</p>',
        fact: 'Die Teilchen sind so klein, dass auch eine echte Lupe sie nicht zeigt. Unsere Zauberlupe malt sie viel zu groß.',
        scene: unsichtbar, view: { radius: 2.15, pitch: 0.05 },
      },
      {
        title: 'Luft braucht Platz',
        text: '<p>Stülpe ein Glas um und drücke es <b>gerade</b> ins Wasser. Innen klebt ein Stück Papier.</p><p>Das Papier bleibt <b>trocken</b>! Im Glas ist Luft, und wo Luft ist, kann kein Wasser sein.</p><p>Hältst du das Glas schräg, blubbert die Luft hinaus.</p>',
        fact: 'Probiere es im Waschbecken aus. Das Wasser steigt nur ein winziges Stück ins Glas, weil sich Luft ein wenig zusammendrücken lässt.',
        scene: platz, view: { radius: 2.15, pitch: 0.08 },
      },
      {
        title: 'Ein Gemisch aus Gasen',
        text: '<p>Luft ist ein <b>Gemisch</b>. Von 100 Teilchen sind ungefähr:</p><ul><li><b>78 Stickstoff</b></li><li><b>21 Sauerstoff</b></li><li><b>1</b> etwas anderes, meist <b>Argon</b></li></ul><p>Den Sauerstoff brauchst du zum Atmen.</p>',
        fact: 'Auch Kohlendioxid ist dabei, aber nur sehr wenig: etwa 4 von 10 000 Teilchen. Pflanzen brauchen es zum Wachsen. Dazu kommt noch unterschiedlich viel Wasserdampf.',
        scene: gemisch, view: { radius: 2.2, pitch: 0.02 },
      },
      {
        title: 'Luft wiegt etwas',
        text: '<p>Zwei volle Luftballons hängen an einem Stab. Er ist im <b>Gleichgewicht</b>.</p><p>Aus einem Ballon entweicht die Luft. Jetzt sinkt die Seite mit dem <b>vollen</b> Ballon.</p><p><b>1 Liter</b> Luft wiegt etwa <b>1,2 Gramm</b>.</p>',
        fact: 'Die Luft in einem Kinderzimmer kann über 30 Kilogramm wiegen. Der Unterschied zwischen den beiden Ballons ist aber winzig.',
        scene: gewicht, view: { radius: 2.15, pitch: 0.06 },
      },
      {
        title: 'Warme Luft steigt auf',
        text: '<p>Wird Luft warm, dehnt sie sich aus. Ihre Teilchen brauchen mehr Platz.</p><p>Im Ballon bleiben dann <b>weniger Teilchen</b>. Die warme Luft ist <b>leichter</b> als die kühle Luft außen.</p><p>Darum steigt der <b>Heißluftballon</b> nach oben.</p>',
        fact: 'Die ersten Menschen flogen 1783 in Frankreich mit einem Heißluftballon. Feuer ist gefährlich: Zünde nie selbst etwas an!',
        scene: warm, view: { radius: 2.2, pitch: 0.06 },
      },
      {
        title: 'Wind ist bewegte Luft',
        text: '<p>Die Sonne wärmt den Boden nicht überall gleich stark.</p><p>Über warmem Boden <b>steigt</b> die Luft auf. Kühlere Luft <b>strömt nach</b>.</p><p>Diese bewegte Luft nennst du <b>Wind</b>. Er dreht Windräder und biegt das Gras.</p>',
        fact: 'Große Windräder machen aus Wind elektrischen Strom.',
        scene: wind, view: { radius: 2.25, pitch: 0.08 },
      },
      {
        title: 'Die Lufthülle der Erde',
        text: '<p>Die Luft umgibt die ganze Erde. Diese Hülle heißt <b>Atmosphäre</b>. Die Schwerkraft hält sie fest.</p><p>Sie ist sehr <b>dünn</b> und schützt uns: vor großer Kälte in der Nacht und vor einem Teil der Sonnenstrahlen. Kleine Brocken aus dem All <b>verglühen</b> in ihr.</p>',
        fact: 'Im Bild ist die Hülle viel zu dick gezeichnet. Fast die ganze Luft steckt in den untersten 30 Kilometern. Je höher du steigst, desto dünner wird sie.',
        scene: huelle, view: { radius: 2.2, pitch: 0.02 },
      },
    ],
  });
})(window.WW);
