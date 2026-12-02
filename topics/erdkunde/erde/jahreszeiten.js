/* Unterthema: Erdkunde › Unsere Erde › Warum gibt es Jahreszeiten?
   Alle Schritte laufen auf der 2D-Bühne. Nur das Vorschaubild (art) ist 3D. */
(function (WW) {
  'use strict';
  const { node, bubbles, smooth, mix, clamp, V, random } = WW;
  const F = WW.flat;
  const E = WW.erde2d;
  const { TAU, DEG, TILT, LAT_DE } = E;

  /* ---------- 1. Vier Jahreszeiten bei uns ---------- */
  const SEASONS = ['Frühling', 'Sommer', 'Herbst', 'Winter'];
  function vier(scene) {
    const GY = -1.45, SUNX = 0.95, TREEX = -1.15;
    const st = { y: 0, leaf: 0.2, color: '#8ed46a', snow: 0, bloom: 0 };
    /* Boden */
    scene.add(F.path((ctx) => {
      ctx.fillStyle = F.mix('#5f9c44', '#f2f8ff', st.snow);
      ctx.fillRect(-4, GY - 1.6, 8, 1.6);
    }, { order: -3 }));
    /* Sonnenbahn und Sonne (Höhe von Deutschland um die Mittagszeit) */
    const arc = scene.add(F.path((ctx) => {
      const d = 365 * (st.y + 79 / 365);
      const el = Math.max(0.15, E.noonHeight(LAT_DE, d));
      ctx.strokeStyle = 'rgba(255,214,120,0.45)'; ctx.lineWidth = 0.04; ctx.setLineDash([0.1, 0.1]); ctx.lineCap = 'round';
      ctx.beginPath();
      for (let i = 0; i <= 24; i++) { const a = i / 24 * Math.PI, x = SUNX - Math.cos(a) * 1.6, y = GY + 0.15 + Math.sin(a) * 2.3 * Math.sin(el); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
      ctx.stroke(); ctx.setLineDash([]);
    }, { order: -2 }));
    const sunItem = E.sun(scene, [0, 0], 0.3);
    /* Baum */
    const leaves = scene.add(F.cloud(60));
    const falling = scene.add(F.cloud(24));
    const r = random(77);
    const spots = Array.from({ length: 60 }, () => { const a = r() * TAU, d = Math.sqrt(r()) * 0.95; return [Math.cos(a) * d, 0.35 + Math.sin(a) * d * 0.8, r()]; });
    const drops = Array.from({ length: 24 }, () => ({ x: (r() - 0.5) * 1.8, p: r(), c: r() }));
    scene.add(F.path((ctx) => {
      ctx.strokeStyle = '#6a4830'; ctx.lineCap = 'round';
      ctx.lineWidth = 0.22; ctx.beginPath(); ctx.moveTo(TREEX, GY); ctx.lineTo(TREEX, GY + 1.05); ctx.stroke();
      ctx.lineWidth = 0.09;
      [[-0.55, 1.65], [0.55, 1.7], [-0.25, 1.9], [0.25, 1.95]].forEach(([x, y]) => { ctx.beginPath(); ctx.moveTo(TREEX, GY + 0.95); ctx.quadraticCurveTo(TREEX + x * 0.4, GY + 1.3, TREEX + x, GY + y); ctx.stroke(); });
      ctx.fillStyle = '#6a4830'; ctx.fillRect(TREEX - 0.07, GY - 0.02, 0.14, 0.1);
    }, { order: -1 }));
    const labelSun = scene.label('', [SUNX, 2.65]);
    const names = SEASONS.map((s, i) => scene.label(s, [-2.1 + i * 1.4, -2.0]));
    const lens = scene.label('', [0, -2.75]);
    return (t) => {
      const y = clamp((t - 0.5) / 15) * 0.9;
      st.y = y;
      const k = Math.min(3, Math.floor(y * 4));
      /* Laub, Farbe, Schnee */
      const spring = smooth(0, 0.22, y), autumn = smooth(0.5, 0.72, y);
      st.leaf = y < 0.5 ? mix(0.15, 1, spring) : mix(1, 0, autumn);
      st.color = F.mix(F.mix('#a0e07a', '#3f9a46', smooth(0, 0.3, y)), '#e0842c', autumn);
      st.snow = smooth(0.78, 0.9, y);
      st.bloom = y < 0.2 ? smooth(0.0, 0.08, y) * (1 - smooth(0.12, 0.2, y)) : 0;
      const d = 365 * (y + 79 / 365);
      const el = E.noonHeight(LAT_DE, d);
      const sp = [0, GY + 0.15 + 2.3 * Math.sin(Math.max(0.15, el))];
      sunItem.pos = [SUNX, sp[1]];
      leaves.alpha = 1;
      spots.forEach((s, i) => {
        const show = clamp(st.leaf * 1.3 - s[2] * 0.3, 0, 1);
        const pink = st.bloom > 0.02 && s[2] > 0.4;
        leaves.set(i, [TREEX + s[0], GY + 1.2 + s[1]], 0.5, pink ? '#ffb8d0' : st.color, show * (pink ? Math.max(0.5, st.bloom) : 1));
      });
      drops.forEach((p, i) => {
        const f = (p.p + t * 0.15) % 1;
        const on = autumn > 0.15 && st.snow < 0.2;
        falling.set(i, [TREEX + p.x + Math.sin(t * 2 + i) * 0.1, mix(GY + 2.2, GY + 0.05, f)], 0.22, p.c > 0.5 ? '#e0842c' : '#c8503a', on ? 0.9 : 0);
      });
      const day = Math.round(E.dayHours(LAT_DE, d));
      lens.setText(`${SEASONS[k]}: ${day} Stunden hell`);
      labelSun.setText(k === 1 ? 'Die Sonne steht hoch' : k === 3 ? 'Die Sonne steht tief' : 'Die Sonne steht mittel hoch');
      labelSun.target = [SUNX, sp[1] + 0.65];
      names.forEach((n, i) => { n.visible = y * 4 > i; });
    };
  }

  /* ---------- 2. Ein Jahr um die Sonne ---------- */
  const MONTHS = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
  const SEASON_OF = ['Winter', 'Winter', 'Frühling', 'Frühling', 'Frühling', 'Sommer', 'Sommer', 'Sommer', 'Herbst', 'Herbst', 'Herbst', 'Winter'];
  function abstand(scene) {
    const R = 2.0;
    E.sun(scene, [0, 0], 0.4);
    scene.add(F.ring({ r: R, w: 0.03, color: '#8c90c0', glow: 0.2 }));
    const on = (a, r = R) => [Math.cos(a) * r, Math.sin(a) * r];
    const g = E.globe(scene, { pos: on(0), r: 0.26, grid: false, axis: false, tilt: 0 });
    scene.label('Sonne', [0, 0.65]);
    scene.label('Anfang Januar: 147 Millionen km', on(0, R), [-0.1, 0.55]);
    scene.label('Anfang Juli: 152 Millionen km', on(Math.PI, R), [0.1, -0.55]);
    const read = scene.label('', [0, -2.55]);
    scene.label('Die Erde läuft gegen den Uhrzeigersinn', [0, 2.55]);
    return (t) => {
      const d = 365 * smooth(0.8, 13, t);
      const a = TAU * (d - 3) / 365;
      const p = on(a);
      g.node.pos = p;
      g.sun = [-Math.cos(a), -Math.sin(a)];
      const dist = 149.6 * (1 - 0.0167 * Math.cos(a));
      const m = Math.min(11, Math.floor(d / 30.5));
      read.setText(`${MONTHS[m]}: ${Math.round(dist)} Mio. km von der Sonne. Bei uns: ${SEASON_OF[m]}`);
    };
  }

  /* ---------- 3. Die Achse ist schief ---------- */
  function achse(scene) {
    const A = 2.15, B = 0.95;
    E.sun(scene, [0, 0.05], 0.34);
    scene.add(F.path((ctx) => {
      ctx.strokeStyle = 'rgba(140,144,192,0.7)'; ctx.lineWidth = 0.03; ctx.beginPath(); ctx.ellipse(0, 0.05, A, B, 0, 0, TAU); ctx.stroke();
    }, { order: -3 }));
    /* Vier Stellen im Jahr; die Achse zeigt überall zur selben Seite */
    const spots = [
      { name: 'März', sea: 'Frühling', a: Math.PI / 2, t: 1.2 },
      { name: 'Juni', sea: 'Sommer', a: Math.PI, t: 4.4 },
      { name: 'September', sea: 'Herbst', a: Math.PI * 1.5, t: 7.6 },
      { name: 'Dezember', sea: 'Winter', a: 0, t: 10.8 },
    ].map((s) => {
      const x = Math.cos(s.a) * A, y = 0.05 + Math.sin(s.a) * B, sc = 1 + Math.sin(s.a) * -0.18;
      const g = E.globe(scene, { pos: [x, y], r: 0.54 * sc, tilt: TILT, sun: V.norm([-x, -(y - 0.05) * 2.2, 0]).slice(0, 2), lats: [{ lat: 50, w: 0.045 }], grid: true, order: s.a > 0 && s.a < Math.PI ? -1 : 1 });
      const off = s.a === Math.PI / 2 ? [0, 1.0] : [0, -1.2 * sc];
      const l1 = scene.label(s.name, [x + off[0], y + off[1]]);
      const l2 = scene.label('Bei uns: ' + s.sea, [x + off[0], y + off[1] - 0.38]);
      return { s, g, l1, l2 };
    });
    scene.label('Nordpol', spots[1].g.tipN);
    const arrow = scene.add(F.arrow([-0.5, -1.65], [0.6, -1.7], { color: '#8fc8f0', w: 0.04, head: 0.2, glow: 0.3 }));
    return (t) => {
      spots.forEach(({ s, g, l1, l2 }) => {
        const a = smooth(s.t, s.t + 1, t);
        g.node.alpha = a; g.node.visible = a > 0.01;
        l1.visible = l2.visible = t > s.t + 0.5;
        g.place();
      });
      arrow.visible = false;
    };
  }

  /* ---------- 4. Steil oder flach ---------- */
  function steil(scene) {
    const GY = -1.35, RS = 1.9, W = 0.3;
    const panels = [
      { x: -0.55, elev: 16.6 * DEG, name: 'Winter', big: 'Die Sonne steht tief', note: 'Das Licht verteilt sich: schwach' },
      { x: 2.35, elev: 63.4 * DEG, name: 'Sommer', big: 'Die Sonne steht hoch', note: 'Das Licht bleibt gebündelt: stark' },
    ].map((p, i) => {
      const st = { e: 0, p: 0 };
      const sun = E.sun(scene, [0, 0], 0.26);
      const item = scene.add(F.path((ctx) => {
        const e = st.e, S = [p.x - Math.cos(e) * RS, GY + Math.sin(e) * RS];
        /* Weg der Sonne */
        ctx.strokeStyle = 'rgba(255,214,120,0.4)'; ctx.lineWidth = 0.04; ctx.setLineDash([0.1, 0.1]); ctx.beginPath();
        for (let k = 0; k <= 20; k++) { const ee = p.elev * Math.sin(k / 20 * Math.PI / 2); const x = p.x - Math.cos(ee) * RS, y = GY + Math.sin(ee) * RS; k ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
        ctx.stroke(); ctx.setLineDash([]);
        if (e < 0.05) return;
        /* Strahlenband: Breite W, trifft den Boden flach oder steil */
        const dir = [Math.cos(e), -Math.sin(e)], nrm = [Math.sin(e), Math.cos(e)];
        const hit = (o) => { const s0 = [S[0] + nrm[0] * o, S[1] + nrm[1] * o]; const k = (GY - s0[1]) / dir[1]; return [s0[0] + dir[0] * k, GY]; };
        const a = hit(-W / 2), b = hit(W / 2), sa = [S[0] - nrm[0] * W / 2, S[1] - nrm[1] * W / 2], sb = [S[0] + nrm[0] * W / 2, S[1] + nrm[1] * W / 2];
        ctx.fillStyle = 'rgba(255,214,120,0.3)'; ctx.beginPath(); ctx.moveTo(sa[0], sa[1]); ctx.lineTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.lineTo(sb[0], sb[1]); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = '#ffd27a'; ctx.lineWidth = 0.03;
        [[sa, a], [sb, b]].forEach(([u, v]) => { ctx.beginPath(); ctx.moveTo(u[0], u[1]); ctx.lineTo(v[0], v[1]); ctx.stroke(); });
        const lo = Math.min(a[0], b[0]), hi = Math.max(a[0], b[0]);
        ctx.fillStyle = `rgba(255,${Math.round(170 + 60 * Math.sin(e))},70,${0.4 + 0.6 * Math.sin(e)})`;
        ctx.fillRect(lo, GY - 0.04, hi - lo, 0.14);
      }, { order: 0 }));
      scene.add(F.rect({ pos: [p.x - 0.7, GY - 0.45], w: 3.1, h: 0.9, color: '#3c6048', radius: 0.08, shine: 0.1, order: -2 }));
      scene.label(`${p.name}: ${p.big}`, [p.x - 0.75, 1.85]);
      const note = scene.label(p.note, [p.x - 0.5, GY - 0.75]);
      return { p, st, sun, note };
    });
    return (t) => panels.forEach(({ p, st, sun, note }) => {
      const f = smooth(0.8, 7, t);
      st.e = p.elev * Math.sin(f * Math.PI / 2);
      sun.pos = [p.x - Math.cos(st.e) * RS, GY + Math.sin(st.e) * RS];
      sun.visible = st.e > 0.03;
      note.visible = t > 7.2;
    });
  }

  /* ---------- 5. Vier besondere Tage ---------- */
  function tage(scene) {
    const days = [
      { x: -2.1, tilt: 0, date: '20. März', sea: 'Frühling', h: 12 },
      { x: -0.7, tilt: -TILT, date: '21. Juni', sea: 'Sommer', h: 16 },
      { x: 0.7, tilt: 0, date: '23. September', sea: 'Herbst', h: 12 },
      { x: 2.1, tilt: TILT, date: '21. Dezember', sea: 'Winter', h: 8 },
    ];
    scene.add(F.arrow([-2.9, 2.0], [2.9, 2.0], { color: '#ffd27a', w: 0.05, head: 0.25, glow: 0.5 }));
    scene.label('Sonnenlicht', [-2.3, 2.1]);
    const items = days.map((d, i) => {
      const g = E.globe(scene, { pos: [d.x, 0.3], r: 0.6, tilt: d.tilt, lats: [{ lat: 50, w: 0.06 }], pins: [{ lat: 50, lon: 0, color: '#e8604a' }] });
      const a = scene.label(d.sea, [d.x, 1.05]);
      const b = scene.label(d.date, [d.x, -0.65]);
      const c = scene.label(`${Math.round(g.dayHours(LAT_DE))} Std.`, [d.x, -1.05]);
      return { d, g, a, b, c, t: 1 + i * 2.2 };
    });
    scene.label('Wie lange es in Deutschland hell ist', [0, -2.1]);
    return (t) => items.forEach(({ d, g, a, b, c, t: t0 }) => {
      const k = smooth(t0, t0 + 1, t);
      g.node.alpha = k; g.node.visible = k > 0.01;
      g.spin = (t - t0) * 1.0;
      a.visible = b.visible = c.visible = t > t0 + 0.7;
    });
  }

  const holderArt = (rotZ, sunDir, seed) => (scene) => {
    const holder = scene.add(node({ rot: [0.1, 0, rotZ], scale: 1.15 }));
    const e = holder.add(WW.models.earth({ sunDir: V.norm(sunDir) }));
    WW.kit.rod(holder, [0, -1.4, 0], [0, 1.4, 0], 0.025, '#d8c898', 'flat');
    scene.add(bubbles({ count: 40, inner: 2.4, outer: 5, size: 0.1, color: '#ffffff', seed, kind: 'glow' }));
    return (t) => { e.rot[1] = t * 0.35; };
  };

  WW.addLesson({
    section: 'erdkunde',
    topic: 'erde',
    id: 'jahreszeiten',
    flat: true,
    title: 'Warum gibt es Jahreszeiten?',
    summary: 'Die schiefe Erdachse macht Sommer und Winter',
    view: { radius: 1.65, pitch: 0.12 },
    art: holderArt(0.41, [-0.9, 0.1, 0.4], 431),
    steps: [
      {
        title: 'Vier Jahreszeiten bei uns',
        text: '<p>In Deutschland gibt es <b>vier Jahreszeiten</b>: Frühling, Sommer, Herbst und Winter.</p><p>Im Sommer sind die Tage <b>lang und warm</b>. Im Winter sind sie <b>kurz und kalt</b>. Dazwischen wird es langsam wärmer oder kälter. Aber warum wechselt das?</p>',
        fact: 'Die Sonne steht im Sommer mittags viel höher am Himmel als im Winter. Das siehst du am Baum und an der gestrichelten Bahn der Sonne.',
        scene: vier, still: 17, view: { radius: 3.05, target: [0, 0.1] },
      },
      {
        title: 'Eine Reise um die Sonne',
        text: '<p>Die Erde wandert in <b>einem Jahr</b> einmal um die Sonne.</p><p>Man könnte denken: Im Sommer ist sie der Sonne näher, im Winter weiter weg. Das stimmt <b>nicht</b>! Ihr Weg ist fast ein Kreis. Der Abstand ändert sich kaum.</p>',
        fact: 'Anfang Januar ist die Erde der Sonne am nächsten, und trotzdem ist bei uns Winter. Die Zahlen im Bild sind ungefähr, die Erde und die Sonne sind viel kleiner gezeichnet.',
        scene: abstand, still: 15, view: { radius: 3, target: [0, 0] },
      },
      {
        title: 'Die Erdachse ist schief',
        text: '<p>Die Erde dreht sich um eine Linie durch Nordpol und Südpol: die <b>Erdachse</b>. Sie steht <b>schief</b>, etwa 23 Grad.</p><p>Auf ihrer ganzen Reise zeigt die Achse immer in <b>dieselbe Richtung</b>. Deshalb zeigt unser Teil der Erde im Juni <b>zur Sonne</b> und im Dezember <b>von ihr weg</b>.</p>',
        fact: 'Die Achse zeigt fast genau zum Polarstern. Ohne die schiefe Achse gäbe es keine Jahreszeiten, es wäre immer gleich.',
        scene: achse, still: 15, view: { radius: 3.05, target: [0, -0.2] },
      },
      {
        title: 'Steil oder flach',
        text: '<p>Im <b>Sommer</b> steht die Sonne hoch. Ihr Licht kommt <b>steil</b> an und wärmt den Boden stark. Die Tage sind lang.</p><p>Im <b>Winter</b> steht sie tief. Das Licht kommt <b>flach</b> an und verteilt sich auf eine größere Fläche. Es wärmt kaum, und die Tage sind kurz.</p>',
        fact: 'Probiere es mit einer Taschenlampe: Von oben leuchtet sie einen kleinen hellen Kreis. Hältst du sie schräg, wird der Fleck länger und blasser.',
        scene: steil, still: 15, view: { radius: 3, target: [0.4, 0.1] },
      },
      {
        title: 'Vier besondere Tage',
        text: '<p>Am <b>21. Juni</b> ist bei uns der längste Tag. Das ist der Sommeranfang. Am <b>21. Dezember</b> ist der kürzeste Tag. Das ist der Winteranfang.</p><p>Im <b>Frühling</b> und im <b>Herbst</b> steht die Achse seitlich zur Sonne. Dann sind Tag und Nacht <b>gleich lang</b>.</p>',
        fact: 'In Deutschland ist es am 21. Juni ungefähr 16 Stunden hell und am 21. Dezember nur etwa 8 Stunden. Der Frühlingsanfang ist am 20. oder 21. März, der Herbstanfang am 22. oder 23. September.',
        scene: tage, still: 15, view: { radius: 3.05, target: [0, 0.1] },
      },
    ],
  });
})(window.WW);
