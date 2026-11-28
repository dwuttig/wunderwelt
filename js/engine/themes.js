/* Wunderwelt – die Welten: je Fachgebiet bzw. Thema ein eigener Hintergrund.
   index  = welches Bild der Hintergrund-Shader zeichnet (renderer.js)
   decor  = wie die schwebenden Deko-Punkte der Szenen aussehen
            (null = so, wie die Szene sie angibt)
   backdrop() = unscharfe 3D-Dinge weit hinten
   Die passenden Oberflächenfarben stehen in style.css unter [data-theme=…]. */
(function (WW) {
  'use strict';
  const { geo, node, mat, bubbles, random } = WW;

  const far = (o) => bubbles({ ...o, raw: true });

  /* Gemeinsames Bewegen: Dinge mit .spin drehen, mit .drift treiben */
  function animate(root, clouds) {
    root.update = (t, dt) => {
      clouds.forEach((c) => c.update(t));
      for (const c of root.children) {
        if (c.spin) c.rot[1] += c.spin * dt;
        if (c.drift) c.drift(t);
      }
    };
    return root;
  }

  /* ---------- Zellwelt (wie im Titelbild) ---------- */
  function zelle() {
    const root = node();
    const r = random(42);
    const grey = mat({ color: '#2c4048', rim: '#7f9aa6', opacity: 0.1, rimAlpha: 0.45, rimPower: 1.8, noise: 0.35, noiseScale: 2.5, spec: 0.15 });
    const hair = mat({ color: '#536a74', rim: '#93abb5', opacity: 0.22, rimAlpha: 0.35, spec: 0.1 });
    const ball = geo.sphere(1, 20, geo.wobble(0.06, 3, 5));
    const pill = geo.capsule(1.6, 0.55, 0.35);
    const spots = [[-8.5, 3, -2], [-7, -4.6, 1], [8.8, -2.2, -3], [7.4, 4.4, -5], [-2.5, 5.8, -8], [3.2, -5.6, -4], [-11, -0.5, -5], [10.5, 1.6, -1], [-4.5, -6.5, -3], [0.8, 7, -6]];
    spots.forEach((p, i) => {
      const n = root.add(node({ geo: i % 3 === 0 ? pill : ball, mat: grey, pos: p, rot: [r() * 3, r() * 3, r() * 3], scale: 0.45 + r() * 1.1 }));
      n.spin = (r() - 0.5) * 0.08;
    });
    for (let i = 0; i < 11; i++) {
      const y = (r() - 0.5) * 14, z = -3 - r() * 7, side = i % 2 ? 1 : -1;
      const pts = [0, 1, 2, 3, 4].map((k) => [side * (13 - k * (1.2 + r() * 1.4)), y + (r() - 0.5) * 4 + k * (r() - 0.5) * 2, z + (r() - 0.5) * 2]);
      root.add(node({ geo: geo.tube(pts, 0.025 + r() * 0.05, 60, 6), mat: hair }));
    }
    return animate(root, [
      root.add(far({ count: 70, inner: 5, outer: 15, size: 0.42, color: '#dfeef2', seed: 11, alpha: 0.5, speed: 0.5 })),
      root.add(far({ count: 26, inner: 6, outer: 13, size: 1.3, color: '#7fa6b5', seed: 23, kind: 'bokeh', alpha: 0.12, speed: 0.4 })),
    ]);
  }

  /* ---------- Garten: Blätter im Wind und Blütenstaub ---------- */
  function garten() {
    const root = node();
    const r = random(52);
    const blade = geo.computeNormals(geo.surface((u, v) => {
      const w = Math.sin(Math.PI * Math.pow(u, 0.75)) * 0.45, s = v * 2 - 1;
      return [u * 1.4 - 0.7, 0.2 * Math.sin(Math.PI * u) + 0.14 * s * s, s * w];
    }, 18, 8));
    const colors = ['#5fae3c', '#8cc83c', '#d8b83c'];
    for (let i = 0; i < 16; i++) {
      const n = root.add(node({ geo: blade, mat: mat({ color: colors[i % 3], rim: '#e8ffb0', opacity: 0.4, rimAlpha: 0.2, emissive: 0.05, spec: 0.1 }), scale: 0.35 + r() * 0.6 }));
      const x0 = r() * 26, y = (r() - 0.35) * 11, z = -1 - r() * 6, v = 0.25 + r() * 0.35, f = r() * 6;
      n.drift = (t) => {
        n.pos = [13 - ((x0 + t * v) % 26), y + Math.sin(t * v * 2 + f) * 0.8, z];
        n.rot = [0.9 + Math.sin(t * 0.7 + f) * 0.6, t * v * 0.8 + f, Math.sin(t * 0.9 + f) * 0.7];
      };
      n.drift(0);
    }
    return animate(root, [
      root.add(far({ count: 60, inner: 4, outer: 13, size: 0.18, color: '#ffeb8a', seed: 53, kind: 'glow', alpha: 0.9, speed: 1.2 })),
      root.add(far({ count: 18, inner: 6, outer: 13, size: 1.1, color: '#c8f070', seed: 54, kind: 'bokeh', alpha: 0.09, speed: 0.4 })),
    ]);
  }

  /* ---------- Lichtlabor: schwebende Glasprismen und Ringe ---------- */
  function licht() {
    const root = node();
    const r = random(62);
    const prism = geo.prism(1, 0.8);
    const ring = geo.torus(1, 0.035, 64, 8);
    const hues = ['#ff6a8a', '#ffb04a', '#6affb0', '#4ab8ff', '#b07aff'];
    [[-9, 3.2, -2], [8.6, 4, -4], [-7.5, -3.8, -1], [9.5, -3, -2], [-3, 5.6, -6], [4.5, -5.2, -5], [12, 0.5, -5], [-12, -0.8, -4]].forEach((p, i) => {
      const n = root.add(node({ geo: i % 2 ? ring : prism, mat: mat({ color: '#241c48', rim: hues[i % 5], opacity: 0.08, rimAlpha: 0.55, rimPower: 1.5, spec: 0.5 }), pos: p, rot: [r() * 2, r() * 3, r() * 2], scale: 0.7 + r() * 0.8 }));
      n.spin = (r() - 0.5) * 0.3;
    });
    return animate(root, hues.map((c, i) => root.add(far({ count: 10, inner: 5, outer: 13, size: 0.3, color: c, seed: 63 + i, kind: 'glow', alpha: 0.8, speed: 0.6 }))));
  }

  /* ---------- Chemielabor: Kolben mit leuchtenden Flüssigkeiten ---------- */
  function labor() {
    const root = node();
    const erlenmeyer = [[0.001, 0], [1, 0], [1.05, 0.12], [0.32, 1.6], [0.3, 2.3], [0.4, 2.42]];
    const rundkolben = [[0.001, 0], [0.55, 0.05], [0.92, 0.45], [0.98, 0.9], [0.75, 1.4], [0.28, 1.65], [0.26, 2.7], [0.36, 2.82]];
    const reagenz = [[0.001, 0], [0.22, 0.04], [0.3, 0.3], [0.3, 2.6], [0.38, 2.7]];
    const fill = [
      [[0.001, 0.05], [0.93, 0.08], [0.62, 0.8], [0.001, 0.8]],
      [[0.001, 0.05], [0.5, 0.1], [0.85, 0.5], [0.9, 0.95], [0.001, 0.95]],
      [[0.001, 0.05], [0.2, 0.08], [0.25, 0.35], [0.25, 1.5], [0.001, 1.5]],
    ];
    const shapes = [erlenmeyer, rundkolben, reagenz].map((p) => geo.lathe(p, 32));
    const liquids = fill.map((p) => geo.lathe(p, 32));
    const glass = mat({ color: '#9fd8e0', rim: '#d8faff', opacity: 0.05, rimAlpha: 0.4, spec: 0.5 });
    const colors = ['#e8588a', '#58d878', '#f0a83c', '#8a78f0', '#3cc8e8'];
    [[-10, 0, 1.15], [-8.1, 2, 0.85], [-6.7, 1, 0.9], [7, 2, 0.8], [8.5, 1, 1.1], [10.6, 0, 1], [-2.9, 2, 0.6], [3.4, 0, 0.55]].forEach(([x, kind, s], i) => {
      const g = root.add(node({ pos: [x, -5.5, -2 + (i % 3) * 0.6], scale: s }));
      g.add(node({ geo: liquids[kind], mat: mat({ color: colors[i % 5], rim: '#ffffff', opacity: 0.45, emissive: 0.15, rimAlpha: 0.2 }) }));
      g.add(node({ geo: shapes[kind], mat: glass, order: 0.5 }));
    });
    return animate(root, [
      root.add(far({ count: 50, inner: 4, outer: 14, size: 0.3, color: '#bff4ff', seed: 71, alpha: 0.5, speed: 0.8 })),
      root.add(far({ count: 14, inner: 6, outer: 12, size: 1.2, color: '#58c8d8', seed: 72, kind: 'bokeh', alpha: 0.08, speed: 0.4 })),
    ]);
  }

  /* ---------- Weltraum: ferne Planeten (Sterne zeichnet der Shader) ---------- */
  function weltraum() {
    const root = node();
    const ball = geo.sphere(1, 28);
    const planet = (pos, size, color, color2, ringed) => {
      const g = root.add(node({ pos, scale: size, rot: [0.35, 0, -0.35] }));
      g.add(node({ geo: ball, mat: mat({ color, color2, blend: 3, rim: '#303860', sun: [-0.7, 0.35, 0.5], spec: 0 }) }));
      if (ringed) g.add(node({ geo: geo.ring(1.35, 2), mat: mat({ color: '#a89878', rim: '#c8b898', opacity: 0.3, emissive: 0.15, spec: 0 }) }));
      g.spin = 0.03;
    };
    planet([9, 4.2, -4], 0.75, '#c88a58', '#e8c090', true);
    planet([-10, -3.8, -3], 0.55, '#4a78b8', '#88b8d8', false);
    planet([-6.5, 5, -8], 0.35, '#b85848', '#d88868', false);
    return animate(root, [root.add(far({ count: 70, inner: 5, outer: 15, size: 0.14, color: '#e8f0ff', seed: 81, kind: 'glow', alpha: 0.9, speed: 0.15 }))]);
  }

  /* ---------- Tafel: Kreidezeichnungen ---------- */
  function tafel() {
    const root = node();
    const circle = Array.from({ length: 17 }, (_, i) => [Math.cos(i / 16 * Math.PI * 2) * 0.6, Math.sin(i / 16 * Math.PI * 2) * 0.6]);
    const line = (...p) => p;
    /* Jede Zeichnung: Liste von Strichen aus [x, y]-Punkten */
    const drawings = {
      plus: [line([-0.6, 0], [0.6, 0]), line([0, -0.6], [0, 0.6])],
      gleich: [line([-0.55, 0.22], [0.55, 0.22]), line([-0.55, -0.22], [0.55, -0.22])],
      mal: [line([-0.07, 0], [0.07, 0])],
      dreieck: [line([-0.7, -0.5], [0.7, -0.5]), line([0.7, -0.5], [0, 0.65]), line([0, 0.65], [-0.7, -0.5])],
      quadrat: [line([-0.55, -0.55], [0.55, -0.55]), line([0.55, -0.55], [0.55, 0.55]), line([0.55, 0.55], [-0.55, 0.55]), line([-0.55, 0.55], [-0.55, -0.55])],
      kreis: [circle],
    };
    const chalk = ['#f4f4e8', '#ffe27a', '#9fdcff', '#ffb0b8'].map((c) => mat({ color: c, flat: true, opacity: 0.17, noise: 0 }));
    const r = random(91);
    [['plus', -9.6, 4.4], ['kreis', -7.2, 2], ['dreieck', -10, -1.2], ['gleich', -7.6, -4.4], ['dreieck', 9.4, 4.6], ['kreis', 7.4, 1.8], ['plus', 10.2, -1.4], ['quadrat', 7.8, -4.5],
      ['quadrat', -3.6, 5.7], ['mal', 0.4, 5.9], ['plus', 4, 5.6], ['gleich', -2.8, -5.8], ['dreieck', 3, -5.8], ['kreis', -13, 2], ['quadrat', 13, 1.2]].forEach(([name, x, y], i) => {
      const g = root.add(node({ pos: [x, y, -1], rot: [0, 0, (r() - 0.5) * 0.45], scale: 0.7 + r() * 0.45 }));
      for (const stroke of drawings[name]) {
        const pts = stroke.map(([a, b]) => [a, b, 0]);
        /* Gerade Striche bekommen Zwischenpunkte, damit sie gerade bleiben */
        const full = pts.length === 2 ? [pts[0], WW.V.lerp(pts[0], pts[1], 0.5), pts[1]] : pts;
        g.add(node({ geo: geo.tube(full, name === 'mal' ? 0.13 : 0.045, 40, 6), mat: chalk[i % 4] }));
      }
    });
    return animate(root, [root.add(far({ count: 40, inner: 4, outer: 13, size: 0.07, color: '#ffffff', seed: 92, kind: 'glow', alpha: 0.5, speed: 0.4 }))]);
  }

  /* ---------- Körper: schwebende Blutkörperchen ---------- */
  function koerper() {
    const root = node();
    const r = random(101);
    const disc = geo.sphere(1, 20, (d) => 1 - 0.35 * Math.pow(Math.abs(d[1]), 3) * 0 - 0.25 * Math.exp(-(d[0] * d[0] + d[2] * d[2]) * 6));
    for (let i = 0; i < 16; i++) {
      const n = root.add(node({ geo: disc, mat: mat({ color: '#c8303c', rim: '#ff9a90', opacity: 0.2, rimAlpha: 0.35, spec: 0.15 }), scale: [0.8, 0.3, 0.8] }));
      n.scale = n.scale.map((v) => v * (0.5 + r() * 0.8));
      const x0 = r() * 28, y = (r() - 0.5) * 13, z = -1 - r() * 7, v = 0.4 + r() * 0.5, f = r() * 6;
      n.drift = (time) => {
        n.pos = [((x0 + time * v) % 28) - 14, y + Math.sin(time * 0.6 + f) * 0.7, z];
        n.rot = [time * 0.3 + f, f, time * 0.2];
      };
      n.drift(0);
    }
    return animate(root, [root.add(far({ count: 40, inner: 5, outer: 13, size: 0.25, color: '#ffb0a0', seed: 102, alpha: 0.45, speed: 0.7 }))]);
  }

  /* ---------- Werkstatt: Zahnräder aus Ringen ---------- */
  function werkstatt() {
    const root = node();
    const ring = geo.torus(1, 0.09, 64, 8);
    const tooth = geo.roundedBox(0.26, 0.2, 0.2, 0.2, 8);
    const brass = mat({ color: '#6a88b0', rim: '#c8e0ff', opacity: 0.22, rimAlpha: 0.4, spec: 0.3 });
    [[-10, 3.8, 1.4], [-8.2, 2.1, 0.8], [9.6, -3.8, 1.6], [7.4, -5, 0.9], [10, 4.4, 0.7], [-9, -4.8, 0.8]].forEach(([x, y, size], i) => {
      const g = root.add(node({ pos: [x, y, -2], scale: size, rot: [Math.PI / 2, 0, 0] }));
      const wheel = g.add(node());
      wheel.add(node({ geo: ring, mat: brass }));
      wheel.add(node({ geo: ring, mat: brass, scale: 0.35 }));
      for (let k = 0; k < 10; k++) {
        const a = k / 10 * Math.PI * 2;
        wheel.add(node({ geo: tooth, mat: brass, pos: [Math.cos(a) * 1.13, 0, Math.sin(a) * 1.13], rot: [0, -a, 0] }));
      }
      g.drift = (time) => { wheel.rot[1] = time * 0.15 * (i % 2 ? 1 : -1) / size; };
    });
    return animate(root, [root.add(far({ count: 30, inner: 5, outer: 13, size: 0.14, color: '#ffd27a', seed: 111, kind: 'glow', alpha: 0.7, speed: 0.8 }))]);
  }

  /* ---------- Himmel, Landschaft, Vulkanland ---------- */
  const air = (color, seed, kind, size, alpha, speed) => () => {
    const root = node();
    return animate(root, [root.add(far({ count: 55, inner: 4, outer: 14, size, color, seed, kind, alpha, speed }))]);
  };
  const himmel = air('#ffffff', 121, 'bubble', 0.2, 0.45, 1);
  const erde = air('#ffe2b0', 131, 'glow', 0.13, 0.7, 0.8);
  const vulkan = air('#ff8a30', 141, 'glow', 0.18, 1, 1.8);

  WW.themes = {
    zelle: { index: 0, backdrop: zelle, decor: null },
    garten: { index: 1, backdrop: garten, decor: { kind: 'glow', color: '#fff09a', size: 0.8, alpha: 0.9 } },
    licht: { index: 2, backdrop: licht, decor: { kind: 'glow', color: '#d8c8ff', size: 0.7, alpha: 0.8 } },
    labor: { index: 3, backdrop: labor, decor: { kind: 'bubble', color: '#c8f8ff', size: 1, alpha: 0.8 } },
    weltraum: { index: 4, backdrop: weltraum, decor: { kind: 'glow', color: '#ffffff', size: 0.45, alpha: 1 } },
    tafel: { index: 5, backdrop: tafel, decor: { kind: 'glow', color: '#fffbe8', size: 0.3, alpha: 0.55 } },
    koerper: { index: 6, backdrop: koerper, decor: { kind: 'bubble', color: '#ffc8b8', size: 0.9, alpha: 0.7 } },
    werkstatt: { index: 7, backdrop: werkstatt, decor: { kind: 'glow', color: '#ffd890', size: 0.6, alpha: 0.7 } },
    himmel: { index: 8, backdrop: himmel, decor: { kind: 'bubble', color: '#ffffff', size: 0.9, alpha: 0.6 } },
    erde: { index: 9, backdrop: erde, decor: { kind: 'glow', color: '#ffe8c0', size: 0.5, alpha: 0.7 } },
    vulkan: { index: 10, backdrop: vulkan, decor: { kind: 'glow', color: '#ffa040', size: 0.6, alpha: 0.9 } },
  };
})(window.WW);
