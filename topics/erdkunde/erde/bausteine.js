/* Gemeinsame 2D-Bausteine für Erdkunde › Unsere Erde (WW.erde2d).
   Alle Bilder laufen auf der 2D-Bühne (WW.flat). Koordinaten: x rechts, y oben. */
(function (WW) {
  'use strict';
  const F = WW.flat;
  const { clamp, mix, smooth } = WW;
  const TAU = Math.PI * 2;
  const DEG = Math.PI / 180;
  const TILT = 23.44 * DEG;
  const LAT_DE = 50 * DEG;   /* Breitengrad von Deutschland */

  /* Sonne mit Hof */
  function sun(scene, pos, r = 0.34) {
    const g = scene.add(F.group({ pos }));
    const halo = g.add(F.cloud(1));
    halo.set(0, [0, 0], r * 5.5, '#ffb030', 0.4);
    g.add(F.disc({ r, color: '#ffd450', glow: 0.9, flat: true }));
    return g;
  }

  /* Kleine Figur (Kind); pos = Füße, rot dreht um die Füße (0 = steht aufrecht) */
  function child(scene, pos, { scale = 1, rot = 0, color = '#e8604a' } = {}) {
    const g = scene.add(F.group({ pos, rot, scale }));
    g.add(F.line([-0.04, 0.13], [-0.05, 0], { color: '#3a4a78', w: 0.05 }));
    g.add(F.line([0.04, 0.13], [0.05, 0], { color: '#3a4a78', w: 0.05 }));
    g.add(F.rect({ pos: [0, 0.25], w: 0.17, h: 0.24, color, radius: 0.06 }));
    g.add(F.disc({ pos: [0, 0.46], r: 0.075, color: '#f0b890', glow: 0, flat: true }));
    return g;
  }

  /* Sehr einfache Landflecken am Rand einer Kugel (Radius r): [Winkel in Grad, halbe Breite, Tiefe] */
  const COAST = [[90, 38, 0.3], [20, 22, 0.22], [-35, 30, 0.28], [-100, 25, 0.2], [155, 28, 0.24], [215, 20, 0.18]];
  function land(ctx, r, color = '#6cc058', hi = '#8ed46a') {
    COAST.forEach(([ang, half, depth], k) => {
      const a0 = (ang - half) * DEG, a1 = (ang + half) * DEG, n = 14;
      [[color, 1], [hi, 0.55]].forEach(([c, sc]) => {
        ctx.fillStyle = c;
        ctx.beginPath();
        for (let i = 0; i <= n; i++) { const a = mix(a0, a1, i / n); ctx.lineTo(Math.cos(a) * r * 1.01, Math.sin(a) * r * 1.01); }
        for (let i = n; i >= 0; i--) {
          const u = i / n, a = mix(a0, a1, u);
          const d = depth * sc * Math.sin(u * Math.PI) * (0.75 + 0.25 * Math.sin(u * 9 + k * 2));
          ctx.lineTo(Math.cos(a) * r * (1 - d), Math.sin(a) * r * (1 - d));
        }
        ctx.closePath(); ctx.fill();
      });
    });
  }

  /* Eine Kugel mit Meer, Hof und Land (für die Schritte, in denen kein Tag-Nacht-Bild gebraucht wird) */
  function planet(scene, { pos = [0, 0], r = 1, land: withLand = true, order = 0 } = {}) {
    return scene.add(F.path((ctx) => {
      const halo = ctx.createRadialGradient(0, 0, r, 0, 0, r * 1.22);
      halo.addColorStop(0, 'rgba(150,215,255,0.45)'); halo.addColorStop(1, 'rgba(150,215,255,0)');
      ctx.fillStyle = halo; ctx.beginPath(); ctx.arc(0, 0, r * 1.22, 0, TAU); ctx.fill();
      const ocean = ctx.createRadialGradient(-r * 0.35, r * 0.4, r * 0.1, 0, 0, r);
      ocean.addColorStop(0, '#7ccaf4'); ocean.addColorStop(0.5, '#2f8ad0'); ocean.addColorStop(1, '#1a4f8a');
      ctx.fillStyle = ocean; ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.fill();
      if (withLand) land(ctx, r);
    }, { pos, order }));
  }

  /* ---------- Kugel von der Seite mit Tag und Nacht ----------
     o: { pos, r, tilt (+ = Nordpol nach rechts, Bogenmaß), spin, sun: [x, y] Richtung zur Sonne,
          lats: [{ lat (Grad), color?, w? }], grid, night (0..1), pins: [{ lat, lon, color }] }
     Liefert g: g.node (zum Bewegen), g.set({...}), g.point(lat, lon) → [x, y, tief], g.tipN, g.tipS (Gruppen am Achsenende) */
  function globe(scene, o = {}) {
    const g = {
      r: o.r || 1, tilt: o.tilt || 0, spin: o.spin || 0, sun: o.sun || [-1, 0], night: o.night === undefined ? 1 : o.night,
      lats: o.lats || [], grid: o.grid !== false, pins: o.pins || [], axis: o.axis !== false,
    };
    g.node = scene.add(F.path((ctx) => draw(ctx, g), { pos: o.pos || [0, 0], order: o.order || 0 }));
    g.tipN = scene.add(F.group({ pos: [0, 0] }));
    g.tipS = scene.add(F.group({ pos: [0, 0] }));
    /* Punkt auf der Kugel in Bildkoordinaten relativ zur Mitte; z > 0: auf der Vorderseite */
    g.point = (lat, lon) => {
      const c = Math.cos(g.tilt), s = Math.sin(g.tilt), cl = Math.cos(lat), sl = Math.sin(lat), l = lon + g.spin;
      const x = cl * Math.cos(l), y = sl, z = cl * Math.sin(l);
      return [(x * c + y * s) * g.r, (-x * s + y * c) * g.r, z];
    };
    g.lit = (X, Y) => X * g.sun[0] + Y * g.sun[1] > 0;
    g.place = () => {
      const p = g.node.pos, s = Math.sin(g.tilt), c = Math.cos(g.tilt), L = g.r * 1.38;
      g.tipN.pos = [p[0] + s * L, p[1] + c * L, 0];
      g.tipS.pos = [p[0] - s * L, p[1] - c * L, 0];
    };
    g.place();
    /* Anteil des Breitenkreises im Licht = Länge des Tages in Stunden */
    g.dayHours = (lat) => {
      let n = 0; const N = 360;
      for (let i = 0; i < N; i++) { const p = g.point(lat, (i + 0.5) / N * TAU - g.spin); if (g.lit(p[0], p[1])) n++; }
      return n / N * 24;
    };
    return g;
  }

  function circle(ctx, g, lat, w, neutral) {
    const N = 90, R = g.r;
    let prev = null;
    ctx.lineCap = 'round';
    for (let i = 0; i <= N; i++) {
      const p = g.point(lat, i / N * TAU - g.spin);
      if (prev) {
        const front = (p[2] + prev[2]) > 0, lit = g.lit((p[0] + prev[0]) / 2, (p[1] + prev[1]) / 2);
        const a = front ? 1 : 0.2;
        ctx.strokeStyle = neutral ? `rgba(235,245,255,${0.45 * a})` : lit ? `rgba(255,214,90,${a})` : `rgba(120,160,255,${a})`;
        ctx.lineWidth = w;
        ctx.beginPath(); ctx.moveTo(prev[0], prev[1]); ctx.lineTo(p[0], p[1]); ctx.stroke();
      }
      prev = p;
    }
    return R;
  }

  function draw(ctx, g) {
    const R = g.r, s = Math.sin(g.tilt), c = Math.cos(g.tilt);
    const halo = ctx.createRadialGradient(0, 0, R * 0.95, 0, 0, R * 1.28);
    halo.addColorStop(0, 'rgba(140,210,255,0.4)'); halo.addColorStop(1, 'rgba(140,210,255,0)');
    ctx.fillStyle = halo; ctx.beginPath(); ctx.arc(0, 0, R * 1.28, 0, TAU); ctx.fill();
    const ocean = ctx.createRadialGradient(g.sun[0] * R * 0.4, g.sun[1] * R * 0.4, R * 0.1, 0, 0, R * 1.05);
    ocean.addColorStop(0, '#7ccaf4'); ocean.addColorStop(0.55, '#2f8ad0'); ocean.addColorStop(1, '#1a4f8a');
    ctx.fillStyle = ocean; ctx.beginPath(); ctx.arc(0, 0, R, 0, TAU); ctx.fill();
    if (g.night > 0) {
      ctx.save(); ctx.beginPath(); ctx.arc(0, 0, R, 0, TAU); ctx.clip();
      const sh = ctx.createLinearGradient(g.sun[0] * R * 0.12, g.sun[1] * R * 0.12, -g.sun[0] * R * 0.22, -g.sun[1] * R * 0.22);
      sh.addColorStop(0, 'rgba(4,8,36,0)'); sh.addColorStop(1, `rgba(4,8,36,${0.74 * g.night})`);
      ctx.fillStyle = sh; ctx.fillRect(-R, -R, 2 * R, 2 * R);
      ctx.restore();
    }
    if (g.grid) circle(ctx, g, 0, R * 0.018, true);
    g.lats.forEach((l) => circle(ctx, g, l.lat * DEG, l.w || R * 0.04, l.neutral));
    if (g.axis) {
      /* Achse: außerhalb kräftig, innen blass */
      ctx.lineCap = 'round';
      ctx.strokeStyle = 'rgba(232,216,168,0.3)'; ctx.lineWidth = R * 0.03;
      ctx.beginPath(); ctx.moveTo(-s * R, -c * R); ctx.lineTo(s * R, c * R); ctx.stroke();
      ctx.strokeStyle = '#e8d8a8'; ctx.lineWidth = R * 0.04;
      ctx.beginPath(); ctx.moveTo(s * R, c * R); ctx.lineTo(s * R * 1.38, c * R * 1.38); ctx.moveTo(-s * R, -c * R); ctx.lineTo(-s * R * 1.38, -c * R * 1.38); ctx.stroke();
      ctx.fillStyle = '#ffe48a';
      ctx.beginPath(); ctx.arc(s * R * 1.38, c * R * 1.38, R * 0.07, 0, TAU); ctx.fill();
    }
    g.pins.forEach((p) => {
      const q = g.point(p.lat * DEG, p.lon);
      if (q[2] <= 0) return;
      ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(q[0], q[1], R * 0.095, 0, TAU); ctx.fill();
      ctx.fillStyle = p.color || '#e8604a'; ctx.beginPath(); ctx.arc(q[0], q[1], R * 0.065, 0, TAU); ctx.fill();
    });
  }

  /* ---------- Kleine Landschaftsbilder (Kacheln) ----------
     st: { sky: [oben, unten], sun, clouds, ground, snow, flakes, rain, tree: 'fir'|'palm'|'acacia', leaf, hat, dry }
     Alles ändert sich über st und wird bei jedem Bild neu gemalt. */
  function tile(scene, { pos, w = 2.6, h = 1.6 } = {}) {
    const st = { t: 0, sky: ['#58b6ec', '#cfeeff'], sun: 1, clouds: 0, ground: '#5f9c44', snow: 0, flakes: 0, rain: 0, tree: 'fir', leaf: 1, hat: 0, star: 1 };
    const gy = -h * 0.2;    /* Höhe der Bodenkante in der Kachel */
    const n = scene.add(F.path((ctx) => {
      ctx.save();
      F.rectClip ? F.rectClip(ctx, w, h) : (() => { ctx.beginPath(); ctx.rect(-w / 2, -h / 2, w, h); ctx.clip(); })();
      const sky = ctx.createLinearGradient(0, h / 2, 0, gy);
      sky.addColorStop(0, st.sky[0]); sky.addColorStop(1, st.sky[1]);
      ctx.fillStyle = sky; ctx.fillRect(-w / 2, gy, w, h / 2 - gy);
      if (st.sun > 0.02) {
        const sx = w * 0.3, sy = h * 0.22;
        const hz = ctx.createRadialGradient(sx, sy, 0.05, sx, sy, 0.6);
        hz.addColorStop(0, `rgba(255,208,80,${0.5 * st.sun})`); hz.addColorStop(1, 'rgba(255,208,80,0)');
        ctx.fillStyle = hz; ctx.beginPath(); ctx.arc(sx, sy, 0.6, 0, TAU); ctx.fill();
        ctx.globalAlpha = st.sun; ctx.fillStyle = '#ffd450'; ctx.beginPath(); ctx.arc(sx, sy, 0.17, 0, TAU); ctx.fill(); ctx.globalAlpha = 1;
      }
      if (st.clouds > 0.02) {
        ctx.globalAlpha = st.clouds; ctx.fillStyle = '#9fb0c4';
        [[-0.65, h * 0.25, 0.2], [-0.45, h * 0.22, 0.25], [-0.2, h * 0.26, 0.18], [0.45, h * 0.3, 0.2], [0.7, h * 0.27, 0.24], [0.95, h * 0.31, 0.16]].forEach(([x, y, r]) => { ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); });
        ctx.globalAlpha = 1;
      }
      /* Boden */
      ctx.fillStyle = st.ground; ctx.fillRect(-w / 2, -h / 2, w, h / 2 + gy);
      if (st.snow > 0.01) { ctx.globalAlpha = st.snow; ctx.fillStyle = '#f2f8ff'; ctx.fillRect(-w / 2, -h / 2, w, h / 2 + gy + 0.04); ctx.globalAlpha = 1; }
      /* Baum */
      const bx = -w * 0.12;
      if (st.tree === 'fir') {
        ctx.fillStyle = '#6a4830'; ctx.fillRect(bx - 0.04, gy - 0.06, 0.08, 0.2);
        [[0.0, 0.62, 0.34], [0.22, 0.5, 0.27], [0.42, 0.38, 0.2]].forEach(([y, wd, hh]) => {
          ctx.fillStyle = '#2f7a3c'; ctx.beginPath(); ctx.moveTo(bx - wd / 2, gy + 0.1 + y); ctx.lineTo(bx + wd / 2, gy + 0.1 + y); ctx.lineTo(bx, gy + 0.1 + y + hh); ctx.closePath(); ctx.fill();
          if (st.snow > 0.01) { ctx.globalAlpha = st.snow; ctx.fillStyle = '#f2f8ff'; ctx.beginPath(); ctx.moveTo(bx - wd * 0.2, gy + 0.1 + y + hh * 0.6); ctx.lineTo(bx + wd * 0.2, gy + 0.1 + y + hh * 0.6); ctx.lineTo(bx, gy + 0.1 + y + hh); ctx.closePath(); ctx.fill(); ctx.globalAlpha = 1; }
        });
        if (st.star > 0) { ctx.fillStyle = '#ffd450'; ctx.beginPath(); ctx.arc(bx, gy + 0.1 + 0.38 + 0.2 + 0.03, 0.045, 0, TAU); ctx.fill(); }
      } else if (st.tree === 'palm') {
        ctx.strokeStyle = '#8a6a44'; ctx.lineWidth = 0.08; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(bx, gy - 0.04); ctx.quadraticCurveTo(bx + 0.08, gy + 0.35, bx + 0.02, gy + 0.68); ctx.stroke();
        const tx = bx + 0.02, ty = gy + 0.68;
        ctx.strokeStyle = '#3f9a46'; ctx.lineWidth = 0.07;
        [[-0.45, -0.1], [-0.3, 0.12], [0.3, 0.12], [0.45, -0.1], [0, 0.2]].forEach(([dx, dy]) => { ctx.beginPath(); ctx.moveTo(tx, ty); ctx.quadraticCurveTo(tx + dx * 0.5, ty + dy + 0.18, tx + dx, ty + dy); ctx.stroke(); });
        if (st.hat > 0.02) {
          ctx.globalAlpha = st.hat; ctx.fillStyle = '#e04a3a';
          ctx.beginPath(); ctx.moveTo(tx - 0.11, ty + 0.05); ctx.lineTo(tx + 0.11, ty + 0.05); ctx.lineTo(tx + 0.08, ty + 0.27); ctx.closePath(); ctx.fill();
          ctx.fillStyle = '#ffffff'; ctx.fillRect(tx - 0.12, ty + 0.03, 0.24, 0.05);
          ctx.beginPath(); ctx.arc(tx + 0.08, ty + 0.29, 0.04, 0, TAU); ctx.fill(); ctx.globalAlpha = 1;
        }
      } else if (st.tree === 'acacia') {
        /* Schirmakazie */
        ctx.strokeStyle = '#6a4830'; ctx.lineWidth = 0.07; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(bx, gy - 0.04); ctx.lineTo(bx, gy + 0.42); ctx.stroke();
        ctx.fillStyle = st.leaf > 0.5 ? '#4f9a3c' : '#9a9a4c';
        ctx.beginPath(); ctx.ellipse(bx, gy + 0.5, 0.5, 0.13, 0, 0, TAU); ctx.fill();
      }
      /* Schnee- und Regenstriche */
      if (st.flakes > 0.02) {
        ctx.fillStyle = '#ffffff'; ctx.globalAlpha = st.flakes;
        for (let i = 0; i < 26; i++) { const f = (i * 0.137 + st.t * 0.18) % 1; ctx.beginPath(); ctx.arc(-w / 2 + ((i * 0.381) % 1) * w + Math.sin(st.t * 2 + i) * 0.05, h / 2 - f * (h / 2 - gy), 0.028, 0, TAU); ctx.fill(); }
        ctx.globalAlpha = 1;
      }
      if (st.rain > 0.02) {
        ctx.strokeStyle = '#8fd0ff'; ctx.lineWidth = 0.025; ctx.lineCap = 'round'; ctx.globalAlpha = st.rain;
        for (let i = 0; i < 24; i++) { const f = (i * 0.173 + st.t * 0.8) % 1, x = -w / 2 + ((i * 0.29) % 1) * w, y = h * 0.28 - f * (h * 0.28 - gy + 0.02); ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 0.03, y - 0.14); ctx.stroke(); }
        ctx.globalAlpha = 1;
      }
      ctx.restore();
      ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 0.025; ctx.strokeRect(-w / 2, -h / 2, w, h);
    }, { pos }));
    st.node = n;
    scene.onUpdate((t) => { st.t = t; });
    return st;
  }

  /* Deklination der Sonne (Höhe über dem Äquator) an Tag d des Jahres (0 = 1. Januar) in Bogenmaß */
  const decl = (d) => TILT * Math.sin(TAU * (d - 80) / 365);
  /* Höhe der Mittagssonne bei Breite lat (Bogenmaß) */
  const noonHeight = (lat, d) => Math.PI / 2 - Math.abs(lat - decl(d));
  /* Länge des Tages in Stunden (ohne Dämmerung) */
  const dayHours = (lat, d) => 2 * Math.acos(clamp(-Math.tan(lat) * Math.tan(decl(d)), -1, 1)) / (15 * DEG);

  /* Kleiner Stern für den Polarstern */
  function star(scene, pos, size = 0.2) {
    return scene.add(F.path((ctx) => {
      ctx.fillStyle = '#fff2b0'; ctx.shadowColor = '#ffe48a'; ctx.shadowBlur = 0.4 * ctx.k * 0.3;
      ctx.beginPath();
      for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, r = i % 2 ? size * 0.28 : size; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
      ctx.closePath(); ctx.fill();
    }, { pos }));
  }

  WW.erde2d = { sun, child, planet, globe, tile, star, land, TAU, DEG, TILT, LAT_DE, decl, noonHeight, dayHours };
})(window.WW);
