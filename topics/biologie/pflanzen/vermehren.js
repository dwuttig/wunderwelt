/* Unterthema: Biologie › Pflanzen › Vermehren (2D-Bühne, Seitenansichten und Schnitte) */
(function (WW) {
  'use strict';
  const { models, bubbles, random, mix } = WW;
  const { bee: bee3 } = models;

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
    n.parts = 1; n.pollen = 1; n.fall = 0; n.glow = 0; n.ovary = 1;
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
      fade(ctx, n.ovary);
      ell(ctx, 0, 0.12, 0.24, 0.3, '#8cc860', { rim: 'rgba(232,255,190,0.5)', rimW: 0.05 });
      ell(ctx, 0, 0.1, 0.09, 0.09, '#fff0c0');
      fade(ctx, 1);
      petal(-1, 0, 2); petal(1, 0, 3);
    };
    return n;
  }

  const hexMix = (a, b, f) => { const x = F.hex(a), y = F.hex(b); return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * f).toString(16).padStart(2, '0')).join(''); };

  /* Biene (Seitenansicht). face = 1 blickt nach rechts, -1 nach links; n.t = Zeit für den Flügelschlag */
  function bee(o = {}) {
    const n = F.path(null, o);
    n.face = o.face || -1; n.t = 0;
    n.draw = (ctx) => {
      const dark = '#3a2a22', yellow = '#ffbf33';
      ctx.scale(n.face, 1);
      ctx.lineCap = 'round';
      ctx.strokeStyle = dark; ctx.lineWidth = 0.035;
      [-0.2, 0.15, 0.4].forEach((x, i) => { ctx.beginPath(); ctx.moveTo(x, -0.2); ctx.lineTo(x + 0.06 + i * 0.02, -0.42); ctx.lineTo(x - 0.03, -0.58); ctx.stroke(); });
      ctx.beginPath(); ctx.moveTo(0.58, 0.2); ctx.quadraticCurveTo(0.74, 0.45, 0.95, 0.44); ctx.stroke();
      ell(ctx, -0.62, -0.02, 0.3, 0.26, dark);
      ell(ctx, -0.36, 0, 0.2, 0.31, yellow);
      ell(ctx, -0.14, 0, 0.17, 0.33, dark);
      ell(ctx, 0.14, 0.03, 0.3, 0.32, yellow);
      ell(ctx, 0.52, 0.05, 0.22, 0.21, dark);
      ell(ctx, 0.6, 0.11, 0.06, 0.06, '#101418');
      [0, 0.45].forEach((d, i) => {
        const a = 1.75 + d + Math.sin(n.t * 24 + i) * 0.3;
        ctx.save(); ctx.translate(0.05, 0.28); ctx.rotate(a);
        ctx.fillStyle = F.rgba('#d8f2ff', 0.55); ctx.beginPath(); ctx.ellipse(0.4, 0, 0.42, 0.15, 0, 0, TAU); ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 0.02; ctx.stroke();
        ctx.restore();
      });
    };
    return n;
  }

  /* Pollenkörner, die an etwas hängen */
  function dust(scene, count, seed) {
    const c = scene.add(F.cloud(count, { order: 4 }));
    const r = random(seed);
    const offsets = Array.from({ length: count }, () => { const a = r() * TAU, d = 0.1 + r() * 0.25; return [Math.cos(a) * d, Math.sin(a) * d]; });
    return { c, count, set: (i, center, alpha = 1, spread = 1) => c.set(i, [center[0] + offsets[i][0] * spread, center[1] + offsets[i][1] * spread], 0.3, '#ffd23f', alpha) };
  }

  /* Stängel mit Blatt, Blüte sitzt oben */
  function stalk(scene, top, bottom = -2.6, leafAt = 0.5) {
    const side = top[0] > 0 ? 1 : -1;
    const cv = spline([[top[0] * 0.7, bottom], [top[0] + 0.12, (top[1] + bottom) / 2], [top[0], top[1]]]);
    const m = at(cv, leafAt);
    scene.add(leaf2({ pos: at3(m), rot: side > 0 ? 0.45 : Math.PI - 0.45, scale: 1.2 }));
    scene.add(tube(cv, 0.2, 0.12, '#79b84e'));
  }

  /* ---------- 1. Die Blüte (Längsschnitt) ---------- */
  function bluete(scene) {
    stalk(scene, [0, -0.8]);
    const f = scene.add(bloom({ pos: [0, -0.8, 0], scale: 1.75 }));
    glints(scene, 181, '#ffe8c8');
    scene.label('Blütenblatt', [-2.0, -0.3, 0]);
    scene.label('Staubblatt mit Pollen', [-0.9, 0.67, 0]);
    scene.label('Stempel mit Narbe', [0, 1.09, 0]);
    scene.label('Fruchtknoten', [0.2, -0.62, 0]);
    return (t) => {
      f.rot = Math.sin(t * 0.3) * 0.03;
      f.glow = 0.4 + 0.3 * Math.sin(t * 2.5);
    };
  }

  /* ---------- 2. Die Biene kommt ---------- */
  function besuch(scene) {
    stalk(scene, [0, -1.0]);
    scene.add(bloom({ pos: [0, -1.0, 0], scale: 1.6 }));
    const b = scene.add(bee({ scale: 0.95, order: 3 }));
    const pollen = dust(scene, 24, 191);
    glints(scene, 181, '#ffe8c8');
    const l = scene.label('Biene', b, [0, 0.8, 0]);
    return (t) => {
      const come = sm(0.4, 4, t), leave = sm(8.5, 11, t);
      const pos = [mix(mix(3.6, 0.55, come), -3.8, leave), mix(mix(2.2, 0.75, come), 2.0, leave) + Math.sin(t * 5) * 0.07];
      b.pos = at3(pos);
      b.rot = mix(-0.15, 0.25, come * (1 - leave));
      b.t = t;
      const stick = sm(4.5, 7.5, t);
      for (let i = 0; i < pollen.count; i++) {
        const s = (i / pollen.count) * 0.7;
        const k = sm(s, s + 0.3, stick);
        const home = [TIPS[i % TIPS.length] * 1.6, -1.0 + 0.9 * 1.6 + 0.05 * (i % 3)];
        pollen.set(i, lerp2(home, [pos[0] - 0.1, pos[1] - 0.12], k), 1, 0.5 + k * 0.7);
      }
      l.setText(t > 5.5 ? 'Pollen bleibt hängen' : 'Biene');
    };
  }

  /* ---------- 3. Bestäubung ---------- */
  function bestaeubung(scene) {
    const left = [-2.0, -0.9], right = [1.8, -0.9];
    stalk(scene, left); stalk(scene, right);
    scene.add(bloom({ pos: at3(left), scale: 1.05 }));
    const b2 = scene.add(bloom({ pos: at3(right), scale: 1.05, color: '#f7b0c0' }));
    const b = scene.add(bee({ scale: 0.7, face: 1, order: 3 }));
    const pollen = dust(scene, 22, 193);
    const flash = scene.add(F.cloud(1, { order: 2 }));
    glints(scene, 181, '#ffe8c8');
    scene.label('Erste Blüte', [-2.0, -1.45, 0]);
    scene.label('Zweite Blüte', [1.8, -1.45, 0]);
    const n = scene.label('Pollen auf der Narbe!', [1.8, 0.25, 0]);
    const stigma = [1.8, 0.23];
    return (t) => {
      const fly = sm(1.2, 5.5, t), away = sm(8, 11, t);
      const pos = [mix(mix(-2.0, 1.55, fly), 3.8, away), 0.65 + Math.sin(fly * Math.PI) * 1.1 + away * 1.5 + Math.sin(t * 5) * 0.06];
      b.pos = at3(pos);
      b.rot = (1 - away) * 0.1 + away * 0.3;
      b.t = t;
      const drop = sm(5.8, 7.4, t);
      for (let i = 0; i < pollen.count; i++) {
        const stays = i % 2 === 0;
        const carried = [pos[0], pos[1] - 0.2];
        pollen.set(i, stays ? lerp2(carried, stigma, drop) : carried, 1, stays ? mix(1, 0.45, drop) : 1);
      }
      flash.set(0, stigma, 1.4, '#fff2a0', sm(6.8, 7.4, t) * (1 - sm(8, 9.5, t)) * 0.8);
      b2.glow = sm(6.8, 7.4, t) * 0.5;
      n.visible = t > 7;
    };
  }

  /* ---------- 4. Befruchtung (Stempel aufgeschnitten) ---------- */
  function befruchtung(scene) {
    const half = spline([[0.62, 0.05], [0.32, 0.45], [0.25, 1.45], [0.27, 2.15], [0.55, 2.4], [0.5, 2.55]]);
    const outline = [...half.p, [0, 2.6], ...half.p.map((p) => [-p[0], p[1]]).reverse()];
    scene.add(F.path((ctx) => {
      ctx.beginPath(); ctx.ellipse(0, -1.0, 1.35, 1.25, 0, 0, TAU);
      const g = ctx.createRadialGradient(-0.4, -0.5, 0.2, 0, -1, 1.5);
      g.addColorStop(0, F.rgba('#c8f090', 0.45)); g.addColorStop(1, F.rgba('#6fb040', 0.4));
      ctx.fillStyle = g; ctx.fill();
      ctx.strokeStyle = 'rgba(232,255,184,0.8)'; ctx.lineWidth = 0.06; ctx.stroke();
      ctx.beginPath(); outline.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); ctx.closePath();
      const h = ctx.createLinearGradient(-0.6, 0, 0.6, 0);
      h.addColorStop(0, F.rgba('#6fb040', 0.45)); h.addColorStop(0.5, F.rgba('#c8f090', 0.4)); h.addColorStop(1, F.rgba('#6fb040', 0.45));
      ctx.fillStyle = h; ctx.fill();
      ctx.strokeStyle = 'rgba(240,255,200,0.85)'; ctx.lineJoin = 'round'; ctx.stroke();
    }));
    const egg = scene.add(F.path(null, { pos: [0, -1.15, 0] }));
    egg.done = 0;
    egg.draw = (ctx) => {
      const s = 1 + egg.done * 0.2;
      if (egg.done > 0.02) {
        const g = ctx.createRadialGradient(0, 0, 0.3, 0, 0, 1.6);
        g.addColorStop(0, F.rgba('#ffdf80', 0.6 * egg.done)); g.addColorStop(1, F.rgba('#ffdf80', 0));
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, 1.6, 0, TAU); ctx.fill();
      }
      ell(ctx, 0, 0, 0.42 * s, 0.5 * s, hexMix('#f0d9a8', '#ffe070', egg.done));
    };
    const grain = scene.add(F.path((ctx) => {
      ell(ctx, 0, 0, 0.26, 0.26, '#ffc933', { rim: 'rgba(255,242,176,0.8)', rimW: 0.08 });
      ctx.fillStyle = 'rgba(160,100,0,0.55)'; [[-0.08, 0.06], [0.07, -0.07], [0.05, 0.1]].forEach(([x, y]) => { ctx.beginPath(); ctx.arc(x, y, 0.03, 0, TAU); ctx.fill(); });
    }, { pos: [0.12, 2.78, 0] }));
    const path = spline([[0.1, 2.55], [0.02, 1.8], [0.08, 0.9], [-0.03, 0.1], [0, -0.7]]);
    const tb = scene.add(tube(path, 0.17, 0.07, '#ffe070', { order: 1 }));
    const spark = scene.add(F.cloud(1, { order: 3 }));
    glints(scene, 181, '#ffe8c8');
    scene.label('Pollenkorn', [0.4, 2.78, 0]);
    scene.label('Pollenschlauch', [0.35, 1.3, 0]);
    const e = scene.label('Eizelle', [-0.45, -1.15, 0]);
    return (t) => {
      const g = sm(1, 6.5, t);
      tb.g = g;
      spark.set(0, at(path, g), 0.9, '#fff4b0', g > 0.02 && g < 0.99 ? 0.9 : 0);
      egg.done = sm(6.6, 7.6, t);
      e.setText(egg.done > 0.5 ? 'Befruchtet!' : 'Eizelle');
    };
  }

  /* ---------- 5. Frucht und Samen ---------- */
  function frucht(scene) {
    const twig = spline([[-2.6, 2.2], [-1.2, 1.2], [-0.4, 0.55], [0, 0.2]]);
    scene.add(leaf2({ pos: [-1.2, 1.2, 0], rot: Math.PI / 2 + 0.6, scale: 1.45 }));
    scene.add(tube(twig, 0.2, 0.12, '#8a6038'));
    const stemLine = scene.add(F.line([0, 0.25], [0, 0], { color: '#79b84e', w: 0.07 }));
    const cherry = scene.add(F.path(null, { pos: [0, 0.35, 0], order: 1 }));
    cherry.col = '#8cc860';
    cherry.draw = (ctx) => {
      ell(ctx, 0, 0, 1, 1, cherry.col, { rim: 'rgba(255,230,220,0.35)', rimW: 0.05 });
      ell(ctx, 0, -0.05, 0.3, 0.38, '#d8a868', { rim: 'rgba(255,240,208,0.6)', rimW: 0.08 });
      ell(ctx, 0, -0.05, 0.1, 0.16, '#fff0c0');
    };
    const f = scene.add(bloom({ pos: [0, 0.2, 0], scale: 1.3, color: '#fbe9ef', order: 0 }));
    glints(scene, 181, '#ffe8c8');
    const l = scene.label('Kirschblüte', [0, 1.85, 0]);
    const s = scene.label('Kern mit Samen', [0, 0, 0]);
    return (t) => {
      const fall = sm(1.2, 4.5, t), old = sm(2, 4, t);
      f.fall = fall; f.parts = 1 - old; f.ovary = 1 - old;
      const grow = sm(2.8, 8, t);
      const sc = 0.22 + grow * 0.78, cy = mix(0.35, -0.55, grow);
      cherry.scale = sc; cherry.pos = [0, cy, 0];
      cherry.alpha = sm(2.2, 3.2, t);
      cherry.col = hexMix(hexMix('#8cc860', '#c82030', sm(6, 9.5, t)), '#c82030', 0);
      stemLine.set([0, 0.25], [0, cy + sc * 0.9]);
      stemLine.alpha = cherry.alpha;
      l.target = t < 2 ? [0, 1.85, 0] : [0, cy + sc + 0.15, 0];
      l.setText(t < 2 ? 'Kirschblüte' : t < 6 ? 'Der Fruchtknoten wächst' : 'Reife Kirsche');
      s.target = [0.2, cy - 0.1 * sc, 0];
      s.visible = grow > 0.8;
    };
  }

  /* ---------- 6. Samen reisen ---------- */
  function reisen(scene) {
    const head = [-1.3, 0.2];
    stalk(scene, head, -2.7, 0.25);
    const hub = scene.add(blob({ pos: at3(head), rx: 0.28, ry: 0.28, color: '#c8b078', order: 1 }));
    const seedDraw = (ctx) => {
      ctx.lineCap = 'round';
      ctx.strokeStyle = 'rgba(232,244,248,0.9)'; ctx.lineWidth = 0.014;
      ctx.beginPath(); ctx.moveTo(0, 0.1); ctx.lineTo(0, 0.62);
      for (let k = -4; k <= 4; k++) { ctx.moveTo(0, 0.62); ctx.lineTo(k * 0.065, 0.84 - Math.abs(k) * 0.02); }
      ctx.stroke();
      ctx.fillStyle = 'rgba(232,244,248,0.7)';
      for (let k = -4; k <= 4; k++) { ctx.beginPath(); ctx.arc(k * 0.065, 0.84 - Math.abs(k) * 0.02, 0.022, 0, TAU); ctx.fill(); }
      ell(ctx, 0, 0.03, 0.045, 0.12, '#a87848');
    };
    const r = random(197);
    const seeds = Array.from({ length: 40 }, (_, i) => {
      const a = (i / 40) * TAU + (r() - 0.5) * 0.12 - Math.PI;
      const n = scene.add(F.path(seedDraw, { order: 2 }));
      return { n, a, dx: Math.cos(a), dy: Math.sin(a), leaves: i % 2 === 0 || Math.cos(a) > 0.55, delay: 1.2 + r() * 4.5, lift: r(), r0: a - Math.PI / 2 < -Math.PI ? a - Math.PI / 2 + TAU : a - Math.PI / 2 };
    });
    const wind = scene.add(F.path(null, { order: 3 }));
    const streaks = Array.from({ length: 16 }, (_, i) => ({ y: ((i * 7) % 11) / 11 * 3.6 - 1.0, p: (i * 0.37) % 1, v: 0.18 + (i % 4) * 0.03, len: 0.5 + (i % 3) * 0.25 }));
    let now = 0;
    wind.draw = (ctx) => {
      const k = sm(0.5, 1.5, now) * 0.55;
      ctx.lineCap = 'round'; ctx.lineWidth = 0.035;
      streaks.forEach((s) => {
        const f = (s.p + now * s.v) % 1, x = -4 + f * 8.6;
        ctx.strokeStyle = F.rgba('#cdeeff', Math.sin(f * Math.PI) * k);
        ctx.beginPath(); ctx.moveTo(x, s.y); ctx.quadraticCurveTo(x + s.len * 0.5, s.y + 0.12, x + s.len, s.y - 0.02); ctx.stroke();
      });
    };
    glints(scene, 181, '#ffe8c8');
    scene.label('Pusteblume', [-1.3, 1.3, 0]);
    const w = scene.label('Der Wind trägt sie fort', [1.6, 1.9, 0]);
    return (t) => {
      now = t;
      seeds.forEach((s, i) => {
        const g = s.leaves ? sm(s.delay, s.delay + 5.5, t) : 0;
        const rest = [head[0] + s.dx * 0.27, head[1] + s.dy * 0.27];
        const flown = [head[0] + g * (3.2 + s.lift * 2.2), head[1] + s.dy * (0.5 + g) + Math.sin(g * 5 + i) * 0.35 * g + (s.lift - 0.4) * 2 * g];
        const k = Math.min(1, g * 4);
        s.n.pos = at3(g > 0 ? lerp2(rest, flown, k) : rest);
        s.n.rot = mix(s.r0, Math.sin(t * 2 + i) * 0.3 - 0.2, k);
        s.n.alpha = s.leaves ? 1 - sm(0.85, 1, g) : 1;
      });
      w.visible = t > 3.5;
    };
  }

  /* ---------- 7. Ohne Samen ---------- */
  function ausleger(scene) {
    const top = -0.9;
    scene.add(ground(top));
    const plantAt = (x) => {
      const grp = scene.add(F.group({ pos: [x, top, 0] }));
      const roots = [[-0.35, -0.55], [0.05, -0.75], [0.4, -0.5]].map(([dx, dy]) => grp.add(tube(spline([[0, 0.05], [dx * 0.5, dy * 0.4], [dx, dy]]), 0.08, 0.03, '#ecd3a6')));
      [0.3, 0.85, 1.57, 2.3, 2.85].forEach((a, i) => grp.add(leaf2({ pos: [0, 0.1], rot: -a, scale: 1.05 + (i === 2 ? 0.1 : 0) })));
      return { grp, roots };
    };
    const mother = plantAt(-1.8);
    const berry = scene.add(F.path((ctx) => {
      ell(ctx, 0, 0, 0.26, 0.32, '#d8283a', { rim: 'rgba(255,152,144,0.5)', rimW: 0.05 });
      ctx.fillStyle = '#ffe070';
      [[-0.1, 0.1], [0.08, 0.14], [0, -0.04], [-0.12, -0.12], [0.1, -0.1], [0, -0.2]].forEach(([x, y]) => { ctx.beginPath(); ctx.arc(x, y, 0.02, 0, TAU); ctx.fill(); });
      ctx.fillStyle = '#5fb54a';
      [-0.5, 0, 0.5].forEach((a) => { ctx.save(); ctx.translate(0, 0.3); ctx.rotate(Math.PI / 2 + a); ctx.scale(0.2, 0.2); leafShape(ctx, 0.3); ctx.fill(); ctx.restore(); });
    }, { pos: [-2.4, -0.62, 0], rot: 0.3 }));
    const runner = scene.add(tube(spline([[-1.8, -0.75], [-0.9, -0.1], [0.2, -0.15], [1.2, -0.6], [1.8, -0.85]]), 0.09, 0.09, '#79b84e', { g: 0 }));
    const child = plantAt(1.8);
    glints(scene, 181, '#ffe8c8');
    scene.label('Mutterpflanze', [-1.8, 0.3, 0]);
    scene.label('Erdbeere', [-2.4, -0.45, 0]);
    const r = scene.label('Ausläufer', [-0.35, -0.12, 0]);
    const c = scene.label('Neue Pflanze', [1.8, 0.3, 0]);
    return (t) => {
      mother.roots.forEach((x) => { x.g = 1; });
      const g = sm(0.8, 5, t);
      runner.g = g;
      const grow = sm(4.8, 8, t);
      child.grp.visible = grow > 0.02;
      child.grp.scale = Math.max(0.01, grow * 0.85);
      child.roots.forEach((x) => { x.g = sm(6, 9, t); });
      r.visible = g > 0.6;
      c.visible = grow > 0.6;
    };
  }

  WW.addLesson({
    section: 'biologie',
    topic: 'pflanzen',
    id: 'vermehren',
    flat: true,
    title: 'Vermehren',
    summary: 'Blüten, Bienen und Samen',
    view: { radius: 1.8 },
    art: (scene) => {
      const b = scene.add(bee3({ scale: 1.9, rot: [0.25, -0.5, 0.15] }));
      scene.add(bubbles({ count: 24, inner: 2.2, outer: 4.5, size: 0.2, color: '#ffe08a', seed: 199 }));
      return (t) => { b.set(t); b.pos = [0, Math.sin(t * 3) * 0.08, 0]; };
    },
    steps: [
      {
        title: 'Die Blüte',
        text: '<p>In der Blüte stecken die Teile, mit denen eine Pflanze Samen macht.</p><p>An den <b>Staubblättern</b> sitzt gelber Blütenstaub, der <b>Pollen</b>. In der Mitte steht der <b>Stempel</b>. Unten in seinem <b>Fruchtknoten</b> wartet eine winzige <b>Eizelle</b>.</p>',
        fact: 'Die bunten Blütenblätter und der Duft sind wie ein Werbeschild: Sie locken Tiere an.',
        scene: bluete, view: { radius: 2.6, target: [0, -0.1] }, still: 9,
      },
      {
        title: 'Besuch von der Biene',
        text: '<p>Die <b>Biene</b> sucht süßen <b>Nektar</b>.</p><p>Beim Trinken bleibt <b>Pollen</b> an ihrem haarigen Körper hängen.</p>',
        fact: 'Auch Hummeln, Schmetterlinge, Käfer und in manchen Ländern Vögel und Fledermäuse helfen den Blüten.',
        scene: besuch, view: { radius: 2.6, target: [0, 0.1] }, still: 10,
      },
      {
        title: 'Bestäubung',
        text: '<p>Die Biene fliegt zur nächsten Blüte derselben Art.</p><p>Dort bleibt etwas Pollen auf der klebrigen <b>Narbe</b> hängen, oben auf dem Stempel. Das heißt <b>Bestäubung</b>.</p>',
        fact: 'Bei Gräsern und vielen Bäumen übernimmt der Wind das Bestäuben.',
        scene: bestaeubung, view: { radius: 2.8, target: [0, 0.05] }, still: 9,
      },
      {
        title: 'Befruchtung',
        text: '<p>Aus dem Pollenkorn wächst ein feiner <b>Schlauch</b> durch den Stempel nach unten.</p><p>Etwas aus dem Pollenkorn wandert hindurch und verschmilzt mit der <b>Eizelle</b>. Das ist die <b>Befruchtung</b>. Jetzt kann ein Samen entstehen.</p>',
        fact: 'Hier ist alles riesig vergrößert. Ein Pollenkorn ist so klein wie ein Staubkorn.',
        scene: befruchtung, view: { radius: 3.1, target: [0, 0.5] }, still: 9,
      },
      {
        title: 'Aus der Blüte wird eine Frucht',
        text: '<p>Die Blütenblätter fallen ab. Der <b>Fruchtknoten</b> wird immer größer und wird zur <b>Frucht</b>, zum Beispiel zu einer Kirsche.</p><p>Innen, im harten Kern, liegt der <b>Samen</b>.</p>',
        fact: 'Ohne Bestäubung gäbe es viel weniger Obst. Deshalb sind Bienen so wichtig.',
        scene: frucht, view: { radius: 2.5, target: [0, 0.1] }, still: 11,
      },
      {
        title: 'Samen gehen auf Reisen',
        text: '<p>Neue Pflanzen brauchen Platz. Darum reisen die Samen fort.</p><p>Die Samen der <b>Pusteblume</b> fliegen mit kleinen Schirmen. Kirschkerne tragen <b>Vögel</b> weiter. Kletten bleiben im <b>Fell</b> von Tieren hängen.</p>',
        fact: 'Die Kokosnuss kann wochenlang über das Meer schwimmen und an einem fernen Strand keimen.',
        scene: reisen, view: { radius: 2.8, target: [0.5, 0.1] }, still: 10,
      },
      {
        title: 'Es geht auch ohne Samen',
        text: '<p>Manche Pflanzen bekommen Nachwuchs auch ohne Blüte und Samen.</p><p>Die Erdbeere schickt lange <b>Ausläufer</b> aus. Wo sie den Boden berühren, wachsen Wurzeln und eine neue Pflanze.</p>',
        fact: 'Aus einer Kartoffelknolle wächst eine neue Kartoffelpflanze. Die kleinen „Augen“ treiben aus.',
        scene: ausleger, view: { radius: 3.0, target: [0, -0.4] }, still: 10,
      },
    ],
  });
})(window.WW);
