/* Unterthema: Mathematik › Mathe Klasse 2 › Zahlenwerkstatt
   Eine 2D-Werkbank mit Zehnerstangen und Einerwürfeln: Zahlen bis 100 legen, Einer zu einem
   Zehner bündeln, einen Zehner in zehn Einer tauschen, plus und minus über den Zehner.
   Die Rechnung steckt in js/engine/stellen.js, die Rätsel in js/engine/stellen-puzzles.js.
   Gezeichnet wird nur, wenn sich etwas ändert (spart Strom). */
(function (WW) {
  'use strict';
  const { node, kit } = WW;
  const X = WW.stellen;

  /* ---------- Kachelbild: Zehnerstange und Einerwürfel ---------- */
  function art(scene) {
    const g = scene.add(node());
    for (let i = 0; i < 3; i++) kit.box(g, [0.34, 1.9, 0.34], '#ffb04e', [-1.3 + i * 0.5, 0, 0], 'solid', 0.08);
    for (let i = 0; i < 4; i++) kit.box(g, [0.38, 0.38, 0.38], '#f0766a', [0.7 + (i % 2) * 0.5, -0.5 + Math.floor(i / 2) * 0.5, 0], 'solid', 0.08);
    return (t) => { g.rot[1] = Math.sin(t * 0.35) * 0.4; };
  }

  /* ---------- Texte ---------- */
  const INFO = {
    leer: 'Eine <b>Zehnerstange</b> sind 10 Einer. Zieh Zehnerstangen und Einerwürfel auf die Tafel und lege so Zahlen bis 100.',
    z: 'Die <b>Zehner</b> stehen links. Eine Stange ist 10 wert. Du kannst sie wegnehmen oder in <b>10 Einer tauschen</b>.',
    e: 'Die <b>Einer</b> stehen rechts. Hast du 10 Einer, kannst du sie zu <b>1 Zehner bündeln</b>.',
  };
  const M = X.MSG;
  const NAMES = { z: 'Zehnerstange', e: 'Einerwürfel' };
  const HEAD = { z: 'Zehner', e: 'Einer' };

  /* ---------- Zeichnen ---------- */
  const TAU = Math.PI * 2;
  const COLOR = { z: ['#ffb04e', '#fff0c8'], e: ['#f0766a', '#ffd0c0'] };

  /* ein Würfel; Rand heller, damit er leuchtet */
  function cube(ctx, x, y, s, kind, lift = 0) {
    const c = COLOR[kind];
    ctx.save();
    ctx.shadowColor = c[0]; ctx.shadowBlur = 8 * WW.glow.flat;
    ctx.fillStyle = c[0]; ctx.strokeStyle = c[1]; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.roundRect(x, y - lift, s, s, s * 0.22); ctx.fill(); ctx.stroke();
    ctx.restore();
  }
  function icon(kind, size = 64) {
    const c = document.createElement('canvas');
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    c.width = c.height = size * ratio;
    c.style.width = c.style.height = size + 'px';
    const ctx = c.getContext('2d');
    ctx.scale(ratio * size / 64, ratio * size / 64);
    if (kind === 'z') for (let i = 0; i < 10; i++) cube(ctx, 26, 6 + i * 5.2, 12, 'z'); /* zehn kleine Würfel zur Stange */
    else cube(ctx, 18, 18, 28, 'e');
    return c;
  }

  function play(root, { h, speak, voice }) {
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const s = { z: 0, e: 0 };
    const added = { z: 0, e: 0 };       /* wie viele hat das Kind im Rätsel schon aufgelegt */
    let selected = null, notice = null, view = [0, 0, 700, 480], scale = 1;
    let pop = null, raf = 0, started = false;

    const canvas = h('canvas', { class: 'bench-canvas', 'aria-label': 'Tafel mit Zehnern und Einern' });
    const ctx = canvas.getContext('2d');
    const bench = h('div', { class: 'bench glass' }, canvas);

    const itemEls = {};
    const inventory = h('aside', { class: 'inventory glass', 'aria-label': 'Inventar' },
      h('h2', {}, 'Inventar'),
      h('p', { class: 'note' }, 'Auf die Tafel ziehen oder antippen'),
      h('div', { class: 'items' }, ...['z', 'e'].map((kind) => {
        const b = h('button', { class: 'item', 'data-kind': kind, title: NAMES[kind] }, icon(kind), h('span', {}, NAMES[kind]));
        b.addEventListener('pointerdown', (e) => WW.lab.pickUp(e, {
          root, button: b, target: bench, picture: icon(kind, 64),
          drop: (at) => put(kind, at),
        }));
        b.addEventListener('click', (e) => { if (e.detail === 0) put(kind, null); });
        itemEls[kind] = b;
        return b;
      })));

    const title = h('h2', {});
    const text = h('p', {});
    const status = h('p', { class: 'status' });
    const about = h('div', { class: 'about' }, title, text, status);
    const rd = WW.lab.riddles({
      h, id: 'zahlenwerkstatt', levels: X.LEVELS, bench, about,
      samples: [...Object.values(M), ...X.allSays().slice(-1), ...X.LEVELS.flatMap((l) => l.texts || [])],
      refresh: () => refresh(),
      load: (def) => { startState(def.start); fitBar(); refresh(); return { start: def.start || null }; },
      free: () => { startState(null); refresh(); },
      check: (a) => { const r = a.def.check(s); return { done: r.done, status: notice || r.note || X.status(s) }; },
    });
    const read = speak && h('button', { class: 'ghost', onclick: () => speak(rd.active ? rd.speak() : [title.textContent, text.textContent, status.textContent], read) }, '🔊 Vorlesen');
    const clear = h('button', { class: 'ghost', onclick: () => { startState(rd.active ? rd.active.def.start : null); refresh(); } }, '↺ Alles leeren');
    const bar = h('section', { class: 'labbar glass', 'aria-live': 'polite' },
      rd.el, about,
      h('div', { class: 'tools' }, read, voice && voice(), rd.modeBtn, clear));
    const ring = WW.lab.ring(bench, h);
    root.append(inventory, bench, bar);

    function startState(start) {
      s.z = start ? start.z : 0; s.e = start ? start.e : 0;
      added.z = added.e = 0; selected = null; notice = null; pop = null;
    }
    const left = (kind) => { const l = rd.limit(kind); return l === null ? Infinity : l - added[kind]; };
    const changed = () => { refresh(); if (rd.active) rd.judge(); };

    /* Ein Teil auf die Tafel legen (at: Stelle in der Welt oder null) */
    function put(kind, at) {
      if (left(kind) <= 0) return;
      if (at) {
        const p = toWorld({ clientX: at[0], clientY: at[1] });
        if (p[1] < 60) { notice = M.daneben; refresh(); return; }
      }
      if (!X.canAdd(s, kind)) { notice = X.value(s) + (kind === 'z' ? 10 : 1) > X.MAX ? M.voll : M.keinPlatz; selected = kind; refresh(); return; }
      X.apply(s, kind); added[kind]++;
      notice = null; selected = kind;
      popAt(kind, s[kind] - 1);
      changed();
    }
    function act(action, kind) {
      const before = { z: s.z, e: s.e };
      if (!X.apply(s, action)) {
        notice = action === 'bundle' ? (s.e < 10 ? M.zuWenigEiner : M.keinPlatz) : action === 'unbundle' ? (s.z < 1 ? M.zuWenigZehner : M.keinPlatz) : M.nichts;
        refresh(); return;
      }
      if (action[0] === '-' && added[kind] > 0) added[kind]--;
      notice = null;
      if (action === 'bundle') popAt('z', s.z - 1);
      if (action === 'unbundle') for (let i = before.e; i < s.e; i++) popAt('e', i);
      changed();
    }
    const actions = (kind) => kind === 'z' ? [
      { id: 'z-weg', icon: '➖', label: 'Eine Zehnerstange wegnehmen', short: 'Wegnehmen', run: () => act('-z', 'z') },
      { id: 'tauschen', icon: '✂️', label: 'Einen Zehner in zehn Einer tauschen', short: 'Tauschen', run: () => act('unbundle', 'z') },
    ] : [
      { id: 'e-weg', icon: '➖', label: 'Einen Einerwürfel wegnehmen', short: 'Wegnehmen', run: () => act('-e', 'e') },
      { id: 'buendeln', icon: '🔗', label: 'Zehn Einer zu einem Zehner bündeln', short: 'Bündeln', run: () => act('bundle', 'e') },
    ];

    /* kleine Einblendung eines neuen Teils (nur kurz, dann ruht die Zeichnung) */
    function popAt(kind, index) { if (!calm) pop = { kind, index, t: 0.28 }; }

    function refresh() {
      const name = selected ? HEAD[selected] : 'Zahlenwerkstatt';
      const info = selected ? INFO[selected] : INFO.leer;
      if (title.textContent !== name) title.textContent = name;
      if (text.innerHTML !== info) text.innerHTML = info;
      const m = notice || X.status(s) + (s.e < 10 && !selected && X.value(s) ? ' ' + M.tippen : '');
      if (status.innerHTML !== m) status.innerHTML = m;
      const start = rd.active && rd.active.def.start;
      clear.hidden = !(s.z !== (start ? start.z : 0) || s.e !== (start ? start.e : 0));
      clear.textContent = rd.active ? '↺ Neu starten' : '↺ Alles leeren';
      rd.refresh();
      for (const kind of ['z', 'e']) {
        const limit = rd.limit(kind), n = left(kind);
        itemEls[kind].hidden = limit === 0;
        itemEls[kind].disabled = n <= 0;
        const label = NAMES[kind] + (limit ? ' ×' + Math.max(0, n) : '');
        if (itemEls[kind].lastChild.textContent !== label) itemEls[kind].lastChild.textContent = label;
      }
      invalidate();
    }
    function fitBar() {
      bar.style.minHeight = '';
      const keep = [title.textContent, text.innerHTML, status.innerHTML];
      let max = 0;
      const tall = () => { max = Math.max(max, bar.offsetHeight); };
      if (!rd.active) {
        for (const t of Object.values(INFO)) for (const m of [M.buendeln, M.tippen, M.leer]) { title.textContent = 'Zahlenwerkstatt'; text.innerHTML = t; status.innerHTML = X.say(100) + ' ' + m; tall(); }
      }
      rd.measure(tall);
      [title.textContent, text.innerHTML, status.innerHTML] = keep;
      bar.style.minHeight = max + 'px';
    }

    const toWorld = (e) => {
      const r = canvas.getBoundingClientRect();
      return [(e.clientX - r.left) / scale, (e.clientY - r.top) / scale];
    };
    canvas.addEventListener('pointerdown', (e) => {
      const p = toWorld(e);
      selected = p[0] < view[2] / 2 ? 'z' : 'e';
      notice = null;
      refresh();
    });

    /* Flächen der beiden Spalten */
    const panel = (kind) => {
      const gap = 14, w = (view[2] - 3 * gap) / 2;
      return { x: gap + (kind === 'z' ? 0 : w + gap), y: 78, w, h: view[3] - 78 - gap };
    };

    function draw() {
      ctx.clearRect(0, 0, view[2], view[3]);
      /* große Zahl oben */
      ctx.save();
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillStyle = '#ffe2a0'; ctx.font = '700 44px system-ui, sans-serif';
      ctx.shadowColor = 'rgba(255, 195, 77, 0.8)'; ctx.shadowBlur = 14 * WW.glow.flat;
      ctx.fillText(String(X.value(s)), view[2] / 2, 36);
      ctx.restore();
      for (const kind of ['z', 'e']) {
        const p = panel(kind), on = selected === kind;
        ctx.save();
        ctx.fillStyle = on ? 'rgba(255, 195, 77, 0.10)' : 'rgba(160, 205, 255, 0.07)';
        ctx.strokeStyle = on ? 'rgba(255, 195, 77, 0.9)' : 'rgba(200, 230, 255, 0.35)';
        ctx.lineWidth = on ? 2.5 : 1.5; ctx.setLineDash(on ? [8, 6] : []);
        ctx.beginPath(); ctx.roundRect(p.x, p.y, p.w, p.h, 16); ctx.fill(); ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = 'rgba(255, 226, 160, 0.95)'; ctx.font = '600 16px system-ui, sans-serif';
        ctx.textAlign = 'center'; ctx.textBaseline = 'top';
        ctx.fillText(HEAD[kind] + ' · ' + s[kind], p.x + p.w / 2, p.y + 10);
        ctx.restore();
        const lift = (i) => (pop && pop.kind === kind && pop.index === i ? Math.sin((1 - pop.t / 0.28) * Math.PI) * 12 : 0);
        if (kind === 'z') {
          /* Stangen nebeneinander, jede aus zehn Würfeln */
          const pitch = Math.min(46, (p.w - 24) / 10), cs = Math.min(pitch * 0.62, (p.h - 70) / 10 - 3);
          const x0 = p.x + (p.w - pitch * 10) / 2 + (pitch - cs) / 2, y0 = p.y + 44;
          for (let i = 0; i < s.z; i++) for (let j = 0; j < 10; j++) cube(ctx, x0 + i * pitch, y0 + j * (cs + 3), cs, 'z', lift(i));
        } else {
          /* Einer in zwei Reihen zu je 10; die ersten zehn sind umrahmt, wenn man sie bündeln kann */
          const pitch = Math.min(46, (p.w - 24) / 10), cs = Math.min(pitch * 0.72, 34);
          const x0 = p.x + (p.w - pitch * 10) / 2 + (pitch - cs) / 2, y0 = p.y + 54;
          for (let i = 0; i < s.e; i++) cube(ctx, x0 + (i % 10) * pitch, y0 + Math.floor(i / 10) * (cs + 14), cs, 'e', lift(i));
          if (s.e >= 10) {
            ctx.save();
            ctx.strokeStyle = 'rgba(125, 255, 160, 0.9)'; ctx.lineWidth = 2.5; ctx.setLineDash([8, 6]);
            ctx.beginPath(); ctx.roundRect(x0 - 6, y0 - 7, pitch * 9 + cs + 12, cs + 14, 10); ctx.stroke();
            ctx.restore();
          }
        }
      }
      if (selected) {
        const p = panel(selected);
        ring.show(actions(selected), (p.x + p.w / 2) * scale, (p.y + p.h - 28) * scale, 46);
      } else ring.hide();
    }

    /* Nur zeichnen, wenn sich etwas geändert hat; Einblendungen laufen kurz weiter */
    let last = 0;
    function invalidate() { if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); } }
    function frame(now) {
      raf = 0;
      if (!canvas.isConnected) return;
      const r = canvas.getBoundingClientRect();
      if (r.width < 2 || r.height < 2) { raf = requestAnimationFrame(frame); return; }
      const ratio = Math.min(window.devicePixelRatio || 1, 1.5);
      const w = Math.round(r.width * ratio), hh = Math.round(r.height * ratio);
      if (canvas.width !== w || canvas.height !== hh) {
        canvas.width = w; canvas.height = hh;
        scale = Math.min(1, r.width / 700, r.height / 480);
        view = [0, 0, r.width / scale, r.height / scale];
        if (!started) { started = true; refresh(); return; }
      }
      ctx.setTransform(ratio * scale, 0, 0, ratio * scale, 0, 0);
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      if (pop) { pop.t -= dt; if (pop.t <= 0) pop = null; }
      draw();
      if (rd.active) rd.judge();
      if (pop) raf = requestAnimationFrame(frame);
    }
    if (typeof ResizeObserver !== 'undefined') new ResizeObserver(() => invalidate()).observe(canvas);
    refresh();
    fitBar();

    return (key) => {
      if (selected && (key === 'Delete' || key === 'Backspace')) act('-' + selected, selected);
    };
  }

  if (WW.speech) {
    WW.speech.known(Object.values(INFO), Object.values(M), X.allSays(), Object.values(NAMES), Object.values(HEAD),
      'Zahlenwerkstatt', WW.lab.riddleTexts(X.LEVELS));
  }

  WW.addLesson({
    section: 'mathematik',
    topic: 'klasse2',
    id: 'zahlenwerkstatt',
    title: 'Zahlenwerkstatt',
    tagline: 'Zehner und Einer legen, bündeln und tauschen',
    art,
    view: { radius: 2.2 },
    thumbView: { radius: 2.6 },
    play,
  });
})(window.WW);
