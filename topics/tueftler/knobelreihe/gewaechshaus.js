/* Tüftler-Raum › Gewächshaus: Stromkreise bauen, damit eine Pflanze Licht und Wind bekommt.
   Werkbank und Rechnung stammen vom Stromlabor (WW.circuit.play); hier kommen die Pflanze und die Stufen dazu. */
(function (WW) {
  'use strict';
  const G = WW.garden;
  const TAU = Math.PI * 2;
  const NAME = 'Gewächshaus';

  if (WW.speech) WW.speech.known(WW.lab.riddleTexts(G.LEVELS), NAME);

  /* Eine Pflanze im Topf: ohne Licht hängt sie, mit Licht steht sie, mit Wind wiegt sie sich, mit beidem blüht sie. */
  const smooth = { light: 0, wind: 0 };
  function plant(ctx, { W, H, parts, res, time, calm }) {
    const base = G.plantAt(W, H), s = G.state(parts, res);
    smooth.light += (Math.min(1, s.light) - smooth.light) * 0.12;
    smooth.wind += (Math.min(1, s.wind) - smooth.wind) * 0.12;
    const L = smooth.light, Wd = smooth.wind;
    const sway = calm ? 0 : Math.sin(time * 4) * 14 * Wd;
    const lean = (1 - L) * 38;   /* Dunkelheit: der Stängel hängt zur Seite */
    ctx.save();
    ctx.lineCap = ctx.lineJoin = 'round';
    /* Licht der Lampe */
    if (L > 0.05) {
      const g = ctx.createRadialGradient(base.x, base.y - 120, 10, base.x, base.y - 120, 170);
      g.addColorStop(0, `rgba(255, 230, 140, ${0.28 * L})`); g.addColorStop(1, 'rgba(255, 230, 140, 0)');
      ctx.fillStyle = g; ctx.fillRect(base.x - 180, base.y - 300, 360, 340);
    }
    /* Topf */
    ctx.fillStyle = '#b5683c'; ctx.beginPath(); ctx.moveTo(base.x - 38, base.y - 42); ctx.lineTo(base.x + 38, base.y - 42); ctx.lineTo(base.x + 28, base.y); ctx.lineTo(base.x - 28, base.y); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#8a4a28'; ctx.fillRect(base.x - 42, base.y - 50, 84, 12);
    /* Stängel */
    const top = [base.x + lean + sway, base.y - 60 - 120 * (0.45 + 0.55 * L)];
    const mid = [base.x + lean * 0.3 + sway * 0.4, (base.y - 50 + top[1]) / 2];
    ctx.strokeStyle = L > 0.3 ? '#4fae5a' : '#8a9a5a'; ctx.lineWidth = 6 + 3 * Wd;
    ctx.beginPath(); ctx.moveTo(base.x, base.y - 50); ctx.quadraticCurveTo(mid[0], mid[1], top[0], top[1]); ctx.stroke();
    /* Blätter */
    ctx.fillStyle = L > 0.3 ? '#69cc6c' : '#9aa86a';
    for (const [t, side] of [[0.35, -1], [0.55, 1], [0.78, -1]]) {
      const x = base.x + (top[0] - base.x) * t * t, y = base.y - 50 + (top[1] - base.y + 50) * t;
      const droop = (1 - L) * 0.9, a = side * (0.5 - droop) + (calm ? 0 : Math.sin(time * 4 + t) * 0.25 * Wd);
      ctx.save(); ctx.translate(x, y); ctx.rotate(a + (side > 0 ? 0 : Math.PI));
      ctx.beginPath(); ctx.ellipse(24, 0, 26, 10, 0, 0, TAU); ctx.fill(); ctx.restore();
    }
    /* Blüte: nur mit Licht und Wind */
    if (L > 0.9 && Wd > 0.9) {
      ctx.fillStyle = '#ff8fb8';
      for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.ellipse(top[0] + Math.cos(i * TAU / 6) * 12, top[1] + Math.sin(i * TAU / 6) * 12, 9, 6, i * TAU / 6, 0, TAU); ctx.fill(); }
      ctx.fillStyle = '#ffe070'; ctx.beginPath(); ctx.arc(top[0], top[1], 7, 0, TAU); ctx.fill();
    }
    ctx.restore();
    /* Wind: Streifen vom Ventilator zur Pflanze */
    if (Wd > 0.05 && !calm) {
      ctx.save(); ctx.strokeStyle = `rgba(190, 230, 255, ${0.5 * Wd})`; ctx.lineWidth = 3; ctx.lineCap = 'round';
      for (const f of parts.filter((p) => p.kind === 'ventilator' && (res.live.get(p) || 0) > 0)) {
        for (let i = 0; i < 3; i++) {
          const x0 = f.x + 60 + ((time * 120 + i * 60) % 180), y = f.y + (i - 1) * 16;
          ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x0 + 26, y); ctx.stroke();
        }
      }
      ctx.restore();
    }
  }

  function playGarden(root, opts) {
    return WW.circuit.play(root, opts, { id: 'gewaechshaus', name: NAME, levels: G.LEVELS, kinds: ['batterie', 'lampe', 'ventilator', 'schalter', 'klammer', 'gummi'], decor: plant });
  }

  WW.addLesson({
    section: 'tueftler', topic: 'knobelreihe', id: 'gewaechshaus',
    title: NAME, tagline: 'Baue Stromkreise für Licht und Wind', play: playGarden,
  });
})(window.WW);
