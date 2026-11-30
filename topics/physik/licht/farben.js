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

  /* ================= 2D-Bühne (WW.flat) ================= */
  const F = WW.flat;
  const TAU = Math.PI * 2;
  const lerp2 = (a, b, f) => [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
  const clamp = WW.clamp;
  /* Hex-Farbe mischen, Ergebnis wieder als Hex (für F.disc & Co.) */
  const hexMix = (a, b, f) => {
    const x = F.hex(a), y = F.hex(b);
    return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * f).toString(16).padStart(2, '0')).join('');
  };
  const sparkle = (scene, seed = 21) => scene.add(F.sparkles({ seed, spread: [3.6, 3], size: 0.13 }));

  /* Lichtstrahl von a nach b: set(a, b, Anteil, Deckkraft, t) wie in 3D */
  function fbeam(scene, color, radius = 0.05) {
    const g = scene.add(F.group({ order: 1 }));
    const wide = g.add(F.line([0, 0], [0, 0], { color, w: radius * 3.6, alpha: 0.2 }));
    const core = g.add(F.line([0, 0], [0, 0], { color, w: radius * 1.5, glow: 0.45 }));
    const dots = g.add(F.cloud(3));
    g.visible = false;
    g.set = (a, b, grow = 1, alpha = 1, t = 0) => {
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]) * grow;
      g.visible = len > 0.01 && alpha > 0.01;
      g.alpha = alpha;
      const e = lerp2(a, b, grow);
      core.set(a, e); wide.set(a, e);
      for (let i = 0; i < 3; i++) dots.set(i, lerp2(a, b, ((t * 0.5 + i / 3) % 1) * grow), radius * 6, color, 0.55);
    };
    return g;
  }

  /* Apfel (Radius ≈ 1); shine(0..1) = Helligkeit */
  const APPLE_EDGE = Array.from({ length: 61 }, (_, i) => {
    const a = (i / 60) * TAU, y = Math.sin(a);
    const f = 1 - 0.3 * Math.exp(-(1 - y) * 14) - 0.16 * Math.exp(-(1 + y) * 16) + 0.04 * y;
    return [Math.cos(a) * f, y * f];
  });
  function fapple(scene, pos, scale = 1, rot = 0, order = 1) {
    const g = scene.add(F.group({ pos, scale, rot, order }));
    let k = 1;
    const dim = (hex) => F.mix('#000000', hex, k);
    g.add(F.path((ctx) => {
      ctx.strokeStyle = dim('#8a5a32'); ctx.lineWidth = 0.11; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(0, 0.6); ctx.quadraticCurveTo(0.04, 0.95, 0.18, 1.22); ctx.stroke();
      ctx.save(); ctx.translate(0.46, 1.05); ctx.rotate(0.35);
      ctx.fillStyle = dim('#5fae4a'); ctx.beginPath(); ctx.ellipse(0, 0, 0.36, 0.12, 0, 0, TAU); ctx.fill();
      ctx.restore();
      const gr = ctx.createRadialGradient(-0.35, 0.4, 0.05, 0, 0, 1.15);
      gr.addColorStop(0, dim('#f0705e')); gr.addColorStop(0.5, dim('#c01c1e')); gr.addColorStop(1, dim('#85101a'));
      ctx.fillStyle = gr;
      ctx.beginPath();
      APPLE_EDGE.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(150,170,190,0.3)'; ctx.lineWidth = 0.03; ctx.stroke();
    }));
    g.shine = (v) => { k = v; };
    return g;
  }

  /* Lampe: leuchtende Kugel, shine(0..1) */
  function flamp(scene, pos) {
    const g = scene.add(F.group({ pos, order: 1 }));
    const halo = g.add(F.cloud(1, { order: -1 }));
    const ball = g.add(F.disc({ r: 0.42, color: '#fff0cf', glow: 0, flat: true }));
    g.shine = (k) => {
      ball.color = hexMix('#33383c', '#fff0cf', k);
      halo.set(0, [0, 0], 3.4, '#ffe2a8', 0.75 * k);
    };
    g.shine(1);
    return g;
  }

  /* Auge von der Seite, blickt nach links. open: Schnitt durch das Auge. */
  function feye(scene, open, pos, scale = 1, rot = 0) {
    return scene.add(F.path((ctx) => {
      if (!open) {
        const g = ctx.createRadialGradient(0.3, 0.3, 0.1, 0, 0, 1.4);
        g.addColorStop(0, '#f6efe9'); g.addColorStop(1, '#bcb2ac');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, 1.4, 0, TAU); ctx.fill();
        ctx.fillStyle = 'rgba(207,238,255,0.8)'; ctx.beginPath(); ctx.ellipse(-1.18, 0, 0.42, 0.66, 0, 0, TAU); ctx.fill();
        ctx.fillStyle = '#3f9fae'; ctx.beginPath(); ctx.ellipse(-1.3, 0, 0.13, 0.55, 0, 0, TAU); ctx.fill();
        ctx.fillStyle = '#0c1418'; ctx.beginPath(); ctx.ellipse(-1.33, 0, 0.09, 0.27, 0, 0, TAU); ctx.fill();
        return;
      }
      /* Sehnerv */
      ctx.strokeStyle = '#e8b070'; ctx.lineWidth = 0.34; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(1.3, -0.2); ctx.quadraticCurveTo(2.2, -0.5, 3.0, -1.55); ctx.stroke();
      /* Augapfel (aufgeschnitten) */
      ctx.fillStyle = 'rgba(232,214,204,0.22)'; ctx.beginPath(); ctx.arc(0, 0, 1.4, 0, TAU); ctx.fill();
      ctx.strokeStyle = 'rgba(232,200,184,0.75)'; ctx.lineWidth = 0.06; ctx.stroke();
      /* Netzhaut */
      ctx.strokeStyle = '#e0785c'; ctx.lineWidth = 0.13;
      ctx.beginPath(); ctx.arc(0, 0, 1.31, -1.15, 1.15); ctx.stroke();
      /* Hornhaut, Iris, Linse */
      ctx.fillStyle = 'rgba(207,238,255,0.35)'; ctx.beginPath(); ctx.ellipse(-1.18, 0, 0.42, 0.66, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = '#3f9fae';
      for (const s of [-1, 1]) { rr2(ctx, -1.39, s * 0.43 - 0.15, 0.16, 0.3, 0.06); ctx.fill(); }
      ctx.fillStyle = 'rgba(191,232,246,0.7)'; ctx.shadowColor = '#bfe8f6'; ctx.shadowBlur = ctx.k * 0.15;
      ctx.beginPath(); ctx.ellipse(-0.85, 0, 0.24, 0.55, 0, 0, TAU); ctx.fill();
      ctx.shadowBlur = 0;
    }, { pos, scale, rot, order: 0.5 }));
  }
  function rr2(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }

  /* ---------- 1. Ohne Licht keine Farben ---------- */
  function dunkel(scene) {
    sparkle(scene);
    const A = [0.7, -0.5];
    const a = fapple(scene, A, 1.35);
    const l = flamp(scene, [-2.3, 1.5]);
    const rays = [125, 170, 205].map((d) => ({
      b: fbeam(scene, '#fff1d0', 0.04),
      p: [A[0] + Math.cos(d * Math.PI / 180) * 1.3, A[1] + Math.sin(d * Math.PI / 180) * 1.3],
    }));
    const state = scene.label('Licht aus', l, [0, 0.5, 0]);
    scene.label('Apfel', a, [0.55, 0.6, 0.6]);
    return (t) => {
      const on = smooth(3, 3.8, t);
      l.shine(on);
      a.shine(mix(0.07, 1, on));
      rays.forEach(({ b, p }) => b.set([-2.3, 1.5], p, smooth(3, 4, t), on * 0.8, t));
      state.setText(on > 0.5 ? 'Licht an!' : 'Licht aus');
    };
  }

  /* ---------- 2. Weißes Licht ist eine Mischung ---------- */
  function prisma(scene) {
    sparkle(scene);
    const p = scene.add(F.poly([[0, 1.5], [-1.3, -0.75], [1.3, -0.75]], { fill: 'rgba(169,214,230,0.16)', stroke: '#9ac4d4', w: 0.045, glow: 0.5, order: 0.5 }));
    const white = fbeam(scene, '#fff4e0', 0.09);
    const inside = fbeam(scene, '#fff4e0', 0.09);
    const rays = SPECTRUM.map(([, c]) => fbeam(scene, c, 0.065));
    scene.label('Weißes Licht', [-2.7, -0.75, 0]);
    scene.label('Glasprisma', p, [0, 1.5, 0.4]);
    const red = scene.label('Rot', [3.3, -0.12, 0]);
    const violet = scene.label('Violett', [3.2, -2.0, 0]);
    return (t) => {
      white.set([-4, -1.1], [-0.65, 0], smooth(0.3, 2.2, t), 1, t);
      inside.set([-0.65, 0], [0.65, 0], smooth(2.2, 2.8, t), 0.6, t);
      const out = smooth(2.8, 5, t);
      rays.forEach((r, i) => r.set([0.65, 0.04 - i * 0.02], [3.5, -0.15 - i * 0.37], out, 1, t));
      red.visible = violet.visible = out > 0.9;
    };
  }

  /* ---------- 3. Regenbogen ---------- */
  function regenbogen(scene) {
    const arcs = SPECTRUM.map(([, c], i) => {
      const r = 3.1 - i * 0.2;
      const points = Array.from({ length: 41 }, (_, k) => {
        const a = (k / 40) * Math.PI;
        return [-Math.cos(a) * r, Math.sin(a) * r - 1.5];
      });
      return scene.add(F.poly(points, { stroke: c, w: 0.2, glow: 0.35, order: 0.5 }));
    });
    const total = 90;
    const rain = scene.add(F.cloud(total, { order: 1 }));
    const r = random(71);
    const drops = Array.from({ length: total }, () => ({ x: (r() - 0.5) * 9, y: r() * 6, s: 0.12 + r() * 0.2, v: 0.7 + r() * 0.8 }));
    scene.label('Regentropfen', [-2.6, 2.1, 0]);
    const outer = scene.label('Rot ist außen', [1.55, 1.18, 0]);
    const inner = scene.label('Violett ist innen', [0, 0.6, 0]);
    return (t) => {
      drops.forEach((d, i) => {
        const y = 3.5 - ((d.y + t * d.v) % 6);
        rain.set(i, [d.x, y], d.s, '#d6f1ff', 0.6);
      });
      arcs.forEach((a, i) => { a.alpha = 0.85 * smooth(0.8 + i * 0.5, 2 + i * 0.5, t); });
      outer.visible = t > 2;
      inner.visible = t > 4.5;
    };
  }

  /* ---------- 4. Warum ist der Apfel rot? ---------- */
  function roterApfel(scene) {
    sparkle(scene);
    const l = flamp(scene, [-3.1, 1.7]);
    fapple(scene, [-0.2, -0.8], 1.15);
    const e = feye(scene, false, [2.8, 1.15], 0.6, 0.45);
    const incoming = SPECTRUM.map(([, c], i) => ({
      b: fbeam(scene, c, 0.04),
      from: [-2.85 + i * 0.1, 1.55 - i * 0.08],
      to: [-1.15 + i * 0.2, -0.15 + i * 0.07 + Math.sin(i * 1.1) * 0.08],
    }));
    const back = [0, 1, 2].map(() => fbeam(scene, '#ff4438', 0.055));
    const swallow = scene.add(F.cloud(6, { order: 2 }));
    scene.label('Lampe', l, [0, 0.5, 0]);
    const red = scene.label('Nur Rot prallt ab', [0.95, 0.35, 0.8]);
    scene.label('Dein Auge', e, [0, 1.45, 0]);
    return (t) => {
      const down = smooth(0.4, 3, t);
      incoming.forEach(({ b, from, to }, i) => {
        b.set(from, to, down, 1, t);
        const gulp = i === 0 ? 0 : smooth(2.8, 3.2, t) * (1 - smooth(3.4, 4.6, t));
        swallow.set(i, to, 0.3 + gulp * 0.6, SPECTRUM[i][1], gulp);
      });
      const up = smooth(3.3, 5.5, t);
      back.forEach((b, i) => b.set([-0.1 + i * 0.22, 0.0 - i * 0.2], [2.05, 0.9 - i * 0.14], up, 1, t));
      red.visible = up > 0.6;
    };
  }

  /* ---------- 5. Weiß und Schwarz ---------- */
  function weissSchwarz(scene) {
    sparkle(scene);
    const white = scene.add(F.disc({ pos: [-1.8, -0.7], r: 1.05, color: '#f2eee8', glow: 0.12, order: 0.5 }));
    const black = scene.add(F.disc({ pos: [1.8, -0.7], r: 1.05, color: '#1a2228', glow: 0, order: 0.5 }));
    scene.add(F.ring({ pos: [1.8, -0.7], r: 1.05, w: 0.025, color: '#5a6a76', order: 0.55 }));
    const sets = [white, black].map((target) => SPECTRUM.map(([, c], i) => {
      const x = target.pos[0] + (i - 2.5) * 0.25;
      return { b: fbeam(scene, c, 0.032), r: fbeam(scene, c, 0.032), from: [x * 0.45 + (i - 2.5) * 0.12, 2.7], hit: [x, 0.26 - Math.pow(i - 2.5, 2) * 0.03], i };
    }));
    const warm = scene.add(F.cloud(1, { order: 0.6 }));
    const wl = scene.label('Weiß', white, [0, -0.35, 1]);
    const bl = scene.label('Schwarz', black, [0, -0.35, 1]);
    return (t) => {
      sets.forEach((rays, side) => rays.forEach(({ b, r, from, hit, i }) => {
        b.set(from, hit, smooth(0.4, 2.8, t), 1, t);
        const a = Math.PI * (0.97 - i * 0.075);
        const to = [-1.8 + Math.cos(a) * 1.9, -0.1 + Math.sin(a) * 1.35];
        r.set(hit, to, side === 0 ? smooth(2.9, 4.6, t) : 0, 1, t);
      }));
      const heat = smooth(3.2, 6, t);
      warm.set(0, [1.8, -0.7], 3.6, '#ff6a30', heat * (0.3 + 0.05 * Math.sin(t * 5)));
      wl.setText(t > 3.5 ? 'Weiß: wirft alles zurück' : 'Weiß');
      bl.setText(t > 3.5 ? 'Schwarz: schluckt alles' : 'Schwarz');
    };
  }

  /* ---------- 6. Das Auge ---------- */
  function auge(scene) {
    sparkle(scene);
    const e = feye(scene, true, [0.5, 0]);
    fapple(scene, [-3.0, -0.1], 0.62);
    const picture = fapple(scene, [1.68, 0], 0.3, Math.PI, 2);
    const top = [fbeam(scene, '#ffd27a', 0.025), fbeam(scene, '#ffd27a', 0.025)];
    const bottom = [fbeam(scene, '#9fe6ff', 0.025), fbeam(scene, '#9fe6ff', 0.025)];
    scene.label('Pupille', e, [-1.35, 0.32, 0]);
    scene.label('Linse', e, [-0.85, -0.5, 0.1]);
    scene.label('Netzhaut', e, [0.8, 1.02, 0]);
    scene.label('Zum Gehirn', e, [2.5, -0.95, -0.2]);
    const pl = scene.label('Bild steht Kopf', picture, [0, -1.1, 0]);
    return (t) => {
      const a1 = smooth(0.5, 2.5, t), a2 = smooth(2.5, 3.8, t);
      const pupil = [-0.82, 0];
      top[0].set([-2.95, 0.45], pupil, a1, 1, t);
      top[1].set(pupil, [1.7, -0.32], a2, 1, t);
      bottom[0].set([-3.0, -0.65], pupil, a1, 1, t);
      bottom[1].set(pupil, [1.7, 0.29], a2, 1, t);
      picture.alpha = smooth(3.5, 4.5, t);
      pl.visible = t > 4.5;
    };
  }

  /* ---------- 7. Zapfen und Stäbchen ---------- */
  function zapfen(scene) {
    const base = -1.3;
    scene.add(F.rect({ pos: [0, base - 0.3], w: 7.6, h: 0.6, color: '#c9705a', radius: 0.15, shine: 0.25, order: 0 }));
    const kinds = ['#ff5a4a', '#52e070', '#4f8cff'];
    const coneHalf = [[0.09, 0], [0.1, 0.4], [0.2, 0.62], [0.19, 0.85], [0.11, 1.15], [0.04, 1.42]];
    const rodHalf = [[0.05, 0], [0.055, 0.6], [0.1, 0.75], [0.1, 1.65], [0.07, 1.72]];
    const outline = (h, tip) => h.map(([x, y]) => [x, y]).concat([[0, tip]], h.slice().reverse().map(([x, y]) => [-x, y]));
    const cells = [];
    for (let i = 0; i < 12; i++) {
      const kind = i % 4, x = -2.75 + i * 0.5;
      const node = scene.add(F.poly(kind === 3 ? outline(rodHalf, 1.74) : outline(coneHalf, 1.46),
        { fill: kind === 3 ? '#b9c4cc' : kinds[kind], pos: [x, base], order: 0.5 }));
      cells.push({ x, kind, node });
    }
    const glow = scene.add(F.cloud(cells.length, { order: 0.8 }));
    const total = 50;
    const rain = scene.add(F.cloud(total, { order: 0.9 }));
    const r = random(83);
    const drops = Array.from({ length: total }, () => ({ x: (r() - 0.5) * 6, p: r() }));
    scene.label('Zapfen', [cells[4].x, base + 1.46, 0]);
    scene.label('Stäbchen', [cells[7].x, base + 1.74, 0]);
    const light = scene.label('Rotes Licht', [0, 2.1, 0]);
    const phases = [['Rotes Licht', '#ff5a4a'], ['Grünes Licht', '#52e070'], ['Blaues Licht', '#4f8cff']];
    return (t) => {
      const k = Math.min(2, Math.floor(t / 4)), part = t - k * 4;
      const on = smooth(0.9, 1.7, part) * (k === 2 ? 1 : 1 - smooth(3.4, 4, part));
      cells.forEach((c, i) => {
        const lit = c.kind === k ? on : 0;
        if (c.kind < 3) c.node.fill = hexMix(kinds[c.kind], '#ffffff', lit * 0.45);
        glow.set(i, [c.x, base + 0.85], 1.5, phases[k][1], c.kind === k ? on * 0.55 : 0);
      });
      drops.forEach((d, i) => {
        const f = (d.p + t * 0.45) % 1;
        rain.set(i, [d.x, 2.2 - f * 2.4], 0.22, phases[k][1], Math.sin(f * Math.PI) * smooth(0, 0.5, part) * (k === 2 ? 1 : 1 - smooth(3.4, 4, part)));
      });
      light.setText(phases[k][0]);
    };
  }

  /* ---------- 8. Das Gehirn mischt ---------- */
  function mischen(scene) {
    sparkle(scene);
    scene.add(F.path((ctx) => {
      ctx.fillStyle = 'rgba(3,7,10,0.82)'; ctx.beginPath(); ctx.arc(0, 0, 3, 0, TAU); ctx.fill();
      ctx.strokeStyle = '#e8b078'; ctx.lineWidth = 0.05; ctx.shadowColor = '#e8b078'; ctx.shadowBlur = ctx.k * 0.1; ctx.stroke();
    }, { order: -1 }));
    const angles = [150, 30, 270].map((d) => d * Math.PI / 180);
    const cols = ['#d90805', '#05b80a', '#0a1ae6'];
    const lights = cols.map((c, i) => scene.add(F.path((ctx) => {
      ctx.globalCompositeOperation = 'lighter';
      const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1.35);
      g.addColorStop(0, c); g.addColorStop(0.85, c); g.addColorStop(1, F.rgba(c, 0));
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, 1.35, 0, TAU); ctx.fill();
      ctx.globalCompositeOperation = 'source-over';
    }, { order: i * 0.01 })));
    const names = ['Rot', 'Grün', 'Blau'].map((n, i) => scene.label(n, lights[i], [0, 0, 0]));
    const mixes = [['Gelb', 90], ['Pink', 210], ['Türkis', 330]].map(([n, d]) => {
      const a = d * Math.PI / 180;
      return scene.label(n, [Math.cos(a) * 1.05, Math.sin(a) * 1.05, 0]);
    });
    const white = scene.label('Weiß', [0, 0, 0]);
    return (t) => {
      const join = smooth(1.5, 5, t);
      const d = mix(1.65, 0.8, join);
      lights.forEach((l, i) => {
        l.pos = [Math.cos(angles[i]) * d, Math.sin(angles[i]) * d, 0];
        const out = mix(0, 0.55, join);
        names[i].offset = [Math.cos(angles[i]) * out, Math.sin(angles[i]) * out, 0];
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
    flat: true,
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
        scene: dunkel, view: { radius: 3.0, target: [-0.3, 0] }, still: 8,
      },
      {
        title: 'Weißes Licht ist bunt',
        text: '<p>Sonnenlicht sieht weiß aus. In Wirklichkeit ist es eine <b>Mischung aus vielen Farben</b>.</p><p>Ein <b>Prisma</b> aus Glas knickt jede Farbe ein bisschen anders ab. So werden die Farben getrennt.</p>',
        fact: 'Der Forscher Isaac Newton hat das vor mehr als 300 Jahren mit solchen Prismen untersucht.',
        scene: prisma, view: { radius: 3.0, target: [0.5, -0.4] }, still: 8,
      },
      {
        title: 'Der Regenbogen',
        text: '<p>Regentropfen wirken wie viele winzige Prismen. Sie trennen das Sonnenlicht in seine Farben.</p><p>Einen <b>Regenbogen</b> siehst du, wenn es vor dir regnet und die <b>Sonne hinter dir</b> scheint.</p>',
        fact: 'Die Reihenfolge ist immer gleich: Rot, Orange, Gelb, Grün, Blau, Violett – von außen nach innen.',
        scene: regenbogen, view: { radius: 2.8, target: [0, 0] }, still: 9,
      },
      {
        title: 'Warum ist der Apfel rot?',
        text: '<p>Das Licht mit allen Farben trifft auf den Apfel.</p><p>Die Schale <b>schluckt</b> die meisten Farben. Vor allem das <b>rote Licht prallt ab</b> und fliegt in dein Auge. Darum sieht der Apfel rot aus.</p>',
        fact: 'Ein grünes Blatt wirft vor allem grünes Licht zurück. Die anderen Farben nutzt die Pflanze zum großen Teil zum Wachsen.',
        scene: roterApfel, view: { radius: 3.4, target: [0.1, 0.3] }, still: 8,
      },
      {
        title: 'Weiß und Schwarz',
        text: '<p>Etwas <b>Weißes</b> wirft fast alle Farben zurück. Zusammen sehen sie weiß aus.</p><p>Etwas <b>Schwarzes</b> schluckt fast alles Licht. Zu deinem Auge kommt kaum etwas zurück.</p>',
        fact: 'Das geschluckte Licht wird zu Wärme. Deshalb wird dir in einem schwarzen T-Shirt in der Sonne schneller heiß.',
        scene: weissSchwarz, view: { radius: 3.0, target: [-0.3, 0.4] }, still: 8,
      },
      {
        title: 'Das Licht kommt ins Auge',
        text: '<p>Das Licht schlüpft durch die <b>Pupille</b>, das schwarze Loch in der Mitte deines Auges.</p><p>Die <b>Linse</b> bündelt es. Hinten auf der <b>Netzhaut</b> entsteht ein kleines Bild – und das steht auf dem Kopf!</p>',
        fact: 'Dein Gehirn ist daran gewöhnt. Du siehst alles richtig herum.',
        scene: auge, view: { radius: 3.3, target: [0.1, -0.2] }, still: 8,
      },
      {
        title: 'Zapfen und Stäbchen',
        text: '<p>Auf der Netzhaut sitzen Millionen winziger Sinneszellen.</p><p>Die <b>Zapfen</b> erkennen Farben. Es gibt drei Sorten: für <b>Rot</b>, <b>Grün</b> und <b>Blau</b>.</p><p>Die <b>Stäbchen</b> helfen dir, bei wenig Licht zu sehen, aber nur hell und dunkel.</p>',
        fact: 'Darum sehen in der Nacht alle Dinge fast grau aus. Die Zellen sind hier bunt gemalt, damit du die Sorten unterscheiden kannst.',
        scene: zapfen, view: { radius: 2.7, target: [0, 0.1] }, still: 12,
      },
      {
        title: 'Dein Gehirn mischt die Farben',
        text: '<p>Die Zapfen schicken Nachrichten an dein <b>Gehirn</b>. Es setzt daraus alle Farben zusammen.</p><p>Melden sich die roten und die grünen Zapfen zugleich, siehst du <b>Gelb</b>. Melden sich alle drei kräftig, siehst du <b>Weiß</b>.</p>',
        fact: 'Bildschirme mischen genauso: nur mit roten, grünen und blauen Lichtpunkten. Beim Malen mit dem Farbkasten ist das Mischen anders.',
        scene: mischen, view: { radius: 3.2, target: [0, 0] }, still: 8,
      },
    ],
  });
})(window.WW);
