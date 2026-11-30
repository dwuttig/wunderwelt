/* Unterthema: Erdkunde › Wasser auf der Erde › Der Wasserkreislauf
   Die Schritte laufen auf der 2D-Bühne (Querschnitt durch die Landschaft). Nur das Vorschaubild (art) ist 3D. */
(function (WW) {
  'use strict';
  const { models, geo, node, mat, cloud, bubbles, random, smooth, mix, clamp } = WW;
  const { once, merge } = models;
  const F = WW.flat;

  /* ---------- Landschaft im Querschnitt: links Meer, rechts Berg, dazwischen ein Fluss ---------- */
  const X0 = -2.7, X1 = 2.7, BOTTOM = -2.1, SEA = -1.05;
  const PEAK = 1.6;
  const hAt = (x, k = 1) => mix(-1.7, -0.7, smooth(-2, 0.3, x)) + 0.1 * smooth(0.3, 2.7, x) + k * 1.65 * Math.exp(-Math.pow(x - PEAK, 2) / 0.6);
  /* Oberkante des Grundwassers */
  const gwTopAt = (x, k = 1) => Math.min(hAt(x, k) - 0.22, mix(-1.14, -0.98, smooth(-0.6, 2.7, x)));

  const along = (path, f) => {
    const n = path.length - 1, s = clamp(f) * n, i = Math.min(n - 1, Math.floor(s)), u = s - i;
    return [mix(path[i][0], path[i + 1][0], u), mix(path[i][1], path[i + 1][1], u)];
  };

  /* Strömende Punkte entlang eines Weges */
  function flow(scene, path, { count = 20, size = 0.11, color = '#c8f0ff', speed = 0.15, spread = 0.05, seed = 7 } = {}) {
    const c = scene.add(F.cloud(count));
    const r = random(seed);
    const jit = Array.from({ length: count }, () => [(r() - 0.5) * 2 * spread, (r() - 0.5) * 2 * spread]);
    return (t, strength = 1) => jit.forEach((j, i) => {
      const f = (i / count + t * speed) % 1, p = along(path, f);
      c.set(i, [p[0] + j[0], p[1] + j[1]], size * 2.4, color, strength * Math.min(1, Math.sin(f * Math.PI) * 3));
    });
  }

  function landscape(scene, { groundwater = false, peak = 1 } = {}) {
    const h = (x) => hAt(x, peak);
    const st = { t: 0 };
    const surf = Array.from({ length: 109 }, (_, i) => { const x = X0 + (X1 - X0) * i / 108; return [x, h(x)]; });
    const shore = surf.find((p) => p[1] > SEA)[0];
    /* Bewuchs: Linienstücke in der Farbe der Höhe */
    const runs = [];
    for (let i = 0; i < surf.length - 1; i++) {
      const a = surf[i], b = surf[i + 1], y = (a[1] + b[1]) / 2;
      if (b[0] < shore - 0.05) continue;
      const color = y > 0.62 ? '#e4eef8' : y > 0.2 ? '#9a8c82' : '#5f9c44';
      runs.push({ a, b, color, w: y > 0.62 ? 0.12 : 0.1 });
    }
    const riverPts = surf.filter((p) => p[0] > shore - 0.05 && p[0] < 1.3);
    const trees = [-0.25, 0, 0.25, 0.5, 2.3, 2.5].filter((x) => h(x) < 0.3);
    const gwPts = Array.from({ length: 40 }, (_, i) => { const x = mix(-0.62, X1, i / 39); return [x, gwTopAt(x, peak)]; });
    const land = F.path((ctx) => {
      /* Erde */
      const g = ctx.createLinearGradient(0, 0.8, 0, BOTTOM);
      g.addColorStop(0, '#7a5a3c'); g.addColorStop(1, '#2e2018');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.moveTo(X0, BOTTOM);
      surf.forEach((p) => ctx.lineTo(p[0], p[1]));
      ctx.lineTo(X1, BOTTOM); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(255,214,170,0.22)'; ctx.lineWidth = 0.025; ctx.stroke();
      /* Grundwasser */
      if (groundwater) {
        const gw = ctx.createLinearGradient(0, -0.9, 0, BOTTOM + 0.16);
        gw.addColorStop(0, 'rgba(90,180,235,0.55)'); gw.addColorStop(1, 'rgba(40,110,190,0.8)');
        ctx.fillStyle = gw;
        ctx.beginPath(); ctx.moveTo(gwPts[0][0], BOTTOM + 0.16);
        gwPts.forEach((p) => ctx.lineTo(p[0], p[1]));
        ctx.lineTo(X1, BOTTOM + 0.16); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = 'rgba(190,232,255,0.7)'; ctx.lineWidth = 0.03; ctx.beginPath();
        gwPts.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); ctx.stroke();
      }
      /* Meer mit sanften Wellen */
      const wave = (x) => SEA + 0.025 * Math.sin(x * 6 + st.t * 2);
      const sea = ctx.createLinearGradient(0, SEA, 0, -1.7);
      sea.addColorStop(0, 'rgba(88,184,224,0.78)'); sea.addColorStop(1, 'rgba(31,106,156,0.92)');
      ctx.fillStyle = sea;
      ctx.beginPath(); ctx.moveTo(X0, h(X0));
      for (let x = X0; x <= shore; x += 0.05) ctx.lineTo(x, wave(x));
      ctx.lineTo(shore, wave(shore));
      for (let i = surf.length - 1; i >= 0; i--) if (surf[i][0] <= shore) ctx.lineTo(surf[i][0], surf[i][1]);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(210,240,255,0.7)'; ctx.lineWidth = 0.03; ctx.beginPath();
      for (let x = X0; x <= shore; x += 0.05) (x === X0 ? ctx.moveTo(x, wave(x)) : ctx.lineTo(x, wave(x)));
      ctx.stroke();
      /* Gras, Fels, Schnee */
      ctx.lineCap = 'round';
      runs.forEach((r) => { ctx.strokeStyle = r.color; ctx.lineWidth = r.w; ctx.beginPath(); ctx.moveTo(r.a[0], r.a[1] + 0.02); ctx.lineTo(r.b[0], r.b[1] + 0.02); ctx.stroke(); });
      /* Fluss: dünn am Berg, breit am Meer */
      ctx.shadowColor = '#5cb4f0'; ctx.shadowBlur = 0.12 * ctx.k;
      for (let i = 0; i < riverPts.length - 1; i++) {
        const a = riverPts[i], b = riverPts[i + 1], f = (a[0] - riverPts[0][0]) / (riverPts[riverPts.length - 1][0] - riverPts[0][0]);
        ctx.strokeStyle = '#3d9ad8'; ctx.lineWidth = mix(0.1, 0.035, f); ctx.beginPath(); ctx.moveTo(a[0], a[1] + 0.05); ctx.lineTo(b[0], b[1] + 0.05); ctx.stroke();
      }
      ctx.shadowBlur = 0;
      /* kleine Tannen */
      ctx.fillStyle = '#2f7a3c';
      trees.forEach((x, i) => {
        const y = h(x), s = 0.8 + (i % 3) * 0.2;
        ctx.beginPath(); ctx.moveTo(x - 0.1 * s, y + 0.02); ctx.lineTo(x + 0.1 * s, y + 0.02); ctx.lineTo(x, y + 0.34 * s); ctx.closePath(); ctx.fill();
      });
    }, { order: -5 });
    scene.add(land);
    scene.onUpdate((t) => { st.t = t; });
    scene.add(F.sparkles({ seed: 311, count: 14, spread: [3.6, 2.6], color: '#e8f6ff', alpha: 0.4 }));
    return { h, shore, gwTop: (x) => gwTopAt(x, peak) };
  }

  /* Wolke aus runden Ballen */
  const PUFFS = [[0, 0, 0.34], [0.34, -0.05, 0.26], [-0.34, -0.06, 0.25], [0.12, 0.17, 0.25], [-0.17, 0.11, 0.22], [0.57, -0.11, 0.16], [-0.58, -0.12, 0.15]];
  function wolke(scene, pos, scale = 1, dark = false) {
    const base = dark ? '#8493ab' : '#dbe6f2';
    return scene.add(F.path((ctx) => {
      ctx.shadowColor = F.rgba(base, 0.7); ctx.shadowBlur = 0.2 * ctx.k;
      PUFFS.forEach(([x, y, r]) => {
        const g = ctx.createRadialGradient(x - r * 0.3, y + r * 0.4, r * 0.1, x, y, r * 1.05);
        g.addColorStop(0, F.shade(base, 0.4)); g.addColorStop(0.6, base); g.addColorStop(1, F.shade(base, -0.28));
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
      });
    }, { pos, scale }));
  }

  const SUN = [-2.15, 1.75];
  function sunshine(scene) {
    const halo = scene.add(F.cloud(1));
    halo.set(0, SUN, 1.9, '#ffb030', 0.4);
    return scene.add(F.disc({ pos: SUN, r: 0.34, color: '#ffd450', glow: 0.9, flat: true }));
  }

  /* Wasserdampf steigt vom Meer auf (hier als Punkte sichtbar gemacht) */
  function vapour(scene, count = 60, seed = 321) {
    const c = scene.add(F.cloud(count));
    const r = random(seed);
    const list = Array.from({ length: count }, () => ({ x: -2.5 + r() * 1.7, p: r(), s: 0.07 + r() * 0.08 }));
    return (t, { to = [-1.5, 1.35], pull = 0.3, strength = 1 } = {}) => list.forEach((d, i) => {
      const f = (d.p + t * 0.17) % 1;
      const k = pull * f * f;
      c.set(i, [mix(d.x, to[0] + (d.x + 1.65) * 0.4, k) + Math.sin(t * 1.6 + i) * 0.06, mix(SEA + 0.05, to[1], f)],
        d.s * 2.6, '#b8e4ff', Math.min(1, Math.sin(f * Math.PI) * 2.2) * strength * 0.85);
    });
  }

  /* Regen (Striche) oder Schnee (Punkte) zwischen x0 und x1, bis zum Boden */
  function fall(scene, h, count, seed, x0, x1, from, snow = false) {
    const r = random(seed);
    const list = Array.from({ length: count }, () => ({ x: mix(x0, x1, r()), p: r() }));
    const pts = [];
    if (snow) {
      const c = scene.add(F.cloud(count));
      return (t, strength = 1) => list.forEach((d, i) => {
        const f = (d.p + t * 0.22) % 1;
        c.set(i, [d.x + Math.sin(t * 2 + i) * 0.07, mix(from, h(d.x) + 0.05, f)], 0.24, '#e8f4ff', Math.min(1, Math.sin(f * Math.PI) * 3) * strength * 0.9);
      });
    }
    scene.add(F.path((ctx) => {
      ctx.lineCap = 'round'; ctx.lineWidth = 0.035;
      pts.forEach((p) => { ctx.globalAlpha = p.a * (ctx.alpha0 === undefined ? 1 : ctx.alpha0); ctx.strokeStyle = '#7ccfff'; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x + 0.035, p.y + 0.16); ctx.stroke(); });
    }));
    return (t, strength = 1) => {
      pts.length = 0;
      list.forEach((d) => {
        const f = (d.p + t * 0.75) % 1;
        pts.push({ x: d.x - 0.08 * f, y: mix(from, h(d.x) + 0.05, f), a: Math.min(1, Math.sin(f * Math.PI) * 3) * strength });
      });
    };
  }

  const riverPath = (h, shore) => [1.3, 1.0, 0.7, 0.4, 0.1, -0.25, -0.65, -1.1].map((x) => [x, Math.max(SEA + 0.02, h(x) + 0.12)]);

  /* ---------- 1. Der blaue Planet ---------- */
  const GLOBE = [0, 0.6], R = 1.1;
  const LAND = [[-0.7, 0.45, 0.5, 0.3, 0.5], [-0.35, 0.0, 0.2, 0.34, 0.2], [0.55, 0.35, 0.45, 0.25, -0.4], [0.35, -0.3, 0.3, 0.4, 0.3], [-0.2, -0.75, 0.55, 0.22, 0.1], [1.05, -0.05, 0.22, 0.2, 0], [-1.2, -0.2, 0.3, 0.2, 0.6]];
  function blau(scene) {
    const st = { t: 0, shown: 0, mark: 0, fade: 1 };
    scene.add(F.path((ctx) => {
      /* Lufthülle und Meer */
      const halo = ctx.createRadialGradient(0, 0, R, 0, 0, R * 1.22);
      halo.addColorStop(0, 'rgba(150,215,255,0.45)'); halo.addColorStop(1, 'rgba(150,215,255,0)');
      ctx.fillStyle = halo; ctx.beginPath(); ctx.arc(0, 0, R * 1.22, 0, Math.PI * 2); ctx.fill();
      const ocean = ctx.createRadialGradient(-R * 0.35, R * 0.4, R * 0.1, 0, 0, R);
      ocean.addColorStop(0, '#7ccaf4'); ocean.addColorStop(0.5, '#2f8ad0'); ocean.addColorStop(1, '#1a4f8a');
      ctx.fillStyle = ocean; ctx.beginPath(); ctx.arc(0, 0, R, 0, Math.PI * 2); ctx.fill();
      /* Land wandert langsam vorbei */
      ctx.save(); ctx.beginPath(); ctx.arc(0, 0, R, 0, Math.PI * 2); ctx.clip();
      LAND.forEach(([cx, cy, rx, ry, rot]) => {
        const x = ((cx + st.t * 0.06 + 2.4) % 4.8) - 2.4;
        const sq = Math.sqrt(Math.max(0.08, 1 - Math.pow(x / R, 2)));
        ctx.fillStyle = '#6cc058';
        ctx.beginPath(); ctx.ellipse(x, cy, rx * sq, ry, rot, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#8ed46a';
        ctx.beginPath(); ctx.ellipse(x - rx * 0.1 * sq, cy + ry * 0.15, rx * 0.6 * sq, ry * 0.55, rot, 0, Math.PI * 2); ctx.fill();
      });
      /* Schatten auf der Nachtseite */
      const sh = ctx.createRadialGradient(-R * 0.45, R * 0.45, R * 0.45, -R * 0.2, R * 0.2, R * 1.4);
      sh.addColorStop(0, 'rgba(5,10,40,0)'); sh.addColorStop(1, 'rgba(5,10,40,0.6)');
      ctx.fillStyle = sh; ctx.fillRect(-R, -R, 2 * R, 2 * R);
      ctx.restore();
      /* Tropfen: die letzten 3 von 100 sind Süßwasser */
      for (let i = 0; i < 100; i++) {
        const col = i % 20, row = Math.floor(i / 20), fresh = i >= 97;
        const here = clamp(st.shown - i) * st.fade;
        if (here <= 0.01) continue;
        const pulse = fresh ? 1 + st.mark * (0.25 + 0.1 * Math.sin(st.t * 5)) : 1;
        const x = -1.805 + col * 0.19 - GLOBE[0], y = -1.95 + row * 0.19 - GLOBE[1];
        const amber = fresh && st.mark > 0.1;
        ctx.globalAlpha = here * (ctx.alpha0 === undefined ? 1 : ctx.alpha0);
        if (amber) { ctx.shadowColor = '#ffd27a'; ctx.shadowBlur = 0.25 * ctx.k; }
        ctx.fillStyle = amber ? '#ffd27a' : '#4fb0ff';
        ctx.beginPath(); ctx.arc(x, y, 0.08 * pulse, 0, Math.PI * 2); ctx.fill();
        ctx.shadowBlur = 0;
        ctx.fillStyle = amber ? '#fff4d0' : '#c4eaff';
        ctx.beginPath(); ctx.arc(x - 0.025 * pulse, y + 0.03 * pulse, 0.03 * pulse, 0, Math.PI * 2); ctx.fill();
      }
    }, { pos: GLOBE }));
    scene.add(F.sparkles({ seed: 331, count: 16, spread: [3.2, 2.4], color: '#d6f1ff', alpha: 0.45 }));
    scene.label('Viel Wasser, weniger Land', [0, GLOBE[1] + R + 0.05, 0]);
    const salt = scene.label('Salzwasser', [-1.05, -1.1, 0]);
    const sweet = scene.label('Süßwasser', [1.62, -1.1, 0]);
    return (t) => {
      st.t = t;
      st.shown = smooth(0.5, 5, t) * 100;
      st.mark = smooth(6, 7, t);
      salt.visible = t > 5;
      sweet.visible = t > 6.5;
    };
  }

  /* ---------- 2. Verdunsten ---------- */
  function verdunsten(scene) {
    const ls = landscape(scene);
    sunshine(scene);
    const rays = [0, 1, 2].map(() => scene.add(F.line(SUN, SUN, { color: '#ffc860', w: 0.035, glow: 0.6, alpha: 0.55 })));
    const warm = scene.add(F.cloud(3));
    const up = vapour(scene, 70);
    const salt = scene.add(F.cloud(26));
    const r = random(341);
    const grains = Array.from({ length: 26 }, () => [mix(-2.6, -1.1, r()), r(), r() * 6]);
    scene.label('Sonne', [SUN[0], SUN[1] + 0.35, 0]);
    scene.label('Wasserdampf steigt auf', [-1.0, 0.35, 0]);
    scene.label('Salz bleibt im Meer', [-1.75, -1.38, 0]);
    return (t) => {
      rays.forEach((ray, i) => {
        const k = smooth(0, 1.5, t), end = [-2.35 + i * 0.65, SEA];
        ray.set(SUN, [mix(SUN[0], end[0], k), mix(SUN[1], end[1], k)]);
      });
      for (let i = 0; i < 3; i++) warm.set(i, [-2.2 + i * 0.7, SEA + 0.05], 1.1, '#ff9c40', smooth(0.8, 2.5, t) * (0.2 + 0.05 * Math.sin(t * 3 + i)));
      up(t, { pull: 0, strength: smooth(1.2, 3.5, t) });
      grains.forEach(([x, hh, p], i) => {
        const floor = ls.h(x);
        salt.set(i, [x + Math.sin(t * 0.7 + p) * 0.05, mix(floor + 0.06, SEA - 0.09, hh) + Math.sin(t + p) * 0.025], 0.16, '#f4f0e0', 0.9);
      });
    };
  }

  /* ---------- 3. Wolken entstehen ---------- */
  function wolken(scene) {
    landscape(scene);
    sunshine(scene);
    const cold = scene.add(F.cloud(1));
    cold.set(0, [-0.3, 1.7], 3.6, '#5fa8ff', 0.2);
    const up = vapour(scene, 80, 351);
    const c = wolke(scene, [-1.2, 1.4], 1);
    const tiny = scene.add(F.cloud(26));
    const r = random(353);
    const spots = Array.from({ length: 26 }, () => [(r() - 0.5) * 1.3, (r() - 0.5) * 0.45, r() * 6]);
    scene.label('Oben ist es kalt', [0.9, 2.0, 0]);
    const l = scene.label('Tröpfchen bilden sich', [-1.2, 0.8, 0]);
    return (t) => {
      const grow = smooth(1.5, 8, t);
      up(t, { to: [-1.25, 1.3], pull: 1 });
      c.setScale(0.05 + grow * 0.95);
      c.visible = grow > 0.02;
      spots.forEach(([x, y, p], i) => tiny.set(i, [-1.2 + x * grow, 1.4 + y * grow + Math.sin(t + p) * 0.03], 0.2, '#e8f8ff', grow * (0.55 + 0.35 * Math.sin(t * 3 + p))));
      l.setText(t < 5 ? 'Tröpfchen bilden sich' : 'Eine Wolke!');
    };
  }

  /* ---------- 4. Wind ---------- */
  function wind(scene) {
    const ls = landscape(scene);
    sunshine(scene);
    const clouds = [0, 1].map(() => wolke(scene, [0, 1.4], 1));
    const arrows = [0, 1, 2].map(() => scene.add(F.arrow([0, 0], [0.5, 0], { color: '#8fc8f0', w: 0.04, head: 0.2 })));
    const air = flow(scene, [[-2.5, 0.35], [-1.2, 0.3], [-0.1, 0.35], [0.7, 0.8], [1.4, 1.35], [2.5, 1.5]], { count: 30, size: 0.1, color: '#d8f0ff', speed: 0.13, spread: 0.22, seed: 11 });
    scene.label('Wind', [-1.3, 0.9, 0]);
    scene.label('Die Luft muss über den Berg', [0.2, -0.1, 0]);
    return (t) => {
      air(t, 0.8);
      clouds.forEach((c, i) => {
        const f = (t / 11 + i * 0.5 + 0.15) % 1;
        const x = mix(-1.9, 1.8, f);
        c.pos = [x, (i ? 1.85 : 1.6) + 0.35 * smooth(-0.6, 1.2, x), 0];
        c.setScale((i ? 0.65 : 0.85) * smooth(0, 0.14, f) * (1 - smooth(0.88, 1, f)) + 0.001);
      });
      arrows.forEach((a, i) => {
        const f = (t * 0.2 + i / 3) % 1;
        const x = mix(-2.3, -0.1, f), y = 0.55 + i * 0.16;
        a.set([x, y], [x + 0.55 * Math.sin(f * Math.PI) + 0.08, y + 0.03]);
      });
    };
  }

  /* ---------- 5. Regen und Schnee ---------- */
  function regen(scene) {
    const ls = landscape(scene);
    wolke(scene, [0.55, 1.5], 0.9, true);
    const b = wolke(scene, [1.85, 1.75], 0.95, true);
    const rain = fall(scene, ls.h, 90, 361, -0.05, 1.05, 1.28);
    const snow = fall(scene, ls.h, 60, 363, 1.3, 2.2, 1.5, true);
    scene.label('Regen', [-0.1, 0.4, 0]);
    scene.label('Schnee', [2.2, 0.95, 0]);
    return (t) => {
      rain(t, smooth(0, 1.5, t));
      snow(t, smooth(0, 1.5, t));
      b.pos = [1.85 + Math.sin(t * 0.4) * 0.07, 1.75];
    };
  }

  /* ---------- 6. Flüsse und Grundwasser ---------- */
  function zurueck(scene) {
    const ls = landscape(scene, { groundwater: true });
    wolke(scene, [1.35, 1.7], 0.8, true);
    const rain = fall(scene, ls.h, 36, 371, 0.8, 1.9, 1.5);
    const river = flow(scene, riverPath(ls.h), { count: 26, size: 0.11, color: '#c8f0ff', speed: 0.16, spread: 0.03, seed: 13 });
    const seep = scene.add(F.cloud(24));
    const r = random(373);
    const holes = Array.from({ length: 24 }, () => [mix(0.15, 2.5, r()), r()]);
    const slow = flow(scene, [[2.5, -1.35], [1.6, -1.55], [0.7, -1.45], [-0.1, -1.5], [-0.9, -1.25]], { count: 22, size: 0.13, color: '#b0e4ff', speed: 0.06, spread: 0.12, seed: 17 });
    scene.label('Fluss', [0.2, ls.h(0.2) + 0.1, 0]);
    scene.label('Wasser versickert', [1.9, ls.h(1.9) - 0.3, 0]);
    scene.label('Grundwasser', [0.65, -1.75, 0]);
    scene.label('Meer', [-1.9, SEA, 0]);
    return (t) => {
      rain(t, 0.8);
      river(t);
      slow(t);
      holes.forEach(([x, p], i) => {
        const f = (p + t * 0.18) % 1;
        seep.set(i, [x, mix(ls.h(x) - 0.03, ls.gwTop(x) - 0.08, f)], 0.17, '#8fd4ff', Math.sin(f * Math.PI));
      });
    };
  }

  /* ---------- 7. Trinkwasser ---------- */
  function trinkwasser(scene) {
    const ls = landscape(scene, { groundwater: true, peak: 0.2 });
    const h = ls.h;
    /* Leitung: aus dem Grundwasser zum Wasserwerk und weiter zum Haus */
    const path = [[1.95, -1.5], [1.95, -1.0], [1.95, h(1.95) - 0.12], [1.55, h(1.55) - 0.24], [1.0, h(1.0) - 0.26], [0.4, h(0.4) - 0.16], [0.35, h(0.35) + 0.15]];
    scene.add(F.poly(path, { stroke: '#8fa0ac', w: 0.1, close: false }));
    scene.add(F.poly(path, { stroke: '#2a3640', w: 0.05, close: false }));
    const water = flow(scene, path, { count: 20, size: 0.14, color: '#a8e4ff', speed: 0.13, seed: 19 });
    /* Wasserwerk (flaches Dach) und Haus (spitzes Dach) */
    const works = scene.add(F.path((ctx) => {
      ctx.fillStyle = '#c9a47c'; ctx.fillRect(-0.31, 0, 0.62, 0.42);
      ctx.fillStyle = '#9c4636'; ctx.fillRect(-0.34, 0.42, 0.68, 0.09);
      ctx.fillStyle = '#4a2c20'; ctx.fillRect(-0.18, 0, 0.12, 0.2);
      ctx.fillStyle = '#d8a850'; ctx.shadowColor = '#ffd890'; ctx.shadowBlur = 0.1 * ctx.k; ctx.fillRect(0.08, 0.14, 0.14, 0.14);
    }, { pos: [1.85, h(1.85)] }));
    const home = scene.add(F.path((ctx) => {
      ctx.fillStyle = '#c9a47c'; ctx.fillRect(-0.23, 0, 0.46, 0.38);
      ctx.fillStyle = '#9c4636'; ctx.beginPath(); ctx.moveTo(-0.32, 0.38); ctx.lineTo(0.32, 0.38); ctx.lineTo(0, 0.7); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#4a2c20'; ctx.fillRect(-0.15, 0, 0.1, 0.2);
      ctx.fillStyle = '#d8a850'; ctx.shadowColor = '#ffd890'; ctx.shadowBlur = 0.1 * ctx.k; ctx.fillRect(0.05, 0.14, 0.12, 0.12);
    }, { pos: [0.35, h(0.35)] }));
    const tap = scene.add(F.cloud(1));
    scene.label('Wasserwerk', [1.85, h(1.85) + 1.0, 0]);
    scene.label('Dein Zuhause', [0.35, h(0.35) + 0.75, 0]);
    scene.label('Grundwasser', [1.0, -1.8, 0]);
    return (t) => {
      water(t);
      tap.set(0, [0.62, h(0.35) + 0.2], 0.6, '#9fdcff', 0.35 + 0.2 * Math.sin(t * 3));
    };
  }

  /* ---------- 8. Der ganze Kreislauf ---------- */
  function kreislauf(scene) {
    const ls = landscape(scene, { groundwater: true });
    const h = ls.h;
    sunshine(scene);
    const up = vapour(scene, 46, 381);
    const moving = wolke(scene, [0, 1.5], 0.7);
    const home = wolke(scene, [-1.35, 1.35], 0.75);
    wolke(scene, [1.75, 1.7], 0.85, true);
    const rain = fall(scene, h, 50, 383, 0.5, 1.4, 1.4);
    const snow = fall(scene, h, 26, 385, 1.5, 2.2, 1.5, true);
    const river = flow(scene, riverPath(h), { count: 26, size: 0.11, color: '#c8f0ff', speed: 0.16, spread: 0.03, seed: 23 });
    const slow = flow(scene, [[2.4, -1.35], [1.2, -1.55], [0, -1.5], [-0.9, -1.25]], { count: 14, size: 0.12, color: '#b0e4ff', speed: 0.07, spread: 0.12, seed: 29 });
    scene.add(F.arrow([-2.45, -0.65], [-2.2, 0.8], { color: '#ffb868', w: 0.05, head: 0.26, glow: 0.4 }));
    scene.add(F.arrow([-0.65, 2.0], [0.55, 2.12], { color: '#8fc8f0', w: 0.05, head: 0.26, glow: 0.4 }));
    scene.add(F.arrow([0.3, 1.05], [0.25, 0.2], { color: '#6fb8f0', w: 0.05, head: 0.26, glow: 0.4 }));
    scene.add(F.arrow([0.45, -0.15], [-0.7, -0.62], { color: '#6ad8d0', w: 0.05, head: 0.26, glow: 0.4 }));
    const names = [
      scene.label('1. Verdunsten', [-2.1, 0.05, 0]),
      scene.label('2. Wolken und Wind', [-0.05, 2.15, 0]),
      scene.label('3. Regen und Schnee', [-0.75, 0.6, 0]),
      scene.label('4. Zurück ins Meer', [-0.1, -0.1, 0]),
    ];
    return (t) => {
      up(t, { pull: 0.8 });
      const f = (t / 10) % 1;
      moving.pos = [mix(-1.1, 1.4, f), 1.4 + 0.3 * f];
      moving.setScale(0.7 * Math.sin(f * Math.PI) + 0.001);
      home.setScale(0.75 + Math.sin(t * 0.8) * 0.04);
      rain(t);
      snow(t);
      river(t);
      slow(t);
      /* Die vier Stationen erscheinen nacheinander und bleiben stehen */
      names.forEach((l, i) => { l.visible = t > i * 2.5; });
    };
  }

  const view = { radius: 2.85, target: [0, -0.1] };

  /* ---------- 3D nur für das Vorschaubild ---------- */
  const puffs = () => once('erd-w-cloud', () => {
    const ball = geo.sphere(1, 18);
    return merge([[0, 0, 0, 0.34], [0.34, -0.05, 0.08, 0.26], [-0.34, -0.06, 0.02, 0.25], [0.12, 0.17, -0.08, 0.25], [-0.17, 0.11, 0.12, 0.22], [0.57, -0.11, -0.02, 0.16], [-0.58, -0.12, 0, 0.15]]
      .map(([x, y, z, r]) => ({ g: ball, m: WW.M.compose([x, y, z], [0, 0, 0], [r, r * 0.85, r]) })));
  });
  const wolke3d = (scene, pos, scale = 1) => scene.add(node({ geo: puffs(), mat: once('erd-w-cloudmat', () => mat({ color: '#a9b8c8', rim: '#2c3644', noise: 0.12, noiseScale: 4, spec: 0.05, emissive: 0.04 })), pos, scale }));

  WW.addLesson({
    section: 'erdkunde',
    topic: 'wasser',
    id: 'wasserkreislauf',
    flat: true,
    title: 'Der Wasserkreislauf',
    summary: 'Wie Wasser im Kreis wandert',
    view: { radius: 1.75 },
    art: (scene) => {
      const c = wolke3d(scene, [0, 0.5, 0], 1.45);
      const rain = scene.add(cloud(24));
      const r = random(391);
      const list = Array.from({ length: 24 }, () => [(r() - 0.5) * 1.8, (r() - 0.5) * 0.6, r()]);
      scene.add(bubbles({ count: 20, inner: 2.2, outer: 4.2, size: 0.2, color: '#d6f1ff', seed: 393 }));
      return (t) => {
        c.pos = [Math.sin(t * 0.5) * 0.12, 0.5, 0];
        list.forEach(([x, z, p], i) => {
          const f = (p + t * 0.5) % 1;
          rain.set(i, [x, mix(0.15, -1.45, f), z], 0.2, '#6fc4ff', Math.sin(f * Math.PI), 'bubble');
        });
      };
    },
    steps: [
      {
        title: 'Die Erde ist voller Wasser',
        text: '<p>Aus dem Weltraum sieht die Erde <b>blau</b> aus. Mehr als zwei Drittel ihrer Oberfläche sind mit <b>Wasser</b> bedeckt.</p><p>Fast alles davon ist <b>Salzwasser</b> im Meer. Von 100 Tropfen sind nur etwa 3 <b>Süßwasser</b>, also Wasser mit ganz wenig Salz.</p>',
        fact: 'Vom Süßwasser steckt das meiste als Eis in Gletschern oder tief unter der Erde.',
        scene: blau, view: { radius: 2.35, target: [0, -0.1] },
      },
      {
        title: 'Die Sonne wärmt das Meer',
        text: '<p>Die <b>Sonne</b> scheint auf das Meer und wärmt das Wasser.</p><p>Ein Teil davon <b>verdunstet</b>: Er wird zu <b>Wasserdampf</b> und steigt in die Luft. Das Salz bleibt im Meer zurück.</p>',
        fact: 'Wasserdampf ist unsichtbar. Hier zeigen wir ihn als kleine Punkte, damit du ihn verfolgen kannst.',
        scene: verdunsten, view,
      },
      {
        title: 'Wolken entstehen',
        text: '<p>Je höher der Dampf steigt, desto <b>kälter</b> wird es.</p><p>Dann wird er wieder zu winzigen <b>Wassertröpfchen</b>. Das nennt man <b>Kondensieren</b>. Sehr viele Tröpfchen zusammen sind eine <b>Wolke</b>. Ganz weit oben sind es kleine Eiskristalle.</p>',
        fact: 'Nebel ist auch eine Wolke. Er liegt nur ganz unten am Boden.',
        scene: wolken, view,
      },
      {
        title: 'Der Wind trägt die Wolken',
        text: '<p>Der <b>Wind</b> schiebt die Wolken über das Land.</p><p>Kommt die Luft an einen <b>Berg</b>, muss sie nach oben. Dort ist es noch kälter, und noch mehr Tröpfchen entstehen.</p>',
        fact: 'Eine Wolkenfront kann an einem einzigen Tag hunderte Kilometer weit ziehen.',
        scene: wind, view,
      },
      {
        title: 'Regen und Schnee',
        text: '<p>In der Wolke werden manche Tröpfchen und Eiskristalle immer <b>größer</b>.</p><p>Werden sie zu schwer, fallen sie herunter: als <b>Regen</b>. Ist es kalt genug, kommt <b>Schnee</b> unten an.</p>',
        fact: 'Regentropfen sehen nicht spitz aus. Kleine Tropfen sind rund, große sind unten flach wie ein Brötchen.',
        scene: regen, view,
      },
      {
        title: 'Zurück zum Meer',
        text: '<p>Ein Teil des Wassers fließt in <b>Bächen</b> und <b>Flüssen</b> bergab.</p><p>Ein anderer Teil <b>versickert</b> im Boden und wird zu <b>Grundwasser</b>. Auch das wandert langsam weiter, bis in Flüsse und ins Meer.</p>',
        fact: 'Grundwasser ist meist kein See unter der Erde. Es steckt in kleinen Lücken zwischen Sand, Kies und Gestein.',
        scene: zurueck, view,
      },
      {
        title: 'Wasser ist kostbar',
        text: '<p>In Deutschland kommt das meiste <b>Trinkwasser</b> aus dem Grundwasser. Im <b>Wasserwerk</b> wird es geprüft und gereinigt.</p><p>Du kannst <b>Wasser sparen</b>: Dreh beim Zähneputzen den Hahn zu und dusche kurz. Schütte nie Farbe oder Öl in den Abfluss.</p>',
        fact: 'Jeder Mensch in Deutschland verbraucht zu Hause etwa 120 Liter Wasser am Tag. Getrunken wird davon nur ein kleiner Teil.',
        scene: trinkwasser, view,
      },
      {
        title: 'Immer im Kreis',
        text: '<p>Verdunsten, Wolken, Regen, Flüsse, Meer: Dann geht alles <b>von vorne</b> los. Das ist der <b>Wasserkreislauf</b>.</p><p>Auch über Seen, Wiesen und Bäumen verdunstet Wasser. Die <b>Sonne</b> hält den Kreislauf in Gang.</p>',
        fact: 'Wasser ist uralt. Vielleicht hat ein Dinosaurier schon einmal Wasser getrunken, das heute in deinem Glas ist.',
        scene: kreislauf, view,
      },
    ],
  });
})(window.WW);
