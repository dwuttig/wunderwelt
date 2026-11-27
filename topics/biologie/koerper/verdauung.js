/* Unterthema: Biologie › Der menschliche Körper › Verdauung
   Wie man einen Menschen von vorne sieht: Sein Magen liegt rechts im Bild. */
(function (WW) {
  'use strict';
  const { models, kit, geo, node, cloud, bubbles, random, V, smooth, mix, clamp } = WW;
  const { skin, solid, once } = models;

  const glints = (scene) => scene.add(bubbles({ count: 20, inner: 4.2, outer: 7, size: 0.18, seed: 261, alpha: 0.55 }));
  const ball = () => once('bio-ball', () => geo.sphere(1, 28));

  /* ---------- Essen ---------- */
  function apple(parent, pos, scale) {
    const g = parent.add(node({ pos, scale }));
    g.add(node({ geo: once('bio-apple', () => geo.sphere(1, 28, (d) => 1 - 0.22 * Math.exp(-(d[0] * d[0] + d[2] * d[2]) * 14))), mat: solid('#c83838', '#ffb090', { emissive: 0.08, spec: 0.4 }) }));
    kit.tube(g, [[0, 0.7, 0], [0.05, 1.05, 0], [0.2, 1.3, 0]], 0.08, '#8a5a30', 'matte');
    kit.ball(g, '#60a840', [0.45, 1.1, 0], [0.38, 0.08, 0.2]).rot = [0, 0, 0.4];
    return g;
  }

  function bread(parent, pos, scale) {
    const g = parent.add(node({ pos, scale }));
    kit.box(g, [1.8, 1.4, 0.55], '#a8682c', [0, 0, 0], 'matte', 0.3);
    kit.box(g, [1.5, 1.12, 0.6], '#d8b478', [0, 0, 0.01], 'matte', 0.3);
    return g;
  }

  function carrot(parent, pos, scale) {
    const g = parent.add(node({ pos, scale }));
    kit.lathe(g, [[0.001, -1.1], [0.14, -0.7], [0.28, 0], [0.38, 0.65], [0.28, 0.82], [0.001, 0.86]], '#e07428', [0, 0, 0], 'solid');
    [-0.3, 0, 0.3].forEach((x) => kit.tube(g, [[0, 0.8, 0], [x * 0.6, 1.15, 0], [x, 1.45, 0]], 0.06, '#58a038', 'matte'));
    return g;
  }

  /* ---------- 1. Warum wir essen ---------- */
  function warum(scene) {
    const g = scene.add(node({ pos: [0.7, 0.15, 0], scale: 1.4 }));
    kit.child(g, [0, 0, 0], 1, '#e8a878', 'ghost');
    const mouth = [0.7, 0.15 + 0.48 * 1.4, 0.85];
    const foods = [
      { n: apple(scene, [0, 0, 0], 0.4), from: [-1.9, 1.35, 0.3] },
      { n: bread(scene, [0, 0, 0], 0.42), from: [-2.15, 0, 0.3] },
      { n: carrot(scene, [0, 0, 0], 0.5), from: [-1.7, -1.35, 0.3] },
    ];
    const energy = g.add(cloud(60));
    const targets = [[0, 0.75, 0.3], [-0.7, -0.7, 0.2], [0.7, -0.7, 0.2], [-0.27, -1.65, 0.1], [0.27, -1.65, 0.1]];
    glints(scene);
    scene.label('Essen', [-1.9, 1.9, 0.3]);
    const e = scene.label('Energie zum Toben', g, [0.65, -0.6, 0.3]);
    const b = scene.label('Stoffe zum Wachsen', g, [0, -1.35, 0.3]);
    return (t) => {
      const q = t % 12;
      foods.forEach((f, i) => {
        const start = 0.8 + i * 2.1;
        const p = smooth(start, start + 2, q);
        const back = smooth(11.2, 12, q);
        const k = p * (1 - (back > 0.5 ? 1 : 0));
        f.n.pos = V.add(V.lerp(f.from, mouth, k), [0, Math.sin(t * 1.5 + i * 2) * 0.1 * (1 - k) + Math.sin(k * Math.PI) * 0.5, 0]);
        f.n.setScale((i === 2 ? 0.5 : 0.41) * (1 - smooth(0.55, 1, k) * 0.9));
        f.n.rot = [0, Math.sin(t * 0.7 + i) * 0.5, (i - 1) * 0.3 + k * 2];
        f.n.alpha = (q < start + 1.95 ? 1 : 0) + (back > 0.5 ? smooth(11.6, 12, q) : 0);
      });
      const power = smooth(3.5, 8, q) * (1 - smooth(11, 11.8, q));
      for (let i = 0; i < 60; i++) {
        const f = (i / 60 * 7 + t * 0.35) % 1;
        const to = targets[i % targets.length];
        const pos = V.lerp([0, -0.45, 0.25], to, f);
        energy.set(i, [pos[0] + Math.sin(i * 7) * 0.07, pos[1] + Math.cos(i * 5) * 0.07, pos[2]], 0.17, i % 3 ? '#ffd860' : '#a0f0a0', power * Math.sin(f * Math.PI), 'glow');
      }
      e.visible = power > 0.4;
      b.visible = power > 0.7;
    };
  }

  /* ---------- 2. Im Mund ---------- */
  function jaw(parent, up) {
    const g = parent.add(node());
    const white = skin('#b8b2a0', '#383838', 1, { rimAlpha: 0, noise: 0.08, spec: 0.3, emissive: 0 });
    const gum = skin('#c05862', '#ffb0b0', 0.85, { rimAlpha: 0.15 });
    const arc = [];
    for (let i = 0; i < 9; i++) {
      const a = (i / 8 - 0.5) * 2.5;
      const x = Math.sin(a) * 1.7, z = Math.cos(a) * 1.35 - 0.55;
      arc.push([x, up * 0.34, z]);
      const front = Math.abs(i - 4) < 3;
      const tooth = kit.box(g, front ? [0.36, 0.5, 0.24] : [0.46, 0.4, 0.42], white, [x, 0, z], undefined, 0.35);
      tooth.rot = [0, a, 0];
    }
    kit.tube(g, arc, 0.2, gum);
    return g;
  }

  function mund(scene) {
    const mouth = scene.add(node({ pos: [-0.2, -0.1, 0] }));
    const top = jaw(mouth, 1);
    const low = jaw(mouth, -1);
    top.pos[1] = 0.85;
    const tongue = mouth.add(node({ geo: ball(), mat: skin('#d86878', '#ffb8c0', 0.9, { rimAlpha: 0.1, noise: 0.35, noiseScale: 9 }), pos: [0, -1.05, -0.1], scale: [0.95, 0.22, 0.85] }));
    const r = random(271);
    const food = scene.add(node());
    const crumbs = Array.from({ length: 14 }, () => {
      const n = food.add(node({ geo: once('bio-crumb', () => geo.sphere(1, 10, geo.wobble(0.25, 3, 22))), mat: solid('#e0b060', '#fff0c0', { emissive: 0.08 }) }));
      n.dir = [(r() - 0.5) * 1.7, (r() - 0.5) * 0.35, (r() - 0.5) * 0.7];
      n.a = r() * 6;
      return n;
    });
    const spit = [-1, 1].map((s) => kit.flow(scene, [[s * 2.2, -0.9, 0], [s * 1.5, -0.45, 0.2], [s * 0.8, -0.5, 0.35], [s * 0.1, -0.6, 0.4]], { count: 14, size: 0.2, color: '#bfeaff', speed: 0.3, spread: 0.2 }));
    glints(scene);
    scene.label('Zähne kauen', top, [-1.2, 0.35, 0.6]);
    const s = scene.label('Speichel', [-1.9, -1.05, 0.3]);
    scene.label('Zunge', [0.85, -1.4, 0.6]);
    const l = scene.label('Bissen', food, [0, 0.2, 0.3]);
    return (t) => {
      const q = t % 12;
      const chewing = smooth(0.8, 1.4, q) * (1 - smooth(7.6, 8.2, q));
      const bite = (0.5 - 0.5 * Math.cos((q - 0.8) * 6)) * chewing;
      top.pos[1] = mix(0.85, 0.28, bite);
      low.pos[1] = -0.35;
      const broken = smooth(1.2, 6.5, q);
      const ballUp = smooth(7.8, 9, q);
      const gone = smooth(9.4, 10.8, q);
      food.pos = [mix(-0.2, 0.15, gone), mix(-0.18, 0.1, ballUp) - gone * 0.3, 0.55 - gone * 2.2];
      food.alpha = smooth(0, 0.5, q) * (1 - smooth(10.2, 10.9, q));
      crumbs.forEach((n, i) => {
        const spread = broken * (1 - ballUp);
        const tight = [n.dir[0] * 0.22, n.dir[1] * 0.5, n.dir[2] * 0.35];
        n.pos = V.lerp(tight, n.dir, spread);
        n.pos[1] += Math.abs(Math.sin(q * 6 + n.a)) * 0.14 * chewing;
        n.rot = [n.a + q * chewing * 2, n.a, 0];
        n.setScale(mix(i < 4 ? 0.3 : 0.12, 0.15, broken));
      });
      tongue.pos[1] = -1.05 + Math.sin(q * 3) * 0.08 * chewing + gone * 0.2;
      spit.forEach((f) => f(t, smooth(0.8, 2, q) * (1 - smooth(8.5, 9.5, q))));
      s.visible = q > 1.5 && q < 9;
      l.setText(q < 7.5 ? 'Zerkauen' : q < 9.6 ? 'Weicher Bissen' : 'Schluck!');
      l.visible = q < 10.5;
    };
  }

  /* ---------- 3. Speiseröhre ---------- */
  function speiseroehre(scene) {
    const ring = once('bio-ring', () => geo.torus(0.72, 0.085, 48, 10));
    const N = 22;
    const rings = Array.from({ length: N }, (_, i) => {
      const m = skin('#d87880', '#ffc0b8', 0.5, { rimAlpha: 0.3, emissive: 0.05 });
      const n = scene.add(node({ geo: ring, mat: m, pos: [0, 2 - i * 0.18, 0] }));
      n.m = m;
      return n;
    });
    const lump = scene.add(node({ geo: once('bio-lump', () => geo.sphere(1, 28, geo.wobble(0.12, 4, 17))), mat: solid('#e0b060', '#fff0c0', { emissive: 0.12 }) }));
    scene.add(node({ geo: ball(), mat: skin('#d89078', '#ffd0b8', 0.16), pos: [0.4, -2.4, 0], scale: [1.15, 0.55, 0.6], order: 0.3 }));
    const push = [-1, 1].map((s) => kit.arrow(scene, [s * 1.7, 0, 0], [s * 0.9, 0, 0], '#ffd27a', 0.05));
    glints(scene);
    scene.label('Speiseröhre', [-0.65, 1.75, 0.2]);
    const m = scene.label('Muskeln drücken', [1.35, 0, 0]);
    const b = scene.label('Bissen', lump, [-0.6, -0.2, 0.7]);
    scene.label('Magen', [1.2, -2.2, 0.4]);
    return (t) => {
      const q = t % 8;
      const y = mix(2.35, -2.25, clamp((q - 0.6) / 6));
      const squeeze = y + 0.58;
      lump.pos = [0, y, 0];
      lump.setScale([0.48, 0.4, 0.48]);
      lump.rot[1] = t;
      lump.alpha = smooth(0.2, 0.7, q) * (1 - smooth(7.2, 8, q));
      rings.forEach((n) => {
        const near = (at, w) => Math.exp(-Math.pow((n.pos[1] - at) / w, 2));
        const tight = near(squeeze, 0.27) * lump.alpha;
        const s = 1 - 0.6 * tight + 0.18 * near(y, 0.3) * lump.alpha;
        n.setScale([s, 1 + tight * 0.4, s]);
        n.m.emissive = 0.05 + tight * 0.4;
      });
      const on = squeeze < 1.9 && squeeze > -1.7;
      push.forEach((a, i) => {
        const s = i ? 1 : -1;
        a.set([s * 1.7, squeeze, 0], [s * 0.62, squeeze, 0]);
        a.visible = on;
      });
      m.target = [1.35, squeeze, 0];
      m.visible = on;
      b.visible = q > 0.8 && q < 6.8;
    };
  }

  /* ---------- 4. Magen ---------- */
  /* Mittellinie und Dicke des Magens (J-Form) */
  const SPINE = [[-0.25, 1.65, 0], [-0.05, 1.1, 0], [0.5, 0.7, 0], [0.75, 0, 0], [0.4, -0.7, 0], [-0.4, -0.95, 0], [-1.15, -0.8, 0], [-1.65, -1.15, 0]];
  const THICK = [[0.18, 0, 0], [0.28, 0, 0], [0.85, 0, 0], [1.02, 0, 0], [0.9, 0, 0], [0.55, 0, 0], [0.2, 0, 0], [0.18, 0, 0]];

  function stomachShape(t) {
    return (u, v) => {
      const p = kit.along(SPINE, v);
      const d = V.norm(V.sub(kit.along(SPINE, Math.min(1, v + 0.01)), kit.along(SPINE, Math.max(0, v - 0.01))));
      const n = [-d[1], d[0], 0];
      const knead = 1 + 0.13 * Math.sin(v * 17 - t * 3.2) * Math.sin(v * Math.PI);
      const r = kit.along(THICK, v)[0] * knead, a = u * Math.PI * 2;
      return [p[0] + n[0] * Math.cos(a) * r, p[1] + n[1] * Math.cos(a) * r, Math.sin(a) * r * 0.75];
    };
  }

  function magen(scene) {
    const shape = geo.computeNormals(geo.surface(stomachShape(0), 40, 56));
    scene.add(node({ geo: shape, mat: skin('#d8707a', '#ffc0b0', 0.13, { rimAlpha: 0.55, noise: 0.35, noiseScale: 4 }), order: 0.5 }));
    const r = random(281);
    const bits = Array.from({ length: 16 }, () => {
      const n = scene.add(node({ geo: once('bio-crumb', () => geo.sphere(1, 10, geo.wobble(0.25, 3, 22))), mat: solid('#e0b060', '#fff0c0', { emissive: 0.08 }) }));
      n.a = r() * 6.28; n.d = 0.15 + r() * 0.55; n.s = 0.12 + r() * 0.13; n.z = (r() - 0.5) * 0.6;
      return n;
    });
    const acid = scene.add(cloud(46));
    const drops = Array.from({ length: 46 }, () => [r() * 6.28, Math.sqrt(r()) * 0.8, (r() - 0.5) * 0.6, 0.1 + r() * 0.2, r()]);
    const out = kit.flow(scene, [[0.1, -0.85, 0], [-0.55, -0.93, 0], [-1.15, -0.82, 0], [-1.65, -1.15, 0]], { count: 14, size: 0.17, color: '#ffd880', speed: 0.22, spread: 0.06 });
    glints(scene);
    scene.label('Von der Speiseröhre', [-0.2, 1.55, 0.2]);
    scene.label('Magensaft', [0.95, -0.35, 0.7]);
    scene.label('Muskelwand knetet', [1.3, 0.75, 0.2]);
    scene.label('Weiter zum Dünndarm', [-1.55, -1.45, 0.2]);
    return (t) => {
      const q = t % 14;
      const f = stomachShape(t);
      let k = 0;
      for (let j = 0; j <= 56; j++) for (let i = 0; i <= 40; i++) { shape.pos.set(f(i / 40, j / 56), k); k += 3; }
      geo.computeNormals(shape);
      const mash = smooth(1.5, 11, q);
      const fresh = smooth(0, 0.8, q) * (1 - smooth(13.2, 14, q));
      bits.forEach((n, i) => {
        const a = n.a + t * (0.7 + (i % 3) * 0.15);
        n.pos = [0.35 + Math.cos(a) * n.d * 0.9, -0.1 + Math.sin(a) * n.d * 0.85, n.z];
        n.rot = [a, t + i, 0];
        n.setScale(n.s * (1 - mash * 0.7));
        n.alpha = fresh;
      });
      drops.forEach((d, i) => {
        const a = d[0] + t * (0.4 + d[4] * 0.5);
        acid.set(i, [0.35 + Math.cos(a) * d[1], -0.15 + Math.sin(a) * d[1] * 0.9, d[2]], d[3], mash > 0.5 && i % 2 ? '#ffd880' : '#c8f070', 0.7, 'bubble');
      });
      out(t, smooth(6, 9, q) * fresh);
    };
  }

  /* ---------- 5. Dünndarm ---------- */
  const COIL = (() => {
    const pts = [[-2.35, 1.5, 0]];
    for (let i = 0; i < 6; i++) {
      const y = 1.15 - i * 0.43, s = i % 2 ? 1 : -1;
      pts.push([-1.65 + s * 0.7, y, s * 0.12], [-1.65 - s * 0.05, y - 0.07, -s * 0.2]);
      pts.push([-1.65 - s * 0.7, y - 0.17, 0]);
    }
    pts.push([-1.5, -1.65, 0]);
    return pts;
  })();

  function duenndarm(scene) {
    kit.tube(scene, COIL, 0.17, skin('#e08888', '#ffc8c0', 0.55, { rimAlpha: 0.35, emissive: 0.04 }));
    const inCoil = kit.flow(scene, COIL, { count: 24, size: 0.15, color: '#ffe090', speed: 0.05 });
    /* Vergrößerung: Darmzotten wie kleine Finger */
    const zotte = once('bio-villus', () => geo.lathe([[0.3, 0], [0.24, 0.2], [0.22, 0.9], [0.23, 1.4], [0.2, 1.62], [0.12, 1.75], [0.001, 1.8]], 24));
    const skinM = skin('#e88890', '#ffd0c8', 0.18, { rimAlpha: 0.55 });
    const xs = [0.15, 0.8, 1.45, 2.1];
    const feeds = [];
    xs.forEach((x, i) => {
      const h = i % 2 ? 1.08 : 0.95;
      scene.add(node({ geo: zotte, mat: skinM, pos: [x, -1.15, 0], scale: [1, h, 1], order: 0.4 }));
      const top = -1.15 + 1.55 * h;
      kit.tube(scene, [[x - 0.09, -1.45, 0], [x - 0.09, -0.4, 0], [x - 0.07, top - 0.15, 0], [x, top, 0], [x + 0.07, top - 0.15, 0], [x + 0.09, -0.4, 0], [x + 0.09, -1.45, 0]], 0.028, '#c83840', 'solid');
      feeds.push(kit.flow(scene, [[x - 0.5, 1.9, 0.2], [x - 0.35, 1.15, 0.35], [x - 0.2, top - 0.25, 0.25], [x + 0.07, top - 0.45, 0.05], [x + 0.09, -0.6, 0.05], [x + 0.2, -1.45, 0.1], [x + 0.55, -1.5, 0.1]], { count: 10, size: 0.17, color: i % 2 ? '#ffe060' : '#a8f098', speed: 0.14 }));
    });
    kit.box(scene, [2.9, 0.22, 0.8], skin('#d87880', '#ffc0b8', 0.35), [1.12, -1.18, -0.1], 'glass', 0.25);
    kit.tube(scene, [[-0.3, -1.5, 0], [1.1, -1.53, 0], [2.7, -1.5, 0]], 0.13, skin('#d63a42', '#ffb4a0', 0.4));
    const blood = kit.flow(scene, [[-0.3, -1.5, 0], [1.1, -1.53, 0], [2.7, -1.5, 0]], { count: 20, size: 0.14, color: '#ff6058', speed: 0.2, spread: 0.08 });
    /* Lupenlinien vom Darm zur Vergrößerung */
    [[[-1.0, -0.2, 0], [-0.35, 1.2, 0]], [[-1.0, -0.35, 0], [-0.4, -1.4, 0]]].forEach((p) => kit.tube(scene, p, 0.012, '#fff0d8', 'flat'));
    glints(scene);
    scene.label('Dünndarm', [-2, 1.4, 0.3]);
    scene.label('Nährstoffe', [0.6, 1.5, 0.3]);
    scene.label('Darmzotte', [2.1, 0.5, 0.3]);
    scene.label('Blut nimmt sie mit', [1.5, -1.65, 0.3]);
    return (t) => {
      inCoil(t);
      feeds.forEach((f) => f(t));
      blood(t);
    };
  }

  /* ---------- 6. Dickdarm ---------- */
  const COLON = [[-1.25, -1.15, 0], [-1.65, -0.8, 0], [-1.7, 0.2, 0], [-1.5, 1.1, 0], [-0.7, 1.25, 0], [0, 1.0, 0], [0.7, 1.25, 0], [1.5, 1.1, 0], [1.7, 0.2, 0], [1.55, -0.8, 0], [0.8, -1.1, 0], [0.15, -1.45, 0], [0.05, -2.2, 0]];

  function dickdarm(scene) {
    const shape = once('bio-colon', () => geo.tube(COLON, (v) => 0.4 * (1 + 0.15 * Math.abs(Math.sin(v * 38))) * (1 - 0.3 * smooth(0.82, 1, v)), 220, 24));
    scene.add(node({ geo: shape, mat: skin('#d88080', '#ffc4b8', 0.1, { rimAlpha: 0.55 }), order: 0.5 }));
    kit.tube(scene, [[-2.45, -1.65, 0], [-1.85, -1.55, 0], [-1.25, -1.15, 0]], 0.17, skin('#e08888', '#ffc8c0', 0.45));
    const N = 18;
    const bits = Array.from({ length: N }, (_, i) => {
      const m = skin('#d8b860', '#fff0c0', 0.85, { rimAlpha: 0.1, noise: 0.3, noiseScale: 5 });
      const n = scene.add(node({ geo: once('bio-stool', () => geo.sphere(1, 18, geo.wobble(0.12, 3, 31))), mat: m }));
      n.m = m;
      n.f0 = i / N;
      return n;
    });
    const water = scene.add(cloud(48));
    const germs = scene.add(cloud(34));
    const r = random(291);
    const where = Array.from({ length: 34 }, () => [r() * 0.9, (r() - 0.5) * 0.45, (r() - 0.5) * 0.45, r() * 6]);
    const light = [0.85, 0.72, 0.38], dark = [0.45, 0.27, 0.13];
    glints(scene);
    scene.label('Dickdarm', [0.7, 1.45, 0.3]);
    scene.label('Vom Dünndarm', [-1.9, -1.8, 0.3]);
    scene.label('Wasser geht zurück', [-1.5, 0.35, 0.5]);
    scene.label('Der Rest wird fester', [1.4, -0.35, 0.5]);
    scene.label('Zum Po', [0.1, -2.05, 0.4]);
    return (t) => {
      bits.forEach((n) => {
        const f = (n.f0 + t * 0.035) % 1;
        n.pos = kit.along(COLON, f);
        n.m.color = V.lerp(light, dark, smooth(0.1, 0.75, f));
        const s = mix(0.27, 0.19, smooth(0.1, 0.75, f));
        n.setScale([s, s, s]);
        n.rot = [f * 9, f * 5, 0];
        n.alpha = Math.min(1, Math.sin(f * Math.PI) * 7);
      });
      const center = [0, 0, 0];
      for (let i = 0; i < 48; i++) {
        const along = 0.08 + (i % 16) / 16 * 0.55;
        const p = (t * 0.35 + i * 0.37) % 1;
        const from = kit.along(COLON, along);
        const out = V.norm(V.sub(from, center));
        water.set(i, V.add(V.add(from, V.mul(out, p * 0.95)), [0, 0, 0.25]), 0.19, '#a8e4ff', Math.sin(p * Math.PI), 'bubble');
      }
      where.forEach((w, i) => germs.set(i, V.add(kit.along(COLON, w[0]), [w[1] + Math.sin(t + w[3]) * 0.05, w[2] + Math.cos(t * 1.3 + w[3]) * 0.05, 0.25]), 0.09, '#a8f098', 0.9, 'bubble'));
    };
  }

  /* ---------- 7. Die ganze Reise ---------- */
  const GULLET = [[0, 1.45, 0.25], [0.02, 1.0, 0.15], [0.06, 0.45, 0.1], [0.18, 0.15, 0.1]];
  const STOMACH = [[0.18, 0.15, 0.1], [0.55, 0.02, 0.1], [0.6, -0.3, 0.12], [0.25, -0.48, 0.15], [-0.18, -0.43, 0.15]];
  const SMALL = [[-0.18, -0.43, 0.15], [-0.4, -0.72, 0.2], [0.4, -0.76, 0.25], [0.45, -0.94, 0.2], [-0.42, -0.98, 0.25], [-0.45, -1.16, 0.2], [0.42, -1.2, 0.25], [0.35, -1.4, 0.2], [-0.35, -1.38, 0.2], [-0.62, -1.5, 0.15]];
  const LARGE = [[-0.62, -1.5, 0.15], [-0.84, -1.25, 0.15], [-0.85, -0.7, 0.15], [-0.55, -0.55, 0], [0, -0.62, -0.05], [0.6, -0.55, 0], [0.85, -0.75, 0.15], [0.8, -1.45, 0.15], [0.25, -1.68, 0.15], [0, -1.9, 0.15], [0, -2.2, 0.15]];
  const TRIP = [
    { path: GULLET, from: 1.8, to: 3.2, name: 'Speiseröhre: wenige Sekunden' },
    { path: STOMACH, from: 3.2, to: 5.8, name: 'Magen: einige Stunden' },
    { path: SMALL, from: 5.8, to: 9.5, name: 'Dünndarm: einige Stunden' },
    { path: LARGE, from: 9.5, to: 13.5, name: 'Dickdarm: oft 1 Tag oder länger' },
  ];

  function reise(scene) {
    const g = scene.add(node({ pos: [0, 0.1, 0] }));
    const body = skin('#e8a888', '#ffd8c0', 0.04, { rimAlpha: 0.38, noise: 0 });
    g.add(node({ geo: ball(), mat: body, pos: [0, 1.6, 0], scale: [0.68, 0.75, 0.65], order: 0.8 }));
    kit.lathe(g, [[0.001, -2.35], [0.8, -2.3], [1.18, -1.8], [1.08, -0.8], [1.25, 0.35], [0.95, 0.75], [0.3, 0.95], [0.25, 1.1]], body, [0, 0, 0]).scale = [1, 1, 0.62];
    const organ = (path, r, color) => kit.tube(g, path, r, skin(color, '#ffd0c0', 0.38, { rimAlpha: 0.35, emissive: 0.05 }));
    organ(GULLET, 0.08, '#e89088');
    g.add(node({ geo: once('bio-stomach-small', () => geo.tube(STOMACH, (v) => 0.08 + 0.25 * Math.sin(Math.PI * Math.pow(v, 0.8)), 60, 18)), mat: skin('#d86070', '#ffc0b8', 0.35, { rimAlpha: 0.4 }) }));
    organ(SMALL, 0.075, '#f0a088');
    organ(LARGE, 0.13, '#c87090');
    const lump = g.add(node({ geo: once('bio-lump', () => geo.sphere(1, 28, geo.wobble(0.12, 4, 17))), mat: solid('#ffd860', '#fff4c0', { emissive: 0.35 }) }));
    const halo = g.add(cloud(1));
    glints(scene);
    scene.label('Mund', g, [-0.1, 1.5, 0.5]);
    const l = scene.label('', lump, [0, 0, 0.5]);
    return (t) => {
      const q = t % 17;
      const stage = TRIP.find((s) => q < s.to) || TRIP[3];
      const f = clamp((q - stage.from) / (stage.to - stage.from));
      const pos = q < 1.8 ? [0, 1.45, 0.3] : kit.along(stage.path, f);
      const end = smooth(13.5, 15, q);
      lump.pos = [pos[0], pos[1] - end * 0.25, pos[2] + 0.05];
      const s = q < 5.8 ? 0.15 : 0.12;
      lump.setScale(s);
      const show = smooth(0, 0.5, q) * (1 - smooth(16.2, 17, q));
      lump.alpha = show;
      halo.set(0, lump.pos, 0.65 + 0.1 * Math.sin(t * 5), '#ffe080', 0.65 * show);
      l.setText(q < 1.8 ? 'Kauen: kurz im Mund' : q < 13.5 ? stage.name : 'Nach 1 bis 3 Tagen: ab aufs Klo!');
    };
  }

  WW.addLesson({
    section: 'biologie',
    topic: 'koerper',
    id: 'verdauung',
    title: 'Verdauung',
    summary: 'Die lange Reise deines Essens',
    view: { radius: 1.75 },
    art: (scene) => {
      const g = scene.add(node({ pos: [0.2, -0.05, 0] }));
      g.add(node({ geo: once('bio-stomach-art', () => geo.computeNormals(geo.surface(stomachShape(0), 40, 56))), mat: skin('#d8707a', '#ffc0b0', 0.4, { rimAlpha: 0.5, emissive: 0.04 }), scale: 0.88 }));
      const inside = g.add(cloud(14));
      scene.add(bubbles({ count: 24, inner: 2.2, outer: 4.5, size: 0.22, seed: 301 }));
      return (t) => {
        g.rot[1] = Math.sin(t * 0.35) * 0.5;
        for (let i = 0; i < 14; i++) {
          const a = i * 2.4 + t * 0.7, d = 0.2 + (i % 5) * 0.1;
          inside.set(i, [0.3 + Math.cos(a) * d, -0.1 + Math.sin(a) * d * 0.8, 0], 0.24, i % 2 ? '#ffd880' : '#c8f070', 0.85, 'bubble');
        }
      };
    },
    steps: [
      {
        title: 'Warum wir essen',
        text: '<p>Dein Körper braucht <b>Energie</b> zum Laufen, Denken und Warmbleiben. Er braucht auch <b>Baustoffe</b> zum Wachsen.</p><p>Beides steckt im Essen. Damit dein Körper es nutzen kann, muss es in winzig kleine Teile zerlegt werden. Das nennt man <b>Verdauung</b>.</p>',
        fact: 'Die nützlichen Teile aus dem Essen heißen Nährstoffe. Dazu gehören zum Beispiel Zucker, Eiweiß und Fett.',
        scene: warum, view: { radius: 2.85, pitch: 0.06 },
      },
      {
        title: 'Los geht es im Mund',
        text: '<p>Deine <b>Zähne</b> zerkleinern das Essen.</p><p>Dazu kommt <b>Speichel</b>, also Spucke. Er macht alles weich und rutschig und beginnt schon mit der Verdauung.</p><p>Die <b>Zunge</b> formt einen Bissen, und du schluckst ihn.</p>',
        fact: 'Kaue ein Stück Brot ganz lange. Es schmeckt nach einer Weile süßlich: Der Speichel zerlegt die Stärke in Zucker.',
        scene: mund, view: { radius: 2.5, pitch: 0.28, target: [0, -0.15, 0] },
      },
      {
        title: 'Durch die Speiseröhre',
        text: '<p>Der Bissen rutscht in die <b>Speiseröhre</b>. Sie führt vom Hals bis zum Magen.</p><p>Ihre <b>Muskeln</b> ziehen sich hinter dem Bissen zusammen. So schieben sie ihn Stück für Stück nach unten.</p>',
        fact: 'Weil die Muskeln schieben, kommt dein Essen sogar im Handstand im Magen an. Ausprobieren solltest du das beim Essen aber lieber nicht!',
        scene: speiseroehre, view: { radius: 2.95, pitch: 0.18 },
      },
      {
        title: 'Im Magen',
        text: '<p>Der <b>Magen</b> ist ein dehnbarer Beutel aus Muskeln. Er <b>knetet</b> das Essen kräftig durch.</p><p>Er gibt auch <b>Magensaft</b> dazu. Der ist sauer. Er hilft beim Zerlegen und macht viele Krankheitserreger unschädlich.</p><p>Nach einigen Stunden ist aus dem Essen ein Brei geworden.</p>',
        fact: 'Eine Schicht aus Schleim schützt die Magenwand vor dem eigenen sauren Saft.',
        scene: magen, view: { radius: 2.4, pitch: 0.06, target: [-0.1, 0.1, 0] },
      },
      {
        title: 'Der Dünndarm',
        text: '<p>Im <b>Dünndarm</b> wird der Brei in winzige <b>Nährstoffe</b> zerlegt.</p><p>Seine Wand ist voller kleiner Falten und <b>Zotten</b>. Sie sehen aus wie winzige Finger.</p><p>Durch sie gelangen die Nährstoffe ins <b>Blut</b>. Das Blut bringt sie überallhin.</p>',
        fact: 'Der Dünndarm ist bei einem Erwachsenen mehrere Meter lang. Er liegt in vielen Schlingen im Bauch.',
        scene: duenndarm, view: { radius: 3.0, pitch: 0.06 },
      },
      {
        title: 'Der Dickdarm',
        text: '<p>Was übrig ist, kommt in den <b>Dickdarm</b>.</p><p>Er holt <b>Wasser</b> heraus und gibt es an den Körper zurück. So wird der Rest immer fester.</p><p>Hier leben auch sehr viele nützliche <b>Bakterien</b>. Sie helfen beim Verwerten.</p>',
        fact: 'Der Dickdarm ist kürzer als der Dünndarm, aber dicker. Darum heißt er so.',
        scene: dickdarm, view: { radius: 2.8, pitch: 0.08, target: [0, -0.2, 0] },
      },
      {
        title: 'Die ganze Reise',
        text: '<p>Mund, Speiseröhre, Magen, Dünndarm, Dickdarm: Das ist der Weg deines Essens.</p><p>Am Ende bleibt der <b>Kot</b> übrig. Er verlässt den Körper, wenn du aufs <b>Klo</b> gehst.</p><p>Die ganze Reise dauert meistens <b>1 bis 3 Tage</b>.</p>',
        fact: 'Viel trinken, Obst, Gemüse, Vollkornbrot und Bewegung helfen deinem Darm. Nach dem Klo: Hände waschen!',
        scene: reise, view: { radius: 2.8, pitch: 0.05 },
      },
    ],
  });
})(window.WW);
