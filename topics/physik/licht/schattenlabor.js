/* Unterthema: Physik › Licht › Schattenlabor (Schatten und Sonnenuhr)
   Die Sonne wandert von Osten nach Westen. Das Kind wählt Gegenstand und Uhrzeit und sieht, wie lang und
   wohin der Schatten fällt: links als Bild von der Seite, rechts als Sonnenuhr von oben.
   Die Rechnung steckt in js/engine/shadow.js, die Rätsel in js/engine/shadow-puzzles.js.
   Gezeichnet wird nur bei Änderungen (die Sonne wandert weich zur neuen Stunde). */
(function (WW) {
  'use strict';
  const { node, kit } = WW;
  const S = WW.shadow;

  /* ---------- Kachelbild: Stab mit langem Schatten ---------- */
  function art(scene) {
    const g = scene.add(node());
    kit.box(g, [3.4, 0.1, 2.4], '#5a9a48', [0, -0.05, 0], 'solid', 0.05);
    kit.box(g, [0.1, 1.2, 0.1], '#e8d9b0', [0, 0.6, 0], 'solid', 0.04);
    const shade = kit.box(g, [1.8, 0.02, 0.1], '#2c3a2c', [0.95, 0.02, 0], 'solid', 0.01);
    return (t) => {
      const k = 0.6 + Math.sin(t * 0.8) * 0.4;
      shade.scale = [k, 1, 1];
      shade.pos = [0.05 + k * 0.9, 0.02, 0];
      g.rot[1] = Math.sin(t * 0.3) * 0.4;
    };
  }

  /* ---------- Texte ---------- */
  const INFO = {
    leer: 'Die <b>Sonne</b> wandert über den Himmel. Stelle die <b>Uhrzeit</b> ein und sieh, wie sich der <b>Schatten</b> verändert. Rechts siehst du die <b>Sonnenuhr</b> von oben. Probier auch die <b>Rätsel</b> aus!',
    regel: 'Der Schatten liegt immer auf der Seite, die der Sonne gegenüberliegt. Steht die Sonne <b>tief</b>, ist er lang. Steht sie <b>hoch</b>, ist er kurz.',
    uhr: 'Eine <b>Sonnenuhr</b> zeigt die Uhrzeit mit dem Schatten. Der Schatten wandert den ganzen Tag im Kreis, genau wie ein Uhrzeiger.',
  };
  const HEAD = { leer: 'Schattenlabor', gegenstand: 'Gegenstand' };
  const NOTE = S.NOTES;
  const SIDE = { stab: 'Der Stab ist 2 m hoch.', baum: 'Der Baum ist 3 m hoch.', haus: 'Das Haus ist 4 m hoch.' };

  /* ---------- Zeichnen ---------- */
  /* Gegenstand mit Fuß bei (x, y), Höhe hp in Punkten */
  function thing(ctx, kind, x, y, hp, w) {
    ctx.save();
    ctx.lineWidth = 1.5;
    if (kind === 'stab') {
      ctx.fillStyle = '#e8d9b0'; ctx.strokeStyle = '#fff4d0';
      ctx.beginPath(); ctx.roundRect(x - 3, y - hp, 6, hp, 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#ff7a5c'; ctx.beginPath(); ctx.arc(x, y - hp, 5, 0, 7); ctx.fill();
    } else if (kind === 'baum') {
      ctx.fillStyle = '#8a5a34'; ctx.strokeStyle = '#d9b080';
      ctx.beginPath(); ctx.roundRect(x - 5, y - hp * 0.45, 10, hp * 0.45, 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#3fa05a'; ctx.strokeStyle = '#9ee8a8';
      ctx.beginPath(); ctx.ellipse(x, y - hp * 0.7, hp * 0.3, hp * 0.32, 0, 0, 7); ctx.fill(); ctx.stroke();
    } else {
      const bw = (w || hp * 0.9);
      ctx.fillStyle = '#e0a47a'; ctx.strokeStyle = '#ffe0c0';
      ctx.beginPath(); ctx.rect(x - bw / 2, y - hp * 0.72, bw, hp * 0.72); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#c4564a'; ctx.strokeStyle = '#ffb0a0';
      ctx.beginPath(); ctx.moveTo(x - bw * 0.62, y - hp * 0.72); ctx.lineTo(x, y - hp); ctx.lineTo(x + bw * 0.62, y - hp * 0.72); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#7fd0ff'; ctx.fillRect(x - bw * 0.15, y - hp * 0.5, bw * 0.3, hp * 0.22);
    }
    ctx.restore();
  }
  function icon(kind, size = 64) {
    const c = document.createElement('canvas');
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    c.width = c.height = size * ratio;
    c.style.width = c.style.height = size + 'px';
    const ctx = c.getContext('2d');
    ctx.scale(ratio * size / 64, ratio * size / 64);
    thing(ctx, kind, 32, 58, 46, 36);
    return c;
  }

  function play(root, { h, speak, voice }) {
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let s = S.newState(null);
    let notice = null, view = [0, 0, 700, 480], scale = 1, raf = 0, started = false, last = 0;
    let cur = s.hour, dragging = false;     /* cur: angezeigte Stunde, wandert weich zur gewählten */
    let G = null;

    const canvas = h('canvas', { class: 'bench-canvas', 'aria-label': 'Sonne, Gegenstand mit Schatten und Sonnenuhr' });
    const ctx = canvas.getContext('2d');
    const slider = h('input', { type: 'range', min: String(S.H0), max: String(S.H1), step: '1', value: String(s.hour), 'aria-label': 'Uhrzeit' });
    const timeLabel = h('span', { class: 'daylabel' });
    const earlier = h('button', { class: 'ghost', type: 'button', 'aria-label': 'Eine Stunde früher', onclick: () => stepHour(-1) }, '◀');
    const later = h('button', { class: 'ghost', type: 'button', 'aria-label': 'Eine Stunde später', onclick: () => stepHour(1) }, '▶');
    const timebar = h('div', { class: 'timebar' }, earlier, slider, later, timeLabel);
    slider.addEventListener('input', () => setHour(parseInt(slider.value, 10)));
    const bench = h('div', { class: 'bench glass' }, canvas, timebar);

    const itemEls = {};
    const inventory = h('aside', { class: 'inventory glass', 'aria-label': 'Inventar' },
      h('h2', {}, 'Gegenstände'),
      h('p', { class: 'note' }, 'Antippen, was im Garten stehen soll'),
      h('div', { class: 'items' }, ...S.ORDER.map((kind) => {
        const b = h('button', { class: 'item', 'data-kind': kind, title: S.KINDS[kind].name }, icon(kind), h('span', {}, S.KINDS[kind].name + ' (' + S.KINDS[kind].m + ' m)'));
        b.addEventListener('click', () => pick(kind));
        itemEls[kind] = b;
        return b;
      })));

    const title = h('h2', {});
    const text = h('p', {});
    const status = h('p', { class: 'status' });
    const about = h('div', { class: 'about' }, title, text, status);
    const rd = WW.lab.riddles({
      h, id: 'schattenlabor', levels: S.LEVELS, bench, about,
      samples: LONG_STATUS(),
      refresh: () => refresh(),
      load: (def) => { s = S.newState(def.start); cur = s.hour; notice = null; fitBar(); refresh(); return { start: def.start }; },
      free: () => { s = S.newState(null); cur = s.hour; notice = null; refresh(); },
      check: (a) => { const r = a.def.check(s); return { done: r.done, status: notice || (r.done ? undefined : r.note) || S.status(s) }; },
    });
    function LONG_STATUS() {
      return S.allStatus().sort((a, b) => b.length - a.length).slice(0, 3).concat(Object.values(NOTE));
    }
    const read = speak && h('button', { class: 'ghost', onclick: () => speak(rd.active ? rd.speak() : [title.textContent, text.textContent, status.textContent], read) }, '🔊 Vorlesen');
    const bar = h('section', { class: 'labbar glass', 'aria-live': 'polite' },
      rd.el, about,
      h('div', { class: 'tools' }, read, voice && voice(), rd.modeBtn));
    root.append(inventory, bench, bar);

    const def = () => (rd.active ? rd.active.def : null);
    const changed = () => { notice = null; refresh(); if (rd.active) rd.judge(); };
    function setHour(hour) { if (S.setHour(s, hour)) changed(); else { notice = S.MSG.ende; refresh(); } }
    function stepHour(d) { if (S.stepHour(s, d)) changed(); else { notice = S.MSG.ende; refresh(); } }
    function pick(kind) {
      if (rd.limit(kind) === 0) return;
      S.setObj(s, kind); changed();
    }

    function refresh() {
      if (title.textContent !== HEAD.leer) title.textContent = HEAD.leer;
      const t = rd.active ? INFO.regel : INFO.leer;
      if (text.innerHTML !== t) text.innerHTML = t;
      const m = notice || S.status(s);
      if (status.innerHTML !== m) status.innerHTML = m;
      rd.refresh();
      for (const kind of S.ORDER) {
        itemEls[kind].hidden = rd.limit(kind) === 0;
        itemEls[kind].classList.toggle('sel', s.obj === kind);
        itemEls[kind].setAttribute('aria-pressed', s.obj === kind ? 'true' : 'false');
      }
      if (slider.value !== String(s.hour)) slider.value = String(s.hour);
      timeLabel.textContent = S.clock(s.hour);
      earlier.disabled = s.hour <= S.H0; later.disabled = s.hour >= S.H1;
      invalidate();
    }
    function fitBar() {
      bar.style.minHeight = '';
      const keep = [title.textContent, text.innerHTML, status.innerHTML];
      let max = 0;
      const tall = () => { max = Math.max(max, bar.offsetHeight); };
      if (!rd.active) {
        for (const t of Object.values(INFO)) for (const m of LONG_STATUS()) { title.textContent = HEAD.leer; text.innerHTML = t; status.innerHTML = m; tall(); }
      }
      rd.measure(tall);
      [title.textContent, text.innerHTML, status.innerHTML] = keep;
      bar.style.minHeight = max + 'px';
    }

    /* ---------- Maße ---------- */
    function geo() {
      const W = view[2], H = view[3] - 58;         /* unten Platz für den Zeitregler */
      const wide = W >= H * 1.7;
      const side = wide ? { x: 0, y: 0, w: W * 0.62, h: H } : { x: 0, y: 0, w: W, h: H * 0.6 };
      const dial = wide ? { x: W * 0.62, y: 0, w: W * 0.38, h: H } : { x: 0, y: H * 0.6, w: W, h: H * 0.4 };
      const ground = side.y + side.h * 0.7;
      const skyH = ground - side.y;
      const pxm = Math.max(10, Math.min(30, skyH * 0.5 / 4, (side.w / 2 - 24) / 9.2));
      const R = Math.max(40, Math.min(dial.w, dial.h) / 2 - 26);
      return { W, H, side, dial, ground, skyH, pxm, base: [side.x + side.w / 2, ground + (side.y + side.h - ground) * 0.35], R, dc: [dial.x + dial.w / 2, dial.y + dial.h / 2 + 6] };
    }
    const toWorld = (e) => {
      const r = canvas.getBoundingClientRect();
      return [(e.clientX - r.left) / scale, (e.clientY - r.top) / scale];
    };
    /* Die Sonne mit dem Finger ziehen: x auf dem Himmel gibt die Stunde */
    function sunTo(e) {
      const g = G || geo(), p = toWorld(e);
      if (p[1] > g.ground || p[0] > g.side.x + g.side.w) return false;
      const f = (p[0] - (g.side.x + 40)) / (g.side.w - 80);
      const hour = Math.max(S.H0, Math.min(S.H1, Math.round(S.H0 + f * (S.H1 - S.H0))));
      if (hour !== s.hour) { S.setHour(s, hour); changed(); }
      return true;
    }
    canvas.addEventListener('pointerdown', (e) => {
      if (sunTo(e)) { dragging = true; canvas.setPointerCapture && canvas.setPointerCapture(e.pointerId); }
    });
    canvas.addEventListener('pointermove', (e) => { if (dragging) sunTo(e); });
    const stop = () => { dragging = false; };
    canvas.addEventListener('pointerup', stop); canvas.addEventListener('pointercancel', stop);

    /* ---------- Bild ---------- */
    const shadowShape = (kind) => kind === 'haus' ? 30 : kind === 'baum' ? 22 : 5;
    function drawShadow(g, obj, hour, alpha, dashed) {
      const L = S.length(obj, hour), b = S.bearing(hour) * Math.PI / 180;
      const e = Math.sin(b) * L, n = Math.cos(b) * L;
      const tx = g.base[0] - e * g.pxm, ty = g.base[1] + n * g.pxm * 0.35;
      const w = shadowShape(obj);
      ctx.save();
      ctx.fillStyle = 'rgba(8, 10, 24, ' + alpha + ')';
      if (dashed) { ctx.setLineDash([6, 5]); ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 2; }
      ctx.beginPath();
      ctx.moveTo(g.base[0] - w / 2, g.base[1]); ctx.lineTo(g.base[0] + w / 2, g.base[1]);
      ctx.lineTo(tx + w / 5, ty); ctx.lineTo(tx - w / 5, ty); ctx.closePath();
      ctx.fill(); if (dashed) ctx.stroke();
      ctx.restore();
      return [tx, ty];
    }
    function flag(g, f) {
      const x = g.base[0] - f[0] * g.pxm, y = g.base[1] + f[1] * g.pxm * 0.35;
      ctx.save();
      ctx.strokeStyle = '#fff4d0'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - 34); ctx.stroke();
      ctx.fillStyle = '#ff4e5e'; ctx.beginPath(); ctx.moveTo(x, y - 34); ctx.lineTo(x + 22, y - 28); ctx.lineTo(x, y - 22); ctx.closePath(); ctx.fill();
      ctx.restore();
    }
    const label = (txt, x, y, color, size, align) => {
      ctx.fillStyle = color || 'rgba(200, 225, 255, 0.85)'; ctx.font = '600 ' + (size || 13) + 'px "Nunito", system-ui, sans-serif';
      ctx.textAlign = align || 'center'; ctx.textBaseline = 'middle'; ctx.fillText(txt, x, y);
    };

    function draw() {
      const g = G = geo(), D = def();
      ctx.clearRect(0, 0, view[2], view[3]);
      const { side } = g;
      /* Himmel (heller am Mittag) und Wiese */
      const day = Math.sin(Math.PI * (cur - 6) / 12);
      const sky = ctx.createLinearGradient(0, 0, 0, g.ground);
      sky.addColorStop(0, `rgb(${Math.round(40 + day * 30)}, ${Math.round(70 + day * 80)}, ${Math.round(130 + day * 100)})`);
      sky.addColorStop(1, `rgb(${Math.round(150 + day * 60)}, ${Math.round(170 + day * 60)}, ${Math.round(200 + day * 30)})`);
      ctx.fillStyle = sky; ctx.beginPath(); ctx.roundRect(side.x + 8, side.y + 8, side.w - 16, g.ground - side.y - 8, [14, 14, 0, 0]); ctx.fill();
      ctx.fillStyle = '#3d7a3c'; ctx.fillRect(side.x + 8, g.ground, side.w - 16, side.y + side.h - g.ground - 6);
      label('Osten', side.x + 40, g.ground - 12, '#ffffffcc', 13);
      label('Westen', side.x + side.w - 40, g.ground - 12, '#ffffffcc', 13);
      /* Sonnenbahn und Sonne */
      const sx = (hr) => side.x + 40 + (hr - S.H0) / (S.H1 - S.H0) * (side.w - 80);
      const sy = (hr) => g.ground - 14 - (S.elev(hr) - 12) / 43 * (g.skyH - 70) - 14;
      ctx.save();
      ctx.strokeStyle = 'rgba(255, 240, 180, 0.55)'; ctx.setLineDash([3, 7]); ctx.lineWidth = 2;
      ctx.beginPath();
      for (let hr = S.H0; hr <= S.H1 + 0.01; hr += 0.25) ctx.lineTo(sx(hr), sy(hr));
      ctx.stroke(); ctx.setLineDash([]);
      const lo = Math.floor(cur), fr = cur - lo, hi = Math.min(S.H1, lo + 1);
      const sunX = sx(cur), sunY = sy(lo) + (sy(hi) - sy(lo)) * fr;
      /* Strahl zur Spitze des Gegenstands */
      const hp = S.KINDS[s.obj].m * g.pxm, top = [g.base[0], g.base[1] - hp];
      ctx.strokeStyle = 'rgba(255, 236, 150, 0.7)'; ctx.lineWidth = 2; ctx.setLineDash([8, 6]);
      ctx.beginPath(); ctx.moveTo(sunX, sunY); ctx.lineTo(top[0], top[1]); ctx.stroke(); ctx.setLineDash([]);
      ctx.shadowColor = '#ffd75a'; ctx.shadowBlur = 24 * WW.glow.flat;
      ctx.fillStyle = '#ffe27a'; ctx.beginPath(); ctx.arc(sunX, sunY, 17, 0, 7); ctx.fill();
      ctx.restore();
      /* Fahnen, blasser Schatten, Schatten, Gegenstand */
      if (D && D.flag) flag(g, D.flag);
      if (D && D.ghost) drawShadow(g, s.obj, D.ghost, 0.12, true);
      drawShadow(g, s.obj, cur === s.hour ? s.hour : Math.round(cur), 0.42, false);
      thing(ctx, s.obj, g.base[0], g.base[1], hp, S.KINDS[s.obj].m * g.pxm * 0.9);
      label(SIDE[s.obj], side.x + side.w / 2, side.y + 24, '#ffffffdd', 14);
      /* Sonnenuhr von oben */
      const R = g.R, [cx, cy] = g.dc;
      ctx.save();
      ctx.fillStyle = 'rgba(232, 222, 190, 0.92)'; ctx.strokeStyle = '#fff4d0'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(cx, cy, R, 0, 7); ctx.fill(); ctx.stroke();
      label('Sonnenuhr von oben', cx, g.dial.y + 14, '#ffffffdd', 14);
      label('N', cx, cy - R - 12, '#ffffffcc', 13);
      for (let hr = S.H0; hr <= S.H1; hr++) {
        const a = S.bearing(hr) * Math.PI / 180, mark = D && D.mark === hr;
        const ux = Math.sin(a), uy = -Math.cos(a);
        ctx.strokeStyle = mark ? '#e8453c' : '#6b5a34'; ctx.lineWidth = mark ? 4 : 2;
        ctx.beginPath(); ctx.moveTo(cx + ux * R * 0.84, cy + uy * R * 0.84); ctx.lineTo(cx + ux * R * 0.96, cy + uy * R * 0.96); ctx.stroke();
        if (mark) { ctx.fillStyle = 'rgba(232, 69, 60, 0.28)'; ctx.beginPath(); ctx.arc(cx + ux * R * 0.7, cy + uy * R * 0.7, 16, 0, 7); ctx.fill(); }
        label(String(S.dialNumber(hr)), cx + ux * R * 0.7, cy + uy * R * 0.7, mark ? '#b01c14' : '#3d3016', Math.max(12, R * 0.15));
      }
      const Lmax = 10;
      const dlen = (obj, hr) => Math.min(1, S.length(obj, hr) / Lmax) * R * 0.92;
      const ray = (hr, len, color, wd, dash) => {
        const a = S.bearing(hr) * Math.PI / 180;
        ctx.strokeStyle = color; ctx.lineWidth = wd; ctx.setLineDash(dash || []);
        ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.sin(a) * len, cy - Math.cos(a) * len); ctx.stroke(); ctx.setLineDash([]);
      };
      if (D && D.ghost) ray(D.ghost, dlen(s.obj, D.ghost), 'rgba(40, 30, 10, 0.5)', 5, [6, 5]);
      if (D && D.flag) {
        const fx = cx + D.flag[0] * R * 0.92 / Lmax, fy = cy - D.flag[1] * R * 0.92 / Lmax;
        ctx.fillStyle = '#e8453c'; ctx.beginPath(); ctx.arc(fx, fy, 6, 0, 7); ctx.fill();
      }
      const hr = Math.abs(cur - s.hour) < 0.001 ? s.hour : cur;
      ray(hr, dlen(s.obj, Math.max(S.H0, Math.min(S.H1, hr))), '#1d1a2e', 6);
      ctx.fillStyle = '#e8453c'; ctx.beginPath(); ctx.arc(cx, cy, 6, 0, 7); ctx.fill();
      ctx.restore();
    }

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
      /* Die angezeigte Stunde wandert weich zur gewählten */
      if (calm) cur = s.hour; else {
        const d = s.hour - cur, stepSize = Math.max(2.5 * dt, 0);
        cur = Math.abs(d) <= stepSize + 0.001 ? s.hour : cur + Math.sign(d) * Math.max(stepSize, Math.abs(d) * 6 * dt);
      }
      draw();
      if (cur !== s.hour) raf = requestAnimationFrame(frame);
    }
    if (typeof ResizeObserver !== 'undefined') new ResizeObserver(() => invalidate()).observe(canvas);
    refresh();
    fitBar();

    return (key) => {
      if (key === 'ArrowLeft') stepHour(-1);
      else if (key === 'ArrowRight') stepHour(1);
    };
  }

  if (WW.speech) {
    WW.speech.known(Object.values(INFO), Object.values(HEAD), S.allStatus(), Object.values(SIDE), Object.values(NOTE), Object.values(S.MSG),
      'Schattenlabor', WW.lab.riddleTexts(S.LEVELS));
  }

  WW.addLesson({
    section: 'physik',
    topic: 'licht',
    id: 'schattenlabor',
    title: 'Schattenlabor',
    tagline: 'Schatten und Sonnenuhr: Wie spät ist es?',
    art,
    view: { radius: 2.2 },
    thumbView: { radius: 2.6 },
    play,
  });
})(window.WW);
