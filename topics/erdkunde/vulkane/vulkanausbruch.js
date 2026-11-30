/* Unterthema: Erdkunde › Vulkane › Wie ein Vulkan ausbricht
   Die Schritte laufen auf der 2D-Bühne (Querschnitte). Nur das Vorschaubild (art) ist 3D. */
(function (WW) {
  'use strict';
  const { models, geo, node, mat, cloud, bubbles, random, V, smooth, mix, clamp } = WW;
  const { skin, once } = models;
  const F = WW.flat;
  const TAU = Math.PI * 2;

  /* ---------- Farben ---------- */
  const COL = {
    ground: ['#8c5c3e', '#3a2218'], cone: '#7c5a46', layer: '#c89a70', empty: '#24140f',
    magma: '#d85a16', magma2: '#f08a24', plate: '#7e6e64', plate2: '#98785a', green: '#4a8a3c', dark: '#2c5a28', lake: '#2a78a8',
  };
  const glints = (scene) => scene.add(F.sparkles({ seed: 411, count: 14, spread: [3.4, 2.8], color: '#ffa850', alpha: 0.55, size: 0.12 }));

  /* Weg entlang einer Linie (Bruchteil f der Punktfolge) und strömende Punkte darauf */
  const along = (path, f) => {
    const n = path.length - 1, s = clamp(f) * n, i = Math.min(n - 1, Math.floor(s)), u = s - i;
    return [mix(path[i][0], path[i + 1][0], u), mix(path[i][1], path[i + 1][1], u)];
  };
  function flow(scene, path, { count = 20, size = 0.2, color = '#ff9030', speed = 0.17, spread = 0.1, seed = 7 } = {}) {
    const c = scene.add(F.cloud(count));
    const r = random(seed);
    const jit = Array.from({ length: count }, () => [(r() - 0.5) * 2 * spread, (r() - 0.5) * 2 * spread]);
    return (t, strength = 1) => jit.forEach((j, i) => {
      const f = (i / count + t * speed) % 1, p = along(path, f);
      c.set(i, [p[0] + j[0], p[1] + j[1]], size * 1.9, color, strength * Math.min(1, Math.sin(f * Math.PI) * 3));
    });
  }

  const polyPath = (ctx, pts) => { ctx.beginPath(); pts.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); };

  /* ---------- 1. Die Schichten der Erde ---------- */
  const R = 1.9;
  const CUT = Math.PI / 3;   /* rechts ist ein Keil herausgeschnitten: ±60° */
  const LAYERS = [
    { from: 0.955, to: 1, color: '#a8926c', color2: '#7c6850' },
    { from: 0.55, to: 0.955, color: '#8a2c20', color2: '#b04420' },
    { from: 0.2, to: 0.55, color: '#c8701c', color2: '#e48a22' },
    { from: 0, to: 0.2, color: '#e2bc58', color2: '#d4a440' },
  ];
  const LAND = [[-0.8, 0.9, 0.5, 0.3, 0.5], [-1.2, -0.2, 0.35, 0.5, 0.2], [-0.2, 1.2, 0.4, 0.2, -0.4], [-0.6, -1.1, 0.5, 0.25, 0.3], [0.2, -1.5, 0.3, 0.2, 0.1], [-0.15, 0.1, 0.3, 0.3, 0]];

  function schichten(scene) {
    const st = { t: 0 };
    /* Punkt im Schnitt: Abstand r (Bruchteil von R) und Winkel w von der Rechtsachse */
    scene.add(F.path((ctx) => {
      /* Lufthauch um den Planeten */
      const halo = ctx.createRadialGradient(0, 0, R, 0, 0, R * 1.14);
      halo.addColorStop(0, 'rgba(120,190,255,0.35)'); halo.addColorStop(1, 'rgba(120,190,255,0)');
      ctx.fillStyle = halo; ctx.beginPath(); ctx.arc(0, 0, R * 1.14, 0, TAU); ctx.fill();
      /* Oberfläche (Meer und Land) rund um den Keil */
      ctx.save();
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, R, CUT, TAU - CUT); ctx.closePath(); ctx.clip();
      const ocean = ctx.createRadialGradient(-R * 0.4, R * 0.45, R * 0.1, 0, 0, R);
      ocean.addColorStop(0, '#6cc0f0'); ocean.addColorStop(0.5, '#2a78b8'); ocean.addColorStop(1, '#173f72');
      ctx.fillStyle = ocean; ctx.fillRect(-R, -R, 2 * R, 2 * R);
      LAND.forEach(([cx, cy, rx, ry, rot]) => {
        ctx.fillStyle = '#5eae4c';
        ctx.beginPath(); ctx.ellipse(cx * 1.1, cy * 1.1, rx * 1.15, ry * 1.15, rot, 0, TAU); ctx.fill();
        ctx.fillStyle = '#82c862';
        ctx.beginPath(); ctx.ellipse(cx * 1.1 - rx * 0.1, cy * 1.1 + ry * 0.15, rx * 0.7, ry * 0.6, rot, 0, TAU); ctx.fill();
      });
      ctx.restore();
      /* Schnittfläche mit den Schichten */
      ctx.save();
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, R, -CUT, CUT); ctx.closePath(); ctx.clip();
      LAYERS.forEach((l) => {
        const g = ctx.createRadialGradient(0, 0, 0, 0, 0, R * l.to);
        g.addColorStop(0, l.color2); g.addColorStop(1, l.color);
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, R * l.to, -CUT, CUT); ctx.closePath(); ctx.fill();
      });
      ctx.strokeStyle = 'rgba(32,16,8,0.55)'; ctx.lineWidth = 0.025;
      LAYERS.forEach((l) => { ctx.beginPath(); ctx.arc(0, 0, R * l.to, -CUT, CUT); ctx.stroke(); });
      ctx.restore();
      /* Schnittkanten und Rand */
      ctx.strokeStyle = 'rgba(20,10,6,0.7)'; ctx.lineWidth = 0.035; ctx.lineJoin = 'round';
      ctx.beginPath(); ctx.moveTo(Math.cos(-CUT) * R, Math.sin(-CUT) * R); ctx.lineTo(0, 0); ctx.lineTo(Math.cos(CUT) * R, Math.sin(CUT) * R); ctx.stroke();
      ctx.strokeStyle = 'rgba(190,230,255,0.4)'; ctx.lineWidth = 0.03;
      ctx.beginPath(); ctx.arc(0, 0, R, 0, TAU); ctx.stroke();
    }, { order: -1 }));
    const core = scene.add(F.cloud(1));
    const dots = scene.add(F.cloud(60));
    glints(scene);
    const at = (r, w) => [R * r * Math.cos(w), R * r * Math.sin(w)];
    scene.label('Kruste', at(0.99, 0.62));
    scene.label('Mantel', at(0.8, 0.25));
    scene.label('Äußerer Kern', at(0.5, -0.8));
    scene.label('Innerer Kern', at(0.1, 0.2));
    return (t) => {
      core.set(0, [0, 0], 1.5, '#ffb848', 0.35 + 0.05 * Math.sin(t * 2));
      let k = 0;
      /* Mantel: festes Gestein, das ganz langsam im Kreis wandert (zwei Strömungen) */
      for (let loop = 0; loop < 2; loop++) {
        for (let i = 0; i < 14; i++) {
          const w = (i / 14) * TAU + t * 0.22 * (loop ? -1 : 1);
          const p = at(0.755 + 0.14 * Math.cos(w), (loop ? -0.5 : 0.5) + 0.3 * Math.sin(w) * (loop ? -1 : 1));
          dots.set(k++, p, 0.2, '#ffb070', 0.85);
        }
      }
      /* Äußerer Kern: flüssiges Metall, das strömt */
      for (let i = 0; i < 16; i++) {
        const f = ((i / 16) + t * 0.05) % 1;
        const p = at(0.375 + 0.1 * Math.sin(i * 2.4 + t), mix(-CUT * 0.9, CUT * 0.9, f));
        dots.set(k++, p, 0.18, '#ffe08a', Math.sin(f * Math.PI) * 0.9);
      }
    };
  }

  /* ---------- 2. Erdplatten ---------- */
  const SLAB = [[-1.05, 0], [-0.35, 0], [0.3, -0.04], [0.85, -0.35], [1.45, -0.85], [2.0, -1.35]];
  const slabTop = (u) => along(SLAB, u);
  const slabBottom = (u) => { const p = slabTop(u); return [p[0] - 0.2 * smooth(0.35, 0.8, u), p[1] - 0.4]; };

  function platten(scene) {
    const st = { t: 0 };
    scene.add(F.path((ctx) => {
      /* Mantel */
      const m = ctx.createLinearGradient(0, -0.3, 0, -1.9);
      m.addColorStop(0, '#b04a22'); m.addColorStop(1, '#6a2418');
      ctx.fillStyle = m; ctx.fillRect(-2.6, -1.9, 5.2, 1.6);
      /* Platte links */
      const plate = (pts, c) => {
        const g = ctx.createLinearGradient(0, 0.1, 0, -1.4); g.addColorStop(0, F.shade(c, 0.12)); g.addColorStop(1, F.shade(c, -0.2));
        ctx.fillStyle = g; polyPath(ctx, pts); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = 'rgba(20,10,6,0.5)'; ctx.lineWidth = 0.03; ctx.lineJoin = 'round'; ctx.stroke();
      };
      plate([[-2.6, 0], [-1.35, 0], [-1.35, -0.42], [-2.6, -0.42]], COL.plate);
      /* abtauchende Platte */
      const top = Array.from({ length: 24 }, (_, i) => slabTop(i / 23)), bot = Array.from({ length: 24 }, (_, i) => slabBottom(i / 23)).reverse();
      plate([...top, ...bot], COL.plate);
      /* obere Platte mit Vulkan */
      const under = Array.from({ length: 16 }, (_, i) => { const x = mix(2.6, 0.34, i / 15); return [x, Math.max(-0.45, 0.01 - (x - 0.34) * 0.62)]; });
      plate([[0.32, 0.02], [2.6, 0.02], ...under], COL.plate2);
      /* Vulkankegel */
      ctx.fillStyle = COL.cone;
      ctx.beginPath(); ctx.moveTo(1.03, 0.02); ctx.lineTo(1.3, 0.24); ctx.lineTo(1.52, 0.6); ctx.lineTo(1.58, 0.56); ctx.lineTo(1.72, 0.56); ctx.lineTo(1.78, 0.6); ctx.lineTo(2.0, 0.24); ctx.lineTo(2.27, 0.02); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(20,10,6,0.45)'; ctx.lineWidth = 0.025; ctx.stroke();
    }, { order: -2 }));
    const arrows = [-1, 1, -1].map(() => scene.add(F.arrow([0, 0], [0.5, 0], { color: '#ffd27a', w: 0.05, head: 0.22, glow: 0.3 })));
    const stripes = scene.add(F.cloud(20));
    const ridge = flow(scene, [[-1.2, -1.75], [-1.27, -1.2], [-1.18, -0.6], [-1.2, 0.0]], { count: 16, size: 0.22, speed: 0.17, spread: 0.1, seed: 5 });
    const rise = flow(scene, [[1.45, -1.1], [1.6, -0.75], [1.55, -0.35], [1.65, 0.05], [1.65, 0.55]], { count: 16, size: 0.2, speed: 0.17, spread: 0.08, seed: 9 });
    const glow = scene.add(F.cloud(3));
    glints(scene);
    scene.label('Platten driften auseinander', [-1.3, 0.55]);
    scene.label('Vulkan', [1.65, 0.62]);
    scene.label('Eine Platte taucht ab', [0.2, -1.3]);
    scene.label('Mantel', [-0.45, -1.7]);
    return (t) => {
      const push = Math.sin((t % 3) / 3 * Math.PI) * 0.15;
      [[-1.65, -1], [-0.95, 1], [2.55, -1]].forEach(([x, dir], i) => {
        const a = x + dir * push, y = i === 2 ? 0.3 : 0.22;
        arrows[i].set([a, y], [a + dir * 0.4, y]);
      });
      /* Streifen zeigen, wie die Platten wandern */
      for (let i = 0; i < 10; i++) {
        const f = (i / 10 + t * 0.045) % 1;
        const fade = Math.sin(f * Math.PI);
        stripes.set(i, [mix(-1.4, -2.55, f), -0.2], 0.2, '#ffe0b8', fade * 0.8);
        const p = slabTop(f);
        stripes.set(10 + i, [p[0] - 0.1 * smooth(0.35, 0.8, f), p[1] - 0.2], 0.2, '#ffe0b8', fade * 0.8);
      }
      ridge(t);
      rise(t);
      glow.set(0, [-1.22, -0.05], 0.9, '#ff7820', 0.5 + 0.1 * Math.sin(t * 3));
      glow.set(1, [1.45, -1.05], 0.8, '#ff7820', 0.4);
      glow.set(2, [1.65, 0.6], 0.6, '#ff9030', 0.45 + 0.15 * Math.sin(t * 2));
    };
  }

  /* ---------- Aufgeschnittener Vulkan (Schritte 3 bis 6) ---------- */
  const G = -0.65, TOP = 0.9, FOOT = 2.1, RIM = 0.38;
  const radiusAt = (v) => RIM + (FOOT - RIM) * Math.pow(1 - v, 1.5);
  const surfaceY = (x) => {
    const a = Math.abs(x);
    if (a <= RIM) return TOP - 0.3 * (1 - (a / RIM) ** 2);
    return mix(G, TOP, 1 - Math.pow(clamp((a - RIM) / (FOOT - RIM)), 1 / 1.5));
  };
  const CHAMBER = [0, -1.45];
  const VENT = TOP - 0.32;
  const PIPE_FOOT = CHAMBER[1] + 0.3;

  function volcano(scene) {
    const st = { t: 0, fill: 1, level: 0, heat: 1, throb: 0 };
    const surf = Array.from({ length: 121 }, (_, i) => { const x = mix(-FOOT, FOOT, i / 120); return [x, surfaceY(x)]; });
    const outline = [[-2.55, -2.2], [-2.55, G], [-FOOT, G], ...surf, [FOOT, G], [2.55, G], [2.55, -2.2]];
    /* Alte Schichten aus Lava und Asche */
    const strata = [0.82, 0.63, 0.45].flatMap((k) => [-1, 1].map((s) => Array.from({ length: 8 }, (_, i) => {
      const v = i / 7 * 0.93, x = Math.max(0.19, radiusAt(v) * k);
      const y = Math.min(mix(G, TOP, v) - (1 - k) * 0.25 * (1 - v), surfaceY(x) - 0.06);
      return [s * x, Math.max(G + 0.03, y)];
    })));
    const pipeW = (v) => 0.12 * (1 + 0.22 * Math.sin(v * 17)) * (1 + 0.6 * smooth(0.85, 1, v));
    const pipeC = (v) => 0.12 * 0.25 * Math.sin(v * 9) * (1 - v);
    const pipe = (ctx, wScale, h) => {
      const n = 30, L = [], Rr = [];
      for (let i = 0; i <= n; i++) {
        const v = i / n, y = PIPE_FOOT + v * h;
        L.push([pipeC(v) - pipeW(v) * wScale, y]); Rr.push([pipeC(v) + pipeW(v) * wScale, y]);
      }
      polyPath(ctx, [...L, ...Rr.reverse()]); ctx.closePath();
    };
    scene.add(F.path((ctx) => {
      const g = ctx.createLinearGradient(0, TOP, 0, -2.2);
      g.addColorStop(0, COL.ground[0]); g.addColorStop(1, COL.ground[1]);
      ctx.fillStyle = g; polyPath(ctx, outline); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(255,200,150,0.22)'; ctx.lineWidth = 0.03; ctx.lineJoin = 'round'; ctx.stroke();
      ctx.strokeStyle = COL.layer; ctx.lineWidth = 0.035; ctx.lineCap = 'round';
      strata.forEach((p) => { polyPath(ctx, p); ctx.stroke(); });
      /* Kammer: Glühen, dann der Körper */
      const s = st.fill * (1 + st.throb * Math.sin(st.t * 7));
      const glow = ctx.createRadialGradient(CHAMBER[0], CHAMBER[1], 0, CHAMBER[0], CHAMBER[1], 1.15 * s + 0.4);
      glow.addColorStop(0, F.rgba('#ff6a18', 0.4 * st.heat)); glow.addColorStop(1, 'rgba(255,106,24,0)');
      ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(CHAMBER[0], CHAMBER[1], 1.15 * s + 0.4, 0, TAU); ctx.fill();
      /* leerer Schlot */
      ctx.fillStyle = COL.empty; pipe(ctx, 1, VENT + 0.01 - PIPE_FOOT); ctx.fill();
      /* Magma im Schlot */
      if (st.level > 0.01) {
        const th = 1 + st.throb * Math.sin(st.t * 7 + 1) * 2;
        const mg = ctx.createLinearGradient(0, PIPE_FOOT, 0, VENT);
        mg.addColorStop(0, COL.magma); mg.addColorStop(1, COL.magma2);
        ctx.fillStyle = mg; ctx.shadowColor = '#ff7a20'; ctx.shadowBlur = 0.12 * ctx.k;
        pipe(ctx, 0.75 * th, Math.max(0.001, st.level * (VENT + 0.02 - PIPE_FOOT))); ctx.fill(); ctx.shadowBlur = 0;
      }
      /* Kammer */
      const pts = Array.from({ length: 49 }, (_, i) => { const a = i / 48 * TAU, r = 1 + 0.09 * Math.sin(a * 3 + 1) + 0.05 * Math.sin(a * 7); return [CHAMBER[0] + Math.cos(a) * r * 1.05 * s, CHAMBER[1] + Math.sin(a) * r * 0.48 * s]; });
      const cg = ctx.createRadialGradient(CHAMBER[0], CHAMBER[1], 0, CHAMBER[0], CHAMBER[1], 1.1 * s);
      cg.addColorStop(0, COL.magma2); cg.addColorStop(1, COL.magma);
      ctx.fillStyle = cg; ctx.shadowColor = '#ff7a20'; ctx.shadowBlur = 0.2 * ctx.k;
      polyPath(ctx, pts); ctx.closePath(); ctx.fill(); ctx.shadowBlur = 0;
      ctx.strokeStyle = '#701c08'; ctx.lineWidth = 0.03; ctx.stroke();
    }, { order: -2 }));
    const glow = scene.add(F.cloud(1));
    return {
      /* fill: Größe der Kammer, level: Höhe im Schlot (0..1), heat: Leuchten */
      set(t, { fill = 1, level = 0, heat = 1, throb = 0 } = {}) {
        Object.assign(st, { t, fill, level, heat, throb });
        glow.set(0, [0, VENT + 0.15], 1.1, '#ff8428', smooth(0.9, 1, level) * heat * 0.5);
      },
    };
  }

  const BELOW = [[0.25, -2.2], [-0.2, -2.05], [0.1, -1.85], [0, -1.55]];

  /* ---------- 3. Magmakammer ---------- */
  function kammer(scene) {
    const v = volcano(scene);
    const up = flow(scene, BELOW, { count: 18, size: 0.22, speed: 0.18, spread: 0.15, seed: 13 });
    glints(scene);
    scene.label('Magmakammer', [-1.0, -1.45]);
    scene.label('Magma steigt auf', [0.75, -2.05]);
    scene.label('Schlot', [0.1, -0.2]);
    scene.label('Krater', [0.0, 0.92]);
    return (t) => {
      const grow = smooth(0.5, 9.5, t);
      v.set(t, { fill: 0.45 + 0.55 * grow, heat: 0.6 + grow * 0.5 });
      up(t);
    };
  }

  /* ---------- 4. Gas macht Druck ---------- */
  function druck(scene) {
    const v = volcano(scene);
    const gas = scene.add(F.cloud(46));
    const r = random(421);
    const list = Array.from({ length: 46 }, () => [r() * 2 - 1, r() * 2 - 1, r()]);
    const arrows = [[-1, 0], [1, 0], [-0.7, 0.75], [0.7, 0.75]].map((d) => ({ d, n: scene.add(F.arrow([0, 0], [0.4, 0], { color: '#ffe0a0', w: 0.045, head: 0.18, glow: 0.3 })) }));
    glints(scene);
    scene.label('Gasblasen', [-0.1, -0.15]);
    const l = scene.label('Der Druck steigt', [1.6, -2.0]);
    return (t) => {
      const p = smooth(0.5, 8, t);
      const level = 0.1 + p * 0.78;
      v.set(t, { level, heat: 0.8 + p * 0.4, throb: 0.025 * p });
      list.forEach(([x, y, ph], i) => {
        const f = (ph + t * 0.2) % 1;
        /* in der Kammer klein, im Schlot nach oben immer größer */
        const inPipe = i % 2;
        const pos = inPipe
          ? [x * 0.05, PIPE_FOOT + f * level * (VENT - PIPE_FOOT)]
          : [x * 0.75, CHAMBER[1] + y * 0.22 + f * 0.12];
        gas.set(i, pos, (inPipe ? 0.1 + f * 0.2 : 0.16) * (0.7 + p * 0.5), '#ffe8b0', Math.min(1, Math.sin(f * Math.PI) * 2) * (0.35 + 0.65 * p));
      });
      const beat = 0.08 * Math.sin(t * 5);
      arrows.forEach(({ d, n }) => {
        const start = [d[0] * (1.12 + beat), CHAMBER[1] + d[1] * (0.52 + beat)];
        n.set(start, [start[0] + d[0] * (0.18 + 0.25 * p), start[1] + d[1] * (0.18 + 0.25 * p)]);
        n.visible = p > 0.15;
      });
      l.visible = p > 0.3;
    };
  }

  /* Lava läuft in kleinen Stücken die Hänge hinab (ein Zeichner für alle Stücke) */
  function streams(scene, parts = 16, thick = 0.065) {
    const sides = [-1, 1].map((s) => Array.from({ length: parts }, (_, i) => {
      const at = (k) => { const x = s * mix(RIM - 0.04, s < 0 ? 1.85 : 1.6, k / parts); return [x, surfaceY(x) + 0.035]; };
      return { pts: [at(i), at(i + 0.5), at(i + 1.15)], w: 2 * thick * (1 - 0.35 * i / parts), visible: false, alpha: 1, k: 0 };
    }));
    const warm = '#d8560f', dull = '#403836';
    scene.add(F.path((ctx) => {
      ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      sides.forEach((side) => side.forEach((n) => {
        if (!n.visible) return;
        ctx.globalAlpha = n.alpha * (ctx.alpha0 === undefined ? 1 : ctx.alpha0);
        ctx.strokeStyle = F.mix(warm, dull, n.k); ctx.lineWidth = n.w;
        ctx.shadowColor = '#ff7a20'; ctx.shadowBlur = (1 - n.k) * 0.15 * ctx.k;
        polyPath(ctx, n.pts); ctx.stroke();
      }));
      ctx.shadowBlur = 0;
    }, { order: -1 }));
    return sides;
  }

  /* Aschewolke aus dunklen Ballen: update(t, stärke, Fußpunkt, Größe) */
  function ashCloud(scene, count = 16, seed = 431) {
    const r = random(seed);
    const list = Array.from({ length: count }, (_, i) => ({ p: i / count, x: r() - 0.5, z: r() - 0.5, cx: 0, cy: 0, rad: 0, a: 0, rot: i }));
    scene.add(F.path((ctx) => {
      list.forEach((d) => {
        if (d.a <= 0.01) return;
        const g = ctx.createRadialGradient(d.cx - d.rad * 0.25, d.cy + d.rad * 0.3, d.rad * 0.1, d.cx, d.cy, d.rad);
        g.addColorStop(0, F.rgba('#a09298', d.a)); g.addColorStop(0.7, F.rgba('#6a5e66', d.a * 0.9)); g.addColorStop(1, F.rgba('#4a4048', d.a * 0.4));
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(d.cx, d.cy, d.rad, 0, TAU); ctx.fill();
      });
    }, { order: 2 }));
    return (t, strength = 1, base = [0, TOP], size = 1) => list.forEach((d, i) => {
      const f = (d.p + t * 0.16) % 1;
      d.cx = base[0] + (d.x * 0.9 * f + 0.65 * f * f) * size;
      d.cy = base[1] + (0.1 + 1.05 * Math.pow(f, 0.8)) * size;
      d.rad = (0.16 + 0.34 * f) * size * (0.4 + 0.6 * strength);
      d.a = strength * smooth(0, 0.08, f) * (1 - smooth(0.7, 1, f)) * 0.95;
    });
  }

  /* ---------- 5. Ausbruch ---------- */
  function ausbruch(scene) {
    const v = volcano(scene);
    const lava = streams(scene);
    const ash = ashCloud(scene);
    const sparks = scene.add(F.cloud(60));
    const r = random(441);
    const list = Array.from({ length: 60 }, () => [(r() - 0.5) * 2, r() - 0.5, r(), r()]);
    const up = flow(scene, [[0, CHAMBER[1]], [0.03, -0.7], [0, 0], [0, VENT + 0.1]], { count: 18, size: 0.17, color: '#ffc060', speed: 0.5, spread: 0.03, seed: 15 });
    glints(scene);
    const ashLabel = scene.label('Asche', [-0.35, 1.7]);
    const lavaLabel = scene.label('Lava', [-1.05, surfaceY(-1.05) + 0.08]);
    scene.label('Magma', [-0.65, -1.4]);
    return (t) => {
      const start = smooth(0.5, 2, t);
      v.set(t, { level: mix(0.85, 1, start), fill: 1 - 0.18 * smooth(2, 12, t), heat: 0.8 + start * 0.4 });
      up(t, start);
      ash(t, smooth(1.2, 3.5, t));
      list.forEach(([x, z, p, s], i) => {
        const f = (p + t * (0.55 + s * 0.3)) % 1;
        const px = x * 0.85 * f, y = VENT + 0.1 + (2.3 + s) * f - (2.2 + s) * f * f;
        sparks.set(i, [px, Math.max(y, surfaceY(px) + 0.03)], 0.2 + s * 0.2, i % 4 ? '#ff8020' : '#ffcc60', start * Math.min(1, (1 - f) * 3));
      });
      const run = smooth(1.5, 9, t);
      lava.forEach((side) => side.forEach((n, i) => { n.visible = run * side.length > i + 0.05; }));
      ashLabel.visible = t > 3;
      lavaLabel.visible = run > 0.55;
    };
  }

  /* ---------- 6. Lava wird zu Gestein ---------- */
  function gestein(scene) {
    const v = volcano(scene);
    const lava = streams(scene, 16, 0.085);
    const steam = scene.add(F.cloud(24));
    const r = random(451);
    const list = Array.from({ length: 24 }, (_, i) => [i % 2 ? 1 : -1, mix(0.5, 1.7, r()), r()]);
    glints(scene);
    const hot = scene.label('Heiße Lava', [-0.75, surfaceY(-0.75) + 0.1]);
    const cold = scene.label('Neues Gestein', [1.15, surfaceY(1.15) + 0.1]);
    return (t) => {
      const run = smooth(0.3, 5, t);
      v.set(t, { level: 0.75 - 0.35 * smooth(5, 11, t), heat: 0.7 });
      lava.forEach((side) => side.forEach((n, i) => {
        /* unten kühlt die Lava zuerst ab */
        n.k = smooth(0, 1.8, t - 5 - (1 - i / side.length) * 4);
        n.visible = run * side.length > i + 0.05;
      }));
      list.forEach(([s, x, p], i) => {
        const f = (p + t * 0.3) % 1;
        const strength = smooth(4, 6, t) * (1 - smooth(10, 12.5, t));
        steam.set(i, [s * x + Math.sin(t + i) * 0.08, surfaceY(s * x) + 0.1 + f * 0.6], 0.3 + f * 0.4, '#d8d0d0', Math.sin(f * Math.PI) * strength * 0.5);
      });
      hot.visible = t > 2 && t < 7;
      cold.visible = t > 9;
    };
  }

  /* ---------- 7. Vulkanarten und fruchtbare Erde ---------- */
  function arten(scene) {
    const base = -0.75;
    const shield = [[1.28, 0], [1.05, 0.14], [0.75, 0.31], [0.42, 0.43], [0.2, 0.47], [0.14, 0.43], [0.001, 0.41]];
    const steep = [[1.08, 0], [0.75, 0.3], [0.48, 0.7], [0.29, 1.15], [0.19, 1.45], [0.12, 1.4], [0.001, 1.28]];
    const cone = (ctx, p, x) => {
      const pts = [...p.map(([r, y]) => [x - r, base + y]).reverse(), ...p.slice(1).map(([r, y]) => [x + r, base + y])];
      const g = ctx.createLinearGradient(0, base + p[p.length - 1][1] + 0.1, 0, base);
      g.addColorStop(0, F.shade(COL.cone, 0.12)); g.addColorStop(1, F.shade(COL.cone, -0.25));
      ctx.fillStyle = g; polyPath(ctx, pts); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(20,10,6,0.4)'; ctx.lineWidth = 0.025; ctx.stroke();
    };
    scene.add(F.path((ctx) => {
      const g = ctx.createLinearGradient(0, base, 0, base - 1.1);
      g.addColorStop(0, '#7a5238'); g.addColorStop(1, '#2c1c18');
      ctx.fillStyle = g; ctx.fillRect(-2.6, base - 1.1, 5.2, 1.1);
      ctx.fillStyle = COL.green; ctx.fillRect(-2.6, base - 0.08, 5.2, 0.1);
      cone(ctx, shield, -1.3); cone(ctx, steep, 1.3);
    }, { order: -2 }));
    /* Dünne Lava fließt weit, zähe nur ein kurzes Stück */
    const flows = [-1, 1].map((s) => flow(scene, [[-1.3 + s * 0.17, base + 0.5], [-1.3 + s * 0.55, base + 0.42], [-1.3 + s * 0.95, base + 0.23], [-1.3 + s * 1.22, base + 0.06]], { count: 18, size: 0.17, color: '#ff8c28', speed: 0.22, spread: 0.02, seed: 21 + s }));
    const thick = flow(scene, [[1.3, base + 1.47], [1.16, base + 1.23], [1.08, base + 0.98]], { count: 8, size: 0.19, color: '#ff8c28', speed: 0.07, spread: 0.02, seed: 25 });
    const ash = ashCloud(scene, 12);
    /* Bäume und Obst auf der fruchtbaren Erde: z (Tiefe) bestimmt die Höhe im Bild */
    const spots = [[-2.35, 0.75], [-1.9, 0.95], [-0.45, 0.85], [-0.1, 0.55], [0.15, 0.95], [0.45, 0.65], [2.3, 0.7], [1.95, 0.95], [-1.15, 1.0], [1.15, 1.0], [0.05, 0.1]]
      .map(([x, z], i) => ({ x, y: base - 0.12 - 0.45 * z, i, g: 0 }));
    scene.add(F.path((ctx) => {
      spots.slice().sort((a, b) => b.y - a.y).forEach((d) => {
        if (d.g < 0.02) return;
        const s = d.g * (1 + (d.i % 3) * 0.18) * 0.95;
        ctx.save(); ctx.translate(d.x, d.y); ctx.scale(s, s);
        ctx.strokeStyle = '#6a4a30'; ctx.lineWidth = 0.05; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, 0.14); ctx.stroke();
        ctx.fillStyle = d.i % 2 ? COL.green : '#3c7c32';
        [[0, 0.24, 0.12], [0.08, 0.17, 0.09], [-0.08, 0.17, 0.09]].forEach(([x, y, r]) => { ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); });
        ctx.restore();
        if (d.fruit > 0.02) {
          ctx.globalAlpha = d.fruit * (ctx.alpha0 === undefined ? 1 : ctx.alpha0);
          ctx.fillStyle = d.i % 3 ? '#ffb030' : '#ff6048';
          ctx.beginPath(); ctx.arc(d.x + 0.05 * s, d.y + 0.2 * s, 0.045, 0, TAU); ctx.fill();
          ctx.beginPath(); ctx.arc(d.x - 0.07 * s, d.y + 0.15 * s, 0.04, 0, TAU); ctx.fill();
          ctx.globalAlpha = ctx.alpha0 === undefined ? 1 : ctx.alpha0;
        }
      });
    }, { order: 1 }));
    glints(scene);
    scene.label('Schildvulkan: flach', [-1.3, base + 0.5]);
    scene.label('Schichtvulkan: steil', [-0.05, base + 1.5]);
    scene.label('Fruchtbare Erde', [0.1, base - 1.12]);
    return (t) => {
      flows.forEach((f) => f(t));
      thick(t);
      ash(t, 0.85, [1.3, base + 1.45], 0.65);
      spots.forEach((d, i) => {
        d.g = smooth(0.5 + i * 0.35, 2.5 + i * 0.35, t);
        d.fruit = smooth(6, 8, t - i * 0.15) * d.g;
      });
    };
  }

  /* ---------- 8. Vulkane in Deutschland: Laacher See ---------- */
  const LAKE = -0.5;
  /* Höhe der Landschaft: Mulde in der Mitte, ringsum ein Rand (Schnitt durch die Mitte) */
  const eifelAt = (r) => {
    const wave = 0.03 * Math.sin(r * 5);
    const y = r < 1.25 ? -0.85 + 0.75 * Math.pow(r / 1.25, 3) : -0.55 + 0.45 * Math.exp(-Math.pow((r - 1.25) / 0.55, 2));
    return -0.5 + (y + wave * smooth(0.8, 1.2, r) + 0.5) * 1.5;
  };

  function deutschland(scene) {
    const BOT = -1.75, W = 2.45;
    const xs = Array.from({ length: 99 }, (_, i) => mix(-W, W, i / 98));
    const surf = xs.map((x) => [x, eifelAt(Math.abs(x))]);
    const lakeX = (() => { let r = 0; while (eifelAt(r) < LAKE && r < 2) r += 0.005; return r; })();
    const st = { t: 0 };
    const hill = [[0.45, 0], [0.28, 0.18], [0.13, 0.36], [0.08, 0.33], [0.001, 0.3]];
    const hills = [-1.95, 2.0].map((x) => ({ x, y: eifelAt(Math.abs(x)) - 0.08 }));
    const firs = Array.from({ length: 26 }, (_, i) => { const d = 1.13 + ((i * 0.37) % 1) * 0.65, s = (i % 2 ? 1 : -1); return { x: s * d, y: eifelAt(d) - 0.02, s: 0.7 + (i % 4) * 0.12 }; });
    scene.add(F.path((ctx) => {
      /* Erde und Wiese */
      const g = ctx.createLinearGradient(0, -0.1, 0, BOT);
      g.addColorStop(0, '#85583a'); g.addColorStop(1, '#2c1c18');
      ctx.fillStyle = g; polyPath(ctx, [[-W, BOT], ...surf, [W, BOT]]); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(255,200,150,0.2)'; ctx.lineWidth = 0.03; ctx.stroke();
      /* See im Kessel */
      const lk = ctx.createLinearGradient(0, LAKE, 0, -1.2);
      lk.addColorStop(0, 'rgba(90,190,235,0.85)'); lk.addColorStop(1, 'rgba(26,90,150,0.95)');
      ctx.fillStyle = lk;
      const bowl = surf.filter((p) => Math.abs(p[0]) <= lakeX);
      polyPath(ctx, [[-lakeX, LAKE + 0.012 * Math.sin(-lakeX * 6 + st.t)], ...bowl, [lakeX, LAKE]]); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(214,244,255,0.8)'; ctx.lineWidth = 0.035; ctx.lineCap = 'round';
      ctx.beginPath(); for (let x = -lakeX; x <= lakeX; x += 0.06) { const y = LAKE + 0.012 * Math.sin(x * 6 + st.t * 1.5); (x === -lakeX ? ctx.moveTo(x, y) : ctx.lineTo(x, y)); } ctx.stroke();
      /* Gras */
      ctx.strokeStyle = COL.green; ctx.lineWidth = 0.09; ctx.lineJoin = 'round';
      polyPath(ctx, surf.filter((p) => Math.abs(p[0]) >= lakeX - 0.02).map((p) => [p[0], p[1] + 0.02]).filter((p, i, a) => true));
      ctx.beginPath();
      [-1, 1].forEach((s) => {
        let first = true;
        surf.forEach((p) => { if (p[0] * s >= lakeX - 0.02 && p[0] * s > 0) { (first ? ctx.moveTo(p[0], p[1] + 0.02) : ctx.lineTo(p[0], p[1] + 0.02)); first = false; } });
      });
      ctx.stroke();
      /* alte Vulkankegel */
      hills.forEach((h) => {
        const pts = [...hill.map(([r, y]) => [h.x - r, h.y + y]).reverse(), ...hill.slice(1).map(([r, y]) => [h.x + r, h.y + y]), [h.x + 0.45, h.y - 0.2], [h.x - 0.45, h.y - 0.2]];
        ctx.fillStyle = COL.dark; polyPath(ctx, pts); ctx.closePath(); ctx.fill();
      });
      /* Tannen */
      ctx.fillStyle = COL.dark;
      firs.forEach((f) => { ctx.beginPath(); ctx.moveTo(f.x - 0.12 * f.s, f.y); ctx.lineTo(f.x + 0.12 * f.s, f.y); ctx.lineTo(f.x, f.y + 0.4 * f.s); ctx.closePath(); ctx.fill(); });
    }, { order: -2 }));
    const gas = scene.add(F.cloud(30));
    const r = random(463);
    const list = Array.from({ length: 30 }, () => [(r() - 0.5) * 1.4, r()]);
    const deep = scene.add(F.cloud(1));
    glints(scene);
    scene.label('Laacher See', [-0.5, LAKE]);
    scene.label('Gasblasen', [0.55, LAKE - 0.08]);
    scene.label('Alter Vulkankegel', [hills[0].x, hills[0].y + 0.38]);
    scene.label('Rand der Mulde', [1.28, eifelAt(1.28) + 0.1]);
    return (t) => {
      st.t = t;
      list.forEach(([x, p], i) => {
        const f = (p + t * 0.45) % 1;
        const floor = eifelAt(Math.abs(x));
        gas.set(i, [x, mix(floor + 0.03, LAKE - 0.02, f)], 0.09 + f * 0.08, '#d8f4ff', Math.sin(f * Math.PI) * 0.95);
      });
      deep.set(0, [0, -0.7], 2.2, '#60b8e8', 0.12 + 0.04 * Math.sin(t * 0.8));
    };
  }

  const cutView = { radius: 2.8, target: [0, -0.3] };

  /* ---------- 3D nur für das Vorschaubild ---------- */
  const rock = (color, extra = {}) => mat({ color, rim: '#302018', noise: 0.35, noiseScale: 5, spec: 0.08, ...extra });
  const MATS = () => once('erd-v-mats', () => ({
    cone: rock('#70503e'),
    magma: mat({ color: '#c84c14', color2: '#e87c20', blend: 3.5, rim: '#501800', emissive: 0.08, noise: 0.25, noiseScale: 6, spec: 0 }),
    ash: skin('#625860', '#a89490', 0.72, { rimAlpha: 0.1, noise: 0.4, noiseScale: 3, spec: 0 }),
  }));
  const put = (parent, geometry, material, o = {}) => parent.add(node({ geo: geometry, mat: material, ...o }));

  /* Aschewolke aus dunklen Ballen: update(t, stärke, Fußpunkt, Größe) */
  function ashCloud3d(parent, count = 16) {
    const ball = once('erd-v-puff', () => geo.sphere(1, 18, geo.wobble(0.14, 4, 6)));
    const r = random(431);
    const list = Array.from({ length: count }, (_, i) => ({ n: put(parent, ball, MATS().ash, { order: 0.4 }), p: i / count, x: r() - 0.5, z: r() - 0.5 }));
    return (t, strength = 1, base = [0, TOP, -0.15], size = 1) => list.forEach(({ n, p, x, z }, i) => {
      const f = (p + t * 0.16) % 1;
      n.visible = strength > 0.02;
      n.pos = V.add(base, [(x * 0.9 * f + 0.65 * f * f) * size, (0.1 + 1.05 * Math.pow(f, 0.8)) * size, z * 0.6 * f * size]);
      n.rot = [t * 0.2 + i, t * 0.3 + i * 2, 0];
      n.setScale((0.12 + 0.3 * f) * size * (0.4 + 0.6 * strength));
      n.alpha = strength * smooth(0, 0.08, f) * (1 - smooth(0.7, 1, f));
    });
  }

  WW.addLesson({
    section: 'erdkunde',
    topic: 'vulkane',
    id: 'vulkanausbruch',
    flat: true,
    title: 'Wie ein Vulkan ausbricht',
    summary: 'Magma, Lava und Asche',
    view: { radius: 1.75 },
    art: (scene) => {
      const g = scene.add(node({ pos: [0, -0.55, 0] }));
      put(g, once('erd-v-artCone', () => geo.lathe([[0.001, -0.6], [1.5, -0.6], [1.0, -0.25], [0.62, 0.25], [0.4, 0.75], [0.28, 0.72], [0.001, 0.55]], 44)), MATS().cone);
      put(g, once('erd-v-artLava', () => geo.sphere(1, 24)), MATS().magma, { pos: [0, 0.68, 0], scale: [0.3, 0.1, 0.3] });
      const ash = ashCloud3d(g, 10);
      const sparks = g.add(cloud(18));
      scene.add(bubbles({ count: 18, inner: 2.2, outer: 4.2, size: 0.18, color: '#ffa040', seed: 471 }));
      return (t) => {
        g.rot[1] = Math.sin(t * 0.3) * 0.4;
        ash(t, 1, [0, 0.7, 0], 0.9);
        for (let i = 0; i < 18; i++) {
          const f = (i * 0.618 + t * 0.5) % 1, a = i * 2.4;
          sparks.set(i, [Math.cos(a) * f * 0.75, 0.75 + 1.9 * f - 1.9 * f * f, Math.sin(a) * f * 0.6 + 0.1], 0.2, '#ff9430', 1 - f * f, 'glow');
        }
      };
    },
    steps: [
      {
        title: 'Ein Blick in die Erde',
        text: '<p>Außen hat die Erde eine feste, dünne <b>Kruste</b>. Darauf stehst du.</p><p>Darunter liegt der <b>Mantel</b>. Er ist sehr heiß und trotzdem fast überall <b>festes Gestein</b>. Es bewegt sich nur ganz, ganz langsam. In der Mitte ist der <b>Kern</b> aus Metall: außen flüssig, innen fest.</p>',
        fact: 'Wäre die Erde ein Apfel, dann wäre die Kruste ungefähr so dünn wie seine Schale. Im Bild ist sie dicker gezeichnet.',
        scene: schichten, view: { radius: 2.4 },
      },
      {
        title: 'Riesige Erdplatten',
        text: '<p>Die Kruste und der oberste Teil des Mantels sind in große Stücke zerbrochen: die <b>Erdplatten</b>. Sie bewegen sich sehr langsam.</p><p>Wo Platten auseinanderdriften oder eine unter die andere taucht, schmilzt in der Tiefe etwas Gestein. So entsteht <b>Magma</b>. Dort gibt es die meisten Vulkane.</p>',
        fact: 'Europa und Nordamerika entfernen sich jedes Jahr etwa 2 Zentimeter voneinander. Das ist ungefähr so langsam, wie Fingernägel wachsen.',
        scene: platten, view: { radius: 2.9, target: [0, -0.5] },
      },
      {
        title: 'Die Magmakammer füllt sich',
        text: '<p><b>Magma</b> ist geschmolzenes Gestein. Es ist leichter als das feste Gestein ringsum und steigt deshalb nach oben.</p><p>Einige Kilometer unter dem Vulkan sammelt es sich in der <b>Magmakammer</b>. Das kann sehr viele Jahre dauern.</p>',
        fact: 'Eine Magmakammer ist meist kein hohler See. Oft ist sie eher wie ein nasser Schwamm: Gestein mit geschmolzenem Gestein in den Lücken.',
        scene: kammer, view: cutView, still: 10,
      },
      {
        title: 'Gas macht Druck',
        text: '<p>Im Magma stecken <b>Gase</b>. Je höher es steigt, desto mehr <b>Blasen</b> bilden sich.</p><p>Die Blasen brauchen Platz. Der <b>Druck</b> wird immer größer, so wie in einer geschüttelten Sprudelflasche.</p>',
        fact: 'Forscher messen kleine Erdbeben und prüfen, ob sich der Berg wölbt. So können sie die Menschen oft rechtzeitig warnen.',
        scene: druck, view: cutView, still: 9.5,
      },
      {
        title: 'Der Vulkan bricht aus',
        text: '<p>Wird der Druck zu groß, schießt das Magma durch den <b>Schlot</b> nach oben.</p><p>Sobald es draußen ist, nennt man es <b>Lava</b>. Oft fliegt auch <b>Asche</b> in die Luft. Das sind winzige Stückchen aus Gestein.</p>',
        fact: 'Frische Lava ist ungefähr 700 bis 1200 Grad heiß. Das ist viel heißer als in einem Backofen!',
        scene: ausbruch, view: { radius: 2.85, target: [0, -0.2] }, still: 10,
      },
      {
        title: 'Aus Lava wird Stein',
        text: '<p>An der Luft <b>kühlt</b> die Lava ab. Sie wird dunkel und <b>hart</b>.</p><p>Bei jedem Ausbruch kommt eine neue <b>Schicht</b> aus Lava oder Asche dazu. So kann ein Vulkan über lange Zeit immer höher wachsen.</p>',
        fact: 'Bimsstein ist Gestein aus einem Vulkan. Er hat so viele Löcher voller Gas, dass er auf Wasser schwimmen kann.',
        scene: gestein, view: cutView,
      },
      {
        title: 'Flach oder steil',
        text: '<p>Dünne Lava fließt weit. So entsteht ein flacher <b>Schildvulkan</b>. Zähe Lava und Asche türmen sich zu einem steilen <b>Schichtvulkan</b>.</p><p>Nach langer Zeit wird aus Asche und Gestein <b>fruchtbare Erde</b>. Darum bauen Menschen an vielen Vulkanen Obst und Wein an.</p>',
        fact: 'Der Mauna Loa auf Hawaii ist ein Schildvulkan. Vom Meeresboden aus gemessen ist er höher als der Mount Everest.',
        scene: arten, view: { radius: 2.9, target: [0, -0.15] }, still: 10.5,
      },
      {
        title: 'Vulkane in Deutschland',
        text: '<p>Auch bei uns gibt es Vulkane, zum Beispiel in der <b>Eifel</b>. Der letzte große Ausbruch dort war vor etwa <b>13 000 Jahren</b>.</p><p>Dabei sackte der Boden ein. In dieser Mulde liegt heute der <b>Laacher See</b>. Der Vulkan <b>ruht</b>: Er ist lange still, könnte aber irgendwann wieder aufwachen.</p>',
        fact: 'Im Laacher See blubbert bis heute Gas aus der Tiefe. Forscher beobachten die Eifel genau. Zurzeit deutet nichts auf einen baldigen Ausbruch hin.',
        scene: deutschland, view: { radius: 2.55, target: [0, -0.75] },
      },
    ],
  });
})(window.WW);
