/* Unterthema: Biologie › Pflanzen › Wachsen (2D-Bühne, Seitenansichten und Schnitte) */
(function (WW) {
  'use strict';
  const { models, geo, node, bubbles, random, smooth, mix } = WW;
  const { skin, once, leaf, stemMat } = models;

  const ball = () => once('ball40', () => geo.sphere(1, 40));

  /* ---------- 2D-Bausteine (lokal, auf WW.flat) ---------- */
  const F = WW.flat;
  const TAU = Math.PI * 2;
  const sm = WW.smooth;
  const lerp2 = (a, b, f) => [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
  const at3 = (p) => [p[0], p[1], 0];
  const fade = (ctx, a) => { ctx.globalAlpha = a * (ctx.alpha0 === undefined ? 1 : ctx.alpha0); };

  /* weiche Kurve durch Punkte; at(cv, f) = Punkt beim Bruchteil f der Länge */
  function spline(pts, per = 10) {
    const out = [], n = pts.length - 1;
    for (let i = 0; i < n; i++) {
      const a = pts[Math.max(0, i - 1)], b = pts[i], c = pts[i + 1], d = pts[Math.min(n, i + 2)];
      for (let k = 0; k < per; k++) {
        const f = k / per;
        out.push([0, 1].map((j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * f + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * f * f + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * f * f * f)));
      }
    }
    out.push([pts[n][0], pts[n][1]]);
    const len = [0];
    for (let i = 1; i < out.length; i++) len.push(len[i - 1] + Math.hypot(out[i][0] - out[i - 1][0], out[i][1] - out[i - 1][1]));
    return { p: out, len, total: len[len.length - 1] };
  }
  function at(cv, f) {
    const d = Math.min(1, Math.max(0, f)) * cv.total;
    let i = 1;
    while (i < cv.len.length - 1 && cv.len[i] < d) i++;
    const s = cv.len[i] - cv.len[i - 1] || 1;
    return lerp2(cv.p[i - 1], cv.p[i], Math.min(1, Math.max(0, (d - cv.len[i - 1]) / s)));
  }

  /* Schlauch, der wächst: n.g = 0..1; Breite w0 am Anfang, w1 an der Spitze */
  function tube(cv, w0, w1, color, o = {}) {
    const n = F.path(null, o);
    n.g = o.g === undefined ? 1 : o.g;
    n.draw = (ctx) => {
      if (n.g < 0.004) return;
      const end = n.g * cv.total, pts = [];
      for (let i = 0; i < cv.p.length; i++) { if (cv.len[i] <= end) pts.push(cv.p[i]); else { pts.push(at(cv, n.g)); break; } }
      if (pts.length < 2) return;
      const m = pts.length - 1, path = () => { ctx.beginPath(); pts.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); };
      ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      path(); ctx.strokeStyle = F.rgba(color, 0.16); ctx.lineWidth = (w0 + w1) * 1.1; ctx.stroke();
      ctx.strokeStyle = color;
      for (let i = 1; i <= m; i++) { ctx.lineWidth = w0 + (w1 - w0) * (i / m); ctx.beginPath(); ctx.moveTo(pts[i - 1][0], pts[i - 1][1]); ctx.lineTo(pts[i][0], pts[i][1]); ctx.stroke(); }
      path(); ctx.strokeStyle = F.shade(color, 0.55); fade(ctx, 0.4); ctx.lineWidth = Math.max(w0, w1) * 0.22; ctx.stroke();
    };
    return n;
  }

  /* leuchtende Ellipse (Samen, Zellen, Beeren): x, y, rx, ry, Farbe (nur #hex) */
  function ell(ctx, x, y, rx, ry, color, o = {}) {
    ctx.save(); ctx.translate(x, y); if (o.rot) ctx.rotate(o.rot); ctx.scale(rx, ry);
    const g = ctx.createRadialGradient(-0.3, 0.35, 0.05, 0, 0, 1);
    g.addColorStop(0, F.shade(color, 0.6)); g.addColorStop(0.5, color); g.addColorStop(1, F.shade(color, -0.3));
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, 1, 0, TAU); ctx.fill();
    if (o.rim) { ctx.lineWidth = o.rimW || 0.07; ctx.strokeStyle = o.rim; ctx.stroke(); }
    ctx.restore();
  }
  function blob(o = {}) {
    const n = F.path(null, o);
    n.rx = o.rx || 0.3; n.ry = o.ry || 0.2; n.color = o.color || '#c98a4e'; n.rim = o.rim || null;
    n.draw = (ctx) => ell(ctx, 0, 0, n.rx, n.ry, n.color, { rim: n.rim });
    return n;
  }

  /* Blatt: Stiel bei (0,0), zeigt nach +x, Länge 1 (Größe über scale) */
  function leafShape(ctx, w) {
    ctx.beginPath(); ctx.moveTo(0, 0);
    ctx.bezierCurveTo(0.18, w * 1.1, 0.7, w, 1, 0);
    ctx.bezierCurveTo(0.7, -w * 0.95, 0.18, -w * 1.1, 0, 0);
    ctx.closePath();
  }
  function leaf2(o = {}) {
    const n = F.path(null, o);
    const c1 = o.c1 || '#3d9a3c', c2 = o.c2 || '#a8ea6c', w = o.w || 0.3;
    n.draw = (ctx) => {
      leafShape(ctx, w);
      ctx.strokeStyle = F.rgba(c2, 0.16); ctx.lineWidth = 0.1; ctx.lineJoin = 'round'; ctx.stroke();
      const g = ctx.createLinearGradient(0, 0, 1, 0);
      g.addColorStop(0, c1); g.addColorStop(1, c2);
      ctx.fillStyle = g; ctx.fill();
      ctx.strokeStyle = 'rgba(232,255,190,0.55)'; ctx.lineWidth = 0.025; ctx.stroke();
      ctx.strokeStyle = 'rgba(232,255,180,0.7)'; ctx.lineCap = 'round';
      ctx.lineWidth = 0.03; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0.94, 0); ctx.stroke();
      ctx.lineWidth = 0.014; ctx.beginPath();
      for (const x of [0.26, 0.5, 0.72]) {
        const d = 0.16 * (1.1 - x * 0.5) * (w / 0.3);
        ctx.moveTo(x, 0); ctx.lineTo(x + 0.16, d); ctx.moveTo(x, 0); ctx.lineTo(x + 0.16, -d);
      }
      ctx.stroke();
    };
    return n;
  }

  /* Erde im Schnitt: Oberfläche bei y = top, reicht weit nach unten und zu den Seiten */
  function ground(top) {
    const g = F.group({ order: -5 });
    const W = 14, D = 10;
    g.add(F.path((ctx) => {
      const gr = ctx.createLinearGradient(0, top, 0, top - 4);
      gr.addColorStop(0, '#74503a'); gr.addColorStop(0.45, '#503325'); gr.addColorStop(1, '#2a1a12');
      ctx.fillStyle = gr; ctx.fillRect(-W, top - D, 2 * W, D);
      ctx.strokeStyle = 'rgba(160,226,104,0.6)'; ctx.lineWidth = 0.06; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(-W, top); ctx.lineTo(W, top); ctx.stroke();
      ctx.strokeStyle = 'rgba(120,194,74,0.85)'; ctx.lineWidth = 0.035;
      const r = WW.random(77);
      ctx.beginPath();
      for (let x = -9; x < 9; x += 0.34 + r() * 0.3) {
        if (Math.abs(x) < 0.5) continue;
        const h = 0.14 + r() * 0.18, l = (r() - 0.5) * 0.18;
        ctx.moveTo(x, top); ctx.quadraticCurveTo(x + l * 0.4, top + h * 0.6, x + l, top + h);
      }
      ctx.stroke();
    }));
    const crumbs = g.add(F.cloud(240));
    const r = WW.random(131);
    for (let i = 0; i < 240; i++) crumbs.set(i, [(r() - 0.5) * 16, top - 0.06 - r() * 3.6], 0.14 + r() * 0.26, i % 3 ? '#c08458' : '#e8b484', 0.4);
    return g;
  }

  /* Sonne mit Hof */
  const sun2 = (pos, r = 0.4) => F.disc({ pos, r, color: '#ffc04a', glow: 0.6 });

  /* Lichtstrahl von a nach b: n.p = wie weit er schon reicht (0..1), n.t = Zeit für wandernde Funken */
  function ray(a, b, o = {}) {
    const n = F.path(null, o);
    n.p = 1; n.t = 0;
    const color = o.color || '#ffd27a', w = o.w || 0.05;
    n.draw = (ctx) => {
      if (n.p < 0.01) return;
      const e = lerp2(a, b, n.p);
      const g = ctx.createLinearGradient(a[0], a[1], e[0], e[1]);
      g.addColorStop(0, F.rgba(color, 0.08)); g.addColorStop(1, F.rgba(color, 0.8));
      ctx.lineCap = 'round'; ctx.strokeStyle = g;
      ctx.lineWidth = w * 3.2; fade(ctx, 0.28); ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(e[0], e[1]); ctx.stroke();
      ctx.lineWidth = w; fade(ctx, 1); ctx.stroke();
      for (let i = 0; i < 3; i++) {
        const f = (n.t * 0.3 + i / 3) % 1, p = lerp2(a, e, f);
        ctx.fillStyle = F.rgba('#fff4d0', 0.9 * Math.sin(f * Math.PI)); ctx.beginPath(); ctx.arc(p[0], p[1], w * 0.9, 0, TAU); ctx.fill();
      }
    };
    return n;
  }

  const glints = (scene, seed, color = '#eaffc8') => scene.add(F.sparkles({ count: 20, seed, color, size: 0.14, alpha: 0.55, spread: [4.2, 2.6] }));

  /* Blüte im Längsschnitt: Mitte bei (0,0), öffnet nach oben, Größe über scale.
     Felder: open 0..1, parts (Staubblätter und Stempel sichtbar 0..1), pollen 0..1, fall 0..1 (Blütenblätter fallen ab), glow (Narbe) */
  const TIPS = [0.5, 0.19, -0.26, -0.51, -0.39, 0.05, 0.43];
  function bloom(o = {}) {
    const n = F.path(null, o);
    n.open = o.open === undefined ? 1 : o.open;
    n.color = o.color || '#f39aa8';
    n.parts = 1; n.pollen = 1; n.fall = 0; n.glow = 0;
    n.draw = (ctx) => {
      const lift = (k) => Math.min(1.5, 1.45 - n.open * 1.2 + k), c = n.color, f = n.fall;
      const petal = (side, k, i) => {
        ctx.save();
        ctx.translate(side * f * (0.25 + i * 0.12), -f * f * (2.6 + (i % 3) * 0.5));
        ctx.rotate((side > 0 ? lift(k) : Math.PI - lift(k)) + side * f * (0.6 + i * 0.3));
        fade(ctx, 0.92 * (1 - sm(0.55, 0.9, f)));
        ctx.scale(1.3, 1.3); leafShape(ctx, 0.36);
        const g = ctx.createLinearGradient(0, 0, 1, 0);
        g.addColorStop(0, F.shade(c, -0.18)); g.addColorStop(0.6, c); g.addColorStop(1, F.shade(c, 0.5));
        ctx.fillStyle = g; ctx.fill();
        ctx.strokeStyle = F.shade(c, 0.6); ctx.lineWidth = 0.025; ctx.stroke();
        ctx.restore();
      };
      ctx.lineCap = 'round';
      petal(-1, 0.55, 0); petal(1, 0.55, 1);
      if (n.parts > 0.02) {
        fade(ctx, n.parts);
        ctx.strokeStyle = '#ffe8b8'; ctx.lineWidth = 0.035;
        TIPS.forEach((x) => { ctx.beginPath(); ctx.moveTo(x * 0.3, 0.12); ctx.quadraticCurveTo(x * 0.4, 0.5, x, 0.78); ctx.stroke(); });
        TIPS.forEach((x, i) => {
          ell(ctx, x, 0.83, 0.07, 0.115, '#ffcc3f', { rot: x * 0.5 });
          if (n.pollen > 0.02) { ctx.fillStyle = F.rgba('#ffd23f', 0.8 * n.pollen); [[-0.1, 0.05], [0.1, 0.12], [0.02, 0.2]].forEach(([dx, dy], j) => { ctx.beginPath(); ctx.arc(x + dx, 0.83 + dy + (j + i) % 2 * 0.03, 0.03, 0, TAU); ctx.fill(); }); }
        });
        ctx.strokeStyle = '#a8d870'; ctx.lineWidth = 0.11; ctx.beginPath(); ctx.moveTo(0, 0.3); ctx.lineTo(0, 1.0); ctx.stroke();
        if (n.glow > 0.02) {
          const g = ctx.createRadialGradient(0, 1.07, 0, 0, 1.07, 0.7);
          g.addColorStop(0, F.rgba('#fff2a0', 0.8 * n.glow)); g.addColorStop(1, F.rgba('#fff2a0', 0));
          ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 1.07, 0.7, 0, TAU); ctx.fill();
        }
        ell(ctx, 0, 1.07, 0.15, 0.085, '#d8e860');
      }
      fade(ctx, 1);
      ell(ctx, 0, 0.12, 0.24, 0.3, '#8cc860', { rim: 'rgba(232,255,190,0.5)', rimW: 0.05 });
      ell(ctx, 0, 0.1, 0.09, 0.09, '#fff0c0');
      petal(-1, 0, 2); petal(1, 0, 3);
    };
    return n;
  }

  /* ---------- Die Pflanze (Seitenansicht, Erde bei y = -0.5) ---------- */
  const SEED = [0, -1.15];
  const STEM = [[0, -1.1], [0.16, -0.7], [0.02, -0.2], [-0.08, 0.55], [0.07, 1.25], [0, 1.9]];
  const ROOT = [[0, -1.25], [-0.08, -1.65], [0.07, -2.05], [-0.03, -2.55]];
  const SIDE = [
    [[-0.05, -1.55], [-0.5, -1.7], [-0.95, -2.05], [-1.15, -2.35]],
    [[0.02, -1.75], [0.5, -1.9], [0.85, -2.3], [1.2, -2.45]],
    [[0, -2.0], [-0.35, -2.2], [-0.55, -2.5]],
  ];
  const LEAVES = [
    { at: 0.5, side: 1, size: 0.75, from: 0.5 },
    { at: 0.66, side: -1, size: 0.85, from: 0.66 },
    { at: 0.82, side: 1, size: 0.7, from: 0.82 },
    { at: 0.9, side: -1, size: 0.55, from: 0.9 },
  ];
  const GROUND = -0.5;
  const cvStem = spline(STEM), cvRoot = spline(ROOT), cvSide = SIDE.map((p) => spline(p));
  const rootColor = '#ecd3a6';

  /* Ganze Pflanze. set({ root, stem, seedLeaves, bud, open }) mit Werten 0..1 */
  function plant(scene) {
    const roots = [tube(cvRoot, 0.15, 0.05, rootColor), ...cvSide.map((c) => tube(c, 0.07, 0.025, rootColor))].map((r) => scene.add(r));
    const seed = scene.add(blob({ pos: SEED, rx: 0.3, ry: 0.22, rot: 0.5, color: '#c98a4e' }));
    const starters = [1, -1].map(() => scene.add(leaf2({ c1: '#4fa83e', c2: '#b6f078' })));
    const leaves = LEAVES.map((l) => ({ ...l, n: scene.add(leaf2()) }));
    const stem = scene.add(tube(cvStem, 0.19, 0.09, '#79b84e'));
    const top = scene.add(bloom({ open: 0 }));
    top.parts = 0;
    return {
      seed, top, roots,
      set({ root = 0, stem: s = 0, seedLeaves = 0, bud = 0, open = 0, size = 1 }) {
        roots[0].g = root;
        roots.slice(1).forEach((r, i) => { r.g = Math.max(0, Math.min(1, (root - 0.45 - i * 0.12) / 0.45)); });
        stem.g = s;
        const base = at(cvStem, Math.min(s, 0.42));
        starters.forEach((n, i) => {
          const lift = mix(1.35, 0.25, seedLeaves);
          n.visible = s > 0.15;
          n.pos = at3(base);
          n.rot = i === 0 ? lift : Math.PI - lift;
          n.scale = 1.4 * (0.18 + 0.28 * seedLeaves);
        });
        leaves.forEach((l) => {
          const g = sm(l.from, l.from + 0.18, s);
          l.n.visible = g > 0.02;
          l.n.pos = at3(at(cvStem, l.at));
          const lift = mix(1.2, 0.3, g);
          l.n.rot = l.side > 0 ? lift : Math.PI - lift;
          l.n.scale = 1.4 * 0.9 * l.size * g * size;
        });
        top.visible = bud > 0.02;
        top.pos = at3(at(cvStem, s));
        top.scale = 0.55 * bud;
        top.open = open;
        top.parts = sm(0.3, 0.7, open);
      },
    };
  }

  /* fallende Wassertropfen */
  function drops(scene, count, seed) {
    const c = scene.add(F.cloud(count, { order: 2 }));
    const r = random(seed);
    const list = Array.from({ length: count }, () => ({ x: (r() - 0.5) * 3.6, p: r(), s: 0.16 + r() * 0.2 }));
    return (t, strength = 1, from = 1.8, to = -1.2) => list.forEach((d, i) => {
      const f = (d.p + t * 0.32) % 1;
      c.set(i, [d.x * (1 - f * 0.55), mix(from, to, f)], d.s, '#a8e4ff', Math.sin(f * Math.PI) * strength);
    });
  }

  /* ---------- 1. Der Samen (aufgeschnitten) ---------- */
  function samen(scene) {
    const g = scene.add(F.group({ rot: 0.2 }));
    g.add(F.path((ctx) => {
      ell(ctx, 0, 0, 2, 1.4, '#c98a4e', { rim: 'rgba(255,224,176,0.7)', rimW: 0.05 });
      ell(ctx, 0, 0, 1.82, 1.24, '#e0a868');
      ell(ctx, 0.3, -0.1, 1.5, 0.98, '#ffe2a0');
    }));
    const baby = g.add(F.group({ pos: [-0.85, 0.05] }));
    baby.add(tube(spline([[-0.45, -0.55], [-0.25, -0.15], [0, 0.15], [0.25, 0.3]]), 0.34, 0.17, '#b4e070'));
    const l1 = baby.add(leaf2({ pos: [0.2, 0.28], rot: -0.9, scale: 0.8, c1: '#5aae3e', c2: '#c4f488' }));
    const l2 = baby.add(leaf2({ pos: [0.2, 0.28], rot: -1.9, scale: 0.65, c1: '#5aae3e', c2: '#c4f488' }));
    glints(scene, 151);
    scene.label('Schale', [0.5, 1.33, 0]);
    scene.label('Winzige Pflanze', [-0.75, 0.55, 0]);
    scene.label('Vorrat zum Essen', [0.9, -0.2, 0]);
    return (t) => {
      g.rot = 0.2 + Math.sin(t * 0.35) * 0.04;
      l1.rot = -(0.9 + Math.sin(t * 1.3) * 0.08);
      l2.rot = -(1.9 - Math.sin(t * 1.3 + 1) * 0.08);
    };
  }

  /* ---------- 2. Aufwachen ---------- */
  function erwachen(scene) {
    scene.add(ground(GROUND));
    const p = plant(scene);
    p.set({});
    const water = drops(scene, 70, 161);
    const warm = scene.add(F.cloud(1, { order: 1 }));
    const s = scene.add(sun2([-2.3, 1.7], 0.38));
    glints(scene, 151);
    scene.label('Wasser', [1.3, 0.8, 0]);
    scene.label('Wärme', s, [0, 0.45, 0]);
    const l = scene.label('Samen', [0, -0.85, 0]);
    const crack = scene.add(F.line([-0.05, -1.07], [0.18, -1.2], { color: '#fff0c8', w: 0.035, order: 1 }));
    return (t) => {
      const wake = sm(2.5, 7, t);
      const k = 1 + wake * 0.4;
      p.seed.rx = 0.3 * k; p.seed.ry = 0.22 * k;
      crack.alpha = sm(5.5, 7, t);
      water(t, 0.9);
      warm.set(0, SEED, 1.4 + wake * 0.5, '#ffbc60', wake * (0.5 + 0.12 * Math.sin(t * 4)));
      l.setText(t < 4.5 ? 'Samen' : 'Er quillt auf');
    };
  }

  /* ---------- 3. Wurzel ---------- */
  function wurzel(scene) {
    scene.add(ground(GROUND));
    const p = plant(scene);
    glints(scene, 151);
    const tip = scene.add(F.cloud(1, { order: 2 }));
    const l = scene.label('Wurzel', [0, -1.5, 0]);
    scene.label('Samen', [0.1, -0.95, 0]);
    return (t) => {
      const g = sm(0.6, 7.5, t);
      p.set({ root: g });
      const end = at(cvRoot, g);
      tip.set(0, end, 0.7, '#fff2c8', g > 0.02 ? 0.85 : 0);
      l.target = [end[0] - 0.05, end[1] + 0.05, 0];
      l.visible = g > 0.15;
    };
  }

  /* ---------- 4. Spross ---------- */
  function spross(scene) {
    scene.add(ground(GROUND));
    const p = plant(scene);
    scene.add(sun2([-2.3, 2.1], 0.38));
    glints(scene, 151);
    const l = scene.label('Spross', [0, 0, 0]);
    const k = scene.label('Keimblätter', [0, 0, 0]);
    return (t) => {
      const g = sm(0.6, 6.5, t) * 0.42;
      const unfold = sm(5.5, 8, t);
      p.set({ root: 1, stem: g, seedLeaves: unfold });
      p.seed.rx = 0.3 - unfold * 0.14; p.seed.ry = 0.22 - unfold * 0.1;
      const end = at(cvStem, g);
      const mid = at(cvStem, g * 0.6);
      l.target = [mid[0] - 0.12, mid[1], 0];
      l.visible = g > 0.12;
      k.target = [end[0] + 0.55, end[1] + 0.15, 0];
      k.visible = unfold > 0.5;
    };
  }

  /* ---------- 5. Trinken ---------- */
  function trinken(scene) {
    scene.add(ground(GROUND));
    const p = plant(scene);
    glints(scene, 151);
    const total = 46;
    const c = scene.add(F.cloud(total, { order: 3 }));
    scene.label('Wurzeln saugen Wasser', [-1.15, -2.3, 0]);
    scene.label('Es steigt nach oben', [0.1, 0.1, 0]);
    scene.label('Bis in die Blätter', [-0.95, 1.0, 0]);
    return (t) => {
      p.set({ root: 1, stem: 0.95, seedLeaves: 1 });
      for (let i = 0; i < total; i++) {
        const f = (i / total + t * 0.14) % 1;
        let pos;
        if (f < 0.35) pos = at(cvSide[i % cvSide.length], 1 - f / 0.35);
        else if (f < 0.8) pos = at(cvStem, mix(0, LEAVES[i % 2].at, (f - 0.35) / 0.45));
        else {
          const l = LEAVES[i % 2], d = (f - 0.8) / 0.2 * l.size * 1.2, lift = 0.3 + 0.06;
          const b = at(cvStem, l.at);
          pos = [b[0] + l.side * Math.cos(lift) * d, b[1] + Math.sin(lift) * d];
        }
        c.set(i, pos, 0.24, '#a8e4ff', Math.min(1, Math.sin(f * Math.PI) * 3));
      }
    };
  }

  /* ---------- 6. Groß werden ---------- */
  function gross(scene) {
    scene.add(ground(GROUND));
    const p = plant(scene);
    const sunPos = [-2.2, 2.1];
    scene.add(sun2(sunPos, 0.4));
    const rays = [[-0.75, 0.85], [-0.5, 1.4], [-0.1, 2.0]].map((to) => scene.add(ray(sunPos, to, { w: 0.045 })));
    glints(scene, 151);
    const l = scene.label('Neue Blätter', [0, 0, 0]);
    const top = scene.label('Spitze wächst', [0, 0, 0]);
    return (t) => {
      const g = mix(0.42, 1, sm(0.8, 9, t));
      p.set({ root: 1, stem: g, seedLeaves: 1, bud: sm(8.5, 11, t) });
      rays.forEach((r, i) => { r.p = sm(0.3 + i * 0.2, 2.5 + i * 0.2, t); r.t = t; });
      const end = at(cvStem, g);
      top.target = [end[0], end[1] + 0.3, 0];
      top.visible = t < 8.5;
      const lp = at(cvStem, 0.66);
      l.target = [lp[0] - 0.9, lp[1] + 0.3, 0];
      l.visible = g > 0.85;
    };
  }

  /* ---------- 7. Blüte ---------- */
  function bluehen(scene) {
    scene.add(ground(GROUND));
    const p = plant(scene);
    scene.add(sun2([-2.3, 2.3], 0.4));
    glints(scene, 151);
    const l = scene.label('Knospe', p.top, [0.8, 0.3, 0]);
    return (t) => {
      const open = sm(2, 6.5, t);
      p.set({ root: 1, stem: 1, seedLeaves: 1, bud: 1 + open * 0.35, open });
      p.top.rot = Math.sin(t * 0.6) * 0.05;
      l.setText(open > 0.6 ? 'Blüte' : 'Knospe');
    };
  }

  const view = { radius: 2.75, target: [0, -0.15] };


  WW.addLesson({
    section: 'biologie',
    topic: 'pflanzen',
    id: 'wachsen',
    flat: true,
    title: 'Wachsen',
    summary: 'Vom Samen zur großen Pflanze',
    view: { radius: 1.8 },
    art: (scene) => {
      const g = scene.add(node({ pos: [0, -0.9, 0] }));
      g.add(node({ geo: ball(), mat: skin('#c98a4e', '#ffe0b0', 0.85, { emissive: 0.2 }), scale: [0.55, 0.4, 0.4], rot: [0, 0, 0.4] }));
      g.add(node({ geo: once('artStem', () => geo.tube([[0, 0.1, 0], [0.2, 0.7, 0], [-0.05, 1.2, 0], [0, 1.65, 0]], 0.11, 40, 12)), mat: stemMat() }));
      [0, Math.PI].forEach((a) => g.add(leaf({ pos: [0, 1.62, 0], rot: [0.5, a, 0.35], scale: 0.9 })));
      scene.add(bubbles({ count: 24, inner: 2.2, outer: 4.5, size: 0.22, color: '#eaffc8', seed: 171 }));
      return (t) => { g.rot[1] = Math.sin(t * 0.4) * 0.6; };
    },
    steps: [
      {
        title: 'Alles beginnt im Samen',
        text: '<p>In jedem <b>Samen</b> schläft eine winzige Pflanze. Man nennt sie <b>Keimling</b>.</p><p>Sie hat ihr eigenes Essenspaket dabei: einen <b>Vorrat</b> für die erste Zeit. Außen schützt sie eine harte <b>Schale</b>.</p>',
        fact: 'Manche Samen können sehr lange warten. Ein etwa 2000 Jahre alter Dattelkern ist tatsächlich noch gekeimt.',
        scene: samen, view: { radius: 2.4, target: [0, 0] }, still: 9,
      },
      {
        title: 'Der Samen wacht auf',
        text: '<p>Damit der Samen erwacht, braucht er <b>Wasser</b>, <b>Wärme</b> und <b>Luft</b>.</p><p>Er saugt sich voll und wird dicker. Bald platzt die Schale auf. Das nennt man <b>Keimen</b>.</p>',
        fact: 'Du kannst das selbst sehen: Lege Bohnen oder Kressesamen auf feuchte Watte.',
        scene: erwachen, view, still: 9,
      },
      {
        title: 'Zuerst kommt die Wurzel',
        text: '<p>Als Erstes wächst eine <b>Wurzel</b> nach unten in die Erde.</p><p>Sie hält die Pflanze fest und sucht <b>Wasser</b>.</p>',
        fact: 'Die Wurzel merkt, wo unten ist. Auch wenn der Samen verkehrt herum liegt, wächst sie nach unten.',
        scene: wurzel, view, still: 9,
      },
      {
        title: 'Der Spross streckt sich zum Licht',
        text: '<p>Dann schiebt sich der <b>Spross</b> nach oben, bis er aus der Erde schaut.</p><p>Die ersten kleinen Blätter heißen <b>Keimblätter</b>. Bis hierhin hat die Pflanze von ihrem Vorrat gelebt.</p>',
        fact: 'Pflanzen drehen sich zum Licht. Stell einen Topf ans Fenster und beobachte ihn ein paar Tage.',
        scene: spross, view, still: 9.5,
      },
      {
        title: 'Trinken mit den Wurzeln',
        text: '<p>Die Wurzeln nehmen <b>Wasser</b> und <b>Nährsalze</b> aus der Erde auf.</p><p>Durch feine Röhrchen im Stängel steigt alles nach oben bis in die Blätter.</p>',
        fact: 'Stelle eine weiße Blume in Wasser mit Lebensmittelfarbe. Nach einiger Zeit färben sich die Blütenblätter!',
        scene: trinken, view, still: 10,
      },
      {
        title: 'Größer und größer',
        text: '<p>Jetzt macht die Pflanze ihr Essen selbst, mit Hilfe von <b>Sonnenlicht</b>.</p><p>An den <b>Spitzen</b> entstehen immer neue Zellen. So wird sie länger und bekommt neue Blätter.</p>',
        fact: 'Manche Bambusarten wachsen fast einen Meter an einem einzigen Tag.',
        scene: gross, view, still: 12,
      },
      {
        title: 'Die Blüte öffnet sich',
        text: '<p>Ist die Pflanze groß genug, bildet sie eine <b>Knospe</b>. Daraus entfaltet sich eine <b>Blüte</b>.</p><p>Mit der Blüte kann die Pflanze neue Samen machen. Wie das geht, erfährst du im Thema <b>Vermehren</b>.</p>',
        fact: 'Auch Gräser und viele Bäume blühen. Ihre Blüten sind oft klein und unauffällig.',
        scene: bluehen, view: { radius: 3.2, target: [0, 0.35] }, still: 8,
      },
    ],
  });
})(window.WW);
