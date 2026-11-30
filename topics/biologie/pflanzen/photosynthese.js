/* Unterthema: Biologie › Pflanzen › Photosynthese (2D-Bühne, Seitenansichten und Schnitte) */
(function (WW) {
  'use strict';
  const { models, bubbles, random, smooth, mix } = WW;
  const { leaf } = models;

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
  const sun2 = (pos, r = 0.4) => F.disc({ pos, r, color: '#ffc04a', glow: 1.5, flat: true });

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

  /* ---------- Teilchen (rot = Sauerstoff, grau = Kohlenstoff, hellblau = Wasserstoff) ---------- */
  const RED = '#e5685c', GREY = '#7c8a92', HBLUE = '#bfe6f4';
  const molecule = (s, atoms, o = {}) => {
    const g = F.group({ scale: s, ...o });
    atoms.forEach(([x, y, r, c]) => g.add(F.disc({ pos: [x, y], r, color: c, glow: 0.12 })));
    return g;
  };
  const co2 = (s, o) => molecule(s, [[-1.35, 0, 0.8, RED], [1.35, 0, 0.8, RED], [0, 0, 0.85, GREY]], o);
  const o2 = (s, o) => molecule(s, [[-0.7, 0, 0.85, RED], [0.7, 0, 0.85, RED]], o);
  const h2o = (s, o) => molecule(s, [[0, 0, 1, RED], [-0.91, -0.7, 0.62, HBLUE], [0.91, -0.7, 0.62, HBLUE]], o);
  /* Traubenzucker, vereinfacht als Sechseck-Ring */
  function sugar(s, o = {}) {
    const g = F.group({ scale: s, ...o });
    const c = Array.from({ length: 6 }, (_, i) => [Math.cos(i * Math.PI / 3), Math.sin(i * Math.PI / 3)]);
    g.add(F.disc({ r: 1.7, color: '#ffd870', glow: 0.2, flat: true, alpha: 0.18 }));
    g.add(F.poly(c, { stroke: '#fff0c8', w: 0.2, close: true }));
    c.forEach((p) => g.add(F.disc({ pos: p, r: 0.34, color: '#ffcc55', glow: 0.25 })));
    return g;
  }

  /* Teilchenstrom entlang einer Kurve durch die Punkte path */
  function stream(scene, count, make, path, { speed = 0.18, spin = 1, wobble = 0.1, phase = 0, spread = 0.3 } = {}) {
    const cv = spline(path);
    const rnd = random(count * 7 + path.length);
    const items = Array.from({ length: count }, () => ({ n: scene.add(make()), side: (rnd() - 0.5) * 2 * spread, jit: (rnd() - 0.5) * 0.5 / count }));
    return (t, strength = 1) => items.forEach(({ n, side, jit }, i) => {
      const f = (((i / count + jit + t * speed + phase) % 1) + 1) % 1;
      const p = at(cv, f), q = at(cv, Math.min(1, f + 0.02)), p0 = at(cv, Math.max(0, f - 0.02));
      const dx = q[0] - p0[0], dy = q[1] - p0[1], len = Math.hypot(dx, dy) || 1;
      const off = side * Math.sin(Math.PI * f) + Math.sin(t * 2 + i * 2) * wobble;
      n.pos = [p[0] - dy / len * off, p[1] + dx / len * off, 0];
      n.rot = i + t * spin;
      n.alpha = Math.min(1, Math.sin(f * Math.PI) * 2.5) * strength;
    });
  }

  const rr = (ctx, x, y, w, h, r) => {
    r = Math.min(r, w / 2, h / 2);
    ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  };

  /* Chloroplast im Schnitt (Länge 2.8) mit Stapeln aus Blattgrün; n.work = 0..1 (Arbeit, leuchtet) */
  const GRANA = [[-0.9, -0.15, 5], [-0.4, 0.12, 6], [0.12, -0.12, 4], [0.62, 0.1, 6], [1.05, -0.1, 4]];
  function chloroplast(o = {}) {
    const n = F.path(null, o);
    n.work = 0;
    n.draw = (ctx) => {
      rr(ctx, -1.4, -0.72, 2.8, 1.44, 0.72);
      const g = ctx.createLinearGradient(0, 0.72, 0, -0.72);
      g.addColorStop(0, F.rgba('#4f9a3a', 0.5)); g.addColorStop(1, F.rgba('#a8e070', 0.4 + n.work * 0.3));
      ctx.fillStyle = g; ctx.fill();
      ctx.strokeStyle = '#8ad060'; ctx.lineWidth = 0.07; ctx.stroke();
      ctx.strokeStyle = 'rgba(200,255,150,0.4)'; ctx.lineWidth = 0.025; rr(ctx, -1.28, -0.6, 2.56, 1.2, 0.6); ctx.stroke();
      const col = F.mix('#3fa83a', '#c8ff80', n.work);
      GRANA.forEach(([x, y, k]) => {
        for (let i = 0; i < k; i++) {
          const yy = y + (i - (k - 1) / 2) * 0.115;
          rr(ctx, x - 0.21, yy - 0.04, 0.42, 0.08, 0.04);
          ctx.fillStyle = col; ctx.fill();
          ctx.strokeStyle = 'rgba(232,255,190,0.6)'; ctx.lineWidth = 0.012; ctx.stroke();
        }
      });
    };
    return n;
  }

  /* ---------- Die große Pflanze (Erde bei y = -1.2) ---------- */
  const BIGSTEM = spline([[0, -1.5], [0.12, -0.5], [-0.05, 0.5], [0, 1.35]]);
  const BIGROOTS = [[-0.8, -2.45], [0.05, -2.6], [0.85, -2.4]].map(([x, y]) => spline([[0, -1.4], [x * 0.4, -1.8], [x, y]]));
  const BIGLEAVES = [[-0.8, 1, 1.15, 0.28], [-0.25, -1, 1.25, 0.3], [0.4, 1, 1.05, 0.36], [0.85, -1, 0.9, 0.42]];
  const stemAtY = (y) => BIGSTEM.p.reduce((b, p) => (Math.abs(p[1] - y) < Math.abs(b[1] - y) ? p : b), BIGSTEM.p[0]);
  function bigPlant(scene) {
    scene.add(ground(-1.2));
    BIGROOTS.forEach((c) => scene.add(tube(c, 0.1, 0.03, '#ecd3a6')));
    const leaves = BIGLEAVES.map(([y, side, size, lift]) => scene.add(leaf2({ pos: at3(stemAtY(y)), rot: side > 0 ? lift : Math.PI - lift, scale: 1.4 * size * 0.92 })));
    scene.add(tube(BIGSTEM, 0.2, 0.1, '#79b84e'));
    const top = scene.add(bloom({ pos: [0, 1.35, 0], scale: 0.55 }));
    return { leaves, top };
  }

  /* Sonne und Strahlen, die auf Blätter treffen; die Strahlen kommen nacheinander */
  function sunlight(scene, sunPos, targets, w = 0.04) {
    scene.add(sun2(sunPos, 0.44));
    const glow = scene.add(F.cloud(targets.length, { order: 2 }));
    const rays = targets.map((to) => scene.add(ray(sunPos, to, { w })));
    return (t, start = 0.3) => rays.forEach((r, i) => {
      r.p = sm(start + i * 0.25, start + 2.2 + i * 0.25, t); r.t = t;
      glow.set(i, targets[i], 0.8 + 0.1 * Math.sin(t * 3 + i), '#fff2b0', r.p > 0.95 ? 0.55 : 0);
    });
  }

  /* ---------- 1. Selbst kochen ---------- */
  function koechin(scene) {
    bigPlant(scene);
    const light = sunlight(scene, [-2.3, 1.75], [[-1.0, 0.05], [-0.6, 1.1], [-0.25, 1.75]]);
    glints(scene, 211);
    scene.label('Sonne', [-2.3, 2.1, 0]);
    scene.label('Grüne Blätter', [1.15, -0.05, 0]);
    return (t) => light(t);
  }

  /* ---------- 2. Blattgrün ---------- */
  function blattgruen(scene) {
    const big = scene.add(leaf2({ pos: [-2.75, -1.0, 0], rot: 0.42, scale: 2.5, w: 0.34 }));
    const cell = scene.add(F.group({ pos: [1.55, 0.4, 0] }));
    cell.add(F.path((ctx) => {
      rr(ctx, -1.2, -1.2, 2.4, 2.4, 0.35);
      const g = ctx.createLinearGradient(0, -1.2, 0, 1.2);
      g.addColorStop(0, F.rgba('#a8d878', 0.42)); g.addColorStop(1, F.rgba('#d8f0a0', 0.3));
      ctx.fillStyle = g; ctx.fill();
      ctx.strokeStyle = 'rgba(232,255,192,0.8)'; ctx.lineWidth = 0.06; ctx.stroke();
    }));
    const green = [[-0.5, 0.6], [0.5, 0.4], [-0.45, -0.3], [0.5, -0.65], [0.1, 0.9], [-0.7, -0.82]]
      .map((p, i) => cell.add(chloroplast({ pos: p, scale: 0.3, rot: i * 1.1 })));
    cell.add(F.disc({ pos: [0.1, -0.05], r: 0.28, color: '#b9789a', glow: 0.2 }));
    const spot = [-1.45, -0.28];
    const z1 = scene.add(F.line(spot, [0.35, 1.6], { color: '#d9eef5', w: 0.025, glow: 0.4 }));
    const z2 = scene.add(F.line(spot, [0.35, -0.8], { color: '#d9eef5', w: 0.025, glow: 0.4 }));
    z1.alpha = z2.alpha = 0.6;
    const marker = scene.add(F.cloud(1, { order: 3 }));
    glints(scene, 211);
    scene.label('Blatt', [-2.1, -0.55, 0]);
    scene.label('Eine Blattzelle', [1.55, 1.6, 0]);
    scene.label('Chloroplast', [1.95, -0.2, 0]);
    return (t) => {
      green.forEach((g, i) => { g.rot = i * 1.1 + Math.sin(t * 0.5 + i) * 0.4; });
      marker.set(0, spot, 0.5 + 0.2 * Math.sin(t * 3), '#fff2b0', 0.9);
    };
  }

  /* ---------- 3. Zutaten ---------- */
  function zutaten(scene) {
    bigPlant(scene);
    const light = sunlight(scene, [-2.3, 1.75], [[-0.75, 0.0], [-0.4, 1.0]]);
    const gas = stream(scene, 8, () => co2(0.17), [[3.4, 1.4], [2.3, 0.5], [0.9, 0.0]], { speed: 0.12 });
    const drink = stream(scene, 12, () => h2o(0.14), [[-1.6, -2.4], [0.55, -1.7], [0.05, 0.15]], { speed: 0.11, wobble: 0.03 });
    glints(scene, 211);
    scene.label('Sonnenlicht', [-2.3, 2.1, 0]);
    scene.label('Kohlendioxid aus der Luft', [2.2, 0.9, 0]);
    scene.label('Wasser aus der Erde', [-1.2, -2.15, 0]);
    return (t) => { light(t, 0.2); gas(t); drink(t); };
  }

  /* ---------- 4. Spaltöffnungen (Blatt im Querschnitt) ---------- */
  function spalten(scene) {
    const lines = ['#5fb54a', '#8fd070'];
    let open = 0.25;
    scene.add(F.path((ctx) => {
      const X = 7, h = open;
      /* Luftraum im Blatt und Zellen */
      ctx.fillStyle = '#0f2a14'; rr(ctx, -X, -0.7, 2 * X, 2.0, 0.2); ctx.fill();
      const r = WW.random(41);
      for (let x = -X + 0.3; x < X; x += 0.56) {
        rr(ctx, x - 0.25, 0.15, 0.5, 1.0, 0.22);
        const g = ctx.createLinearGradient(0, 0.15, 0, 1.15);
        g.addColorStop(0, F.rgba('#4f9a3a', 0.9)); g.addColorStop(1, F.rgba('#8fd070', 0.8));
        ctx.fillStyle = g; ctx.fill(); ctx.strokeStyle = 'rgba(232,255,190,0.5)'; ctx.lineWidth = 0.03; ctx.stroke();
        ctx.fillStyle = F.rgba('#3f8a34', 0.9);
        for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.arc(x - 0.1 + r() * 0.2, 0.35 + k * 0.3 + r() * 0.08, 0.06, 0, TAU); ctx.fill(); }
      }
      for (let x = -X + 0.5; x < X; x += 0.95) {
        const y = -0.35 + (Math.round(x * 3) % 2) * 0.12;
        ell(ctx, x + (r() - 0.5) * 0.3, y, 0.36, 0.26, '#6fb04e', { rim: 'rgba(232,255,190,0.4)', rimW: 0.05 });
      }
      /* Haut oben und unten, unten mit Öffnung */
      ctx.fillStyle = '#2f6a2a'; rr(ctx, -X, 1.15, 2 * X, 0.24, 0.1); ctx.fill();
      ctx.strokeStyle = 'rgba(200,255,160,0.5)'; ctx.lineWidth = 0.03; ctx.stroke();
      ctx.fillStyle = '#2f6a2a';
      rr(ctx, -X, -0.95, X - h - 0.4, 0.3, 0.12); ctx.fill();
      rr(ctx, h + 0.4, -0.95, X - h - 0.4, 0.3, 0.12); ctx.fill();
      ctx.strokeStyle = 'rgba(200,255,160,0.45)'; ctx.stroke();
      /* Schließzellen */
      [-1, 1].forEach((s) => {
        ell(ctx, s * (h + 0.24), -0.8, 0.3, 0.34, '#6fae3c', { rim: '#c8f088', rimW: 0.06 });
        ctx.fillStyle = F.rgba('#2f7a2a', 0.9);
        [[-0.08, 0.06], [0.06, -0.1], [0.07, 0.12]].forEach(([dx, dy]) => { ctx.beginPath(); ctx.arc(s * (h + 0.24) + dx, -0.8 + dy, 0.05, 0, TAU); ctx.fill(); });
      });
    }));
    const gasIn = stream(scene, 5, () => co2(0.19), [[2.9, -2.3], [1.1, -1.55], [0.07, -0.8], [0.02, 0.3]], { speed: 0.1, wobble: 0.03, spread: 0.1 });
    const gasOut = stream(scene, 5, () => o2(0.19), [[-0.02, 0.3], [-0.07, -0.8], [-1.1, -1.55], [-2.9, -2.3]], { speed: 0.1, wobble: 0.03, phase: 0.07, spread: 0.1 });
    glints(scene, 211);
    scene.label('Spaltöffnung', [0.6, -0.95, 0]);
    scene.label('Kohlendioxid hinein', [1.7, -1.8, 0]);
    scene.label('Sauerstoff hinaus', [-1.7, -1.8, 0]);
    scene.label('Innen im Blatt', [-1.6, 0.65, 0]);
    return (t) => {
      open = 0.26 + 0.12 * Math.sin(t * 0.9);
      gasIn(t); gasOut(t);
    };
  }

  /* ---------- 5. Die Zuckerfabrik ---------- */
  function fabrik(scene) {
    const c = scene.add(chloroplast({ scale: 1.35 }));
    const glow = scene.add(F.cloud(1, { order: -1 }));
    const rays = [-0.9, 0, 0.9].map((x) => scene.add(ray([x * 1.6, 2.7], [x * 0.8, 0.5], { w: 0.05 })));
    const inW = Array.from({ length: 6 }, () => scene.add(h2o(0.2)));
    const inC = Array.from({ length: 6 }, () => scene.add(co2(0.17)));
    const outO = Array.from({ length: 6 }, () => scene.add(o2(0.2)));
    const z = scene.add(sugar(0.5));
    glints(scene, 211);
    const w = scene.label('6 × Wasser', [-2.35, -1.2, 0]);
    const k = scene.label('6 × Kohlendioxid', [2.3, -1.2, 0]);
    scene.label('Sonnenlicht', [0, 1.95, 0]);
    const zl = scene.label('Zucker', [0, -1.4, 0]);
    const ol = scene.label('6 × Sauerstoff', [2.3, 1.4, 0]);
    return (t) => {
      const q = t;
      const eat = (list, side) => list.forEach((n, i) => {
        const home = [side * (2.2 + (i % 3) * 0.45), -0.55 - Math.floor(i / 3) * 0.55 + Math.sin(t * 2 + i) * 0.06];
        const p = sm(2 + i * 0.25, 4.5 + i * 0.25, q);
        const m = lerp2(home, [side * 0.35, -0.1], p);
        n.pos = [m[0], m[1], 0];
        n.rot = t * 0.6 + i;
        n.alpha = sm(0.2, 1, q) * (1 - sm(0.75, 1, p));
      });
      eat(inW, -1); eat(inC, 1);
      rays.forEach((r, i) => { r.p = sm(0.8, 2.5, q); r.t = t + i; });
      const work = sm(3.5, 5.5, q) * (1 - sm(8, 9.5, q));
      glow.set(0, [0, 0], 5, '#d8ff70', work * (0.4 + 0.12 * Math.sin(t * 8)));
      c.work = work;
      const made = sm(6.5, 9.5, q);
      const zp = lerp2([0, 0.1], [0, -1.8], made);
      z.pos = [zp[0], zp[1], 0];
      z.scale = 0.05 + made * 0.4;
      z.rot = t * 0.3;
      z.alpha = sm(6.5, 7.2, q);
      outO.forEach((n, i) => {
        const p = sm(6.8 + i * 0.3, 9.2 + i * 0.3, q);
        const m = lerp2([0.2, 0.3], [1.9 + (i % 3) * 0.85, 0.7 + Math.floor(i / 3) * 0.8], p);
        n.pos = [m[0], m[1], 0];
        n.rot = i + t * 0.5;
        n.alpha = sm(0, 0.15, p);
      });
      w.visible = k.visible = q > 0.8 && q < 3.8;
      zl.visible = made > 0.7;
      ol.visible = q > 9.2;
    };
  }

  /* ---------- 6. Wohin mit dem Zucker ---------- */
  function vorrat(scene) {
    bigPlant(scene);
    scene.add(sun2([-2.3, 2.1], 0.4));
    const paths = [
      [[-1.0, -0.15], [0.25, -0.5], [0.1, -2.3]],
      [[1.1, -0.6], [-0.1, 0.4], [0.05, 1.4]],
      [[0.95, 0.65], [-0.15, 0.2], [-0.75, -2.3]],
    ].map((p, i) => stream(scene, 4, () => sugar(0.16), p, { speed: 0.12, spin: 0.5, wobble: 0.02, phase: i * 0.09 }));
    glints(scene, 211);
    scene.label('Zucker aus dem Blatt', [-1.5, 0.15, 0]);
    scene.label('Kraft für die Blüte', [0.7, 1.85, 0]);
    scene.label('Vorrat in der Wurzel', [0.75, -2.15, 0]);
    return (t) => paths.forEach((p) => p(t));
  }

  /* ---------- 7. Wir atmen ---------- */
  function atmen(scene) {
    scene.add(F.path((ctx) => {
      const g = ctx.createRadialGradient(0, -2.1, 0.2, 0, -2.1, 4.6);
      g.addColorStop(0, F.rgba('#7ccc5c', 0.4)); g.addColorStop(1, F.rgba('#7ccc5c', 0));
      ctx.save(); ctx.translate(0, -2.1); ctx.scale(1, 0.22); ctx.translate(0, 2.1);
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, -2.1, 4.6, 0, TAU); ctx.fill(); ctx.restore();
    }, { order: -1 }));
    const tree = scene.add(F.group({ pos: [-1.95, 0, 0] }));
    tree.add(tube(spline([[0, -2.0], [0.05, -1.0], [-0.03, 0], [0, 0.6]]), 0.62, 0.3, '#8a6038'));
    [[0, 0.95, 0.95], [-0.6, 0.4, 0.6], [0.62, 0.45, 0.62], [0.1, 1.45, 0.5]].forEach(([x, y, s], i) =>
      tree.add(F.path((ctx) => ell(ctx, 0, 0, s * 1.05, s, i % 2 ? '#6bc050' : '#5fb54a', { rim: 'rgba(216,255,156,0.5)', rimW: 0.05 }), { pos: [x, y, 0], order: i })));
    const child = scene.add(F.group({ pos: [2.2, -0.3, 0] }));
    const skin = '#f0a870';
    [-1, 1].forEach((s) => child.add(F.line([s * 0.22, -0.85], [s * 0.28, -1.7], { color: skin, w: 0.28, glow: 0.3 })));
    child.add(F.poly([[-0.5, -0.9], [0.5, -0.9], [0.46, -0.3], [0.32, 0.12], [-0.32, 0.12], [-0.46, -0.3]], { fill: skin, glow: 0.3, smooth: false }));
    [-1, 1].forEach((s) => child.add(F.line([s * 0.4, -0.05], [s * 0.74, -0.75], { color: skin, w: 0.2, glow: 0.3 })));
    child.add(F.disc({ pos: [0, 0.65], r: 0.55, color: skin, glow: 0.3 }));
    [-1, 1].forEach((s) => child.add(F.disc({ pos: [s * 0.2, 0.72], r: 0.06, color: '#2a1c18', glow: 0, flat: true })));
    child.add(F.poly([[-0.22, 0.5], [-0.1, 0.4], [0.1, 0.4], [0.22, 0.5]], { stroke: '#8a3a30', w: 0.045, smooth: true }));
    const give = stream(scene, 8, () => o2(0.17), [[-1.1, 1.0], [0.3, 2.2], [1.75, 0.45]], { speed: 0.12, wobble: 0.04 });
    const take = stream(scene, 8, () => co2(0.14), [[1.75, 0.1], [0.1, -1.7], [-1.3, 0.1]], { speed: 0.12, wobble: 0.04 });
    glints(scene, 211);
    scene.label('Sauerstoff für uns', [0.15, 1.65, 0]);
    scene.label('Kohlendioxid für den Baum', [-0.05, -1.05, 0]);
    return (t) => {
      child.pos[1] = -0.3 + Math.sin(t * 1.6) * 0.03;
      give(t); take(t);
    };
  }

  const plantView = { radius: 2.9, target: [0, -0.2] };

  WW.addLesson({
    section: 'biologie',
    topic: 'pflanzen',
    id: 'photosynthese',
    flat: true,
    title: 'Photosynthese',
    summary: 'Wie Pflanzen aus Licht Essen machen',
    view: { radius: 1.8 },
    art: (scene) => {
      const l = scene.add(leaf({ scale: 2.2, pos: [-1.4, -0.45, 0], rot: [0.95, 0, 0.35] }));
      scene.add(bubbles({ count: 30, inner: 2.0, outer: 4.2, size: 0.24, color: '#f2ffc0', seed: 223 }));
      return (t) => { l.rot[0] = 0.95 + Math.sin(t * 0.5) * 0.2; };
    },
    steps: [
      {
        title: 'Pflanzen kochen selbst',
        text: '<p>Du musst essen, um Kraft zu bekommen. Pflanzen machen sich ihr Essen <b>selbst</b>!</p><p>Das geschieht vor allem in den <b>grünen Blättern</b>, mit Hilfe von Sonnenlicht. Es heißt <b>Photosynthese</b>.</p>',
        fact: '„Photo“ heißt Licht und „Synthese“ heißt Zusammensetzen.',
        scene: koechin, view: plantView, still: 5,
      },
      {
        title: 'Das Geheimnis ist grün',
        text: '<p>Ein Blatt besteht aus vielen Zellen. Darin schwimmen kleine grüne Körner: die <b>Chloroplasten</b>.</p><p>Sie enthalten <b>Blattgrün</b>. Es fängt das Sonnenlicht ein.</p>',
        fact: 'Das Blattgrün heißt auch Chlorophyll. Es verschluckt vor allem rotes und blaues Licht. Grün wirft es eher zurück – darum sehen Blätter grün aus.',
        scene: blattgruen, view: { radius: 2.9, target: [0, 0.1] }, still: 8,
      },
      {
        title: 'Drei Zutaten',
        text: '<p>Zum Kochen braucht die Pflanze:</p><ul><li><b>Wasser</b> aus der Erde</li><li><b>Kohlendioxid</b>, ein Gas aus der Luft</li><li><b>Sonnenlicht</b> als Energie</li></ul>',
        fact: 'Auch du atmest Kohlendioxid aus.',
        scene: zutaten, view: { radius: 3.1, target: [0.1, -0.1] },
      },
      {
        title: 'Kleine Türen im Blatt',
        text: '<p>An der Unterseite haben Blätter winzige Öffnungen: die <b>Spaltöffnungen</b>.</p><p>Durch sie kommt <b>Kohlendioxid</b> hinein und <b>Sauerstoff</b> hinaus. Sie können sich öffnen und schließen.</p>',
        fact: 'Auf der Fläche eines Fingernagels hat ein Blatt oft Tausende solcher Öffnungen. Bei Trockenheit schließt die Pflanze sie, um Wasser zu sparen.',
        scene: spalten, view: { radius: 2.7, target: [0, -0.5] },
      },
      {
        title: 'Die Zuckerfabrik',
        text: '<p>Im Chloroplast werden die Teilchen mit der Kraft des Lichts <b>umgebaut</b>.</p><p>Aus 6 Wasser und 6 Kohlendioxid entstehen <b>1 Traubenzucker</b> und <b>6 Sauerstoff</b>.</p>',
        fact: 'Forscher schreiben das so: 6 CO₂ + 6 H₂O → C₆H₁₂O₆ + 6 O₂. Das Bild zeigt es stark vereinfacht.',
        scene: fabrik, view: { radius: 2.9, target: [0, 0] }, still: 12,
      },
      {
        title: 'Wohin mit dem Zucker?',
        text: '<p>Der <b>Zucker</b> wandert durch die Pflanze. Er gibt ihr Kraft zum Wachsen und Blühen.</p><p>Was übrig bleibt, speichert sie als Vorrat, oft als <b>Stärke</b>, in Wurzeln, Knollen oder Samen.</p>',
        fact: 'Kartoffeln, Reis und Getreide stecken voller Stärke. Wenn du sie isst, bekommst du Energie, die einmal Sonnenlicht war.',
        scene: vorrat, view: plantView,
      },
      {
        title: 'Danke, Pflanzen!',
        text: '<p>Bei der Photosynthese geben Pflanzen <b>Sauerstoff</b> ab. Den brauchen Menschen und Tiere zum Atmen.</p><p>Wir atmen <b>Kohlendioxid</b> aus, und das nutzen wieder die Pflanzen.</p>',
        fact: 'Pflanzen atmen selbst auch, Tag und Nacht. Bei Licht stellen sie aber meist viel mehr Sauerstoff her, als sie verbrauchen. Ein großer Teil kommt auch von winzigen Algen im Meer.',
        scene: atmen, view: { radius: 3.1, target: [0, 0] },
      },
    ],
  });
})(window.WW);
