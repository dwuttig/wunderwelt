/* Sachkunde – kleine Baukasten-Funktion für einfache Bilderfolgen auf der 2D-Bühne.
   WW.sach.pic([...Teile], { ... }) liefert eine Szene. Jedes Teil erscheint zu seiner Zeit `at`
   (Sekunden; fehlt sie, kommen die Teile nacheinander) und kann ein Schild (`label`) tragen.

   Teile (x, y in Szeneneinheiten, (0,0) = Bildmitte, y nach oben):
     { e: '🍞', x, y, size }              Bildzeichen (Emoji)
     { box: [w, h], x, y, color }        Rechteck mit runden Ecken
     { disc: r, x, y, color }            leuchtende Kugel; `lit: [[von, bis], …]` = leuchtet nur dann
     { arrow: [x1, y1, x2, y2], color }  Pfeil
     { line: [x1, y1, x2, y2], color, dash }  Linie
     { waves: true, x, y, color }        Wellen, die sich ausbreiten (Schall, Wärme)
     { bar: [w, h], x, y, color, fill: [von, bis, start, ende] }  Röhre, die sich füllt (0..1)
   Gemeinsam: at, until (verschwindet), label, ly (Schild-Abstand), from: [dx, dy] (fliegt von dort
   herein), move: { to: [x, y], t0, t1 } (wandert), bob (schwebt leicht). */
(function (WW) {
  'use strict';
  const F = WW.flat;
  const { smooth } = WW;
  const { number, sparkle } = WW.models.math;

  const dim = (hex, f = 0.3) => {
    const c = F.hex(hex).map((v) => Math.round(v * f));
    return '#' + c.map((v) => v.toString(16).padStart(2, '0')).join('');
  };

  function pic(parts, opts = {}) {
    const gap = opts.gap === undefined ? 0.7 : opts.gap;
    const start = opts.start === undefined ? 0.4 : opts.start;
    return (scene) => {
      let auto = 0;
      const live = parts.map((p) => {
        const at = p.at === undefined ? start + gap * auto++ : p.at;
        const x = p.x || 0, y = p.y || 0, size = p.size || 0.9;
        let node;
        if (p.e !== undefined) node = F.text(p.e, { size, pos: [x, y] });
        else if (p.box) node = F.rect({ pos: [x, y], w: p.box[0], h: p.box[1], color: p.color || '#a9d6e6', radius: p.radius === undefined ? 0.1 : p.radius, glow: 0.2, shine: 0.2, stroke: p.stroke });
        else if (p.disc) node = F.disc({ pos: [x, y], r: p.disc, color: p.lit ? dim(p.color, 0.28) : (p.color || '#ffb04e'), glow: p.lit ? 0 : 0.35 });
        else if (p.arrow) node = F.arrow([p.arrow[0], p.arrow[1]], [p.arrow[2], p.arrow[3]], { color: p.color || '#ffe8c0', w: p.w || 0.07 });
        else if (p.line) node = F.line([p.line[0], p.line[1]], [p.line[2], p.line[3]], { color: p.color || '#ffffff', w: p.w || 0.05, dash: p.dash });
        else if (p.waves) {
          const r = p.r || 1.1, col = p.color || '#ffe8c0';
          node = F.path(null, { pos: [x, y] });
          node.k = 0;
          node.draw = (ctx) => {
            for (let i = 0; i < 3; i++) {
              const f = (node.k * 0.5 + i / 3) % 1;
              ctx.strokeStyle = F.rgba(col, (1 - f) * 0.8);
              ctx.lineWidth = 0.05;
              ctx.beginPath(); ctx.arc(0, 0, 0.3 + f * r, 0, Math.PI * 2); ctx.stroke();
            }
          };
        } else if (p.bar) {
          const [w, h] = p.bar, col = p.color || '#ff6a5a';
          node = F.path(null, { pos: [x, y] });
          node.level = p.fill ? p.fill[2] : 1;
          node.draw = (ctx) => {
            ctx.fillStyle = 'rgba(255,255,255,0.16)';
            ctx.strokeStyle = 'rgba(255,255,255,0.6)';
            ctx.lineWidth = 0.04;
            ctx.beginPath(); ctx.rect(-w / 2, -h / 2, w, h); ctx.fill(); ctx.stroke();
            ctx.fillStyle = col;
            ctx.beginPath(); ctx.rect(-w / 2 + 0.04, -h / 2 + 0.04, w - 0.08, Math.max(0, (h - 0.08) * node.level)); ctx.fill();
          };
        } else throw new Error('pic: unbekanntes Teil');
        scene.add(node);
        const lab = p.label !== undefined ? number(scene, p.label, [x, y + (p.ly === undefined ? -size * 0.75 : p.ly), 0], p.cls || '') : null;
        return { p, node, lab, at, x, y };
      });
      sparkle(scene);
      return (t) => {
        live.forEach(({ p, node, lab, at, x, y }) => {
          const a = smooth(at, at + 0.5, t);
          const gone = p.until !== undefined && t >= p.until;
          node.visible = t >= at && !gone;
          node.alpha = a;
          node.scale = 0.75 + 0.25 * a;
          let px = x, py = y;
          if (p.from && t < at + 0.9) { const f = smooth(at, at + 0.9, t); px = x + p.from[0] * (1 - f); py = y + p.from[1] * (1 - f); }
          if (p.move) { const f = smooth(p.move.t0, p.move.t1, t); px = x + (p.move.to[0] - x) * f; py = y + (p.move.to[1] - y) * f; }
          if (p.bob) py += Math.sin(t * 2.2 + x) * 0.05;
          if (!p.arrow && !p.line) node.pos = [px, py, 0];
          if (p.waves) node.k = t - at;
          if (p.fill) node.level = p.fill[2] + (p.fill[3] - p.fill[2]) * smooth(p.fill[0], p.fill[1], t);
          if (p.lit) {
            const on = p.lit.some(([s, e]) => t >= s && t < e);
            node.color = on ? p.color : dim(p.color, 0.28);
            node.glow = on ? 0.9 : 0;
          }
          if (lab) { lab.visible = node.visible && t >= at + 0.35; if (p.move || p.from) lab.target = [px, py + (p.ly === undefined ? -(p.size || 0.9) * 0.75 : p.ly), 0]; }
        });
        return 0;
      };
    };
  }

  WW.sach = { pic, dim };
})(window.WW);

/* Bereich Sachkunde (in Sachsen „Sachunterricht“), Klasse 2 und 3.
   Grundlage: Lehrplan Grundschule Sachunterricht (Sachsen). Lernbereiche:
   Mein Körper und meine Gesundheit · Begegnungen mit Pflanzen und Tieren ·
   Phänomene der unbelebten Natur (Licht, Luft, Wetter, Wasser, Schwimmen, Schall) ·
   Raum und Zeit (Schulweg, Verkehr, Heimatort). */
(function (WW) {
  'use strict';
  const T = { section: 'sachkunde' };

  WW.addTopic({ ...T, id: 'koerper', title: 'Mein Körper und meine Gesundheit', summary: 'Sinne, Zähne und gesund leben', view: { radius: 2.05 },
    art: WW.showcase('bioHeart', { tilt: 0.2 }) });
  WW.addTopic({ ...T, id: 'pflanzen-tiere', title: 'Pflanzen und Tiere', summary: 'Getreide, Bäume und Tiere im Lebensraum', view: { radius: 1.8 },
    art: (scene) => {
      const f = scene.add(WW.models.flower({ pos: [0, -0.35, 0], scale: 1.05, rot: [0.55, 0, 0] }));
      scene.add(WW.bubbles({ count: 28, inner: 2.2, outer: 4.5, size: 0.22, color: '#eaffc8', seed: 141 }));
      return (t) => { f.rot[1] = t * 0.18; };
    } });
  WW.addTopic({ ...T, id: 'natur-erforschen', title: 'Natur erforschen', summary: 'Wetter, Wasser, Luft, Licht und mehr', view: { radius: 1.65 },
    art: WW.showcase('atom') });
  WW.addTopic({ ...T, id: 'heimat', title: 'Schulweg und Heimat', summary: 'Sicher unterwegs und mein Heimatort', view: { radius: 1.75 },
    art: WW.showcase('globe') });
})(window.WW);
