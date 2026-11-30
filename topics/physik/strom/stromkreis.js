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

  /* ================= 2D-Bühne (WW.flat) ================= */
  const F = WW.flat;
  const TAU = Math.PI * 2;
  const lerp2 = (a, b, f) => [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];

  /* Linienzug aus Ecken, in gleichmäßigen Schritten unterteilt */
  function fpath(corners, step = 0.2) {
    const lens = corners.slice(1).map((c, i) => Math.hypot(c[0] - corners[i][0], c[1] - corners[i][1]));
    const total = lens.reduce((a, b) => a + b, 0);
    const n = Math.max(2, Math.round(total / step));
    const pts = Array.from({ length: n + 1 }, (_, k) => {
      let d = (k / n) * total, i = 0;
      while (i < lens.length - 1 && d > lens[i]) { d -= lens[i]; i++; }
      return lerp2(corners[i], corners[i + 1], clamp(d / lens[i], 0, 1));
    });
    pts.total = total;
    return pts;
  }
  /* Punkt bei Anteil f (0..1) entlang der Punkte */
  function at(pts, f) {
    const x = clamp(f, 0, 1) * (pts.length - 1), i = Math.min(pts.length - 2, Math.floor(x));
    return lerp2(pts[i], pts[i + 1], x - i);
  }
  function rr(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }
  /* Füllung mit sanftem Verlauf von oben (hell) nach unten (dunkel) */
  function shiny(ctx, col, y0, y1, f = 0.3) {
    const g = ctx.createLinearGradient(0, y1, 0, y0);
    g.addColorStop(0, F.shade(col, f)); g.addColorStop(0.5, col); g.addColorStop(1, F.shade(col, -f));
    ctx.fillStyle = g;
  }

  function fwire(scene, corners, r = 0.07, color = WIRE) {
    const p = fpath(corners);
    scene.add(F.poly(p, { stroke: color, w: r * 2, order: 0 }));
    return p;
  }

  /* Leuchtpunkte, die auf einem Linienzug wandern; f(t, stärke) */
  function fflow(scene, pts, { count = 6, size = 0.28, color = '#ffe46a', speed = 0.55 } = {}) {
    const c = scene.add(F.cloud(count, { order: 2 }));
    const f = (t, strength = 1) => {
      for (let i = 0; i < count; i++) {
        const u = (((i / count + t * speed) % 1) + 1) % 1;
        c.set(i, at(pts, u), size, color, Math.min(1, Math.sin(u * Math.PI) * 4) * strength);
      }
    };
    f(0);
    return f;
  }

  /* Elektronen auf Drahtstücken; set2(weg, deckkraft, verschieben) */
  function felectrons(scene, paths, { gap = 0.5, size = 0.3 } = {}) {
    const total = paths.reduce((a, p) => a + p.total, 0);
    const n = Math.round(total / gap);
    const c = scene.add(F.cloud(n, { order: 2 }));
    c.set2 = (way, alpha = 1, shift) => {
      for (let i = 0; i < n; i++) {
        let d = ((((i / n) * total + way) % total) + total) % total, k = 0;
        while (k < paths.length - 1 && d > paths[k].total) { d -= paths[k].total; k++; }
        let p = at(paths[k], d / paths[k].total);
        if (shift) p = shift(p);
        c.set(i, p, size, ELECTRON, alpha);
      }
    };
    c.set2(0);
    return c;
  }

  /* Batterie von der Seite; ang = Richtung Minus -> Plus (Bogenmaß) */
  function fbattery(scene, pos, { ang = 0, scale = 1, signs = true, plusAt = 0.55, minusAt = -0.55, sz = 0.16 } = {}) {
    return scene.add(F.path((ctx) => {
      ctx.save();
      ctx.rotate(ang);
      shiny(ctx, '#2f6f86', -0.45, 0.45, 0.28); rr(ctx, -0.95, -0.45, 1.45, 0.9, 0.1); ctx.fill();
      shiny(ctx, '#c8752c', -0.45, 0.45, 0.28); rr(ctx, 0.27, -0.45, 0.58, 0.9, 0.1); ctx.fill();
      shiny(ctx, '#b8c4ce', -0.17, 0.17, 0.25); rr(ctx, 0.84, -0.17, 0.22, 0.34, 0.05); ctx.fill();
      shiny(ctx, '#b8c4ce', -0.3, 0.3, 0.25); rr(ctx, -1.04, -0.3, 0.12, 0.6, 0.04); ctx.fill();
      ctx.restore();
      const dx = Math.cos(ang), dy = Math.sin(ang);
      ctx.strokeStyle = '#fff6e0'; ctx.lineWidth = sz * 0.48; ctx.lineCap = 'round';
      if (signs) {
        ctx.beginPath(); ctx.moveTo(dx * plusAt - sz, dy * plusAt); ctx.lineTo(dx * plusAt + sz, dy * plusAt);
        ctx.moveTo(dx * plusAt, dy * plusAt - sz); ctx.lineTo(dx * plusAt, dy * plusAt + sz);
        ctx.moveTo(dx * minusAt - sz, dy * minusAt); ctx.lineTo(dx * minusAt + sz, dy * minusAt);
        ctx.stroke();
      }
    }, { pos, scale, order: 1 }));
  }

  /* Glühlampe: Fassung bei y = 0, Glas darüber; shine(0..1) */
  function fbulb(scene, pos, scale = 1) {
    const g = scene.add(F.group({ pos, scale, order: 1 }));
    const halo = g.add(F.cloud(1, { order: -1 }));
    let k = 0;
    g.add(F.path((ctx) => {
      shiny(ctx, '#7e8c9c', -0.22, 0.29, 0.25);
      ctx.beginPath();
      ctx.moveTo(-0.2, -0.22); ctx.lineTo(0.2, -0.22); ctx.lineTo(0.27, -0.05); ctx.lineTo(0.27, 0.22); ctx.lineTo(0.2, 0.29);
      ctx.lineTo(-0.2, 0.29); ctx.lineTo(-0.27, 0.22); ctx.lineTo(-0.27, -0.05); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#56647a'; ctx.lineWidth = 0.03;
      ctx.beginPath(); ctx.moveTo(-0.26, 0.04); ctx.lineTo(0.26, 0.04); ctx.moveTo(-0.26, 0.15); ctx.lineTo(0.26, 0.15); ctx.stroke();
      ctx.beginPath(); ctx.arc(0, 0.74, 0.5, 0, TAU);
      ctx.fillStyle = 'rgba(207,232,244,0.14)'; ctx.fill();
      if (k > 0.01) {
        const gr = ctx.createRadialGradient(0, 0.74, 0, 0, 0.74, 0.5);
        gr.addColorStop(0, F.rgba('#fff2b0', 0.8 * k)); gr.addColorStop(1, F.rgba('#ffc85a', 0.3 * k));
        ctx.fillStyle = gr; ctx.fill();
      }
      ctx.strokeStyle = 'rgba(207,232,244,0.55)'; ctx.lineWidth = 0.035; ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 0.03;
      ctx.beginPath(); ctx.arc(0, 0.74, 0.37, 2.3, 3.2); ctx.stroke();
      ctx.strokeStyle = '#b8a890'; ctx.lineWidth = 0.035; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(-0.09, 0.28); ctx.lineTo(-0.18, 0.7); ctx.moveTo(0.09, 0.28); ctx.lineTo(0.18, 0.7); ctx.stroke();
      ctx.strokeStyle = F.mix('#6a6058', '#ffe08a', k); ctx.lineWidth = 0.055; ctx.lineJoin = 'round';
      if (k > 0.01) { ctx.shadowColor = '#ffc85a'; ctx.shadowBlur = k * ctx.k * 0.5; }
      ctx.beginPath(); ctx.moveTo(-0.18, 0.7);
      [[-0.12, 0.84], [-0.06, 0.7], [0, 0.84], [0.06, 0.7], [0.12, 0.84], [0.18, 0.7]].forEach((p) => ctx.lineTo(p[0], p[1]));
      ctx.stroke();
      ctx.shadowBlur = 0;
    }));
    g.shine = (v) => { k = v; halo.set(0, [0, 0.76], 2.0, '#ffc85a', 0.6 * v); };
    g.shine(0);
    return g;
  }

  /* Häkchen oder Kreuz */
  function fmark(scene, ok, pos, size = 0.3) {
    const g = scene.add(F.group({ pos, order: 3 }));
    const c = ok ? '#4fd870' : '#f0483c';
    if (ok) {
      g.add(F.line([-size, 0], [-size * 0.3, -size * 0.7], { color: c, w: Math.max(0.09, size * 0.5), glow: 0.5 }));
      g.add(F.line([-size * 0.3, -size * 0.7], [size, size * 0.7], { color: c, w: Math.max(0.09, size * 0.5), glow: 0.5 }));
    } else {
      g.add(F.line([-size, -size], [size, size], { color: c, w: Math.max(0.09, size * 0.5), glow: 0.5 }));
      g.add(F.line([-size, size], [size, -size], { color: c, w: Math.max(0.09, size * 0.5), glow: 0.5 }));
    }
    return g;
  }

  /* ---------- 1. Was Strom alles kann ---------- */
  function koennen(scene) {
    scene.add(F.sparkles({ seed: 31, spread: [3.4, 3] }));
    const b = fbattery(scene, [0, 0], { scale: 0.75 });
    const spots = [[-2.05, 1.0], [2.05, 1.0], [-2.05, -1.35], [2.05, -1.35]];
    /* Kabel mit wandernder Energie */
    const energy = [
      [[-0.75, 0.1], [-1.2, 0.75], [-1.9, 0.82]],
      [[0.75, 0.1], [1.2, 0.5], [1.85, 0.55]],
      [[-0.5, -0.3], [-0.9, -1.4], [-1.6, -1.65]],
      [[0.5, -0.3], [0.9, -1.35], [1.55, -1.35]],
    ].map((c) => fflow(scene, fwire(scene, c, 0.06, CABLE), { count: 6, size: 0.3, color: '#ffe46a', speed: 0.55 }));

    const lamp = fbulb(scene, spots[0], 0.9);

    /* Ventilator */
    const fx = spots[1][0], fy = spots[1][1] + 0.1;
    scene.add(F.poly([[-0.45, -0.66], [0.45, -0.66], [0.4, -0.55], [0.1, -0.45], [0.07, 0], [-0.07, 0], [-0.1, -0.45], [-0.4, -0.55]],
      { fill: '#5a7a94', pos: [fx, fy], order: 0.5 }));
    const rotor = scene.add(F.path((ctx) => {
      for (let i = 0; i < 3; i++) {
        ctx.save(); ctx.rotate((i / 3) * TAU);
        const g = ctx.createLinearGradient(0, 0, 0, 0.8);
        g.addColorStop(0, '#2f8a9c'); g.addColorStop(1, '#7ad8e8');
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.ellipse(0, 0.4, 0.2, 0.4, 0, 0, TAU); ctx.fill();
        ctx.restore();
      }
    }, { pos: [fx, spots[1][1] + 0.12], order: 1 }));
    scene.add(F.disc({ pos: [fx, spots[1][1] + 0.12], r: 0.14, color: '#ffd27a', glow: 0.2, order: 1.1 }));

    /* Heizdraht */
    const hx = spots[2][0], hy = spots[2][1];
    scene.add(F.rect({ pos: [hx, hy - 0.3], w: 1.5, h: 0.22, color: '#55606e', radius: 0.06, shine: 0.2, order: 0.5 }));
    const coil = scene.add(F.poly(Array.from({ length: 13 }, (_, i) => [hx - 0.6 + i * 0.1, hy - 0.02 + (i % 2 ? 0.2 : -0.1)]),
      { stroke: '#6a5048', w: 0.07, smooth: true, order: 1 }));
    const heat = scene.add(F.cloud(13, { order: 1.5 }));

    /* Lautsprecher */
    const sx = spots[3][0] - 0.15, sy = spots[3][1];
    scene.add(F.rect({ pos: [sx - 0.25, sy], w: 0.55, h: 0.65, color: '#5a7a94', radius: 0.06, shine: 0.2, order: 0.5 }));
    const cone = scene.add(F.poly([[0, 0.12], [0.4, 0.55], [0.42, 0.5], [0.12, 0.1], [0.12, -0.1], [0.42, -0.5], [0.4, -0.55], [0, -0.12]],
      { fill: '#c88a50', pos: [sx, sy], order: 1 }));
    const waves = [0, 1, 2].map(() => scene.add(F.path((ctx) => {
      ctx.strokeStyle = '#ffe08a'; ctx.lineWidth = 0.07; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.arc(0, 0, 1, -0.9, 0.9); ctx.stroke();
    }, { pos: [sx, sy], order: 1 })));

    scene.label('Batterie', b, [0, -0.85, 0.4]);
    const names = [['Licht', [-2.05, 0.1, 0]], ['Bewegung', [2.05, -0.05, 0]], ['Wärme', [-2.05, -2.45, 0]], ['Töne', [2.05, -2.45, 0]]]
      .map(([n, p]) => scene.label(n, p));
    return (t) => {
      const on = [0, 1, 2, 3].map((k) => smooth(1 + k * 1.4, 1.6 + k * 1.4, t));
      energy.forEach((f, i) => f(t, on[i]));
      lamp.shine(on[0]);
      rotor.rot = -clamp(t - 2.4, 0, 9) * 7;
      coil.stroke = F.mix('#6a5048', '#ff5a14', on[2]);
      coil.glow = on[2] * 0.9;
      for (let i = 0; i < 13; i++) {
        const f = (t * 0.45 + i * 0.37) % 1;
        heat.set(i, [hx - 0.6 + i * 0.1 + Math.sin(t * 3 + i) * 0.08, hy + 0.1 + f * 0.75], 0.4, '#ff7a30', on[2] * Math.sin(f * Math.PI) * 0.6);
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
    scene.add(F.sparkles({ seed: 32, spread: [3.2, 3] }));
    fbattery(scene, [-0.1, -0.1], { ang: Math.PI / 2, scale: 1.6, plusAt: 0.55, minusAt: -0.4, sz: 0.19 });
    const r = random(47);
    const cluster = (n, y, spread) => Array.from({ length: n }, () => ({
      x: -0.1 + (r() - 0.5) * 1.6, y: y + (r() - 0.5) * spread, f: r() * 6.28, v: 1.2 + r() * 2,
    }));
    const dots = cluster(26, -2.05, 0.45).concat(cluster(3, 1.8, 0.2));
    const c = scene.add(F.cloud(dots.length, { order: 2 }));
    scene.label('Pluspol +', [0.35, 1.4, 0.5]);
    scene.label('Minuspol −', [0.55, -1.6, 0.6]);
    const l1 = scene.label('Viele Elektronen', [-1.35, -2.2, 0.6]);
    const l2 = scene.label('Wenige Elektronen', [-1.3, 1.7, 0.5]);
    return (t) => {
      dots.forEach((e, i) => {
        c.set(i, [e.x + Math.sin(t * e.v + e.f) * 0.12, e.y + Math.cos(t * e.v * 1.3 + e.f) * 0.09], 0.36, ELECTRON, 0.95);
      });
      l1.visible = t > 1.5;
      l2.visible = t > 4;
    };
  }

  /* Höhen des Stromkreises: Batterie unten, Lampe oben */
  const LOW = -1.45, HIGH = 0.9;

  /* ---------- 3. Der geschlossene Stromkreis ---------- */
  function kreis(scene) {
    scene.add(F.sparkles({ seed: 33, spread: [3.4, 3] }));
    fbattery(scene, [0, LOW]);
    const p1 = fwire(scene, [[-1.0, LOW], [-2.35, LOW], [-2.35, HIGH], [-1.25, HIGH]]);
    const p3 = fwire(scene, [[0.25, HIGH], [2.35, HIGH], [2.35, LOW], [1.05, LOW]]);
    /* bewegliches Drahtstück: Lücke zwischen x = -1.25 und -0.25 */
    const bridge = scene.add(F.group({ order: 0.2 }));
    bridge.add(F.line([-1.25, HIGH], [-0.25, HIGH], { color: '#e89a50', w: 0.17 }));
    for (const x of [-1.25, -0.25]) scene.add(F.disc({ pos: [x, HIGH], r: 0.11, color: '#c8d2da', glow: 0.1, order: 0.4 }));
    const lamp = fbulb(scene, [0, HIGH + 0.12], 1.05);
    const e = felectrons(scene, [p1, fpath([[-1.25, HIGH], [0.25, HIGH]]), p3]);
    scene.label('Lampe', [0.9, 1.8, 0]);
    scene.label('Batterie', [0, LOW - 0.85, 0.3]);
    scene.label('Minus', [-1.5, LOW, 0.3]);
    scene.label('Plus', [1.5, LOW, 0.3]);
    const state = scene.label('Lücke: kein Strom', [-1.0, -0.45, 0.2]);
    const el = scene.label('Elektronen', [2.35, -0.25, 0.15]);
    return (t) => {
      const close = smooth(2.2, 3.4, t);
      const drop = [0, -0.65 * (1 - close), 0];
      bridge.pos = drop;
      const run = clamp(t - 3.4, 0, 7.2);
      /* Elektronen im losen Drahtstück wandern mit ihm */
      e.set2(run * 0.9, 1, (p) => p[1] > HIGH - 0.01 && p[0] > -1.25 && p[0] < -0.25 ? [p[0], p[1] + drop[1]] : p);
      lamp.shine(smooth(3.4, 3.7, t));
      const on = t > 3.4;
      state.setText(on ? 'Geschlossen: Strom fließt' : 'Lücke: kein Strom');
      el.visible = on;
    };
  }

  /* ---------- 4. Der Schalter ---------- */
  function schalter(scene) {
    scene.add(F.sparkles({ seed: 34, spread: [3.4, 3] }));
    fbattery(scene, [0, LOW]);
    const p1 = fwire(scene, [[-1.0, LOW], [-2.2, LOW], [-2.2, -0.75]]);
    const gap = fpath([[-2.2, -0.75], [-2.2, 0.25]]);
    const p3 = fwire(scene, [[-2.2, 0.25], [-2.2, HIGH], [2.2, HIGH], [2.2, LOW], [1.05, LOW]]);
    scene.add(F.rect({ pos: [-2.2, -0.25], w: 0.3, h: 1.5, color: '#4a5868', radius: 0.08, shine: 0.2, order: 0.3 }));
    for (const y of [-0.75, 0.25]) scene.add(F.disc({ pos: [-2.2, y], r: 0.13, color: '#c8d2da', glow: 0.1, order: 0.6 }));
    const lever = scene.add(F.line([-2.2, -0.75], [-2.2, 0.25], { color: '#e86a50', w: 0.18, order: 0.7 }));
    const knob = scene.add(F.disc({ pos: [-2.2, 0.25], r: 0.15, color: '#ffd27a', glow: 0.3, order: 0.8 }));
    const lamp = fbulb(scene, [0, HIGH + 0.12], 1.05);
    const e = felectrons(scene, [p1, gap, p3]);
    const state = scene.label('Schalter offen', [-1.65, -0.45, 0.2]);
    const light = scene.label('Lampe aus', [0.9, 1.8, 0]);
    scene.label('Batterie', [0, LOW - 0.85, 0.3]);
    return (t) => {
      const close = smooth(1.6, 2.2, t);
      const angle = (1 - close) * 0.8;
      const tip = [-2.2 - Math.sin(angle), -0.75 + Math.cos(angle)];
      lever.set([-2.2, -0.75], tip);
      knob.pos = [tip[0], tip[1], 0];
      const run = clamp(t - 2.2, 0, 3.6);
      /* offen: im Hebel sitzende Elektronen schwenken mit */
      e.set2(run, 1, (p) => {
        if (p[0] > -2.19 || p[1] < -0.75 || p[1] > 0.25) return p;
        const d = p[1] + 0.75;
        return [-2.2 - Math.sin(angle) * d, -0.75 + Math.cos(angle) * d];
      });
      const on = t > 2.2;
      lamp.shine(smooth(2.15, 2.35, t));
      state.setText(on ? 'Schalter zu' : 'Schalter offen');
      light.setText(on ? 'Lampe an' : 'Lampe aus');
    };
  }

  /* ---------- 5. Leiter und Nichtleiter ---------- */
  function leiter(scene) {
    scene.add(F.sparkles({ seed: 35, spread: [3.4, 3] }));
    const low = -0.55, high = 1.05;
    fbattery(scene, [-2.3, 0.2], { ang: Math.PI / 2, scale: 0.55 });
    const p1 = fwire(scene, [[-2.3, -0.35], [-2.3, low], [-0.75, low]]);
    const gap = fpath([[-0.75, low], [0.75, low]]);
    const p3 = fwire(scene, [[0.75, low], [2.3, low], [2.3, high], [-2.3, high], [-2.3, 0.75]]);
    for (const x of [-0.75, 0.75]) scene.add(F.disc({ pos: [x, low], r: 0.15, color: '#c8d2da', glow: 0.1, order: 0.6 }));
    const lamp = fbulb(scene, [0, high + 0.1], 0.85);
    const e = felectrons(scene, [p1, gap, p3]);

    const waitX = [-1.98, -0.66, 0.66, 1.98];
    const items = [
      { name: 'Eisennagel', yes: true, make: (g) => {
        g.add(F.line([-0.85, 0], [0.75, 0], { color: '#8494a4', w: 0.16 }));
        g.add(F.rect({ pos: [-0.88, 0], w: 0.12, h: 0.44, color: '#a4b4c4', radius: 0.04 }));
        g.add(F.poly([[0.74, 0.08], [0.98, 0], [0.74, -0.08]], { fill: '#8494a4' }));
      } },
      { name: 'Holzstab', yes: false, make: (g) => {
        g.add(F.rect({ w: 1.8, h: 0.25, color: '#a8733c', radius: 0.05, shine: 0.15 }));
        for (const y of [-0.04, 0.06]) g.add(F.line([-0.75, y], [0.75, y * 0.5], { color: '#6e4522', w: 0.025 }));
      } },
      { name: 'Kupferrohr', yes: true, make: (g) => {
        g.add(F.rect({ w: 1.8, h: 0.26, color: '#d8703a', radius: 0.06, shine: 0.25 }));
        for (const x of [-0.9, 0.9]) g.add(F.rect({ pos: [x, 0], w: 0.14, h: 0.3, color: '#e89460', radius: 0.05 }));
      } },
      { name: 'Plastiklöffel', yes: false, make: (g) => {
        g.add(F.line([-0.9, 0], [0.45, 0], { color: '#4fae60', w: 0.16 }));
        g.add(F.path((ctx) => { ctx.fillStyle = '#4fae60'; ctx.beginPath(); ctx.ellipse(0.68, 0, 0.34, 0.22, 0, 0, TAU); ctx.fill(); }));
      } },
    ].map((it, i) => {
      const g = scene.add(F.group({ order: 1 }));
      it.make(g);
      const mk = fmark(scene, it.yes, [waitX[i], -2.4], 0.17);
      mk.visible = false;
      return { ...it, g, mk, home: [waitX[i], -1.85] };
    });
    const label = scene.label('Eisennagel', [0, -1.2, 0.2]);
    const P = 3.5;
    return (t) => {
      const k = Math.min(3, Math.floor(t / P)), s = t - k * P;
      const move = smooth(0.1, 1.0, s) * (1 - smooth(2.8, 3.4, s));
      items.forEach((it, i) => {
        const m = i === k ? move : 0;
        const p = lerp2(it.home, [0, low + 0.0], m);
        it.g.pos = [p[0], p[1], 0];
        it.g.setScale(mix(0.58, 1, m));
        const sh = i < k ? 1 : i === k ? smooth(1.0, 1.4, s) : 0;
        it.mk.visible = sh > 0.01;
        it.mk.setScale(Math.max(0.01, sh));
      });
      const it = items[k];
      lamp.shine(it.yes ? smooth(1.0, 1.2, s) * (1 - smooth(2.7, 2.85, s)) : 0);
      const before = items.slice(0, k).filter((x) => x.yes).length;
      const done = before + (it.yes ? clamp((s - 1.0) / 2.1, 0, 1) : 0);
      e.set2(done * 1.9);
      const placed = s > 1.0 && s < 2.8;
      label.setText(t >= P * 4 - 0.05 ? 'Metall leitet, Holz und Plastik nicht' : placed ? it.name + (it.yes ? ' leitet!' : ' leitet nicht') : it.name + '?');
    };
  }

  /* ---------- 6. Woher kommt der Strom? ---------- */
  function woher(scene) {
    const g0 = -1.7;
    scene.add(F.sparkles({ seed: 36, spread: [3.4, 2] }));
    scene.add(F.rect({ pos: [0, g0 - 0.25], w: 7, h: 0.5, color: '#3f6a50', shine: 0.25, order: -1 }));

    /* Haus mit Solarzellen */
    scene.add(F.rect({ pos: [0, g0 + 0.5], w: 1.35, h: 1.0, color: '#b9876a', radius: 0.04, shine: 0.15, order: 0.5 }));
    scene.add(F.poly([[-0.85, g0 + 1.0], [0, g0 + 1.65], [0.85, g0 + 1.0]], { fill: '#a84c3c', stroke: '#c8604c', w: 0.06, order: 0.6 }));
    const panel = scene.add(F.group({ pos: [0.46, g0 + 1.37], rot: -0.65, order: 0.7 }));
    panel.add(F.rect({ pos: [0, 0.05], w: 0.9, h: 0.2, color: '#2858b0', radius: 0.03, shine: 0.25, glow: 0.2 }));
    for (const x of [-0.22, 0, 0.22]) panel.add(F.line([x, -0.03], [x, 0.13], { color: '#bfe0ff', w: 0.02 }));
    const win = scene.add(F.rect({ pos: [-0.25, g0 + 0.55], w: 0.42, h: 0.4, color: '#2a3440', radius: 0.03, order: 0.7 }));
    const windowGlow = scene.add(F.cloud(1, { order: 0.8 }));

    /* Windrad */
    const wx = -2.1;
    scene.add(F.poly([[-0.16, g0], [0.16, g0], [0.07, g0 + 2.2], [-0.07, g0 + 2.2]], { fill: '#9aaaba', pos: [wx, 0], order: 0.5 }));
    const rotor = scene.add(F.path((ctx) => {
      for (let i = 0; i < 3; i++) {
        ctx.save(); ctx.rotate((i / 3) * TAU);
        ctx.fillStyle = '#b0c8d8';
        ctx.beginPath(); ctx.ellipse(0, 0.4, 0.1, 0.42, 0, 0, TAU); ctx.fill();
        ctx.restore();
      }
    }, { pos: [wx, g0 + 2.2], order: 0.6 }));
    scene.add(F.disc({ pos: [wx, g0 + 2.2], r: 0.12, color: '#e86a50', glow: 0.2, order: 0.7 }));

    /* Kraftwerk mit Kühlturm */
    const px = 2.1;
    scene.add(F.poly([[-0.6, 0], [0.6, 0], [0.44, 0.5], [0.36, 0.95], [0.42, 1.35], [-0.42, 1.35], [-0.36, 0.95], [-0.44, 0.5]],
      { fill: '#7c8a9a', stroke: '#9aa8b8', w: 0.04, pos: [px, g0], order: 0.4 }));
    scene.add(F.rect({ pos: [px - 0.45, g0 + 0.25], w: 0.75, h: 0.5, color: '#8a6a58', radius: 0.04, shine: 0.15, order: 0.6 }));
    const steam = scene.add(F.cloud(14, { order: 0.9 }));

    /* Sonne */
    const sunPos = [1.45, 1.6];
    scene.add(F.disc({ pos: sunPos, r: 0.36, color: '#ffd860', glow: 1.2, order: 0.3 }));
    const targets = [[0.25, g0 + 1.62], [0.47, g0 + 1.45], [0.69, g0 + 1.28]];
    const rays = targets.map(() => scene.add(F.line([0, 0], [0, 0], { color: '#ffd860', w: 0.05, glow: 0.6, dash: [0.14, 0.1], order: 0.3 })));

    const lineA = fwire(scene, [[wx, g0 + 0.15], [-1.4, g0 + 0.12], [-0.65, g0 + 0.2]], 0.04, CABLE);
    const lineB = fwire(scene, [[px - 0.6, g0 + 0.15], [1.2, g0 + 0.12], [0.65, g0 + 0.2]], 0.04, CABLE);
    const flows = [lineA, lineB].map((l) => fflow(scene, l, { count: 6, size: 0.28, color: '#ffe46a', speed: 0.4 }));

    scene.label('Windrad', [wx, g0 + 3.05, 0.2]);
    scene.label('Sonne', [sunPos[0], 1.95, 0]);
    scene.label('Solarzellen', [0.1, g0 + 1.6, 0]);
    scene.label('Kraftwerk', [px, g0 - 0.7, 0.5]);
    scene.label('Zuhause', [0, g0 - 0.7, 0.5]);
    return (t) => {
      rotor.rot = -t * 1.8;
      for (let i = 0; i < 14; i++) {
        const f = (t * 0.2 + i / 14) % 1;
        steam.set(i, [px + f * 0.35 + Math.sin(i * 2.4) * 0.15, g0 + 1.5 + f * 1.0], 0.5 + f * 0.6, '#dce8f0', Math.sin(f * Math.PI) * 0.4);
      }
      const gr = smooth(0.3, 1.8, t);
      rays.forEach((r, i) => {
        const a = [sunPos[0] - 0.25 + i * 0.1, sunPos[1] - 0.3];
        r.set(a, lerp2(a, targets[i], gr));
        r.visible = gr > 0.02;
      });
      flows.forEach((f) => f(t));
      const on = smooth(2.2, 3.2, t);
      win.color = F.mix('#2a3440', '#ffd160', on);
      windowGlow.set(0, [-0.25, g0 + 0.55], 1.5, '#ffc860', on * 0.5);
    };
  }

  /* ---------- 7. Vorsicht ---------- */
  function vorsicht(scene) {
    scene.add(F.sparkles({ seed: 37, spread: [3.4, 3] }));
    /* oben links: Steckdose */
    const sock = scene.add(F.group({ pos: [-1.45, 1.05], order: 1 }));
    sock.add(F.rect({ w: 1.35, h: 1.35, color: '#8a98a4', radius: 0.18, shine: 0.2 }));
    sock.add(F.disc({ r: 0.5, color: '#b4bec6', glow: 0, flat: true }));
    for (const x of [-0.2, 0.2]) sock.add(F.rect({ pos: [x, 0], w: 0.1, h: 0.28, color: '#101418', radius: 0.04 }));
    const spark = sock.add(F.cloud(10, { order: 2 }));

    /* oben rechts: Föhn und Wasser */
    const wet = scene.add(F.group({ pos: [1.45, 1.05], order: 1 }));
    wet.add(F.line([0.15, 0.25], [0.7, 0.25], { color: '#a05a90', w: 0.4 }));
    wet.add(F.line([-0.25, 0.1], [-0.45, -0.4], { color: '#6a3a66', w: 0.26 }));
    wet.add(F.path((ctx) => {
      const g = ctx.createLinearGradient(0, 0.57, 0, -0.07);
      g.addColorStop(0, '#c880b8'); g.addColorStop(1, '#8a4a7c');
      ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(-0.1, 0.25, 0.5, 0.32, 0, 0, TAU); ctx.fill();
    }));
    const drops = wet.add(F.cloud(16, { order: 2 }));
    wet.add(F.poly([[-0.7, -0.55], [-0.35, -0.7], [0.1, -0.55], [0.45, -0.7], [0.75, -0.55]], { stroke: '#4fb4f0', w: 0.14, smooth: true, glow: 0.4 }));

    /* unten links: Kurzschluss */
    const sx = -1.45, sy = -1.3;
    fbattery(scene, [sx, sy - 0.25], { scale: 0.6 });
    const hot = scene.add(F.poly([[-0.62, -0.25], [-0.9, 0.05], [-0.55, 0.42], [0, 0.5], [0.55, 0.42], [0.9, 0.05], [0.63, -0.25]],
      { stroke: '#c9783c', w: 0.11, smooth: true, glow: 0.6, pos: [sx, sy], order: 0.5 }));
    const heat = scene.add(F.cloud(7, { order: 0.6 }));

    /* unten rechts: kleine Batterie mit Lämpchen */
    const gx = 1.45, gy = -1.3;
    const P = (c) => c.map((p) => [gx + p[0], gy + p[1]]);
    fbattery(scene, [gx, gy - 0.35], { scale: 0.5 });
    const a = fwire(scene, P([[-0.52, -0.35], [-0.85, -0.35], [-0.85, 0.1], [-0.15, 0.1]]), 0.045);
    const b = fwire(scene, P([[0.15, 0.1], [0.85, 0.1], [0.85, -0.35], [0.53, -0.35]]), 0.045);
    const lamp = fbulb(scene, [gx, gy + 0.14], 0.55);
    lamp.shine(1);
    const e = felectrons(scene, [a, fpath(P([[-0.15, 0.1], [0.15, 0.1]])), b], { gap: 0.4, size: 0.2 });

    const marks = [[-0.6, 1.6], [2.25, 1.85], [-0.4, -0.65], [2.2, -0.75]]
      .map(([x, y], i) => fmark(scene, i === 3, [x, y], 0.22));
    scene.label('Steckdose: nie!', [-1.45, -0.1, 0.2]);
    scene.label('Wasser: Gefahr!', [1.45, -0.1, 0.2]);
    scene.label('Kurzschluss: heiß!', [-1.45, -2.4, 0.3]);
    scene.label('So ist es richtig', [1.45, -2.4, 0.3]);
    return (t) => {
      marks.forEach((m, i) => {
        const p = smooth(0.8 + i * 1.5, 1.3 + i * 1.5, t);
        m.visible = p > 0.01;
        m.setScale(Math.max(0.01, p * (1 + 0.1 * Math.sin(t * 4 + i))));
      });
      for (let i = 0; i < 10; i++) {
        const w = t * 1.3 + i * 0.31, f = w % 1, an = i * 2.4 + Math.floor(w) * 1.7;
        spark.set(i, [Math.cos(an) * f * 0.6, Math.sin(an) * f * 0.6], 0.26, '#fff06a', (1 - f) * 0.9);
      }
      for (let i = 0; i < 16; i++) {
        const f = (t * 0.7 + i * 0.23) % 1;
        drops.set(i, [-0.65 + ((i * 0.41) % 1.35), 0.75 - f * 1.25], 0.2, '#8fd4ff', Math.sin(f * Math.PI));
      }
      const warm = 0.65 + 0.35 * Math.sin(t * 3);
      hot.stroke = F.mix('#ff3c14', '#ff7a14', warm);
      for (let i = 0; i < 7; i++) {
        const an = Math.PI * (i / 6);
        heat.set(i, [sx - Math.cos(an) * 0.75, sy + Math.sin(an) * 0.65 - 0.15], 0.7, '#ff5420', 0.35 * warm);
      }
      e.set2(t * 0.5);
    };
  }

  WW.addLesson({
    section: 'physik',
    topic: 'strom',
    id: 'stromkreis',
    title: 'Der Stromkreis',
    summary: 'Wie Strom fließt und die Lampe leuchtet',
    flat: true,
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
        scene: koennen, view: { radius: 3.2, target: [0, -0.15] }, still: 10,
      },
      {
        title: 'Die Batterie',
        text: '<p>Eine <b>Batterie</b> hat zwei Anschlüsse: den <b>Pluspol</b> und den <b>Minuspol</b>.</p><p>Am Minuspol drängen sich viele <b>Elektronen</b>. Das sind winzige Teilchen. Sie wollen zum Pluspol.</p>',
        fact: 'Elektronen sind so klein, dass man sie auch mit dem besten Lichtmikroskop nicht sehen kann. Hier sind sie riesig gemalt.',
        scene: batterie, view: { radius: 2.8, target: [-0.3, -0.15] }, still: 8,
      },
      {
        title: 'Der Stromkreis',
        text: '<p>Verbinden Drähte den Minuspol über eine Lampe mit dem Pluspol, entsteht ein <b>Stromkreis</b>.</p><p>Jetzt wandern die Elektronen vom <b>Minuspol</b> zum <b>Pluspol</b>. Die Lampe leuchtet!</p><p>Ist irgendwo eine Lücke, fließt kein Strom.</p>',
        fact: 'Die Elektronen stecken schon überall im Draht. Wird der Kreis geschlossen, setzen sich alle fast gleichzeitig in Bewegung.',
        scene: kreis, view: { radius: 3.0, target: [0, 0.15] }, still: 11,
      },
      {
        title: 'Der Schalter',
        text: '<p>Ein <b>Schalter</b> ist eine Lücke, die du öffnen und schließen kannst.</p><p><b>Schalter zu:</b> Der Kreis ist geschlossen, die Lampe leuchtet.</p><p><b>Schalter offen:</b> Der Strom ist unterbrochen.</p>',
        fact: 'Auch der Lichtschalter an der Wand öffnet oder schließt innen nur eine Lücke im Stromkreis.',
        scene: schalter, view: { radius: 3.0, target: [-0.15, 0.15] }, still: 7,
      },
      {
        title: 'Leiter und Nichtleiter',
        text: '<p>Stoffe, durch die Strom gut fließen kann, heißen <b>Leiter</b>. Dazu gehören <b>Metalle</b> wie Eisen und Kupfer.</p><p>Trockenes Holz, Plastik und Gummi sind <b>Nichtleiter</b>. Die Lampe bleibt aus.</p>',
        fact: 'Stromkabel sind innen aus Metall, meist Kupfer, und außen aus Kunststoff. Die Hülle schützt dich.',
        scene: leiter, view: { radius: 2.9, target: [0, -0.1] }, still: 15,
      },
      {
        title: 'Woher kommt der Strom?',
        text: '<p><b>Windräder</b> machen Strom aus Wind. <b>Solarzellen</b> machen Strom aus Sonnenlicht.</p><p>In vielen <b>Kraftwerken</b> treibt heißer Dampf eine große Maschine an. Leitungen bringen den Strom zu dir.</p>',
        fact: 'Die Maschine, die aus einer Drehung Strom macht, heißt Generator. Ein Fahrraddynamo ist ein kleiner Generator.',
        scene: woher, view: { radius: 3, target: [0, -0.1] }, still: 12,
      },
      {
        title: 'Vorsicht, Strom!',
        text: '<p>Strom aus der <b>Steckdose</b> ist <b>lebensgefährlich</b>! Stecke nie etwas hinein. Elektrogeräte dürfen nie ans Wasser.</p><p>Experimentiere nur mit <b>kleinen Batterien</b>. Verbinde ihre Pole nie direkt mit einem Draht: Draht und Batterie werden sehr heiß.</p>',
        fact: 'Hat jemand einen Stromschlag, fass ihn nicht an. Hole sofort Erwachsene oder rufe die 112. Und: Batterien niemals in den Mund nehmen!',
        scene: vorsicht, view: { radius: 2.85, target: [0, -0.25] }, still: 9,
      },
    ],
  });
})(window.WW);
