/* Unterthema: Physik › Licht › Farben */
(function (WW) {
  'use strict';
  const { models, bubbles, cloud, node, geo, mat, smooth, mix, random, V } = WW;
  const { skin, solid, once, beam } = models;

  const SPECTRUM = [
    ['Rot', '#ff4438'], ['Orange', '#ff9a2e'], ['Gelb', '#ffe94a'],
    ['Grün', '#4ee36a'], ['Blau', '#3f8cff'], ['Violett', '#a45cff'],
  ];
  const glints = (scene, o) => scene.add(bubbles({ count: 20, inner: 4, outer: 7, size: 0.18, seed: 21, alpha: 0.6, ...o }));

  /* ---------- Modelle ---------- */
  function apple(o = {}) {
    const g = node(o);
    const shape = once('apple', () => geo.sphere(1, 44, (d) => 1 - 0.3 * Math.exp(-(1 - d[1]) * 14) - 0.16 * Math.exp(-(1 + d[1]) * 16) + 0.04 * d[1]));
    g.skin = mat({ color: '#c01c1e', color2: '#d8431f', blend: 1.6, rim: '#d8584a', emissive: 0.04, noise: 0.14, noiseScale: 9, spec: 0.4 });
    g.stemMat = solid('#8a5a32', '#e0b080');
    g.leafMat = solid('#5fae4a', '#d0ffa8', { emissive: 0.15 });
    g.add(node({ geo: shape, mat: g.skin }));
    g.add(node({ geo: once('stem', () => geo.tube([[0, 0.65, 0], [0.04, 0.95, 0], [0.18, 1.22, 0]], 0.055, 20, 8)), mat: g.stemMat }));
    g.add(node({ geo: once('ball40', () => geo.sphere(1, 40)), mat: g.leafMat, pos: [0.46, 1.05, 0], rot: [0.5, 0, 0.35], scale: [0.36, 0.05, 0.19] }));
    /* Helligkeit 0..1 (im Dunkeln sieht man keine Farben) */
    const originals = [g.skin, g.stemMat, g.leafMat].map((m) => ({ m, c: m.color, c2: m.color2, r: m.rim, s: m.spec }));
    g.shine = (k) => originals.forEach(({ m, c, c2, r, s }) => {
      m.color = V.mul(c, k); m.color2 = V.mul(c2, k); m.rim = V.mul(r, k * k); m.spec = s * k;
    });
    return g;
  }

  function lamp(o = {}) {
    const g = node(o);
    const m = mat({ color: '#fff0cf', flat: true, emissive: 0.1 });
    g.add(node({ geo: once('ball40', () => geo.sphere(1, 40)), mat: m, scale: 0.42 }));
    const halo = g.add(cloud(1));
    g.shine = (k) => {
      m.color = V.lerp([0.2, 0.22, 0.24], [1, 0.94, 0.8], k);
      halo.set(0, [0, 0, 0], 3.4, '#ffe2a8', 0.75 * k);
    };
    g.shine(1);
    return g;
  }

  /* Auge, blickt nach links (-x). open: aufgeschnitten, damit man hineinsieht. */
  function eye(open, o = {}) {
    const g = node(o);
    const ball = once('ball40', () => geo.sphere(1, 40));
    g.add(node({
      geo: ball, scale: 1.4, order: 0.6,
      mat: open ? skin('#e8d6cc', '#ffe6d8', 0.13, { cut: [0, 0, 1, 0.05], rimAlpha: 0.65 }) : mat({ color: '#bdb6b2', rim: '#c89a80', noise: 0.08, spec: 0.4 }),
    }));
    g.add(node({ geo: once('iris', () => geo.torus(0.4, 0.14, 64, 16)), mat: solid('#3f9fae', '#bff4ff', { emissive: 0.25 }), pos: [-1.31, 0, 0], rot: [0, 0, Math.PI / 2] }));
    g.add(node({ geo: ball, mat: skin('#cfeeff', '#ffffff', 0.06, { noise: 0 }), pos: [-1.18, 0, 0], scale: [0.42, 0.66, 0.66], order: 0.8 }));
    if (!open) {
      g.add(node({ geo: ball, mat: mat({ color: '#0c1418', spec: 0.8 }), pos: [-1.3, 0, 0], scale: [0.13, 0.28, 0.28] }));
      return g;
    }
    g.add(node({ geo: ball, mat: skin('#bfe8f6', '#ffffff', 0.35, { noise: 0, emissive: 0.15 }), pos: [-0.85, 0, 0], scale: [0.24, 0.55, 0.55], order: 0.1 }));
    /* Netzhaut: hintere Innenseite */
    g.add(node({
      geo: once('retina', () => geo.computeNormals(geo.surface((u, v) => {
        const a = u * Math.PI * 2, b = v * 1.15;
        return [Math.cos(b) * 1.31, Math.sin(b) * Math.cos(a) * 1.31, Math.sin(b) * Math.sin(a) * 1.31];
      }, 56, 20))),
      mat: skin('#e0785c', '#ffc8a8', 0.45, { cut: [0, 0, 1, 0.05], emissive: 0.15, noise: 0.35, noiseScale: 5 }), order: -0.5,
    }));
    g.add(node({ geo: once('nerve', () => geo.tube([[1.3, -0.2, -0.1], [1.9, -0.45, -0.15], [2.5, -0.95, -0.2], [3.0, -1.55, -0.2]], 0.17, 40, 12)), mat: skin('#e8b070', '#ffe2b0', 0.65, { emissive: 0.2 }) }));
    return g;
  }

  /* ---------- 1. Ohne Licht keine Farben ---------- */
  function dunkel(scene) {
    const a = scene.add(apple({ pos: [0.7, -0.5, 0], scale: 1.35 }));
    const l = scene.add(lamp({ pos: [-2.3, 1.5, 0.4] }));
    const rays = [[0.1, 0.55, 0.9], [-0.55, 0.0, 1.0], [-0.4, -0.9, 0.9]].map((p) => ({ b: scene.add(beam('#fff1d0', 0.04)), p }));
    glints(scene);
    const state = scene.label('Licht aus', l, [0, 0.5, 0]);
    scene.label('Apfel', a, [0.55, 0.6, 0.6]);
    return (t) => {
      const q = t % 10;
      const on = smooth(3, 3.8, q) * (1 - smooth(9.3, 10, q));
      l.shine(on);
      a.shine(mix(0.07, 1, on));
      a.rot[1] = Math.sin(t * 0.4) * 0.4;
      rays.forEach(({ b, p }) => b.set(l.pos, p, smooth(3, 4, q), on * 0.8, t));
      state.setText(on > 0.5 ? 'Licht an!' : 'Licht aus');
    };
  }

  /* ---------- 2. Weißes Licht ist eine Mischung ---------- */
  function prisma(scene) {
    const glass = once('prism', () => geo.prism(1.5, 1.1));
    const p = scene.add(node({ geo: glass, mat: skin('#a9d6e6', '#ffffff', 0.12, { noise: 0 }), order: 0.5 }));
    glass.edges.forEach(([a, b]) => {
      const e = scene.add(beam('#7fa4b4', 0.02));
      e.set(a, b);
      e.children[1].visible = false;
    });
    const white = scene.add(beam('#fff4e0', 0.09));
    const inside = scene.add(beam('#fff4e0', 0.09));
    const rays = SPECTRUM.map(([, c]) => scene.add(beam(c, 0.065)));
    glints(scene);
    scene.label('Weißes Licht', [-2.7, -0.75, 0]);
    scene.label('Glasprisma', p, [0, 1.5, 0.4]);
    const red = scene.label('Rot', [3.1, -0.12, 0]);
    const violet = scene.label('Violett', [2.5, -1.75, 0]);
    return (t) => {
      const q = t % 11;
      const fade = 1 - smooth(10.3, 11, q);
      white.set([-4, -1.1, 0], [-0.65, 0, 0], smooth(0.3, 2.2, q), fade, t);
      inside.set([-0.65, 0, 0], [0.65, 0, 0], smooth(2.2, 2.8, q), fade * 0.6, t);
      const out = smooth(2.8, 5, q);
      rays.forEach((r, i) => r.set([0.65, 0.04 - i * 0.02, 0], [3.7, -0.15 - i * 0.37, 0], out, fade, t));
      red.visible = violet.visible = out > 0.9;
    };
  }

  /* ---------- 3. Regenbogen ---------- */
  function regenbogen(scene) {
    const arcs = SPECTRUM.map(([, c], i) => {
      const r = 3.1 - i * 0.2;
      const points = Array.from({ length: 41 }, (_, k) => {
        const a = (k / 40) * Math.PI;
        return [-Math.cos(a) * r, Math.sin(a) * r - 1.5, 0];
      });
      return scene.add(node({ geo: once('arc' + i, () => geo.tube(points, 0.095, 120, 10)), mat: mat({ color: c, flat: true, opacity: 0.8, emissive: -0.12 }) }));
    });
    const total = 150;
    const rain = scene.add(cloud(total));
    const r = random(71);
    const drops = Array.from({ length: total }, () => ({ x: (r() - 0.5) * 9, y: r() * 6, z: (r() - 0.5) * 3, s: 0.07 + r() * 0.12, v: 0.7 + r() * 0.8 }));
    scene.label('Regentropfen', [-2.6, 2.1, 0]);
    const outer = scene.label('Rot ist außen', arcs[0], [1.55, 1.18, 0]);
    const inner = scene.label('Violett ist innen', [0, 0.6, 0]);
    return (t) => {
      const q = t % 12;
      drops.forEach((d, i) => {
        const y = 3.5 - ((d.y + t * d.v) % 6);
        rain.set(i, [d.x, y, d.z], d.s, '#d6f1ff', 0.75, 'bubble');
      });
      arcs.forEach((a, i) => { a.alpha = smooth(0.8 + i * 0.5, 2 + i * 0.5, q) * (1 - smooth(11.2, 12, q)); });
      outer.visible = q > 2;
      inner.visible = q > 4.5;
    };
  }

  /* ---------- 4. Warum ist der Apfel rot? ---------- */
  function roterApfel(scene) {
    const l = scene.add(lamp({ pos: [-3.1, 1.7, 0] }));
    const a = scene.add(apple({ pos: [-0.2, -0.8, 0], scale: 1.15 }));
    const e = scene.add(eye(false, { pos: [2.8, 1.15, 0], scale: 0.6, rot: [0, 0, 0.45] }));
    const incoming = SPECTRUM.map(([, c], i) => ({
      b: scene.add(beam(c, 0.04)),
      from: [-2.85 + i * 0.1, 1.55 - i * 0.08, 0.1],
      to: [-1.15 + i * 0.2, -0.15 + i * 0.07 + Math.sin(i * 1.1) * 0.08, 0.75],
    }));
    const back = [0, 1, 2].map(() => scene.add(beam('#ff4438', 0.055)));
    const swallow = scene.add(cloud(6));
    glints(scene);
    scene.label('Lampe', l, [0, 0.5, 0]);
    const red = scene.label('Nur Rot prallt ab', [0.95, 0.35, 0.8]);
    scene.label('Dein Auge', e, [0, 1.45, 0]);
    return (t) => {
      const q = t % 11;
      const fade = 1 - smooth(10.3, 11, q);
      const down = smooth(0.4, 3, q);
      incoming.forEach(({ b, from, to }, i) => {
        b.set(from, to, down, fade, t);
        const gulp = i === 0 ? 0 : smooth(2.8, 3.2, q) * (1 - smooth(3.4, 4.6, q));
        swallow.set(i, to, 0.3 + gulp * 0.6, SPECTRUM[i][1], gulp);
      });
      const up = smooth(3.3, 5.5, q);
      back.forEach((b, i) => b.set([-0.1 + i * 0.22, 0.0 - i * 0.2, 0.8], [2.05, 0.9 - i * 0.14, 0.2], up, fade, t));
      red.visible = up > 0.6;
      a.rot[1] = 0;
    };
  }

  /* ---------- 5. Weiß und Schwarz ---------- */
  function weissSchwarz(scene) {
    const ball = once('ball40', () => geo.sphere(1, 40));
    const dark = mat({ color: '#141a1e', rim: '#4a5a66', spec: 0.35, rimPower: 3 });
    const white = scene.add(node({ geo: ball, mat: mat({ color: '#f2eee8', rim: '#ffffff', emissive: 0.06, spec: 0.5 }), pos: [-1.8, -0.7, 0], scale: 1.05 }));
    const black = scene.add(node({ geo: ball, mat: dark, pos: [1.8, -0.7, 0], scale: 1.05 }));
    const sets = [white, black].map((target) => SPECTRUM.map(([, c], i) => {
      const x = target.pos[0] + (i - 2.5) * 0.25;
      return { b: scene.add(beam(c, 0.032)), r: scene.add(beam(c, 0.032)), from: [x * 0.45 + (i - 2.5) * 0.12, 2.7, 0], hit: [x, 0.26 - Math.pow(i - 2.5, 2) * 0.03, 0.2], c, i };
    }));
    const warm = scene.add(cloud(1));
    glints(scene);
    const wl = scene.label('Weiß', white, [0, -0.35, 1]);
    const bl = scene.label('Schwarz', black, [0, -0.35, 1]);
    return (t) => {
      const q = t % 10;
      const fade = 1 - smooth(9.3, 10, q);
      sets.forEach((rays, side) => rays.forEach(({ b, r, from, hit, i }) => {
        b.set(from, hit, smooth(0.4, 2.8, q), fade, t);
        const a = Math.PI * (0.97 - i * 0.075);
        const to = [-1.8 + Math.cos(a) * 2.5, -0.1 + Math.sin(a) * 1.35, 0.3];
        r.set(hit, to, side === 0 ? smooth(2.9, 4.6, q) : 0, fade, t);
      }));
      const heat = smooth(3.2, 6, q) * fade;
      warm.set(0, [1.8, -0.7, 0], 3.6, '#ff6a30', heat * (0.3 + 0.05 * Math.sin(t * 5)));
      wl.setText(q > 3.5 ? 'Weiß: wirft alles zurück' : 'Weiß');
      bl.setText(q > 3.5 ? 'Schwarz: schluckt alles' : 'Schwarz');
    };
  }

  /* ---------- 6. Das Auge ---------- */
  function auge(scene) {
    const e = scene.add(eye(true, { pos: [0.5, 0, 0] }));
    const a = scene.add(apple({ pos: [-3.4, -0.1, 0], scale: 0.62 }));
    const picture = scene.add(apple({ pos: [1.68, 0, -0.05], scale: 0.3, rot: [0, 0, Math.PI] }));
    const top = [scene.add(beam('#ffd27a', 0.025)), scene.add(beam('#ffd27a', 0.025))];
    const bottom = [scene.add(beam('#9fe6ff', 0.025)), scene.add(beam('#9fe6ff', 0.025))];
    glints(scene);
    scene.label('Pupille', e, [-1.35, 0.32, 0]);
    scene.label('Linse', e, [-0.85, -0.5, 0.1]);
    scene.label('Netzhaut', e, [0.8, 1.02, 0]);
    scene.label('Zum Gehirn', e, [2.5, -0.95, -0.2]);
    const pl = scene.label('Bild steht Kopf', picture, [0, -1.1, 0]);
    return (t) => {
      const q = t % 11;
      const fade = 1 - smooth(10.3, 11, q);
      const a1 = smooth(0.5, 2.5, q), a2 = smooth(2.5, 3.8, q);
      const pupil = [-0.82, 0, 0.05];
      top[0].set([-3.35, 0.45, 0], pupil, a1, fade, t);
      top[1].set(pupil, [1.7, -0.32, 0], a2, fade, t);
      bottom[0].set([-3.4, -0.65, 0], pupil, a1, fade, t);
      bottom[1].set(pupil, [1.7, 0.29, 0], a2, fade, t);
      picture.alpha = smooth(3.5, 4.5, q) * fade;
      pl.visible = q > 4.5;
      a.rot[1] = 0;
    };
  }

  /* ---------- 7. Zapfen und Stäbchen ---------- */
  function zapfen(scene) {
    const height = (x, z) => -1.5 - 0.05 * (x * x + z * z);
    scene.add(node({
      geo: once('floor', () => geo.computeNormals(geo.surface((u, v) => {
        const a = u * Math.PI * 2, d = v * 3.7 + 0.001;
        const x = Math.cos(a) * d, z = -Math.sin(a) * d * 0.7;
        return [x, height(x, z), z];
      }, 64, 14))),
      mat: skin('#c9705a', '#ffb898', 0.45, { noise: 0.4, noiseScale: 3 }),
    }));
    const cone = once('cone', () => geo.lathe([[0.001, 0], [0.09, 0], [0.1, 0.4], [0.2, 0.62], [0.19, 0.85], [0.11, 1.15], [0.04, 1.42], [0.001, 1.46]], 14));
    const rod = once('rod', () => geo.lathe([[0.001, 0], [0.05, 0], [0.055, 0.6], [0.1, 0.75], [0.1, 1.65], [0.07, 1.72], [0.001, 1.74]], 10));
    const kinds = ['#ff5a4a', '#52e070', '#4f8cff'].map((c) => solid(c, '#ffffff', { emissive: 0.05 }));
    const rodMat = solid('#b9c4cc', '#ffffff', { emissive: 0.05 });
    const r = random(83);
    const cells = [];
    for (let ix = 0; ix < 9; ix++) {
      for (let iz = 0; iz < 4; iz++) {
        const x = -2.9 + ix * 0.72 + (iz % 2) * 0.36 + (r() - 0.5) * 0.15;
        const z = -1.5 + iz * 0.95 + (r() - 0.5) * 0.2;
        const kind = (ix + iz * 2) % 4;
        scene.add(node({ geo: kind === 3 ? rod : cone, mat: kind === 3 ? rodMat : kinds[kind], pos: [x, height(x, z), z], scale: 0.85 + r() * 0.2 }));
        cells.push({ x, z, kind });
      }
    }
    const glow = scene.add(cloud(cells.length));
    const total = 60;
    const rain = scene.add(cloud(total));
    const drops = Array.from({ length: total }, () => ({ x: (r() - 0.5) * 6, z: (r() - 0.5) * 3, p: r() }));
    const pick = (k) => cells.filter((c) => c.kind === k).sort((a, b) => b.z - a.z || a.x - b.x);
    scene.label('Zapfen', [pick(0)[1].x, height(0, 1) + 1.35, pick(0)[1].z]);
    scene.label('Stäbchen', [pick(3)[2].x, height(0, 1) + 1.55, pick(3)[2].z]);
    const light = scene.label('Rotes Licht', [0, 2.1, 0]);
    const phases = [['Rotes Licht', '#ff5a4a'], ['Grünes Licht', '#52e070'], ['Blaues Licht', '#4f8cff']];
    return (t) => {
      const q = t % 12;
      const k = Math.floor(q / 4), part = q % 4;
      const on = smooth(0.9, 1.7, part) * (1 - smooth(3.4, 4, part));
      kinds.forEach((m, i) => { m.emissive = i === k ? 0.05 + on * 0.75 : 0.02; });
      cells.forEach((c, i) => glow.set(i, [c.x, height(c.x, c.z) + 0.85, c.z], 1.5, phases[k][1], c.kind === k ? on * 0.55 : 0));
      drops.forEach((d, i) => {
        const f = (d.p + t * 0.45) % 1;
        rain.set(i, [d.x, 2.4 - f * 2.8, d.z], 0.16, phases[k][1], Math.sin(f * Math.PI) * smooth(0, 0.5, part) * (1 - smooth(3.4, 4, part)), 'bubble');
      });
      light.setText(phases[k][0]);
    };
  }

  /* ---------- 8. Das Gehirn mischt ---------- */
  function mischen(scene) {
    const disc = once('disc', () => geo.lathe([[0.001, 0], [1, 0]], 96));
    scene.add(node({ geo: disc, mat: mat({ color: '#03070a', flat: true, opacity: 0.82 }), pos: [0, 0, -0.1], rot: [Math.PI / 2, 0, 0], scale: 3, order: -1 }));
    scene.add(node({ geo: once('rimRing', () => geo.torus(3, 0.04)), mat: solid('#e8b078', '#ffe8c8', { emissive: 0.3 }), pos: [0, 0, -0.1], rot: [Math.PI / 2, 0, 0] }));
    const angles = [150, 30, 270].map((d) => d * Math.PI / 180);
    const lights = [[0.85, 0.03, 0.02], [0.02, 0.72, 0.04], [0.04, 0.1, 0.9]].map((c, i) =>
      scene.add(node({ geo: disc, mat: mat({ color: c, flat: true, add: true, opacity: 1 }), rot: [Math.PI / 2, 0, 0], scale: 1.35, pos: [0, 0, i * 0.01] })));
    glints(scene);
    const names = ['Rot', 'Grün', 'Blau'].map((n, i) => scene.label(n, lights[i], [0, 0, 0]));
    const mixes = [['Gelb', 90], ['Pink', 210], ['Türkis', 330]].map(([n, d]) => {
      const a = d * Math.PI / 180;
      return scene.label(n, [Math.cos(a) * 1.05, Math.sin(a) * 1.05, 0.1]);
    });
    const white = scene.label('Weiß', [0, 0, 0.1]);
    return (t) => {
      const q = t % 12;
      const join = smooth(1.5, 5, q) * (1 - smooth(10.5, 12, q));
      const d = mix(1.65, 0.8, join);
      lights.forEach((l, i) => {
        l.pos = [Math.cos(angles[i]) * d, Math.sin(angles[i]) * d, i * 0.01];
        const out = mix(0, 0.55, join);
        names[i].offset = [Math.cos(angles[i]) * out, 0, -Math.sin(angles[i]) * out];
      });
      mixes.forEach((m) => { m.visible = join > 0.95; });
      white.visible = join > 0.95;
    };
  }

  WW.addLesson({
    section: 'physik',
    topic: 'licht',
    id: 'farben',
    title: 'Farben',
    summary: 'Wie Farben entstehen und warum wir sie sehen',
    view: { radius: 2 },
    art: (scene) => {
      const g = scene.add(node());
      SPECTRUM.forEach(([, c], i) => {
        const a = (i / SPECTRUM.length) * Math.PI * 2;
        g.add(node({ geo: once('ball40', () => geo.sphere(1, 40)), mat: skin(c, '#ffffff', 0.7, { emissive: 0.25, noise: 0 }), pos: [Math.cos(a) * 1.15, Math.sin(a) * 1.15, 0], scale: 0.48 }));
      });
      const core = g.add(cloud(1));
      core.set(0, [0, 0, 0], 1.7, '#fff4e0', 0.8, 'bubble');
      return (t) => { g.rot[2] = t * 0.15; };
    },
    steps: [
      {
        title: 'Ohne Licht keine Farben',
        text: '<p>Im dunklen Zimmer siehst du keine Farben. Erst wenn <b>Licht</b> auf einen Gegenstand fällt, kannst du ihn sehen.</p><p>Licht kommt zum Beispiel von der <b>Sonne</b> oder von einer <b>Lampe</b>.</p>',
        fact: 'Licht ist unglaublich schnell: Von der Sonne bis zur Erde braucht es nur etwa 8 Minuten.',
        scene: dunkel, view: { radius: 2.6, pitch: 0.1 },
      },
      {
        title: 'Weißes Licht ist bunt',
        text: '<p>Sonnenlicht sieht weiß aus. In Wirklichkeit ist es eine <b>Mischung aus vielen Farben</b>.</p><p>Ein <b>Prisma</b> aus Glas knickt jede Farbe ein bisschen anders ab. So werden die Farben getrennt.</p>',
        fact: 'Der Forscher Isaac Newton hat das vor mehr als 300 Jahren mit solchen Prismen untersucht.',
        scene: prisma, view: { radius: 2.6, pitch: 0.08, target: [0, -0.3, 0] },
      },
      {
        title: 'Der Regenbogen',
        text: '<p>Regentropfen wirken wie viele winzige Prismen. Sie trennen das Sonnenlicht in seine Farben.</p><p>Einen <b>Regenbogen</b> siehst du, wenn es vor dir regnet und die <b>Sonne hinter dir</b> scheint.</p>',
        fact: 'Die Reihenfolge ist immer gleich: Rot, Orange, Gelb, Grün, Blau, Violett – von außen nach innen.',
        scene: regenbogen, view: { radius: 2.8, pitch: 0.05 },
      },
      {
        title: 'Warum ist der Apfel rot?',
        text: '<p>Das Licht mit allen Farben trifft auf den Apfel.</p><p>Die Schale <b>schluckt</b> die meisten Farben. Vor allem das <b>rote Licht prallt ab</b> und fliegt in dein Auge. Darum sieht der Apfel rot aus.</p>',
        fact: 'Ein grünes Blatt wirft vor allem grünes Licht zurück. Die anderen Farben nutzt die Pflanze zum großen Teil zum Wachsen.',
        scene: roterApfel, view: { radius: 2.8, pitch: 0.1, target: [0, 0.5, 0] },
      },
      {
        title: 'Weiß und Schwarz',
        text: '<p>Etwas <b>Weißes</b> wirft fast alle Farben zurück. Zusammen sehen sie weiß aus.</p><p>Etwas <b>Schwarzes</b> schluckt fast alles Licht. Zu deinem Auge kommt kaum etwas zurück.</p>',
        fact: 'Das geschluckte Licht wird zu Wärme. Deshalb wird dir in einem schwarzen T-Shirt in der Sonne schneller heiß.',
        scene: weissSchwarz, view: { radius: 2.7, pitch: 0.08, target: [0, 0.3, 0] },
      },
      {
        title: 'Das Licht kommt ins Auge',
        text: '<p>Das Licht schlüpft durch die <b>Pupille</b>, das schwarze Loch in der Mitte deines Auges.</p><p>Die <b>Linse</b> bündelt es. Hinten auf der <b>Netzhaut</b> entsteht ein kleines Bild – und das steht auf dem Kopf!</p>',
        fact: 'Dein Gehirn ist daran gewöhnt. Du siehst alles richtig herum.',
        scene: auge, view: { radius: 3, pitch: 0.05, target: [-0.35, 0, 0] },
      },
      {
        title: 'Zapfen und Stäbchen',
        text: '<p>Auf der Netzhaut sitzen Millionen winziger Sinneszellen.</p><p>Die <b>Zapfen</b> erkennen Farben. Es gibt drei Sorten: für <b>Rot</b>, <b>Grün</b> und <b>Blau</b>.</p><p>Die <b>Stäbchen</b> helfen dir, bei wenig Licht zu sehen, aber nur hell und dunkel.</p>',
        fact: 'Darum sehen in der Nacht alle Dinge fast grau aus. Die Zellen sind hier bunt gemalt, damit du die Sorten unterscheiden kannst.',
        scene: zapfen, view: { radius: 2.7, pitch: 0.32, target: [0, 0.1, 0] },
      },
      {
        title: 'Dein Gehirn mischt die Farben',
        text: '<p>Die Zapfen schicken Nachrichten an dein <b>Gehirn</b>. Es setzt daraus alle Farben zusammen.</p><p>Melden sich die roten und die grünen Zapfen zugleich, siehst du <b>Gelb</b>. Melden sich alle drei kräftig, siehst du <b>Weiß</b>.</p>',
        fact: 'Bildschirme mischen genauso: nur mit roten, grünen und blauen Lichtpunkten. Beim Malen mit dem Farbkasten ist das Mischen anders.',
        scene: mischen, view: { radius: 3.2, pitch: 0 },
      },
    ],
  });
})(window.WW);
