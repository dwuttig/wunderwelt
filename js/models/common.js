/* Wunderwelt – wiederverwendbare 3D-Modelle. Hier liegt auch die Farbwelt der App. */
(function (WW) {
  'use strict';
  const { V, M, geo, node, mat, cloud, bubbles, random, sphereDirections } = WW;

  /* Materialien: warm leuchtend im Vordergrund, kühles Schiefergrau dahinter. */
  const skin = (color, rim, opacity = 0.18, extra = {}) =>
    mat({ color, rim, opacity, rimAlpha: 0.6, rimPower: 2.2, noise: 0.18, noiseScale: 3, ...extra });
  const solid = (color, rim, extra = {}) => mat({ color, rim, emissive: 0.12, noise: 0.12, ...extra });

  const COLORS = {
    amber: '#f0a85c', peach: '#d99a7c', cream: '#ffe3b8', gold: '#ffd27a',
    virus: '#e06a62', virusRim: '#ffc2a0', violet: '#9a7bc0', teal: '#5fb8c2', ice: '#d4f2ff',
  };

  const cache = {};
  const once = (key, make) => cache[key] || (cache[key] = make());

  function merge(parts) {
    let nv = 0, ni = 0;
    for (const p of parts) { nv += p.g.pos.length; ni += p.g.idx.length; }
    const pos = new Float32Array(nv), nrm = new Float32Array(nv), idx = new Uint32Array(ni);
    let v = 0, i = 0;
    for (const { g, m } of parts) {
      for (let k = 0; k < g.pos.length; k += 3) {
        pos.set(M.point(m, [g.pos[k], g.pos[k + 1], g.pos[k + 2]]), v + k);
        const n = [g.nrm[k], g.nrm[k + 1], g.nrm[k + 2]];
        nrm.set(V.norm(V.sub(M.point(m, n), M.point(m, [0, 0, 0]))), v + k);
      }
      for (let k = 0; k < g.idx.length; k++) idx[i + k] = g.idx[k] + v / 3;
      v += g.pos.length; i += g.idx.length;
    }
    return { pos, nrm, idx, dirty: true };
  }

  /* Zufälliger Knäuel-Faden (Erbgut). */
  function coil(seed, radius, count = 26) {
    const r = random(seed);
    const pts = [];
    let p = [0, 0, 0];
    for (let i = 0; i < count; i++) {
      p = V.add(p, V.mul(V.norm([r() - 0.5, r() - 0.5, r() - 0.5]), radius * 0.75));
      if (V.len(p) > radius) p = V.mul(V.norm(p), radius * 0.6);
      pts.push(p);
    }
    return geo.tube(pts, radius * 0.075, 220, 8);
  }

  /* ---------- Virus (Radius 1, Stacheln bis ca. 1.42) ---------- */
  function virus(o = {}) {
    const simple = !!o.simple;
    const dirs = sphereDirections(simple ? 22 : 44);
    dirs[0] = [0, 1, 0];
    dirs[dirs.length - 1] = [0, -1, 0];
    const spikeGeo = once('spike', () => geo.lathe([[0.001, 0], [0.085, 0], [0.04, 0.07], [0.034, 0.22], [0.06, 0.27], [0.11, 0.33], [0.105, 0.39], [0.06, 0.43], [0.001, 0.44]], 12));
    const spikeMat = solid(COLORS.virus, COLORS.virusRim, { emissive: 0.2 });

    const g = node(o);
    g.tips = dirs.map((d) => V.mul(d, 1.4));
    g.genome = g.add(node({
      geo: once('genome', () => coil(3, 0.62)),
      mat: solid('#ffcf5e', '#fff2c4', { emissive: 0.75 }),
    }));
    g.glow = g.add(cloud(1));
    g.glow.set(0, [0, 0, 0], 2.1, '#ffb45a', 0.45);
    if (!simple) {
      g.capsid = g.add(node({ geo: once('capsid', () => geo.icosahedron(0.74)), mat: skin('#f3b36a', '#ffe2b0', 0.07, { rimAlpha: 0.25 }), order: 0.01 }));
    }
    g.envelope = g.add(node({
      geo: once('envelope', () => geo.sphere(1, 36, geo.wobble(0.018, 6, 2))),
      mat: skin(COLORS.virus, COLORS.virusRim, simple ? 0.42 : 0.2),
      order: 0.02,
    }));
    if (simple) {
      g.add(node({ geo: once('spikesAll', () => merge(dirs.map((d) => ({ g: spikeGeo, m: M.compose(V.mul(d, 0.98), [0, 0, 0], [1, 1, 1], M.alignY(d)) })))), mat: spikeMat }));
    } else {
      g.spikes = dirs.map((d) => {
        const s = g.add(node({ geo: spikeGeo, mat: spikeMat, pos: V.mul(d, 0.98), dir: d }));
        s.direction = d;
        return s;
      });
    }
    return g;
  }

  /* ---------- Zelle (Radius 1) ---------- */
  function cell(o = {}) {
    const seed = o.seed || 4;
    const r = random(seed);
    const g = node(o);
    g.membrane = g.add(node({
      geo: once('cell' + seed, () => geo.sphere(1, 40, geo.wobble(0.035, 3, seed))),
      mat: skin(COLORS.peach, '#ffd9b8', 0.07), order: 0.5,
    }));
    const nucleusPos = o.nucleus || [-0.32, 0.05, 0];
    g.nucleus = g.add(node({ geo: once('nucleus', () => geo.sphere(0.3, 28, geo.wobble(0.04, 4, 8))), mat: skin('#b9789a', '#ffc8d8', 0.55, { emissive: 0.1, noise: 0.4, noiseScale: 11 }), pos: nucleusPos }));
    g.nucleus.add(node({ geo: once('nucleolus', () => geo.sphere(0.09, 16)), mat: solid('#e09a8a', '#ffe0c8', { emissive: 0.35 }), pos: [0.06, 0.04, 0.05] }));
    const er = once('er', () => [0.39, 0.47].map((rad, k) => {
      const pts = [];
      for (let i = 0; i <= 14; i++) {
        const a = -2.2 + (i / 14) * 4.4;
        pts.push([Math.cos(a) * rad + Math.sin(i * 2.3) * 0.025, Math.sin(a) * rad, Math.sin(i * 1.7 + k) * 0.09]);
      }
      return geo.tube(pts, 0.018, 90, 8);
    }));
    er.forEach((t) => g.add(node({ geo: t, mat: skin('#e8a878', '#ffe0bc', 0.5, { emissive: 0.15 }), pos: nucleusPos })));
    const pill = once('organelle', () => geo.capsule(0.17, 0.065, 0.03));
    const spots = [[0.45, 0.5, 0.1], [0.55, -0.42, -0.15], [-0.1, -0.7, 0.15], [-0.55, 0.55, -0.25], [0.7, 0.1, -0.35], [0.12, 0.7, -0.4]];
    spots.forEach((p) => g.add(node({ geo: pill, mat: skin(COLORS.amber, COLORS.cream, 0.55, { emissive: 0.25 }), pos: p, rot: [r() * 3, r() * 3, r() * 3] })));
    g.add(bubbles({ count: 36, inner: 0.4, outer: 0.9, size: 0.055, color: '#ffe2ac', seed: seed + 1, speed: 0.4, alpha: 0.75 }));
    return g;
  }

  /* ---------- Ausschnitt einer Zellhülle mit verformbarer Delle ---------- */
  function membrane(o = {}) {
    const R = o.radius || 4.5;
    const g = node(o);
    const height = (x, z, depth) => {
      const q = x * x + z * z;
      return -0.025 * q + 0.07 * Math.sin(x * 1.7) * Math.cos(z * 1.4) * WW.smooth(0.2, 2, q) - depth * Math.exp(-q / 1.5);
    };
    const shape = (lift, depth) => (u, v) => {
      const a = u * Math.PI * 2, rad = v * R + 0.001;
      const x = Math.cos(a) * rad, z = -Math.sin(a) * rad;
      return [x, height(x, z, depth) + lift, z];
    };
    const layers = [0, -0.32].map((lift) => {
      const gm = geo.computeNormals(geo.surface(shape(lift, 0), 72, 36));
      g.add(node({ geo: gm, mat: skin('#b9745c', '#d9a68a', 0.16, { noise: 0.45, noiseScale: 2.4, rimAlpha: 0.22, rimPower: 3, spec: 0.12 }), order: lift }));
      return { gm, lift };
    });
    const r = random(9);
    const beads = [];
    for (let i = 0; i < 620; i++) {
      const a = r() * Math.PI * 2, d = Math.sqrt((i + 0.5) / 620) * R;
      beads.push([Math.cos(a) * d, Math.sin(a) * d, i % 2 ? 0 : -0.32]);
    }
    const dots = g.add(cloud(beads.length));
    let current = null;
    g.setDent = (depth) => {
      if (current !== null && Math.abs(depth - current) < 0.002) return;
      current = depth;
      for (const { gm, lift } of layers) {
        const f = shape(lift, depth);
        let k = 0;
        for (let j = 0; j <= 36; j++) for (let i = 0; i <= 72; i++) { gm.pos.set(f(i / 72, j / 36), k); k += 3; }
        geo.computeNormals(gm);
      }
      beads.forEach(([x, z, lift], i) => {
        const edge = 1 - WW.smooth(R * 0.75, R, Math.hypot(x, z));
        dots.set(i, [x, height(x, z, depth) + lift, z], 0.13, '#f2ae7c', 0.38 * edge, 'bubble');
      });
    };
    g.surfaceY = (x, z) => height(x, z, 0);
    g.setDent(0);
    return g;
  }

  /* Andockstelle (Becher), Spitze bei y = 0.5 */
  function receptor(o = {}) {
    const g = node(o);
    g.add(node({
      geo: once('receptor', () => geo.lathe([[0.001, 0], [0.1, 0], [0.055, 0.1], [0.05, 0.24], [0.13, 0.33], [0.21, 0.46], [0.2, 0.52], [0.15, 0.5], [0.09, 0.4], [0.001, 0.37]], 18)),
      mat: solid(COLORS.teal, COLORS.ice, { emissive: 0.3 }),
    }));
    return g;
  }

  /* Antikörper: Y-Form, Arme zeigen nach +y */
  function antibody(o = {}) {
    const g = node(o);
    const shape = once('antibody', () => {
      const part = (pts, rad) => ({ g: geo.tube(pts, rad, 24, 10), m: M.identity() });
      return merge([
        part([[0, -0.62, 0], [0, -0.3, 0], [0, 0, 0]], 0.1),
        part([[0, -0.05, 0], [-0.17, 0.18, 0], [-0.4, 0.46, 0]], 0.085),
        part([[0, -0.05, 0], [0.17, 0.18, 0], [0.4, 0.46, 0]], 0.085),
      ]);
    });
    g.add(node({ geo: shape, mat: solid('#a9dcef', '#ffffff', { emissive: 0.35 }) }));
    const tips = g.add(cloud(2));
    tips.set(0, [-0.4, 0.46, 0], 0.5, '#bff0ff', 0.6);
    tips.set(1, [0.4, 0.46, 0], 0.5, '#bff0ff', 0.6);
    return g;
  }

  /* ---------- Symbole für die fünf Bereiche ---------- */

  function mitochondrion(o = {}) {
    const g = node(o);
    g.add(node({
      geo: once('mitoOuter', () => geo.capsule(2.7, 1.05, 0.22)),
      mat: skin('#c98a72', '#ffd5b8', 0.16, { cut: [0, 0, 1, 0.12], rimAlpha: 0.7 }), order: 0.4,
    }));
    g.add(node({
      geo: once('mitoRim', () => geo.capsule(2.55, 0.94, 0.22)),
      mat: skin('#d99668', '#ffdcb4', 0.1, { cut: [0, 0, 1, 0.12] }), order: 0.2,
    }));
    /* Gefaltete Innenhaut: zwei Lagen mit warm leuchtender Oberkante */
    const fold = (u, v, side) => {
      const x0 = -1.9 + 3.8 * u;
      const nx = x0 / 2.35;
      const room = Math.sqrt(Math.max(0.05, 1 - Math.pow(nx, 4)));
      const wave = u * Math.PI * 2 * 4.5;
      const x = x0 - 0.15 * Math.sin(wave * 2) * room + side * 0.045;
      const y = Math.tanh(1.5 * Math.sin(wave)) * (0.72 + 0.1 * Math.sin(u * 23)) * room + side * 0.05 * Math.cos(wave);
      const z = -0.75 * room + v * (0.86 * room) + 0.09 * Math.sin(wave * 0.5 + v * 4) * v;
      return [x, y * (0.8 + 0.2 * Math.sin(v * Math.PI * 0.8)) + 0.22 * (nx * nx - 0.35), z];
    };
    [-1, 1].forEach((side) => {
      g.add(node({
        geo: once('cristae' + side, () => geo.computeNormals(geo.surface((u, v) => fold(u, v, side), 440, 12))),
        mat: skin('#d98a4a', '#ffdca8', 0.4, { emissive: 0.06, rimAlpha: 0.3, noise: 0.25 }),
      }));
    });
    g.add(node({
      geo: once('cristaeEdge', () => geo.tube(Array.from({ length: 150 }, (_, i) => fold(i / 149, 1, 0)), 0.036, 440, 10)),
      mat: solid('#e8a666', '#ffeccb', { emissive: 0.1 }),
    }));
    g.add(bubbles({ count: 30, inner: 0.1, outer: 1.5, size: 0.16, color: '#fff0cc', seed: 17, speed: 0.6 }));
    const glow = g.add(cloud(3));
    [-1, 0, 1].forEach((x, i) => glow.set(i, [x, 0, -0.5], 2.1, '#ff9c40', 0.14));
    return g;
  }

  function atom(o = {}) {
    const g = node(o);
    const ball = once('ball', () => geo.sphere(1, 24));
    sphereDirections(14).forEach((d, i) => g.add(node({ geo: ball, mat: solid(i % 2 ? COLORS.virus : COLORS.teal, COLORS.cream, { emissive: 0.25 }), pos: V.mul(d, 0.27), scale: 0.18 })));
    const core = g.add(cloud(4));
    core.set(0, [0, 0, 0], 1.7, '#ffbd70', 0.5);
    const orbit = once('orbit', () => geo.torus(1.35, 0.016));
    const tilts = [[1.2, 0, 0.2], [0.35, 0, 1.0], [-0.4, 0, -0.9]];
    const matrices = tilts.map((t) => M.compose([0, 0, 0], t, [1, 1, 1]));
    tilts.forEach((t) => g.add(node({ geo: orbit, mat: skin(COLORS.cream, '#ffffff', 0.4, { emissive: 0.4 }), rot: t })));
    g.update = (t) => matrices.forEach((m, i) => {
      const a = t * (1.1 + i * 0.25) + i * 2.1;
      core.set(i + 1, M.point(m, [Math.cos(a) * 1.35, 0, Math.sin(a) * 1.35]), 0.34, '#d8f6ff', 1, 'bubble');
    });
    g.update(1);
    return g;
  }

  function molecule(o = {}) {
    const g = node(o);
    const ball = once('ball', () => geo.sphere(1, 24));
    const bond = once('bond', () => geo.lathe([[0.075, 0], [0.075, 1]], 12));
    g.add(node({ geo: ball, mat: skin(COLORS.virus, COLORS.virusRim, 0.55, { emissive: 0.25 }), scale: 0.55 }));
    [[1, 0.6, 0.2], [-1, 0.55, 0.3], [0.1, -1, 0.5], [0, -0.1, -1]].forEach((d) => {
      const dir = V.norm(d);
      g.add(node({ geo: bond, mat: solid(COLORS.cream, '#ffffff', { emissive: 0.2 }), dir, scale: [1, 1.15, 1] }));
      g.add(node({ geo: ball, mat: skin(COLORS.teal, COLORS.ice, 0.5, { emissive: 0.2 }), pos: V.mul(dir, 1.2), scale: 0.34 }));
    });
    const glow = g.add(cloud(1));
    glow.set(0, [0, 0, 0], 2, '#ffa070', 0.35);
    return g;
  }

  function crystal(o = {}) {
    const g = node(o);
    const ico = once('crystal', () => geo.icosahedron(1.35));
    g.add(node({ geo: ico, mat: skin(COLORS.amber, COLORS.cream, 0.18, { noise: 0 }) }));
    const edges = once('crystalEdges', () => merge(ico.edges.map(([a, b]) => ({ g: geo.tube([a, b], 0.028, 8, 8), m: M.identity() }))));
    g.add(node({ geo: edges, mat: solid(COLORS.gold, '#ffffff', { emissive: 0.45 }) }));
    const corners = g.add(cloud(ico.corners.length + 1));
    ico.corners.forEach((p, i) => corners.set(i, p, 0.34, '#fff1cc', 0.95, 'bubble'));
    corners.set(ico.corners.length, [0, 0, 0], 2, '#ffb255', 0.4);
    return g;
  }

  function planet(o = {}) {
    const g = node(o);
    const tilt = g.add(node({ rot: [0.35, 0, -0.3] }));
    tilt.add(node({ geo: once('planet', () => geo.sphere(0.9, 40)), mat: mat({ color: '#dc9660', rim: '#ffd9ae', emissive: 0.08, noise: 0.45, noiseScale: 4.5, spec: 0.15 }) }));
    [[1.2, 1.5, 0.55], [1.55, 1.66, 0.28], [1.72, 1.9, 0.4]].forEach(([a, b, op], i) =>
      tilt.add(node({ geo: once('ring' + i, () => geo.ring(a, b)), mat: skin(COLORS.cream, '#ffe8c8', op, { emissive: 0.25, noise: 0 }) })));
    const moon = g.add(node({ geo: once('ball', () => geo.sphere(1, 24)), mat: solid('#9fc4d2', COLORS.ice), scale: 0.17 }));
    g.update = (t) => { moon.pos = [Math.cos(t * 0.5) * 2.1, 0.75 + Math.sin(t * 0.5) * 0.2, Math.sin(t * 0.5) * 1.2]; };
    g.update(2);
    return g;
  }

  /* Lichtstrahl von a nach b: set(a, b, wachstum 0..1, deckkraft, t) */
  function beam(color = '#ffffff', radius = 0.05) {
    const g = node();
    const core = g.add(node({
      geo: once('beam', () => geo.lathe([[0.001, 0], [1, 0], [1, 1], [0.001, 1]], 10)),
      mat: mat({ color, flat: true, opacity: 0.82, color2: '#000000' }),
    }));
    const dots = g.add(cloud(3));
    g.set = (a, b, grow = 1, alpha = 1, t = 0) => {
      const d = V.sub(b, a), len = V.len(d) * grow;
      g.visible = len > 0.01 && alpha > 0.01;
      g.alpha = alpha;
      core.pos = a.slice();
      core.basis = M.alignY(d);
      core.scale = [radius, Math.max(0.001, len), radius];
      for (let i = 0; i < 3; i++) {
        const k = (t * 0.5 + i / 3) % 1;
        dots.set(i, V.lerp(a, b, k * grow), radius * 6, color, 0.55);
      }
    };
    g.visible = false;
    return g;
  }

  /* Sonne (Radius 1) mit großem Schein */
  function sun(o = {}) {
    const g = node(o);
    g.add(node({ geo: once('ball40', () => geo.sphere(1, 40)), mat: mat({ color: '#ffc04a', color2: '#ff932e', blend: 4, flat: true, emissive: 0.1 }) }));
    const halo = g.add(cloud(2));
    halo.set(0, [0, 0, 0], 4.6, '#ffae45', 0.7);
    halo.set(1, [0, 0, 0], 8, '#ff8a30', 0.25);
    return g;
  }

  /* Mond (Radius 1). light(richtung) setzt die Richtung zur Sonne. */
  function moon(o = {}) {
    const g = node(o);
    const shape = once('moon', () => {
      const r = random(61);
      const craters = Array.from({ length: 38 }, () => ({ d: V.norm([r() - 0.5, r() - 0.5, r() - 0.5]), s: 0.07 + r() * r() * 0.28 }));
      return geo.sphere(1, 64, (d) => craters.reduce((f, c) => {
        const q = V.len(V.sub(d, c.d)) / c.s;
        return q > 1.5 ? f : f + c.s * 0.09 * (Math.exp(-Math.pow((q - 1) * 4, 2)) - 0.7 * WW.smooth(1, 0.3, q));
      }, 1));
    });
    const m = mat({ color: '#e6dac8', color2: '#a39a94', blend: 1.9, rim: '#4a4034', noise: 0.22, noiseScale: 7, spec: 0, sun: o.sunDir || [-1, 0, 0] });
    g.add(node({ geo: shape, mat: m }));
    g.light = (dir) => { m.sun = dir; };
    return g;
  }

  /* Erde (Radius 1) */
  function earth(o = {}) {
    const g = node(o);
    const m = mat({ color: '#2f78b8', color2: '#6fae6a', blend: 2.4, rim: '#5aa8e8', noise: 0.1, spec: 0.2, sun: o.sunDir || [-1, 0, 0] });
    g.globe = g.add(node({ geo: once('ball40', () => geo.sphere(1, 40)), mat: m }));
    g.add(node({ geo: once('ball40', () => geo.sphere(1, 40)), mat: skin('#6fb8e8', '#bfe6ff', 0.02, { noise: 0, rimAlpha: 0.35 }), scale: 1.08 }));
    return g;
  }

  /* Wassermolekül H2O: ein Sauerstoff, zwei Wasserstoff (Winkel 104,5°) */
  function water(o = {}) {
    const g = node(o);
    const ball = once('ball16', () => geo.sphere(1, 16));
    const h = once('waterH', () => merge([-1, 1].map((s) => {
      const a = s * 52.25 * Math.PI / 180;
      return { g: ball, m: M.compose([Math.sin(a) * 1.15, -Math.cos(a) * 1.15, 0], [0, 0, 0], [0.62, 0.62, 0.62]) };
    })));
    g.add(node({ geo: ball, mat: once('matO', () => solid('#e5685c', '#ffc7ae', { emissive: 0.18 })) }));
    g.add(node({ geo: h, mat: once('matH', () => solid('#bfe6f4', '#ffffff', { emissive: 0.15 })) }));
    return g;
  }

  WW.models = { beam, sun, moon, earth, water, merge, virus, cell, membrane, receptor, antibody, mitochondrion, atom, molecule, crystal, planet, coil, skin, solid, once, COLORS };
})(window.WW);
