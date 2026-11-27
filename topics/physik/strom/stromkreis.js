/* Unterthema: Physik › Strom › Der Stromkreis */
(function (WW) {
  'use strict';
  const { models, kit, cloud, node, geo, mat, smooth, mix, clamp, random, V } = WW;
  const { skin, once } = models;
  const { ball, box, lathe, tube, rod, along, paint, decor } = kit;

  const ELECTRON = '#8fe4ff';
  const WIRE = '#c9783c';
  const CABLE = '#55687e';

  /* ---------- Modelle ---------- */
  /* Plus- oder Minuszeichen, flach auf der Vorderseite */
  function sign(parent, plus, pos, size = 0.16, color = '#fff6e0') {
    const g = parent.add(node({ pos }));
    rod(g, [-size, 0, 0], [size, 0, 0], size * 0.24, color, 'flat');
    if (plus) rod(g, [0, -size, 0], [0, size, 0], size * 0.24, color, 'flat');
    return g;
  }

  /* Batterie, Länge ca. 2, Radius 0.45. dir zeigt vom Minus- zum Pluspol. */
  function battery(parent, pos, { dir = [1, 0, 0], scale = 1, signs = true } = {}) {
    const g = parent.add(node({ pos, scale }));
    const body = g.add(node({ dir }));
    lathe(body, [[0.001, -0.95], [0.4, -0.95], [0.45, -0.9], [0.45, 0.25], [0.44, 0.27], [0.001, 0.27]], '#2f6f86');
    lathe(body, [[0.001, 0.27], [0.45, 0.27], [0.45, 0.82], [0.4, 0.87], [0.001, 0.87]], '#c8752c');
    lathe(body, [[0.001, 0.86], [0.17, 0.87], [0.17, 1.02], [0.14, 1.05], [0.001, 1.05]], '#b8c4ce');
    lathe(body, [[0.001, -1.03], [0.3, -1.02], [0.32, -0.94], [0.001, -0.94]], '#b8c4ce');
    if (signs) {
      const d = V.norm(dir);
      sign(g, true, [d[0] * 0.55, d[1] * 0.55, 0.5]);
      sign(g, false, [-d[0] * 0.55, -d[1] * 0.55, 0.5]);
    }
    return g;
  }

  /* Glühlampe, Fassung bei y = 0, Glas darüber. shine(0..1) */
  function bulb(parent, pos, scale = 1) {
    const g = parent.add(node({ pos, scale }));
    lathe(g, [[0.001, -0.22], [0.2, -0.2], [0.27, -0.05], [0.27, 0.22], [0.2, 0.28], [0.001, 0.29]], '#7e8c9c');
    ball(g, skin('#cfe8f4', '#ffffff', 0.1, { noise: 0 }), [0, 0.74, 0], 0.5, 'glass');
    for (const s of [-1, 1]) rod(g, [s * 0.09, 0.28, 0], [s * 0.18, 0.7, 0], 0.016, '#b8a890', 'flat');
    const m = mat({ color: '#6a6058', flat: true });
    tube(g, [[-0.18, 0.7, 0], [-0.12, 0.84, 0], [-0.06, 0.7, 0], [0, 0.84, 0], [0.06, 0.7, 0], [0.12, 0.84, 0], [0.18, 0.7, 0]], 0.028, m);
    const halo = g.add(cloud(1));
    g.shine = (k) => {
      m.color = V.lerp([0.4, 0.36, 0.32], [1, 0.82, 0.35], k);
      halo.set(0, [0, 0.76, 0], 2.4, '#ffc85a', 0.6 * k);
    };
    g.shine(0);
    return g;
  }

  /* Gleichmäßig verteilte Punkte entlang eines Linienzugs */
  function path(corners, step = 0.2) {
    const lens = corners.slice(1).map((c, i) => V.len(V.sub(c, corners[i])));
    const total = lens.reduce((a, b) => a + b, 0);
    const n = Math.max(2, Math.round(total / step));
    const points = Array.from({ length: n + 1 }, (_, k) => {
      let d = (k / n) * total, i = 0;
      while (i < lens.length - 1 && d > lens[i]) { d -= lens[i]; i++; }
      return V.lerp(corners[i], corners[i + 1], clamp(d / lens[i]));
    });
    points.total = total;
    return points;
  }

  function wire(parent, corners, radius = 0.07, color = WIRE) {
    const p = path(corners);
    tube(parent, p, radius, color);
    return p;
  }

  /* Elektronen auf Drahtstücken. set2(weg, deckkraft, verschieben):
     weg = zurückgelegte Strecke */
  function electrons(parent, paths, { gap = 0.5, size = 0.27 } = {}) {
    const total = paths.reduce((a, p) => a + p.total, 0);
    const n = Math.round(total / gap);
    const c = parent.add(cloud(n));
    c.set2 = (way, alpha = 1, shift) => {
      for (let i = 0; i < n; i++) {
        let d = ((((i / n) * total + way) % total) + total) % total, k = 0;
        while (k < paths.length - 1 && d > paths[k].total) { d -= paths[k].total; k++; }
        let p = along(paths[k], d / paths[k].total);
        if (shift) p = shift(p);
        c.set(i, [p[0], p[1], p[2] + 0.12], size, ELECTRON, alpha, 'bubble');
      }
    };
    c.set2(0);
    return c;
  }

  /* Häkchen oder Kreuz */
  function mark(parent, ok, pos, size = 0.3) {
    const g = parent.add(node({ pos }));
    if (ok) {
      rod(g, [-size, 0, 0], [-size * 0.3, -size * 0.7, 0], 0.07, '#4fd870', 'flat');
      rod(g, [-size * 0.3, -size * 0.7, 0], [size, size * 0.7, 0], 0.07, '#4fd870', 'flat');
    } else {
      rod(g, [-size, -size, 0], [size, size, 0], 0.07, '#f0483c', 'flat');
      rod(g, [-size, size, 0], [size, -size, 0], 0.07, '#f0483c', 'flat');
    }
    return g;
  }

  /* ---------- 1. Was Strom alles kann ---------- */
  function koennen(scene) {
    const b = battery(scene, [0, 0, 0], { scale: 0.75 });
    const spots = [[-2.05, 1.0, 0], [2.05, 1.0, 0], [-2.05, -1.35, 0], [2.05, -1.35, 0]];
    /* Kabel mit wandernder Energie */
    const energy = [
      [[-0.75, 0.1, -0.1], [-1.2, 0.75, -0.1], [-1.9, 0.82, -0.1]],
      [[0.75, 0.1, -0.1], [1.2, 0.5, -0.1], [1.85, 0.55, -0.1]],
      [[-0.5, -0.3, -0.1], [-0.9, -1.4, -0.1], [-1.6, -1.65, -0.1]],
      [[0.5, -0.3, -0.1], [0.9, -1.35, -0.1], [1.55, -1.35, -0.1]],
    ].map((c) => {
      const p = wire(scene, c, 0.06, CABLE);
      return kit.flow(scene, p.map((v) => [v[0], v[1], v[2] + 0.12]), { count: 6, size: 0.28, color: '#ffe46a', kind: 'glow', speed: 0.55 });
    });

    const lamp = bulb(scene, spots[0], 0.9);

    /* Ventilator */
    lathe(scene, [[0.001, -0.7], [0.45, -0.66], [0.4, -0.55], [0.1, -0.45], [0.07, 0], [0.001, 0.02]], '#5a7a94', [spots[1][0], spots[1][1] + 0.1, -0.15]);
    const rotor = scene.add(node({ pos: [spots[1][0], spots[1][1] + 0.12, 0.1] }));
    for (let i = 0; i < 3; i++) {
      const arm = rotor.add(node({ rot: [0, 0, (i / 3) * Math.PI * 2] }));
      ball(arm, '#4fb0c0', [0, 0.4, 0], [0.2, 0.4, 0.05]);
    }
    ball(rotor, '#ffd27a', [0, 0, 0.05], 0.14);

    /* Heizdraht */
    box(scene, [1.5, 0.22, 0.5], '#55606e', [spots[2][0], spots[2][1] - 0.35, 0], 'matte');
    const hot = mat({ color: '#6a5048', flat: true });
    const coil = Array.from({ length: 29 }, (_, i) => [spots[2][0] - 0.6 + i * (1.2 / 28), spots[2][1] - 0.05 + (i % 2 ? 0.2 : -0.1), 0]);
    tube(scene, coil, 0.04, hot);
    const heat = scene.add(cloud(13));

    /* Lautsprecher */
    const sx = spots[3][0] - 0.15, sy = spots[3][1];
    box(scene, [0.55, 0.65, 0.45], '#5a7a94', [sx - 0.25, sy, 0]);
    const cone = scene.add(node({ pos: [sx, sy, 0], dir: [1, 0, 0] }));
    lathe(cone, [[0.001, 0], [0.18, 0.02], [0.55, 0.4], [0.5, 0.42], [0.15, 0.1], [0.001, 0.09]], '#c88a50');
    const waves = [0, 1, 2].map(() => scene.add(node({
      geo: once('phy-wave', () => geo.tube(Array.from({ length: 13 }, (_, i) => { const a = -0.9 + i * 0.15; return [Math.cos(a), Math.sin(a), 0]; }), 0.035, 48, 6)),
      mat: paint('#ffe08a', 'flat'), pos: [sx, sy, 0],
    })));

    decor(scene, 31);
    scene.label('Batterie', b, [0, -0.85, 0.4]);
    const names = [['Licht', [-2.05, 0.1, 0]], ['Bewegung', [2.05, -0.05, 0]], ['Wärme', [-2.05, -2.45, 0]], ['Töne', [2.05, -2.45, 0]]]
      .map(([n, p]) => scene.label(n, p));
    return (t) => {
      const q = t % 12;
      const on = [0, 1, 2, 3].map((k) => smooth(1 + k * 1.4, 1.6 + k * 1.4, q) * (1 - smooth(11, 11.8, q)));
      energy.forEach((f, i) => f(t, on[i]));
      lamp.shine(on[0]);
      const cycle = Math.floor(t / 12), run = clamp(q - 2.4, 0, 9);
      rotor.rot[2] = -(cycle * 9 + run) * 7;
      hot.color = V.lerp([0.42, 0.3, 0.26], [1, 0.34, 0.08], on[2]);
      for (let i = 0; i < 13; i++) {
        const f = (t * 0.45 + i * 0.37) % 1;
        heat.set(i, [spots[2][0] - 0.6 + i * 0.1 + Math.sin(t * 3 + i) * 0.08, spots[2][1] + f * 0.75, 0.1], 0.35, '#ff7a30', on[2] * Math.sin(f * Math.PI) * 0.55);
      }
      cone.pos = [sx + Math.sin(t * 22) * 0.025 * on[3], sy, 0];
      waves.forEach((w, i) => {
        const f = (t * 0.8 + i / 3) % 1;
        w.setScale(0.6 + f * 0.55);
        w.alpha = on[3] * (1 - f);
      });
      names.forEach((n, i) => { n.visible = on[i] > 0.5; });
    };
  }

  /* ---------- 2. Die Batterie ---------- */
  function batterie(scene) {
    const b = battery(scene, [-0.1, -0.1, 0], { dir: [0, 1, 0], scale: 1.6, signs: false });
    sign(b, true, [0, 0.55, 0.5], 0.19);
    sign(b, false, [0, -0.4, 0.5], 0.19);
    const r = random(47);
    const cluster = (n, y, spread) => Array.from({ length: n }, () => ({
      x: -0.1 + (r() - 0.5) * 1.6, y: y + (r() - 0.5) * spread, z: 0.2 + r() * 0.8, f: r() * 6.28, v: 1.2 + r() * 2,
    }));
    const dots = cluster(26, -2.05, 0.45).concat(cluster(3, 1.8, 0.2));
    const c = scene.add(cloud(dots.length));
    decor(scene, 32);
    scene.label('Pluspol +', [0.35, 1.4, 0.5]);
    scene.label('Minuspol −', [0.55, -1.6, 0.6]);
    const l1 = scene.label('Viele Elektronen', [-1.35, -2.2, 0.6]);
    const l2 = scene.label('Wenige Elektronen', [-1.3, 1.7, 0.5]);
    return (t) => {
      const q = t % 10;
      b.rot[1] = Math.sin(t * 0.5) * 0.25;
      dots.forEach((e, i) => {
        c.set(i, [e.x + Math.sin(t * e.v + e.f) * 0.12, e.y + Math.cos(t * e.v * 1.3 + e.f) * 0.09, e.z], 0.26, ELECTRON, 0.95, 'bubble');
      });
      l1.visible = q > 1.5;
      l2.visible = q > 4;
    };
  }

  /* Höhen des Stromkreises: Batterie unten, Lampe oben */
  const LOW = -1.45, HIGH = 0.9;

  /* ---------- 3. Der geschlossene Stromkreis ---------- */
  function kreis(scene) {
    battery(scene, [0, LOW, 0]);
    const p1 = wire(scene, [[-1.0, LOW, 0], [-2.35, LOW, 0], [-2.35, HIGH, 0], [-1.25, HIGH, 0]]);
    const p3 = wire(scene, [[0.25, HIGH, 0], [2.35, HIGH, 0], [2.35, LOW, 0], [1.05, LOW, 0]]);
    /* bewegliches Drahtstück: Lücke zwischen x = -1.25 und -0.25 */
    const bridge = scene.add(node());
    wire(bridge, [[-1.25, HIGH, 0], [-0.25, HIGH, 0]], 0.085, '#e89a50');
    for (const x of [-1.25, -0.25]) ball(scene, '#c8d2da', [x, HIGH, 0], 0.11);
    const lamp = bulb(scene, [0, HIGH + 0.12, 0], 1.05);
    const e = electrons(scene, [p1, path([[-1.25, HIGH, 0], [0.25, HIGH, 0]]), p3]);
    decor(scene, 33);
    scene.label('Lampe', [0.45, 1.85, 0]);
    scene.label('Batterie', [0, LOW - 0.85, 0.3]);
    scene.label('Minus', [-1.5, LOW, 0.3]);
    scene.label('Plus', [1.5, LOW, 0.3]);
    const state = scene.label('Lücke: kein Strom', [-1.0, -0.45, 0.2]);
    const el = scene.label('Elektronen', [2.35, -0.25, 0.15]);
    return (t) => {
      const q = t % 12;
      const close = smooth(2.2, 3.4, q) * (1 - smooth(10.6, 11.6, q));
      const drop = [0, -0.65 * (1 - close), 0.3 * (1 - close)];
      bridge.pos = drop;
      const run = Math.floor(t / 12) * 7.2 + clamp(q - 3.4, 0, 7.2);
      /* Elektronen im losen Drahtstück wandern mit ihm */
      e.set2(run * 0.9, 1, (p) => p[1] > HIGH - 0.01 && p[0] > -1.25 && p[0] < -0.25 ? V.add(p, drop) : p);
      lamp.shine(smooth(3.4, 3.7, q) * (1 - smooth(10.5, 10.65, q)));
      const on = q > 3.4 && q < 10.6;
      state.setText(on ? 'Geschlossen: Strom fließt' : 'Lücke: kein Strom');
      el.visible = on;
    };
  }

  /* ---------- 4. Der Schalter ---------- */
  function schalter(scene) {
    battery(scene, [0, LOW, 0]);
    const p1 = wire(scene, [[-1.0, LOW, 0], [-2.2, LOW, 0], [-2.2, -0.75, 0]]);
    const gap = path([[-2.2, -0.75, 0], [-2.2, 0.25, 0]]);
    const p3 = wire(scene, [[-2.2, 0.25, 0], [-2.2, HIGH, 0], [2.2, HIGH, 0], [2.2, LOW, 0], [1.05, LOW, 0]]);
    box(scene, [0.3, 1.5, 0.25], '#4a5868', [-2.2, -0.25, -0.28], 'matte');
    for (const y of [-0.75, 0.25]) ball(scene, '#c8d2da', [-2.2, y, 0], 0.13);
    const lever = rod(scene, [-2.2, -0.75, 0.05], [-2.2, 0.25, 0.05], 0.09, '#e86a50');
    const knob = ball(scene, '#ffd27a', [-2.2, 0.25, 0.05], 0.15);
    const lamp = bulb(scene, [0, HIGH + 0.12, 0], 1.05);
    const e = electrons(scene, [p1, gap, p3]);
    decor(scene, 34);
    const state = scene.label('Schalter offen', [-1.65, -0.45, 0.2]);
    const light = scene.label('Lampe aus', [0.55, 1.8, 0]);
    scene.label('Batterie', [0, LOW - 0.85, 0.3]);
    return (t) => {
      const q = t % 8;
      const close = smooth(1.6, 2.2, q) * (1 - smooth(5.8, 6.4, q));
      const angle = (1 - close) * 0.8;
      const tip = [-2.2 - Math.sin(angle), -0.75 + Math.cos(angle), 0.05];
      lever.set([-2.2, -0.75, 0.05], tip);
      knob.pos = tip;
      const run = Math.floor(t / 8) * 3.6 + clamp(q - 2.2, 0, 3.6);
      /* offen: im Hebel sitzende Elektronen schwenken mit */
      e.set2(run, 1, (p) => {
        if (p[0] > -2.19 || p[1] < -0.75 || p[1] > 0.25) return p;
        const d = p[1] + 0.75;
        return [-2.2 - Math.sin(angle) * d, -0.75 + Math.cos(angle) * d, p[2]];
      });
      const on = q > 2.2 && q < 5.8;
      lamp.shine(smooth(2.15, 2.35, q) * (1 - smooth(5.75, 5.95, q)));
      state.setText(on ? 'Schalter zu' : 'Schalter offen');
      light.setText(on ? 'Lampe an' : 'Lampe aus');
    };
  }

  /* ---------- 5. Leiter und Nichtleiter ---------- */
  function leiter(scene) {
    const low = -0.55, high = 1.05;
    battery(scene, [-2.3, 0.2, 0], { dir: [0, 1, 0], scale: 0.55 });
    const p1 = wire(scene, [[-2.3, -0.35, 0], [-2.3, low, 0], [-0.75, low, 0]]);
    const gap = path([[-0.75, low, 0], [0.75, low, 0]]);
    const p3 = wire(scene, [[0.75, low, 0], [2.3, low, 0], [2.3, high, 0], [-2.3, high, 0], [-2.3, 0.75, 0]]);
    for (const x of [-0.75, 0.75]) ball(scene, '#c8d2da', [x, low, 0], 0.15);
    const lamp = bulb(scene, [0, high + 0.1, 0], 0.85);
    const e = electrons(scene, [p1, gap, p3]);

    const waitX = [-1.98, -0.66, 0.66, 1.98];
    const items = [
      { name: 'Eisennagel', yes: true, make: (g) => {
        rod(g, [-0.85, 0, 0], [0.75, 0, 0], 0.08, '#8494a4');
        rod(g, [-0.93, 0, 0], [-0.83, 0, 0], 0.22, '#8494a4');
        const tip = g.add(node({ pos: [0.74, 0, 0], dir: [1, 0, 0] }));
        lathe(tip, [[0.001, 0], [0.08, 0.01], [0.001, 0.22]], '#8494a4');
      } },
      { name: 'Holzstab', yes: false, make: (g) => {
        box(g, [1.8, 0.25, 0.25], '#a8733c', [0, 0, 0], 'matte', 0.2);
        for (const y of [-0.04, 0.06]) rod(g, [-0.75, y, 0.14], [0.75, y * 0.5, 0.14], 0.012, '#6e4522', 'flat');
      } },
      { name: 'Kupferrohr', yes: true, make: (g) => {
        rod(g, [-0.9, 0, 0], [0.9, 0, 0], 0.13, '#d8703a');
        for (const x of [-0.9, 0.9]) ball(g, '#e89460', [x, 0, 0], [0.07, 0.15, 0.15]);
      } },
      { name: 'Plastiklöffel', yes: false, make: (g) => {
        rod(g, [-0.9, 0, 0], [0.45, 0, 0], 0.08, '#4fae60');
        ball(g, '#4fae60', [0.68, 0, 0], [0.34, 0.22, 0.08]);
      } },
    ].map((it, i) => {
      const g = scene.add(node());
      it.make(g);
      return { ...it, g, home: [waitX[i], -1.85, 0] };
    });
    decor(scene, 35);
    const label = scene.label('Eisennagel', [0, -1.2, 0.2]);
    return (t) => {
      const q = t % 16, k = Math.floor(q / 4), s = q % 4;
      const move = smooth(0.1, 1.1, s) * (1 - smooth(3.2, 3.95, s));
      items.forEach((it, i) => {
        const m = i === k ? move : 0;
        it.g.pos = V.lerp(it.home, [0, low, 0.18], m);
        it.g.setScale(mix(0.58, 1, m));
      });
      const it = items[k];
      lamp.shine(it.yes ? smooth(1.1, 1.3, s) * (1 - smooth(3.05, 3.2, s)) : 0);
      const before = items.slice(0, k).filter((x) => x.yes).length;
      const done = Math.floor(t / 16) * 2 + before + (it.yes ? clamp((s - 1.1) / 2.1) : 0);
      e.set2(done * 1.9);
      const placed = s > 1.1 && s < 3.2;
      label.setText(placed ? it.name + (it.yes ? ' leitet!' : ' leitet nicht') : it.name + '?');
    };
  }

  /* ---------- 6. Woher kommt der Strom? ---------- */
  function woher(scene) {
    const ground = -1.7;
    box(scene, [5.6, 0.16, 1.6], '#3f6a50', [0, ground - 0.08, -0.1], 'matte', 0.2);

    /* Haus mit Solarzellen */
    box(scene, [1.35, 1.0, 0.8], '#b9876a', [0, ground + 0.5, 0], 'matte', 0.1);
    const roof = [[-0.85, ground + 1.0, 0.45], [0, ground + 1.65, 0.45], [0.85, ground + 1.0, 0.45]];
    rod(scene, roof[0], roof[1], 0.09, '#a84c3c');
    rod(scene, roof[1], roof[2], 0.09, '#a84c3c');
    const panel = scene.add(node({ pos: [0.46, ground + 1.37, 0.58], rot: [0, 0, -0.65] }));
    box(panel, [0.9, 0.2, 0.12], '#2858b0', [0, 0.05, 0], 'solid', 0.1);
    for (const x of [-0.22, 0, 0.22]) rod(panel, [x, -0.05, 0.08], [x, 0.15, 0.08], 0.012, '#bfe0ff', 'flat');
    const windowMat = mat({ color: '#2a3440', flat: true });
    box(scene, [0.42, 0.4, 0.06], windowMat, [-0.25, ground + 0.55, 0.43]);
    const windowGlow = scene.add(cloud(1));

    /* Windrad */
    const wx = -2.1;
    lathe(scene, [[0.001, 0], [0.16, 0], [0.07, 2.2], [0.001, 2.21]], '#9aaaba', [wx, ground, 0]);
    const rotor = scene.add(node({ pos: [wx, ground + 2.2, 0.2] }));
    for (let i = 0; i < 3; i++) {
      const arm = rotor.add(node({ rot: [0, 0, (i / 3) * Math.PI * 2] }));
      ball(arm, '#b0c8d8', [0, 0.4, 0], [0.1, 0.42, 0.04]);
    }
    ball(rotor, '#e86a50', [0, 0, 0.06], 0.12);

    /* Kraftwerk mit Kühlturm */
    const px = 2.1;
    lathe(scene, [[0.001, 0], [0.6, 0], [0.44, 0.5], [0.36, 0.95], [0.42, 1.35], [0.37, 1.36], [0.001, 1.25]], '#7c8a9a', [px, ground, -0.2], 'matte');
    box(scene, [0.75, 0.5, 0.5], '#8a6a58', [px - 0.45, ground + 0.25, 0.35], 'matte', 0.1);
    const steam = scene.add(cloud(14));

    /* Sonne */
    const sunPos = [1.2, 1.55, -0.3];
    scene.add(models.sun({ pos: sunPos, scale: 0.28 }));
    const rays = [0, 1, 2].map(() => scene.add(models.beam('#ffd860', 0.025)));

    const lineA = wire(scene, [[wx, ground + 0.15, 0.5], [-1.4, ground + 0.12, 0.7], [-0.65, ground + 0.2, 0.5]], 0.04, CABLE);
    const lineB = wire(scene, [[px - 0.6, ground + 0.15, 0.65], [1.2, ground + 0.12, 0.7], [0.65, ground + 0.2, 0.5]], 0.04, CABLE);
    const flows = [lineA, lineB].map((l) => kit.flow(scene, l.map((p) => [p[0], p[1], p[2] + 0.1]), { count: 6, size: 0.26, color: '#ffe46a', speed: 0.4, kind: 'glow' }));

    decor(scene, 36);
    scene.label('Windrad', [wx, ground + 3.05, 0.2]);
    scene.label('Sonne', [sunPos[0], 1.9, -0.3]);
    scene.label('Solarzellen', [0.65, ground + 1.55, 0.65]);
    scene.label('Kraftwerk', [px, ground - 0.7, 0.5]);
    scene.label('Zuhause', [0, ground - 0.7, 0.5]);
    return (t) => {
      const q = t % 12;
      rotor.rot[2] = -t * 1.8;
      for (let i = 0; i < 14; i++) {
        const f = (t * 0.2 + i / 14) % 1;
        steam.set(i, [px + f * 0.35 + Math.sin(i * 2.4) * 0.15, ground + 1.4 + f * 1.0, -0.2], 0.35 + f * 0.45, '#dce8f0', Math.sin(f * Math.PI) * 0.35);
      }
      rays.forEach((r, i) => r.set([sunPos[0] - 0.25 + i * 0.1, sunPos[1] - 0.28, -0.2], [0.25 + i * 0.22, ground + 1.62 - i * 0.17, 0.6], smooth(0.3, 1.8, q), 0.8, t));
      flows.forEach((f) => f(t));
      const on = smooth(2.2, 3.2, q) * (1 - smooth(11.2, 11.9, q));
      windowMat.color = V.lerp([0.17, 0.21, 0.26], [1, 0.82, 0.38], on);
      windowGlow.set(0, [-0.25, ground + 0.55, 0.6], 1.3, '#ffc860', on * 0.45);
    };
  }

  /* ---------- 7. Vorsicht ---------- */
  function vorsicht(scene) {
    /* oben links: Steckdose */
    const sock = scene.add(node({ pos: [-1.45, 1.05, 0] }));
    box(sock, [1.35, 1.35, 0.25], '#8a98a4', [0, 0, -0.1], 'matte', 0.2);
    const face = sock.add(node({ rot: [Math.PI / 2, 0, 0] }));
    lathe(face, [[0.001, 0], [0.5, 0], [0.5, 0.06], [0.45, 0.08], [0.001, 0.08]], '#b4bec6', [0, 0, 0], 'matte');
    for (const x of [-0.2, 0.2]) ball(sock, '#101418', [x, 0, 0.1], [0.09, 0.09, 0.05], 'matte');
    const spark = sock.add(cloud(10));

    /* oben rechts: Föhn und Wasser */
    const wet = scene.add(node({ pos: [1.45, 1.05, 0] }));
    ball(wet, '#a05a90', [-0.1, 0.25, 0], [0.5, 0.32, 0.32]);
    rod(wet, [0.15, 0.25, 0], [0.7, 0.25, 0], 0.2, '#a05a90');
    rod(wet, [-0.25, 0.1, 0], [-0.45, -0.4, 0], 0.13, '#6a3a66');
    const drops = wet.add(cloud(16));
    tube(wet, [[-0.7, -0.55, 0], [-0.35, -0.7, 0], [0.1, -0.55, 0], [0.45, -0.7, 0], [0.75, -0.55, 0]], 0.07, '#4fb4f0', 'flat');

    /* unten links: Kurzschluss */
    const short = scene.add(node({ pos: [-1.45, -1.3, 0] }));
    battery(short, [0, -0.25, 0], { scale: 0.6 });
    const hot = mat({ color: '#c9783c', flat: true });
    tube(short, [[-0.62, -0.25, 0], [-0.9, 0.05, 0], [-0.55, 0.42, 0], [0, 0.5, 0], [0.55, 0.42, 0], [0.9, 0.05, 0], [0.63, -0.25, 0]], 0.055, hot);
    const heat = short.add(cloud(7));

    /* unten rechts: kleine Batterie mit Lämpchen */
    const good = scene.add(node({ pos: [1.45, -1.3, 0] }));
    battery(good, [0, -0.35, 0], { scale: 0.5 });
    const a = wire(good, [[-0.52, -0.35, 0], [-0.85, -0.35, 0], [-0.85, 0.1, 0], [-0.15, 0.1, 0]], 0.045);
    const b = wire(good, [[0.15, 0.1, 0], [0.85, 0.1, 0], [0.85, -0.35, 0], [0.53, -0.35, 0]], 0.045);
    const lamp = bulb(good, [0, 0.14, 0], 0.55);
    const e = electrons(good, [a, path([[-0.15, 0.1, 0], [0.15, 0.1, 0]]), b], { gap: 0.4, size: 0.18 });

    const marks = [[-0.65, 1.55], [2.2, 1.6], [-0.65, -0.75], [2.2, -0.75]]
      .map(([x, y], i) => mark(scene, i === 3, [x, y, 0.6], 0.22));
    decor(scene, 37);
    scene.label('Steckdose: nie!', [-1.45, -0.1, 0.2]);
    scene.label('Wasser: Gefahr!', [1.45, -0.1, 0.2]);
    scene.label('Kurzschluss: heiß!', [-1.45, -2.4, 0.3]);
    scene.label('So ist es richtig', [1.45, -2.4, 0.3]);
    return (t) => {
      const q = t % 10;
      marks.forEach((m, i) => {
        const p = smooth(0.8 + i * 1.5, 1.3 + i * 1.5, q) * (1 - smooth(9.4, 10, q));
        m.visible = p > 0.01;
        m.setScale(Math.max(0.01, p * (1 + 0.1 * Math.sin(t * 4 + i))));
      });
      for (let i = 0; i < 10; i++) {
        const w = t * 1.3 + i * 0.31, f = w % 1, an = i * 2.4 + Math.floor(w) * 1.7;
        spark.set(i, [Math.cos(an) * f * 0.6, Math.sin(an) * f * 0.6, 0.3], 0.22, '#fff06a', (1 - f) * 0.9);
      }
      for (let i = 0; i < 16; i++) {
        const f = (t * 0.7 + i * 0.23) % 1;
        drops.set(i, [-0.65 + ((i * 0.41) % 1.35), 0.75 - f * 1.25, 0.35], 0.15, '#8fd4ff', Math.sin(f * Math.PI), 'bubble');
      }
      const warm = 0.65 + 0.35 * Math.sin(t * 3);
      hot.color = [1, 0.24 + 0.16 * warm, 0.08];
      for (let i = 0; i < 7; i++) {
        const an = Math.PI * (i / 6);
        heat.set(i, [-Math.cos(an) * 0.75, Math.sin(an) * 0.65 - 0.15, 0.1], 0.6, '#ff5420', 0.35 * warm);
      }
      lamp.shine(1);
      e.set2(t * 0.5);
    };
  }

  WW.addLesson({
    section: 'physik',
    topic: 'strom',
    id: 'stromkreis',
    title: 'Der Stromkreis',
    summary: 'Wie Strom fließt und die Lampe leuchtet',
    view: { radius: 1.75 },
    art: (scene) => {
      const g = scene.add(node());
      battery(g, [0, -0.85, 0], { scale: 0.65 });
      const a = wire(g, [[-0.68, -0.85, 0], [-1.35, -0.85, 0], [-1.35, 0.25, 0], [-0.25, 0.25, 0]]);
      const b = wire(g, [[0.25, 0.25, 0], [1.35, 0.25, 0], [1.35, -0.85, 0], [0.69, -0.85, 0]]);
      const lamp = bulb(g, [0, 0.35, 0], 0.95);
      const e = electrons(g, [a, path([[-0.25, 0.25, 0], [0.25, 0.25, 0]]), b]);
      return (t) => {
        lamp.shine(1);
        e.set2(t * 0.6);
        g.rot[1] = Math.sin(t * 0.35) * 0.35;
      };
    },
    steps: [
      {
        title: 'Was Strom alles kann',
        text: '<p><b>Strom</b> bringt Energie dahin, wo du sie brauchst.</p><p>Aus Strom wird <b>Licht</b>, <b>Bewegung</b>, <b>Wärme</b> oder ein <b>Ton</b>.</p>',
        fact: 'Auch in deinem Körper gibt es winzige elektrische Signale. Damit schicken deine Nerven Nachrichten.',
        scene: koennen, view: { radius: 2.95, pitch: 0.08, target: [0, -0.15, 0] },
      },
      {
        title: 'Die Batterie',
        text: '<p>Eine <b>Batterie</b> hat zwei Anschlüsse: den <b>Pluspol</b> und den <b>Minuspol</b>.</p><p>Am Minuspol drängen sich viele <b>Elektronen</b>. Das sind winzige Teilchen. Sie wollen zum Pluspol.</p>',
        fact: 'Elektronen sind so klein, dass man sie auch mit dem besten Lichtmikroskop nicht sehen kann. Hier sind sie riesig gemalt.',
        scene: batterie, view: { radius: 2.8, pitch: 0.08, target: [-0.3, -0.15, 0] },
      },
      {
        title: 'Der Stromkreis',
        text: '<p>Verbinden Drähte den Minuspol über eine Lampe mit dem Pluspol, entsteht ein <b>Stromkreis</b>.</p><p>Jetzt wandern die Elektronen vom <b>Minuspol</b> zum <b>Pluspol</b>. Die Lampe leuchtet!</p><p>Ist irgendwo eine Lücke, fließt kein Strom.</p>',
        fact: 'Die Elektronen stecken schon überall im Draht. Wird der Kreis geschlossen, setzen sich alle fast gleichzeitig in Bewegung.',
        scene: kreis, view: { radius: 2.9, pitch: 0.08, target: [0, -0.1, 0] },
      },
      {
        title: 'Der Schalter',
        text: '<p>Ein <b>Schalter</b> ist eine Lücke, die du öffnen und schließen kannst.</p><p><b>Schalter zu:</b> Der Kreis ist geschlossen, die Lampe leuchtet.</p><p><b>Schalter offen:</b> Der Strom ist unterbrochen.</p>',
        fact: 'Auch der Lichtschalter an der Wand öffnet oder schließt innen nur eine Lücke im Stromkreis.',
        scene: schalter, view: { radius: 2.95, pitch: 0.08, target: [-0.15, -0.1, 0] },
      },
      {
        title: 'Leiter und Nichtleiter',
        text: '<p>Stoffe, durch die Strom gut fließen kann, heißen <b>Leiter</b>. Dazu gehören <b>Metalle</b> wie Eisen und Kupfer.</p><p>Trockenes Holz, Plastik und Gummi sind <b>Nichtleiter</b>. Die Lampe bleibt aus.</p>',
        fact: 'Stromkabel sind innen aus Metall, meist Kupfer, und außen aus Kunststoff. Die Hülle schützt dich.',
        scene: leiter, view: { radius: 2.9, pitch: 0.08, target: [0, -0.1, 0] },
      },
      {
        title: 'Woher kommt der Strom?',
        text: '<p><b>Windräder</b> machen Strom aus Wind. <b>Solarzellen</b> machen Strom aus Sonnenlicht.</p><p>In vielen <b>Kraftwerken</b> treibt heißer Dampf eine große Maschine an. Leitungen bringen den Strom zu dir.</p>',
        fact: 'Die Maschine, die aus einer Drehung Strom macht, heißt Generator. Ein Fahrraddynamo ist ein kleiner Generator.',
        scene: woher, view: { radius: 3, pitch: 0.1, target: [0, -0.1, 0] },
      },
      {
        title: 'Vorsicht, Strom!',
        text: '<p>Strom aus der <b>Steckdose</b> ist <b>lebensgefährlich</b>! Stecke nie etwas hinein. Elektrogeräte dürfen nie ans Wasser.</p><p>Experimentiere nur mit <b>kleinen Batterien</b>. Verbinde ihre Pole nie direkt mit einem Draht: Draht und Batterie werden sehr heiß.</p>',
        fact: 'Hat jemand einen Stromschlag, fass ihn nicht an. Hole sofort Erwachsene oder rufe die 112. Und: Batterien niemals in den Mund nehmen!',
        scene: vorsicht, view: { radius: 2.85, pitch: 0.06, target: [0, -0.25, 0] },
      },
    ],
  });
})(window.WW);
