/* Unterthema: Physik › Kräfte › Magnete */
(function (WW) {
  'use strict';
  const { models, kit, cloud, node, mat, geo, smooth, mix, clamp, random } = WW;
  const { skin, solid, once } = models;
  const { ball, box, lathe, tube, rod, arrow, decor } = kit;

  const NORTH = '#d03a32';
  const SOUTH = '#2f9450';
  const STEEL = '#b4c2ce';

  /* ---------- Modelle (nur für die Kachel in 3D) ---------- */
  /* Hufeisenmagnet, Öffnung nach unten, Enden bei y = -0.68 */
  function horseshoe(parent, pos, scale = 1) {
    const g = parent.add(node({ pos, scale }));
    for (const s of [-1, 1]) {
      const arc = Array.from({ length: 9 }, (_, i) => {
        const a = Math.PI / 2 - s * (i / 8) * (Math.PI / 2);
        return [Math.cos(a) * 0.45, Math.sin(a) * 0.45, 0];
      });
      tube(g, [...arc, [s * 0.45, -0.2, 0], [s * 0.45, -0.45, 0]], 0.16, s < 0 ? NORTH : SOUTH);
      rod(g, [s * 0.45, -0.45, 0], [s * 0.45, -0.68, 0], 0.16, STEEL);
    }
    return g;
  }

  /* Büroklammer */
  function clip(parent, scale = 1) {
    const g = parent.add(node({ scale }));
    tube(g, [[0.1, 0.12, 0], [0.1, -0.2, 0], [0, -0.28, 0], [-0.1, -0.2, 0], [-0.1, 0.24, 0], [0.02, 0.34, 0], [0.16, 0.24, 0], [0.16, -0.26, 0]], 0.028, '#c4d4e0');
    return g;
  }

  /* ================= 2D-Bühne (WW.flat) ================= */
  const F = WW.flat;
  const TAU = Math.PI * 2;
  const lerp2 = (a, b, f) => [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
  const at = (pts, f) => {
    const x = clamp(f, 0, 1) * (pts.length - 1), i = Math.min(pts.length - 2, Math.floor(x));
    return lerp2(pts[i], pts[i + 1], x - i);
  };
  const sparkle = (scene, seed) => scene.add(F.sparkles({ seed, spread: [3.6, 3], size: 0.13 }));
  function rr(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }
  function vshine(ctx, col, y0, y1, f = 0.3) {
    const g = ctx.createLinearGradient(0, y1, 0, y0);
    g.addColorStop(0, F.shade(col, f)); g.addColorStop(0.5, col); g.addColorStop(1, F.shade(col, -f));
    ctx.fillStyle = g;
  }

  /* Buchstabe N oder S aus Strichen, Mitte (x, y), Größe s */
  function fletter(ctx, which, x, y, s) {
    const lines = which === 'N'
      ? [[-0.6, -1], [-0.6, 1], [0.6, -1], [0.6, 1]]
      : [[0.6, 0.65], [0.3, 1], [-0.3, 1], [-0.6, 0.6], [-0.35, 0.15], [0.35, -0.15], [0.6, -0.6], [0.3, -1], [-0.3, -1], [-0.6, -0.65]];
    ctx.strokeStyle = '#fff6e0'; ctx.lineWidth = s * 0.34; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.beginPath();
    lines.forEach((p, i) => (i ? ctx.lineTo(x + p[0] * s, y + p[1] * s) : ctx.moveTo(x + p[0] * s, y + p[1] * s)));
    ctx.stroke();
  }

  /* Stabmagnet entlang x. north = +1: Nordpol rechts, -1: links */
  function fbar(scene, pos, { length = 2.2, height = 0.55, north = 1, letters = true } = {}) {
    const hl = length / 2, hh = height / 2;
    return scene.add(F.path((ctx) => {
      ctx.save();
      rr(ctx, -hl, -hh, length, height, 0.06); ctx.clip();
      for (const s of [-1, 1]) {
        vshine(ctx, s === north ? NORTH : SOUTH, -hh, hh, 0.3);
        ctx.fillRect(s < 0 ? -hl : 0, -hh, hl, height);
      }
      ctx.restore();
      if (letters) for (const s of [-1, 1]) fletter(ctx, s === north ? 'N' : 'S', s * length * 0.3, 0, height * 0.28);
    }, { pos, order: 1 }));
  }

  /* Hufeisenmagnet, Öffnung nach unten, Enden bei y = -0.68 */
  function fhorse(scene, pos, scale = 1) {
    return scene.add(F.path((ctx) => {
      ctx.lineWidth = 0.32; ctx.lineCap = 'butt';
      for (const s of [-1, 1]) {
        ctx.strokeStyle = s < 0 ? NORTH : SOUTH;
        ctx.beginPath(); ctx.arc(0, 0, 0.45, Math.PI / 2, s < 0 ? Math.PI : 0, s > 0);
        ctx.lineTo(s * 0.45, -0.46); ctx.stroke();
        ctx.strokeStyle = STEEL;
        ctx.beginPath(); ctx.moveTo(s * 0.45, -0.45); ctx.lineTo(s * 0.45, -0.68); ctx.stroke();
      }
    }, { pos, scale, order: 2 }));
  }

  /* Büroklammer (Mitte bei 0), pos/rot/scale am Knoten */
  function fclip(scene, scale = 1) {
    const pts = [[0.1, 0.12], [0.1, -0.2], [0, -0.28], [-0.1, -0.2], [-0.1, 0.24], [0.02, 0.34], [0.16, 0.24], [0.16, -0.26]];
    return scene.add(F.poly(pts, { stroke: '#c4d4e0', w: 0.045, scale, order: 1.5 }));
  }

  function fmark(scene, ok, pos, size = 0.2) {
    const g = scene.add(F.group({ pos, order: 3 }));
    const c = ok ? '#4fd870' : '#f0483c', w = Math.max(0.09, size * 0.5);
    if (ok) {
      g.add(F.line([-size, 0], [-size * 0.3, -size * 0.7], { color: c, w, glow: 0.5 }));
      g.add(F.line([-size * 0.3, -size * 0.7], [size, size * 0.7], { color: c, w, glow: 0.5 }));
    } else {
      g.add(F.line([-size, -size], [size, size], { color: c, w, glow: 0.5 }));
      g.add(F.line([-size, size], [size, -size], { color: c, w, glow: 0.5 }));
    }
    return g;
  }

  /* ---------- 1. Was zieht ein Magnet an? ---------- */
  function anziehen(scene) {
    sparkle(scene, 41);
    /* h = halbe Höhe des Gegenstands */
    const things = [
      { name: 'Eisen', yes: true, at: [-1.85, 0.15], h: 0.14, make: (g) => {
        g.add(F.line([-0.45, 0], [0.35, 0], { color: '#8a9aaa', w: 0.14 }));
        g.add(F.rect({ pos: [-0.5, 0], w: 0.09, h: 0.34, color: '#a4b4c4', radius: 0.03 }));
        g.add(F.poly([[0.34, 0.07], [0.52, 0], [0.34, -0.07]], { fill: '#8a9aaa' }));
      } },
      { name: 'Holz', yes: false, at: [0, 0.15], h: 0.25, make: (g) => {
        g.add(F.rect({ w: 0.75, h: 0.5, color: '#a8733c', radius: 0.06, shine: 0.15 }));
        for (const y of [-0.12, 0.08]) g.add(F.line([-0.3, y], [0.3, y + 0.04], { color: '#6e4522', w: 0.025 }));
      } },
      { name: 'Plastik', yes: false, at: [1.85, 0.15], h: 0.23, make: (g) => {
        g.add(F.rect({ pos: [0, -0.07], w: 0.75, h: 0.28, color: '#8a50c0', radius: 0.05, shine: 0.2 }));
        for (const x of [-0.19, 0.19]) g.add(F.rect({ pos: [x, 0.14], w: 0.26, h: 0.14, color: '#a066d8', radius: 0.05 }));
      } },
      { name: 'Nickel', yes: true, at: [-1.85, -1.65], h: 0.15, make: (g) => {
        g.add(F.path((ctx) => { vshine(ctx, '#aeb092', -0.15, 0.15, 0.25); ctx.beginPath(); ctx.ellipse(0, 0, 0.38, 0.15, 0, 0, TAU); ctx.fill(); }));
      } },
      { name: 'Kupfer', yes: false, at: [0, -1.65], h: 0.22, make: (g) => {
        g.add(F.poly(Array.from({ length: 41 }, (_, i) => [-0.42 + i * 0.021, Math.sin(i * 0.95) * 0.17]), { stroke: '#d8703a', w: 0.09 }));
      } },
      { name: 'Aluminium', yes: false, at: [1.85, -1.65], h: 0.32, make: (g) => {
        g.add(F.rect({ w: 0.56, h: 0.62, color: '#a8b8c4', radius: 0.09, shine: 0.25 }));
        g.add(F.rect({ pos: [0, 0.24], w: 0.46, h: 0.06, color: '#cfdbe4', radius: 0.03 }));
      } },
    ].map((it) => {
      const g = scene.add(F.group({ pos: it.at, order: 1 }));
      it.make(g);
      scene.add(F.rect({ pos: [it.at[0], it.at[1] - it.h - 0.07], w: 1.15, h: 0.08, color: '#3a5a7a', radius: 0.03, order: 0.5 }));
      scene.label(it.name, [it.at[0], it.at[1] - it.h - 0.56, 0.3]);
      const mk = fmark(scene, it.yes, [it.at[0] + 0.72, it.at[1] + 0.12], 0.17);
      mk.visible = false;
      return { ...it, g, mk };
    });
    const m = fhorse(scene, [-1.85, 1.5], 0.85);
    const result = scene.label('Haftet!', m, [0.75, 0.1, 0]);
    const park = (it) => [it.at[0], it.at[1] + 1.35];
    return (t) => {
      const k = Math.min(5, Math.floor(t / 3)), s = t - k * 3;
      const it = things[k], prev = things[Math.max(0, k - 1)];
      /* hinfahren, absenken, hochheben, wieder absetzen */
      const go = smooth(0, 0.7, s);
      const from = park(prev), to = park(it);
      const x = mix(from[0], to[0], go);
      const dip = smooth(0.7, 1.2, s) * (1 - smooth(1.45, 1.9, s)) + smooth(2.3, 2.65, s) * (1 - smooth(2.7, 3, s));
      const y = mix(from[1], to[1], go) + Math.sin(go * Math.PI) * 0.15 - dip * 0.42;
      const away = smooth(18, 19, t);
      m.pos = [mix(x, 0, away), mix(y, 2.05, away), 0];
      things.forEach((o, i) => {
        o.g.pos = [o.at[0], o.at[1], 0];
        const sh = i < k ? 1 : i === k ? smooth(1.4, 1.8, s) : 0;
        o.mk.visible = sh > 0.01;
        o.mk.setScale(Math.max(0.01, sh));
      });
      if (it.yes) {
        /* springt an die Magnetenden und wandert mit */
        const grab = smooth(1.0, 1.2, s) * (1 - smooth(2.5, 2.65, s));
        it.g.pos = [it.at[0], mix(it.at[1], y - 0.58 - it.h, grab), 0];
      }
      result.visible = s > 1.4 && s < 2.35 && t < 17.5;
      result.setText(it.yes ? 'Haftet!' : 'Nichts passiert');
    };
  }

  /* ---------- 2. Nordpol und Südpol ---------- */
  function pole(scene) {
    sparkle(scene, 42);
    const m = fbar(scene, [0, 0.35], { length: 3.4, height: 0.75 });
    const r = random(52);
    const clips = Array.from({ length: 16 }, (_, i) => {
      const side = i % 2 ? 1 : -1;
      const k = Math.floor(i / 2);
      const below = k < 6;
      const x = side * (1.7 - (k % 4) * 0.22 + (k > 3 ? 0.08 : 0));
      const end = below ? [x, -0.28 - (k > 3 ? 0.44 : 0)] : [side * 1.98, 0.55 - (k - 6) * 0.42];
      const start = [(r() - 0.5) * 4.4, -1.8 - r() * 0.2];
      const g = fclip(scene, 1.15);
      r();
      return { g, start, end, turn: (r() - 0.5) * 4, tilt: below ? (r() - 0.5) * 0.35 : side * 1.35, delay: 0.8 + r() * 1.6 };
    });
    /* zwei Klammern bleiben unter der Mitte liegen */
    [-0.25, 0.35].forEach((x) => { const g = fclip(scene, 1.15); g.pos = [x, -1.9, 0]; g.rot = 1.4 + x * 0.4; });
    scene.add(F.rect({ pos: [0, -2.15], w: 5.0, h: 0.12, color: '#3a5a7a', radius: 0.05, order: 0 }));
    scene.label('Südpol', m, [-1.2, 0.45, 0.2]);
    scene.label('Nordpol', m, [1.2, 0.45, 0.2]);
    const weak = scene.label('Mitte: kaum Kraft', [0, -1.7, 0.4]);
    return (t) => {
      clips.forEach((c) => {
        const up = smooth(c.delay, c.delay + 0.7, t);
        const p = up * up;
        c.g.pos = [mix(c.start[0], c.end[0], p), mix(c.start[1], c.end[1], p), 0];
        c.g.rot = mix(c.turn, c.tilt, up);
      });
      weak.visible = t > 3.5;
    };
  }

  /* ---------- 3. Anziehen und abstoßen ---------- */
  function paare(scene) {
    sparkle(scene, 43);
    /* oben: Nordpol (links) trifft Südpol (rechts) */
    const top = [fbar(scene, [-1.7, 1.05], { length: 1.7, height: 0.5, north: 1 }), fbar(scene, [1.7, 1.05], { length: 1.7, height: 0.5, north: 1 })];
    /* unten: zwei Nordpole stehen sich gegenüber */
    const bottom = [fbar(scene, [-1.5, -1.15], { length: 1.7, height: 0.5, north: 1 }), fbar(scene, [1.5, -1.15], { length: 1.7, height: 0.5, north: -1 })];
    const pull = [-1, 1].map(() => scene.add(F.arrow([0, 0], [1, 0], { color: '#7ae890', w: 0.08, head: 0.3, glow: 0.4, order: 2 })));
    const push = [-1, 1].map(() => scene.add(F.arrow([0, 0], [1, 0], { color: '#ffa050', w: 0.08, head: 0.3, glow: 0.4, order: 2 })));
    const snap = scene.add(F.cloud(1, { order: 3 }));
    const field = scene.add(F.cloud(5, { order: 3 }));
    const a = scene.label('N und S ziehen sich an', [0, 0.1, 0.3]);
    const b = scene.label('N und N stoßen sich ab', [0, -2.15, 0.3]);
    return (t) => {
      const join = Math.pow(clamp((t - 1) / 2.2, 0, 1), 2.5);
      const x = mix(1.7, 0.86, join);
      top[0].pos = [-x, 1.05, 0];
      top[1].pos = [x, 1.05, 0];
      /* unten erst zusammenschieben, dann schnellen sie auseinander */
      const near = smooth(2.2, 3.8, t);
      const apart = (1 - Math.pow(1 - clamp((t - 3.8) / 1.8, 0, 1), 2.5));
      const y = mix(mix(1.5, 1.0, near), 1.72, apart);
      bottom[0].pos = [-y, -1.15, 0];
      bottom[1].pos = [y, -1.15, 0];
      pull.forEach((p, i) => {
        const s = i ? 1 : -1;
        p.set([s * (x + 0.55), 1.7], [s * (x - 0.3), 1.7]);
        p.visible = t > 1 && t < 3.2;
      });
      push.forEach((p, i) => {
        const s = i ? 1 : -1;
        p.set([s * (y - 0.6), -0.6], [s * (y + 0.3), -0.6]);
        p.visible = t > 3;
      });
      snap.set(0, [0, 1.05], 1.4, '#d8ffd0', smooth(3.1, 3.25, t) * (1 - smooth(3.3, 4, t)) * 0.7);
      for (let i = 0; i < 5; i++) field.set(i, [Math.sin(t * 6 + i) * 0.04, -1.45 + i * 0.15], 0.45, '#ffa050', 0.45 * near * (1 - apart));
      a.visible = t > 3;
      b.visible = t > 4.5;
    };
  }

  /* ---------- 4. Das Magnetfeld ---------- */
  /* Richtung des Feldes zweier Pole: Nordpol bei x = 0.8, Südpol bei x = -0.8 */
  function fieldAt(x, y) {
    let bx = 0, by = 0;
    for (const s of [-1, 1]) {
      const dx = x - s * 0.8, d = Math.pow(dx * dx + y * y + 0.02, 1.5);
      bx += s * dx / d; by += s * y / d;
    }
    const l = Math.hypot(bx, by) || 1;
    return [bx / l, by / l];
  }
  /* Feldlinie, die am Nordpol beginnt */
  function fieldLine(angle) {
    let p = [0.8 + Math.cos(angle) * 0.25, Math.sin(angle) * 0.25];
    const out = [[p[0], p[1]]];
    for (let i = 1; i <= 1500; i++) {
      const b = fieldAt(p[0], p[1]);
      const m = fieldAt(p[0] + b[0] * 0.02, p[1] + b[1] * 0.02);
      p = [p[0] + m[0] * 0.04, p[1] + m[1] * 0.04];
      const done = Math.hypot(p[0] + 0.8, p[1]) < 0.25 || Math.abs(p[0]) > 6 || Math.abs(p[1]) > 6;
      if (i % 5 === 0 || done) out.push([p[0], p[1]]);
      if (done) break;
    }
    return out;
  }

  function magnetfeld(scene) {
    sparkle(scene, 44);
    const lines = [];
    for (const deg of [66, 85, 105, 128, 155]) {
      for (const s of [-1, 1]) {
        const pts = fieldLine(s * deg * Math.PI / 180);
        const g = scene.add(F.poly(pts, { stroke: '#6fc8f0', w: 0.035, glow: 0.3, order: 0.6 }));
        g.visible = false;
        lines.push({ g, pts });
      }
    }
    const r = random(53);
    const filings = [];
    for (let ix = 0; ix < 15; ix++) {
      for (let iy = 0; iy < 11; iy++) {
        const x = -2.45 + ix * 0.35 + (r() - 0.5) * 0.17, y = -1.8 + iy * 0.36 + (r() - 0.5) * 0.17;
        if (Math.abs(x) < 1.2 && Math.abs(y) < 0.42) continue;
        const b = fieldAt(x, y);
        filings.push({ x, y, a: Math.atan2(b[1], b[0]), start: r() * Math.PI * 2, delay: r() * 0.8, seg: [0, 0, 0, 0] });
      }
    }
    scene.add(F.path((ctx) => {
      ctx.strokeStyle = '#b4c2ce'; ctx.lineWidth = 0.05; ctx.lineCap = 'round';
      ctx.beginPath();
      for (const f of filings) { ctx.moveTo(f.seg[0], f.seg[1]); ctx.lineTo(f.seg[2], f.seg[3]); }
      ctx.stroke();
    }, { order: 0.5 }));
    fbar(scene, [0, 0], { length: 2.1, height: 0.5 });
    const dots = scene.add(F.cloud(lines.length, { order: 0.7 }));
    const l1 = scene.label('Eisenspäne', [-1.7, 1.5, 0]);
    const l2 = scene.label('Feldlinien', [0, -1.35, 0]);
    return (t) => {
      filings.forEach((f) => {
        const k = smooth(1.2 + f.delay, 3 + f.delay, t);
        /* Späne haben keine Spitze: nur bis zu einer halben Drehung */
        let d = f.a - f.start;
        d = Math.atan2(Math.sin(d * 2), Math.cos(d * 2)) / 2;
        const a = f.start + d * k, c = Math.cos(a) * 0.12, s = Math.sin(a) * 0.12;
        const hop = Math.sin(clamp((t - 1.2 - f.delay) / 1.8, 0, 1) * Math.PI * 4) * 0.02;
        f.seg = [f.x - c, f.y - s + hop, f.x + c, f.y + s + hop];
      });
      const show = smooth(4.5, 6, t);
      lines.forEach(({ g, pts }, i) => {
        g.alpha = show * 0.8;
        g.visible = show > 0.02;
        const f = (t * 0.22 + i * 0.17) % 1;
        dots.set(i, at(pts, f), 0.26, '#a8ecff', show * Math.sin(f * Math.PI));
      });
      l1.visible = t > 3.5;
      l2.visible = show > 0.7;
    };
  }

  /* ---------- 5. Die Erde ist ein Magnet ---------- */
  function erdmagnet(scene) {
    sparkle(scene, 45);
    const ex = -0.7, R = 1.15, tilt = 0.19;
    const turned = (x, y) => [ex + x * Math.cos(tilt) - y * Math.sin(tilt), x * Math.sin(tilt) + y * Math.cos(tilt)];
    scene.add(F.path((ctx) => {
      ctx.save();
      ctx.beginPath(); ctx.arc(0, 0, R, 0, TAU); ctx.clip();
      const g = ctx.createRadialGradient(-0.35, 0.4, 0.1, 0, 0, R);
      g.addColorStop(0, 'rgba(95,164,220,0.55)'); g.addColorStop(1, 'rgba(47,120,184,0.3)');
      ctx.fillStyle = g; ctx.fillRect(-R, -R, 2 * R, 2 * R);
      ctx.fillStyle = 'rgba(95,164,92,0.4)';
      [[-0.45, 0.45, 0.4, 0.28, 0.4], [0.45, -0.1, 0.34, 0.5, -0.3], [-0.2, -0.65, 0.4, 0.22, 0.2]].forEach(([x, y, a, b, rot]) => {
        ctx.beginPath(); ctx.ellipse(x, y, a, b, rot, 0, TAU); ctx.fill();
      });
      ctx.restore();
      ctx.strokeStyle = 'rgba(106,184,240,0.75)'; ctx.lineWidth = 0.05; ctx.shadowColor = '#6ab8f0'; ctx.shadowBlur = ctx.k * 0.1;
      ctx.beginPath(); ctx.arc(0, 0, R, 0, TAU); ctx.stroke();
    }, { pos: [ex, 0], order: 0.5 }));
    /* gedachter Magnet im Inneren: sein Südpol zeigt nach Norden */
    const inner = scene.add(F.group({ pos: [ex, 0], rot: tilt, order: 0.8 }));
    inner.add(F.rect({ pos: [0, 0.3], w: 0.28, h: 0.62, color: SOUTH, radius: 0.04, shine: 0.3 }));
    inner.add(F.rect({ pos: [0, -0.3], w: 0.28, h: 0.62, color: NORTH, radius: 0.04, shine: 0.3 }));
    inner.add(F.path((ctx) => { fletter(ctx, 'S', 0, 0.3, 0.09); fletter(ctx, 'N', 0, -0.3, 0.09); }));
    /* Erdachse oben und unten */
    for (const s of [-1, 1]) scene.add(F.line([ex, s * R], [ex, s * (R + 0.25)], { color: '#fff0c8', w: 0.05, order: 0.6 }));
    const lines = [];
    for (const L of [1.6, 2.0]) {
      for (const s of [-1, 1]) {
        const from = Math.asin(Math.sqrt(0.7 / L));
        const pts = Array.from({ length: 31 }, (_, i) => {
          const th = Math.PI - from - (i / 30) * (Math.PI - 2 * from);
          const r = L * Math.pow(Math.sin(th), 2);
          return turned(s * r * Math.sin(th) * 0.92, r * Math.cos(th) * 1.5);
        });
        scene.add(F.poly(pts, { stroke: '#6fc8f0', w: 0.035, glow: 0.3, order: 0.7 }));
        lines.push(pts);
      }
    }
    const dots = scene.add(F.cloud(lines.length * 2, { order: 0.9 }));
    /* Kompass */
    const cx = 1.9, cy = -0.55;
    scene.add(F.path((ctx) => {
      ctx.fillStyle = '#2c4660'; ctx.beginPath(); ctx.arc(0, 0, 0.78, 0, TAU); ctx.fill();
      ctx.strokeStyle = '#c8944c'; ctx.lineWidth = 0.12; ctx.stroke();
      ctx.strokeStyle = '#e8f0f8'; ctx.lineWidth = 0.035; ctx.lineCap = 'round'; ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const a = i * Math.PI / 4;
        ctx.moveTo(Math.sin(a) * 0.56, Math.cos(a) * 0.56); ctx.lineTo(Math.sin(a) * 0.67, Math.cos(a) * 0.67);
      }
      ctx.stroke();
    }, { pos: [cx, cy], order: 0.5 }));
    const needle = scene.add(F.group({ pos: [cx, cy], order: 1 }));
    needle.add(F.poly([[-0.12, 0], [0.12, 0], [0, 0.56]], { fill: NORTH }));
    needle.add(F.poly([[-0.12, 0], [0.12, 0], [0, -0.56]], { fill: '#c4d0dc' }));
    needle.add(F.disc({ r: 0.07, color: '#ffd27a', glow: 0.1 }));
    scene.label('Norden', [ex, R + 0.28, 0]);
    scene.label('Süden', [ex, -R - 0.75, 0]);
    scene.label('Kompass', [cx, cy - 1.35, 0]);
    const n = scene.label('Zeigt nach Norden', [cx, cy + 0.9, 0.2]);
    return (t) => {
      /* Nadel wird angestoßen und pendelt sich ein */
      const s = Math.max(0, t - 1);
      needle.rot = t < 1 ? 2.3 * smooth(0, 1, t) : 2.3 * Math.exp(-s * 0.75) * Math.cos(s * 4.2);
      lines.forEach((pts, i) => {
        for (let k = 0; k < 2; k++) {
          const f = (t * 0.16 + k * 0.5 + i * 0.13) % 1;
          dots.set(i * 2 + k, at(pts, f), 0.24, '#a8ecff', Math.sin(f * Math.PI) * 0.8);
        }
      });
      n.visible = t > 5;
    };
  }

  /* ---------- 6. Vorsicht ---------- */
  function vorsicht(scene) {
    sparkle(scene, 46);
    /* zwei Darmschlingen, jede mit einer kleinen Magnetkugel */
    const loops = [-1, 1].map((s) => {
      const pts = [[s * 1.7, 1.0], [s * 0.9, 0.65], [s * 0.52, -0.2], [s * 0.9, -1.05], [s * 1.7, -1.4]];
      const g = scene.add(F.group({ order: 0.4 }));
      g.add(F.poly(pts, { stroke: '#d87880', w: 0.92, smooth: true, alpha: 0.75 }));
      g.add(F.poly(pts, { stroke: '#f0a6a0', w: 0.5, smooth: true, alpha: 0.35 }));
      return g;
    });
    const beads = [-1, 1].map((s) => {
      const g = scene.add(F.group({ order: 1 }));
      g.add(F.disc({ r: 0.27, color: '#8e9cac', glow: 0.1 }));
      g.add(F.path((ctx) => fletter(ctx, s < 0 ? 'N' : 'S', 0, 0, 0.12)));
      return g;
    });
    const hurt = scene.add(F.cloud(1, { order: 0.9 }));
    const pulls = [-1, 1].map(() => scene.add(F.arrow([0, 0], [1, 0], { color: '#ffb050', w: 0.07, head: 0.28, glow: 0.4, order: 2 })));
    /* Warndreieck */
    const warn = scene.add(F.group({ pos: [0, 1.5], order: 3 }));
    warn.add(F.poly([[0, 0.55], [-0.58, -0.4], [0.58, -0.4]], { fill: 'rgba(255,200,48,0.18)', stroke: '#ffc830', w: 0.15, glow: 0.4 }));
    warn.add(F.line([0, 0.22], [0, -0.08], { color: '#ffc830', w: 0.14 }));
    warn.add(F.disc({ pos: [0, -0.24], r: 0.075, color: '#ffc830', glow: 0, flat: true }));
    scene.label('Darm im Bauch', [-1.45, -1.55, 0.3]);
    const b = scene.label('Darm wird gequetscht!', [0, -1.2, 0.6]);
    scene.label('Nie in den Mund!', [0, -2.4, 0.3]);
    return (t) => {
      const k = Math.pow(clamp((t - 1.5) / 2.3, 0, 1), 2);
      loops.forEach((g, i) => { g.pos = [(i ? -1 : 1) * 0.22 * k, 0, 0]; });
      beads.forEach((g, i) => { g.pos = [(i ? 1 : -1) * mix(0.68, 0.27, k), -0.2, 0]; });
      hurt.set(0, [0, -0.2], 1.7 + 0.15 * Math.sin(t * 5), '#ff3a28', smooth(0.85, 1, k) * 0.55);
      pulls.forEach((p, i) => {
        const s = i ? 1 : -1;
        p.set([s * 1.15, 0.35], [s * 0.35, 0.35]);
        p.visible = k > 0.03 && k < 0.95;
      });
      warn.setScale(1 + 0.08 * Math.sin(t * 3.5));
      b.visible = t > 3.8;
    };
  }

  WW.addLesson({
    section: 'physik',
    topic: 'kraefte',
    id: 'magnete',
    title: 'Magnete',
    summary: 'Unsichtbare Kräfte, die ziehen und drücken',
    flat: true,
    view: { radius: 1.75 },
    art: (scene) => {
      const g = scene.add(node());
      horseshoe(g, [0, 0.45, 0], 1.45);
      const clips = [[-0.75, -0.8, 0.2], [-0.55, -1.15, -0.3], [0.65, -0.78, 0.1], [0.78, -1.2, 0.5]].map(([x, y, a]) => {
        const c = clip(g, 0.95);
        c.pos = [x, y, 0.15];
        c.rot = [0, 0, a];
        return { c, a };
      });
      return (t) => {
        clips.forEach(({ c, a }, i) => { c.rot[2] = a + Math.sin(t * 1.5 + i * 2) * 0.2; });
        g.rot[1] = Math.sin(t * 0.35) * 0.45;
      };
    },
    steps: [
      {
        title: 'Was zieht ein Magnet an?',
        text: '<p>Ein <b>Magnet</b> zieht <b>Eisen</b> an. Auch <b>Nickel</b> bleibt an ihm hängen.</p><p>Holz, Plastik, <b>Kupfer</b> und <b>Aluminium</b> zieht er nicht an. Also nicht jedes Metall!</p>',
        fact: 'Auch das Metall Kobalt wird angezogen. Probier mal 1-, 2- und 5-Cent-Münzen: Sie haften, denn unter dem Kupfer steckt Stahl, also vor allem Eisen.',
        scene: anziehen, view: { radius: 2.85, target: [0, -0.15] }, still: 19,
      },
      {
        title: 'Nordpol und Südpol',
        text: '<p>Jeder Magnet hat zwei <b>Pole</b>: den <b>Nordpol</b> und den <b>Südpol</b>.</p><p>An den Polen ist die Kraft am stärksten. Darum hängen dort die meisten Büroklammern.</p><p>Oft ist der Nordpol rot und der Südpol grün.</p>',
        fact: 'Zerbrichst du einen Magneten, hat jedes Stück wieder einen Nordpol und einen Südpol.',
        scene: pole, view: { radius: 2.75, target: [0, -0.4] }, still: 6,
      },
      {
        title: 'Anziehen und abstoßen',
        text: '<p>Zwei <b>verschiedene</b> Pole <b>ziehen sich an</b>: Nord und Süd.</p><p>Zwei <b>gleiche</b> Pole <b>stoßen sich ab</b>: Nord und Nord oder Süd und Süd.</p>',
        fact: 'Manche Züge schweben mit starken Magneten über ihrer Fahrbahn. Sie heißen Magnetschwebebahnen.',
        scene: paare, view: { radius: 2.85, target: [0, -0.15] }, still: 7,
      },
      {
        title: 'Das Magnetfeld',
        text: '<p>Die Kraft eines Magneten wirkt auch ein Stück um ihn herum. Diesen Bereich nennt man <b>Magnetfeld</b>.</p><p>Streust du <b>Eisenspäne</b> auf ein Blatt über dem Magneten und klopfst leicht, ordnen sie sich zu Linien.</p>',
        fact: 'Das Magnetfeld wirkt sogar durch Papier hindurch. Darum halten Magnete Zettel am Kühlschrank fest.',
        scene: magnetfeld, view: { radius: 2.8, target: [0, 0] }, still: 8,
      },
      {
        title: 'Die Erde ist ein Magnet',
        text: '<p>Die Erde wirkt wie ein <b>riesiger Magnet</b>.</p><p>Die Nadel im <b>Kompass</b> ist ein kleiner, leichter Magnet. Sie dreht sich, bis ihre rote Spitze ungefähr nach <b>Norden</b> zeigt.</p>',
        fact: 'Verschiedene Pole ziehen sich an. Darum liegt im Norden der Erde in Wahrheit ein magnetischer Südpol! Den Stab im Inneren gibt es nicht wirklich: Flüssiges Eisen tief unten erzeugt das Magnetfeld.',
        scene: erdmagnet, view: { radius: 2.9, target: [0, -0.1] }, still: 9,
      },
      {
        title: 'Vorsicht, kleine Magnete!',
        text: '<p>Kleine Magnete darfst du <b>niemals verschlucken</b>. Nimm sie nie in den Mund.</p><p>Zwei Magnete können sich im Bauch durch die Darmwände hindurch anziehen. Das verletzt den Darm <b>sehr schlimm</b>.</p>',
        fact: 'Hat doch jemand einen Magneten verschluckt: sofort einem Erwachsenen sagen und ins Krankenhaus, auch wenn nichts weh tut.',
        scene: vorsicht, view: { radius: 2.8, target: [0, -0.25] }, still: 8,
      },
    ],
  });
})(window.WW);
