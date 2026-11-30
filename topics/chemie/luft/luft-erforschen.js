/* Unterthema: Chemie › Luft › Luft erforschen
   Die Schritte laufen auf der 2D-Bühne. Nur das Vorschaubild (art) mit dem Heißluftballon ist 3D. */
(function (WW) {
  'use strict';
  const { models, kit, cloud, node, geo, smooth, mix, clamp, random, V, M } = WW;
  const { skin, solid, once, merge } = models;
  const F = WW.flat;
  const TAU = Math.PI * 2;

  /* ---------- Luftteilchen: ein Teilchen = ein Knoten ---------- */
  const KINDS = {
    n: { color: '#8ec2ff', light: '#eaf5ff', pair: true },
    o: { color: '#ff735c', light: '#ffd8cc', pair: true },
    a: { color: '#ffd45c', light: '#fff6d0', pair: false },
  };

  /* Zwei verbundene Atome (Stickstoff N2, Sauerstoff O2) oder ein einzelnes (Argon); scale = Größe */
  function particle(scene, kind, scale, pos = [0, 0]) {
    const k = KINDS[kind];
    const atoms = k.pair ? [-0.55, 0.55] : [0];
    const r = k.pair ? 0.8 : 1;
    return scene.add(F.path((ctx) => {
      atoms.forEach((x) => {
        ctx.fillStyle = F.rgba(k.color, 0.2);
        ctx.beginPath(); ctx.arc(x, 0, r * 1.5, 0, TAU); ctx.fill();
      });
      atoms.forEach((x) => {
        ctx.fillStyle = k.color;
        ctx.beginPath(); ctx.arc(x, 0, r, 0, TAU); ctx.fill();
        ctx.fillStyle = k.light;
        ctx.beginPath(); ctx.arc(x - r * 0.3, r * 0.32, r * 0.34, 0, TAU); ctx.fill();
      });
    }, { pos, scale }));
  }

  /* Hin und her zwischen -half und +half */
  const bounce = (x, half) => {
    const w = half * 2;
    const m = (((x + half) % (2 * w)) + 2 * w) % (2 * w);
    return (m < w ? m : 2 * w - m) - half;
  };

  const spots = (count, seed) => {
    const r = random(seed);
    return Array.from({ length: count }, () => Array.from({ length: 7 }, r));
  };

  const drift = (s, t, hx, hy) => [
    bounce(s[0] * 20 + t * (0.15 + s[1] * 0.25) * (s[6] > 0.5 ? 1 : -1), hx),
    bounce(s[2] * 20 + t * (0.12 + s[3] * 0.22), hy),
  ];

  const tumble = (m, s, t) => { m.rot = s[1] * 6 + t * s[3]; };

  /* Die Mischung für ein Bild: etwa 4 von 5 Teilchen sind Stickstoff */
  const kindOf = (i) => i % 5 === 2 ? 'o' : 'n';

  /* Rotierende Rechtecke und Linien im Weltmaßstab */
  const toWorld = (pos, a, p) => {
    const c = Math.cos(a), s = Math.sin(a);
    return [pos[0] + p[0] * c - p[1] * s, pos[1] + p[0] * s + p[1] * c];
  };

  /* ---------- 1. Unsichtbar, aber da ---------- */
  function unsichtbar(scene) {
    const seeds = spots(70, 311);
    const parts = seeds.map((s, i) => particle(scene, kindOf(i), 0.11));
    const lens = scene.add(F.path((ctx) => {
      ctx.fillStyle = 'rgba(214,241,255,0.14)';
      ctx.beginPath(); ctx.arc(0, 0, 0.7, 0, TAU); ctx.fill();
      ctx.lineCap = 'round';
      ctx.strokeStyle = '#c8864a'; ctx.lineWidth = 0.1;
      ctx.beginPath(); ctx.moveTo(0.52, -0.52); ctx.lineTo(1.0, -1.0); ctx.stroke();
      ctx.shadowColor = '#ffd27a'; ctx.shadowBlur = 0.15 * ctx.k;
      ctx.strokeStyle = '#ffd27a'; ctx.lineWidth = 0.07;
      ctx.beginPath(); ctx.arc(0, 0, 0.72, 0, TAU); ctx.stroke();
      ctx.shadowBlur = 0;
      ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 0.04;
      ctx.beginPath(); ctx.arc(0, 0, 0.56, 2.4, 3.2); ctx.stroke();
    }, { order: 5 }));
    const hint = scene.label('Hier ist doch nichts?', [0, 1.75, 0]);
    scene.label('Zauberlupe', lens, [0, 0.78, 0]);
    return (t) => {
      const all = smooth(9, 10.5, t);
      const a = t * 0.75;
      const center = [Math.sin(a) * 0.85, Math.sin(a * 1.7 + 0.4) * 0.55 - 0.1];
      lens.pos = [center[0], center[1], 0];
      lens.alpha = 1 - all;
      lens.visible = all < 0.99;
      parts.forEach((m, i) => {
        const p = drift(seeds[i], t, 1.8, 1.65);
        m.pos = [p[0], p[1], 0];
        tumble(m, seeds[i], t);
        const seen = smooth(0.72, 0.55, Math.hypot(p[0] - center[0], p[1] - center[1]));
        m.alpha = Math.max(seen, all);
        m.visible = m.alpha > 0.02;
      });
      hint.setText(t < 3 ? 'Hier ist doch nichts?' : t < 9.5 ? 'Doch! Lauter winzige Teilchen' : 'Überall ist Luft!');
    };
  }

  /* ---------- 2. Luft braucht Platz ---------- */
  function platz(scene) {
    const R = 0.55, H = 0.7, LEVEL = 0.15, TX = 1.85, TB = -1.85, TT = 0.6;
    const st = { pos: [0, 1], a: 0, fill: -H, t: 0 };
    /* Becken mit Wasser; im Glas bleibt die Luft frei (ausgeschnitten) */
    scene.add(F.path((ctx) => {
      const w = ctx.createLinearGradient(0, LEVEL, 0, TB);
      w.addColorStop(0, 'rgba(100,205,255,0.5)'); w.addColorStop(1, 'rgba(40,120,200,0.7)');
      const y0 = Math.min(H - 0.04, Math.max(-H, st.fill));
      const air = [[-(R - 0.04), y0], [R - 0.04, y0], [R - 0.04, H - 0.05], [-(R - 0.04), H - 0.05]].map((p) => toWorld(st.pos, st.a, p));
      ctx.save();
      ctx.beginPath(); ctx.rect(-10, -10, 20, 20);
      ctx.moveTo(air[0][0], air[0][1]); air.slice(1).forEach((p) => ctx.lineTo(p[0], p[1])); ctx.closePath();
      ctx.clip('evenodd');
      ctx.fillStyle = w; ctx.fillRect(-TX, TB, 2 * TX, LEVEL - TB);
      ctx.restore();
      ctx.strokeStyle = '#d6f4ff'; ctx.lineWidth = 0.045; ctx.lineCap = 'round';
      ctx.beginPath();
      for (let x = -TX; x <= TX + 0.01; x += 0.1) { const y = LEVEL + 0.015 * Math.sin(x * 5 + st.t * 2); (x === -TX ? ctx.moveTo(x, y) : ctx.lineTo(x, y)); }
      ctx.stroke();
      ctx.strokeStyle = 'rgba(191,228,244,0.8)'; ctx.lineWidth = 0.05; ctx.lineJoin = 'round';
      ctx.beginPath(); ctx.moveTo(-TX, TT); ctx.lineTo(-TX, TB); ctx.lineTo(TX, TB); ctx.lineTo(TX, TT); ctx.stroke();
    }, { order: -1 }));

    const glass = scene.add(F.path((ctx) => {
      ctx.fillStyle = 'rgba(228,246,255,0.14)';
      ctx.beginPath(); ctx.moveTo(-R, -H); ctx.lineTo(-R, H - 0.12); ctx.quadraticCurveTo(-R, H, -R + 0.12, H);
      ctx.lineTo(R - 0.12, H); ctx.quadraticCurveTo(R, H, R, H - 0.12); ctx.lineTo(R, -H); ctx.closePath(); ctx.fill();
      ctx.shadowColor = '#e4f8ff'; ctx.shadowBlur = 0.1 * ctx.k;
      ctx.strokeStyle = '#e4f8ff'; ctx.lineWidth = 0.04; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(-R, -H); ctx.lineTo(-R, H - 0.12); ctx.quadraticCurveTo(-R, H, -R + 0.12, H);
      ctx.lineTo(R - 0.12, H); ctx.quadraticCurveTo(R, H, R, H - 0.12); ctx.lineTo(R, -H); ctx.stroke();
      ctx.shadowBlur = 0;
      ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 0.04;
      ctx.beginPath(); ctx.moveTo(-R + 0.14, H - 0.25); ctx.lineTo(-R + 0.14, -H + 0.2); ctx.stroke();
    }, { order: 3 }));
    const dry = ['#fff6dc', '#ffffff'], wet = ['#8a9a9a', '#c0d8e0'];
    const paper = scene.add(F.path((ctx) => {
      const c = paper.wet ? wet : dry;
      ctx.fillStyle = c[0]; ctx.beginPath(); ctx.ellipse(0, 0, 0.36, 0.23, 0, 0, TAU); ctx.fill();
      ctx.strokeStyle = c[1]; ctx.lineWidth = 0.03; ctx.beginPath(); ctx.ellipse(0, 0.02, 0.28, 0.14, 0.2, 0.3, 2.6); ctx.stroke();
    }, { order: 2 }));
    paper.wet = false;
    const seeds = spots(16, 331);
    const air = seeds.map((s, i) => particle(scene, kindOf(i), 0.07));
    const escape = scene.add(F.cloud(14));
    const state = scene.label('Glas mit der Öffnung nach unten', [0, 1.65, 0]);
    const paperLabel = scene.label('Papier', paper, [0, 0.12, 0]);

    return (t) => {
      const down = smooth(1, 4, t) * (1 - smooth(8, 10, t)) + smooth(10.5, 12.5, t);
      const tilt = smooth(12.5, 13.8, t);
      const flood = smooth(13, 15.8, t);
      const pos = [0, mix(1.0, -0.75, down)];
      const a = tilt * 1.15;
      const under = clamp((LEVEL - (pos[1] - H)) / 1.55);
      const fill = -H + under * 0.1 + flood * (2 * H - 0.05);
      Object.assign(st, { pos, a, fill, t });
      glass.pos = [pos[0], pos[1], 0]; glass.rot = a;
      const pp = toWorld(pos, a, [0, H - 0.3]);
      paper.pos = [pp[0], pp[1], 0]; paper.rot = a;
      air.forEach((m, i) => {
        const p = drift(seeds[i], t * 1.6, 0.36, 0.5);
        const low = Math.max(fill + 0.1, -H + 0.1);
        const w = toWorld(pos, a, [p[0], mix(low, H - 0.1, p[1] + 0.5)]);
        m.pos = [w[0], w[1], 0];
        tumble(m, seeds[i], t);
        m.alpha = 1 - smooth(i / 20, i / 20 + 0.2, flood);
        m.visible = m.alpha > 0.02;
      });
      paper.wet = flood > 0.75;
      /* Blasen steigen vom unteren Rand nach oben */
      const bubbling = smooth(13, 13.4, t) * (1 - smooth(15.8, 16.8, t));
      const lip = toWorld(pos, a, [R, -H]);
      for (let i = 0; i < 14; i++) {
        const f = (i / 14 + t * 0.85) % 1;
        escape.set(i, [lip[0] + 0.05 + Math.sin(i * 2.3 + t * 5) * 0.1, mix(lip[1] + 0.1, LEVEL + 0.1, f)],
          0.16 + (i % 4) * 0.05, '#ffffff', bubbling * Math.min(1, Math.sin(f * Math.PI) * 3) * 0.8);
      }
      paperLabel.visible = t < 1 || (t > 4 && t < 8) || t > 15.2;
      paperLabel.setText(flood > 0.75 ? 'Jetzt ist das Papier nass' : down > 0.9 ? 'Das Papier bleibt trocken!' : 'Trockenes Papier');
      state.setText(t < 4 ? 'Das Glas gerade eintauchen …' : t < 8 ? 'Die Luft lässt kein Wasser hinein' : t < 10.5 ? 'Wieder heraus' : t < 13 ? 'Und jetzt schräg halten …' : 'Die Luft blubbert hinaus');
    };
  }

  /* ---------- 3. Ein Gemisch: 100 Teilchen ---------- */
  function gemisch(scene) {
    const seeds = spots(100, 347);
    /* Feste Plätze nach Sorte: 78 Stickstoff, 21 Sauerstoff, 1 Argon */
    const place = (i) => {
      if (i < 78) return [(i % 13 - 6) * 0.27, 1.5 - Math.floor(i / 13) * 0.26];
      if (i < 99) {
        const k = i - 78, row = k < 11 ? 0 : 1;
        return [row ? (k - 11 - 4.5) * 0.27 : (k - 5) * 0.27, -0.55 - row * 0.28];
      }
      return [0, -1.65];
    };
    const halo = scene.add(F.cloud(1));
    const parts = seeds.map((s, i) => particle(scene, i < 78 ? 'n' : i < 99 ? 'o' : 'a', i === 99 ? 0.15 : 0.085));
    const mixed = scene.label('Luft: bunt gemischt', [0, 1.75, 0]);
    const names = [
      scene.label('78 Stickstoff', [0, 1.8, 0]),
      scene.label('21 Sauerstoff', [0, -0.3, 0]),
      scene.label('1 anderes (Argon)', [0, -1.45, 0]),
    ];
    return (t) => {
      const sorted = (k) => smooth(3.5 + k, 5.5 + k, t);
      parts.forEach((m, i) => {
        const s = seeds[i];
        const p = sorted(s[6]);
        const d = drift(s, t * 1.5, 1.75, 1.6), q = place(i);
        m.pos = [mix(d[0], q[0], p), mix(d[1], q[1], p), 0];
        m.rot = (s[1] * 6 + t * s[3] * (1 - p)) * (1 - p);
      });
      halo.set(0, parts[99].pos, 0.9, '#ffcf4a', 0.45 + 0.15 * Math.sin(t * 5));
      names.forEach((l) => { l.visible = t > 6; });
      mixed.visible = t < 4;
    };
  }

  /* ---------- 4. Luft wiegt etwas ---------- */
  function gewicht(scene) {
    const PIVOT = 1.15, ARM = 1.25;
    /* Ständer */
    scene.add(F.line([0, -0.35], [0, PIVOT], { color: '#c8864a', w: 0.1 }));
    scene.add(F.rect({ pos: [0, -0.4], w: 0.9, h: 0.14, color: '#c8864a', radius: 0.05 }));
    const beam = scene.add(F.line([-ARM, PIVOT], [ARM, PIVOT], { color: '#ffd27a', w: 0.07, glow: 0.4 }));
    scene.add(F.disc({ pos: [0, PIVOT], r: 0.12, color: '#ffd27a', glow: 0.3 }));
    const sides = [-1, 1].map((s) => {
      const string = scene.add(F.line([s * ARM, PIVOT], [s * ARM, PIVOT - 0.4], { color: '#f0f8ff', w: 0.02 }));
      const col = s < 0 ? ['#ff6a58', '#ffe0d0', '#d84a3c'] : ['#ffb347', '#fff0d0', '#d88a2c'];
      const body = scene.add(F.path((ctx) => {
        const x = body.sx, y = body.sy;
        ctx.shadowColor = col[0]; ctx.shadowBlur = 0.25 * ctx.k;
        const g = ctx.createRadialGradient(-x * 0.35, y * 0.4, 0.03, 0, 0, Math.max(x, y));
        g.addColorStop(0, col[1]); g.addColorStop(0.35, col[0]); g.addColorStop(1, F.shade(col[0], -0.3));
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.moveTo(0, y); ctx.bezierCurveTo(x * 1.25, y * 0.9, x * 0.95, -y * 0.8, 0.0, -y); ctx.bezierCurveTo(-x * 0.95, -y * 0.8, -x * 1.25, y * 0.9, 0, y); ctx.fill();
        ctx.shadowBlur = 0;
        ctx.fillStyle = col[2];
        ctx.beginPath(); ctx.ellipse(0, y + 0.02, 0.06, 0.045, 0, 0, TAU); ctx.fill();
      }, { order: 1 }));
      body.sx = 0.46; body.sy = 0.55;
      return { s, string, body };
    });
    const needle = scene.add(F.path((ctx) => {
      ctx.strokeStyle = '#f4faff'; ctx.lineWidth = 0.035; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0.5, -0.12); ctx.stroke();
      ctx.fillStyle = '#ff5a70'; ctx.beginPath(); ctx.arc(0.54, -0.13, 0.07, 0, TAU); ctx.fill();
    }, { order: 3 }));
    const hiss = scene.add(F.cloud(16));

    /* 1 Liter Luft als Würfel */
    scene.add(F.rect({ pos: [0, -1.35], w: 0.78, h: 0.78, color: 'rgba(214,241,255,0.12)', stroke: '#d6f1ff', strokeW: 0.04, radius: 0.06 }));
    const seeds = spots(14, 353);
    const inside = seeds.map((s, i) => particle(scene, kindOf(i), 0.08));
    scene.label('1 Liter Luft: etwa 1,2 Gramm', [0, -0.92, 0]);
    const state = scene.label('Gleich schwer', [0, 1.55, 0]);
    const empty = scene.label('Luft ist raus', sides[1].body, [0, -0.62, 0]);
    const full = scene.label('voll: schwerer', sides[0].body, [0, -0.85, 0]);

    return (t) => {
      const out = smooth(3.5, 7, t);
      const tilt = smooth(3.8, 7.2, t) * 0.2 + Math.sin(t * 2.2) * 0.008 * (1 - out);
      const end = (s) => [s * ARM * Math.cos(tilt), PIVOT + s * ARM * Math.sin(tilt)];
      beam.set(end(-1), end(1));
      sides.forEach(({ s, string, body }) => {
        const e = end(s);
        const gone = s > 0 ? out : 0;
        body.sx = mix(0.46, 0.15, gone); body.sy = mix(0.55, 0.26, gone);
        const y = e[1] - 0.35;
        string.set(e, [e[0], y]);
        body.pos = [e[0], y - body.sy * 0.95, 0];
      });
      const prick = smooth(2.2, 3.4, t) * (1 - smooth(7, 8, t));
      const knot = [sides[1].body.pos[0], sides[1].body.pos[1] + sides[1].body.sy * 0.95];
      const spot = [knot[0] + 0.14, knot[1] - 0.08];
      needle.pos = [mix(1.55, spot[0], prick), mix(-0.1, spot[1], prick), 0];
      needle.alpha = smooth(1.8, 2.4, t) * (1 - smooth(7.5, 8.2, t));
      const leaking = smooth(3.4, 3.8, t) * (1 - smooth(6.4, 7.2, t));
      for (let i = 0; i < 16; i++) {
        const f = (i / 16 + t * 1.1) % 1;
        hiss.set(i, [spot[0] + f * 0.45, spot[1] - f * (0.2 + (i % 5) * 0.12)], 0.15, '#ffffff', leaking * (1 - f) * 0.8);
      }
      inside.forEach((m, i) => {
        const p = drift(seeds[i], t, 0.27, 0.27);
        m.pos = [p[0], p[1] - 1.35, 0];
        tumble(m, seeds[i], t);
      });
      state.setText(t < 3.4 ? 'Gleich schwer' : t < 7 ? 'Pffff …' : 'Die volle Seite sinkt');
      full.visible = out > 0.8;
      empty.visible = out > 0.8;
    };
  }

  /* ---------- Heißluftballon ---------- */
  const PROFILE = [[0.24, -0.4], [0.34, -0.25], [0.58, 0.05], [0.76, 0.4], [0.8, 0.66], [0.7, 0.96], [0.48, 1.17], [0.22, 1.28], [0.001, 1.31]];

  function hotAir(parent) {
    const g = parent.add(node());
    g.add(node({ geo: once('che-envelope', () => geo.lathe(PROFILE, 40)), mat: skin('#ff8a50', '#ffe0b0', 0.2, { noise: 0, rimAlpha: 0.45, emissive: 0.05 }), order: 0.4 }));
    g.add(node({
      geo: once('che-stripes', () => merge(Array.from({ length: 10 }, (_, k) => {
        const a = k / 10 * Math.PI * 2;
        return { g: geo.tube(PROFILE.map(([r, y]) => [Math.cos(a) * r, y, Math.sin(a) * r]), 0.022, 32, 6), m: M.identity() };
      }))),
      mat: solid('#ffd27a', '#fff2c4', { emissive: 0.15 }),
    }));
    g.add(node({ geo: once('che-mouth', () => geo.torus(0.24, 0.035, 48, 8)), mat: solid('#e8604a', '#ffc8b0'), pos: [0, -0.4, 0] }));
    kit.box(g, [0.42, 0.3, 0.42], '#b87840', [0, -0.88, 0], 'solid', 0.2);
    for (const [x, z] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) kit.rod(g, [x * 0.18, -0.76, z * 0.18], [x * 0.17, -0.4, z * 0.17], 0.012, '#f4e0c0', 'flat');
    g.flame = g.add(cloud(5));
    g.burn = (strength, t) => {
      for (let i = 0; i < 5; i++) {
        const f = (i / 5 + t * 2.4) % 1;
        g.flame.set(i, [Math.sin(t * 11 + i * 2) * 0.04, -0.66 + f * 0.34, 0], 0.4 * (1 - f * 0.6), i % 2 ? '#ff8020' : '#ffc040', strength * (1 - f * 0.5) * 0.85);
      }
    };
    return g;
  }

  /* Heißluftballon in 2D (Seitenansicht) */
  function balloon2d(scene) {
    return scene.add(F.path((ctx) => {
      const left = PROFILE.map(([r, y]) => [-r, y]), right = PROFILE.map(([r, y]) => [r, y]);
      const outline = () => { ctx.beginPath(); right.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); left.slice().reverse().forEach((p) => ctx.lineTo(p[0], p[1])); ctx.closePath(); };
      ctx.shadowColor = '#ff8a50'; ctx.shadowBlur = 0.25 * ctx.k;
      const g = ctx.createRadialGradient(-0.25, 0.7, 0.05, 0, 0.5, 0.9);
      g.addColorStop(0, '#ffc89a'); g.addColorStop(0.5, '#ff8a50'); g.addColorStop(1, '#c8502c');
      ctx.fillStyle = g; outline(); ctx.fill();
      ctx.shadowBlur = 0;
      ctx.save(); outline(); ctx.clip();
      ctx.strokeStyle = 'rgba(255,214,130,0.85)'; ctx.lineWidth = 0.05;
      [0.9, 0.55, 0.2, -0.2, -0.55, -0.9].forEach((c) => {
        ctx.beginPath(); PROFILE.forEach(([r, y], i) => (i ? ctx.lineTo(c * r, y) : ctx.moveTo(c * r, y))); ctx.stroke();
      });
      ctx.restore();
      ctx.strokeStyle = '#e8604a'; ctx.lineWidth = 0.06;
      ctx.beginPath(); ctx.moveTo(-0.24, -0.4); ctx.lineTo(0.24, -0.4); ctx.stroke();
      ctx.strokeStyle = '#f4e0c0'; ctx.lineWidth = 0.02;
      [[-0.18, -0.76, -0.24, -0.4], [0.18, -0.76, 0.24, -0.4]].forEach(([a, b, c, d]) => { ctx.beginPath(); ctx.moveTo(a, b); ctx.lineTo(c, d); ctx.stroke(); });
      ctx.fillStyle = '#b87840';
      ctx.beginPath(); ctx.roundRect ? ctx.roundRect(-0.21, -1.03, 0.42, 0.3, 0.05) : ctx.rect(-0.21, -1.03, 0.42, 0.3); ctx.fill();
    }));
  }

  /* ---------- 5. Warme Luft steigt auf ---------- */
  function warm(scene) {
    scene.add(F.rect({ pos: [0, -1.82], w: 4.6, h: 0.18, color: '#4f9a58', radius: 0.08, shine: 0.25 }));
    const balloon = balloon2d(scene);
    const flame = scene.add(F.cloud(5));
    const seeds = spots(34, 359);
    const inner = seeds.map((s, i) => particle(scene, kindOf(i), 0.075));
    const air = spots(26, 367);
    const outer = air.map((s, i) => particle(scene, kindOf(i), 0.065));
    const state = scene.label('Am Boden', balloon, [0, 1.1, 0]);
    const flameLabel = scene.label('Flamme', balloon, [-0.85, -0.7, 0]);
    return (t) => {
      const hot = smooth(1, 5, t);
      const rise = smooth(4, 9, t);
      const fl = smooth(0.5, 1.2, t);
      const y = mix(-0.7, 0.28, rise) + Math.sin(t * 1.4) * 0.03 * rise;
      const bp = [Math.sin(t * 0.5) * 0.12 * rise, y];
      balloon.pos = [bp[0], bp[1], 0];
      for (let i = 0; i < 5; i++) {
        const f = (i / 5 + t * 2.4) % 1;
        flame.set(i, [bp[0] + Math.sin(t * 11 + i * 2) * 0.04, bp[1] - 0.66 + f * 0.34], 0.45 * (1 - f * 0.6), i % 2 ? '#ff8020' : '#ffc040', fl * (t > 7 ? 0.7 : 1) * (1 - f * 0.5) * 0.9);
      }
      inner.forEach((m, i) => {
        const s = seeds[i];
        const p = drift(s, t * (0.8 + hot * 2.2), 0.46, 0.5);
        const home = [p[0], 0.5 + p[1]];
        tumble(m, s, t * (1 + hot * 2));
        /* Ein Teil der Teilchen wird unten hinausgedrängt */
        const leaves = i % 5 < 2;
        const away = leaves ? smooth(i / 60, i / 60 + 0.45, hot) : 0;
        const side = i % 2 ? 1 : -1;
        const target = [side * (0.6 + s[2] * 0.5), -0.75 - s[4] * 0.2];
        const l = away < 0.5 ? V.lerp([...home, 0], [side * 0.1, -0.38, 0], away * 2) : V.lerp([side * 0.1, -0.38, 0], [...target, 0], away * 2 - 1);
        m.pos = [bp[0] + l[0], bp[1] + l[1], 0];
        m.alpha = 1 - smooth(0.75, 1, away);
        m.visible = m.alpha > 0.02;
      });
      outer.forEach((m, i) => {
        const s = air[i];
        const side = i % 2 ? 1 : -1;
        m.pos = [side * (1.25 + s[0] * 0.8) + Math.sin(t * 0.7 + s[1] * 6) * 0.08, -1.5 + ((i >> 1) / 13) * 2.9 + Math.sin(t * 0.9 + s[3] * 6) * 0.1, 0];
        tumble(m, s, t * 0.6);
        m.alpha = 0.85;
      });
      state.setText(t < 1 ? 'Am Boden' : t < 5 ? 'Die Luft wird heiß' : 'Leichter: Er steigt!');
      flameLabel.visible = fl > 0.5;
    };
  }

  /* ---------- 6. Wind ---------- */
  function wind(scene) {
    scene.add(F.rect({ pos: [-0.65, -1.45], w: 2.5, h: 0.2, color: '#4f9a58', radius: 0.08, shine: 0.2 }));
    scene.add(F.rect({ pos: [1.2, -1.45], w: 1.3, h: 0.2, color: '#d8a860', radius: 0.08, shine: 0.2 }));
    const halo = scene.add(F.cloud(1));
    halo.set(0, [1.45, 1.55], 1.8, '#ffa030', 0.35);
    scene.add(F.disc({ pos: [1.45, 1.55], r: 0.22, color: '#ffd450', glow: 0.8, flat: true }));

    /* Windrad */
    const hub = [-0.35, -0.35];
    scene.add(F.line([hub[0], -1.35], hub, { color: '#f0d8b0', w: 0.07 }));
    const colors = ['#ff6a58', '#ffd24a', '#7ee08a', '#c890ff'];
    const wheel = scene.add(F.path((ctx) => {
      colors.forEach((c, k) => {
        ctx.save(); ctx.rotate(k * Math.PI / 2);
        ctx.fillStyle = c; ctx.beginPath(); ctx.ellipse(0.33, 0.07, 0.24, 0.085, 0.3, 0, TAU); ctx.fill();
        ctx.restore();
      });
      ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(0, 0, 0.09, 0, TAU); ctx.fill();
    }, { pos: [hub[0], hub[1], 0.1] }));

    /* Grasbüschel biegen sich im Wind */
    const blades = Array.from({ length: 14 }, () => scene.add(F.line([0, 0], [0, 0.3], { color: '#7ccc6a', w: 0.035 })));
    const path = [[-1.7, -0.75], [-0.7, -0.92], [0.45, -0.95], [1.15, -0.65], [1.35, 0.1], [1.1, 0.8], [0.2, 1.05], [-0.9, 0.95], [-1.6, 0.4], [-1.7, -0.75]];
    const along = (f) => {
      const n = path.length - 1, s = clamp(f) * n, i = Math.min(n - 1, Math.floor(s)), u = s - i;
      return [mix(path[i][0], path[i + 1][0], u), mix(path[i][1], path[i + 1][1], u)];
    };
    const N = 70;
    const stream = scene.add(F.cloud(N));
    const r = random(373);
    const jitter = Array.from({ length: N }, () => [(r() - 0.5) * 0.28, (r() - 0.5) * 0.28]);
    const heat = scene.add(F.cloud(7));
    scene.label('Warme Luft steigt auf', [1.2, 0.3, 0]);
    scene.label('Wind: kühle Luft strömt nach', [-0.55, -1.75, 0]);
    scene.label('Oben kühlt sie ab', [-0.4, 1.25, 0]);
    return (t) => {
      for (let i = 0; i < N; i++) {
        const f = (i / N + t * 0.11) % 1;
        const p = along(f);
        const hot = smooth(0.24, 0.38, f) * (1 - smooth(0.52, 0.68, f));
        stream.set(i, [p[0] + jitter[i][0], p[1] + jitter[i][1]], 0.2, hot > 0.5 ? '#ffb050' : '#e8f8ff', 0.85);
      }
      for (let i = 0; i < 7; i++) heat.set(i, [0.75 + i * 0.16, -1.2 + Math.sin(t * 3 + i * 2) * 0.05], 0.45, '#ff9830', 0.4);
      const gust = 1 + 0.25 * Math.sin(t * 1.3);
      wheel.rot = -(t * 3.6 - Math.cos(t * 1.3) * 0.7);
      blades.forEach((b, i) => {
        const x = -1.75 + i * 0.16 + (i % 3) * 0.02;
        const bend = (0.5 + 0.2 * Math.sin(t * 4 + i)) * gust;
        b.set([x, -1.35], [x + Math.sin(bend) * 0.28, -1.35 + Math.cos(bend) * 0.28]);
      });
    };
  }

  /* ---------- 7. Die Lufthülle der Erde ---------- */
  const LAND = [[-0.7, 0.45, 0.5, 0.3, 0.5], [-0.35, 0.0, 0.2, 0.34, 0.2], [0.55, 0.35, 0.45, 0.25, -0.4], [0.35, -0.3, 0.3, 0.4, 0.3], [-0.2, -0.75, 0.55, 0.22, 0.1], [1.05, -0.05, 0.22, 0.2, 0], [-1.2, -0.2, 0.3, 0.2, 0.6]];

  function huelle(scene) {
    const E = 1.2, A = 1.45;
    const st = { t: 0 };
    scene.add(F.path((ctx) => {
      const g = ctx.createRadialGradient(0, 0, E, 0, 0, A);
      g.addColorStop(0, 'rgba(124,200,255,0.22)'); g.addColorStop(0.85, 'rgba(124,200,255,0.18)'); g.addColorStop(1, 'rgba(160,220,255,0.4)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, A, 0, TAU); ctx.fill();
      ctx.strokeStyle = 'rgba(190,230,255,0.55)'; ctx.lineWidth = 0.03; ctx.beginPath(); ctx.arc(0, 0, A, 0, TAU); ctx.stroke();
      const ocean = ctx.createRadialGradient(-E * 0.35, E * 0.4, E * 0.1, 0, 0, E);
      ocean.addColorStop(0, '#7ccaf4'); ocean.addColorStop(0.5, '#2f8ad0'); ocean.addColorStop(1, '#1a4f8a');
      ctx.fillStyle = ocean; ctx.beginPath(); ctx.arc(0, 0, E, 0, TAU); ctx.fill();
      ctx.save(); ctx.beginPath(); ctx.arc(0, 0, E, 0, TAU); ctx.clip();
      LAND.forEach(([cx, cy, rx, ry, rot]) => {
        const x = ((cx * 1.1 + st.t * 0.06 + 2.4) % 4.8) - 2.4;
        const sq = Math.sqrt(Math.max(0.08, 1 - Math.pow(x / E, 2)));
        ctx.fillStyle = '#6cc058';
        ctx.beginPath(); ctx.ellipse(x, cy * 1.1, rx * 1.1 * sq, ry * 1.1, rot, 0, TAU); ctx.fill();
        ctx.fillStyle = '#8ed46a';
        ctx.beginPath(); ctx.ellipse(x - rx * 0.1 * sq, cy * 1.1 + ry * 0.15, rx * 0.66 * sq, ry * 0.6, rot, 0, TAU); ctx.fill();
      });
      const sh = ctx.createRadialGradient(-E * 0.45, E * 0.45, E * 0.45, -E * 0.2, E * 0.2, E * 1.4);
      sh.addColorStop(0, 'rgba(5,10,40,0)'); sh.addColorStop(1, 'rgba(5,10,40,0.6)');
      ctx.fillStyle = sh; ctx.fillRect(-E, -E, 2 * E, 2 * E);
      ctx.restore();
    }, { order: -1 }));
    const N = 110;
    const ring = scene.add(F.cloud(N));
    const r = random(379);
    const air = Array.from({ length: N }, (_, i) => ({ a: i / N * TAU + r() * 0.05, h: Math.pow(r(), 1.8), v: 0.04 + r() * 0.05 }));
    /* Sternschnuppen: kleine Brocken verglühen in der Lufthülle */
    const rocks = [0.75, 2.45, 5.55].map((a, k) => ({ a, k, trail: scene.add(F.cloud(9)) }));
    scene.add(F.sparkles({ seed: 377, count: 24, spread: [2.3, 2.3], color: '#ffffff', alpha: 0.6, size: 0.07 }));
    scene.label('Erde', [0, 0, 0]);
    scene.label('Lufthülle: die Atmosphäre', [0, A, 0]);
    scene.label('Sternschnuppe', [Math.cos(5.55) * 1.5, Math.sin(5.55) * 1.5, 0]);
    return (t) => {
      st.t = t;
      air.forEach((p, i) => {
        const a = p.a + t * p.v, d = E + 0.04 + p.h * (A - E - 0.04);
        ring.set(i, [Math.cos(a) * d, Math.sin(a) * d], 0.16, '#cfeeff', 0.8 * (1 - p.h * 0.75));
      });
      rocks.forEach(({ a, k, trail }) => {
        const f = ((t + k * 1.5) % 4.5) / 2;
        const slant = 0.5;
        for (let i = 0; i < 9; i++) {
          const g = f - i * 0.035;
          const d = mix(2.05, E + 0.12, clamp(g));
          const turn = a + (clamp(g) - 0.5) * slant;
          const burning = smooth(A + 0.08, A - 0.05, d);
          const alive = g > 0 && g < 1 ? 1 - smooth(0.78, 1, f) : 0;
          trail.set(i, [Math.cos(turn) * d, Math.sin(turn) * d], (0.14 + burning * 0.3) * (1 - i / 11),
            burning > 0.4 ? '#ffb040' : '#d8d0c8', alive * (i ? 0.2 + burning * 0.7 : 0.95) * (1 - i / 10));
        }
      });
    };
  }

  WW.addLesson({
    section: 'chemie',
    topic: 'luft',
    id: 'luft-erforschen',
    flat: true,
    title: 'Luft',
    summary: 'Unsichtbar und doch da',
    view: { radius: 1.7 },
    art: (scene) => {
      const g = scene.add(node());
      const balloon = hotAir(g);
      balloon.setScale(1.25);
      return (t) => {
        balloon.pos = [0, -0.1 + Math.sin(t * 0.8) * 0.08, 0];
        balloon.rot[1] = t * 0.25;
        balloon.burn(0.9, t);
      };
    },
    steps: [
      {
        title: 'Unsichtbar, aber da',
        text: '<p><b>Luft</b> kannst du nicht sehen. Trotzdem ist sie überall um dich herum.</p><p>Sie besteht aus unvorstellbar vielen winzigen <b>Teilchen</b>. Sie sausen ständig umher.</p><p>Wedle mit der Hand: Du <b>spürst</b> die Luft!</p>',
        fact: 'Die Teilchen sind so klein, dass auch eine echte Lupe sie nicht zeigt. Unsere Zauberlupe malt sie viel zu groß.',
        scene: unsichtbar, view: { radius: 2.15 },
      },
      {
        title: 'Luft braucht Platz',
        text: '<p>Stülpe ein Glas um und drücke es <b>gerade</b> ins Wasser. Innen klebt ein Stück Papier.</p><p>Das Papier bleibt <b>trocken</b>! Im Glas ist Luft, und wo Luft ist, kann kein Wasser sein.</p><p>Hältst du das Glas schräg, blubbert die Luft hinaus.</p>',
        fact: 'Probiere es im Waschbecken aus. Das Wasser steigt nur ein winziges Stück ins Glas, weil sich Luft ein wenig zusammendrücken lässt.',
        scene: platz, view: { radius: 2.4, target: [0, 0.2] }, still: 16,
      },
      {
        title: 'Ein Gemisch aus Gasen',
        text: '<p>Luft ist ein <b>Gemisch</b>. Von 100 Teilchen sind ungefähr:</p><ul><li><b>78 Stickstoff</b></li><li><b>21 Sauerstoff</b></li><li><b>1</b> etwas anderes, meist <b>Argon</b></li></ul><p>Den Sauerstoff brauchst du zum Atmen.</p>',
        fact: 'Auch Kohlendioxid ist dabei, aber nur sehr wenig: etwa 4 von 10 000 Teilchen. Pflanzen brauchen es zum Wachsen. Dazu kommt noch unterschiedlich viel Wasserdampf.',
        scene: gemisch, view: { radius: 2.2 }, still: 9,
      },
      {
        title: 'Luft wiegt etwas',
        text: '<p>Zwei volle Luftballons hängen an einem Stab. Er ist im <b>Gleichgewicht</b>.</p><p>Aus einem Ballon entweicht die Luft. Jetzt sinkt die Seite mit dem <b>vollen</b> Ballon.</p><p><b>1 Liter</b> Luft wiegt etwa <b>1,2 Gramm</b>.</p>',
        fact: 'Die Luft in einem Kinderzimmer kann über 30 Kilogramm wiegen. Der Unterschied zwischen den beiden Ballons ist aber winzig.',
        scene: gewicht, view: { radius: 2.15 }, still: 9.5,
      },
      {
        title: 'Warme Luft steigt auf',
        text: '<p>Wird Luft warm, dehnt sie sich aus. Ihre Teilchen brauchen mehr Platz.</p><p>Im Ballon bleiben dann <b>weniger Teilchen</b>. Die warme Luft ist <b>leichter</b> als die kühle Luft außen.</p><p>Darum steigt der <b>Heißluftballon</b> nach oben.</p>',
        fact: 'Die ersten Menschen flogen 1783 in Frankreich mit einem Heißluftballon. Feuer ist gefährlich: Zünde nie selbst etwas an!',
        scene: warm, view: { radius: 2.2 }, still: 12,
      },
      {
        title: 'Wind ist bewegte Luft',
        text: '<p>Die Sonne wärmt den Boden nicht überall gleich stark.</p><p>Über warmem Boden <b>steigt</b> die Luft auf. Kühlere Luft <b>strömt nach</b>.</p><p>Diese bewegte Luft nennst du <b>Wind</b>. Er dreht Windräder und biegt das Gras.</p>',
        fact: 'Große Windräder machen aus Wind elektrischen Strom.',
        scene: wind, view: { radius: 2.25 },
      },
      {
        title: 'Die Lufthülle der Erde',
        text: '<p>Die Luft umgibt die ganze Erde. Diese Hülle heißt <b>Atmosphäre</b>. Die Schwerkraft hält sie fest.</p><p>Sie ist sehr <b>dünn</b> und schützt uns: vor großer Kälte in der Nacht und vor einem Teil der Sonnenstrahlen. Kleine Brocken aus dem All <b>verglühen</b> in ihr.</p>',
        fact: 'Im Bild ist die Hülle viel zu dick gezeichnet. Fast die ganze Luft steckt in den untersten 30 Kilometern. Je höher du steigst, desto dünner wird sie.',
        scene: huelle, view: { radius: 2.2 }, still: 12,
      },
    ],
  });
})(window.WW);
