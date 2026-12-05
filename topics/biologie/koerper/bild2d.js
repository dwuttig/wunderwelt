/* Zeichenhilfen für die 2D-Entdeckungen im Körper-Thema (Fünf Sinne, Zähne).
   Alles in Szeneneinheiten, y zeigt nach oben. Nur für F.path-Zeichnungen. */
(function (WW) {
  'use strict';
  const F = WW.flat;
  const TAU = Math.PI * 2;
  const sm = WW.smooth;

  /* leuchtende Ellipse mit Farbverlauf und optionalem Rand */
  function puff(ctx, x, y, rx, ry, color, o = {}) {
    ctx.save(); ctx.translate(x, y); if (o.rot) ctx.rotate(o.rot); ctx.scale(rx, ry);
    const g = ctx.createRadialGradient(-0.3, 0.35, 0.05, 0, 0, 1);
    g.addColorStop(0, F.shade(color, o.lit === undefined ? 0.55 : o.lit)); g.addColorStop(0.55, color); g.addColorStop(1, F.shade(color, -0.3));
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, 1, 0, TAU); ctx.fill();
    if (o.rim) { ctx.lineWidth = (o.rimW || 0.05) / Math.max(rx, ry); ctx.strokeStyle = o.rim; ctx.stroke(); }
    ctx.restore();
  }

  /* dicke Linie mit runden Enden (Finger, Röhren, Wurzeln) */
  function capsule(ctx, a, b, w, color, rim) {
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    if (rim) { ctx.strokeStyle = rim; ctx.lineWidth = w * 1.18; ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke(); }
    ctx.strokeStyle = color; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
    ctx.strokeStyle = F.shade(color, 0.45); ctx.globalAlpha = 0.35 * (ctx.alpha0 === undefined ? 1 : ctx.alpha0);
    ctx.lineWidth = w * 0.25; ctx.beginPath(); ctx.moveTo(a[0] - w * 0.18, a[1]); ctx.lineTo(b[0] - w * 0.18, b[1]); ctx.stroke();
    ctx.globalAlpha = ctx.alpha0 === undefined ? 1 : ctx.alpha0;
  }

  /* weiche Kurve durch Punkte (Catmull-Rom); at(cv, f) liefert den Punkt beim Bruchteil f */
  function spline(pts, per = 10) {
    const out = [], n = pts.length - 1;
    for (let i = 0; i < n; i++) {
      const a = pts[Math.max(0, i - 1)], b = pts[i], c = pts[i + 1], d = pts[Math.min(n, i + 2)];
      for (let k = 0; k < per; k++) {
        const f = k / per;
        out.push([0, 1].map((j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * f + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * f * f + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * f * f * f)));
      }
    }
    out.push(pts[n].slice());
    const len = [0];
    for (let i = 1; i < out.length; i++) len.push(len[i - 1] + Math.hypot(out[i][0] - out[i - 1][0], out[i][1] - out[i - 1][1]));
    return { p: out, len, total: len[len.length - 1] };
  }
  function at(cv, f) {
    const d = Math.min(1, Math.max(0, f)) * cv.total;
    let i = 1;
    while (i < cv.len.length - 1 && cv.len[i] < d) i++;
    const s = cv.len[i] - cv.len[i - 1] || 1, u = Math.min(1, Math.max(0, (d - cv.len[i - 1]) / s));
    return [cv.p[i - 1][0] + (cv.p[i][0] - cv.p[i - 1][0]) * u, cv.p[i - 1][1] + (cv.p[i][1] - cv.p[i - 1][1]) * u];
  }
  /* Röhre entlang einer Kurve zeichnen */
  function pipe(ctx, cv, w, color, rim) {
    const trace = () => { ctx.beginPath(); cv.p.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); };
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    if (rim) { trace(); ctx.strokeStyle = rim; ctx.lineWidth = w * 1.2; ctx.stroke(); }
    trace(); ctx.strokeStyle = color; ctx.lineWidth = w; ctx.stroke();
  }

  /* Wert 0..1 für ein Zeitfenster [a, b] mit sanftem Ein- und Ausblenden */
  const pulse = (t, a, b, edge = 0.4) => sm(a, a + edge, t) * (1 - sm(b - edge, b, t));

  /* Gehirn-Symbol als Bild (Emoji) mit Leuchten dahinter */
  function brain(pos, size) {
    const g = F.group({ pos });
    const halo = g.add(F.disc({ r: size * 0.62, color: '#ff9ac0', glow: 0.5 }));
    g.add(F.text('🧠', { size, color: '#ffffff' }));
    g.halo = halo;
    return g;
  }

  /* Signalpunkte, die entlang einer Kurve wandern: set(t, stärke) */
  function signal(scene, cv, color = '#ffe08a', count = 5) {
    const c = scene.add(F.cloud(count, { order: 6 }));
    return (t, strength = 1, speed = 0.35) => {
      for (let i = 0; i < count; i++) {
        const f = (i / count + t * speed) % 1;
        c.set(i, at(cv, f), 0.32, color, strength * Math.sin(f * Math.PI));
      }
    };
  }

  WW.bio2d = { puff, capsule, spline, at, pipe, pulse, brain, signal, TAU };
})(window.WW);
