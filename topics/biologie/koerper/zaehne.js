/* Unterthema: Biologie › Der menschliche Körper › Zähne (2D-Bühne) */
(function (WW) {
  'use strict';
  const { models, geo, node, bubbles } = WW;
  const { skin, once } = models;
  const F = WW.flat;
  const { puff, capsule, spline, at, pulse, TAU } = WW.bio2d;
  const sm = WW.smooth;
  const mix = WW.mix;

  const GUM = '#e8687c', GUM_L = '#ff9aaa';
  const glints = (scene, seed) => scene.add(F.sparkles({ count: 18, seed, color: '#e8f4ff', size: 0.14, alpha: 0.5, spread: [4.2, 2.8] }));

  /* Zahnkrone mit Fuß bei (0,0), wächst nach oben (Höhe ≈ 1). type: i Schneide-, c Eck-, m Backenzahn.
     lit 0..1 färbt den Zahn warm (Hervorhebung). */
  function crownPath(ctx, type) {
    ctx.beginPath();
    ctx.moveTo(-0.5, 0);
    if (type === 'c') { ctx.lineTo(-0.5, 0.55); ctx.quadraticCurveTo(-0.45, 0.95, 0, 1.25); ctx.quadraticCurveTo(0.45, 0.95, 0.5, 0.55); }
    else if (type === 'i') { ctx.lineTo(-0.5, 0.8); ctx.quadraticCurveTo(-0.5, 1.02, -0.3, 1.02); ctx.lineTo(0.3, 1.02); ctx.quadraticCurveTo(0.5, 1.02, 0.5, 0.8); }
    else { ctx.lineTo(-0.52, 0.6); ctx.quadraticCurveTo(-0.55, 1.1, -0.22, 1.08); ctx.quadraticCurveTo(0, 0.86, 0.22, 1.08); ctx.quadraticCurveTo(0.55, 1.1, 0.52, 0.6); }
    ctx.lineTo(0.5, 0); ctx.closePath();
  }
  function crown(ctx, type, o = {}) {
    crownPath(ctx, type);
    const lit = o.lit || 0;
    const g = ctx.createLinearGradient(0, 0, 0, 1.1);
    g.addColorStop(0, F.mix('#d6e2ee', '#ffb64e', lit)); g.addColorStop(1, F.mix('#ffffff', '#fff0c0', lit));
    if (lit > 0.05) { ctx.shadowColor = '#ffc04a'; ctx.shadowBlur = lit * 0.5 * (ctx.k || 100) * 0.25; }
    ctx.fillStyle = g; ctx.fill();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = o.rim || 'rgba(200,225,255,0.85)'; ctx.lineWidth = 0.07; ctx.lineJoin = 'round'; ctx.stroke();
  }

  /* ---------- 1. Das Gebiss ---------- */
  const ROW = [
    ['i', 0.19, 0.34, 0.72], ['i', 0.56, 0.36, 0.7], ['c', 0.95, 0.38, 0.86], ['m', 1.34, 0.36, 0.62], ['m', 1.72, 0.36, 0.6],
    ['m', 2.14, 0.44, 0.56], ['m', 2.62, 0.46, 0.54], ['m', 3.08, 0.44, 0.5],
  ];
  const KIND = { i: 'i', c: 'c', m: 'm' };
  function gebiss(scene) {
    const base = (x) => 0.85 + (x / 3.2) ** 2 * 0.35;
    scene.add(F.path((ctx) => {
      ctx.beginPath(); ctx.ellipse(0, 0, 3.7, 2.4, 0, 0, TAU);
      ctx.fillStyle = '#6a1c2a'; ctx.fill();
      ctx.save(); ctx.clip();
      puff(ctx, 0, -1.55, 1.8, 0.8, '#e8657c', { rim: 'rgba(255,215,215,0.4)', rimW: 0.04 });
      /* Zahnfleisch oben und unten */
      [1, -1].forEach((sg) => {
        ctx.beginPath();
        for (let i = -40; i <= 40; i++) { const x = i * 0.1; const y = sg * base(x); i === -40 ? ctx.moveTo(x, y) : ctx.lineTo(x, y); }
        ctx.lineTo(4, sg * 3); ctx.lineTo(-4, sg * 3); ctx.closePath();
        ctx.fillStyle = GUM; ctx.fill();
        ctx.strokeStyle = GUM_L; ctx.lineWidth = 0.05; ctx.stroke();
      });
      ctx.restore();
      ctx.beginPath(); ctx.ellipse(0, 0, 3.7, 2.4, 0, 0, TAU);
      ctx.strokeStyle = '#e0586a'; ctx.lineWidth = 0.3; ctx.stroke();
      ctx.strokeStyle = 'rgba(255,190,200,0.45)'; ctx.lineWidth = 0.05; ctx.beginPath(); ctx.ellipse(0, 0, 3.86, 2.56, 0, 0, TAU); ctx.stroke();
    }, { order: -3 }));
    const teeth = [];
    [1, -1].forEach((jaw) => {
      ROW.forEach(([type, x, w, h]) => [1, -1].forEach((side) => {
        const n = scene.add(F.path(null, { pos: [side * x, jaw * (base(x) - 0.04)], order: -1 }));
        n.kind = type; n.lit = 0;
        n.draw = (ctx) => {
          ctx.save(); ctx.scale(w, h * (jaw === 1 ? -1 : 1)); crown(ctx, type === 'm' && x < 1.8 ? 'm' : type, { lit: n.lit }); ctx.restore();
        };
        teeth.push(n);
      }));
    });
    scene.label('Schneidezähne', [0, 0.5, 0]);
    scene.label('Eckzähne', [-0.95, -0.35, 0]);
    scene.label('Backenzähne', [2.3, 0.35, 0]);
    glints(scene, 311);
    const info = scene.label('Abbeißen', [0, -1.45, 0]);
    const WHAT = ['i', 'c', 'm'], WORD = ['Schneidezähne beißen ab', 'Eckzähne halten fest', 'Backenzähne zermahlen'];
    return (t) => {
      let cur = -1;
      WHAT.forEach((k, i) => { const a = pulse(t, 1 + i * 3, 4 + i * 3, 0.5); if (a > 0.5) cur = i; teeth.forEach((n) => { if (n.kind === k) n.lit = a; }); });
      info.visible = cur >= 0; if (cur >= 0) info.setText(WORD[cur]);
    };
  }

  /* ---------- 2. Zahn von innen ---------- */
  const OUT = [[-1.15, 0.45], [-1.3, 1.4], [-0.75, 1.95], [-0.2, 1.75], [0, 1.6], [0.2, 1.75], [0.75, 1.95], [1.3, 1.4], [1.15, 0.45]];
  function toothPath(ctx) {
    ctx.beginPath(); ctx.moveTo(-1.15, 0.45);
    ctx.bezierCurveTo(-1.5, 1.2, -1.2, 2.1, -0.65, 1.95); ctx.quadraticCurveTo(-0.3, 1.9, 0, 1.55); ctx.quadraticCurveTo(0.3, 1.9, 0.65, 1.95);
    ctx.bezierCurveTo(1.2, 2.1, 1.5, 1.2, 1.15, 0.45);
    ctx.bezierCurveTo(1.1, -0.4, 0.95, -1.4, 0.62, -2.2); ctx.bezierCurveTo(0.35, -1.6, 0.18, -0.9, 0, -0.45);
    ctx.bezierCurveTo(-0.18, -0.9, -0.35, -1.6, -0.62, -2.2); ctx.bezierCurveTo(-0.95, -1.4, -1.1, -0.4, -1.15, 0.45); ctx.closePath();
  }
  function schnitt(scene) {
    const st = { enamel: 0, dentin: 0, pulp: 0 };
    scene.add(F.path((ctx) => {
      /* Kieferknochen */
      const g = ctx.createLinearGradient(0, 0, 0, -3); g.addColorStop(0, '#e8d0a8'); g.addColorStop(1, '#b8946a');
      ctx.fillStyle = g; ctx.fillRect(-4, -3.2, 8, 3.1);
      ctx.strokeStyle = 'rgba(255,236,200,0.5)'; ctx.lineWidth = 0.04; ctx.strokeRect(-4, -3.2, 8, 3.1);
    }, { order: -3 }));
    scene.add(F.path((ctx) => {
      ctx.save(); toothPath(ctx);
      ctx.fillStyle = '#f2e0b0'; ctx.fill(); ctx.clip();
      /* Zahnbein-Schimmer */
      ctx.globalAlpha = 1 - st.dentin; ctx.fillStyle = '#c8b898'; ctx.fillRect(-2, -3, 4, 6);
      ctx.globalAlpha = 1;
      /* Zahnschmelz: breiter heller Rand an der Krone */
      ctx.globalAlpha = st.enamel;
      toothPath(ctx); ctx.strokeStyle = '#eaf6ff'; ctx.lineWidth = 0.55; ctx.save(); ctx.beginPath(); ctx.rect(-2, 0.2, 4, 3); ctx.clip(); toothPath(ctx); ctx.stroke(); ctx.restore();
      ctx.globalAlpha = st.pulp;
      /* Zahnmark mit Nerv und Blutgefäßen */
      ctx.fillStyle = '#ff7e90'; ctx.beginPath(); ctx.moveTo(-0.55, 0.5); ctx.bezierCurveTo(-0.7, 1.2, -0.3, 1.35, 0, 1.15); ctx.bezierCurveTo(0.3, 1.35, 0.7, 1.2, 0.55, 0.5); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#ff7e90'; ctx.lineWidth = 0.2; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(-0.28, 0.5); ctx.quadraticCurveTo(-0.45, -0.8, -0.5, -2.05); ctx.moveTo(0.28, 0.5); ctx.quadraticCurveTo(0.45, -0.8, 0.5, -2.05); ctx.stroke();
      ctx.strokeStyle = '#ffe08a'; ctx.lineWidth = 0.06;
      ctx.beginPath(); ctx.moveTo(-0.25, 0.7); ctx.quadraticCurveTo(-0.4, -0.8, -0.45, -2.2); ctx.moveTo(0.25, 0.7); ctx.quadraticCurveTo(0.4, -0.8, 0.45, -2.2); ctx.stroke();
      ctx.restore();
      toothPath(ctx); ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 0.05; ctx.stroke();
    }, { order: -1 }));
    /* Zahnfleisch deckt den Hals ab */
    scene.add(F.path((ctx) => {
      [-1, 1].forEach((s) => {
        ctx.beginPath(); ctx.moveTo(s * 4, 0.55); ctx.lineTo(s * 1.75, 0.55); ctx.bezierCurveTo(s * 1.25, 0.5, s * 1.05, 0.15, s * 1.12, -0.35); ctx.lineTo(s * 1.15, -0.5); ctx.lineTo(s * 4, -0.5); ctx.closePath();
        ctx.fillStyle = GUM; ctx.fill(); ctx.strokeStyle = GUM_L; ctx.lineWidth = 0.05; ctx.stroke();
      });
    }, { order: 1 }));
    glints(scene, 313);
    const p = (x, y, s) => scene.label(s, [x, y, 0]);
    const lab = [p(-1.25, 1.35, 'Zahnschmelz'), p(1.0, 2.0, 'Zahnkrone'), p(-2.3, 0.35, 'Zahnfleisch'), p(0.75, 0.5, 'Zahnbein'), p(0, 0.9, 'Zahnmark mit Nerv'), p(2.4, -1.6, 'Kieferknochen')];
    return (t) => {
      st.enamel = sm(1, 2.5, t); st.dentin = sm(3.5, 5, t); st.pulp = sm(6.5, 8, t);
      lab[0].visible = t > 1.5; lab[1].visible = t > 0.3; lab[3].visible = t > 4; lab[4].visible = t > 7; lab[5].visible = t > 8.5; lab[2].visible = t > 9.5;
    };
  }

  /* ---------- 3. Milchzähne und bleibende Zähne ---------- */
  function wechsel(scene) {
    scene.add(F.path((ctx) => {
      ctx.fillStyle = '#c8a878'; ctx.fillRect(-5, 1.5, 10, 3);
      ctx.fillStyle = GUM; ctx.fillRect(-5, 0.5, 10, 1.0);
      ctx.strokeStyle = GUM_L; ctx.lineWidth = 0.05; ctx.beginPath(); ctx.moveTo(-5, 0.5); ctx.lineTo(5, 0.5); ctx.stroke();
    }, { order: -3 }));
    const NEIGHBOR = [-1.6, -0.8, 0.8, 1.6];
    const neigh = NEIGHBOR.map((x) => scene.add(F.path((ctx) => { ctx.save(); ctx.scale(0.5, -0.9); crown(ctx, 'i'); ctx.restore(); }, { pos: [x, 0.55], order: 0 })));
    const milk = scene.add(F.path((ctx) => { ctx.save(); ctx.scale(0.62, -0.78); crown(ctx, 'i', { rim: 'rgba(190,210,255,0.9)' }); ctx.restore(); }, { pos: [0, 0.55], order: 1 }));
    const big = scene.add(F.path((ctx) => { ctx.save(); ctx.scale(0.62, -1.0); crown(ctx, 'i'); ctx.restore(); ctx.strokeStyle = '#e8d8c0'; }, { pos: [0, 2.5], order: -2 }));
    scene.add(F.path((ctx) => {
      ctx.fillStyle = 'rgba(232,104,124,0.6)'; ctx.fillRect(-0.5, 1.5, 1.0, 0.4);
    }, { order: 2, alpha: 0 }));
    const d20 = scene.add(F.text('20', { pos: [-3.4, -2.0], size: 1.0, color: '#d8ecff' }));
    const d32 = scene.add(F.text('32', { pos: [3.4, -2.0], size: 1.0, color: '#fff0c0' }));
    scene.add(F.arrow([-2.4, -2.0], [2.4, -2.0], { color: 'rgba(255,240,220,0.6)', w: 0.06 }));
    scene.label('Milchzähne', [-3.4, -3.0, 0]);
    scene.label('bleibende Zähne', [3.4, -3.0, 0]);
    const lab = scene.label('Milchzahn', [0, -0.85, 0]);
    const sp = scene.add(F.cloud(6, { order: 4 }));
    glints(scene, 315);
    return (t) => {
      const wob = sm(1.5, 2.5, t) * (1 - sm(4, 4.4, t));
      const drop = sm(4, 5.6, t);
      milk.rot = Math.sin(t * 9) * 0.12 * wob;
      milk.pos[1] = 0.55 - 3.0 * drop * drop; milk.alpha = 1 - sm(5, 6, t);
      const up = sm(5.6, 9, t);
      big.pos[1] = mix(2.5, 0.55, up); big.alpha = 1; big.scale = mix(0.75, 1, up);
      big.order = up > 0.95 ? 1 : -2;
      lab.setText(t < 5 ? 'Milchzahn' : up < 0.95 ? 'Der neue Zahn wächst' : 'Bleibender Zahn');
      lab.visible = true;
      for (let k = 0; k < 6; k++) sp.set(k, [Math.cos(k + t) * 0.5, -0.1 + Math.sin(k * 2 + t * 2) * 0.35], 0.3, '#ffffff', sm(8.8, 9.6, t) * 0.7);
      d20.scale = 1 - 0.1 * sm(5, 6, t); d32.scale = 1 + 0.12 * sm(8, 9, t);
    };
  }

  /* ---------- gemeinsame Zahn-Szene (Karies, Putzen, Essen) ---------- */
  function bigTooth(scene, o = {}) {
    const st = { hole: 0, plaque: 0, shine: 0, mood: 0 };
    const n = scene.add(F.path((ctx) => {
      /* Zahnfleisch + Zahn (Seitenansicht, Krone oben) */
      ctx.save(); ctx.translate(0, -1.0); ctx.scale(1.9, 1.9); crown(ctx, 'm'); ctx.restore();
      /* Loch (nur innerhalb der Krone) */
      if (st.hole > 0.01) {
        const r = st.hole;
        ctx.save(); ctx.translate(0, -1.0); ctx.scale(1.9, 1.9); crownPath(ctx, 'm'); ctx.clip();
        ctx.fillStyle = F.mix('#7a5a2a', '#1a0e0c', Math.min(1, r * 1.3));
        ctx.beginPath(); ctx.ellipse(0.08, 0.85, 0.05 + 0.3 * r, 0.05 + 0.3 * r, 0, 0, TAU); ctx.fill();
        ctx.restore();
      }
      if (st.shine > 0.01) {
        ctx.globalAlpha = st.shine; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 0.1; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(-0.6, 0.9); ctx.lineTo(-0.6, 0.35); ctx.stroke();
        ctx.globalAlpha = 1;
      }
      /* Zahnfleisch */
      ctx.beginPath(); ctx.moveTo(-4, -0.95); ctx.lineTo(-1.0, -0.95); ctx.quadraticCurveTo(-0.8, -0.2, -0.95, -0.05); ctx.lineTo(-4, -0.05); ctx.closePath();
      ctx.moveTo(4, -0.95); ctx.lineTo(1.0, -0.95); ctx.quadraticCurveTo(0.8, -0.2, 0.95, -0.05); ctx.lineTo(4, -0.05); ctx.closePath();
      ctx.fillStyle = GUM; ctx.fill();
    }, { pos: [0, -0.5], order: 0 }));
    /* Gesicht für die Zahn-Figur */
    const face = o.face ? scene.add(F.path((ctx) => {
      puff(ctx, -0.32, 1.7 * 0.0, 0.08, 0.1, '#2a1a1a', { lit: 0 }); puff(ctx, 0.32, 0, 0.08, 0.1, '#2a1a1a', { lit: 0 });
      ctx.strokeStyle = '#2a1a1a'; ctx.lineWidth = 0.07; ctx.lineCap = 'round';
      ctx.beginPath();
      if (st.mood >= 0) ctx.arc(0, -0.05, 0.2, 0.25, Math.PI - 0.25); else ctx.arc(0, -0.38, 0.18, Math.PI + 0.3, TAU - 0.3);
      ctx.stroke();
      ctx.fillStyle = 'rgba(255,150,170,0.55)'; ctx.beginPath(); ctx.arc(-0.55, -0.2, 0.12, 0, TAU); ctx.arc(0.55, -0.2, 0.12, 0, TAU); ctx.fill();
    }, { pos: [0, -0.05], order: 3 })) : null;
    n.st = st; n.face = face;
    return n;
  }

  /* ---------- 4. Karies ---------- */
  function karies(scene) {
    const tooth = bigTooth(scene);
    const st = tooth.st;
    const cubes = [0, 1, 2].map((i) => scene.add(F.rect({ pos: [-0.7 + i * 0.7, 3], w: 0.42, h: 0.42, color: '#fff6f6', radius: 0.08, stroke: '#ffc4d0', strokeW: 0.04, order: 2 })));
    const bacts = [[-0.7, 0.7], [0.15, 0.78], [0.7, 0.62], [-0.25, 0.62], [0.4, 0.82]].map((p, i) => {
      const g = scene.add(F.group({ pos: p, order: 3 }));
      g.add(F.disc({ r: 0.2, color: '#6ccc4c', glow: 0.25 }));
      g.add(F.disc({ pos: [-0.07, 0.05], r: 0.055, color: '#ffffff', flat: true, glow: 0 }));
      g.add(F.disc({ pos: [0.07, 0.05], r: 0.055, color: '#ffffff', flat: true, glow: 0 }));
      g.add(F.disc({ pos: [-0.06, 0.04], r: 0.025, color: '#102010', flat: true, glow: 0 }));
      g.add(F.disc({ pos: [0.08, 0.04], r: 0.025, color: '#102010', flat: true, glow: 0 }));
      return g;
    });
    const acid = scene.add(F.cloud(10, { order: 4 }));
    scene.label('Zucker', [-1.5, 1.7, 0]);
    const lb = scene.label('Bakterien', [-1.5, 0.75, 0]);
    const la = scene.label('Säure', [1.4, 0.8, 0]);
    const lh = scene.label('Karies-Loch', [1.5, -0.1, 0]);
    glints(scene, 317);
    return (t) => {
      cubes.forEach((c, i) => {
        const f = sm(0.3 + i * 0.5, 1.8 + i * 0.5, t);
        c.pos[1] = mix(3, 0.95, f); c.pos[0] = -0.55 + i * 0.55;
        c.scale = 1 - 0.85 * sm(4 + i * 0.5, 7 + i * 0.5, t);
        c.alpha = 1 - sm(7 + i * 0.5, 7.6 + i * 0.5, t);
      });
      bacts.forEach((b, i) => { const a = sm(2.2 + i * 0.35, 3 + i * 0.35, t); b.scale = a * (1 + Math.sin(t * 5 + i) * 0.06); b.pos[1] = 0.7 + (i % 2 ? 0.08 : 0) + Math.sin(t * 3 + i) * 0.03; });
      const show = sm(4, 5.5, t);
      for (let k = 0; k < 10; k++) { const f = (k / 10 + t * 0.2) % 1; acid.set(k, [-0.8 + (k * 0.37) % 1.6, 0.85 - f * 0.7], 0.28, '#ffd23f', show * Math.sin(f * Math.PI) * 0.9); }
      st.hole = sm(5.5, 12, t);
      lb.visible = t > 2.8; la.visible = t > 4.5; lh.visible = t > 8;
    };
  }

  /* ---------- 5. Zähneputzen ---------- */
  function putzen(scene) {
    const tooth = bigTooth(scene);
    const st = tooth.st;
    const rnd = WW.random(7);
    const plaque = Array.from({ length: 34 }, () => ({ x: -0.8 + rnd() * 1.6, y: -0.45 + rnd() * 0.95, s: 0.3 + rnd() * 0.25 }));
    const pl = scene.add(F.cloud(plaque.length, { order: 2 }));
    const foam = scene.add(F.cloud(12, { order: 5 }));
    const brush = scene.add(F.group({ order: 6 }));
    brush.add(F.path((ctx) => {
      capsule(ctx, [0.15, 0.2], [1.9, 0.2], 0.22, '#4aa8e8', 'rgba(255,255,255,0.4)');
      ctx.fillStyle = '#fafafa'; ctx.fillRect(-0.35, -0.06, 0.55, 0.12);
      ctx.fillStyle = '#4aa8e8'; ctx.fillRect(-0.35, 0.06, 0.55, 0.18);
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 0.03; ctx.lineCap = 'round';
      for (let i = 0; i < 7; i++) { ctx.beginPath(); ctx.moveTo(-0.32 + i * 0.08, 0.06); ctx.lineTo(-0.32 + i * 0.08, -0.12); ctx.stroke(); }
    }));
    glints(scene, 319);
    scene.label('Zahnbelag', [-0.6, 0.1, 0]);
    const lb = scene.label('Zahnbürste', [1.7, 1.5, 0]);
    const lc = scene.label('sauber!', [0, 0.9, 0]);
    return (t) => {
      const work = sm(1.5, 11, t);
      const x = 0.4 * Math.sin(t * 6.5);
      const y = mix(0.62, -0.4, work);
      brush.pos = [0.25 + x, y + 0.1, 0]; brush.rot = 0.45;
      brush.alpha = sm(0.3, 1.2, t);
      plaque.forEach((p, i) => { pl.set(i, [p.x, p.y], p.s, '#d8c070', 0.85 * sm(p.y - 0.25, p.y + 0.1, y) * sm(0, 0.8, t)); });
      for (let k = 0; k < 12; k++) { const f = (t * 0.6 + k / 12) % 1; foam.set(k, [-0.8 + (k * 0.31) % 1.6 + x * 0.4, y - 0.05 + Math.sin(k * 3 + t * 5) * 0.12], 0.3 + 0.1 * Math.sin(k), '#ffffff', brush.alpha * 0.8 * Math.sin(f * Math.PI) * (1 - work * 0.3)); }
      st.shine = sm(9.5, 11.5, t);
      lb.visible = t > 1; lc.visible = t > 10.5;
    };
  }

  /* ---------- 6. Gut essen ---------- */
  function essen(scene) {
    const tooth = bigTooth(scene, { face: true });
    const st = tooth.st;
    const GOOD = [['🍎', 'Apfel'], ['🥕', 'Möhre'], ['🧀', 'Käse'], ['🥛', 'Milch']];
    const BAD = [['🍬', 'Bonbon'], ['🍭', 'Lutscher'], ['🥤', 'Limo'], ['🍫', 'Schokolade']];
    const gi = GOOD.map(([e], i) => scene.add(F.text(e, { pos: [-2.9, 2.0 - i * 0.8], size: 0.7, color: '#ffffff' })));
    const bi = BAD.map(([e], i) => scene.add(F.text(e, { pos: [2.9, 2.0 - i * 0.8], size: 0.7, color: '#ffffff' })));
    const gc = scene.add(F.cloud(GOOD.length * 3, { order: 4 }));
    const bc = scene.add(F.cloud(BAD.length * 3, { order: 4 }));
    const drops = scene.add(F.cloud(8, { order: 5 }));
    const spark = scene.add(F.cloud(8, { order: 5 }));
    scene.label('Gut für die Zähne', [-2.9, 2.75, 0]);
    scene.label('Nur manchmal', [2.9, 2.75, 0]);
    glints(scene, 321);
    return (t) => {
      const goodA = pulse(t, 1, 6, 0.6), badA = pulse(t, 6.5, 11, 0.6);
      gi.forEach((g, i) => { const a = pulse(t, 1 + i * 1.2, 2.6 + i * 1.2, 0.3); g.scale = 1 + 0.25 * a; });
      bi.forEach((g, i) => { const a = pulse(t, 6.5 + i * 1.1, 8 + i * 1.1, 0.3); g.scale = 1 + 0.25 * a; });
      for (let i = 0; i < GOOD.length; i++) for (let k = 0; k < 3; k++) { const u = (t * 0.5 + k / 3) % 1; gc.set(i * 3 + k, [mix(-2.9, -0.4, u), mix(2.0 - i * 0.8, 0.2, u)], 0.35, '#c8ff9c', pulse(t, 1 + i * 1.2, 2.6 + i * 1.2, 0.3) * Math.sin(u * Math.PI)); }
      for (let i = 0; i < BAD.length; i++) for (let k = 0; k < 3; k++) { const u = (t * 0.5 + k / 3) % 1; bc.set(i * 3 + k, [mix(2.9, 0.4, u), mix(2.0 - i * 0.8, 0.2, u)], 0.35, '#ff9ac0', pulse(t, 6.5 + i * 1.1, 8 + i * 1.1, 0.3) * Math.sin(u * Math.PI)); }
      st.mood = t > 6.3 && t < 10.5 ? -1 : 1;
      st.shine = sm(2, 3, t) * (1 - sm(6, 6.6, t));
      for (let k = 0; k < 8; k++) { const f = (k / 8 + t * 0.3) % 1; spark.set(k, [-0.8 + (k * 0.5) % 1.6, 0.3 + f * 1.3], 0.26, '#ffffff', goodA * Math.sin(f * Math.PI)); drops.set(k, [-0.7 + (k * 0.43) % 1.4, 1.4 - f * 0.8], 0.24, '#ffd23f', badA * Math.sin(f * Math.PI) * 0.9); }
    };
  }

  const view = { radius: 3.2, target: [0, 0.3] };

  WW.addLesson({
    section: 'biologie',
    topic: 'koerper',
    id: 'zaehne',
    flat: true,
    title: 'Zähne',
    summary: 'Beißen, kauen und gut pflegen',
    view: { radius: 1.8 },
    art: (scene) => {
      const g = scene.add(node({ pos: [0, -0.3, 0] }));
      const ball = once('ball40', () => geo.sphere(1, 40));
      const white = () => skin('#f4f8ff', '#ffffff', 0.85, { emissive: 0.22 });
      g.add(node({ geo: ball, mat: white(), scale: [0.95, 0.85, 0.8], pos: [0, 0.55, 0] }));
      [-0.4, 0.4].forEach((x) => g.add(node({ geo: ball, mat: white(), scale: [0.4, 0.8, 0.4], pos: [x, -0.5, 0] })));
      g.add(node({ geo: ball, mat: skin('#e8657c', '#ffc0c8', 0.85, { emissive: 0.18 }), scale: [1.1, 0.3, 0.9], pos: [0, 0.15, 0] }));
      scene.add(bubbles({ count: 26, inner: 2.2, outer: 4.5, size: 0.22, seed: 233 }));
      return (t) => { g.rot[1] = Math.sin(t * 0.5) * 0.5; };
    },
    steps: [
      {
        title: 'Dein Gebiss',
        text: '<p>Im Mund hast du <b>Zähne</b> mit verschiedenen Aufgaben.</p><p>Die <b>Schneidezähne</b> beißen ab. Die <b>Eckzähne</b> halten fest. Mit den <b>Backenzähnen</b> zermahlst du das Essen, damit du es gut schlucken kannst.</p>',
        fact: 'Zähne helfen auch beim Sprechen. Probiere mal, ohne Zähne ein „S“ zu sagen.',
        scene: gebiss, view: { radius: 3.8, target: [0, 0] }, still: 12,
      },
      {
        title: 'Ein Zahn von innen',
        text: '<p>Außen schützt der harte <b>Zahnschmelz</b> die <b>Krone</b>.</p><p>Darunter liegt das <b>Zahnbein</b>. Ganz innen im <b>Zahnmark</b> stecken Nerv und Blutgefäße. Die <b>Wurzeln</b> halten den Zahn im Kiefer fest.</p>',
        fact: 'Zahnschmelz ist der härteste Stoff in deinem ganzen Körper. Er ist sogar härter als Knochen.',
        scene: schnitt, view: { radius: 3.4, target: [0, -0.4] }, still: 12,
      },
      {
        title: 'Milchzähne und bleibende Zähne',
        text: '<p>Kleine Kinder haben <b>20 Milchzähne</b>. Mit etwa sechs Jahren wackelt der erste.</p><p>Wenn er herausfällt, schiebt sich ein neuer Zahn nach. Das ist ein <b>bleibender Zahn</b>. Erwachsene haben <b>32 Zähne</b>. Sie müssen ein Leben lang halten.</p>',
        fact: 'Die letzten vier Zähne heißen Weisheitszähne. Sie kommen erst, wenn man schon groß ist.',
        scene: wechsel, view: { radius: 4.1, target: [0, -0.7] }, still: 12,
      },
      {
        title: 'Was ist Karies?',
        text: '<p>Auf den Zähnen leben winzige <b>Bakterien</b>. Sie lieben <b>Zucker</b>.</p><p>Aus dem Zucker machen sie <b>Säure</b>. Die Säure löst den Zahnschmelz auf. So entsteht ein <b>Loch</b>. Das nennt man <b>Karies</b>.</p>',
        fact: 'Ein Loch im Zahn heilt nicht von allein. Dann muss die Zahnärztin oder der Zahnarzt helfen.',
        scene: karies, view: { radius: 3.0, target: [0, 0.5] }, still: 14,
      },
      {
        title: 'Richtig Zähne putzen',
        text: '<p>Putze morgens und abends etwa <b>zwei Minuten</b>. Dann verschwindet der <b>Zahnbelag</b> mit den Bakterien.</p><p>Merke dir <b>K-A-I</b>: erst die <b>Kauflächen</b>, dann <b>außen</b>, dann <b>innen</b>. Immer vom Zahnfleisch zum Zahn hin „von Rot nach Weiß“.</p>',
        fact: 'Zahnpasta mit Fluorid macht den Zahnschmelz stärker. Du brauchst nur eine kleine Menge.',
        scene: putzen, view: { radius: 3.0, target: [0.3, 0.4] }, still: 14,
      },
      {
        title: 'Gut für deine Zähne',
        text: '<p>Äpfel, Möhren, Käse und Milch tun den Zähnen gut. Zum Trinken ist <b>Wasser</b> am besten.</p><p>Süßes darfst du essen, aber lieber <b>selten</b> und zu den Mahlzeiten. Gehe außerdem zweimal im Jahr zum <b>Zahnarzt</b> zur Kontrolle.</p>',
        fact: 'Beim Kauen von knackigen Äpfeln und Möhren wird dein Mund auch ein bisschen sauber.',
        scene: essen, view: { radius: 3.4, target: [0, 0.7] }, still: 13,
      },
    ],
  });
})(window.WW);
