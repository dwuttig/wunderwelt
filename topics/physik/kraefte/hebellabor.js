/* Unterthema: Physik › Kräfte › Hebellabor
   Eine 2D-Wippe zum Ausprobieren: Gewichte auf die Rasten legen, den Drehpunkt verschieben und sehen,
   wann die Wippe im Gleichgewicht ist (Gewicht · Abstand links = rechts).
   Die Rechnung steckt in js/engine/lever.js, die Rätsel in js/engine/lever-puzzles.js.
   Gezeichnet wird nur, solange sich etwas bewegt (spart Strom). */
(function (WW) {
  'use strict';
  const { node, kit } = WW;
  const X = WW.lever;

  /* ---------- Kachelbild: Wippe mit zwei Klötzen ---------- */
  function art(scene) {
    const g = scene.add(node());
    const seesaw = g.add(node());
    kit.box(seesaw, [3.2, 0.2, 0.5], '#d9c58a', [0, 0.1, 0], 'solid', 0.1);
    kit.box(seesaw, [0.6, 0.6, 0.6], '#58b8e0', [-1.1, 0.5, 0], 'solid', 0.12);
    kit.box(seesaw, [0.45, 0.45, 0.45], '#ffb04e', [1.0, 0.43, 0], 'solid', 0.12);
    const fulcrum = kit.box(g, [0.7, 0.7, 0.55], '#9aa3b4', [0, -0.35, 0], 'solid', 0.08);
    fulcrum.rot = [0, 0, Math.PI / 4];
    return (t) => { seesaw.rot = [0, 0, Math.sin(t * 0.9) * 0.14]; g.rot[1] = Math.sin(t * 0.35) * 0.35; };
  }

  /* ---------- Texte ---------- */
  const INFO = {
    leer: 'Eine Wippe ist ein <b>Hebel</b>. Zieh <b>Gewichte</b> auf die Wippe. Das graue Dreieck ist der <b>Drehpunkt</b>.',
    regel: 'Merke: Eine Seite dreht umso stärker, je <b>schwerer</b> das Gewicht ist und je <b>weiter</b> es vom Drehpunkt weg liegt. Gewicht · Abstand.',
    gewicht: 'Mit den Pfeilen schiebst du das Gewicht ein Stück weiter. Je weiter weg vom Drehpunkt, desto stärker drückt es.',
    drehpunkt: 'Der <b>Drehpunkt</b> ist die Stelle, um die sich die Wippe dreht. Schiebst du ihn, ändern sich alle Abstände.',
    fest: 'Dieses Teil ist <b>fest</b>. Du kannst es nicht verschieben.',
  };
  const M = X.MSG;
  const HEAD = { leer: 'Hebellabor', gewicht: 'Gewicht', drehpunkt: 'Drehpunkt', fest: 'Festes Teil' };
  const NOTE = { links: 'Links', rechts: 'Rechts' };

  /* ---------- Zeichnen ---------- */
  function icon(kind, size = 64) {
    const c = document.createElement('canvas');
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    c.width = c.height = size * ratio;
    c.style.width = c.style.height = size + 'px';
    const ctx = c.getContext('2d');
    ctx.scale(ratio * size / 64, ratio * size / 64);
    weight(ctx, 32, 32, 38, 34, kind, X.KINDS[kind].kg, false);
    return c;
  }
  /* ein Gewicht, Mitte (x, y) */
  function weight(ctx, x, y, w, h, kind, kg, selected) {
    const k = X.KINDS[kind];
    ctx.save();
    ctx.shadowColor = k.color; ctx.shadowBlur = 8 * WW.glow.flat;
    ctx.fillStyle = k.color; ctx.strokeStyle = selected ? '#ffe2a0' : k.edge; ctx.lineWidth = selected ? 3 : 1.5;
    ctx.beginPath();
    if (kind === 'stein') {
      ctx.moveTo(x - w * 0.5, y + h * 0.5); ctx.lineTo(x - w * 0.46, y - h * 0.1); ctx.lineTo(x - w * 0.18, y - h * 0.5);
      ctx.lineTo(x + w * 0.22, y - h * 0.46); ctx.lineTo(x + w * 0.5, y - h * 0.05); ctx.lineTo(x + w * 0.5, y + h * 0.5);
      ctx.closePath();
    } else ctx.roundRect(x - w / 2, y - h / 2, w, h, 6);
    ctx.fill(); ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#18202c'; ctx.font = '700 13px "Nunito", system-ui, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(kg + ' kg', x, y + (kind === 'stein' ? h * 0.12 : 0));
    ctx.restore();
  }

  function play(root, { h, speak, voice }) {
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let s = X.newState(null);
    let sel = null;               /* { item: Index } oder { pivot: true } */
    let notice = null, view = [0, 0, 700, 480], scale = 1;
    let cur = 0, vel = 0, raf = 0, started = false, last = 0;
    let hits = [], pivotHit = null;

    const canvas = h('canvas', { class: 'bench-canvas', 'aria-label': 'Wippe mit Gewichten' });
    const ctx = canvas.getContext('2d');
    const bench = h('div', { class: 'bench glass' }, canvas);

    const itemEls = {};
    const inventory = h('aside', { class: 'inventory glass', 'aria-label': 'Inventar' },
      h('h2', {}, 'Inventar'),
      h('p', { class: 'note' }, 'Auf die Wippe ziehen oder antippen'),
      h('div', { class: 'items' }, ...X.ORDER.map((kind) => {
        const b = h('button', { class: 'item', 'data-kind': kind, title: X.KINDS[kind].name }, icon(kind), h('span', {}, X.KINDS[kind].name));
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
      h, id: 'hebellabor', levels: X.LEVELS, bench, about,
      samples: [...Object.values(M)],
      refresh: () => refresh(),
      load: (def) => { start(def.start); fitBar(); refresh(); return { start: def.start }; },
      free: () => { start(null); refresh(); },
      check: (a) => { const r = a.def.check(s); return { done: r.done, status: notice || r.note || X.status(s) }; },
    });
    const read = speak && h('button', { class: 'ghost', onclick: () => speak(rd.active ? rd.speak() : [title.textContent, text.textContent, status.textContent], read) }, '🔊 Vorlesen');
    const clear = h('button', { class: 'ghost', onclick: () => { start(rd.active ? rd.active.def.start : null); refresh(); } }, '↺ Alles leeren');
    const bar = h('section', { class: 'labbar glass', 'aria-live': 'polite' },
      rd.el, about,
      h('div', { class: 'tools' }, read, voice && voice(), rd.modeBtn, clear));
    const ring = WW.lab.ring(bench, h);
    root.append(inventory, bench, bar);

    const pivotFree = () => !rd.active || !!rd.active.def.pivotFree;
    function start(def) {
      s = X.newState(def); sel = null; notice = null; cur = 0; vel = 0;
    }
    const left = (kind) => { const l = rd.limit(kind); return l === null ? Infinity : l - X.count(s, kind); };
    const changed = () => { refresh(); if (rd.active) rd.judge(); };

    /* ---------- Maße der Wippe ---------- */
    function geo() {
      const W = view[2], H = view[3];
      const d = Math.min(54, (W - 40) / (2 * X.R + 2.2));
      const cx = W / 2, fy = H * 0.5, ground = H - 20;
      const px = cx + s.pivot * d;
      return { W, H, d, cx, fy, ground, px, half: (X.R + 0.9) * d };
    }
    /* Punkt der Wippe (Abstand lx vom Drehpunkt nach rechts, ly nach oben) auf dem Bild */
    function toScreen(g, lx, ly) {
      const c = Math.cos(cur), sn = Math.sin(cur);
      return [g.px + lx * c + ly * sn, g.fy + lx * sn - ly * c];
    }
    function notchAt(g, e) {
      const p = toWorld(e);
      const dx = p[0] - g.px, dy = p[1] - g.fy, c = Math.cos(cur), sn = Math.sin(cur);
      const lx = dx * c + dy * sn, ly = -dx * sn + dy * c;   /* in der Wippe: ly < 0 ist oberhalb */
      const n = Math.round((lx + g.px - g.cx) / g.d);
      return { n, above: ly < 40 && ly > -260 };
    }

    /* ---------- Handlungen ---------- */
    function put(kind, at) {
      if (left(kind) <= 0) return;
      const g = geo();
      let n;
      if (at) {
        const r = notchAt(g, { clientX: at[0], clientY: at[1] });
        if (!r.above || Math.abs(r.n) > X.R) { notice = M.daneben; refresh(); return; }
        n = r.n;
      } else {
        const order = [1, 2, 3, 4, 5, 6, -1, -2, -3, -4, -5, -6];
        n = order.find((v) => X.canAdd(s, v));
        if (n === undefined) n = 0;
      }
      if (!X.add(s, kind, n)) { notice = M.voll; refresh(); return; }
      notice = null; sel = { item: s.items.length - 1 };
      changed();
    }
    function moveItem(dir) {
      if (!sel || sel.item === undefined) return;
      if (!X.move(s, sel.item, dir)) { notice = Math.abs(s.items[sel.item].pos + dir) > X.R ? M.rand : M.voll; refresh(); return; }
      notice = null; changed();
    }
    function takeAway() {
      if (!sel || sel.item === undefined) return;
      X.remove(s, sel.item); sel = null; notice = null; changed();
    }
    function movePivot(dir) {
      if (!X.movePivot(s, dir)) { notice = M.rand; refresh(); return; }
      notice = null; changed();
    }
    const itemActions = () => [
      { id: 'links', icon: '◀', label: 'Ein Stück nach links schieben', short: 'Links', run: () => moveItem(-1) },
      { id: 'rechts', icon: '▶', label: 'Ein Stück nach rechts schieben', short: 'Rechts', run: () => moveItem(1) },
      { id: 'weg', icon: '➖', label: 'Gewicht wegnehmen', short: 'Wegnehmen', run: takeAway },
    ];
    const pivotActions = () => [
      { id: 'links', icon: '◀', label: 'Drehpunkt nach links schieben', short: 'Links', run: () => movePivot(-1) },
      { id: 'rechts', icon: '▶', label: 'Drehpunkt nach rechts schieben', short: 'Rechts', run: () => movePivot(1) },
    ];

    function selection() {
      if (!sel) return 'none';
      if (sel.pivot) return pivotFree() ? 'drehpunkt' : 'fest';
      const it = s.items[sel.item];
      return !it ? 'none' : it.locked ? 'fest' : 'gewicht';
    }

    function refresh() {
      const what = selection();
      const name = what === 'none' ? HEAD.leer : HEAD[what];
      const info = what === 'none' ? (s.items.length ? INFO.regel : INFO.leer) : INFO[what];
      if (title.textContent !== name) title.textContent = name;
      if (text.innerHTML !== info) text.innerHTML = info;
      const m = notice || X.status(s);
      if (status.innerHTML !== m) status.innerHTML = m;
      const st = rd.active && rd.active.def.start;
      clear.hidden = !(X.placed(s).length || s.pivot !== ((st && st.pivot) || 0));
      clear.textContent = rd.active ? '↺ Neu starten' : '↺ Alles leeren';
      rd.refresh();
      for (const kind of X.ORDER) {
        const limit = rd.limit(kind), n = left(kind);
        itemEls[kind].hidden = limit === 0;
        itemEls[kind].disabled = n <= 0;
        const label = X.KINDS[kind].name + (limit ? ' ×' + Math.max(0, n) : '');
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
        for (const t of Object.values(INFO)) for (const m of Object.values(M)) { title.textContent = 'Hebellabor'; text.innerHTML = t; status.innerHTML = m; tall(); }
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
      const hit = hits.find((q) => Math.hypot(p[0] - q.x, p[1] - q.y) < q.r);
      notice = null;
      if (hit) sel = { item: hit.i };
      else if (pivotHit && Math.abs(p[0] - pivotHit.x) < 60 && p[1] > pivotHit.top && p[1] < pivotHit.bottom) sel = { pivot: true };
      else sel = null;
      if (sel && selection() === 'fest') notice = M.fest;
      refresh();
    });

    function draw() {
      const g = geo();
      ctx.clearRect(0, 0, g.W, g.H);
      const T = X.sides(s);
      const equal = T.left === T.right;
      /* Boden */
      ctx.save();
      ctx.fillStyle = 'rgba(160, 205, 255, 0.10)'; ctx.strokeStyle = 'rgba(200, 230, 255, 0.35)'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.roundRect(10, g.ground, g.W - 20, 10, 5); ctx.fill(); ctx.stroke();
      /* Drehpunkt: Dreieck vom Balken bis zum Boden */
      const apex = g.fy + 8, sel_p = sel && sel.pivot;
      ctx.fillStyle = '#7d8aa0'; ctx.strokeStyle = sel_p ? '#ffe2a0' : '#d6e0f0'; ctx.lineWidth = sel_p ? 3 : 1.5;
      ctx.shadowColor = '#9fb4d8'; ctx.shadowBlur = 6 * WW.glow.flat;
      ctx.beginPath(); ctx.moveTo(g.px, apex); ctx.lineTo(g.px + 34, g.ground); ctx.lineTo(g.px - 34, g.ground); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.restore();
      pivotHit = { x: g.px, top: apex, bottom: g.ground };
      /* Wippe */
      ctx.save();
      ctx.translate(g.px, g.fy); ctx.rotate(cur);
      const x0 = g.cx - g.px;
      ctx.fillStyle = '#d9c58a'; ctx.strokeStyle = '#fff0c8'; ctx.lineWidth = 1.5;
      ctx.shadowColor = '#ffd890'; ctx.shadowBlur = 6 * WW.glow.flat;
      ctx.beginPath(); ctx.roundRect(x0 - g.half, -8, g.half * 2, 16, 8); ctx.fill(); ctx.stroke();
      ctx.shadowBlur = 0;
      /* Rasten mit Abstand zum Drehpunkt */
      ctx.fillStyle = '#4a3a1c'; ctx.font = '600 11px "Nunito", system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      for (let n = -X.R; n <= X.R; n++) {
        const x = x0 + n * g.d, dist = Math.abs(n - s.pivot);
        ctx.fillRect(x - 1, -8, 2, 6);
        if (dist) ctx.fillText(String(dist), x, 0.5);
      }
      /* Gewichte stehen auf der Wippe, übereinander gestapelt */
      const stackH = new Map();
      hits = [];
      s.items.forEach((it, i) => {
        const w = Math.min(g.d * 0.86, 42), hh = it.kind === 'stein' ? Math.min(44, 24 + it.kg * 1.5) : 22 + it.kg * 2.2;
        const lift = stackH.get(it.pos) || 0;
        stackH.set(it.pos, lift + hh + 2);
        const cxl = x0 + it.pos * g.d, cyl = -8 - lift - hh / 2;   /* in der Wippe zeigt y nach unten */
        weight(ctx, cxl, cyl, w, hh, it.kind, it.kg, !!sel && sel.item === i);
        const p = toScreen(g, cxl, -cyl);
        hits.push({ i, x: p[0], y: p[1], r: Math.max(w, hh) * 0.62 });
      });
      ctx.restore();
      hits.reverse();
      /* Drehwirkung links und rechts */
      ctx.save();
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      for (const side of ['links', 'rechts']) {
        const v = side === 'links' ? T.left : T.right, x = side === 'links' ? g.W * 0.16 : g.W * 0.84;
        const col = !s.items.length ? '#c8d8ee' : equal ? '#8dff9e' : v > (side === 'links' ? T.right : T.left) ? '#ffcf70' : '#c8d8ee';
        ctx.fillStyle = 'rgba(200, 225, 255, 0.85)'; ctx.font = '600 14px "Nunito", system-ui, sans-serif';
        ctx.fillText(NOTE[side], x, g.H - 74);
        ctx.fillStyle = col; ctx.font = '700 34px "Nunito", system-ui, sans-serif';
        ctx.shadowColor = col; ctx.shadowBlur = 10 * WW.glow.flat;
        ctx.fillText(String(v), x, g.H - 46);
      }
      ctx.restore();
      if (s.items.length && equal) {
        ctx.save();
        ctx.fillStyle = '#8dff9e'; ctx.font = '700 28px "Nunito", system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.shadowColor = '#8dff9e'; ctx.shadowBlur = 10 * WW.glow.flat;
        ctx.fillText('=', g.W / 2, g.H - 46);
        ctx.restore();
      }
      /* Ringmenü am gewählten Teil */
      const what = selection();
      if (what === 'gewicht') {
        const q = hits.find((c) => c.i === sel.item);
        if (q) ring.show(itemActions(), q.x * scale, q.y * scale, 52);
        else ring.hide();
      } else if (what === 'drehpunkt') ring.show(pivotActions(), g.px * scale, (apex + g.ground) / 2 * scale, 48);
      else ring.hide();
    }

    /* Nur zeichnen, solange die Wippe sich bewegt oder sich etwas ändert */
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
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      /* Die Wippe schwingt weich (Feder mit Dämpfung) zum Kippwinkel */
      const target = X.angle(s);
      if (calm) { cur = target; vel = 0; } else {
        vel += ((target - cur) * 70 - vel * 9) * dt;
        cur += vel * dt;
        if (Math.abs(target - cur) < 0.002 && Math.abs(vel) < 0.02) { cur = target; vel = 0; }
      }
      draw();
      if (rd.active) rd.judge();
      if (cur !== target) raf = requestAnimationFrame(frame);
    }
    if (typeof ResizeObserver !== 'undefined') new ResizeObserver(() => invalidate()).observe(canvas);
    refresh();
    fitBar();

    return (key) => {
      if (sel && sel.item !== undefined && (key === 'Delete' || key === 'Backspace')) takeAway();
      else if (key === 'ArrowLeft' || key === 'ArrowRight') {
        const dir = key === 'ArrowLeft' ? -1 : 1;
        if (sel && sel.item !== undefined) moveItem(dir); else if (sel && sel.pivot && pivotFree()) movePivot(dir);
      }
    };
  }

  if (WW.speech) {
    WW.speech.known(Object.values(INFO), Object.values(M), Object.values(HEAD), Object.values(X.KINDS).map((k) => k.name),
      'Hebellabor', WW.lab.riddleTexts(X.LEVELS));
  }

  WW.addLesson({
    section: 'physik',
    topic: 'kraefte',
    id: 'hebellabor',
    title: 'Hebellabor',
    tagline: 'Wippe ausbalancieren: Gewicht mal Abstand',
    art,
    view: { radius: 2.2 },
    thumbView: { radius: 2.6 },
    play,
  });
})(window.WW);
