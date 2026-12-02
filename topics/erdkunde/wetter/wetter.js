/* Unterthema: Erdkunde › Wetter › Das Wetter
   Alle Schritte laufen auf der 2D-Bühne (nur das Vorschaubild ist 3D). */
(function (WW) {
  'use strict';
  const { clamp, mix } = WW;
  const F = WW.flat;

  const SUN = '#ffd450', CLOUD = '#dbe6f2', DARK = '#7d8aa0', RAIN = '#7ccfff';
  const PUFFS = [[0, 0, 0.34], [0.34, -0.05, 0.26], [-0.34, -0.06, 0.25], [0.12, 0.17, 0.25], [-0.17, 0.11, 0.22], [0.57, -0.11, 0.16], [-0.58, -0.12, 0.15]];
  const ease = (a, b, t) => { const x = clamp((t - a) / (b - a)); return x * x * (3 - 2 * x); };

  /* ---------- Zeichenhelfer ---------- */
  function puffs(ctx, x, y, s, base) {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    ctx.shadowColor = F.rgba(base, 0.7); ctx.shadowBlur = 0.15 * ctx.k;
    PUFFS.forEach(([px, py, r]) => {
      const g = ctx.createRadialGradient(px - r * 0.3, py + r * 0.4, r * 0.1, px, py, r * 1.05);
      g.addColorStop(0, F.shade(base, 0.4)); g.addColorStop(0.6, base); g.addColorStop(1, F.shade(base, -0.28));
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(px, py, r, 0, Math.PI * 2); ctx.fill();
    });
    ctx.restore();
  }
  function sunShape(ctx, x, y, r, spin = 0) {
    ctx.save(); ctx.translate(x, y);
    ctx.strokeStyle = SUN; ctx.lineWidth = r * 0.22; ctx.lineCap = 'round';
    for (let i = 0; i < 8; i++) {
      const a = spin + i * Math.PI / 4;
      ctx.beginPath(); ctx.moveTo(Math.cos(a) * r * 1.35, Math.sin(a) * r * 1.35); ctx.lineTo(Math.cos(a) * r * 1.8, Math.sin(a) * r * 1.8); ctx.stroke();
    }
    const g = ctx.createRadialGradient(-r * 0.3, r * 0.3, r * 0.1, 0, 0, r);
    g.addColorStop(0, '#fff3b0'); g.addColorStop(0.6, SUN); g.addColorStop(1, '#f0a020');
    ctx.shadowColor = '#ffb030'; ctx.shadowBlur = 0.3 * ctx.k;
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  function drops(ctx, xs, y) {
    ctx.strokeStyle = RAIN; ctx.lineWidth = 0.045; ctx.lineCap = 'round';
    xs.forEach((x, i) => { ctx.beginPath(); ctx.moveTo(x, y - (i % 2) * 0.1); ctx.lineTo(x - 0.05, y - 0.15 - (i % 2) * 0.1); ctx.stroke(); });
  }
  function bolt(ctx, x, y, s) {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    ctx.fillStyle = '#ffe266'; ctx.shadowColor = '#ffd040'; ctx.shadowBlur = 0.2 * ctx.k;
    ctx.beginPath(); [[0.06, 0.2], [-0.12, -0.05], [0, -0.05], [-0.1, -0.3], [0.14, 0.02], [0.02, 0.02], [0.14, 0.2]].forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
    ctx.closePath(); ctx.fill(); ctx.restore();
  }
  /* kleines Wetterbild in einem Feld von etwa 1 × 1 */
  function icon(ctx, kind) {
    if (kind === 'sun') sunShape(ctx, 0, 0, 0.25);
    else if (kind === 'partly') { sunShape(ctx, -0.14, 0.14, 0.18); puffs(ctx, 0.04, -0.08, 0.62, CLOUD); }
    else if (kind === 'cloud') puffs(ctx, 0, 0, 0.7, CLOUD);
    else if (kind === 'rain') { puffs(ctx, 0, 0.12, 0.62, DARK); drops(ctx, [-0.22, -0.02, 0.2], -0.18); }
    else if (kind === 'thunder') { puffs(ctx, 0, 0.14, 0.62, '#5d6a80'); bolt(ctx, 0, -0.22, 1); }
    else if (kind === 'snow') {
      puffs(ctx, 0, 0.12, 0.62, CLOUD);
      ctx.fillStyle = '#ffffff'; [[-0.22, -0.2], [0, -0.3], [0.22, -0.2], [-0.1, -0.42], [0.12, -0.42]].forEach(([x, y]) => { ctx.beginPath(); ctx.arc(x, y, 0.045, 0, Math.PI * 2); ctx.fill(); });
    } else if (kind === 'wind') {
      ctx.strokeStyle = '#d4ecff'; ctx.lineWidth = 0.06; ctx.lineCap = 'round';
      [[0.2, 0.34], [0, 0.2], [-0.2, 0.08]].forEach(([y, len], i) => {
        const x0 = -0.38 + i * 0.06;
        ctx.beginPath(); ctx.moveTo(x0, y - 0.2); ctx.bezierCurveTo(x0 + 0.3, y - 0.2, x0 + 0.4, y + 0.02, x0 + 0.62, y - 0.12);
        ctx.stroke();
      });
    }
  }

  /* Karte mit Wetterbild; liefert die Gruppe (alpha für das Einblenden) */
  function card(scene, x, y, kind, w = 1.0, h = 1.3) {
    const g = scene.add(F.group({ pos: [x, y] }));
    g.add(F.rect({ w, h, radius: 0.14, color: 'rgba(30, 60, 100, 0.35)', stroke: 'rgba(200, 230, 255, 0.55)', strokeW: 0.03 }));
    g.add(F.path((ctx) => icon(ctx, kind), { pos: [0, h * 0.1], scale: 0.95 * w }));
    return g;
  }

  /* Wiese, die über den unteren Rand reicht */
  function meadow(scene, top = -1.55) {
    scene.add(F.path((ctx) => {
      const g = ctx.createLinearGradient(0, top + 0.3, 0, -2.5);
      g.addColorStop(0, '#6cc058'); g.addColorStop(1, '#2f6f3c');
      ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(-8, -3);
      for (let x = -8; x <= 8.01; x += 0.25) ctx.lineTo(x, top + 0.12 * Math.sin(x * 1.1) + 0.07 * Math.sin(x * 2.9));
      ctx.lineTo(8, -3); ctx.closePath(); ctx.fill();
    }, { order: -5 }));
  }
  function tree(scene, x, y, s = 1) {
    const g = scene.add(F.group({ pos: [x, y], scale: s }));
    g.add(F.rect({ w: 0.16, h: 0.6, pos: [0, 0.3], color: '#8a5a38', radius: 0.05 }));
    const crown = g.add(F.disc({ pos: [0, 0.85], r: 0.42, color: '#3f9a48', glow: 0.1 }));
    return { g, crown };
  }

  /* ---------- 1. Was ist Wetter? ---------- */
  function arten(scene) {
    meadow(scene, -1.7);
    scene.add(F.sparkles({ seed: 411, count: 12, spread: [3.4, 2.4], color: '#ffffff', alpha: 0.4 }));
    const list = [['sun', 'Sonne'], ['cloud', 'Wolken'], ['rain', 'Regen'], ['wind', 'Wind'], ['snow', 'Schnee']];
    const cards = list.map(([kind, name], i) => {
      const c = card(scene, -2.4 + i * 1.2, 0.35, kind, 1.0, 1.3);
      scene.label(name, c, [0, -0.95, 0]);
      return c;
    });
    return (t) => cards.forEach((c, i) => { const a = ease(i * 0.9, i * 0.9 + 0.7, t); c.alpha = a; c.pos[1] = 0.35 - (1 - a) * 0.3; });
  }

  /* ---------- 2. Wolken ---------- */
  function wolken(scene) {
    meadow(scene, -1.95);
    const seen = [];
    const place = (i, node) => { seen.push(node); return node; };
    /* Schleierwolke: hoch und dünn */
    const veil = place(0, scene.add(F.path((ctx) => {
      ctx.strokeStyle = 'rgba(230, 242, 255, 0.85)'; ctx.lineCap = 'round';
      [[0.15, 0.08, 0.5], [0, -0.05, 0.6], [-0.15, 0.06, 0.4]].forEach(([y, dy, a], i) => {
        ctx.lineWidth = 0.06 - i * 0.01; ctx.beginPath(); ctx.moveTo(-0.8, y); ctx.bezierCurveTo(-0.3, y + dy + 0.12, 0.2, y - dy - 0.1, 0.8, y + dy); ctx.stroke();
      });
    }, { pos: [-1.65, 1.75] })));
    /* Schäfchenwolke: viele kleine Ballen */
    const sheep = place(1, scene.add(F.path((ctx) => {
      for (let r = 0; r < 2; r++) for (let c = 0; c < 5; c++) puffs(ctx, -0.8 + c * 0.4 + r * 0.2, r * -0.28, 0.32, '#eef3fa');
    }, { pos: [1.6, 1.7] })));
    /* Haufenwolke: dick, unten flach */
    const heap = place(2, scene.add(F.path((ctx) => { puffs(ctx, 0, 0, 1.25, '#eef3fa'); }, { pos: [-1.55, 0.25] })));
    /* Regenwolke: dunkel und breit */
    const stormy = place(3, scene.add(F.path((ctx) => {
      puffs(ctx, -0.3, 0, 1.2, DARK); puffs(ctx, 0.45, -0.05, 1.05, '#6a7890');
    }, { pos: [1.55, 0.35] })));
    const rain = scene.add(F.path((ctx) => { drops(ctx, [-0.6, -0.3, 0, 0.3, 0.6, 0.9], -0.55); drops(ctx, [-0.45, -0.15, 0.15, 0.45, 0.75], -0.95); }, { pos: [1.4, 0.2] }));
    const labels = [
      scene.label('Schleierwolke', veil, [0, -0.35, 0]),
      scene.label('Schäfchenwolke', sheep, [0, -0.7, 0]),
      scene.label('Haufenwolke', heap, [0, -0.75, 0]),
      scene.label('Regenwolke', stormy, [0, -1.55, 0]),
    ];
    return (t) => {
      seen.forEach((n, i) => { const a = ease(i * 1.6, i * 1.6 + 0.8, t); n.alpha = a; labels[i].visible = a > 0.5; });
      rain.alpha = ease(4.8, 5.6, t) * (0.7 + 0.3 * Math.sin(t * 6));
      veil.pos[0] = -1.65 + Math.sin(t * 0.3) * 0.08; sheep.pos[0] = 1.6 + Math.sin(t * 0.3 + 1) * 0.08;
    };
  }

  /* ---------- 3. Wind ---------- */
  function wind(scene) {
    meadow(scene, -1.6);
    /* Windrad */
    scene.add(F.rect({ w: 0.12, h: 2.2, pos: [-1.6, -0.5], color: '#cfd8e6', radius: 0.04 }));
    const wheel = scene.add(F.group({ pos: [-1.6, 0.65] }));
    for (let i = 0; i < 4; i++) wheel.add(F.poly([[0, 0], [0.12, 0.2], [0.18, 0.95], [-0.1, 0.9]], { fill: ['#f0766a', '#ffd450', '#58b8e0', '#7ccc5c'][i], rot: i * Math.PI / 2, glow: 0.1 }));
    wheel.add(F.disc({ r: 0.1, color: '#ffffff', glow: 0.1 }));
    /* Fahne */
    scene.add(F.rect({ w: 0.08, h: 2.4, pos: [0.2, -0.4], color: '#cfd8e6', radius: 0.03 }));
    const flag = scene.add(F.poly([[0, 0], [0.9, 0], [0.9, -0.5], [0, -0.5]], { fill: '#f0766a', stroke: '#ffd0c0', w: 0.03, pos: [0.24, 0.75] }));
    /* Baum */
    const t1 = tree(scene, 2.1, -1.5, 1.2);
    /* Luftströmung: Punkte ziehen von links nach rechts */
    const air = scene.add(F.cloud(40));
    const rnd = WW.random(417);
    const parts = Array.from({ length: 40 }, () => ({ y: -1.2 + rnd() * 3.4, p: rnd(), v: 0.5 + rnd() * 0.5 }));
    const gust = (t) => 0.25 + 0.75 * ease(0, 3, t);
    scene.label('Windrad', wheel, [0, -1.15, 0]);
    scene.label('Fahne', flag, [0.4, -0.55, 0]);
    scene.label('Baum', t1.g, [0, -0.3, 0]);
    return (t) => {
      const k = gust(t);
      wheel.rot = -t * 2.6 * k;
      const wave = (x, ph) => 0.07 * k * Math.sin(x * 7 - t * 7 + ph) * (x + 0.1);
      flag.points = [[0, 0], [0.3, wave(0.3, 0)], [0.6, wave(0.6, 0)], [0.9, wave(0.9, 0)], [0.9, -0.5 + wave(0.9, 0.3)], [0.6, -0.5 + wave(0.6, 0.3)], [0.3, -0.5 + wave(0.3, 0.3)], [0, -0.5]].map((p) => [p[0] * (1 - 0.1 * k), p[1] - p[0] * 0.1 * k]);
      t1.crown.pos = [Math.sin(t * 3) * 0.05 * k + 0.12 * k, 0.85]; t1.g.rot = -0.03 * k * Math.sin(t * 2.5) - 0.05 * k;
      parts.forEach((d, i) => {
        const f = (d.p + t * d.v * 0.3 * k) % 1;
        air.set(i, [mix(-3.4, 3.4, f), d.y + Math.sin(t * 2 + i) * 0.05], 0.22, '#e8f6ff', Math.sin(f * Math.PI) * 0.8 * k);
      });
    };
  }

  /* ---------- 4. Regenmesser ---------- */
  function regenmesser(scene) {
    const BOT = -1.55, MM = 0.15, X = -0.3;   /* 1 mm = 0.15 Einheiten */
    meadow(scene, -1.85);
    scene.add(F.path((ctx) => {
      /* Glas */
      ctx.fillStyle = 'rgba(180, 225, 255, 0.18)'; ctx.strokeStyle = 'rgba(220, 245, 255, 0.9)'; ctx.lineWidth = 0.05; ctx.lineJoin = 'round';
      ctx.beginPath(); ctx.roundRect(-0.38, BOT, 0.76, 15.5 * MM, 0.08); ctx.fill(); ctx.stroke();
      /* Trichter */
      ctx.beginPath(); ctx.moveTo(-0.62, BOT + 15.5 * MM + 0.42); ctx.lineTo(0.62, BOT + 15.5 * MM + 0.42); ctx.lineTo(0.38, BOT + 15.5 * MM); ctx.lineTo(-0.38, BOT + 15.5 * MM); ctx.closePath();
      ctx.fillStyle = 'rgba(180, 225, 255, 0.25)'; ctx.fill(); ctx.stroke();
      /* Skala */
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)'; ctx.lineWidth = 0.025;
      for (let mm = 0; mm <= 15; mm++) { const y = BOT + mm * MM, len = mm % 5 === 0 ? 0.26 : 0.13; ctx.beginPath(); ctx.moveTo(0.38, y); ctx.lineTo(0.38 - len, y); ctx.stroke(); }
    }, { pos: [X, 0], order: 1 }));
    [0, 5, 10, 15].forEach((mm) => scene.add(F.text(String(mm), { pos: [X + 0.62, BOT + mm * MM], size: 0.2, color: '#e8f6ff' })));
    scene.add(F.text('Millimeter (mm)', { pos: [X, BOT - 0.22], size: 0.22, color: '#e8f6ff' }));
    const water = scene.add(F.rect({ w: 0.7, h: 0.01, pos: [X, BOT], color: '#4aa8e8', glow: 0.2, shine: 0.25 }));
    const marker = scene.add(F.disc({ r: 0.001, pos: [X + 0.5, BOT], glow: 0 }));
    const lab = scene.label('0 mm', marker, [0.85, 0, 0]);
    /* Wolke und Regen */
    scene.add(F.path((ctx) => { puffs(ctx, -0.3, 0, 1.3, DARK); puffs(ctx, 0.55, -0.05, 1.1, '#6a7890'); }, { pos: [X, 2.0] }));
    const seeds = Array.from({ length: 16 }, (_, i) => ({ x: ((i * 37) % 100) / 100 - 0.5, p: (i * 0.137) % 1 }));
    let now = 0;
    /* Tropfen fallen von der Wolke in den Trichter, bis der Regen aufhört */
    scene.add(F.path((ctx) => {
      if (now > 9.4) return;
      ctx.strokeStyle = RAIN; ctx.lineWidth = 0.045; ctx.lineCap = 'round';
      seeds.forEach((d) => {
        const f = (d.p + now * 0.9) % 1, y = mix(1.55, BOT + 15.5 * MM + 0.55, f), x = X + d.x;
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 0.04, y + 0.16); ctx.stroke();
      });
    }, { order: 2 }));
    let lastShown = -1;
    return (t) => {
      now = t;
      const level = 12 * ease(1, 9, t);
      water.h = Math.max(0.01, level * MM); water.pos[1] = BOT + water.h / 2;
      marker.pos[1] = BOT + level * MM;
      const shown = Math.round(level);
      if (shown !== lastShown) { lastShown = shown; lab.setText(shown + ' mm'); }
    };
  }

  /* ---------- 5. Temperatur ---------- */
  function temperatur(scene) {
    const BOT = -1.6, TOP = 1.7, MIN = -10, MAX = 40, X = -1.7;
    const y = (c) => mix(BOT, TOP, (c - MIN) / (MAX - MIN));
    meadow(scene, -2.0);
    scene.add(F.path((ctx) => {
      ctx.fillStyle = 'rgba(235, 248, 255, 0.9)'; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 0.03;
      ctx.beginPath(); ctx.roundRect(-0.14, BOT, 0.28, TOP - BOT + 0.2, 0.14); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.arc(0, BOT - 0.12, 0.3, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = '#4a5a70'; ctx.lineWidth = 0.025;
      for (let c = MIN; c <= MAX; c += 5) { const yy = y(c), len = c % 10 === 0 ? 0.22 : 0.12; ctx.beginPath(); ctx.moveTo(0.14, yy); ctx.lineTo(0.14 + len, yy); ctx.stroke(); }
    }, { pos: [X, 0], order: -1 }));
    for (let c = MIN; c <= MAX; c += 10) scene.add(F.text(String(c), { pos: [X + 0.62, y(c)], size: 0.2, color: '#e8f6ff' }));
    scene.add(F.text('°C', { pos: [X, TOP + 0.45], size: 0.26, color: '#ffd0a0' }));
    const bulb = scene.add(F.disc({ r: 0.2, pos: [X, BOT - 0.12], color: '#e04a3a', glow: 0.3, order: 2 }));
    const col = scene.add(F.rect({ w: 0.12, h: 0.2, pos: [X, BOT], color: '#e04a3a', glow: 0.25, radius: 0.05, order: 2 }));
    const keys = [[0, -5], [2.2, -5], [4.2, 12], [6.2, 12], [8.4, 28]];
    const temp = (t) => { for (let i = 1; i < keys.length; i++) if (t <= keys[i][0]) { const [t0, a] = keys[i - 1], [t1, b] = keys[i]; return mix(a, b, ease(t0, t1, t)); } return 28; };
    const rows = [['snow', 'Winter', '−5 °C', 0.4], ['partly', 'Frühling', '12 °C', 4.3], ['sun', 'Sommer', '28 °C', 8.3]].map(([kind, name, deg], i) => {
      const g = scene.add(F.group({ pos: [0.9, 1.0 - i * 1.25] }));
      g.add(F.rect({ w: 2.7, h: 1.0, radius: 0.14, color: 'rgba(30, 60, 100, 0.35)', stroke: 'rgba(200, 230, 255, 0.55)', strokeW: 0.03 }));
      g.add(F.path((ctx) => icon(ctx, kind), { pos: [-0.9, 0], scale: 0.95 }));
      g.add(F.text(name, { pos: [0.2, 0.15], size: 0.27, color: '#fff4e4' }));
      g.add(F.text(deg, { pos: [0.2, -0.22], size: 0.3, color: '#ffd0a0' }));
      return g;
    });
    return (t) => {
      const c = temp(t);
      col.h = y(c) - BOT + 0.05; col.pos[1] = BOT + col.h / 2;
      bulb.alpha = 1;
      rows.forEach((g, i) => { const s = [0.4, 4.3, 8.3][i]; g.alpha = 0.3 + 0.7 * ease(s, s + 0.6, t); });
    };
  }

  /* ---------- 6. Gewitter ---------- */
  function gewitter(scene) {
    meadow(scene, -1.75);
    const CX = 1.4, CHILD = -1.6;
    scene.add(F.path((ctx) => { puffs(ctx, -0.5, 0, 1.5, '#4f5b70'); puffs(ctx, 0.5, -0.05, 1.3, '#5d6a80'); puffs(ctx, 1.3, 0, 1.1, '#4f5b70'); }, { pos: [0.5, 1.75] }));
    const shine = scene.add(F.rect({ w: 12, h: 8, color: 'rgba(255, 250, 220, 0.35)', pos: [0, 0], order: 5 }));
    shine.alpha = 0;
    const strike = scene.add(F.poly([[CX, 1.5], [CX - 0.15, 0.9], [CX + 0.1, 0.8], [CX - 0.25, 0.1], [CX + 0.05, 0.0], [CX - 0.2, -0.75], [CX, -1.7]], { stroke: '#fff6b0', w: 0.09, glow: 1, close: false, order: 3 }));
    strike.alpha = 0;
    /* Kind am Fenster der Hütte, einfach als Figur */
    const kid = scene.add(F.group({ pos: [CHILD, -1.55] }));
    kid.add(F.rect({ w: 0.34, h: 0.5, pos: [0, 0.05], color: '#58b8e0', radius: 0.12 }));
    kid.add(F.disc({ r: 0.18, pos: [0, 0.5], color: '#f4c8a0', glow: 0.05, flat: true }));
    scene.label('Du', kid, [0, -0.55, 0]);
    scene.label('Blitz', strike, [CX + 0.55, 0.6, 0]);
    const wave = scene.add(F.ring({ r: 0.01, pos: [CX, -1.5], color: '#ffe6c6', w: 0.04, glow: 0.4 }));
    const counter = scene.add(F.text('', { pos: [0, 0.4], size: 0.5, color: '#fff4e4' }));
    const result = scene.add(F.text('', { pos: [0, -0.35], size: 0.3, color: '#ffe2a0' }));
    const FLASH = 2.5, SPEED = 0.5;
    return (t) => {
      const f = t - FLASH;
      const bright = f > 0 && f < 0.5 ? (f < 0.12 ? 1 : (f < 0.2 ? 0.2 : (f < 0.28 ? 0.8 : Math.max(0, 1 - (f - 0.28) / 0.22)))) : 0;
      strike.alpha = f > 0 ? Math.max(bright, 0.22) : 0; shine.alpha = bright * 0.5;
      const r = Math.max(0, f) * SPEED;
      wave.visible = f > 0 && CX - r > CHILD - 0.1;
      wave.r = Math.max(0.01, r); wave.alpha = clamp(1 - r / 3.4) * 0.9;
      const arrived = CX - r <= CHILD;
      const sec = Math.floor(f);
      counter.setText(f > 0 && !arrived ? String(Math.max(0, sec) + 1 > 6 ? 6 : sec + 1) : arrived ? 'Rumms!' : '');
      result.setText(arrived ? '6 Sekunden : 3 = 2 Kilometer entfernt' : '');
    };
  }

  /* ---------- 7. Vorhersage ---------- */
  function vorhersage(scene) {
    scene.add(F.sparkles({ seed: 419, count: 12, spread: [3.4, 2.4], color: '#ffffff', alpha: 0.4 }));
    const days = [['Mo', 'sun', '22 °C'], ['Di', 'partly', '19 °C'], ['Mi', 'rain', '14 °C'], ['Do', 'thunder', '17 °C'], ['Fr', 'cloud', '16 °C']];
    const cards = days.map(([d, kind, deg], i) => {
      const g = scene.add(F.group({ pos: [-2.4 + i * 1.2, 0.2] }));
      g.add(F.rect({ w: 1.0, h: 2.0, radius: 0.14, color: 'rgba(30, 60, 100, 0.35)', stroke: 'rgba(200, 230, 255, 0.55)', strokeW: 0.03 }));
      g.add(F.text(d, { pos: [0, 0.72], size: 0.3, color: '#ffe2a0' }));
      g.add(F.path((ctx) => icon(ctx, kind), { pos: [0, 0.08], scale: 0.95 }));
      g.add(F.text(deg, { pos: [0, -0.65], size: 0.24, color: '#fff4e4' }));
      return g;
    });
    return (t) => cards.forEach((c, i) => { const a = ease(i * 0.9, i * 0.9 + 0.7, t); c.alpha = a; c.pos[1] = 0.2 - (1 - a) * 0.3; });
  }

  const view = { radius: 2.85, target: [0, 0] };

  WW.addLesson({
    section: 'erdkunde',
    topic: 'wetter',
    id: 'wetter',
    flat: true,
    title: 'Das Wetter',
    summary: 'Sonne, Wolken, Wind und Regen',
    view: { radius: 1.75 },
    art: (scene) => WW.find(WW.sections, 'erdkunde').topics.find((t) => t.id === 'wetter').art(scene),
    steps: [
      {
        title: 'Was ist Wetter?',
        text: '<p>Wenn du aus dem Fenster schaust, siehst du das <b>Wetter</b>: Scheint die Sonne? Gibt es Wolken, Wind, Regen oder Schnee?</p><p>Das Wetter kann sich schnell ändern. Heute ist es sonnig, morgen regnet es.</p>',
        fact: 'Das Wetter findet in der untersten Schicht der Luft statt. Sie ist nur etwa 10 Kilometer dick.',
        scene: arten, view,
      },
      {
        title: 'Wolken am Himmel',
        text: '<p>Wolken bestehen aus winzigen <b>Wassertröpfchen</b> oder Eiskristallen.</p><p>Es gibt viele Arten. <b>Schleierwolken</b> sind hoch und dünn. <b>Schäfchenwolken</b> sehen wie kleine Wattebäusche aus. <b>Haufenwolken</b> bedeuten oft schönes Wetter. Aus dunklen, dicken <b>Regenwolken</b> fällt bald Regen.</p>',
        fact: 'Eine ganz normale Wolke wiegt so viel wie hunderte Elefanten. Sie schwebt trotzdem, weil das Wasser darin so fein verteilt ist.',
        scene: wolken, view,
      },
      {
        title: 'Wind weht',
        text: '<p><b>Wind</b> ist Luft, die sich bewegt. Man sieht sie nicht, aber man sieht, was sie tut.</p><p>Ein <b>Windrad</b> dreht sich, eine <b>Fahne</b> flattert und ein Baum biegt sich. Der Wind entsteht, weil die Sonne die Luft ungleich warm macht. Warme Luft steigt, und kühlere Luft strömt nach.</p>',
        fact: 'Bei einem Sturm kann der Wind schneller wehen als ein Auto auf der Landstraße fährt.',
        scene: wind, view,
      },
      {
        title: 'Regen messen',
        text: '<p>Wie viel Regen ist gefallen? Das misst ein <b>Regenmesser</b>.</p><p>Der Regen läuft durch einen Trichter in ein Glas mit einer Skala. Man liest ab, wie hoch das Wasser steht. Die Einheit ist <b>Millimeter</b> (mm).</p>',
        fact: '1 Millimeter Regen heißt: Auf jedem Quadratmeter liegt ein Liter Wasser, so viel wie in einer Trinkflasche.',
        scene: regenmesser, view,
      },
      {
        title: 'Warm und kalt',
        text: '<p>Wie warm es ist, misst ein <b>Thermometer</b>. Die Wärme zeigt man in <b>Grad Celsius</b> an, kurz °C.</p><p>Eine Flüssigkeit im Röhrchen dehnt sich bei Wärme aus und steigt. Bei Kälte sinkt sie. Im Winter sind es oft unter 0 Grad, im Sommer manchmal über 30.</p>',
        fact: 'Bei 0 Grad gefriert Wasser zu Eis. Bei 100 Grad kocht es.',
        scene: temperatur, view,
      },
      {
        title: 'Blitz und Donner',
        text: '<p>Bei einem <b>Gewitter</b> blitzt und donnert es. Der Blitz und der Donner entstehen gleichzeitig. Das Licht ist aber viel schneller als der Schall.</p><p>Zähle die Sekunden zwischen Blitz und Donner. <b>Drei Sekunden</b> sind etwa <b>ein Kilometer</b>. So weißt du, wie weit das Gewitter weg ist.</p>',
        fact: 'Bei Gewitter bleib im Haus. Stell dich nie unter einen einzelnen Baum. Ein Blitz schlägt gern in hohe Dinge ein.',
        scene: gewitter, view, still: 16,
      },
      {
        title: 'Das Wetter von morgen',
        text: '<p>Wetterforscher heißen <b>Meteorologen</b>. Sie messen Wärme, Wind, Regen und Wolken an vielen Orten und fliegen auch mit Wetterballons.</p><p>Aus den Messungen berechnen sie die <b>Vorhersage</b>. Sie zeigen sie mit kleinen Bildern: Sonne, Wolke, Regen oder Gewitter. Probiere es selbst: Schreib jeden Tag das Wetter auf!</p>',
        fact: 'Die Vorhersage für die nächsten drei Tage stimmt meistens, für zwei Wochen nur noch ungefähr.',
        scene: vorhersage, view,
      },
    ],
  });
})(window.WW);
