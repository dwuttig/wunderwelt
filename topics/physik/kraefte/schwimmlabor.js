/* Unterthema: Physik › Kräfte › Schwimmlabor
   Eine 2D-Werkbank: Dinge aus dem Inventar ins Becken ziehen und zusehen, ob sie
   schwimmen, schweben oder sinken. Der Pegel steigt, wenn etwas eintaucht.
   Die Rechnung (Auftrieb, Pegel) steckt in js/engine/buoyancy.js. */
(function (WW) {
  'use strict';
  const { node, kit } = WW;

  /* ---------- Kachelbild: Glasbecken mit Holz oben und Stein unten ---------- */
  function art(scene) {
    const g = scene.add(node());
    kit.box(g, [2.1, 1.5, 1.1], '#7cc4f0', [0, -0.25, 0], 'ghost', 0.08);
    kit.box(g, [2.0, 1.0, 1.0], '#3a92d8', [0, -0.48, 0], 'glass', 0.06);
    const wood = kit.box(g, [0.7, 0.36, 0.45], '#c08048', [-0.4, 0.05, 0], 'solid', 0.12);
    kit.ball(g, '#9aa2ac', [0.45, -0.78, 0], 0.22, 'solid');
    const cork = kit.lathe(g, [[0.001, -0.2], [0.14, -0.2], [0.16, 0.2], [0.001, 0.2]], '#d8a868', [0.45, 0.1, 0]);
    const bubbles = g.add(WW.cloud(6));
    return (t) => {
      wood.pos[1] = 0.05 + Math.sin(t * 1.6) * 0.03;
      cork.pos[1] = 0.12 + Math.sin(t * 1.9 + 1) * 0.03;
      for (let i = 0; i < 6; i++) {
        const f = (t * 0.3 + i / 6) % 1;
        bubbles.set(i, [-0.7 + i * 0.28, -0.95 + f * 0.9, 0.3], 0.1, '#e8f6ff', Math.sin(f * Math.PI) * 0.8, 'bubble');
      }
      g.rot[1] = Math.sin(t * 0.35) * 0.4;
    };
  }

  /* ---------- Texte ---------- */
  /* Artikel und Fürwort je Gegenstand, damit die Sätze stimmen */
  const WORDS = {
    kork: ['Der', 'Er', 'ihn'], holz: ['Der', 'Er', 'ihn'], apfel: ['Der', 'Er', 'ihn'], ei: ['Das', 'Es', 'es'], eis: ['Der', 'Er', 'ihn'], uboot: ['Das', 'Es', 'es'],
    knetboot: ['Das', 'Es', 'es'], knetkugel: ['Die', 'Sie', 'sie'], stein: ['Der', 'Er', 'ihn'], eisen: ['Die', 'Sie', 'sie'],
  };
  const INFO = {
    leer: 'Zieh Dinge aus dem Inventar ins <b>Becken</b>. Was <b>schwimmt</b>, was <b>sinkt</b>? Tippe aufs Becken, dann kannst du eine andere <b>Flüssigkeit</b> einfüllen.',
    kork: 'Ein <b>Korken</b> ist voller winziger Luftbläschen. Darum ist er sehr leicht.',
    holz: 'Holz hat viele kleine Hohlräume mit Luft. Darum ist ein <b>Holzklotz</b> leichter als gleich viel Wasser.',
    apfel: 'Ein <b>Apfel</b> hat Luft zwischen seinen Zellen. Darum ist er leichter als gleich viel Wasser.',
    ei: 'Ein frisches <b>Ei</b> ist ein kleines bisschen schwerer als gleich viel Wasser. Probier es auch in <b>Salzwasser</b>!',
    eis: 'Ein <b>Eiswürfel</b> ist ein kleines bisschen leichter als Wasser. Darum schwimmt er, und nur ein kleines Stück schaut heraus. Im <b>Öl</b> ist er etwa genauso schwer wie das Öl.',
    uboot: 'Ein <b>U-Boot</b> hat Tanks. Sind sie voll Luft, schwimmt es oben. Lässt es Wasser hinein, wird es schwerer und taucht. Ist es genau so schwer wie das Wasser, das es verdrängt, <b>schwebt</b> es.',
    knetkugel: 'Eine <b>Kugel aus Knete</b> geht unter. Forme sie zum Boot! Es bleibt dieselbe Knete.',
    knetboot: 'Dieselbe Knete, nur als <b>Boot</b>: Innen ist jetzt Luft. Das Boot <b>verdrängt</b> viel mehr Wasser und schwimmt. So schwimmen auch Schiffe aus Stahl.',
    stein: 'Ein <b>Stein</b> ist viel schwerer als gleich viel Wasser.',
    eisen: '<b>Eisen</b> ist fast achtmal so schwer wie gleich viel Wasser.',
  };
  const TANK = {
    wasser: 'Im Becken ist <b>Wasser</b>.',
    salzleicht: 'Im Becken ist Wasser mit <b>wenig Salz</b>. Es ist ein kleines bisschen <b>schwerer</b> als Wasser und trägt etwas besser.',
    salzwasser: 'Im Becken ist <b>Salzwasser</b>. Darin ist viel Salz gelöst. Es ist <b>schwerer</b> als Wasser und trägt darum besser. Im Toten Meer kann man sogar auf dem Wasser liegen.',
    oel: 'Im Becken ist <b>Öl</b>. Öl ist <b>leichter</b> als Wasser und trägt schlechter: Die Dinge tauchen tiefer ein.',
  };
  const TANK_MORE = ' Taucht etwas ein, schiebt es die Flüssigkeit zur Seite: Es <b>verdrängt</b> sie. Darum steigt der <b>Pegel</b>. Die Flüssigkeit drückt zurück nach oben. Das ist der <b>Auftrieb</b>.';

  const LONG = 'Der <b>Pegel</b> ist gestiegen: Die Dinge im Becken <b>verdrängen</b> die Flüssigkeit. Die gestrichelte Linie zeigt, wo er am Anfang war.';
  /* Für die vorab aufgenommene Vorlesestimme (tools/vorlesen-texte.js) */
  if (WW.speech) {
    WW.speech.known(Object.values(INFO), Object.values(TANK).map((t) => t + TANK_MORE), Object.values(WW.buoyancy.KINDS).map((k) => k.title), ['Schwimmlabor', 'Becken'],
      WW.lab.riddleTexts(WW.buoyancy.LEVELS, { maxTotal: 4 }));
  }

  /* ---------- Zeichnen ---------- */
  const TAU = Math.PI * 2;
  const WALL = 10;  /* Dicke der Glaswand */
  const FILL = { leer: 0, halb: 0.5, voll: 0.92 };

  function drawThing(ctx, o) {
    const B = WW.buoyancy, k = B.KINDS[o.kind];
    ctx.save();
    ctx.translate(o.x, o.y);
    ctx.lineJoin = ctx.lineCap = 'round';
    const shape = (fill, edge) => { ctx.fillStyle = fill; ctx.fill(); if (edge) { ctx.strokeStyle = edge; ctx.lineWidth = 2; ctx.stroke(); } };
    if (o.kind === 'kork') {
      ctx.beginPath(); ctx.roundRect(-20, -27, 40, 54, 7); shape('#c8955a', '#e6bc86');
      ctx.fillStyle = '#9a6a3a';
      for (const [x, y] of [[-8, -15], [6, -6], [-5, 6], [8, 14], [-9, 19], [3, -20]]) { ctx.beginPath(); ctx.arc(x, y, 2.2, 0, TAU); ctx.fill(); }
    } else if (o.kind === 'holz') {
      ctx.beginPath(); ctx.roundRect(-48, -26, 96, 52, 6); shape('#b9783f', '#dca064');
      ctx.strokeStyle = '#8a5426'; ctx.lineWidth = 2;
      for (const y of [-13, 0, 13]) { ctx.beginPath(); ctx.moveTo(-40, y); ctx.bezierCurveTo(-15, y - 6, 15, y + 6, 40, y); ctx.stroke(); }
    } else if (o.kind === 'apfel') {
      ctx.strokeStyle = '#6a4424'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(0, -24); ctx.quadraticCurveTo(2, -34, 6, -36); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(13, -30, 9, 4.5, -0.4, 0, TAU); shape('#5cae4a');
      ctx.beginPath(); ctx.ellipse(0, 0, 33, 31, 0, 0, TAU); shape('#d8433a', '#f07a62');
      ctx.beginPath(); ctx.ellipse(-12, -11, 7, 10, -0.5, 0, TAU); shape('rgba(255,255,255,0.28)');
    } else if (o.kind === 'eis') {
      ctx.beginPath(); ctx.roundRect(-28, -28, 56, 56, 8); shape('rgba(190, 232, 255, 0.85)', '#eafaff');
      ctx.beginPath(); ctx.moveTo(-20, -20); ctx.lineTo(-4, -20); ctx.lineTo(-20, -4); ctx.closePath(); shape('rgba(255,255,255,0.55)');
      ctx.strokeStyle = 'rgba(255,255,255,0.6)'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(6, 4); ctx.lineTo(18, 16); ctx.moveTo(10, -8); ctx.lineTo(20, -2); ctx.stroke();
    } else if (o.kind === 'ei') {
      ctx.beginPath(); ctx.ellipse(0, 0, 22, 29, 0, 0, TAU); shape('#f3e6cf', '#fff8ec');
      ctx.beginPath(); ctx.ellipse(-7, -11, 5, 8, -0.3, 0, TAU); shape('rgba(255,255,255,0.5)');
    } else if (o.kind === 'uboot') {
      ctx.beginPath(); ctx.roundRect(-14, -21, 28, 14, 4); shape('#e0aa28', '#ffd86a');
      ctx.save();
      ctx.beginPath(); ctx.ellipse(0, 4, 56, 17, 0, 0, TAU); shape('#f0c23a', '#ffe08a');
      ctx.clip();
      const f = FILL[o.fill || 'leer'];
      if (f) { ctx.fillStyle = 'rgba(40, 110, 200, 0.75)'; ctx.fillRect(-56, 21 - 34 * f, 112, 34 * f); }
      ctx.restore();
      ctx.fillStyle = '#2a4a6a';
      for (const x of [-26, 0, 26]) { ctx.beginPath(); ctx.arc(x, 2, 5, 0, TAU); ctx.fill(); }
    } else if (o.kind === 'knetkugel') {
      ctx.beginPath(); ctx.arc(0, 0, 26, 0, TAU); shape('#9b6bd6', '#c4a0f0');
      ctx.beginPath(); ctx.ellipse(-9, -9, 6, 8, -0.5, 0, TAU); shape('rgba(255,255,255,0.25)');
    } else if (o.kind === 'knetboot') {
      ctx.beginPath(); ctx.moveTo(-70, -22); ctx.lineTo(70, -22); ctx.lineTo(50, 22); ctx.lineTo(-50, 22); ctx.closePath(); shape('#9b6bd6', '#c4a0f0');
      ctx.beginPath(); ctx.moveTo(-60, -22); ctx.lineTo(60, -22); ctx.lineTo(44, 12); ctx.lineTo(-44, 12); ctx.closePath(); shape('#6c45a8');
    } else if (o.kind === 'stein') {
      ctx.beginPath();
      const bump = [1, 0.92, 1.04, 0.95, 1.02, 0.9, 1.05, 0.96, 1, 0.93];
      bump.forEach((b, i) => { const a = (i / bump.length) * TAU; ctx[i ? 'lineTo' : 'moveTo'](Math.cos(a) * 37 * b, Math.sin(a) * 28 * b); });
      ctx.closePath(); shape('#8d939b', '#b8bec6');
      ctx.fillStyle = '#6e747c';
      for (const [x, y, r] of [[-12, 6, 4], [10, -8, 3], [16, 10, 2.5]]) { ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); }
    } else if (o.kind === 'eisen') {
      const g = ctx.createRadialGradient(-8, -8, 2, 0, 0, 23);
      g.addColorStop(0, '#c8d0da'); g.addColorStop(0.4, '#6a7480'); g.addColorStop(1, '#353c46');
      ctx.beginPath(); ctx.arc(0, 0, 23, 0, TAU); shape(g, '#8a94a0');
    }
    ctx.restore();
    return k;
  }

  function icon(kind, size = 64) {
    const c = document.createElement('canvas');
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    c.width = c.height = size * ratio;
    c.style.width = c.style.height = size + 'px';
    const ctx = c.getContext('2d');
    const k = WW.buoyancy.KINDS[kind], fit = Math.min(1, 100 / Math.max(k.w, k.h + 16));
    ctx.scale(ratio * size / 120, ratio * size / 120);
    ctx.translate(60, 60); ctx.scale(fit, fit); ctx.translate(-60, -60);
    drawThing(ctx, { kind, x: 60, y: 60, fill: 'leer' });
    return c;
  }

  /* Kleines Schild unter oder über einem Gegenstand */
  function tag(ctx, text, x, y) {
    ctx.save();
    ctx.font = '600 15px system-ui, sans-serif';
    const w = ctx.measureText(text).width + 18;
    ctx.fillStyle = 'rgba(12, 18, 40, 0.82)';
    ctx.strokeStyle = 'rgba(255, 195, 77, 0.8)'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.roundRect(x - w / 2, y - 12, w, 24, 12); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#ffe2a0'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(text, x, y + 1);
    ctx.restore();
  }

  /* ---------- Die Werkbank ---------- */
  function play(root, { h, speak, voice }) {
    const B = WW.buoyancy;
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const items = [];
    const tank = { left: 0, right: 0, top: 0, bottom: 0, width: 360, fill: 170, fluid: 'wasser' };
    let floor = 0, selected = null, view = [0, 0, 1, 1], scale = 1, started = false, surface = 0;

    const canvas = h('canvas', { class: 'bench-canvas', 'aria-label': 'Wasserbecken zum Ausprobieren' });
    const ctx = canvas.getContext('2d');
    const bench = h('div', { class: 'bench glass' }, canvas);

    const groups = {};
    for (const [id, k] of Object.entries(B.KINDS)) (groups[k.group] = groups[k.group] || []).push(id);
    const inventory = h('aside', { class: 'inventory glass', 'aria-label': 'Inventar' },
      h('h2', {}, 'Inventar'),
      h('p', { class: 'note' }, 'Ins Becken ziehen oder antippen'),
      ...Object.entries(groups).map(([name, ids]) => h('section', {},
        h('h3', {}, name),
        h('div', { class: 'items' }, ...ids.map((id) => {
          const b = h('button', { class: 'item', 'data-kind': id, title: B.KINDS[id].title }, icon(id), h('span', {}, B.KINDS[id].title));
          b.addEventListener('pointerdown', (e) => WW.lab.pickUp(e, {
            root, button: b, target: bench, picture: icon(id, Math.round(120 * scale)),
            drop: (at) => drop(id, at && toWorld({ clientX: at[0], clientY: at[1] })),
          }));
          b.addEventListener('click', (e) => { if (e.detail === 0) drop(id, null); });
          return b;
        })))));

    const title = h('h2', {});
    const text = h('p', {});
    const status = h('p', { class: 'status' });
    const read = speak && h('button', { class: 'ghost', onclick: () => speak(rd.active ? rd.speak() : [title.textContent, text.textContent, status.textContent], read) }, '🔊 Vorlesen');
    const about = h('div', { class: 'about' }, title, text, status);
    /* Rätselmodus (gemeinsamer Baustein js/lab.js, Stufen in js/engine/buoyancy-puzzles.js) */
    const rd = WW.lab.riddles({
      h, id: 'schwimmlabor', levels: B.LEVELS, bench, about,
      samples: B.LEVELS.flatMap((l) => [...(l.texts || []), l.win].filter(Boolean)),
      refresh: () => refresh(),
      load: (def) => {
        fitBar();
        const built = def.make();
        items.length = 0;
        tank.fluid = built.fluid;
        for (const side of ['l', 'r']) {
          const mine = built.items.filter((i) => i.side === side);
          const a = side === 'l' ? 6 : tank.right + WALL + 4, b = side === 'l' ? tank.left - WALL - 4 : view[2] - 6;
          mine.forEach((i, n) => {
            const k = B.KINDS[i.kind];
            items.push({ kind: i.kind, x: a + (n + 0.5) * (b - a) / mine.length, y: floor - k.h / 2, vy: 0, fill: 'leer', fixed: true });
          });
        }
        items.forEach(place);
        select(null);
        return built;
      },
      free: () => startFree(),
      check: (a) => a.def.check({ items, tank, held: drag && drag.moved ? drag.obj : null }),
    });
    const clear = h('button', { class: 'ghost', onclick: () => { if (rd.active) rd.start(rd.active.index); else { items.length = 0; select(null); refresh(); } } }, '↺ Alles Löschen');
    const bar = h('section', { class: 'labbar glass', 'aria-live': 'polite' },
      rd.el,
      about,
      h('div', { class: 'tools' }, read, voice && voice(), rd.modeBtn, clear));
    const ring = WW.lab.ring(bench, h);
    root.append(inventory, bench, bar);

    function actions(o) {
      if (o === tank) {
        const only = rd.active && rd.active.def.fluids;
        return Object.entries(B.FLUIDS).filter(([id]) => !only || only.includes(id)).map(([id, f]) => ({
          id: 'fl-' + id, icon: '●', label: f.title + ' einfüllen', short: f.title, color: f.color, on: tank.fluid === id,
          run: () => { tank.fluid = id; for (const x of items) x.vy = 0; refresh(); },
        }));
      }
      const list = [];
      if (o.kind === 'uboot') {
        for (const [id, icon, short, label] of [['leer', '○', 'Luft', 'Tanks voll Luft'], ['halb', '◐', 'Halb', 'Tanks halb voll Wasser'], ['voll', '●', 'Wasser', 'Tanks voll Wasser']]) {
          list.push({ id: 'tank-' + id, icon, label, short, on: (o.fill || 'leer') === id, run: () => { o.fill = id; refresh(); } });
        }
      }
      if (o.kind === 'knetkugel' || o.kind === 'knetboot') {
        const boat = o.kind === 'knetkugel';
        list.push({ id: 'formen', icon: boat ? '⛵' : '⚪', label: boat ? 'Zum Boot formen' : 'Zur Kugel formen', short: boat ? 'Boot' : 'Kugel', run: () => reshape(o, boat ? 'knetboot' : 'knetkugel') });
      }
      if (!o.fixed) list.push({ id: 'weg', icon: '🗑', label: 'Löschen', short: 'Weg', run: () => take(o) });
      return list;
    }

    /* Wie schwer im Vergleich zu gleich viel Flüssigkeit? */
    function compare(o) {
      const r = B.density(o) / B.FLUIDS[tank.fluid].density, f = B.FLUIDS[tank.fluid].title;
      const [, it] = WORDS[o.kind];
      if (B.verdict(o, tank.fluid) === 'schwebt') return `${it} ist <b>genauso schwer</b> wie gleich viel ${f}.`;
      const how = r < 0.4 ? 'viel leichter' : r < 1 ? 'leichter' : r < 2 ? 'schwerer' : 'viel schwerer';
      let s = `${it} ist <b>${how}</b> als gleich viel ${f}.`;
      if (r < 1) {
        const n = Math.max(1, Math.round(r * 10));
        s += n >= 10 ? ' Fast alles taucht ein.' : ` Etwa ${n} von 10 Teilen tauchen ein.`;
      }
      return s;
    }
    function explain() {
      let s;
      const fluid = B.FLUIDS[tank.fluid].title;
      if (selected && selected !== tank) {
        const [the, , him] = WORDS[selected.kind], name = B.KINDS[selected.kind].title;
        if (!selected.tank) s = `${the} ${name} liegt auf dem Tisch. Zieh ${him} ins Becken!`;
        else s = `${the} ${name} <b>${B.verdict(selected, tank.fluid)}</b> im ${fluid}. ` + compare(selected);
      } else if (!items.some((o) => o.tank)) s = 'Das Becken ist leer. Zieh etwas hinein!';
      else if (tank.bottom - tank.fill - surface > 1) s = LONG;
      else s = 'Tippe einen Gegenstand an: Dann erfährst du, warum er schwimmt oder sinkt.';
      if (status.innerHTML !== s) status.innerHTML = s;
    }
    function refresh() {
      const kind = selected === tank ? 'becken' : selected ? selected.kind : 'leer';
      const name = kind === 'becken' ? 'Becken' : kind === 'leer' ? 'Schwimmlabor' : B.KINDS[kind].title;
      const info = kind === 'becken' ? TANK[tank.fluid] + TANK_MORE : INFO[kind];
      if (title.textContent !== name) title.textContent = name;
      if (text.innerHTML !== info) text.innerHTML = info;
      clear.hidden = !!selected || (!rd.active && !items.length);
      clear.textContent = rd.active ? '↺ Neu starten' : '↺ Alles Löschen';
      explain();
      rd.refresh();
      updateInventory();
    }
    /* Im Rätsel liegt alles schon auf dem Tisch: das Inventar bleibt leer */
    function updateInventory() {
      const riddle = !!rd.active;
      for (const sec of inventory.querySelectorAll('section')) sec.hidden = riddle;
      inventory.querySelector('.note').hidden = riddle;
    }
    /* Die Leiste behält die Höhe ihres längsten Textes, damit die Dinge auf dem Tisch nicht rutschen */
    function fitBar() {
      bar.style.minHeight = '';
      const keep = [title.textContent, text.innerHTML, status.innerHTML];
      let max = 0;
      const tall = () => { max = Math.max(max, bar.offsetHeight); };
      if (!rd.active) {
        for (const k of Object.keys(INFO)) { title.textContent = 'Schwimmlabor'; text.innerHTML = INFO[k]; status.innerHTML = LONG; tall(); }
        for (const t of Object.values(TANK)) { title.textContent = 'Becken'; text.innerHTML = t + TANK_MORE; status.innerHTML = LONG; tall(); }
      }
      rd.measure(tall);
      [title.textContent, text.innerHTML, status.innerHTML] = keep;
      bar.style.minHeight = max + 'px';
    }
    /* Freie Werkbank: Holzklotz und Stein warten über dem Becken */
    function startFree() {
      tank.fluid = 'wasser';
      items.length = 0;
      items.push({ kind: 'holz', x: tank.left + tank.width * 0.3, y: tank.top - 50, vy: 0 }, { kind: 'stein', x: tank.left + tank.width * 0.72, y: tank.top - 50, vy: 0 });
      items.forEach(place);
      select(null);
      fitBar();
    }
    function select(o) { selected = o; refresh(); }
    function take(o) { if (o.fixed) return; items.splice(items.indexOf(o), 1); if (selected === o) select(null); refresh(); }
    function reshape(o, kind) { o.kind = kind; o.vy = 0; place(o); refresh(); }

    /* Im Becken oder auf dem Tisch daneben, nie in der Glaswand */
    function place(o) {
      const k = B.KINDS[o.kind];
      o.tank = o.x > tank.left && o.x < tank.right;
      if (o.tank) B.keep(tank, o);
      else if (o.x < tank.left) o.x = WW.clamp(o.x, k.w / 2 + 6, tank.left - WALL - k.w / 2 - 4);
      else o.x = WW.clamp(o.x, tank.right + WALL + k.w / 2 + 4, view[2] - k.w / 2 - 6);
      o.y = WW.clamp(o.y, k.h / 2 + 6, (o.tank ? tank.bottom : floor) - k.h / 2);
    }
    /* Neuen Gegenstand hinlegen. Ohne Ort: über dem Becken fallen lassen. */
    function drop(kind, at) {
      const o = { kind, x: 0, y: 0, vy: 0, fill: 'leer' };
      if (at) [o.x, o.y] = at;
      else {
        const k = B.KINDS[kind];
        const spots = [0.5, 0.25, 0.75, 0.38, 0.62].map((f) => tank.left + tank.width * f);
        o.x = spots.find((x) => items.every((b) => !b.tank || Math.abs(b.x - x) > (k.w + B.KINDS[b.kind].w) / 2)) || spots[0];
        o.y = tank.top - k.h / 2 - 10;
      }
      place(o);
      items.push(o);
      select(o);
    }
    const toWorld = (e) => {
      const r = canvas.getBoundingClientRect();
      return [(e.clientX - r.left) / scale, (e.clientY - r.top) / scale];
    };
    const onThing = (o, pt) => {
      const k = B.KINDS[o.kind];
      return Math.abs(pt[0] - o.x) <= k.w / 2 + 6 && Math.abs(pt[1] - o.y) <= k.h / 2 + 6;
    };
    const inTank = (pt) => pt[0] > tank.left - WALL && pt[0] < tank.right + WALL && pt[1] > tank.top - 10 && pt[1] < tank.bottom + WALL;

    let drag = null;
    canvas.addEventListener('pointerdown', (e) => {
      const pt = toWorld(e);
      const o = [...items].reverse().find((x) => onThing(x, pt));
      if (o) {
        select(o);
        drag = { obj: o, id: e.pointerId, dx: o.x - pt[0], dy: o.y - pt[1], from: pt, moved: false };
        canvas.setPointerCapture(e.pointerId);
      } else select(inTank(pt) ? tank : null);
    });
    canvas.addEventListener('pointermove', (e) => {
      if (!drag || drag.id !== e.pointerId) return;
      const pt = toWorld(e), o = drag.obj, k = B.KINDS[o.kind];
      if (!drag.moved && Math.hypot(pt[0] - drag.from[0], pt[1] - drag.from[1]) > 8) drag.moved = true;
      if (!drag.moved) return;
      o.x = WW.clamp(pt[0] + drag.dx, k.w / 2, view[2] - k.w / 2);
      o.y = WW.clamp(pt[1] + drag.dy, k.h / 2, view[3] - k.h / 2);
      /* Unter Wasser drücken zählt mit: auch dann steigt der Pegel */
      o.tank = o.x > tank.left && o.x < tank.right && o.y + k.h / 2 > tank.top;
      if (o.tank) o.y = Math.min(o.y, tank.bottom - k.h / 2);
      inventory.classList.toggle('target', WW.lab.over(inventory, e));
    });
    const release = (e) => {
      if (!drag || drag.id !== e.pointerId) return;
      const o = drag.obj;
      if (drag.moved) {
        if (e.type !== 'pointercancel' && WW.lab.over(inventory, e)) take(o);
        else { place(o); o.vy = 0; }
      }
      inventory.classList.remove('target');
      drag = null;
      refresh();
    };
    canvas.addEventListener('pointerup', release);
    canvas.addEventListener('pointercancel', release);

    /* Becken mittig auf dem Tisch; Dinge wandern beim Größerziehen mit */
    function layout() {
      const old = { left: tank.left, bottom: tank.bottom, floor };
      floor = view[3] - 36;
      tank.bottom = floor - WALL;
      tank.top = tank.bottom - Math.min(320, view[3] - 150);
      tank.fill = Math.round((tank.bottom - tank.top) * 0.55);
      tank.left = Math.round(view[2] / 2 - tank.width / 2);
      tank.right = tank.left + tank.width;
      for (const o of items) {
        if (o.tank) { o.x += tank.left - old.left; o.y += tank.bottom - old.bottom; } else {
          /* Dinge rechts vom Becken wandern mit ihm, links bleiben sie am Rand */
          if (o.x > old.left + tank.width / 2) o.x += tank.left - old.left;
          o.y += floor - old.floor;
        }
        place(o);
      }
    }
    function resize() {
      const r = canvas.getBoundingClientRect();
      if (r.width < 2 || r.height < 2) return false;
      const ratio = Math.min(window.devicePixelRatio || 1, 1.5);
      const w = Math.round(r.width * ratio), hh = Math.round(r.height * ratio);
      if (canvas.width !== w || canvas.height !== hh) {
        canvas.width = w; canvas.height = hh;
        scale = Math.min(1, r.width / 700, r.height / 480);
        view = [0, 0, r.width / scale, r.height / scale];
        layout();
        if (!started) {
          started = true;
          startFree();
        }
      }
      ctx.setTransform(ratio * scale, 0, 0, ratio * scale, 0, 0);
      return true;
    }

    function drawTank(time) {
      const f = B.FLUIDS[tank.fluid], L = tank.left, R = tank.right;
      /* Flüssigkeit über den Dingen: sie schimmern durch */
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(L, tank.bottom);
      for (let x = L; x <= R; x += 6) ctx.lineTo(x, surface + (calm ? 0 : Math.sin(x * 0.045 + time * 2.2) * 1.6));
      ctx.lineTo(R, tank.bottom);
      ctx.closePath();
      ctx.fillStyle = f.color; ctx.globalAlpha = 0.34; ctx.fill();
      ctx.globalAlpha = 0.9; ctx.strokeStyle = f.color; ctx.lineWidth = 2.5;
      ctx.beginPath();
      for (let x = L; x <= R; x += 6) ctx[x === L ? 'moveTo' : 'lineTo'](x, surface + (calm ? 0 : Math.sin(x * 0.045 + time * 2.2) * 1.6));
      ctx.stroke();
      ctx.restore();
      /* Anfangspegel und Skala an der Wand */
      const start = tank.bottom - tank.fill;
      ctx.save();
      ctx.strokeStyle = 'rgba(255, 226, 160, 0.75)'; ctx.setLineDash([7, 6]); ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(L - WALL - 26, start); ctx.lineTo(R, start); ctx.stroke();
      ctx.setLineDash([]);
      ctx.strokeStyle = 'rgba(214, 236, 255, 0.55)'; ctx.lineWidth = 1.5;
      for (let y = tank.bottom - 20, i = 1; y > tank.top + 4; y -= 20, i++) { ctx.beginPath(); ctx.moveTo(R - (i % 5 ? 8 : 16), y); ctx.lineTo(R, y); ctx.stroke(); }
      ctx.fillStyle = 'rgba(255, 226, 160, 0.9)'; ctx.font = '600 13px system-ui, sans-serif'; ctx.textAlign = 'right'; ctx.textBaseline = 'bottom';
      ctx.fillText('Anfang', L - WALL - 4, start - 3);
      /* Rätsel mit Markierung: so hoch soll der Pegel steigen */
      const goal = rd.active && rd.active.built && rd.active.built.mark;
      if (goal) {
        const my = start - goal / tank.width;
        ctx.strokeStyle = '#ff6b6b'; ctx.fillStyle = '#ff9a9a'; ctx.lineWidth = 3; ctx.setLineDash([]);
        ctx.beginPath(); ctx.moveTo(L - WALL - 26, my); ctx.lineTo(R + WALL + 8, my); ctx.stroke();
        ctx.fillText('Ziel', L - WALL - 4, my - 3);
      }
      if (start - surface > 1) {
        ctx.strokeStyle = '#ffc34d'; ctx.fillStyle = '#ffc34d'; ctx.lineWidth = 3;
        const x = R + WALL + 16;
        ctx.beginPath(); ctx.moveTo(x, start); ctx.lineTo(x, surface + 6); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(x - 7, surface + 9); ctx.lineTo(x, surface); ctx.lineTo(x + 7, surface + 9); ctx.fill();
      }
      ctx.restore();
      /* Glaswände und Boden */
      ctx.save();
      ctx.fillStyle = 'rgba(200, 236, 255, 0.18)'; ctx.strokeStyle = 'rgba(214, 244, 255, 0.75)'; ctx.lineWidth = 2;
      ctx.shadowColor = 'rgba(160, 220, 255, 0.6)'; ctx.shadowBlur = 10 * WW.glow.flat;
      ctx.beginPath();
      ctx.moveTo(L - WALL, tank.top); ctx.lineTo(L - WALL, tank.bottom + WALL); ctx.lineTo(R + WALL, tank.bottom + WALL); ctx.lineTo(R + WALL, tank.top);
      ctx.lineTo(R, tank.top); ctx.lineTo(R, tank.bottom); ctx.lineTo(L, tank.bottom); ctx.lineTo(L, tank.top); ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.restore();
      if (selected === tank) {
        ctx.save();
        ctx.strokeStyle = 'rgba(255, 195, 77, 0.95)'; ctx.setLineDash([8, 6]); ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.roundRect(L - WALL - 8, tank.top - 8, tank.width + 2 * WALL + 16, tank.bottom - tank.top + WALL + 16, 14); ctx.stroke();
        ctx.restore();
      }
    }

    let time = 0, last = performance.now(), acc = 0;
    function frame(now) {
      if (!canvas.isConnected) return;
      /* Energie sparen: höchstens 30 Bilder pro Sekunde (beim Ziehen volle Rate) */
      if (!drag && now - last < 30) return;
      const dt = Math.min(0.1, (now - last) / 1000);
      time += dt; last = now;
      if (!resize()) return;
      const held = drag && drag.moved ? drag.obj : null;
      for (acc += dt; acc > 1 / 120; acc -= 1 / 120) B.step(tank, floor, items, 1 / 120, held);
      const before = surface;
      surface = B.level(tank, items);
      if (Math.abs(before - surface) > 0.5) explain();
      if (rd.active) rd.judge();

      ctx.clearRect(0, 0, view[2], view[3]);
      /* Tisch */
      ctx.fillStyle = 'rgba(160, 205, 255, 0.14)';
      ctx.fillRect(0, floor, view[2], view[3] - floor);
      ctx.fillStyle = 'rgba(200, 230, 255, 0.4)';
      ctx.fillRect(0, floor, view[2], 2);
      for (const o of items) drawThing(ctx, o);
      drawTank(time);
      for (const o of items) {
        if (!o.tank || o === held || o === selected || !B.submerged(o, surface)) continue;
        const k = B.KINDS[o.kind];
        tag(ctx, B.verdict(o, tank.fluid), o.x, o.y - k.h / 2 - 18);
      }
      if (selected && selected !== tank) {
        const k = B.KINDS[selected.kind];
        ctx.save();
        ctx.strokeStyle = 'rgba(255, 195, 77, 0.95)'; ctx.setLineDash([8, 6]); ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.roundRect(selected.x - k.w / 2 - 8, selected.y - k.h / 2 - 8, k.w + 16, k.h + 16, 12); ctx.stroke();
        ctx.restore();
      }
      if (selected === tank) ring.show(actions(tank), (tank.left + tank.right) / 2 * scale, tank.top * scale, 30);
      else if (selected && !held) {
        const k = B.KINDS[selected.kind];
        ring.show(actions(selected), selected.x * scale, selected.y * scale, Math.max(k.w, k.h) / 2 * scale + 50);
      } else ring.hide();
    }
    refresh();
    WW.lab.loop(canvas, frame, { busy: () => items.some((o) => Math.abs(o.vy || 0) > 8 || Math.abs(o.vx || 0) > 8) });

    return (key) => {
      if (selected && selected !== tank && (key === 'Delete' || key === 'Backspace')) take(selected);
    };
  }

  WW.addLesson({
    section: 'physik',
    topic: 'kraefte',
    id: 'schwimmlabor',
    title: 'Schwimmlabor',
    tagline: 'Was schwimmt, was sinkt?',
    art,
    view: { radius: 1.5 },
    thumbView: { radius: 2.0 },
    play,
  });
})(window.WW);
