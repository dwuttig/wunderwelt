/* Unterthema: Mathematik › Die Uhr › Die Uhrzeit lesen
   Die Zeit einer Uhr ist eine einzige Zahl (Minuten seit 0 Uhr). Daraus folgen
   beide Zeiger, deshalb stehen sie immer genau richtig.
   Die Bilder laufen einmal ab und bleiben dann stehen. */
(function (WW) {
  'use strict';
  const { models, geo, node, mat, cloud, bubbles, V, clamp, smooth, mix, rgb } = WW;
  const { solid, once } = models;
  const { number, sparkle, reached } = models.math;

  const R = 1.75;
  const STEP = Math.PI / 30;                      /* eine Minute auf dem Zifferblatt */
  const polar = (angle, r, c, z = 0.12) => [c[0] + Math.sin(angle) * r, c[1] + Math.cos(angle) * r, z];

  /* ---------- Formen ---------- */

  const discGeo = () => once('ma-clock-disc', () => geo.lathe([[0.001, -0.14], [1, -0.14], [1, -0.14], [1, 0], [1, 0], [0.001, 0]], 72));
  const wedgeGeo = () => once('ma-clock-wedge', () => geo.computeNormals({
    pos: new Float32Array([0, 0, 0, Math.sin(STEP), Math.cos(STEP), 0, 0, 1, 0]),
    nrm: new Float32Array(9), idx: new Uint32Array([0, 1, 2]), dirty: true,
  }));
  const tickGeo = () => once('ma-clock-tick', () => geo.roundedBox(1, 1, 1, 0.3, 8));

  /* Flacher Zeiger, zeigt nach +y, Drehpunkt bei (0,0) */
  function handGeo(length, width) {
    return once(['ma-clock-hand', length, width].join('-'), () => {
      const outline = [[-width, -0.24], [width, -0.24], [width * 0.75, length - width * 2.6], [0, length], [-width * 0.75, length - width * 2.6]];
      const pos = [], idx = [];
      const tri = (a, b, c) => { const n = pos.length / 3; pos.push(...a, ...b, ...c); idx.push(n, n + 1, n + 2); };
      const at = (i, z) => [outline[i][0], outline[i][1], z];
      const d = 0.03;
      for (let i = 1; i < 4; i++) { tri(at(0, d), at(i, d), at(i + 1, d)); tri(at(0, -d), at(i + 1, -d), at(i, -d)); }
      for (let i = 0; i < 5; i++) {
        const j = (i + 1) % 5;
        tri(at(i, d), at(i, -d), at(j, -d));
        tri(at(i, d), at(j, -d), at(j, d));
      }
      return geo.computeNormals({ pos: new Float32Array(pos), nrm: new Float32Array(pos.length), idx: new Uint32Array(idx), dirty: true });
    });
  }

  const matHour = () => once('ma-clock-mhour', () => solid('#f2705a', '#ffc8b0', { emissive: 0.22 }));
  const matMinute = () => once('ma-clock-mminute', () => solid('#56c4ee', '#dcf6ff', { emissive: 0.22 }));
  const matTick = () => once('ma-clock-mtick', () => mat({ color: '#a8b4b8', flat: true }));
  const matGold = () => once('ma-clock-mgold', () => solid('#d89a50', '#ffe4b4', { emissive: 0.12 }));

  /* Uhr ohne Zahlen. set(minuten) stellt beide Zeiger. */
  function clock(scene, c = [0, 0]) {
    const root = scene.add(node({ pos: [c[0], c[1], 0] }));
    const faceMat = mat({ color: '#17304a', rim: '#203040', noise: 0.06, spec: 0.05 });
    root.add(node({ geo: discGeo(), mat: faceMat, pos: [0, 0, -0.03], rot: [Math.PI / 2, 0, 0], scale: [R, 1, R] }));
    root.add(node({ geo: once('ma-clock-rim', () => geo.torus(1, 0.045, 96, 12)), mat: matGold(), rot: [Math.PI / 2, 0, 0], scale: R }));
    const ticks = Array.from({ length: 60 }, (_, i) => {
      const big = i % 5 === 0;
      const p = polar(i * STEP, R * (big ? 0.885 : 0.905), [0, 0], 0);
      return root.add(node({ geo: tickGeo(), mat: matTick(), pos: p, rot: [0, 0, -i * STEP], scale: [big ? 0.05 : 0.022, big ? 0.15 : 0.085, 0.03] }));
    });
    const hour = root.add(node({ geo: handGeo(R * 0.52, 0.09), mat: matHour(), pos: [0, 0, 0.09] }));
    const minute = root.add(node({ geo: handGeo(R * 0.86, 0.055), mat: matMinute(), pos: [0, 0, 0.17] }));
    root.add(node({ geo: once('ma-clock-knob', () => geo.sphere(1, 20)), mat: matGold(), pos: [0, 0, 0.21], scale: [0.11, 0.11, 0.08] }));
    const set = (minutes) => {
      minute.rot[2] = -(minutes % 60) * STEP;
      hour.rot[2] = -((minutes / 720) % 1) * Math.PI * 2;
    };
    set(0);
    return { root, ticks, hour, minute, faceMat, set, c };
  }

  /* Zahlen 1..12 */
  const dial = (scene, c = [0, 0]) => Array.from({ length: 12 }, (_, i) =>
    number(scene, i + 1, polar((i + 1) * Math.PI / 6, R * 0.71, c)));

  /* Äußerer Ring mit weiteren Zahlen (Minuten oder Nachmittagsstunden) */
  const outer = (scene, values, c = [0, 0]) => values.map((v, i) =>
    number(scene, v, polar((i + 1) * Math.PI / 6, R * 1.22, c), 'cold'));

  /* ---------- 2D-Uhr (Canvas) ---------- */
  const TEAL = '#2f8a8e', RED = '#b8604e';
  const F2 = () => WW.flat;

  /* Uhr ohne Zahlen. set(minuten) stellt beide Zeiger. */
  function fclock(scene, c = [0, 0]) {
    const F = F2();
    const root = scene.add(F.group({ pos: [c[0], c[1], 0] }));
    const st = { faceColor: '#17304a', wedges: [], cutAngles: [], tickDone: -1 };
    root.add(F.path((ctx) => {
      ctx.shadowColor = '#d89a50'; ctx.shadowBlur = ctx.k * 0.12;
      ctx.beginPath(); ctx.arc(0, 0, R, 0, Math.PI * 2);
      ctx.fillStyle = st.faceColor; ctx.fill();
      ctx.shadowBlur = 0;
      ctx.strokeStyle = '#d89a50'; ctx.lineWidth = 0.09; ctx.stroke();
      ctx.strokeStyle = 'rgba(255,228,180,0.35)'; ctx.lineWidth = 0.02;
      ctx.beginPath(); ctx.arc(0, 0, R - 0.06, 0, Math.PI * 2); ctx.stroke();
    }, { order: 0 }));
    /* gefärbte Teile des Zifferblatts, minutenweise */
    root.add(F.path((ctx) => {
      st.wedges.forEach(({ from, to, color }) => {
        ctx.beginPath(); ctx.moveTo(0, 0);
        for (let i = from; i <= to; i++) ctx.lineTo(Math.sin(i * STEP) * R * 0.82, Math.cos(i * STEP) * R * 0.82);
        ctx.closePath(); ctx.fillStyle = color; ctx.globalAlpha = 0.85 * (ctx.alpha0 || 1); ctx.fill();
      });
    }, { order: 1 }));
    root.add(F.path((ctx) => {
      ctx.strokeStyle = '#e8b868'; ctx.lineWidth = 0.03; ctx.lineCap = 'round';
      st.cutAngles.forEach((a) => {
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.sin(a) * R * 0.82, Math.cos(a) * R * 0.82); ctx.stroke();
      });
    }, { order: 2 }));
    root.add(F.path((ctx) => {
      ctx.lineCap = 'round';
      for (let i = 0; i < 60; i++) {
        const big = i % 5 === 0;
        const r = R * (big ? 0.885 : 0.905), len = big ? 0.15 : 0.085;
        const sx = Math.sin(i * STEP), sy = Math.cos(i * STEP);
        const on = (i || 60) <= st.tickDone;
        ctx.strokeStyle = on ? '#ffbe4a' : '#a8b4b8';
        ctx.lineWidth = big ? 0.05 : 0.025;
        ctx.beginPath(); ctx.moveTo(sx * (r - len / 2), sy * (r - len / 2)); ctx.lineTo(sx * (r + len / 2), sy * (r + len / 2)); ctx.stroke();
      }
    }, { order: 3 }));
    const hand = (length, width, color, order) => root.add(F.path((ctx) => {
      const o = [[-width, -0.24], [width, -0.24], [width * 0.75, length - width * 2.6], [0, length], [-width * 0.75, length - width * 2.6]];
      ctx.shadowColor = color; ctx.shadowBlur = ctx.k * 0.1;
      ctx.beginPath(); o.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath();
      ctx.fillStyle = color; ctx.fill();
    }, { order }));
    const hour = hand(R * 0.52, 0.09, '#f2705a', 4);
    const minute = hand(R * 0.86, 0.055, '#56c4ee', 5);
    root.add(F.disc({ r: 0.11, color: '#d89a50', glow: 0, order: 6 }));
    const set = (minutes) => {
      minute.rot = (minutes % 60) * STEP;
      hour.rot = ((minutes / 720) % 1) * Math.PI * 2;
    };
    set(0);
    return { root, st, hour, minute, set, c };
  }

  /* Gefärbter Teil des Zifferblatts, minutenweise. show(von, bis, farbe) */
  function wedges(face) {
    return (from, to, color = TEAL) => {
      const a = Math.round(from), b = Math.min(60, Math.floor(to + 0.01));
      if (b > a) face.st.wedges.push({ from: a, to: b, color });
    };
  }
  const hideWedges = (face) => { face.st.wedges.length = 0; };

  /* Linien, die das Zifferblatt in Teile schneiden */
  const cuts = (face, angles) => { face.st.cutAngles = angles; };

  /* Zeit, die stückweise weiterläuft: [[t0, t1, ziel], ...] */
  const run = (t, start, parts) => parts.reduce((m, [t0, t1, to]) => mix(m, to, smooth(t0, t1, t)), start);
  const clockText = (minutes) => {
    const m = Math.floor(minutes + 0.05);
    return `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')} Uhr`;
  };

  /* Weicher Schein hinter einer Zahl */
  function spot(scene, color = '#ffb050') {
    const g = scene.add(F2().cloud(1));
    return (p, a = 0.6) => g.set(0, p, 1, color, a);
  }

  /* ---------- 1. Zifferblatt ---------- */
  function zifferblatt(scene) {
    const face = fclock(scene);
    const nums = dial(scene);
    const light = spot(scene);
    sparkle(scene, 311);
    return (t) => {
      const k = Math.floor((t - 0.8) / 0.65);
      nums.forEach((n, i) => { n.visible = i <= k; });
      const shown = clamp(k, 0, 11);
      light(polar((shown + 1) * Math.PI / 6, R * 0.71, [0, 0], 0.05), t > 0.8 ? 0.7 * (1 - smooth(8.8, 9.6, t)) : 0);
      face.hour.visible = face.minute.visible = t > 9;
      face.set(run(t, 0, [[9.4, 12, 130]]));
    };
  }

  /* ---------- 2. Kurzer Zeiger: volle Stunden ---------- */
  function stunden(scene) {
    const c = [0, -0.25];
    const face = fclock(scene, c);
    dial(scene, c);
    const top = number(scene, '12 Uhr', [0, 1.88, 0], 'big');
    const light = spot(scene, '#ff8a68');
    sparkle(scene, 312);
    return (t) => {
      const m = run(t, 0, [[1.2, 4.4, 180], [6.4, 10, 420]]);
      face.set(m);
      const h = Math.floor(m / 60 + 0.02);
      top.setText((h || 12) + ' Uhr');
      light(polar((h || 12) * Math.PI / 6, R * 0.71, c, 0.05), 0.65);
    };
  }

  /* ---------- 3. Langer Zeiger: Minuten ---------- */
  function minuten(scene) {
    const c = [0, -0.25];
    const face = fclock(scene, c);
    dial(scene, c);
    const show = wedges(face);
    const top = number(scene, '0 Minuten', [0, 1.88, 0], 'big');
    sparkle(scene, 313);
    return (t) => {
      const m = 60 * clamp((t - 1) / 9);
      const done = Math.floor(m + 0.02);
      face.set(m);
      hideWedges(face);
      show(0, done);
      face.st.tickDone = done;
      top.setText(done === 1 ? '1 Minute' : done + ' Minuten');
      scene.calc(reached(t, [0.4, 10.2, 11.2]));
    };
  }

  /* ---------- 4. Fünferschritte ---------- */
  function fuenfer(scene) {
    const face = fclock(scene);
    dial(scene);
    const ring = outer(scene, [5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55, 60]);
    const show = wedges(face);
    cuts(face, Array.from({ length: 12 }, (_, i) => i * Math.PI / 6));
    sparkle(scene, 314);
    return (t) => {
      const m = run(t, 180, [[1.2, 2.2, 185], [2.8, 3.8, 190], [4.4, 5.4, 195], [6, 7, 200]]);
      face.set(m);
      hideWedges(face);
      show(0, m - 180);
      ring.forEach((l, i) => { l.visible = i < 4 ? m - 180 >= (i + 1) * 5 - 0.1 : t > 10.4 + (i - 4) * 0.15; });
      scene.calc(reached(t, [0.4, 7.2, 8.6, 10]));
    };
  }

  /* ---------- 5. bis 7. Viertel nach, halb, Viertel vor ---------- */
  function quarterScene(scene, { start, parts, seed, extra }) {
    const c = [0, -0.25];
    const face = fclock(scene, c);
    dial(scene, c);
    const show = wedges(face);
    cuts(face, [0, Math.PI / 2, Math.PI, Math.PI * 1.5]);
    const top = number(scene, clockText(start), [0, 1.88, 0], 'big');
    const light = spot(scene);
    const more = extra(face, show, light);
    sparkle(scene, seed);
    return (t) => {
      const m = run(t, start, parts);
      face.set(m);
      top.setText(clockText(m));
      hideWedges(face);
      show(0, m - 180);
      more(t, m);
    };
  }

  const viertelNach = (scene) => quarterScene(scene, {
    start: 180, parts: [[1.5, 6, 195]], seed: 315,
    extra: (face, show, light) => (t) => {
      light(polar(Math.PI / 2, R * 0.71, face.c, 0.05), 0.7 * smooth(5.6, 6.4, t));
      scene.calc(reached(t, [0.4, 6.4, 8.6]));
    },
  });

  const halb = (scene) => quarterScene(scene, {
    start: 180, parts: [[1.5, 7, 210]], seed: 316,
    extra: (face, show, light) => (t) => {
      /* Die 4 leuchtet: auf sie läuft die Stunde zu */
      light(polar(Math.PI * 2 / 3, R * 0.71, face.c, 0.05), 0.75 * smooth(8, 9, t));
      scene.calc(reached(t, [0.4, 7.2, 8.8, 10.2]));
    },
  });

  const viertelVor = (scene) => quarterScene(scene, {
    start: 210, parts: [[1.2, 5, 225]], seed: 317,
    extra: (face, show, light) => (t) => {
      show(45, 45 + 15 * clamp((t - 6) / 2.4), RED);
      light(polar(Math.PI * 2 / 3, R * 0.71, face.c, 0.05), 0.75 * smooth(9, 10, t));
      scene.calc(reached(t, [5.2, 8.4, 9.4, 10.8]));
    },
  });

  /* ---------- 8. 24 Stunden ---------- */
  function tag(scene) {
    const face = fclock(scene);
    dial(scene);
    const ring = outer(scene, [13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24]);
    const round = number(scene, '', [0, -0.62, 0.2]);
    const light = spot(scene, '#ffd060');
    sparkle(scene, 318);
    return (t) => {
      const m = run(t, 0, [[1, 5.6, 720], [7, 10, 900]]);
      const h = m / 60;
      face.set(m);
      /* hell am Tag, dunkel in der Nacht */
      face.st.faceColor = WW.flat.mix('#101f38', '#2a6488', smooth(5, 9, h) * (1 - smooth(18, 21, h)));
      ring.forEach((l, i) => { l.visible = i < 3 ? h >= 13 + i - 0.03 : t > 10.4 + (i - 3) * 0.1; });
      round.setText(m <= 720.5 ? '1. Runde' : '2. Runde');
      light(polar(Math.PI / 2, R * 1.22, [0, 0], 0.05), 0.75 * smooth(9.8, 10.4, t));
      scene.calc(reached(t, [0.4, 5.8, 10.2, 11.4]));
    };
  }

  /* ---------- Titelbild ---------- */
  function art(scene) {
    const g = scene.add(node({ scale: 0.82 }));
    const face = clock({ add: (n) => g.add(n) });
    face.set(10 * 60 + 9);
    /* Punkte statt Zahlen, damit das Bild ohne Schilder auskommt */
    for (let i = 0; i < 12; i++) {
      face.root.add(node({ geo: once('ma-clock-knob', () => geo.sphere(1, 20)), mat: matGold(), pos: polar(i * Math.PI / 6, R * 0.68, [0, 0], 0.02), scale: i % 3 ? 0.07 : 0.11 }));
    }
    scene.add(bubbles({ count: 22, inner: 2.2, outer: 4.5, size: 0.2, color: '#ffe8c0', seed: 319 }));
    return (t) => {
      g.rot[1] = Math.sin(t * 0.5) * 0.4;
      face.set(10 * 60 + 9 + t * 0.4);
    };
  }

  const view = { radius: 2.4, pitch: 0, target: [0, 0, 0] };
  const wide = { radius: 2.65, pitch: 0, target: [0, 0, 0] };

  WW.addLesson({
    section: 'mathematik', topic: 'uhr', id: 'uhrzeit',
    title: 'Die Uhrzeit lesen', flat: true, summary: 'Zeiger, Minuten, halb und Viertel',
    view: { radius: 1.6, pitch: 0 },
    art,
    steps: [
      {
        title: 'Das Zifferblatt',
        text: '<p>Die runde Scheibe einer Uhr heißt <b>Zifferblatt</b>. Darauf stehen die Zahlen von <b>1 bis 12</b>.</p><p>Ganz oben steht die <b>12</b>, unten die <b>6</b>. Rechts steht die 3, links die 9.</p>',
        fact: 'Die Zeiger drehen sich immer in dieselbe Richtung. Diese Richtung heißt <b>im Uhrzeigersinn</b>.',
        scene: zifferblatt, view: { radius: 2.2, pitch: 0 },
      },
      {
        title: 'Der kurze Zeiger',
        text: '<p>Der <b>kurze</b>, rote Zeiger ist der <b>Stundenzeiger</b>. Er zeigt dir die <b>Stunde</b>.</p><p>Steht der lange Zeiger genau auf der 12, ist es eine <b>volle Stunde</b>. Zum Beispiel 3 Uhr oder 7 Uhr.</p>',
        scene: stunden, view,
      },
      {
        title: 'Der lange Zeiger',
        text: '<p>Der <b>lange</b>, blaue Zeiger ist der <b>Minutenzeiger</b>. Von Strich zu Strich vergeht <b>1 Minute</b>.</p><p>Schau genau: Der kurze Zeiger wandert dabei langsam eine Zahl weiter.</p>',
        scene: minuten, view,
        calc: ['1 kleiner Schritt = 1 Minute', 'Einmal ganz herum = 60 Minuten', '60 Minuten = <b>1 Stunde</b>'],
      },
      {
        title: 'In Fünferschritten',
        text: '<p>Von einer großen Zahl zur nächsten sind es <b>5 Minuten</b>. Du kannst also in <b>Fünferschritten</b> zählen.</p><p>Die blauen Zahlen außen zeigen die Minuten.</p>',
        fact: 'Auf den meisten Uhren stehen die Minutenzahlen nicht. Du liest sie mit der Fünferreihe ab.',
        scene: fuenfer, view: wide,
        calc: ['Der lange Zeiger startet oben.', '5, 10, 15, 20 Minuten', 'Auf der 4: 4 · 5 = 20', 'Es ist <b>3:20 Uhr</b>.'],
      },
      {
        title: 'Viertel nach',
        text: '<p>Teile das Zifferblatt in <b>vier gleiche Teile</b>. Ein Teil ist eine <b>Viertelstunde</b>.</p><p>Hat der lange Zeiger ein Viertel geschafft, sagst du <b>„Viertel nach“</b>.</p>',
        scene: viertelNach, view,
        calc: ['1 Stunde = 60 Minuten', 'Ein Viertel: 60 : 4 = 15 Minuten', '3:15 Uhr = <b>Viertel nach 3</b>'],
      },
      {
        title: 'Halb',
        text: '<p>Nach <b>30 Minuten</b> ist die halbe Stunde vorbei. Der lange Zeiger steht auf der <b>6</b>.</p><p>Aufgepasst: <b>„Halb 4“</b> heißt, die Stunde bis 4 Uhr ist erst <b>halb</b> geschafft.</p>',
        fact: 'Halb 4 ist also 3:30 Uhr und nicht 4:30 Uhr.',
        scene: halb, view,
        calc: ['Halbe Stunde: 60 : 2 = 30 Minuten', 'Von 3 Uhr bis 4 Uhr ist die Hälfte um.', 'Der kurze Zeiger steht zwischen 3 und 4.', '3:30 Uhr = <b>halb 4</b>'],
      },
      {
        title: 'Viertel vor',
        text: '<p>Jetzt fehlt nur noch <b>eine Viertelstunde</b> bis zur nächsten vollen Stunde. Dann sagst du <b>„Viertel vor“</b>.</p><p>Der lange Zeiger steht auf der <b>9</b>.</p>',
        fact: 'In manchen Gegenden sagt man zu 3:45 Uhr auch „drei viertel 4“.',
        scene: viertelVor, view,
        calc: ['45 Minuten sind vorbei.', 'Bis 4 Uhr: 60 − 45 = 15 Minuten', 'Das ist eine Viertelstunde.', '3:45 Uhr = <b>Viertel vor 4</b>'],
      },
      {
        title: 'Ein Tag hat 24 Stunden',
        text: '<p>Der kurze Zeiger dreht an einem Tag <b>zwei Runden</b>. Die erste geht von Mitternacht bis <b>Mittag</b>. Die zweite geht bis zur nächsten <b>Mitternacht</b>.</p><p>Nach 12 Uhr zählst du weiter: 13, 14, 15 …</p>',
        fact: 'Für Nachmittag und Abend rechnest du einfach <b>12 dazu</b>. Aus 7 Uhr abends wird so 19 Uhr.',
        scene: tag, view: wide,
        calc: ['1 Tag = <b>24 Stunden</b>', '2 Runden: 2 · 12 = 24', 'Nachmittags: 3 + 12 = 15', '3 Uhr nachmittags = <b>15:00 Uhr</b>'],
      },
    ],
  });
})(window.WW);
