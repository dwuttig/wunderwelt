/* Unterthema: Erdkunde › Unsere Erde › Jahreszeiten auf der ganzen Erde
   Alle Schritte laufen auf der 2D-Bühne. Nur das Vorschaubild (art) ist 3D. */
(function (WW) {
  'use strict';
  const { node, bubbles, smooth, mix, clamp, V, random } = WW;
  const F = WW.flat;
  const E = WW.erde2d;
  const { TAU, DEG, TILT, LAT_DE } = E;

  /* ---------- 1. Gürtel rund um die Erde ---------- */
  function guertel(scene) {
    const C = [-0.7, 0.05], R = 1.85;
    const yAt = (lat) => C[1] + Math.sin(lat * DEG) * R;
    const st = { k: 0 };
    scene.add(F.path((ctx) => {
      const halo = ctx.createRadialGradient(0, 0, R * 0.95, 0, 0, R * 1.2);
      halo.addColorStop(0, 'rgba(140,210,255,0.35)'); halo.addColorStop(1, 'rgba(140,210,255,0)');
      ctx.fillStyle = halo; ctx.beginPath(); ctx.arc(0, 0, R * 1.2, 0, TAU); ctx.fill();
      ctx.save(); ctx.beginPath(); ctx.arc(0, 0, R, 0, TAU); ctx.clip();
      const bands = [[66.56, 90, '#e8f4ff'], [23.44, 66.56, '#8cc860'], [-23.44, 23.44, '#2f9a4a'], [-66.56, -23.44, '#8cc860'], [-90, -66.56, '#e8f4ff']];
      bands.forEach(([a, b, c], i) => {
        const show = clamp(st.k * 5 - i);
        ctx.globalAlpha = show; ctx.fillStyle = c;
        ctx.fillRect(-R, Math.sin(a * DEG) * R, 2 * R, (Math.sin(b * DEG) - Math.sin(a * DEG)) * R);
      });
      ctx.globalAlpha = 1;
      const sh = ctx.createRadialGradient(-R * 0.35, R * 0.4, R * 0.2, 0, 0, R * 1.05);
      sh.addColorStop(0, 'rgba(255,255,255,0.18)'); sh.addColorStop(0.6, 'rgba(0,0,0,0)'); sh.addColorStop(1, 'rgba(0,10,40,0.55)');
      ctx.fillStyle = sh; ctx.fillRect(-R, -R, 2 * R, 2 * R);
      ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 0.025;
      [66.56, 23.44, 0, -23.44, -66.56].forEach((l) => { ctx.setLineDash(l === 0 ? [0.1, 0.08] : []); ctx.beginPath(); ctx.moveTo(-R, Math.sin(l * DEG) * R); ctx.lineTo(R, Math.sin(l * DEG) * R); ctx.stroke(); });
      ctx.restore();
      ctx.setLineDash([]);
    }, { pos: C }));
    const pin = scene.add(F.disc({ pos: [C[0], yAt(50)], r: 0.1, color: '#e8604a', glow: 0.5, flat: true }));
    const zones = [
      ['Polargebiet: eisig kalt', 78], ['Gemäßigte Zone: Deutschland', 45], ['Tropen: heiß, am Äquator', 0], ['Gemäßigte Zone im Süden', -45], ['Polargebiet im Süden', -78],
    ].map(([text, lat], i) => ({ i, l: scene.label(text, [C[0] + R + 0.15 + (i === 1 ? 0.5 : 0), yAt(lat) - 0.3]) }));
    scene.label('Nordpol', [C[0], C[1] + R + 0.25]);
    scene.label('Südpol', [C[0], C[1] - R - 0.25]);
    const de = scene.label('Du', pin, [-0.35, 0.2]);
    return (t) => {
      st.k = smooth(0.5, 8, t);
      zones.forEach(({ i, l }) => { l.visible = st.k * 5 - i > 0.5; });
      de.visible = t > 4;
    };
  }

  /* ---------- 2. Auf der Südhalbkugel ist alles andersherum ---------- */
  function sued(scene) {
    const G = E.globe(scene, { pos: [0.2, 1.25], r: 0.85, tilt: TILT, lats: [], grid: true });
    E.sun(scene, [-2.3, 1.25], 0.32);
    scene.add(F.arrow([-1.9, 1.25], [-0.95, 1.25], { color: '#ffd27a', w: 0.05, head: 0.22, glow: 0.4 }));
    const lon = Math.PI * 0.75;
    const pinDE = scene.add(F.disc({ r: 0.07, color: '#e8604a', glow: 0.3, flat: true, order: 3 }));
    const pinAU = scene.add(F.disc({ r: 0.07, color: '#58d0a0', glow: 0.3, flat: true, order: 3 }));
    const de = E.tile(scene, { pos: [-1.45, -1.25], w: 2.6, h: 1.7 });
    const au = E.tile(scene, { pos: [1.45, -1.25], w: 2.6, h: 1.7 });
    au.tree = 'palm'; au.ground = '#d8c08a'; au.star = 0;
    const month = scene.label('', [0.2, 2.65]);
    const lDE = scene.label('', [-1.45, -0.28]);
    const lAU = scene.label('', [1.45, -0.28]);
    scene.label('Deutschland', pinDE, [-0.55, 0.15]);
    scene.label('Australien', pinAU, [0.55, -0.1]);
    return (t) => {
      const w = smooth(6.5, 10.5, t);                 /* 0 = Dezember, 1 = Juni */
      G.tilt = mix(TILT, -TILT, w);
      G.place();
      const p = G.point(LAT_DE, lon), q = G.point(-34 * DEG, lon);
      pinDE.pos = [G.node.pos[0] + p[0], G.node.pos[1] + p[1]];
      pinAU.pos = [G.node.pos[0] + q[0], G.node.pos[1] + q[1]];
      pinDE.visible = p[2] > 0; pinAU.visible = q[2] > 0;
      /* Norden: warm im Juni; Süden: warm im Dezember */
      const nw = w, sw = 1 - w;
      const wx = (st, warm, cold) => {
        st.sky = [F.mix('#6a7fa8', '#58b6ec', warm), F.mix('#b0bccd', '#cfeeff', warm)];
        st.sun = smooth(0.5, 0.9, warm); st.clouds = 1 - smooth(0.3, 0.7, warm);
        st.snow = cold; st.flakes = cold > 0.5 ? 0.9 : 0;
      };
      wx(de, nw, 1 - nw > 0.5 ? 1 - nw : 0);
      de.ground = F.mix('#6a8a5a', '#5f9c44', nw);
      wx(au, sw, 0);
      au.snow = 0; au.flakes = 0;
      au.rain = (1 - sw) > 0.6 ? 0.8 : 0;
      au.hat = sw > 0.7 ? 1 : 0;
      de.hat = 0;
      au.ground = F.mix('#8a9a68', '#d8c08a', sw);
      month.setText(w < 0.5 ? 'Dezember: Weihnachten!' : 'Juni: ein halbes Jahr später');
      lDE.setText(nw < 0.5 ? 'Winter: kalt und Schnee' : 'Sommer: warm und lang hell');
      lAU.setText(sw < 0.5 ? 'Winter: kühl und regnerisch' : 'Sommer: Strand und Sonne');
    };
  }

  /* ---------- 3. Am Äquator ist die Sonne immer hoch ---------- */
  function aequator(scene) {
    const X0 = -2.2, X1 = 2.55, Y0 = -1.7, Y1 = 1.75;
    const xAt = (d) => mix(X0, X1, d / 365), yAt = (e) => mix(Y0, Y1, e / 90);
    const curve = (lat) => Array.from({ length: 74 }, (_, i) => { const d = i * 5; return [xAt(d), yAt(E.noonHeight(lat, d) / DEG)]; });
    const eq = curve(0), de = curve(LAT_DE);
    const st = { p: 0 };
    scene.add(F.path((ctx) => {
      ctx.strokeStyle = 'rgba(255,255,255,0.18)'; ctx.lineWidth = 0.02;
      [0, 30, 60, 90].forEach((e) => { ctx.beginPath(); ctx.moveTo(X0, yAt(e)); ctx.lineTo(X1, yAt(e)); ctx.stroke(); });
      for (let m = 0; m < 12; m++) { ctx.beginPath(); ctx.moveTo(xAt(m * 365 / 12), Y0); ctx.lineTo(xAt(m * 365 / 12), Y0 - 0.06); ctx.stroke(); }
      const line = (pts, color) => {
        const n = Math.max(1, Math.floor(pts.length * st.p));
        ctx.strokeStyle = color; ctx.lineWidth = 0.075; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.shadowColor = color; ctx.shadowBlur = 0.1 * ctx.k * 0.3;
        ctx.beginPath(); pts.slice(0, n).forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); ctx.stroke(); ctx.shadowBlur = 0;
        return pts[n - 1];
      };
      st.e = line(eq, '#ffb04e'); st.d = line(de, '#6ec8ff');
    }));
    [0, 30, 60, 90].forEach((e) => scene.add(F.text(`${e}°`, { pos: [X0 - 0.3, yAt(e)], size: 0.2, color: '#dfeaff' })));
    'JFMAMJJASOND'.split('').forEach((c, m) => scene.add(F.text(c, { pos: [xAt((m + 0.5) * 365 / 12), Y0 - 0.25], size: 0.2, color: '#dfeaff' })));
    scene.label('So hoch steht die Sonne mittags', [0.1, 2.1]);
    const l1 = scene.label('Äquator: immer hoch', [-0.4, yAt(83) + 0.3]);
    const l2 = scene.label('Deutschland: wechselt stark', [0.3, yAt(30) - 0.45]);
    scene.label('Tag am Äquator: immer etwa 12 Stunden', [0.1, -2.85]);
    return (t) => { st.p = smooth(0.8, 9, t); l1.visible = t > 5; l2.visible = t > 7; };
  }

  /* ---------- 4. In den Tropen: Regenzeit und Trockenzeit ---------- */
  const MONTHS = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
  function tropen(scene) {
    const yAt = (lat) => lat * 0.085;
    const SX = -2.45;
    const centre = (d) => 0.7 * E.decl(d - 30) / DEG;
    const st = { c: 0, sub: 0, t: 0 };
    scene.add(F.path((ctx) => {
      const g = ctx.createLinearGradient(0, yAt(26), 0, yAt(-26));
      g.addColorStop(0, '#6ab04c'); g.addColorStop(0.5, '#2f9a4a'); g.addColorStop(1, '#6ab04c');
      ctx.fillStyle = g; ctx.fillRect(-0.28, yAt(-26), 0.56, yAt(26) - yAt(-26));
      /* Regenwolke über dem Regenband */
      const y = yAt(st.c);
      ctx.fillStyle = '#7f90a8';
      [[-0.3, 0, 0.22], [0, 0.08, 0.28], [0.3, 0, 0.22]].forEach(([x, dy, r]) => { ctx.beginPath(); ctx.arc(x, y + dy, r, 0, TAU); ctx.fill(); });
      ctx.strokeStyle = '#8fd0ff'; ctx.lineWidth = 0.025; ctx.lineCap = 'round';
      for (let i = 0; i < 8; i++) { const f = (i * 0.19 + st.t * 0.7) % 1; ctx.beginPath(); ctx.moveTo(-0.35 + i * 0.1, y - 0.2 - f * 0.4); ctx.lineTo(-0.37 + i * 0.1, y - 0.34 - f * 0.4); ctx.stroke(); }
    }, { pos: [SX, 0] }));
    const sun = E.sun(scene, [SX - 0.62, 0], 0.17);
    scene.label('Regenzeit folgt der Sonne', [0.6, 2.45]);
    const rb = scene.label('Regenband', [SX + 0.9, 0]);
    const places = [15, 0, -15].map((lat) => {
      const tl = E.tile(scene, { pos: [0.95, yAt(lat) * 1.0 + (lat === 0 ? 0 : lat > 0 ? 0.15 : -0.15)], w: 2.9, h: 1.0 });
      tl.tree = 'acacia';
      scene.add(F.line([SX + 0.3, yAt(lat)], [-0.55, yAt(lat) + (lat === 0 ? 0 : lat > 0 ? 0.15 : -0.15)], { color: 'rgba(255,255,255,0.35)', w: 0.02, dash: [0.06, 0.06] }));
      const l = scene.label('', [0.95, yAt(lat) + (lat === 0 ? 0 : lat > 0 ? 0.15 : -0.15) + 0.35]);
      return { lat, tl, l, name: lat === 0 ? 'Äquator' : lat > 0 ? '15° Nord' : '15° Süd' };
    });
    const month = scene.label('', [0.95, -2.7]);
    return (t) => {
      st.t = t;
      const d = 365 * smooth(0.5, 12.5, t) % 365 + (t > 12.5 ? 0 : 0);
      const dd = Math.min(364, 365 * smooth(0.5, 12.5, t));
      st.c = clamp(centre(dd), -23, 23);
      rb.target = [SX + 0.9, yAt(st.c) + 0.15];
      sun.pos = [SX - 0.62, yAt(clamp(E.decl(dd) / DEG, -24, 24))];
      places.forEach(({ lat, tl, l, name }) => {
        const wet = Math.exp(-Math.pow((lat - st.c) / 9, 2));
        tl.sky = [F.mix('#e9c98a', '#8fa2b8', wet), F.mix('#fbe9bc', '#c4d0de', wet)];
        tl.sun = 1 - smooth(0.3, 0.7, wet); tl.clouds = smooth(0.3, 0.7, wet); tl.rain = wet > 0.55 ? 0.85 : 0;
        tl.ground = F.mix('#b89a5a', '#4f9a3c', wet); tl.leaf = wet;
        l.setText(`${name}: ${wet > 0.5 ? 'Regenzeit' : 'Trockenzeit'}`);
      });
      month.setText(MONTHS[Math.min(11, Math.floor(dd / 30.5))]);
    };
  }

  /* ---------- 5. An den Polen: Polartag und Polarnacht ---------- */
  function pole(scene) {
    E.sun(scene, [-3.0, 1.5], 0.22);
    scene.add(F.arrow([-2.7, 1.5], [-1.9, 1.5], { color: '#ffd27a', w: 0.05, head: 0.22, glow: 0.4 }));
    const mk = (x, tilt) => E.globe(scene, { pos: [x, 1.5], r: 0.7, tilt, lats: [{ lat: 80, w: 0.05 }, { lat: -80, w: 0.05 }], pins: [{ lat: 80, lon: 0.0, color: '#e8604a' }, { lat: -80, lon: 0.0, color: '#58d0a0' }] });
    const june = mk(-0.7, -TILT);
    const dec = mk(1.9, TILT);
    scene.label('Juni – Nordpol: Polartag', [-0.7, -0.1]);
    scene.label('Südpol: Polarnacht', [-0.7, -0.55]);
    scene.label('Dezember – Nordpol: Polarnacht', [1.9, -0.1]);
    scene.label('Südpol: Polartag', [1.9, -0.55]);
    const day = E.tile(scene, { pos: [-1.5, -2.0], w: 2.6, h: 1.4 });
    day.tree = 'none'; day.ground = '#e8f0f8'; day.snow = 1; day.sky = ['#8fc4ea', '#e4f2ff']; day.sun = 0; day.star = 0;
    const night = scene.add(F.path((ctx) => {
      const w = 2.6, h = 1.4;
      ctx.save(); ctx.beginPath(); ctx.rect(-w / 2, -h / 2, w, h); ctx.clip();
      const sky = ctx.createLinearGradient(0, h / 2, 0, -h * 0.2); sky.addColorStop(0, '#06102c'); sky.addColorStop(1, '#1a2a58');
      ctx.fillStyle = sky; ctx.fillRect(-w / 2, -h * 0.2, w, h * 0.7);
      for (let i = 0; i < 24; i++) { ctx.globalAlpha = 0.5 + 0.5 * Math.sin(st.t * 2 + i); ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(-w / 2 + ((i * 0.618) % 1) * w, -h * 0.2 + 0.1 + ((i * 0.37) % 1) * h * 0.6, 0.02, 0, TAU); ctx.fill(); }
      ctx.globalAlpha = 0.5;
      [['#5af0a0', 0.35], ['#7a8cff', 0.2]].forEach(([c, o], k) => {
        ctx.strokeStyle = c; ctx.lineWidth = 0.12; ctx.lineCap = 'round'; ctx.beginPath();
        for (let x = -w / 2; x <= w / 2; x += 0.1) { const y = h * 0.28 - k * 0.1 + 0.12 * Math.sin(x * 2.2 + st.t * 0.8 + k); x === -w / 2 ? ctx.moveTo(x, y) : ctx.lineTo(x, y); }
        ctx.stroke();
      });
      ctx.globalAlpha = 1;
      ctx.fillStyle = '#c8d6e8'; ctx.fillRect(-w / 2, -h / 2, w, h / 2 - h * 0.2);
      ctx.restore();
      ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 0.025; ctx.strokeRect(-w / 2, -h / 2, w, h);
    }, { pos: [1.5, -2.0] }));
    const orbit = E.sun(scene, [-1.5, -1.6], 0.16);
    scene.label('Polartag: Sonne geht nicht unter', [-1.5, -1.4]);
    scene.label('Polarnacht: Sonne geht nicht auf', [1.5, -1.4]);
    const st = { t: 0 };
    return (t) => {
      st.t = t; day.t = t;
      [june, dec].forEach((g) => { g.spin = t * 0.9; g.place(); });
      /* Sonne kreist flach um den Himmel und bleibt immer über dem Horizont */
      const a = t * 0.8;
      orbit.pos = [-1.5 + Math.cos(a) * 0.95, -2.0 + 0.2 + Math.sin(a) * 0.12];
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
    id: 'jahreszeiten-welt',
    flat: true,
    title: 'Jahreszeiten auf der ganzen Erde',
    summary: 'Warum es woanders anders ist',
    view: { radius: 1.65, pitch: 0.12 },
    art: holderArt(-0.41, [-0.9, -0.1, 0.4], 441),
    steps: [
      {
        title: 'Gürtel rund um die Erde',
        text: '<p>Die Erde ist in <b>Gürtel</b> eingeteilt. In der Mitte, am <b>Äquator</b>, ist es das ganze Jahr heiß. Das sind die <b>Tropen</b>.</p><p>Bei uns in Deutschland liegt die <b>gemäßigte Zone</b> mit vier Jahreszeiten. Ganz oben und unten, an den <b>Polen</b>, ist es eisig kalt.</p>',
        fact: 'Die Grenzen der Gürtel liegen bei etwa 23 Grad und etwa 66 Grad. Das sind die Wendekreise und die Polarkreise. Sie hängen mit der Neigung der Erdachse zusammen.',
        scene: guertel, view: { radius: 3, target: [0.5, 0.05] },
      },
      {
        title: 'Südhalbkugel: alles andersherum',
        text: '<p>Wenn bei uns im Dezember Winter ist, neigt sich die <b>Südhalbkugel</b> zur Sonne. Dort ist dann <b>Sommer</b>.</p><p>In Australien feiern die Menschen Weihnachten bei Sonne und Hitze am Strand. Im Juni ist es umgekehrt: Dann ist bei uns Sommer und in Australien Winter.</p>',
        fact: 'Auch im Süden fängt der Sommer mit den langen Tagen an. Der Winter beginnt dort, wenn bei uns der Sommer beginnt. Die Monate im Bild sind in beiden Ländern gleich.',
        scene: sued, still: 15, view: { radius: 3.05, target: [0, 0] },
      },
      {
        title: 'Am Äquator steht die Sonne immer hoch',
        text: '<p>Am Äquator steht die Sonne mittags das ganze Jahr <b>ganz hoch</b> am Himmel. Die Tage sind immer ungefähr <b>12 Stunden</b> lang.</p><p>Darum gibt es dort <b>kaum Jahreszeiten</b>. Es ist jeden Tag ungefähr gleich warm.</p>',
        fact: 'Die Linie von Deutschland schwankt viel stärker. Hohe Berge am Äquator sind trotzdem kalt: Je höher man steigt, desto kälter wird es.',
        scene: aequator, still: 15, view: { radius: 3, target: [0, -0.25] },
      },
      {
        title: 'Regenzeit und Trockenzeit',
        text: '<p>In den Tropen wechselt etwas anderes: der <b>Regen</b>. Dort, wo die Sonne mittags senkrecht steht, wird der Boden sehr heiß. Warme feuchte Luft steigt auf. Es bilden sich <b>dicke Wolken</b>.</p><p>Die Sonne wandert im Jahr nach Norden und Süden, und der Regen wandert mit. So gibt es <b>Regenzeit</b> und <b>Trockenzeit</b>.</p>',
        fact: 'Das Regenband folgt der Sonne ein bisschen verspätet. Am Äquator regnet es deshalb oft zweimal im Jahr besonders viel. Die Monate im Bild sind ungefähr.',
        scene: tropen, still: 15, view: { radius: 3, target: [-0.1, -0.05] },
      },
      {
        title: 'An den Polen: Polartag und Polarnacht',
        text: '<p>Ganz im Norden und Süden ist die Erdachse so schief, dass ein Pol im Sommer immer im <b>Licht</b> liegt. Die Sonne geht tagelang nicht unter. Das ist der <b>Polartag</b>.</p><p>Im Winter ist es umgekehrt: Wochen oder Monate lang bleibt es <b>dunkel</b>. Das ist die <b>Polarnacht</b>.</p>',
        fact: 'Am Pol selbst ist ein halbes Jahr lang Tag und ein halbes Jahr lang Nacht. In der Polarnacht leuchtet manchmal das Polarlicht. In Nordnorwegen geht die Sonne im Winter wochenlang nicht auf.',
        scene: pole, still: 15, view: { radius: 3.05, target: [-0.3, -0.1] },
      },
    ],
  });
})(window.WW);
