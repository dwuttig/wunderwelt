/* Unterthema: Erdkunde › Unsere Erde › Warum ist die Erde eine Kugel?
   Alle Schritte laufen auf der 2D-Bühne. Nur das Vorschaubild (art) ist 3D. */
(function (WW) {
  'use strict';
  const { node, bubbles, smooth, mix, clamp, V } = WW;
  const F = WW.flat;
  const E = WW.erde2d;
  const { TAU, DEG } = E;

  /* ---------- 1. Von hier sieht sie flach aus ---------- */
  function flach(scene) {
    const R = 1.9, TOP = 1.0;
    const earth = scene.add(F.group({ pos: [0, TOP - R], order: -2 }));
    earth.add(F.path((ctx) => {
      const ocean = ctx.createRadialGradient(-R * 0.3, R * 0.4, R * 0.1, 0, 0, R);
      ocean.addColorStop(0, '#7ccaf4'); ocean.addColorStop(0.5, '#2f8ad0'); ocean.addColorStop(1, '#1a4f8a');
      ctx.fillStyle = ocean; ctx.beginPath(); ctx.arc(0, 0, R, 0, TAU); ctx.fill();
      E.land(ctx, R);
    }));
    E.child(scene, [0, TOP + 0.02], { scale: 1.3 });
    const grass = scene.add(F.path((ctx) => {
      /* Wiese unter den Füßen, nur bei starker Vergrößerung sichtbar */
      ctx.globalAlpha = 1 - smooth(2, 5, st.s); ctx.fillStyle = '#6cc058';
      ctx.fillRect(-3.5, TOP - 1.2, 7, 1.2);
    }, { order: -1 }));
    const st = { s: 16 };
    const look = scene.label('So sieht es von hier aus: flach', [0, TOP + 1.2]);
    const all = scene.label('So sieht die ganze Erde aus: eine Kugel', [0, TOP + 1.2]);
    const hint = scene.label('Du', [0, TOP + 0.5]);
    return (t) => {
      st.s = mix(16, 1, smooth(2, 10, t));
      earth.scale = st.s;
      earth.pos = [0, TOP - R * st.s];
      grass.visible = st.s > 2;
      look.visible = t < 6;
      all.visible = t >= 10;
      hint.visible = t < 6;
    };
  }

  /* ---------- 2. Das Schiff am Horizont ---------- */
  function schiff(scene) {
    const R = 3.0, C = [-1.2, -2.9], EYE = 0.3, H = 0.5;
    const th0 = Math.acos(R / (R + EYE));
    const on = (th, h = 0) => [C[0] + Math.sin(th) * (R + h), C[1] + Math.cos(th) * (R + h)];
    /* Meereskugel */
    scene.add(F.path((ctx) => {
      const g = ctx.createRadialGradient(-R * 0.3, R * 0.5, R * 0.2, 0, 0, R);
      g.addColorStop(0, '#4aa8e0'); g.addColorStop(1, '#1a4f8a');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, R, 0, TAU); ctx.fill();
      ctx.strokeStyle = 'rgba(210,240,255,0.7)'; ctx.lineWidth = 0.03; ctx.beginPath(); ctx.arc(0, 0, R, 0, TAU); ctx.stroke();
    }, { pos: C, order: -2 }));
    /* Unsichtbarer Bereich hinter der Wölbung (unter der Sichtlinie) */
    const T = on(th0), thMax = th0 + 1.0;
    const Q = on(thMax, R / Math.cos(thMax - th0) - R);
    scene.add(F.path((ctx) => {
      ctx.fillStyle = 'rgba(14,30,70,0.5)';
      ctx.beginPath(); ctx.moveTo(T[0], T[1]);
      for (let i = 0; i <= 12; i++) { const p = on(mix(th0, thMax, i / 12)); ctx.lineTo(p[0], p[1]); }
      ctx.lineTo(Q[0], Q[1]); ctx.closePath(); ctx.fill();
    }, { order: -1 }));
    /* Sichtlinie: vom Auge am Strand zum Horizont und weiter */
    const eye = on(0, EYE), d = V.norm([T[0] - eye[0], T[1] - eye[1], 0]);
    const sight = scene.add(F.line(eye, [eye[0] + d[0] * 4.3, eye[1] + d[1] * 4.3], { color: '#ffe48a', w: 0.03, dash: [0.1, 0.08], glow: 0.4 }));
    E.child(scene, on(0, 0.02), { scale: 0.85 });
    /* Schiff: lokal steht es auf y = 0, nach oben gemessen; verdeckt ist alles unter hide */
    const st = { hide: 0 };
    const shipDraw = (ctx, hide) => {
      ctx.save(); ctx.beginPath(); ctx.rect(-1, hide, 2, 2); ctx.clip();
      ctx.fillStyle = '#c4573f'; ctx.beginPath(); ctx.moveTo(-0.22, 0.12); ctx.lineTo(0.22, 0.12); ctx.lineTo(0.16, 0); ctx.lineTo(-0.16, 0); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#8a6a44'; ctx.lineWidth = 0.025; ctx.beginPath(); ctx.moveTo(0, 0.12); ctx.lineTo(0, H); ctx.stroke();
      ctx.fillStyle = '#fff4e4'; ctx.beginPath(); ctx.moveTo(0.02, 0.17); ctx.lineTo(0.02, 0.42); ctx.lineTo(0.2, 0.17); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(-0.02, 0.2); ctx.lineTo(-0.02, 0.42); ctx.lineTo(-0.16, 0.2); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#e8604a'; ctx.fillRect(0, H - 0.05, 0.1, 0.05);
      ctx.restore();
    };
    const ship = scene.add(F.path((ctx) => shipDraw(ctx, st.hide)));
    /* Fernglas-Ausschnitt */
    const IN = [1.85, 1.55], IR = 0.95;
    scene.add(F.path((ctx) => {
      ctx.save(); ctx.beginPath(); ctx.arc(0, 0, IR, 0, TAU); ctx.clip();
      const sky = ctx.createLinearGradient(0, IR, 0, -IR); sky.addColorStop(0, '#9ed4f4'); sky.addColorStop(1, '#e4f4ff');
      ctx.fillStyle = sky; ctx.fillRect(-IR, -IR, 2 * IR, 2 * IR);
      const hy = -0.2, sc = 1.7;
      ctx.save(); ctx.translate(0, hy - st.hide * sc); ctx.scale(sc, sc); shipDraw(ctx, st.hide); ctx.restore();
      ctx.fillStyle = '#2a78b8'; ctx.fillRect(-IR, -IR, 2 * IR, IR + hy);
      ctx.strokeStyle = 'rgba(210,240,255,0.8)'; ctx.lineWidth = 0.03; ctx.beginPath(); ctx.moveTo(-IR, hy); ctx.lineTo(IR, hy); ctx.stroke();
      ctx.restore();
      ctx.strokeStyle = '#ffe6c6'; ctx.lineWidth = 0.05; ctx.beginPath(); ctx.arc(0, 0, IR, 0, TAU); ctx.stroke();
    }, { pos: IN, order: 2 }));
    scene.label('Mit dem Fernglas', [IN[0], IN[1] + IR + 0.18]);
    scene.label('Du', on(0, 0.62));
    const nope = scene.label('Hier sieht man nichts', on(th0 + 0.75, 0.05));
    const name = scene.label('Schiff', ship, [0, 0.8]);
    return (t) => {
      const th = mix(10, 42, smooth(1, 11, t)) * DEG;
      ship.pos = on(th);
      ship.rot = -th;
      st.hide = clamp(R / Math.cos(Math.max(0, th - th0)) - R, 0, H + 0.05) * (th > th0 ? 1 : 0);
      name.visible = st.hide < H;
      nope.visible = t > 5;
      sight.alpha = smooth(0, 1, t);
    };
  }

  /* ---------- 3. Der Schatten auf dem Mond ---------- */
  function mond(scene) {
    const Y = 0.95, EX = -0.5, ER = 0.5, MX = 1.9, MR = 0.14;
    const half = (x) => mix(ER, 0.12, (x - EX) / (3.0 - EX));    /* Halbe Breite des Erdschattens bei x (nicht maßstabsgetreu) */
    E.sun(scene, [-2.35, Y], 0.36);
    scene.add(F.path((ctx) => {
      ctx.fillStyle = 'rgba(10,16,48,0.62)';
      ctx.beginPath(); ctx.moveTo(EX, Y + ER); ctx.lineTo(3.1, Y + half(3.1)); ctx.lineTo(3.1, Y - half(3.1)); ctx.lineTo(EX, Y - ER); ctx.closePath(); ctx.fill();
    }, { order: -2 }));
    [-0.3, 0, 0.3].forEach((dy) => scene.add(F.line([-1.9, Y + dy], [EX - ER * 0.9, Y + dy * 1.4], { color: '#ffd27a', w: 0.025, glow: 0.3, alpha: 0.55 })));
    E.planet(scene, { pos: [EX, Y], r: ER });
    const moon = scene.add(F.disc({ pos: [MX, Y + 0.9], r: MR, color: '#e8e4d4', glow: 0.2 }));
    scene.label('Sonne', [-2.35, Y + 0.65]);
    scene.label('Erde', [EX, Y + 0.85]);
    scene.label('Erdschatten', [0.75, Y - 0.62]);
    scene.label('Mond', moon, [0.45, 0.25]);
    /* Blick von der Erde auf den Mond */
    const IN = [0, -1.8], IR = 0.78, K = IR / MR * 0.78, SR = half(MX) * K;
    const st = { dy: 9 };
    scene.add(F.path((ctx) => {
      ctx.save(); ctx.beginPath(); ctx.arc(0, 0, IR, 0, TAU); ctx.clip();
      ctx.fillStyle = '#e8e4d4'; ctx.fillRect(-IR, -IR, 2 * IR, 2 * IR);
      ctx.fillStyle = '#cfcab8';
      [[-0.25, 0.3, 0.14], [0.3, 0.15, 0.1], [0.1, -0.35, 0.16], [-0.35, -0.2, 0.08]].forEach(([x, y, r]) => { ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); });
      ctx.fillStyle = 'rgba(96,30,16,0.85)'; ctx.beginPath(); ctx.arc(0, st.dy, SR, 0, TAU); ctx.fill();
      ctx.restore();
      ctx.save(); ctx.beginPath(); ctx.arc(0, 0, IR * 1.45, 0, TAU); ctx.clip();
      ctx.strokeStyle = 'rgba(255,214,170,0.9)'; ctx.lineWidth = 0.03; ctx.setLineDash([0.1, 0.08]);
      ctx.beginPath(); ctx.arc(0, st.dy, SR, 0, TAU); ctx.stroke(); ctx.setLineDash([]); ctx.restore();
    }, { pos: IN, order: 2 }));
    scene.label('Der Mond von der Erde aus', [IN[0], IN[1] + IR + 0.2]);
    const round = scene.label('Der Schatten ist immer rund', [IN[0], IN[1] - IR - 0.5]);
    return (t) => {
      const my = mix(Y + 0.9, Y + 0.2, smooth(1, 12, t));
      moon.pos = [MX, my];
      const dy = my - Y, inside = clamp((half(MX) + MR - Math.abs(dy)) / (2 * MR));
      moon.color = F.mix('#e8e4d4', '#8a4a34', inside);
      st.dy = -dy * K;      /* der Schatten wandert über den Mond */
      round.visible = t > 4;
    };
  }

  /* ---------- 4. Der Polarstern ---------- */
  function sterne(scene) {
    const C = [-0.4, -0.35], R = 1.5, TOPY = 2.25;
    scene.add(F.path((ctx) => {
      const g = ctx.createRadialGradient(-R * 0.3, R * 0.4, R * 0.1, 0, 0, R);
      g.addColorStop(0, '#7ccaf4'); g.addColorStop(0.55, '#2f8ad0'); g.addColorStop(1, '#1a4f8a');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, R, 0, TAU); ctx.fill();
      E.land(ctx, R);
      ctx.strokeStyle = '#e8d8a8'; ctx.lineWidth = 0.04; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(0, -R * 1.25); ctx.lineTo(0, R * 1.25); ctx.stroke();
    }, { pos: C, order: -1 }));
    /* Personen: Breite, Seite (1 = rechts), Beschriftung */
    const spots = [
      { lat: 90, side: 1, t: 1, text: 'Nordpol: 90°', at: [0.0, 0.0] },
      { lat: 50, side: 1, t: 3.5, text: 'Deutschland: 50°', at: [1.0, 0.1] },
      { lat: 0, side: 1, t: 6, text: 'Äquator: 0°', at: [0.95, 0.0] },
      { lat: -35, side: -1, t: 8.5, text: 'Südhalbkugel: nicht zu sehen', at: [-0.2, -0.45] },
    ].map((s) => {
      const phi = s.lat * DEG, beta = s.side * (Math.PI / 2 - phi);   /* Winkel der Senkrechten von oben */
      const p = [C[0] + Math.sin(beta) * R, C[1] + Math.cos(beta) * R];
      const hidden = s.lat < 0;
      const c = E.child(scene, p, { scale: 1.0, rot: -beta, color: hidden ? '#6a8ad8' : '#e8604a' });
      const tang = [Math.cos(beta), -Math.sin(beta)];       /* Richtung des Horizonts */
      const toPole = s.side * tang[0] > 0 ? [-tang[0], -tang[1]] : tang;
      const horizon = scene.add(F.line(V.add([p[0], p[1], 0], V.mul([toPole[0], toPole[1], 0], -0.55)), V.add([p[0], p[1], 0], V.mul([toPole[0], toPole[1], 0], 0.55)), { color: '#dfeaff', w: 0.025, dash: [0.08, 0.07], alpha: 0.9 }));
      const ray = scene.add(F.line(p, [p[0], TOPY], { color: hidden ? '#8a90a8' : '#ffe48a', w: 0.035, glow: hidden ? 0 : 0.4, dash: hidden ? [0.08, 0.1] : null }));
      const star = E.star(scene, [p[0], TOPY + 0.08], 0.16);
      const lab = scene.label(s.text, [p[0] + s.at[0], p[1] + s.at[1]]);
      return { s, c, horizon, ray, star, lab };
    });
    scene.label('Immer derselbe Stern: der Polarstern (sehr weit weg)', [0.2, TOPY + 0.6]);
    return (t) => spots.forEach(({ s, c, horizon, ray, star, lab }) => {
      const a = smooth(s.t, s.t + 0.8, t);
      [c, horizon, ray, star].forEach((n) => { n.alpha = a; n.visible = a > 0.01; });
      lab.visible = t > s.t + 0.6;
    });
  }

  /* ---------- 5. Einmal rundherum ---------- */
  function reise(scene) {
    const C = [0, -0.15], R = 1.7;
    E.planet(scene, { pos: C, r: R });
    const trail = scene.add(F.cloud(40));
    const ship = scene.add(F.path((ctx) => {
      ctx.fillStyle = '#c4573f'; ctx.beginPath(); ctx.moveTo(-0.17, 0.1); ctx.lineTo(0.17, 0.1); ctx.lineTo(0.12, 0); ctx.lineTo(-0.12, 0); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#8a6a44'; ctx.lineWidth = 0.02; ctx.beginPath(); ctx.moveTo(0, 0.1); ctx.lineTo(0, 0.4); ctx.stroke();
      ctx.fillStyle = '#fff4e4'; ctx.beginPath(); ctx.moveTo(0.02, 0.14); ctx.lineTo(0.02, 0.36); ctx.lineTo(0.16, 0.14); ctx.closePath(); ctx.fill();
    }, { order: 3, scale: 1.6 }));
    const flag = scene.add(F.path((ctx) => {
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 0.03; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, 0.4); ctx.stroke();
      ctx.fillStyle = '#e8604a'; ctx.beginPath(); ctx.moveTo(0, 0.4); ctx.lineTo(0.25, 0.32); ctx.lineTo(0, 0.24); ctx.closePath(); ctx.fill();
    }, { pos: [C[0], C[1] + R], order: 2 }));
    scene.label('Start', [C[0], C[1] + R + 0.65]);
    const done = scene.label('Wieder da! Die Erde ist rund.', [C[0], C[1] - R - 0.35]);
    const on = (a, r) => [C[0] + Math.sin(a) * r, C[1] + Math.cos(a) * r];
    return (t) => {
      const a = TAU * smooth(1, 12, t);
      ship.pos = on(a, R); ship.rot = -a;
      for (let i = 0; i < 40; i++) {
        const b = a * (i + 1) / 40;
        trail.set(i, on(b, R + 0.04), 0.14, '#ffe48a', a > 0.15 ? 0.7 * (i + 1) / 40 : 0);
      }
      done.visible = t > 12.2;
    };
  }

  const holderArt = (rotZ, sunDir, seed) => (scene) => {
    const holder = scene.add(node({ rot: [0.1, 0, rotZ], scale: 1.15 }));
    const e = holder.add(WW.models.earth({ sunDir: V.norm(sunDir) }));
    scene.add(bubbles({ count: 40, inner: 2.4, outer: 5, size: 0.1, color: '#ffffff', seed, kind: 'glow' }));
    return (t) => { e.rot[1] = t * 0.35; };
  };

  WW.addLesson({
    section: 'erdkunde',
    topic: 'erde',
    id: 'erdkugel',
    flat: true,
    title: 'Warum ist die Erde eine Kugel?',
    summary: 'Schiffe, Schatten und Sterne verraten es',
    view: { radius: 1.65, pitch: 0.12 },
    art: holderArt(0, [-0.85, 0.2, 0.45], 421),
    steps: [
      {
        title: 'Von hier sieht sie flach aus',
        text: '<p>Wenn du auf einer Wiese stehst, sieht die Erde <b>flach</b> aus. Du siehst nämlich nur ein ganz kleines Stück von ihr.</p><p>Die Erde ist aber riesig. Erst aus großer Entfernung sieht man, dass sie <b>rund</b> ist.</p>',
        fact: 'Einmal um die Erde herum sind es etwa 40 000 Kilometer. Schon vor mehr als 2000 Jahren hat ein kluger Mann namens Eratosthenes das fast richtig ausgerechnet.',
        scene: flach, view: { radius: 3, target: [0, -0.2] },
      },
      {
        title: 'Das Schiff am Horizont',
        text: '<p>Ein Schiff fährt vom Strand weg aufs Meer hinaus. Zuerst verschwindet der <b>Rumpf</b>, ganz zuletzt die <b>Spitze vom Mast</b>.</p><p>Das geht nur, wenn die Erde <b>gewölbt</b> ist. Das Schiff fährt hinter die Wölbung. Auf einer flachen Scheibe würde es einfach nur kleiner werden.</p>',
        fact: 'Im Bild ist die Erde viel kleiner gezeichnet, damit du die Wölbung sehen kannst. In Wirklichkeit ist sie fast nicht zu erkennen, ein Schiff verschwindet erst nach ein paar Kilometern.',
        scene: schiff, view: { radius: 3, target: [0, -0.1] },
      },
      {
        title: 'Der Schatten auf dem Mond',
        text: '<p>Manchmal steht die Erde genau zwischen Sonne und Mond. Dann fällt ihr <b>Schatten</b> auf den Mond. Das ist eine <b>Mondfinsternis</b>.</p><p>Der Schatten der Erde ist bei jeder Mondfinsternis <b>rund</b>. Nur eine <b>Kugel</b> wirft immer einen runden Schatten.</p>',
        fact: 'Mitten in der Mondfinsternis leuchtet der Mond rötlich. Etwas Sonnenlicht wird durch die Lufthülle der Erde zum Mond gebogen. Das Bild ist nicht maßstabsgetreu.',
        scene: mond, view: { radius: 3, target: [0.1, -0.2] },
      },
      {
        title: 'Sterne hängen vom Ort ab',
        text: '<p>Der <b>Polarstern</b> zeigt ungefähr nach Norden. Am Nordpol steht er hoch über dir. In Deutschland steht er <b>schräg</b> am Himmel, und am Äquator fast am <b>Horizont</b>.</p><p>Das geht nur auf einer Kugel. Auf der Südhalbkugel sieht man ihn gar nicht mehr, dort gibt es andere Sternbilder.</p>',
        fact: 'Der Polarstern ist so weit weg, dass sein Licht überall parallel ankommt. Früher haben Seeleute an seiner Höhe gemessen, wie weit sie nach Norden gesegelt waren. Auf der Südhalbkugel findet man das Kreuz des Südens.',
        scene: sterne, view: { radius: 3, target: [0, 0.2] },
      },
      {
        title: 'Einmal rundherum',
        text: '<p>Wenn du immer in eine Richtung reist, kommst du am Ende wieder dort an, wo du gestartet bist. Das ist nur auf einer <b>Kugel</b> möglich.</p><p>Vor etwa 500 Jahren ist zum ersten Mal ein Schiff rund um die Erde gesegelt. Heute sehen Astronauten die Erde auch direkt: als <b>runde blaue Kugel</b>.</p>',
        fact: 'Ganz genau ist die Erde keine perfekte Kugel. Weil sie sich dreht, ist sie am Äquator ein kleines bisschen dicker, etwa 43 Kilometer. Das ist bei fast 12 700 Kilometern Durchmesser winzig.',
        scene: reise, view: { radius: 2.6, target: [0, 0.05] },
      },
    ],
  });
})(window.WW);
