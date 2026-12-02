/* Unterthema: Biologie › Der menschliche Körper › Fünf Sinne (2D-Bühne) */
(function (WW) {
  'use strict';
  const { models, geo, node, bubbles } = WW;
  const { skin, once } = models;
  const F = WW.flat;
  const { puff, capsule, spline, at, pipe, pulse, brain, signal, TAU } = WW.bio2d;
  const sm = WW.smooth;
  const mix = WW.mix;

  const SKIN = '#f2b48c', SKIN_D = '#d98f6c', RIM = 'rgba(255,232,206,0.65)';
  const glints = (scene, seed) => scene.add(F.sparkles({ count: 18, seed, color: '#ffe0d0', size: 0.14, alpha: 0.5, spread: [4.2, 2.8] }));
  /* dünne Linie von einem Schild zum Körperteil */
  const leader = (scene, a, b) => scene.add(F.line(a, b, { color: 'rgba(255,240,220,0.5)', w: 0.025, order: 1 }));

  /* ---------- Teile des Gesichts und der Hand ---------- */
  function eye(ctx, x, y, rw, rh, look = [0, 0]) {
    puff(ctx, x, y, rw, rh, '#fffaf0', { rim: 'rgba(120,60,50,0.5)', rimW: 0.04, lit: 0.1 });
    puff(ctx, x + look[0], y + look[1], rh * 0.62, rh * 0.62, '#3f86c4', { lit: 0.35 });
    puff(ctx, x + look[0], y + look[1], rh * 0.3, rh * 0.3, '#10161e', { lit: 0 });
    puff(ctx, x + look[0] - rh * 0.2, y + look[1] + rh * 0.22, rh * 0.11, rh * 0.11, '#ffffff', { lit: 0 });
  }
  function hand(o = {}) {
    /* Fingerspitze des Mittelfingers bei (0, 0), Hand zeigt nach unten */
    const n = F.path(null, o);
    n.draw = (ctx) => {
      capsule(ctx, [0, 1.75], [0, 2.4], 1.0, '#5a78c8');
      puff(ctx, 0, 1.15, 0.58, 0.55, SKIN, { rim: 'rgba(255,225,200,0.5)' });
      [[-0.36, 0.28], [-0.12, 0.1], [0.12, 0.05], [0.36, 0.3]].forEach(([x, tip]) => capsule(ctx, [x, 1.1], [x, tip + 0.1], 0.23, SKIN, 'rgba(120,60,40,0.35)'));
      capsule(ctx, [-0.5, 1.0], [-0.78, 0.6], 0.24, SKIN, 'rgba(120,60,40,0.35)');
    };
    return n;
  }

  /* ---------- 1. Überblick ---------- */
  function ueberblick(scene) {
    scene.add(F.path((ctx) => {
      puff(ctx, -1.52, 0.05, 0.3, 0.5, SKIN_D);
      puff(ctx, 1.52, 0.05, 0.3, 0.5, SKIN_D);
      puff(ctx, 0, 0, 1.55, 1.85, SKIN, { rim: RIM, rimW: 0.05 });
      eye(ctx, -0.55, 0.4, 0.34, 0.24); eye(ctx, 0.55, 0.4, 0.34, 0.24);
      puff(ctx, 0, -0.15, 0.17, 0.26, SKIN_D, { lit: 0.3 });
      puff(ctx, -0.08, -0.34, 0.045, 0.03, '#8a4a3a', { lit: 0 }); puff(ctx, 0.08, -0.34, 0.045, 0.03, '#8a4a3a', { lit: 0 });
      ctx.strokeStyle = '#7a3a38'; ctx.lineWidth = 0.07; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(-0.45, -0.85); ctx.quadraticCurveTo(0, -1.2, 0.45, -0.85); ctx.stroke();
      puff(ctx, 0, -1.02, 0.2, 0.09, '#e0586a');
    }));
    const h = scene.add(hand({ pos: [2.9, -0.2], rot: 0.9, scale: 0.85 }));
    h.rot = 0.9;
    const spots = {
      sehen: [[-0.55, 0.4], [0.55, 0.4]], hoeren: [[-1.55, 0.05], [1.55, 0.05]], riechen: [[0, -0.2]], schmecken: [[0, -1.02]], fuehlen: [[2.1, -0.65]],
    };
    const rings = {};
    Object.keys(spots).forEach((k) => { rings[k] = spots[k].map((p) => scene.add(F.ring({ pos: p, r: 0.35, w: 0.06, color: '#fff2b0', glow: 1, alpha: 0, order: 2 }))); });
    const labs = [
      scene.label('Sehen', [0, 0.75, 0]), scene.label('Hören', [-1.6, 0.4, 0]), scene.label('Riechen', [-0.02, -0.4, 0]),
      scene.label('Schmecken', [0, -1.1, 0]), scene.label('Fühlen', [2.25, -0.75, 0]),
    ];
    glints(scene, 211);
    const keys = Object.keys(spots);
    return (t) => {
      keys.forEach((k, i) => {
        const a = pulse(t, 1 + i * 1.7, 3.4 + i * 1.7, 0.5);
        rings[k].forEach((r) => { r.alpha = a; r.r = 0.3 + 0.15 * a; });
        labs[i].visible = a > 0.15 || (i === 4 && t > 5 + i * 1.7);
      });
      h.rot = 0.9 + Math.sin(t * 1.4) * 0.05;
    };
  }

  /* ---------- 2. Sehen ---------- */
  function sehen(scene) {
    const dark = scene.add(F.rect({ w: 14, h: 9, color: '#050308', order: -2 }));
    const sun = scene.add(F.disc({ pos: [2.5, 1.85], r: 0.34, color: '#ffc04a', glow: 0.8 }));
    const rays = [0, 1, 2, 3].map(() => scene.add(F.line([2.5, 1.85], [0.9, 0.5], { color: '#ffe9a8', w: 0.04, glow: 0.6, order: 1 })));
    const pu = { r: 0.5, b: 1 };
    const e = scene.add(F.path((ctx) => {
      /* Auge: Mandel, Regenbogenhaut und Pupille */
      ctx.save();
      ctx.beginPath(); ctx.moveTo(-1.9, 0); ctx.quadraticCurveTo(0, 1.55, 1.9, 0); ctx.quadraticCurveTo(0, -1.55, -1.9, 0); ctx.closePath();
      const g = ctx.createRadialGradient(-0.3, 0.3, 0.2, 0, 0, 2); g.addColorStop(0, '#ffffff'); g.addColorStop(1, '#e8d8d0');
      ctx.fillStyle = g; ctx.fill(); ctx.clip();
      puff(ctx, 0, 0, 0.92, 0.92, '#3f86c4', { lit: 0.2 });
      ctx.strokeStyle = 'rgba(190,230,255,0.45)'; ctx.lineWidth = 0.025;
      for (let i = 0; i < 24; i++) { const a = i / 24 * TAU; ctx.beginPath(); ctx.moveTo(Math.cos(a) * pu.r, Math.sin(a) * pu.r); ctx.lineTo(Math.cos(a) * 0.88, Math.sin(a) * 0.88); ctx.stroke(); }
      ctx.fillStyle = '#0b0e14'; ctx.beginPath(); ctx.arc(0, 0, pu.r, 0, TAU); ctx.fill();
      puff(ctx, -0.3, 0.3, 0.12, 0.12, '#ffffff', { lit: 0 });
      ctx.restore();
      ctx.strokeStyle = SKIN_D; ctx.lineWidth = 0.12; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(-1.9, 0); ctx.quadraticCurveTo(0, 1.55, 1.9, 0); ctx.quadraticCurveTo(0, -1.55, -1.9, 0); ctx.stroke();
      /* Wimpern */
      ctx.strokeStyle = '#3a2420'; ctx.lineWidth = 0.05;
      [-1.1, -0.6, -0.1, 0.4, 0.9, 1.4].forEach((x, i) => { const y = 1.1 * Math.sqrt(Math.max(0, 1 - (x / 1.9) ** 2)) * 0.75; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x * 1.1, y + 0.28); ctx.stroke(); });
    }, { pos: [-0.4, -0.1] }));
    scene.label('Regenbogenhaut', [-0.4, 1.2, 0]);
    const lp = scene.label('Pupille', [-0.4, -0.1, 0]);
    const l2 = scene.label('Hell', [2.5, 1.2, 0]);
    glints(scene, 213);
    return (t) => {
      /* hell → dunkel → hell */
      const b = 1 - sm(3.5, 6, t) + sm(9, 11.5, t);
      pu.b = Math.max(0, Math.min(1, b));
      pu.r = mix(0.46, 0.15, pu.b);
      dark.alpha = (1 - pu.b) * 0.75;
      sun.alpha = 0.25 + 0.75 * pu.b; sun.r = 0.2 + 0.14 * pu.b;
      rays.forEach((r, i) => { r.alpha = pu.b * 0.7; r.set([2.35 + i * 0.07, 1.7 - i * 0.05], [0.8 + i * 0.28, 0.5 - i * 0.08]); });
      l2.setText(pu.b > 0.5 ? 'Hell' : 'Dunkel');
      lp.setText(pu.b > 0.5 ? 'Pupille: klein' : 'Pupille: groß');
    };
  }

  /* ---------- 3. Hören ---------- */
  function hoeren(scene) {
    const SCHN = [[2.25, -0.2], [2.5, -0.55], [2.2, -0.9], [1.75, -0.7], [1.75, -0.2], [2.1, 0.05], [2.45, -0.15]];
    scene.add(F.path((ctx) => {
      /* Kopf im Schnitt */
      puff(ctx, 1.55, 0.2, 2.2, 2.35, '#c8825e', { rim: RIM, rimW: 0.05, lit: 0.25 });
    }, { order: -1, alpha: 0.9 }));
    const ear = scene.add(F.path((ctx) => {
      /* Ohrmuschel */
      ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      ctx.strokeStyle = SKIN_D; ctx.lineWidth = 0.34;
      ctx.beginPath(); ctx.moveTo(-0.35, 0.55); ctx.bezierCurveTo(-1.25, 1.45, -1.75, -0.25, -0.95, -0.95); ctx.bezierCurveTo(-0.7, -1.2, -0.45, -0.85, -0.35, -0.55); ctx.stroke();
      ctx.strokeStyle = SKIN; ctx.lineWidth = 0.2; ctx.stroke();
      /* Gehörgang */
      ctx.fillStyle = '#5a2a30'; ctx.fillRect(-0.4, -0.2, 1.1, 0.4);
    }));
    const drum = scene.add(F.path((ctx) => { ctx.strokeStyle = '#fff0d8'; ctx.lineWidth = 0.09; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(0, -0.34); ctx.quadraticCurveTo(0.08, 0, 0, 0.34); ctx.stroke(); }, { pos: [0.7, 0] }));
    const bones = [0, 1, 2].map((i) => scene.add(F.path((ctx) => puff(ctx, 0, 0, 0.17 - i * 0.03, 0.12, '#f4e6c8', { rim: 'rgba(255,255,255,0.5)', rimW: 0.02 }), { pos: [0.98 + i * 0.3, 0.02 + (i === 1 ? 0.1 : 0)] })));
    const chain = scene.add(F.line([0.82, 0.02], [1.75, 0.0], { color: 'rgba(255,240,210,0.35)', w: 0.03 }));
    const sch = scene.add(F.path((ctx) => {
      const cv = spline(SCHN, 8);
      pipe(ctx, cv, 0.24, '#ee7a98', 'rgba(255,220,230,0.5)');
    }));
    const glow = scene.add(F.disc({ pos: [2.05, -0.45], r: 0.35, color: '#ffd0e0', glow: 1, alpha: 0, order: 2 }));
    const nerveCv = spline([[2.3, 0.0], [2.45, 0.7], [2.2, 1.35], [2.4, 1.85]]);
    scene.add(F.path((ctx) => pipe(ctx, nerveCv, 0.1, '#ffe08a'), { alpha: 0.55 }));
    const flow = signal(scene, nerveCv);
    const b = scene.add(brain([2.45, 2.2], 0.75));
    /* Schallwellen */
    const waves = scene.add(F.path(null, { order: 3 }));
    waves.t = 0;
    waves.draw = (ctx) => {
      ctx.lineCap = 'round'; ctx.strokeStyle = '#a8e4ff'; ctx.lineWidth = 0.07;
      for (let k = 0; k < 4; k++) {
        const f = (waves.t * 0.3 + k / 4) % 1, x = -3.3 + f * 2.0;
        ctx.globalAlpha = Math.sin(f * Math.PI) * 0.9;
        ctx.beginPath(); ctx.arc(x - 0.9, 0, 0.9 + f * 0.1, -0.75, 0.75); ctx.stroke();
      }
      ctx.globalAlpha = 1;
    };
    const spk = scene.add(F.path((ctx) => {
      ctx.fillStyle = '#8a98b8'; ctx.fillRect(-0.3, -0.35, 0.3, 0.7);
      ctx.beginPath(); ctx.moveTo(-0.02, -0.35); ctx.lineTo(0.55, -0.9); ctx.lineTo(0.55, 0.9); ctx.lineTo(-0.02, 0.35); ctx.closePath();
      ctx.fillStyle = '#c4d0ec'; ctx.fill();
    }, { pos: [-3.2, 0] }));
    scene.label('Ohrmuschel', [-1.2, 0.95, 0]);
    scene.label('Trommelfell', [0.7, 0.34, 0]);
    scene.label('Winzige Knochen', [1.65, 0.1, 0]);
    scene.label('Hörschnecke', [2.1, -0.95, 0]);
    scene.label('Lautsprecher', [-2.7, 0.95, 0]);
    glints(scene, 215);
    return (t) => {
      waves.t = t;
      const hit = sm(3, 4, t);
      drum.pos[0] = 0.7 + Math.sin(t * 38) * 0.035 * hit;
      bones.forEach((n, i) => { n.pos[1] = (i === 1 ? 0.12 : 0.02) + Math.sin(t * 38 - i) * 0.03 * hit; });
      chain.alpha = hit;
      glow.alpha = sm(4.2, 5.5, t) * (0.7 + 0.3 * Math.sin(t * 6));
      flow(t, sm(5.5, 6.5, t));
      b.halo.alpha = sm(7, 8.5, t) * (0.7 + 0.3 * Math.sin(t * 5));
      spk.scale = 1 + Math.sin(t * 20) * 0.02;
    };
  }

  /* ---------- 4. Riechen ---------- */
  function riechen(scene) {
    const PATH = spline([[-2.15, 0.05], [-1.7, -0.15], [-1.0, -0.2], [-0.35, 0.0], [0.05, 0.45], [0.2, 0.78]], 10);
    scene.add(F.path((ctx) => {
      puff(ctx, 1.1, 0.25, 2.3, 2.45, '#c8825e', { rim: RIM, rimW: 0.05, lit: 0.25 });
      puff(ctx, -1.45, -0.1, 0.8, 0.6, SKIN, { rim: RIM, rimW: 0.05, lit: 0.3 });
      pipe(ctx, PATH, 0.42, '#7a2f3a', 'rgba(255,190,200,0.5)');
    }, { order: -1 }));
    scene.add(F.path((ctx) => {
      ctx.strokeStyle = '#6aa84a'; ctx.lineWidth = 0.1; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(-3.3, -1.5); ctx.quadraticCurveTo(-3.2, -0.8, -3.05, -0.2); ctx.stroke();
      ctx.strokeStyle = '#4a9a3a'; ctx.beginPath(); ctx.moveTo(-3.25, -1.0); ctx.lineTo(-3.65, -0.7); ctx.stroke();
    }));
    const petals = [0, 1, 2, 3, 4].map((i) => scene.add(F.disc({ pos: [-3.05 + Math.cos(i / 5 * TAU) * 0.3, -0.05 + Math.sin(i / 5 * TAU) * 0.3], r: 0.22, color: '#ff8ec4', glow: 0.3 })));
    scene.add(F.disc({ pos: [-3.05, -0.05], r: 0.16, color: '#ffd23f', glow: 0.2 }));
    const patch = scene.add(F.path((ctx) => {
      for (let i = 0; i < 7; i++) puff(ctx, -0.25 + i * 0.1, 0.0 + Math.sin(i * 2.3) * 0.05, 0.05, 0.1, '#ffe8a0', { lit: 0.2 });
    }, { pos: [0.1, 0.78], rot: 0.9 }));
    const glow = scene.add(F.disc({ pos: [0.18, 0.82], r: 0.34, color: '#ffe08a', glow: 1, alpha: 0, order: 2 }));
    const nerveCv = spline([[0.2, 0.95], [0.25, 1.5], [0.15, 1.95]]);
    scene.add(F.path((ctx) => pipe(ctx, nerveCv, 0.1, '#ffe08a'), { alpha: 0.55 }));
    const flow = signal(scene, nerveCv);
    const b = scene.add(brain([0.3, 2.4], 0.7));
    const dots = scene.add(F.cloud(26, { order: 4 }));
    const list = Array.from({ length: 26 }, (_, i) => ({ p: i / 26, j: Math.sin(i * 12.9) * 0.18, s: 0.22 + (i % 3) * 0.07 }));
    scene.label('Duft', [-3.05, 0.45, 0]);
    scene.label('Nase', [-1.5, -0.65, 0]);
    scene.label('Riechzellen', [0.2, 0.85, 0]);
    glints(scene, 217);
    return (t) => {
      const wind = sm(0.5, 2, t);
      list.forEach((d, i) => {
        const f = (d.p + t * 0.11) % 1;
        const p = at(PATH, Math.min(1, f * 1.12));
        const spread = (1 - sm(0, 0.35, f)) * 0.5;
        const pos = [p[0] + d.j * spread * 3, p[1] + Math.sin(t * 2 + i) * 0.12 * spread * 3];
        dots.set(i, pos, d.s, '#ff9ad0', wind * Math.sin(Math.min(1, f * 1.12) * Math.PI) * 0.95);
      });
      petals.forEach((p, i) => { p.r = 0.22 + Math.sin(t * 2 + i) * 0.015; });
      glow.alpha = sm(3.5, 5, t) * (0.7 + 0.3 * Math.sin(t * 6));
      flow(t, sm(5, 6, t));
      b.halo.alpha = sm(6.5, 8, t) * (0.7 + 0.3 * Math.sin(t * 5));
    };
  }

  /* ---------- 5. Schmecken ---------- */
  function schmecken(scene) {
    const FOODS = [
      { name: 'süß', icon: '🍓', color: '#ff6a8a', pos: [-2.6, 1.5] },
      { name: 'sauer', icon: '🍋', color: '#ffe84a', pos: [2.4, 1.9] },
      { name: 'salzig', icon: '🥨', color: '#f4ecff', pos: [-2.6, -0.3] },
      { name: 'bitter', icon: '🥬', color: '#7ccc5c', pos: [2.4, 0.6] },
    ];
    const tongueAt = [[-0.35, 1.25], [0.45, 1.0], [-0.45, 0.05], [0.4, 0.0]];
    const rnd = WW.random(41);
    const bumps = Array.from({ length: 70 }, () => { const a = rnd() * TAU, d = Math.sqrt(rnd()); return [Math.cos(a) * d * 0.95, 0.55 + Math.sin(a) * d * 1.25, 0.03 + rnd() * 0.03]; });
    scene.add(F.path((ctx) => {
      ctx.beginPath(); ctx.moveTo(-1.1, 1.8);
      ctx.bezierCurveTo(-1.35, 0.6, -1.15, -1.1, 0, -1.55); ctx.bezierCurveTo(1.15, -1.1, 1.35, 0.6, 1.1, 1.8);
      ctx.bezierCurveTo(0.6, 2.05, -0.6, 2.05, -1.1, 1.8); ctx.closePath();
      const g = ctx.createRadialGradient(-0.3, 0.8, 0.2, 0, 0.3, 2.0);
      g.addColorStop(0, '#ff9aa8'); g.addColorStop(0.6, '#e8657c'); g.addColorStop(1, '#a8404e');
      ctx.fillStyle = g; ctx.fill(); ctx.strokeStyle = 'rgba(255,215,215,0.6)'; ctx.lineWidth = 0.05; ctx.stroke();
      ctx.strokeStyle = 'rgba(130,40,60,0.55)'; ctx.lineWidth = 0.05; ctx.beginPath(); ctx.moveTo(0, 1.9); ctx.lineTo(0, -1.2); ctx.stroke();
      ctx.fillStyle = 'rgba(255,205,210,0.8)';
      bumps.forEach(([x, y, r]) => { ctx.beginPath(); ctx.arc(x, y - 0.3, r, 0, TAU); ctx.fill(); });
    }, { pos: [0, 0], order: -1 }));
    const mag = scene.add(F.group({ pos: [2.4, -1.5] }));
    const bud = { hit: [0, 0, 0, 0] };
    mag.add(F.disc({ r: 0.95, color: '#2a1a24', glow: 0.1, flat: true, edge: '#fff2d0' }));
    mag.add(F.path((ctx) => {
      ctx.fillStyle = '#c95a70'; ctx.fillRect(-0.9, -0.95, 1.8, 0.5);
      puff(ctx, 0, -0.45, 0.5, 0.65, '#f8a8b4', { rim: 'rgba(255,230,230,0.6)', rimW: 0.04 });
      ctx.strokeStyle = '#ffe8a0'; ctx.lineWidth = 0.05; ctx.lineCap = 'round';
      for (let i = -3; i <= 3; i++) { ctx.beginPath(); ctx.moveTo(i * 0.1, 0.1); ctx.lineTo(i * 0.14, 0.38); ctx.stroke(); }
    }));
    const drops = mag.add(F.cloud(4, { order: 3 }));
    scene.label('Geschmacksknospe', [2.4, -2.55, 0]);
    scene.label('Zunge', [0, -1.85, 0]);
    const food = FOODS.map((f) => ({ ...f, icon: scene.add(F.text(f.icon, { pos: f.pos, size: 0.85, color: '#ffffff' })), label: scene.label(f.name, [f.pos[0], f.pos[1] - 0.65, 0]) }));
    const beam = scene.add(F.cloud(FOODS.length * 3, { order: 4 }));
    glints(scene, 219);
    return (t) => {
      FOODS.forEach((f, i) => {
        const a = 1.2 + i * 2.3, hit = pulse(t, a, a + 2.1, 0.4);
        food[i].icon.scale = 1 + 0.18 * hit;
        for (let k = 0; k < 3; k++) {
          const u = (t * 0.7 + k / 3) % 1;
          const p = [mix(f.pos[0], tongueAt[i][0], u), mix(f.pos[1], tongueAt[i][1], u)];
          beam.set(i * 3 + k, p, 0.4, f.color, hit * Math.sin(u * Math.PI));
        }
        drops.set(i, [-0.3 + i * 0.2, 0.12 - (i % 2) * 0.1], 0.45, f.color, hit * (0.6 + 0.3 * Math.sin(t * 8)));
      });
    };
  }

  /* ---------- 6. Fühlen ---------- */
  function fuehlen(scene) {
    const XS = [-2.4, -0.8, 0.8, 2.4], Y = -1.7;
    const NAMES = ['kalt', 'warm', 'weich', 'pieksig'];
    scene.add(F.path((ctx) => {
      /* Tisch */
      ctx.fillStyle = 'rgba(40,20,30,0.55)'; ctx.fillRect(-4.5, Y - 1.1, 9, 0.9);
      /* Eiswürfel */
      puff(ctx, XS[0], Y + 0.1, 0.52, 0.52, '#9adcf8', { rim: 'rgba(230,250,255,0.8)', lit: 0.7 });
      ctx.fillStyle = 'rgba(255,255,255,0.55)'; ctx.fillRect(XS[0] - 0.3, Y + 0.28, 0.2, 0.2);
      /* Tasse */
      ctx.fillStyle = '#e8d8c0'; ctx.fillRect(XS[1] - 0.42, Y - 0.35, 0.84, 0.8);
      ctx.strokeStyle = '#e8d8c0'; ctx.lineWidth = 0.1; ctx.beginPath(); ctx.arc(XS[1] + 0.45, Y + 0.05, 0.22, -1.4, 1.4); ctx.stroke();
      puff(ctx, XS[1], Y + 0.45, 0.42, 0.1, '#8a4a2a', { lit: 0.1 });
      /* Feder */
      ctx.fillStyle = '#f6eefc'; ctx.beginPath(); ctx.moveTo(XS[2] - 0.55, Y - 0.2);
      ctx.bezierCurveTo(XS[2] - 0.3, Y + 0.7, XS[2] + 0.3, Y + 0.7, XS[2] + 0.6, Y + 0.45); ctx.bezierCurveTo(XS[2] + 0.3, Y - 0.15, XS[2] - 0.1, Y - 0.2, XS[2] - 0.55, Y - 0.2); ctx.fill();
      ctx.strokeStyle = '#b8a4d0'; ctx.lineWidth = 0.04; ctx.beginPath(); ctx.moveTo(XS[2] - 0.6, Y - 0.25); ctx.quadraticCurveTo(XS[2], Y + 0.25, XS[2] + 0.55, Y + 0.45); ctx.stroke();
      /* Kaktus */
      capsule(ctx, [XS[3], Y - 0.3], [XS[3], Y + 0.5], 0.55, '#4fa84a');
      ctx.strokeStyle = '#fff2c8'; ctx.lineWidth = 0.035; ctx.lineCap = 'round';
      [[-0.2, 0.55], [0.2, 0.45], [0, 0.2], [-0.15, -0.05], [0.18, 0.0], [0, 0.75]].forEach(([x, y]) => { ctx.beginPath(); ctx.moveTo(XS[3] + x, Y + y); ctx.lineTo(XS[3] + x * 1.8, Y + y + 0.18); ctx.stroke(); });
    }));
    const steam = scene.add(F.cloud(4, { order: 3 }));
    const h = scene.add(hand({ pos: [XS[0], Y + 0.95], scale: 0.7, order: 4 }));
    const l = scene.label('kalt', [XS[0], Y - 1.35, 0]);
    const flow = scene.add(F.cloud(5, { order: 6 }));
    const b = scene.add(brain([0, 2.6], 0.7));
    glints(scene, 221);
    return (t) => {
      const seg = Math.min(3.999, Math.max(0, (t - 0.5) / 2.6));
      const i = Math.floor(seg), f = seg - i;
      const x = mix(XS[i], XS[Math.min(3, i + 1)], sm(0.75, 1, f));
      const idx = f > 0.9 && i < 3 ? i + 1 : i;
      h.pos[0] = x; h.pos[1] = Y + 0.95 + Math.sin(f * Math.PI * 3) * 0.06 * (f < 0.75 ? 1 : 0) + (f > 0.75 && f < 1 ? 0.35 * Math.sin((f - 0.75) / 0.25 * Math.PI) : 0);
      l.target = [x, Y - 1.35, 0];
      l.setText(NAMES[idx]);
      for (let k = 0; k < 4; k++) steam.set(k, [XS[1] + Math.sin(t * 2 + k) * 0.12, Y + 0.7 + ((t * 0.5 + k / 4) % 1) * 0.9], 0.4, '#ffd8b0', 0.5 * (1 - ((t * 0.5 + k / 4) % 1)));
      for (let k = 0; k < 5; k++) {
        const u = (t * 0.5 + k / 5) % 1;
        flow.set(k, [mix(x, 0, u * u), mix(Y + 2.2, 2.2, u)], 0.32, '#ffe08a', sm(0.3, 1, t) * Math.sin(u * Math.PI));
      }
      b.halo.alpha = 0.55 + 0.35 * Math.sin(t * 5);
    };
  }

  /* ---------- 7. Alles im Kopf ---------- */
  function gehirn(scene) {
    const items = [
      { icon: '👁️', name: 'Sehen', a: 90 }, { icon: '👂', name: 'Hören', a: 162 }, { icon: '👃', name: 'Riechen', a: 234 },
      { icon: '👅', name: 'Schmecken', a: 306 }, { icon: '✋', name: 'Fühlen', a: 18 },
    ];
    const b = scene.add(brain([0, 0], 1.45));
    const flows = [], icons = [];
    items.forEach((it, i) => {
      const r = 2.35, p = [Math.cos(it.a * Math.PI / 180) * r, Math.sin(it.a * Math.PI / 180) * r * 0.9];
      const cv = spline([p, [p[0] * 0.5, p[1] * 0.5], [p[0] * 0.2, p[1] * 0.2]]);
      scene.add(F.path((ctx) => pipe(ctx, cv, 0.06, 'rgba(255,224,138,0.5)')));
      flows.push(signal(scene, cv, '#ffe08a', 4));
      const d = scene.add(F.disc({ pos: p, r: 0.5, color: '#5a78c8', glow: 0.5 }));
      icons.push({ d, t: scene.add(F.text(it.icon, { pos: p, size: 0.62, color: '#ffffff', order: 2 })) });
      scene.label(it.name, [p[0], p[1] - 1.0, 0]);
    });
    glints(scene, 223);
    return (t) => {
      items.forEach((it, i) => {
        const a = pulse(t, 0.8 + i * 1.6, 3.2 + i * 1.6, 0.5);
        flows[i](t, 0.3 + 0.7 * a, 0.3 + 0.2 * a);
        icons[i].d.glow = 0.3 + a * 1.1; icons[i].t.scale = 1 + 0.2 * a;
      });
      b.halo.alpha = 0.5 + 0.4 * Math.sin(t * 3);
      b.scale = 1 + Math.sin(t * 3) * 0.02;
    };
  }

  const view = { radius: 3.0, target: [0, 0] };

  WW.addLesson({
    section: 'biologie',
    topic: 'koerper',
    id: 'sinne',
    flat: true,
    title: 'Fünf Sinne',
    summary: 'Sehen, Hören, Riechen, Schmecken, Fühlen',
    view: { radius: 1.8 },
    art: (scene) => {
      const g = scene.add(node({ pos: [0, 0, 0] }));
      const ball = once('ball40', () => geo.sphere(1, 40));
      g.add(node({ geo: ball, mat: skin('#fffaf0', '#ffffff', 0.8, { emissive: 0.2 }), scale: 1.15 }));
      g.add(node({ geo: ball, mat: skin('#3f86c4', '#bfe6ff', 0.85, { emissive: 0.3 }), scale: [0.55, 0.55, 0.2], pos: [0, 0, 1.0] }));
      g.add(node({ geo: ball, mat: skin('#10161e', '#303846', 0.9, { emissive: 0.05 }), scale: [0.26, 0.26, 0.14], pos: [0, 0, 1.18] }));
      scene.add(bubbles({ count: 26, inner: 2.2, outer: 4.5, size: 0.22, seed: 231 }));
      return (t) => { g.rot[1] = Math.sin(t * 0.5) * 0.45; g.rot[0] = Math.sin(t * 0.37) * 0.15; };
    },
    steps: [
      {
        title: 'Du hast fünf Sinne',
        text: '<p>Mit deinen <b>Sinnen</b> merkst du, was um dich herum los ist.</p><p>Du hast fünf davon: <b>Sehen</b>, <b>Hören</b>, <b>Riechen</b>, <b>Schmecken</b> und <b>Fühlen</b>. Jeder Sinn hat seine eigenen Sinnesorgane.</p>',
        fact: 'Die Sinnesorgane sind: Augen, Ohren, Nase, Zunge und Haut.',
        scene: ueberblick, view: { radius: 3.15, target: [0.2, 0] }, still: 12,
      },
      {
        title: 'Sehen: das Auge',
        text: '<p>Im Auge sitzt die <b>Pupille</b>. Das ist das schwarze Loch, durch das das Licht ins Auge fällt.</p><p>Bei <b>hellem Licht</b> wird die Pupille klein. Im <b>Dunkeln</b> wird sie groß, damit mehr Licht hineinkommt.</p>',
        fact: 'Das Bild steht im Auge eigentlich auf dem Kopf. Dein Gehirn dreht es für dich wieder um.',
        scene: sehen, view: { radius: 3.0, target: [0.3, 0.2] }, still: 13,
      },
      {
        title: 'Hören: das Ohr',
        text: '<p>Geräusche sind <b>Schall</b>. Er läuft als Welle durch die Luft in dein Ohr.</p><p>Dort wackelt das <b>Trommelfell</b>. Winzige Knochen geben das Wackeln weiter bis zur <b>Hörschnecke</b>. Sie schickt eine Nachricht an dein Gehirn.</p>',
        fact: 'Die drei Knochen im Ohr sind die kleinsten Knochen im ganzen Körper.',
        scene: hoeren, view: { radius: 3.4, target: [-0.1, 0.4] }, still: 12,
      },
      {
        title: 'Riechen: die Nase',
        text: '<p>Dinge, die duften, geben winzige <b>Duftteilchen</b> in die Luft ab. Du atmest sie mit der Nase ein.</p><p>Oben in der Nase sitzen die <b>Riechzellen</b>. Sie merken den Duft und melden ihn dem Gehirn.</p>',
        fact: 'Wenn du einen Schnupfen hast, schmeckt das Essen oft nach nichts. Riechen und Schmecken arbeiten nämlich zusammen.',
        scene: riechen, view: { radius: 3.3, target: [-0.6, 0.55] }, still: 12,
      },
      {
        title: 'Schmecken: die Zunge',
        text: '<p>Auf deiner Zunge sitzen tausende winzige <b>Geschmacksknospen</b>.</p><p>Sie unterscheiden vier Geschmäcker: <b>süß</b>, <b>sauer</b>, <b>salzig</b> und <b>bitter</b>.</p>',
        fact: 'Du schmeckst mit der ganzen Zunge. Jeder Geschmack geht überall auf der Zunge.',
        scene: schmecken, view: { radius: 3.2, target: [0, -0.1] }, still: 12,
      },
      {
        title: 'Fühlen: die Haut',
        text: '<p>Deine <b>Haut</b> ist dein Fühl-Organ. Überall in ihr stecken winzige Fühler.</p><p>Sie spüren, ob etwas <b>kalt</b> oder <b>warm</b> ist, ob es <b>weich</b> oder <b>pieksig</b> ist. Auch wenn es weh tut, melden sie das.</p>',
        fact: 'Die Fingerspitzen sind besonders empfindlich. Deshalb kannst du mit ihnen so gut etwas ertasten.',
        scene: fuehlen, view: { radius: 3.4, target: [0, 0.3] }, still: 12,
      },
      {
        title: 'Das Gehirn macht daraus ein Bild',
        text: '<p>Alle Nachrichten laufen über <b>Nerven</b> zum <b>Gehirn</b>. Es vergleicht sie und sagt dir: Das ist ein Apfel!</p><p>Oft arbeiten mehrere Sinne zusammen: Eine Pizza siehst, riechst, fühlst und schmeckst du.</p>',
        fact: 'Manche Tiere haben bessere Sinne als wir: Hunde riechen viel besser und Adler sehen viel schärfer.',
        scene: gehirn, view: { radius: 3.3, target: [0, 0] }, still: 12,
      },
    ],
  });
})(window.WW);
