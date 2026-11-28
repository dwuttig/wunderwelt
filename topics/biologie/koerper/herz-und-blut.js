/* Unterthema: Biologie › Der menschliche Körper › Herz und Blut
   Seiten wie beim Menschen gegenüber: Die rechte Herzhälfte ist links im Bild. */
(function (WW) {
  'use strict';
  const { models, kit, geo, node, cloud, bubbles, random, V, smooth, mix, clamp } = WW;
  const { skin, solid, once } = models;

  const glints = (scene) => scene.add(bubbles({ count: 20, inner: 4.2, outer: 7, size: 0.18, seed: 211, alpha: 0.55 }));

  const RED = '#ff5a50', BLUE = '#6a90ff', DARK = '#a8202c';

  /* ---------- 1. Das Herz als Pumpe ---------- */
  function fist(parent, pos) {
    const g = parent.add(node({ pos }));
    const m = skin('#e0a07c', '#ffe0c4', 0.78, { rimAlpha: 0.2, emissive: 0.04 });
    kit.ball(g, m, [0, -0.1, -0.15], [0.82, 0.72, 0.55]);
    for (let i = 0; i < 4; i++) {
      const x = -0.54 + i * 0.36, top = 0.62 - Math.abs(i - 1.3) * 0.07;
      kit.tube(g, [[x, 0.15, -0.25], [x, top, 0.05], [x, top - 0.18, 0.46], [x, -0.12, 0.45]], 0.19, m);
    }
    kit.tube(g, [[-0.65, -0.45, 0], [-0.55, -0.35, 0.5], [-0.1, -0.28, 0.68], [0.28, -0.25, 0.66]], 0.2, m);
    kit.tube(g, [[0, -0.5, -0.15], [0, -1.1, -0.2], [0, -1.75, -0.25]], 0.48, m);
    return g;
  }

  function pumpe(scene) {
    const f = fist(scene, [-1.55, -0.1, 0]);
    const heart = scene.add(models.bioHeart({ pos: [1.25, -0.1, 0], scale: 0.82 }));
    const wave = [0, 1].map(() => scene.add(node({
      geo: once('bio-wave', () => geo.torus(1, 0.012, 80, 6)),
      mat: skin('#ff9c88', '#ffe0d0', 0.5, { emissive: 0.3 }), pos: [1.25, -0.1, -0.5], rot: [Math.PI / 2, 0, 0],
    })));
    glints(scene);
    scene.label('Deine Faust', f, [0, 0.75, 0.2]);
    scene.label('Dein Herz', heart, [0.5, 1.5, 0]);
    const l = scene.label('… poch', [1.25, -1.75, 0.3]);
    return (t) => {
      const phase = t / 0.7;
      const b = models.bioBeat(phase);
      heart.beat(b.a, b.v);
      wave.forEach((w, i) => {
        const p = (phase - 0.3 - i * 0.18 + 2) % 1;
        w.setScale(1.1 + p * 0.55);
        w.alpha = (1 - p) * 0.8;
      });
      f.rot[1] = Math.sin(t * 0.4) * 0.25;
      l.setText(Math.floor(phase) % 2 ? 'Poch …' : '… poch');
    };
  }

  /* ---------- 2. Vier Räume ---------- */
  const RIGHT_IN = [[-0.78, 1.85, -0.1], [-0.74, 1.15, 0], [-0.56, 0.45, 0.1], [-0.45, -0.1, 0.15], [-0.28, -0.62, 0.15]];
  const RIGHT_LOW = [[-1.05, -1.45, -0.3], [-1.02, -0.6, -0.3], [-0.74, 0.22, -0.05], [-0.56, 0.45, 0.1]];
  const RIGHT_OUT = [[-0.28, -0.62, 0.15], [-0.35, -0.1, 0.35], [-0.1, 0.65, 0.5], [0.2, 1.25, 0.35], [0.95, 1.38, 0.1]];
  const LEFT_IN = [[1.8, 0.9, -0.1], [1.1, 0.68, 0], [0.55, 0.5, 0.1], [0.45, -0.05, 0.15], [0.6, -0.65, 0.15]];
  const LEFT_OUT = [[0.6, -0.65, 0.15], [0.3, -0.15, -0.05], [0, 0.8, -0.15], [0.06, 1.65, -0.2], [0.65, 1.82, -0.35], [0.95, 1.25, -0.65], [0.95, 0.4, -0.8]];

  function raeume(scene) {
    const heart = scene.add(models.bioHeart({ open: true }));
    const dots = (path, color, count) => kit.flow(scene, path, { count, size: 0.2, color, speed: 0.3, spread: 0.12 });
    const streams = [
      dots(RIGHT_IN, BLUE, 16), dots(RIGHT_LOW, BLUE, 9), dots(RIGHT_OUT, BLUE, 15),
      dots(LEFT_IN, RED, 16), dots(LEFT_OUT, RED, 20),
    ];
    glints(scene);
    scene.label('Rechter Vorhof', [-1.35, 0.5, 0.2]);
    scene.label('Linker Vorhof', [1.35, 0.62, 0.2]);
    scene.label('Rechte Kammer', [-1.05, -0.95, 0.4]);
    scene.label('Linke Kammer', [1.15, -0.8, 0.4]);
    scene.label('Zeitlupe', [0, -1.9, 0]);
    return (t) => {
      const P = 2.4;
      const b = models.bioBeat(t / P);
      heart.beat(b.a, b.v);
      /* Das Blut strömt ruckweise im Takt */
      const step = t - Math.sin(t / P * Math.PI * 2) * P * 0.11;
      streams.forEach((s) => s(step));
    };
  }

  /* ---------- 3. Zur Lunge ---------- */
  function lunge(scene) {
    const heart = scene.add(models.bioHeart({ pos: [0, -0.85, 0.3], scale: 0.55, vessels: false }));
    const lobe = once('bio-lung', () => geo.sphere(1, 32, geo.wobble(0.05, 3.5, 4)));
    const pink = skin('#d87888', '#ffc0c0', 0.1, { rimAlpha: 0.45 });
    const lungs = [-1, 1].map((s) => scene.add(node({ geo: lobe, mat: pink, pos: [s * 1.6, 0.15, 0], scale: [0.95, 1.6, 0.7], rot: [0, 0, s * 0.13], order: 0.4 })));
    kit.tube(scene, [[0, 2.35, 0], [0, 1.65, 0], [0, 1.15, 0]], 0.17, '#b8d4dc', 'glass');
    const air = [];
    const blood = [];
    [-1, 1].forEach((s) => {
      const wind = [[0, 2.4, 0], [0, 1.25, 0], [s * 0.75, 0.75, 0], [s * 1.5, 0.45, 0], [s * 1.95, 0.75, 0]];
      kit.tube(scene, wind.slice(1), 0.07, '#b8d4dc', 'glass');
      kit.tube(scene, [[s * 0.9, 0.67, 0], [s * 1.35, 1.05, 0]], 0.05, '#b8d4dc', 'glass');
      const go = [[0, -0.7, 0.3], [s * 0.35, -0.15, 0.35], [s * 1.1, -0.15, 0.35], [s * 1.9, -0.35, 0.3], [s * 2.15, 0.35, 0.3]];
      const back = [[s * 2.15, 0.35, 0.3], [s * 1.85, 0.05, 0.4], [s * 1.2, -0.65, 0.4], [s * 0.6, -0.8, 0.45], [s * 0.15, -0.75, 0.45]];
      kit.tube(scene, go, 0.075, '#4a66b8', 'glass');
      kit.tube(scene, back, 0.075, '#d63a42', 'glass');
      blood.push(kit.flow(scene, go, { count: 13, size: 0.21, color: BLUE, speed: 0.22, spread: 0.07 }));
      blood.push(kit.flow(scene, back, { count: 13, size: 0.21, color: RED, speed: 0.22, spread: 0.07 }));
      air.push(kit.flow(scene, wind, { count: 11, size: 0.17, color: '#e8fbff', speed: 0.2, spread: 0.12 }));
    });
    /* Sauerstoff geht in den Lungenbläschen ins Blut */
    const swap = scene.add(cloud(2));
    glints(scene);
    scene.label('Sauerstoff', [0.1, 1.95, 0.1]);
    scene.label('Lunge', lungs[0], [-0.1, 0.65, 0.6]);
    scene.label('Herz', [0, -1.55, 0.6]);
    scene.label('Hier wird getankt', [1.9, 0.4, 0.4]);
    return (t) => {
      const b = models.bioBeat(t / 0.8);
      heart.beat(b.a, b.v);
      const breath = Math.sin(t * 1.3);
      lungs.forEach((l, i) => l.setScale([0.95 * (1 + breath * 0.05), 1.6 * (1 + breath * 0.035), 0.7]));
      air.forEach((a) => a(t));
      blood.forEach((f) => f(t));
      [-1, 1].forEach((s, i) => swap.set(i, [s * 2.1, 0.38, 0.3], 0.8 + 0.2 * Math.sin(t * 3 + i), '#ffd8d0', 0.45));
    };
  }

  /* ---------- 4. In den ganzen Körper ---------- */
  function koerperkreis(scene) {
    const g = scene.add(node({ pos: [0, 0.3, 0], scale: 1.45 }));
    kit.child(g, [0, 0, 0], 1, '#e8a080', 'ghost');
    const heart = g.add(models.bioHeart({ pos: [0.04, -0.2, 0.1], scale: 0.17 }));
    const routes = [
      [[0.05, -0.15, 0.15], [0.02, 0.2, 0.15], [0.1, 0.6, 0.15], [0.28, 0.95, 0.1]],
      [[0.05, -0.15, 0.15], [-0.28, -0.03, 0.15], [-0.6, -0.35, 0.18], [-0.74, -0.76, 0.2]],
      [[0.05, -0.15, 0.15], [0.3, -0.03, 0.15], [0.61, -0.33, 0.18], [0.75, -0.74, 0.2]],
      [[0.05, -0.2, 0.15], [-0.08, -0.65, 0.15], [-0.28, -1.1, 0.1], [-0.31, -1.7, 0.1]],
      [[0.05, -0.2, 0.15], [0.1, -0.65, 0.15], [0.29, -1.1, 0.1], [0.32, -1.7, 0.1]],
    ];
    const returns = [
      [[0.28, 0.95, 0.1], [-0.12, 0.75, 0.1], [-0.1, 0.2, 0.1], [-0.04, -0.15, 0.1]],
      [[-0.74, -0.76, 0.2], [-0.52, -0.52, 0.15], [-0.25, -0.2, 0.12], [-0.04, -0.2, 0.1]],
      [[0.75, -0.74, 0.2], [0.53, -0.5, 0.15], [0.28, -0.2, 0.12], [0.1, -0.22, 0.1]],
      [[-0.31, -1.7, 0.1], [-0.17, -1.15, 0.1], [-0.17, -0.65, 0.1], [-0.03, -0.25, 0.1]],
      [[0.32, -1.7, 0.1], [0.18, -1.15, 0.1], [0.2, -0.65, 0.1], [0.08, -0.28, 0.1]],
    ];
    const streams = [];
    routes.forEach((p) => {
      kit.tube(g, p, 0.026, '#d63a42', 'glass');
      streams.push(kit.flow(g, p, { count: 9, size: 0.11, color: RED, speed: 0.3 }));
    });
    returns.forEach((p) => {
      kit.tube(g, p, 0.022, '#4a66b8', 'glass');
      streams.push(kit.flow(g, p, { count: 8, size: 0.1, color: BLUE, speed: 0.22 }));
    });
    glints(scene);
    scene.label('Zum Gehirn', g, [0.28, 0.98, 0.2]);
    scene.label('Herz', g, [0.2, -0.15, 0.3]);
    scene.label('Zu den Armen', g, [-0.72, -0.74, 0.2]);
    scene.label('Zu den Beinen', g, [0.32, -1.5, 0.2]);
    return (t) => {
      const b = models.bioBeat(t / 0.75);
      heart.beat(b.a, b.v);
      const step = t - Math.sin(t / 0.75 * Math.PI * 2) * 0.07;
      streams.forEach((s) => s(step));
    };
  }

  /* ---------- 5. Arterien und Venen ---------- */
  function adern(scene) {
    const pipe = once('bio-pipe', () => geo.surface((u, v) => {
      const a = u * Math.PI * 2;
      return [(v - 0.5) * 5, Math.cos(a), -Math.sin(a)];
    }, 48, 40));
    geo.computeNormals(pipe);
    const wall = (y, r, color, rim, op) => scene.add(node({ geo: pipe, mat: skin(color, rim, op, { cut: [0, 0, 1, 0.35], rimAlpha: 0.55 }), pos: [0, y, 0], scale: [1, r, r], order: 0.3 }));
    const outerA = wall(1.05, 0.72, '#d63a42', '#ffb4a0', 0.22);
    const innerA = wall(1.05, 0.53, '#e87868', '#ffd0c0', 0.16);
    wall(-1.05, 0.68, '#4a66b8', '#b0c8ff', 0.2);
    wall(-1.05, 0.6, '#6880c8', '#c8d8ff', 0.08);
    /* Venenklappen: zwei kleine Segel, die nur in eine Richtung aufgehen */
    const flaps = [-0.7, 0.9].flatMap((x) => [-1, 1].map((s) => {
      /* gespiegelt: Die Segel zeigen in Flussrichtung (nach links, zum Herzen) */
      const n = scene.add(node({ pos: [x, -1.05 + s * 0.57, 0], scale: [-1, 1, 1] }));
      n.add(node({ geo: once('bio-flap', () => geo.tube([[0, 0, 0], [0.28, 0.08, 0], [0.55, 0.26, 0]], (v) => 0.09 * (1 - v * 0.8), 24, 10)), mat: solid('#b8ccf0', '#ffffff', { emissive: 0.15 }), scale: [1, -s, 3] }));
      n.side = s;
      return n;
    }));
    const r = random(231);
    const list = Array.from({ length: 80 }, () => ({ p: r(), y: r() - 0.5, z: (r() - 0.5) * 0.7, s: 0.17 + r() * 0.1 }));
    const a = scene.add(cloud(list.length));
    const v = scene.add(cloud(list.length));
    glints(scene);
    kit.arrow(scene, [-0.9, 2.1, 0], [0.9, 2.1, 0], '#ffb090', 0.045);
    kit.arrow(scene, [0.9, -2.05, 0], [-0.9, -2.05, 0], '#a8c0ff', 0.045);
    scene.label('Arterie: vom Herzen weg', [0, 1.65, 0.3]);
    scene.label('Vene: zum Herzen hin', [0, -0.45, 0.3]);
    scene.label('Klappe', [-0.4, -1.55, 0.3]);
    return (t) => {
      const beat = models.bioBeat(t / 1.1).v;
      outerA.setScale([1, 0.72 * (1 + 0.1 * beat), 0.72 * (1 + 0.1 * beat)]);
      innerA.setScale([1, 0.53 * (1 + 0.14 * beat), 0.53 * (1 + 0.14 * beat)]);
      const push = t * 0.1 - Math.sin(t / 1.1 * Math.PI * 2) * 0.03;
      const slow = t * 0.08;
      const open = 0.5 + 0.5 * Math.sin(t * 2.2);
      flaps.forEach((f) => { f.rot = [0, 0, f.side * open * 0.28]; });
      list.forEach((d, i) => {
        const fa = (d.p + push) % 1, fv = (d.p + slow) % 1;
        const edge = (f) => Math.min(1, Math.sin(f * Math.PI) * 5);
        a.set(i, [mix(-2.5, 2.5, fa), 1.05 + d.y * 0.75, d.z * 0.8], d.s, '#ff4a40', edge(fa), 'bubble');
        v.set(i, [mix(2.5, -2.5, fv), -1.05 + d.y * 0.7, d.z * 0.7], d.s, DARK, edge(fv), 'bubble');
      });
    };
  }

  /* ---------- 6. Was ist im Blut? ---------- */
  const redCell = () => once('bio-redcell', () => geo.lathe([[0.001, -0.07], [0.12, -0.075], [0.26, -0.13], [0.4, -0.155], [0.48, -0.1], [0.5, 0], [0.48, 0.1], [0.4, 0.155], [0.26, 0.13], [0.12, 0.075], [0.001, 0.07]], 28));
  const redMat = () => once('bio-redmat', () => solid('#b81e2a', '#ff8878', { emissive: 0.06, noise: 0.1 }));

  function whiteCell(scene, pos, scale) {
    const g = scene.add(node({ pos, scale }));
    g.add(node({ geo: once('bio-white', () => geo.sphere(1, 32, geo.wobble(0.07, 7, 6))), mat: skin('#b8cce0', '#f0f8ff', 0.32, { rimAlpha: 0.5, noise: 0.3, noiseScale: 5 }), order: 0.3 }));
    g.add(node({ geo: once('bio-whitecore', () => geo.sphere(1, 24, geo.wobble(0.16, 3, 9))), mat: skin('#8a6ac0', '#d8c8ff', 0.75, { emissive: 0.12 }), pos: [0.1, -0.05, 0], scale: 0.48 }));
    return g;
  }

  function platelet(scene, pos, scale) {
    return scene.add(node({ geo: once('bio-platelet', () => geo.sphere(1, 16, geo.wobble(0.22, 4.5, 13))), mat: solid('#d8b060', '#fff0c0', { emissive: 0.15 }), pos, scale: [scale, scale * 0.55, scale] }));
  }

  function blut(scene) {
    const r = random(241);
    const reds = Array.from({ length: 34 }, (_, i) => {
      const n = scene.add(node({ geo: redCell(), mat: redMat(), scale: 0.62 }));
      n.f = i / 34; n.y = ((i * 7) % 13) / 13 * 3.6 - 1.8; n.z = r() * 2.4 - 1.7; n.a = r() * 6;
      return n;
    });
    const smalls = Array.from({ length: 10 }, (_, i) => {
      const n = platelet(scene, [0, 0, 0], 0.13);
      n.f = (i + 0.3) / 10; n.y = r() * 3.4 - 1.7; n.z = r() * 1.6 - 0.8; n.a = r() * 6;
      return n;
    });
    const showRed = scene.add(node({ geo: redCell(), mat: redMat(), scale: 1.1 }));
    const white = whiteCell(scene, [1.35, 0.6, 0.9], 0.62);
    const plate = platelet(scene, [0.2, -1.35, 1.2], 0.3);
    const plasma = scene.add(cloud(60));
    const spots = Array.from({ length: 60 }, () => [r(), r() * 4.4 - 2.2, r() * 2 - 1.4, 0.1 + r() * 0.2]);
    glints(scene);
    scene.label('Rotes Blutkörperchen', showRed, [0, 0.2, 0]);
    scene.label('Weißes Blutkörperchen', white, [0, 0.95, 0]);
    scene.label('Blutplättchen', plate, [0, 0.7, 0]);
    scene.label('Plasma: die Flüssigkeit', [-0.9, -2.1, 0]);
    return (t) => {
      const move = (n, speed) => {
        const f = (n.f + t * speed) % 1;
        n.pos = [mix(-3.2, 3.2, f), n.y + Math.sin(t + n.a) * 0.12, n.z - 0.3];
        n.rot = [n.a + t * 0.5, n.a, t * 0.3 + n.a];
        n.alpha = Math.min(1, Math.sin(f * Math.PI) * 4);
      };
      reds.forEach((n) => move(n, 0.055));
      smalls.forEach((n) => move(n, 0.07));
      showRed.pos = [-1.25 + Math.sin(t * 0.5) * 0.15, 0.15 + Math.cos(t * 0.7) * 0.1, 1.1];
      showRed.rot = [1.0 + Math.sin(t * 0.6) * 0.35, 0, 0.35 + Math.sin(t * 0.45) * 0.3];
      white.pos[1] = 0.55 + Math.sin(t * 0.8) * 0.12;
      white.rot[1] = t * 0.3;
      plate.pos[1] = -1.3 + Math.sin(t * 0.9 + 1) * 0.1;
      plate.rot = [0.4, t * 0.4, 0.2];
      spots.forEach((s, i) => {
        const f = (s[0] + t * 0.06) % 1;
        plasma.set(i, [mix(-3, 3, f), s[1], s[2]], s[3], '#ffd880', 0.45 * Math.sin(f * Math.PI), 'bubble');
      });
    };
  }

  /* ---------- 7. Puls und Sport ---------- */
  const LOOP = 16;
  /* Schläge pro Sekunde: Ruhe 1,5 (90 pro Minute), beim Rennen 2,5 (150) */
  const effort = (q) => smooth(4.5, 7, q) * (1 - smooth(11, 15.5, q));
  const rate = (q) => 1.5 + effort(q);
  const TABLE = [0];
  for (let i = 1; i <= LOOP * 50; i++) TABLE.push(TABLE[i - 1] + rate((i - 0.5) / 50) / 50);
  const phaseAt = (t) => {
    if (t < 0) return t * 1.5;
    const loops = Math.floor(t / LOOP), x = (t - loops * LOOP) * 50;
    const i = Math.min(LOOP * 50 - 1, Math.floor(x));
    return loops * TABLE[LOOP * 50] + mix(TABLE[i], TABLE[i + 1], x - i);
  };
  const spike = (phase) => {
    const p = ((phase % 1) + 1) % 1;
    const peak = (at, w) => Math.exp(-Math.pow((p - at) / w, 2));
    return peak(0.3, 0.045) - 0.25 * peak(0.4, 0.05) + 0.22 * peak(0.62, 0.09);
  };

  function runner(scene, pos) {
    const g = scene.add(node({ pos }));
    const m = solid('#e8a874', '#ffe4c0', { emissive: 0.08 });
    const head = kit.ball(g, m, [0, 1, 0], 0.32);
    const limb = (r) => kit.rod(g, [0, 0, 0], [0, 1, 0], r, m);
    const body = limb(0.15);
    const legs = [0, 1].map(() => [limb(0.1), limb(0.085)]);
    const arms = [0, 1].map(() => [limb(0.075), limb(0.065)]);
    const joint = (from, angle, len) => [from[0] + Math.sin(angle) * len, from[1] - Math.cos(angle) * len, from[2]];
    g.pose = (phase, run) => {
      const up = Math.abs(Math.sin(phase)) * 0.16 * run;
      const hip = [-0.05, -0.15 + up, 0], neck = [hip[0] + 0.22 * run, 0.62 + up, 0];
      body.set(hip, neck);
      head.pos = [neck[0] + 0.1 * run, neck[1] + 0.36, 0];
      [0, 1].forEach((i) => {
        const s = Math.sin(phase + i * Math.PI) * run, z = i ? 0.14 : -0.14;
        const start = [hip[0], hip[1], z];
        const rest = (i ? 0.14 : -0.14) * (1 - run);
        const knee = joint(start, s * 0.8 + rest, 0.52);
        legs[i][0].set(start, knee);
        legs[i][1].set(knee, joint(knee, s * 0.8 + rest - run * (0.35 + 0.75 * Math.max(0, Math.cos(phase + i * Math.PI))), 0.55));
        const shoulder = [neck[0] - 0.03, neck[1] - 0.08, z * 1.4];
        const elbow = joint(shoulder, -s * 0.9 - rest, 0.38);
        arms[i][0].set(shoulder, elbow);
        arms[i][1].set(elbow, joint(elbow, -s * 0.9 - rest + run * 1.4, 0.36));
      });
    };
    return g;
  }

  function puls(scene) {
    const kid = runner(scene, [-1.25, 0.35, 0]);
    const heart = scene.add(models.bioHeart({ pos: [1.25, 0.55, 0], scale: 0.6 }));
    const n = 110;
    const line = scene.add(cloud(n));
    const dust = scene.add(cloud(8));
    glints(scene);
    const state = scene.label('Ruhe', kid, [0, 1.45, 0]);
    const count = scene.label('', [1.25, -0.6, 0.3]);
    scene.label('Puls', [-1.9, -1.35, 0]);
    return (t) => {
      const q = t % LOOP;
      const run = effort(q);
      const b = models.bioBeat(phaseAt(t));
      heart.beat(b.a, b.v);
      /* Laufschritte nur aus t: gleichmäßiger Takt, Ausschlag wächst mit der Anstrengung */
      kid.pose(t * 8, smooth(4.5, 6, q) * (1 - smooth(10.5, 12, q)));
      for (let i = 0; i < n; i++) {
        const f = i / (n - 1);
        const y = spike(phaseAt(t - (1 - f) * 3.2));
        line.set(i, [mix(-2.3, 2.3, f), -1.9 + y * 0.75, 0], 0.15, '#ffe0a0', 0.25 + 0.75 * f);
      }
      for (let i = 0; i < 8; i++) {
        const f = (t * 1.3 + i / 8) % 1;
        dust.set(i, [-1.6 - f * 1.1, -0.65 + ((i * 5) % 8) * 0.06 + f * 0.25, 0], 0.22, '#ffd0b0', run * (1 - f) * 0.8, 'bubble');
      }
      state.setText(q > 4.8 && q < 11.2 ? 'Rennen!' : q >= 11.2 ? 'Verschnaufen' : 'Ruhe');
      count.setText('ungefähr ' + Math.round(rate(q) * 6) * 10 + ' pro Minute');
    };
  }

  WW.addLesson({
    section: 'biologie',
    topic: 'koerper',
    id: 'herz-und-blut',
    title: 'Herz und Blut',
    summary: 'Die Pumpe, die nie Pause macht',
    view: { radius: 1.75 },
    art: (scene) => {
      const g = scene.add(node());
      const heart = g.add(models.bioHeart({ open: true, pos: [-0.1, -0.2, 0], scale: 0.85 }));
      scene.add(bubbles({ count: 26, inner: 2.2, outer: 4.5, size: 0.22, seed: 251 }));
      return (t) => {
        const b = models.bioBeat(t / 0.9);
        heart.beat(b.a, b.v);
        g.rot[1] = Math.sin(t * 0.35) * 0.35;
      };
    },
    steps: [
      {
        title: 'Deine Pumpe',
        text: '<p>In deiner Brust schlägt dein <b>Herz</b>. Es ist ungefähr so groß wie deine <b>Faust</b>.</p><p>Das Herz ist ein starker <b>Muskel</b>. Es zieht sich zusammen und wird wieder locker. So <b>pumpt</b> es Blut durch deinen Körper.</p>',
        fact: 'Dein Herz schlägt an einem Tag mehr als 100 000 Mal. Auch wenn du schläfst, macht es weiter.',
        scene: pumpe, view: { radius: 2.8, pitch: 0.08 },
      },
      {
        title: 'Vier Räume im Herzen',
        text: '<p>Innen hat das Herz <b>vier Räume</b>: oben zwei <b>Vorhöfe</b>, unten zwei <b>Herzkammern</b>.</p><p>Eine Wand trennt die linke und die rechte Hälfte. Achtung: Du schaust das Herz von vorne an. Seine <b>rechte</b> Seite siehst du deshalb <b>links</b>.</p>',
        fact: 'Zwischen den Räumen sitzen Herzklappen. Sie sind wie Türen, die nur in eine Richtung aufgehen. Wenn sie zuklappen, hörst du den Herzschlag.',
        scene: raeume, view: { radius: 2.35, pitch: 0.06 },
      },
      {
        title: 'Auf zur Lunge',
        text: '<p>Die <b>rechte</b> Herzhälfte pumpt das Blut zur <b>Lunge</b>.</p><p>Dort nimmt das Blut frischen <b>Sauerstoff</b> aus der Atemluft auf. Gleichzeitig gibt es <b>Kohlendioxid</b> ab. Das atmest du aus.</p><p>Dann fließt das Blut zurück zum Herzen.</p>',
        fact: 'In deiner Lunge sitzen Millionen winzige Lungenbläschen. Dort wechselt der Sauerstoff ins Blut.',
        scene: lunge, view: { radius: 2.9, pitch: 0.06 },
      },
      {
        title: 'In den ganzen Körper',
        text: '<p>Die <b>linke</b> Herzhälfte pumpt das Blut mit viel Sauerstoff in den <b>ganzen Körper</b>: zum Gehirn, in die Arme, in den Bauch und bis in die Zehen.</p><p>Dort gibt das Blut Sauerstoff und <b>Nährstoffe</b> ab. Danach fließt es zum Herzen zurück. Das ist ein <b>Kreislauf</b>.</p>',
        fact: 'Die linke Herzkammer hat die dickste Muskelwand. Sie muss am kräftigsten drücken.',
        scene: koerperkreis, view: { radius: 2.95, pitch: 0.05 },
      },
      {
        title: 'Arterien und Venen',
        text: '<p>Blut fließt durch Röhren, die <b>Adern</b>.</p><p><b>Arterien</b> führen vom Herzen weg. Ihre Wand ist dick und dehnt sich bei jedem Herzschlag.</p><p><b>Venen</b> führen zum Herzen zurück. Viele haben kleine <b>Klappen</b>, damit das Blut nicht zurückrutscht.</p>',
        fact: 'Auf Bildern sind Venen oft blau. Das ist nur eine Zeichenfarbe! Das Blut in den Venen ist in Wirklichkeit dunkelrot.',
        scene: adern, view: { radius: 2.75, pitch: 0.08 },
      },
      {
        title: 'Was ist im Blut?',
        text: '<p><b>Rote Blutkörperchen</b> tragen den Sauerstoff.</p><p><b>Weiße Blutkörperchen</b> wehren Krankheitserreger ab.</p><p><b>Blutplättchen</b> helfen, eine Wunde zu verschließen.</p><p>Alle schwimmen im <b>Plasma</b>. Das ist eine gelbliche Flüssigkeit, die vor allem aus Wasser besteht.</p>',
        fact: 'In deinem Körper fließen ungefähr 2 Liter Blut. Ein Erwachsener hat etwa 5 Liter.',
        scene: blut, view: { radius: 2.7, pitch: 0.08 },
      },
      {
        title: 'Puls und Sport',
        text: '<p>Jeder Herzschlag schickt eine kleine Welle durch deine Arterien. Diese Welle heißt <b>Puls</b>.</p><p>In Ruhe schlägt dein Herz etwa <b>80- bis 100-mal pro Minute</b>.</p><p>Beim <b>Sport</b> brauchen die Muskeln mehr Sauerstoff. Darum schlägt dein Herz viel schneller.</p>',
        fact: 'Lege zwei Finger innen an dein Handgelenk. Zähle 30 Sekunden lang die Schläge und rechne sie mal 2. Probiere es vor und nach dem Hüpfen!',
        scene: puls, view: { radius: 2.75, pitch: 0.06, target: [0, -0.2, 0] },
      },
    ],
  });
})(window.WW);
