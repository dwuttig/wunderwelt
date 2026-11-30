/* Unterthema: Physik › Kräfte › Schwerkraft */
(function (WW) {
  'use strict';
  const { models, kit, cloud, node, geo, mat, smooth, mix, clamp, random, V } = WW;
  const { skin, solid, once } = models;
  const { ball, box, tube, rod, arrow, child, paint, decor } = kit;

  const PULL = '#ffb450';
  const SUN = [-0.45, 0.45, 0.75];

  /* ---------- Modelle ---------- */
  function apple(parent, scale = 1) {
    const g = parent.add(node({ scale }));
    ball(g, mat({ color: '#c8201e', color2: '#dc5020', blend: 1.6, rim: '#e0685a', emissive: 0.06, spec: 0.4 }), [0, 0, 0], [0.33, 0.3, 0.33]);
    tube(g, [[0, 0.24, 0], [0.02, 0.38, 0], [0.09, 0.46, 0]], 0.028, '#8a5a32');
    ball(g, '#5fae4a', [0.17, 0.38, 0], [0.13, 0.035, 0.08]);
    return g;
  }

  /* Fallen mit kleinem Hüpfer: Höhe über dem Boden nach s Sekunden */
  function fall(h, s, a = 3.2) {
    if (s <= 0) return h;
    const hit = Math.sqrt(2 * h / a);
    if (s < hit) return h - 0.5 * a * s * s;
    const v = a * hit * 0.28, u = s - hit;
    return Math.max(0, v * u - 0.5 * a * u * u);
  }


  /* ================= 2D-Bühne (WW.flat) ================= */
  const F = WW.flat;
  const TAU = Math.PI * 2;
  const lerp2 = (a, b, f) => [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
  const sparkle = (scene, seed) => scene.add(F.sparkles({ seed, spread: [3.6, 3], size: 0.13 }));

  /* Apfel (halbe Breite 0.33), pos/rot/scale am Knoten */
  function fapple(scene, pos, scale = 1, rot = 0) {
    return scene.add(F.path((ctx) => {
      ctx.strokeStyle = '#8a5a32'; ctx.lineWidth = 0.06; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(0, 0.22); ctx.quadraticCurveTo(0.02, 0.36, 0.09, 0.46); ctx.stroke();
      ctx.fillStyle = '#5fae4a'; ctx.beginPath(); ctx.ellipse(0.19, 0.38, 0.14, 0.05, 0.4, 0, TAU); ctx.fill();
      const g = ctx.createRadialGradient(-0.1, 0.1, 0.03, 0, 0, 0.36);
      g.addColorStop(0, '#f0705e'); g.addColorStop(0.55, '#c8201e'); g.addColorStop(1, '#8a1218');
      ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(0, 0, 0.34, 0.31, 0, 0, TAU); ctx.fill();
    }, { pos, scale, rot, order: 1 }));
  }

  /* Erde von vorne; glass = durchsichtig. phase verschiebt die Länder (Drehung). */
  const LANDS = [[-0.3, 0.35, 0.35, 0.22, 0.3], [-0.2, -0.2, 0.22, 0.4, 0.2], [0.45, 0.3, 0.4, 0.25, -0.2], [0.4, -0.4, 0.25, 0.18, 0.1], [-0.75, 0, 0.2, 0.3, 0]];
  function fearth(scene, pos, R, glass = false, order = 0.5) {
    const n = scene.add(F.path((ctx) => {
      ctx.save();
      ctx.beginPath(); ctx.arc(0, 0, R, 0, TAU); ctx.clip();
      const g = ctx.createRadialGradient(-0.4 * R, 0.4 * R, 0.1 * R, 0, 0, R);
      if (glass) { g.addColorStop(0, 'rgba(110,180,235,0.5)'); g.addColorStop(1, 'rgba(47,120,184,0.3)'); }
      else { g.addColorStop(0, '#5aa8e8'); g.addColorStop(0.6, '#2f78b8'); g.addColorStop(1, '#143a68'); }
      ctx.fillStyle = g; ctx.fillRect(-R, -R, 2 * R, 2 * R);
      ctx.fillStyle = glass ? 'rgba(95,164,92,0.4)' : '#5fa45c';
      for (const off of [-2, 0, 2]) {
        for (const [x, y, a, b, rot] of LANDS) {
          ctx.beginPath(); ctx.ellipse((x + off + n.phase) * R, y * R, a * R, b * R, rot, 0, TAU); ctx.fill();
        }
      }
      if (!glass) {
        const s = ctx.createRadialGradient(-0.35 * R, 0.35 * R, 0.4 * R, 0, 0, 1.05 * R);
        s.addColorStop(0, 'rgba(0,0,20,0)'); s.addColorStop(1, 'rgba(0,0,20,0.5)');
        ctx.fillStyle = s; ctx.fillRect(-R, -R, 2 * R, 2 * R);
      }
      ctx.restore();
      ctx.strokeStyle = 'rgba(106,184,240,0.7)'; ctx.lineWidth = R * 0.05;
      ctx.shadowColor = '#6ab8f0'; ctx.shadowBlur = ctx.k * R * 0.12;
      ctx.beginPath(); ctx.arc(0, 0, R, 0, TAU); ctx.stroke();
    }, { pos, order }));
    n.phase = 0;
    return n;
  }

  function fmoon(scene, pos, r, order = 0.5) {
    return scene.add(F.path((ctx) => {
      const g = ctx.createRadialGradient(-0.35 * r, 0.35 * r, 0.1 * r, 0, 0, r);
      g.addColorStop(0, '#e8e4da'); g.addColorStop(0.6, '#b0aca2'); g.addColorStop(1, '#6a6862');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.fill();
      ctx.fillStyle = 'rgba(80,78,74,0.35)';
      [[0.3, 0.3, 0.2], [-0.35, -0.1, 0.25], [0.1, -0.45, 0.14], [0.45, -0.2, 0.1]].forEach(([x, y, k]) => {
        ctx.beginPath(); ctx.arc(x * r, y * r, k * r, 0, TAU); ctx.fill();
      });
      ctx.strokeStyle = 'rgba(220,230,255,0.35)'; ctx.lineWidth = r * 0.05;
      ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.stroke();
    }, { pos, order }));
  }

  /* Freundliche Figur (Höhe ca. 2.5, Mitte bei y = 0) */
  function fchild(scene, pos, scale, color, helmet = false, rot = 0) {
    return scene.add(F.path((ctx) => {
      const g = ctx.createLinearGradient(0, -1.7, 0, 1.2);
      g.addColorStop(0, F.shade(color, -0.25)); g.addColorStop(1, F.shade(color, 0.25));
      ctx.strokeStyle = g; ctx.fillStyle = g; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      ctx.lineWidth = 0.26; ctx.beginPath();
      for (const s of [-1, 1]) { ctx.moveTo(s * 0.22, -0.85); ctx.lineTo(s * 0.25, -1.3); ctx.lineTo(s * 0.28, -1.7); }
      ctx.stroke();
      ctx.lineWidth = 0.2; ctx.beginPath();
      for (const s of [-1, 1]) { ctx.moveTo(s * 0.28, -0.05); ctx.lineTo(s * 0.6, -0.35); ctx.lineTo(s * 0.72, -0.75); }
      ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-0.52, -0.9); ctx.lineTo(0.52, -0.9); ctx.lineTo(0.45, -0.3); ctx.lineTo(0.3, 0.1); ctx.lineTo(-0.3, 0.1); ctx.lineTo(-0.45, -0.3);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = F.shade(color, 0.15); ctx.beginPath(); ctx.arc(0, 0.65, 0.55, 0, TAU); ctx.fill();
      ctx.fillStyle = '#2a1c18';
      for (const s of [-1, 1]) { ctx.beginPath(); ctx.arc(s * 0.2, 0.72, 0.06, 0, TAU); ctx.fill(); }
      ctx.strokeStyle = '#8a3a30'; ctx.lineWidth = 0.035; ctx.beginPath(); ctx.arc(0, 0.8, 0.24, 1.25 * Math.PI, 1.75 * Math.PI); ctx.stroke();
      if (helmet) {
        ctx.fillStyle = 'rgba(191,230,255,0.16)'; ctx.beginPath(); ctx.arc(0, 0.68, 0.78, 0, TAU); ctx.fill();
        ctx.strokeStyle = 'rgba(220,240,255,0.75)'; ctx.lineWidth = 0.05; ctx.stroke();
      }
    }, { pos, scale, rot, order: 1 }));
  }

  /* ---------- 1. Alles fällt nach unten ---------- */
  function faellt(scene) {
    sparkle(scene, 61);
    const floor = -1.75;
    scene.add(F.rect({ pos: [0, floor - 0.25], w: 7, h: 0.5, color: '#3f6a50', shine: 0.25, order: 0 }));
    const a = fapple(scene, [0, 0], 1.15);
    const b = scene.add(F.group({ order: 1 }));
    b.add(F.disc({ r: 0.4, color: '#3f7fd0', glow: 0.1 }));
    b.add(F.path((ctx) => {
      ctx.strokeStyle = '#ffe08a'; ctx.lineWidth = 0.07;
      ctx.beginPath(); ctx.ellipse(0, 0, 0.4, 0.14, 0.3, 0, TAU); ctx.stroke();
    }));
    const book = scene.add(F.group({ order: 1 }));
    book.add(F.rect({ w: 0.85, h: 0.28, color: '#9a50a8', radius: 0.05, shine: 0.25 }));
    book.add(F.rect({ pos: [0.03, 0], w: 0.76, h: 0.17, color: '#d8ccb0', radius: 0.03 }));
    /* r = Abstand der Mitte zum Boden beim Liegen */
    const items = [
      { g: a, x: -1.6, r: 0.34, start: 0.8, name: 'Apfel' },
      { g: b, x: 0, r: 0.4, start: 1.8, name: 'Ball' },
      { g: book, x: 1.6, r: 0.14, start: 2.8, name: 'Buch' },
    ].map((it) => {
      scene.label(it.name, it.g, [0, 0.38, 0]);
      return { ...it, arrow: scene.add(F.arrow([0, 0], [0, 1], { color: PULL, w: 0.08, head: 0.3, glow: 0.4, order: 2 })) };
    });
    scene.label('Boden', [2.2, floor - 0.6, 0.6]);
    return (t) => {
      items.forEach((it) => {
        const h = 1.4 - floor - it.r;
        const low = fall(h, t - it.start);
        const y = floor + it.r + low;
        it.g.pos = [it.x, y, 0];
        it.arrow.set([it.x + 0.62, y + 0.3], [it.x + 0.62, y - 0.55]);
        it.arrow.visible = t > it.start - 0.1 && low > 0.9;
      });
    };
  }

  /* ---------- 2. Die Erde zieht an ---------- */
  function mitte(scene) {
    sparkle(scene, 62);
    const R = 1.35, drop = 0.75;
    fearth(scene, [0, 0], R, true);
    const core = scene.add(F.cloud(2, { order: 0.7 }));
    const drops = [90, 30, -35, -90, -150, 150].map((deg, i) => {
      const d = [Math.cos(deg * Math.PI / 180), Math.sin(deg * Math.PI / 180)];
      const a = fapple(scene, [0, 0], 0.72, deg * Math.PI / 180 - Math.PI / 2);
      /* gestrichelte Linie zur Mitte */
      const line = scene.add(F.line([d[0] * 0.22, d[1] * 0.22], [d[0] * 1.3, d[1] * 1.3], { color: '#ffe0a0', w: 0.04, dash: [0.09, 0.09], order: 0.6 }));
      return { a, d, i, line, arrow: scene.add(F.arrow([0, 0], [0, 1], { color: PULL, w: 0.07, head: 0.26, glow: 0.4, order: 2 })) };
    });
    scene.label('Mittelpunkt', [0, 0, 0.3]);
    scene.label('Erde', [-0.75, -0.75, 0.9]);
    return (t) => {
      const k = smooth(3.8, 5, t);
      drops.forEach(({ a, d, i, line, arrow: ar }) => {
        const low = fall(drop, t - 0.8 - i * 0.25, 1.3);
        const r = R + 0.22 + low;
        a.pos = [d[0] * r, d[1] * r, 0];
        const side = [-d[1] * 0.34, d[0] * 0.34];
        ar.set([d[0] * (r + 0.2) + side[0], d[1] * (r + 0.2) + side[1]], [d[0] * (r - 0.36) + side[0], d[1] * (r - 0.36) + side[1]]);
        ar.visible = t > 0.5 && low > 0.1;
        line.visible = k > 0.05; line.alpha = k;
      });
      core.set(0, [0, 0], 0.5, '#fff0c0', 1);
      core.set(1, [0, 0], 1.2 + 0.15 * Math.sin(t * 3), '#ffb040', 0.25 + k * 0.45);
    };
  }

  /* ---------- 3. Unten ist überall ---------- */
  function ueberall(scene) {
    sparkle(scene, 63);
    const R = 1.25, s = 0.42;
    const earth = fearth(scene, [0, 0], R);
    const colors = ['#f0a060', '#e070a0', '#c8d050', '#60c8b0'];
    const kids = [0, 90, 180, 270].map((deg, i) => {
      const a = deg * Math.PI / 180, up = [Math.sin(a), Math.cos(a)], side = [Math.cos(a), -Math.sin(a)];
      fchild(scene, [up[0] * (R + 1.75 * s), up[1] * (R + 1.75 * s)], s, colors[i], false, -a);
      const b = scene.add(F.disc({ r: 0.13, color: '#ffe060', glow: 0.3, order: 1.5 }));
      return { b, up, side, arrow: scene.add(F.arrow([0, 0], [0, 1], { color: PULL, w: 0.06, head: 0.22, glow: 0.4, order: 2 })) };
    });
    const core = scene.add(F.cloud(1, { order: 2 }));
    scene.label('Du in Deutschland', [0, 2.5, 0.3]);
    scene.label('Kind in Neuseeland', [0, -3.05, 0.3]);
    const down = scene.label('Unten = zur Erdmitte', [0, 0, 1.4]);
    return (t) => {
      kids.forEach(({ b, up, side, arrow: ar }) => {
        const low = fall(0.8, t - 1, 1.5);
        const h = R + 0.13 + low;
        b.pos = [up[0] * h + side[0] * 0.55, up[1] * h + side[1] * 0.55, 0];
        ar.set([up[0] * (R + 0.95) + side[0] * 0.85, up[1] * (R + 0.95) + side[1] * 0.85], [up[0] * (R + 0.3) + side[0] * 0.85, up[1] * (R + 0.3) + side[1] * 0.85]);
        ar.visible = t > 0.8 && low > 0.2;
      });
      earth.phase = t * 0.03;
      core.set(0, [0, 0], 1.4, '#ffd070', smooth(2.4, 3, t) * 0.8);
      down.visible = t > 2.4;
    };
  }

  /* ---------- 4. Feder und Stein ---------- */
  function feder(scene) {
    sparkle(scene, 65);
    const top = 1.35, floor = -1.75, bottom = floor + 0.13;
    const rooms = [-1.35, 1.35].map((x) => {
      scene.add(F.rect({ pos: [x, (floor - 0.15 + top + 0.45) / 2], w: 2.3, h: top + 0.6 - floor, color: 'rgba(140,196,228,0.07)', stroke: '#8cc4e4', strokeW: 0.04, radius: 0.08, order: 0.2 }));
      scene.add(F.rect({ pos: [x, floor - 0.2], w: 2.4, h: 0.18, color: '#4a6a8a', radius: 0.04, order: 0.3 }));
      const stone = scene.add(F.path((ctx) => {
        const pts = Array.from({ length: 24 }, (_, i) => { const a = (i / 24) * TAU; const r = 0.3 * (1 + 0.1 * Math.sin(a * 3 + 0.5) + 0.05 * Math.sin(a * 5)); return [Math.cos(a) * r, Math.sin(a) * r]; });
        const g = ctx.createRadialGradient(-0.1, 0.1, 0.02, 0, 0, 0.34);
        g.addColorStop(0, '#c0bab4'); g.addColorStop(1, '#6a6460');
        ctx.fillStyle = g; ctx.beginPath(); pts.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); ctx.closePath(); ctx.fill();
      }, { order: 1 }));
      const plume = scene.add(F.path((ctx) => {
        ctx.strokeStyle = '#a87048'; ctx.lineWidth = 0.045; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(-0.5, -0.03); ctx.quadraticCurveTo(-0.1, 0, 0.38, 0.03); ctx.stroke();
        const g = ctx.createLinearGradient(0, 0.13, 0, -0.13);
        g.addColorStop(0, '#f0c8f0'); g.addColorStop(1, '#b888b8');
        ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(0.06, 0, 0.37, 0.13, 0, 0, TAU); ctx.fill();
      }, { order: 1 }));
      return { x, stone, plume };
    });
    const r = random(64);
    const air = scene.add(F.cloud(40, { order: 0.5 }));
    const dots = Array.from({ length: 40 }, () => ({ x: -1.35 + (r() - 0.5) * 2.1, y: floor + r() * 3.4, f: r() * 6.28 }));
    scene.label('Mit Luft', [-1.35, floor - 0.75, 0.3]);
    scene.label('Ohne Luft', [1.35, floor - 0.75, 0.3]);
    const same = scene.label('Gleichzeitig unten!', [1.35, floor + 0.7, 0.3]);
    const slow = scene.label('Luft bremst', rooms[0].plume, [0.1, 0.15, 0]);
    const h = top - bottom;
    return (t) => {
      const s = Math.max(0, t - 1.2);
      rooms.forEach(({ x, stone, plume }, i) => {
        /* in der Luft ist auch der Stein ein klein wenig langsamer */
        const sy = bottom + Math.max(0, h - (i ? 1.1 : 1.06) * s * s);
        stone.pos = [x - 0.5, sy + 0.1, 0];
        let fy = sy, swing = 0, tilt = 0;
        if (i === 0) {
          const left = Math.max(0, h - 0.5 * s);
          const moving = s > 0 ? Math.min(1, left * 2) : 0;
          fy = bottom + left;
          swing = Math.sin(s * 2.6) * 0.3 * moving;
          tilt = Math.cos(s * 2.6) * 0.55 * moving;
        }
        plume.pos = [x + 0.45 + swing, fy, 0];
        plume.rot = tilt;
      });
      dots.forEach((d, i) => air.set(i, [d.x + Math.sin(t * 1.4 + d.f) * 0.07, d.y + Math.cos(t * 1.1 + d.f) * 0.07], 0.2, '#bfe8ff', 0.5));
      same.visible = s > Math.sqrt(h / 1.1);
      slow.visible = s > 0.8 && s < 5.6;
    };
  }

  /* ---------- 5. Auf dem Mond ---------- */
  function mondsprung(scene) {
    sparkle(scene, 66);
    const floor = -1.75, s = 0.5, stand = floor + 1.83 * s;
    scene.add(F.rect({ pos: [-1.35, floor - 0.15], w: 2.4, h: 0.3, color: '#3f7a50', radius: 0.06, shine: 0.2, order: 0 }));
    scene.add(F.rect({ pos: [1.35, floor - 0.15], w: 2.4, h: 0.3, color: '#80808a', radius: 0.06, shine: 0.2, order: 0 }));
    for (const [x, k] of [[0.55, 0.17], [2.15, 0.23], [1.9, 0.1]]) {
      scene.add(F.path((ctx) => {
        ctx.strokeStyle = '#5a5a62'; ctx.lineWidth = 0.18; ctx.beginPath(); ctx.ellipse(0, 0, 1, 0.35, 0, 0, TAU); ctx.stroke();
      }, { pos: [x, floor + 0.03], scale: k * 1.2, order: 0.2 }));
    }
    fearth(scene, [-2.05, 1.5], 0.4);
    fmoon(scene, [2.15, 1.5], 0.32);
    const kid = fchild(scene, [-1.45, stand], s, '#f0a060');
    const astro = fchild(scene, [1.45, stand], s, '#b8c4d4', true);
    /* Messlatten: Sprunghöhe auf dem Mond sechsmal so groß, Dauer auch */
    const hEarth = 0.34, tEarth = 0.85;
    const jumps = [
      { x: -0.55, h: hEarth, time: tEarth },
      { x: 0.55, h: hEarth * 6, time: tEarth * 6 },
    ].map((j) => ({
      ...j,
      r: scene.add(F.line([j.x, floor], [j.x, floor + 0.01], { color: '#ffd860', w: 0.07, glow: 0.4, order: 0.5 })),
      tip: scene.add(F.line([j.x - 0.18, floor], [j.x + 0.18, floor], { color: '#ffd860', w: 0.07, glow: 0.4, order: 0.5 })),
    }));
    scene.label('Erde', [-1.35, floor - 0.65, 0.5]);
    scene.label('Mond', [1.35, floor - 0.65, 0.5]);
    const six = scene.label('6-mal so hoch', [0.3, floor + hEarth * 6 + 0.05, 0.3]);
    return (t) => {
      const height = (j, time) => { const u = clamp(time / j.time, 0, 1); return 4 * j.h * u * (1 - u); };
      jumps.forEach((j, i) => {
        const up = height(j, t - 1);
        (i ? astro : kid).pos = [i ? 1.45 : -1.45, stand + up, 0];
        const reached = t - 1 >= j.time / 2 ? j.h : up;
        j.r.set([j.x, floor], [j.x, floor + reached + 0.002]);
        j.tip.set([j.x - 0.18, floor + reached], [j.x + 0.18, floor + reached]);
        j.r.visible = j.tip.visible = reached > 0.03;
      });
      six.visible = t > 1 + tEarth * 3;
    };
  }

  /* ---------- 6. Der Mond bleibt bei uns ---------- */
  function mondbahn(scene) {
    sparkle(scene, 67);
    const R = 1.85, w = 0.6;
    const earth = fearth(scene, [0, 0], 0.68);
    scene.add(F.ring({ r: R, w: 0.03, color: '#a8c8e8', alpha: 0.55, order: 0.2 }));
    const moon = fmoon(scene, [R, 0], 0.3);
    const stray = fmoon(scene, [R, 0], 0.24);
    const trail = scene.add(F.cloud(12, { order: 0.4 }));
    const pull = scene.add(F.arrow([0, 0], [1, 0], { color: PULL, w: 0.08, head: 0.28, glow: 0.4, order: 2 }));
    const move = scene.add(F.arrow([0, 0], [1, 0], { color: '#7fe0ff', w: 0.07, head: 0.26, glow: 0.4, order: 2 }));
    scene.label('Erde', [0, -0.95, 0.4]);
    scene.label('Mond', moon, [0, 0.9, 0]);
    const pulling = scene.label('Anziehung', [0, 0, 0]);
    const away = scene.label('Ohne Schwerkraft: geradeaus', [0, -2.45, 0]);
    const at = (a) => [Math.cos(a) * R, Math.sin(a) * R];
    const dir = (a) => [-Math.sin(a), Math.cos(a)];
    const angle = (time) => 0.4 + time * w;
    const add = (p, v, k) => [p[0] + v[0] * k, p[1] + v[1] * k];
    return (t) => {
      const m = at(angle(t)), d = dir(angle(t)), inward = [-m[0] / R, -m[1] / R];
      moon.pos = [m[0], m[1], 0];
      earth.phase = t * 0.05;
      pull.set(add(m, inward, 0.36), add(m, inward, 0.98));
      move.set(add(m, d, 0.34), add(m, d, 0.98));
      pulling.target = add(m, inward, 0.7);
      /* Zum Vergleich: ein Mond, den die Erde nicht festhält (ab Sekunde 4) */
      const from = angle(4);
      const s = t - 4;
      const flying = s > 0;
      const start = at(from), v = [dir(from)[0] * R * w, dir(from)[1] * R * w];
      const fade = flying ? 1 - 0.4 * smooth(2.3, 3, s) : 0;
      const p = add(start, v, clamp(s, 0, 2.2));
      stray.pos = [p[0], p[1], 0];
      stray.visible = flying;
      stray.alpha = 0.75 * fade;
      for (let i = 0; i < 12; i++) { const q = add(start, v, (i / 12) * clamp(s, 0, 2.2)); trail.set(i, q, 0.22, '#fff0c0', 0.8 * fade); }
      away.visible = flying && s > 0.7;
    };
  }

  WW.addLesson({
    section: 'physik',
    topic: 'kraefte',
    id: 'schwerkraft',
    title: 'Schwerkraft',
    summary: 'Warum alles nach unten fällt',
    flat: true,
    view: { radius: 1.75 },
    art: (scene) => {
      const g = scene.add(node());
      const earth = g.add(models.earth({ pos: [0, -0.55, 0], scale: 0.9, sunDir: SUN }));
      const a = apple(g, 1.2);
      return (t) => {
        const q = t % 3.5;
        a.pos = [0, 0.7 + fall(0.55, q - 0.8, 1.2), 0];
        earth.globe.rot[1] = t * 0.25;
        g.rot[1] = Math.sin(t * 0.35) * 0.3;
      };
    },
    steps: [
      {
        title: 'Alles fällt nach unten',
        text: '<p>Lässt du etwas los, <b>fällt</b> es nach unten: ein Apfel, ein Ball oder ein Buch.</p><p>Dahinter steckt eine Kraft: die <b>Schwerkraft</b>.</p>',
        fact: 'Beim Fallen wird etwas immer schneller, bis es aufprallt oder die Luft es nicht mehr schneller werden lässt.',
        scene: faellt, view: { radius: 2.8, target: [0, -0.2] }, still: 6,
      },
      {
        title: 'Die Erde zieht dich an',
        text: '<p>Die <b>Erde</b> zieht alles an: dich, den Apfel, das Wasser und sogar die Luft.</p><p>Sie zieht immer in Richtung ihres <b>Mittelpunkts</b>.</p>',
        fact: 'Auch du ziehst die Erde an! Weil sie unvorstellbar viel schwerer ist als du, merkt man davon nichts.',
        scene: mitte, view: { radius: 2.95, target: [0, 0] }, still: 7,
      },
      {
        title: 'Unten ist überall',
        text: '<p>Die Erde ist eine <b>Kugel</b>. Trotzdem fällt niemand herunter.</p><p><b>Unten</b> heißt überall: zur <b>Mitte der Erde</b>. Und <b>oben</b> ist dort, wo der Himmel ist.</p>',
        fact: 'Bohrst du in Gedanken von Deutschland gerade durch die Erde, kommst du im Meer in der Nähe von Neuseeland heraus.',
        scene: ueberall, view: { radius: 3.45, target: [0, -0.15] }, still: 6,
      },
      {
        title: 'Feder und Stein',
        text: '<p>Der Stein ist schneller unten als die Feder. Das liegt an der <b>Luft</b>: Sie bremst die leichte, breite Feder stark.</p><p><b>Ohne Luft</b> fallen Feder und Stein <b>genau gleich schnell</b>!</p>',
        fact: 'Ein Astronaut hat 1971 auf dem Mond einen Hammer und eine Feder fallen lassen. Dort gibt es keine Luft, und beide kamen gleichzeitig unten an.',
        scene: feder, view: { radius: 2.85, target: [0, -0.35] }, still: 9,
      },
      {
        title: 'Leicht wie auf dem Mond',
        text: '<p>Der <b>Mond</b> ist kleiner und leichter als die Erde. Er zieht viel schwächer. Dort fühlst du nur etwa <b>ein Sechstel</b> deines Gewichts.</p><p>Mit gleich viel Schwung springst du etwa sechsmal so hoch und schwebst viel länger.</p>',
        fact: 'Wiegst du auf der Erde 30 Kilo, zeigt eine Personenwaage auf dem Mond nur etwa 5 Kilo an. Du selbst bleibst aber genau gleich!',
        scene: mondsprung, view: { radius: 2.85, target: [0, -0.2] }, still: 8,
      },
      {
        title: 'Der Mond bleibt bei uns',
        text: '<p>Der Mond saust um die Erde. Die <b>Schwerkraft</b> zieht ihn dabei ständig zu uns. So fliegt er nicht geradeaus davon, sondern auf einer fast <b>runden Bahn</b>.</p><p>Das erkannte der Forscher <b>Isaac Newton</b>: Dieselbe Kraft lässt den Apfel fallen und hält den Mond.</p>',
        fact: 'Das Bild ist nicht maßstabsgetreu: In Wirklichkeit würden etwa 30 Erdkugeln nebeneinander zwischen Erde und Mond passen.',
        scene: mondbahn, view: { radius: 2.9, target: [0, 0] }, still: 10.5,
      },
    ],
  });
})(window.WW);
