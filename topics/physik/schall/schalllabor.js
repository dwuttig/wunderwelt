/* Unterthema: Physik › Schall › Schall- und Wellenlabor
   Eine 2D-Werkbank: Eine Schallquelle (Saite, Stimmgabel, Lautsprecher) kommt in eine
   Luftkammer. Man sieht die Luftteilchen schwingen und die Welle als Kurve und hört
   den Ton wirklich (Web Audio, sanft, erst nach dem Tippen). Mit Schiebern ändert man
   Tonhöhe (Frequenz) und Lautstärke (Amplitude). Saugt man die Luft ab, wird es still.
   Die Rechnung und der Ton stecken in js/engine/sound.js. */
(function (WW) {
  'use strict';
  const { node, kit } = WW;
  const S = WW.sound;
  const TAU = Math.PI * 2;

  /* ---------- Kachelbild: Stimmgabel, Schallringe laufen weg (siehe auch thema.js) ---------- */
  function art(scene) {
    const g = scene.add(node());
    kit.rod(g, [-0.8, -0.95, 0], [-0.8, -0.3, 0], 0.07, '#b4c2ce');
    kit.tube(g, [[-0.98, 0.8, 0], [-0.98, -0.2, 0], [-0.8, -0.38, 0], [-0.62, -0.2, 0], [-0.62, 0.8, 0]], 0.065, '#d8e0e8');
    const dots = g.add(WW.cloud(18));
    return (t) => {
      for (let i = 0; i < 18; i++) {
        const row = i % 3, f = (t * 0.4 + Math.floor(i / 3) / 6) % 1;
        dots.set(i, [-0.4 + f * 1.8 + Math.sin(f * 14 + t * 3) * 0.05, (row - 1) * 0.32, 0.1], 0.12, '#8fd0ff', Math.sin(f * Math.PI), 'bubble');
      }
      g.rot[1] = Math.sin(t * 0.35) * 0.35;
    };
  }

  /* ---------- Texte ---------- */
  const INFO = {
    leer: 'Zieh eine <b>Schallquelle</b> in die Kammer und bring sie zum Klingen. Mit den Schiebern machst du den Ton <b>höher</b> oder <b>tiefer</b> und <b>lauter</b> oder <b>leiser</b>.',
    saite: 'Eine <b>Saite</b> schwingt hin und her, wenn man sie zupft. Je <b>kürzer</b> sie ist, desto <b>höher</b> klingt sie. Darum drücken Gitarrenspieler die Saite mit den Fingern kürzer.',
    gabel: 'Die <b>Stimmgabel</b> hat zwei Zinken, die nach dem Anschlagen sehr gleichmäßig schwingen. Darum klingt sie ganz rein. Eine Stimmgabel mit 440 Hertz gibt den Ton <b>A</b>. Danach stimmen Musiker ihre Instrumente.',
    lautsprecher: 'Im <b>Lautsprecher</b> bewegt Strom eine Membran schnell vor und zurück. Sie schiebt die Luft an und zieht sie wieder zurück. So entsteht Schall.',
    kammer: 'In der Kammer ist <b>Luft</b>. Du kannst sie mit der Pumpe absaugen. <b>Ohne Luft</b> gibt es keinen Schall, denn die Welle braucht Teilchen, die sich anstoßen.',
  };
  const AIRS = {
    voll: 'Die Kammer ist voll Luft. Die Luftteilchen geben die Schwingung von Teilchen zu Teilchen weiter.',
    halb: 'Die Kammer hat nur noch wenig Luft. Es sind weniger Teilchen da, die sich anstoßen. Der Ton wird leiser.',
    leer: 'Die Luft ist abgesaugt. Wo keine Teilchen sind, kann auch keine Welle laufen: Du hörst nichts. Im Weltall ist es darum ganz still.',
  };
  const NOTE = {
    stop: 'Tippe die Schallquelle an und lass sie klingen.',
    wait: 'Die Welle ist noch unterwegs.',
    deaf: 'Das Ohr hört nichts, denn ohne Luft kann der Schall nicht laufen.',
    zeitlupe: 'Alles läuft in Zeitlupe, sonst könntest du die Wellen nicht sehen.',
    rest: 'Der Lautsprecher hat sich ausgeschaltet, damit sich deine Ohren ausruhen.',
    mute: 'Der Ton ist aus. Du siehst die Wellen trotzdem.',
    nosupport: 'Dein Gerät kann keinen Ton abspielen. Die Wellen siehst du trotzdem.',
  };
  /* Rätsel: Stufen in js/engine/sound-puzzles.js */
  const RIDDLES = { win: '⭐ Geschafft! Jede Welle hat ihren Ton.' };
  if (WW.speech) WW.speech.known(Object.values(INFO), Object.values(AIRS), Object.values(NOTE), Object.values(S.KINDS).map((k) => k.title),
    WW.lab.riddleTexts(S.LEVELS, RIDDLES));

  /* ---------- Zeichnen der Schallquellen (Mitte bei 0, 0) ---------- */
  /* vib: Ausschlag in Bildpunkten, ph: Schwingungsphase */
  function drawSource(ctx, kind, vib, ph, extra = {}) {
    const s = Math.sin(TAU * ph) * vib;
    ctx.save();
    ctx.lineJoin = ctx.lineCap = 'round';
    if (kind === 'saite') {
      const len = extra.len || 110, x0 = -len / 2;
      /* Holzkörper und zwei Stege */
      ctx.fillStyle = '#b9783f'; ctx.strokeStyle = '#dca064'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.roundRect(-62, 12, 124, 20, 6); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#e8d8b8';
      for (const x of [x0, -x0]) { ctx.beginPath(); ctx.roundRect(x - 3, -4, 6, 20, 2); ctx.fill(); }
      ctx.strokeStyle = '#ffe9a8'; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(x0, 0);
      /* Die Saite schwingt als Bogen; der Schatten zeigt die andere Seite */
      ctx.quadraticCurveTo(0, s * 2, -x0, 0); ctx.stroke();
      if (vib > 1) { ctx.globalAlpha = 0.35; ctx.beginPath(); ctx.moveTo(x0, 0); ctx.quadraticCurveTo(0, -s * 2, -x0, 0); ctx.stroke(); }
    } else if (kind === 'gabel') {
      ctx.strokeStyle = '#d8e0e8'; ctx.lineWidth = 7;
      ctx.beginPath(); ctx.moveTo(0, 50); ctx.lineTo(0, 14); ctx.stroke();
      for (const side of [-1, 1]) {
        ctx.beginPath(); ctx.moveTo(0, 14);
        ctx.quadraticCurveTo(side * 4, 6, side * (13 + s * 0.35), 0);
        ctx.lineTo(side * (13 + s * 0.7), -46);
        ctx.stroke();
      }
      ctx.fillStyle = '#9aa8b6'; ctx.beginPath(); ctx.roundRect(-9, 44, 18, 8, 3); ctx.fill();
    } else if (kind === 'lautsprecher') {
      ctx.fillStyle = '#2a3446'; ctx.strokeStyle = '#6a7a92'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.roundRect(-34, -46, 68, 92, 10); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#566478';
      ctx.beginPath(); ctx.arc(0, -20, 8 + s * 0.15, 0, TAU); ctx.fill();
      /* große Membran: bewegt sich vor und zurück */
      ctx.fillStyle = '#10151f'; ctx.strokeStyle = '#8ea0b8';
      ctx.beginPath(); ctx.arc(0, 14, 24, 0, TAU); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#3a475c';
      ctx.beginPath(); ctx.arc(s * 0.8, 14, 14, 0, TAU); ctx.fill();
      ctx.fillStyle = '#7e8ea6'; ctx.beginPath(); ctx.arc(s * 0.8, 14, 5, 0, TAU); ctx.fill();
    }
    ctx.restore();
  }

  function icon(kind, size = 64) {
    const c = document.createElement('canvas');
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    c.width = c.height = size * ratio;
    c.style.width = c.style.height = size + 'px';
    const ctx = c.getContext('2d');
    const k = S.KINDS[kind], fit = Math.min(1, 100 / Math.max(k.w, k.h + 16));
    ctx.scale(ratio * size / 120, ratio * size / 120);
    ctx.translate(60, 60); ctx.scale(fit, fit);
    drawSource(ctx, kind, 0, 0);
    return c;
  }

  /* Kleines Ohr: Kreis mit Welle, wird heller, wenn etwas ankommt */
  function drawEar(ctx, x, y, heard) {
    ctx.save();
    ctx.translate(x, y);
    ctx.lineWidth = 3; ctx.lineCap = 'round';
    ctx.strokeStyle = `rgba(255, 226, 160, ${0.55 + heard * 0.45})`;
    ctx.shadowColor = 'rgba(255, 195, 77, 0.9)'; ctx.shadowBlur = 14 * heard * WW.glow.flat;
    ctx.beginPath(); ctx.arc(0, -4, 20, Math.PI * 0.55, Math.PI * 2.05); ctx.stroke();
    ctx.beginPath(); ctx.arc(2, -2, 10, Math.PI * 0.7, Math.PI * 1.9); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-9, 12); ctx.quadraticCurveTo(-8, 22, 2, 24); ctx.stroke();
    ctx.restore();
  }

  function tag(ctx, text, x, y, align = 'center') {
    ctx.save();
    ctx.font = '600 15px system-ui, sans-serif';
    const w = ctx.measureText(text).width + 18;
    const left = align === 'left' ? x : align === 'right' ? x - w : x - w / 2;
    ctx.fillStyle = 'rgba(12, 18, 40, 0.82)';
    ctx.strokeStyle = 'rgba(255, 195, 77, 0.8)'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.roundRect(left, y - 12, w, 24, 12); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#ffe2a0'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(text, left + w / 2, y + 1);
    ctx.restore();
  }

  /* ---------- Die Werkbank ---------- */
  function play(root, { h, speak, voice }) {
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const VSPEED = calm ? 40 : 90;  /* Wellentempo im Bild (Zeitlupe) */
    const DENSITY = { voll: 1, halb: 0.45, leer: 0.04 };
    const chamber = { left: 0, right: 0, top: 0, bottom: 0 };
    const slot = { x: 0, y: 0 };
    const ear = { x: 0, y: 0 };
    const graph = { top: 0, bottom: 0 };
    let src = null, selected = null, air = 'voll', airShown = 1, dens = 1;
    let view = [0, 0, 1, 1], scale = 1, started = false, time = 0;
    let soundOn = true, note = '';
    const audio = S.audio();

    const canvas = h('canvas', { class: 'bench-canvas', 'aria-label': 'Luftkammer mit Schallquelle zum Ausprobieren' });
    const ctx = canvas.getContext('2d');
    const bench = h('div', { class: 'bench glass' }, canvas);

    const groups = {};
    for (const [id, k] of Object.entries(S.KINDS)) (groups[k.group] = groups[k.group] || []).push(id);
    const itemEls = {}, sections = [];
    const inventory = h('aside', { class: 'inventory glass', 'aria-label': 'Inventar' },
      h('h2', {}, 'Inventar'),
      h('p', { class: 'note' }, 'In die Kammer ziehen oder antippen'),
      ...Object.entries(groups).map(([name, ids]) => { const el = h('section', {},
        h('h3', {}, name),
        h('div', { class: 'items' }, ...ids.map((id) => {
          const b = h('button', { class: 'item', 'data-kind': id, title: S.KINDS[id].title }, icon(id), h('span', {}, S.KINDS[id].title));
          itemEls[id] = b;
          b.addEventListener('pointerdown', (e) => WW.lab.pickUp(e, {
            root, button: b, target: bench, picture: icon(id, Math.round(120 * scale)),
            drop: () => put(id),
          }));
          b.addEventListener('click', (e) => { if (e.detail === 0) put(id); });
          return b;
        }))); sections.push({ ids, el }); return el; }));

    const title = h('h2', {});
    const text = h('p', {});
    const status = h('p', { class: 'status' });
    const about = h('div', { class: 'about' }, title, text, status);
    /* Rätselmodus (gemeinsamer Baustein js/lab.js); rd.active = { index, def, built, won } oder null (frei) */
    const rd = WW.lab.riddles({
      h, id: 'schalllabor', levels: S.LEVELS, bench, about, win: RIDDLES.win,
      samples: S.LEVELS.flatMap((l) => [l.win, ...l.texts]),
      refresh: () => refresh(),
      load: () => {
        fitBar();
        removeSource(); air = 'voll'; note = '';
        select(null);
        return {};
      },
      free: () => startFree(),
      /* Ist das Rätsel einmal gelöst, bleibt es gelöst (der Lautsprecher macht nach 20 s von selbst Pause) */
      check: (a) => {
        const r = a.def.check({ src: src && { kind: src.kind, freq: freqOf(src), amp: src.amp, on: src.on, struck: src.struck }, air });
        return { done: a.won || r.done, status: r.status || '' };
      },
    });
    const read = speak && h('button', { class: 'ghost', onclick: () => speak(rd.active ? rd.speak() : title.textContent + '. ' + text.textContent + ' ' + status.textContent, read) }, '🔊 Vorlesen');
    const toggle = h('button', { class: 'ghost', onclick: () => { soundOn = !soundOn; audio.mute(!soundOn); note = soundOn ? '' : NOTE.mute; refresh(); } });
    const clear = h('button', { class: 'ghost', onclick: () => { if (rd.active) { rd.start(rd.active.index); return; } removeSource(); select(null); refresh(); } }, '↺ Alles löschen');

    /* Schieber */
    const fIn = h('input', { type: 'range', min: S.FMIN, max: S.FMAX, step: 1, value: 440, 'aria-label': 'Tonhöhe' });
    const aIn = h('input', { type: 'range', min: 0, max: 100, step: 1, value: 60, 'aria-label': 'Lautstärke' });
    const fOut = h('output', {}), aOut = h('output', {});
    const fRow = h('label', { class: 'slider' }, h('span', {}, 'Tonhöhe'), fIn, fOut);
    const aRow = h('label', { class: 'slider' }, h('span', {}, 'Lautstärke'), aIn, aOut);
    const sliders = h('div', { class: 'sliders' }, fRow, aRow);
    fIn.addEventListener('input', () => { if (!src) return; src.freq = +fIn.value; changed(); });
    aIn.addEventListener('input', () => { if (!src) return; src.amp = +aIn.value / 100; changed(); });
    const bar = h('section', { class: 'labbar glass', 'aria-live': 'polite' },
      rd.el,
      about,
      sliders,
      h('div', { class: 'tools' }, read, voice && voice(), rd.modeBtn, toggle, clear));
    const ring = WW.lab.ring(bench, h);
    root.append(inventory, bench, bar);

    /* ---------- Zustand ---------- */
    const freqOf = (s) => s.kind === 'gabel' ? S.FORKS[s.fork] : s.freq;
    const airGain = () => S.AIR[air];
    const lambdaOf = (f) => S.lambdaPx(f);

    function put(kind) {
      removeSource();
      src = { kind, freq: 440, amp: 0.6, fork: 'mittel', t0: -99, on: false, onAt: 0, offAt: -99, struck: false };
      aIn.value = Math.round(src.amp * 100);
      sync();
      select('quelle');
    }
    function removeSource() { audio.stop(); src = null; sync(); }
    function sync() {
      sliders.hidden = !src;
      fRow.hidden = !src || src.kind === 'gabel';
      if (!src) return;
      fIn.min = src.kind === 'saite' ? Math.round(S.stringFreq(S.STRING_MAX)) : S.FMIN;
      fIn.max = src.kind === 'saite' ? Math.round(S.stringFreq(S.STRING_MIN)) : S.FMAX;
      fIn.value = src.freq = S.clamp(src.freq, +fIn.min, +fIn.max);
    }
    /* Schieber oder Luftmenge wurden verändert */
    function changed() {
      if (src) audio.update(freqOf(src), src.amp, airGain());
      refresh();
    }
    /* Ton jetzt anschlagen oder anschalten */
    function strike() {
      if (!src) return;
      if (!audio.supported) note = NOTE.nosupport;
      else note = soundOn ? '' : NOTE.mute;
      if (src.kind === 'lautsprecher') {
        src.on = !src.on;
        if (src.on) { src.onAt = time; audio.play('lautsprecher', freqOf(src), src.amp, airGain()); }
        else { src.offAt = time; audio.stop(); }
      } else {
        src.t0 = time; src.struck = true;
        audio.play(src.kind, freqOf(src), src.amp, airGain());
      }
      refresh();
    }
    /* Wie stark schwingt die Quelle zur Zeit ts? */
    function envAt(ts) {
      if (!src) return 0;
      if (src.kind === 'lautsprecher') {
        const up = Math.min(1, Math.max(0, (ts - src.onAt) / 0.4));
        const down = ts < src.offAt ? 1 : Math.max(0, 1 - (ts - src.offAt) / 0.4);
        return src.onAt <= ts && (src.on || ts < src.offAt + 0.4) ? up * (src.on ? 1 : down) : 0;
      }
      return S.swing(src.kind, ts - src.t0);
    }

    /* ---------- Ringmenü ---------- */
    function actions(o) {
      if (o === 'kammer') {
        return [
          { id: 'luft-voll', icon: '☁', label: 'Luft einlassen', short: 'Luft', on: air === 'voll', run: () => setAir('voll') },
          { id: 'luft-halb', icon: '◐', label: 'Nur wenig Luft', short: 'Wenig', on: air === 'halb', run: () => setAir('halb') },
          { id: 'luft-leer', icon: '○', label: 'Luft absaugen', short: 'Absaugen', on: air === 'leer', run: () => setAir('leer') },
        ];
      }
      const list = [];
      if (src.kind === 'saite') list.push({ id: 'zupf', icon: '🎸', label: 'Saite zupfen', short: 'Zupfen', run: strike });
      if (src.kind === 'gabel') {
        list.push({ id: 'schlag', icon: '🔔', label: 'Stimmgabel anschlagen', short: 'Schlagen', run: strike });
        for (const [id, short, label] of [['tief', 'Tief', 'Tiefe Stimmgabel'], ['mittel', 'Mittel', 'Stimmgabel für den Ton A'], ['hoch', 'Hoch', 'Hohe Stimmgabel']]) {
          list.push({ id: 'gabel-' + id, icon: '♪', label, short, on: src.fork === id, run: () => { src.fork = id; src.t0 = -99; src.struck = false; audio.stop(); refresh(); } });
        }
      }
      if (src.kind === 'lautsprecher') list.push({ id: 'an', icon: src.on ? '⏹' : '▶', label: src.on ? 'Lautsprecher ausschalten' : 'Lautsprecher einschalten', short: src.on ? 'Aus' : 'An', run: strike });
      list.push({ id: 'weg', icon: '🗑', label: 'Löschen', short: 'Weg', run: () => { removeSource(); select(null); } });
      return list;
    }
    function setAir(a) { air = a; note = ''; changed(); }

    /* ---------- Texte ---------- */
    function explain() {
      let s = '';
      if (selected === 'kammer') s = AIRS[air];
      else if (!src) s = NOTE.stop;
      else {
        const f = Math.round(freqOf(src)), n = S.note(f), cm = Math.round(S.wavelength(f) * 100);
        const quiet = Math.round(src.amp * 100) === 0;
        s = `<b>${f} Hertz</b>: ${S.pitchWord(f)}, etwa der Ton <b>${n.name}</b>. Eine Welle ist ${cm} Zentimeter lang. Der Ton ist ${S.loudWord(src.amp)}.`;
        if (src.kind === 'saite') s += ` Die Saite ist ${Math.round(17600 / f)} Zentimeter lang.`;
        if (quiet) s += ' Bei Lautstärke null schwingt nichts.';
      }
      if (note) s += ' ' + note;
      else if (src && air === 'leer') s += ' ' + NOTE.deaf;
      else if (src) s += ' ' + NOTE.zeitlupe;
      if (status.innerHTML !== s) status.innerHTML = s;
    }
    function refresh() {
      const kind = selected === 'kammer' ? 'kammer' : src ? src.kind : 'leer';
      const name = kind === 'kammer' ? 'Luftkammer' : kind === 'leer' ? 'Schall- und Wellenlabor' : S.KINDS[kind].title;
      if (title.textContent !== name) title.textContent = name;
      if (text.innerHTML !== INFO[kind]) text.innerHTML = INFO[kind];
      toggle.textContent = soundOn ? '🔇 Ton aus' : '🔈 Ton an';
      clear.hidden = !src && !(rd.active && air !== 'voll');
      clear.textContent = rd.active ? '↺ Neu starten' : '↺ Alles löschen';
      rd.refresh();
      updateInventory();
      if (src) {
        const f = freqOf(src);
        fOut.textContent = Math.round(f) + ' Hz';
        aOut.textContent = Math.round(src.amp * 100) + ' %';
        aIn.setAttribute('aria-valuetext', S.loudWord(src.amp));
      }
      explain();
      rd.judge();
    }
    /* Inventar: im Rätsel nur die erlaubten Quellen */
    function updateInventory() {
      for (const { ids, el } of sections) {
        let any = false;
        for (const id of ids) { const hide = rd.limit(id) === 0; itemEls[id].hidden = hide; if (!hide) any = true; }
        el.hidden = !any;
      }
    }
    /* Die Leiste behält im Rätsel die Höhe des längsten Textes, damit die Kammer nicht wackelt */
    function fitBar() {
      bar.style.minHeight = '';
      const keep = [title.textContent, text.innerHTML, status.innerHTML];
      let max = 0;
      rd.measure(() => { max = Math.max(max, bar.offsetHeight); });
      [title.textContent, text.innerHTML, status.innerHTML] = keep;
      bar.style.minHeight = max + 'px';
    }
    /* Zurück zur freien Werkbank */
    function startFree() {
      bar.style.minHeight = '';
      air = 'voll'; note = '';
      put('gabel');
    }
    function select(o) { selected = o; refresh(); }

    /* ---------- Bedienung ---------- */
    const toWorld = (e) => {
      const r = canvas.getBoundingClientRect();
      return [(e.clientX - r.left) / scale, (e.clientY - r.top) / scale];
    };
    canvas.addEventListener('pointerdown', (e) => {
      const pt = toWorld(e);
      const k = src && S.KINDS[src.kind];
      if (src && Math.abs(pt[0] - slot.x) <= k.w / 2 + 10 && Math.abs(pt[1] - slot.y) <= k.h / 2 + 10) select('quelle');
      else if (pt[0] > chamber.left && pt[0] < chamber.right && pt[1] > chamber.top && pt[1] < chamber.bottom) select('kammer');
      else select(null);
    });

    function resize() {
      const r = canvas.getBoundingClientRect();
      if (r.width < 2 || r.height < 2) return false;
      const ratio = Math.min(window.devicePixelRatio || 1, 1.5);
      const w = Math.round(r.width * ratio), hh = Math.round(r.height * ratio);
      if (canvas.width !== w || canvas.height !== hh) {
        canvas.width = w; canvas.height = hh;
        scale = Math.min(1, r.width / 700, r.height / 480);
        view = [0, 0, r.width / scale, r.height / scale];
        chamber.left = 24; chamber.right = view[2] - 24;
        chamber.top = 26; chamber.bottom = chamber.top + Math.min(210, view[3] * 0.46);
        slot.x = chamber.left + 76; slot.y = (chamber.top + chamber.bottom) / 2;
        ear.x = chamber.right - 48; ear.y = slot.y;
        graph.top = chamber.bottom + 42; graph.bottom = view[3] - 18;
        if (!started) { started = true; if (!rd.active) put('gabel'); }
      }
      ctx.setTransform(ratio * scale, 0, 0, ratio * scale, 0, 0);
      return true;
    }

    /* ---------- Bild ---------- */
    function drawChamber() {
      const { left: L, right: R, top: T, bottom: B } = chamber;
      /* Schimmer der Luft */
      ctx.fillStyle = `rgba(120, 190, 255, ${0.05 + 0.09 * dens})`;
      ctx.beginPath(); ctx.roundRect(L, T, R - L, B - T, 18); ctx.fill();
      ctx.save();
      ctx.strokeStyle = 'rgba(214, 244, 255, 0.75)'; ctx.lineWidth = 2.5;
      ctx.shadowColor = 'rgba(160, 220, 255, 0.6)'; ctx.shadowBlur = 10 * WW.glow.flat;
      ctx.beginPath(); ctx.roundRect(L, T, R - L, B - T, 18); ctx.stroke();
      ctx.restore();
      /* Pumpenschlauch */
      ctx.save();
      ctx.strokeStyle = 'rgba(214, 244, 255, 0.55)'; ctx.lineWidth = 6; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo((L + R) / 2, T); ctx.lineTo((L + R) / 2, T - 14); ctx.stroke();
      ctx.restore();
      if (selected === 'kammer') {
        ctx.save();
        ctx.strokeStyle = 'rgba(255, 195, 77, 0.95)'; ctx.setLineDash([8, 6]); ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.roundRect(L - 8, T - 8, R - L + 16, B - T + 16, 22); ctx.stroke();
        ctx.restore();
      }
    }

    function drawParticles(t, A, lam) {
      const x0 = slot.x + 60, x1 = ear.x - 34, rows = 5, gap = (chamber.bottom - chamber.top - 40) / (rows - 1);
      const cols = Math.max(2, Math.floor((x1 - x0) / 13));
      const dx = (x1 - x0) / cols;
      for (let i = 0; i <= cols; i++) for (let j = 0; j < rows; j++) {
        if (((i * 7919 + j * 104729 + 17) % 100) / 100 >= dens) continue;
        const x = x0 + i * dx, d = S.particle(x - slot.x, t, A * 7, lam, VSPEED, airShown, envAt);
        const y = chamber.top + 20 + j * gap;
        /* Zusammengedrückt (nach rechts verschoben, vor dem nächsten Teilchen) wird heller */
        const near = Math.abs(d) / (A * 7 + 0.001);
        ctx.fillStyle = `rgba(${150 + 90 * near | 0}, ${210 + 30 * near | 0}, 255, ${0.55 + 0.4 * near})`;
        ctx.beginPath(); ctx.arc(x + d, y, 3.6, 0, TAU); ctx.fill();
      }
    }

    function drawGraph(t, A, lam, f) {
      const mid = (graph.top + graph.bottom) / 2, hmax = Math.max(24, (graph.bottom - graph.top) / 2 - 16);
      const L = chamber.left + 8, R = chamber.right - 8;
      ctx.save();
      /* Achse */
      ctx.strokeStyle = 'rgba(214, 236, 255, 0.4)'; ctx.lineWidth = 1.5; ctx.setLineDash([4, 6]);
      ctx.beginPath(); ctx.moveTo(L, mid); ctx.lineTo(R, mid); ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = 'rgba(255, 226, 160, 0.9)'; ctx.font = '600 13px system-ui, sans-serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'bottom';
      ctx.fillText('So sieht die Welle als Kurve aus', L, graph.top - 4);
      /* Kurve: gleiche Rechnung wie die Teilchen, nur nach oben und unten */
      const y = (x) => mid - S.particle(x - L, t, A, lam, VSPEED, airShown, envAt) * hmax;
      ctx.strokeStyle = '#8fd0ff'; ctx.lineWidth = 3.5; ctx.lineJoin = 'round';
      ctx.shadowColor = '#8fd0ff'; ctx.shadowBlur = 8 * WW.glow.flat;
      ctx.beginPath();
      for (let x = L; x <= R; x += 3) ctx[x === L ? 'moveTo' : 'lineTo'](x, y(x));
      ctx.stroke();
      ctx.shadowBlur = 0;
      /* Höhe der Welle (Amplitude = Lautstärke) und Länge (Wellenlänge = Tonhöhe) */
      const live = A * airShown * Math.max(envAt(t - 0.2), envAt(t - (R - L) * 0.3 / VSPEED)) > 0.05;
      if (live) {
        /* Ein Wellenberg weit genug links vom rechten Rand */
        const v = VSPEED, first = v * t - lam * 0.25;
        let n = Math.floor((first - (R - L) * 0.55) / lam);
        const c1 = first - n * lam, c0 = c1 - lam;
        const x1 = L + c1, x0 = L + c0;
        if (x0 > L + 4 && x1 < R - 4 && Math.abs(y(x1) - mid) > hmax * A * 0.5 * airShown) {
          const by = Math.min(y(x1), y(x0)) - 16;
          ctx.strokeStyle = '#ffc34d'; ctx.fillStyle = '#ffc34d'; ctx.lineWidth = 2.5;
          ctx.beginPath(); ctx.moveTo(x0, by); ctx.lineTo(x1, by); ctx.moveTo(x0, by - 6); ctx.lineTo(x0, by + 6); ctx.moveTo(x1, by - 6); ctx.lineTo(x1, by + 6); ctx.stroke();
          ctx.textAlign = 'center'; ctx.textBaseline = 'bottom'; ctx.font = '650 14px system-ui, sans-serif';
          ctx.fillText('Wellenlänge', (x0 + x1) / 2, by - 4);
        }
      }
      ctx.restore();
    }

    let last = performance.now();
    function frame(now) {
      if (!canvas.isConnected) { audio.close(); document.removeEventListener('visibilitychange', hide); return; }
      /* Energie sparen: höchstens 30 Bilder pro Sekunde */
      if (now - last < 30) return;
      const dt = Math.min(0.1, (now - last) / 1000);
      time += dt; last = now;
      if (!resize()) return;
      /* Luftmenge gleitet, damit das Absaugen zu sehen ist */
      const toward = (a, b, d) => a + Math.sign(b - a) * Math.min(Math.abs(b - a), d);
      dens = toward(dens, DENSITY[air], dt * 0.8);
      airShown = toward(airShown, S.AIR[air], dt * 0.8);
      /* Lautsprecher macht nach 20 Sekunden von selbst Pause */
      if (src && src.on && time - src.onAt > S.MAX_SECONDS) { src.on = false; src.offAt = time; audio.stop(); note = NOTE.rest; refresh(); }

      ctx.clearRect(0, 0, view[2], view[3]);
      drawChamber();
      const f = src ? freqOf(src) : 440, lam = lambdaOf(f), A = src ? src.amp : 0;
      if (src) {
        /* Die Quelle selbst schwingt mit */
        const e = envAt(time), vib = 5 * A * e * (src.kind === 'saite' ? 3 : 2);
        const len = src.kind === 'saite' ? 140 * 40 / (17600 / f) * 0.7 : 0;
        ctx.save(); ctx.translate(slot.x, slot.y);
        drawSource(ctx, src.kind, vib, time * VSPEED / lam, { len: S.clamp(len, 50, 120) });
        ctx.restore();
        if (selected === 'quelle') {
          const k = S.KINDS[src.kind];
          ctx.save();
          ctx.strokeStyle = 'rgba(255, 195, 77, 0.95)'; ctx.setLineDash([8, 6]); ctx.lineWidth = 2.5;
          ctx.beginPath(); ctx.roundRect(slot.x - k.w / 2 - 8, slot.y - k.h / 2 - 8, k.w + 16, k.h + 16, 12); ctx.stroke();
          ctx.restore();
        }
      } else {
        ctx.save();
        ctx.fillStyle = 'rgba(255, 226, 160, 0.75)'; ctx.font = '650 16px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText('Schallquelle hierher', slot.x + 34, slot.y);
        ctx.restore();
      }
      if (src) drawParticles(time, A, lam);
      const heard = src ? Math.min(1, A * airShown * envAt(time - (ear.x - slot.x) / VSPEED) * 1.4) : 0;
      drawEar(ctx, ear.x, ear.y, heard);
      if (src) {
        drawGraph(time, A, lam, f);
        const n = S.note(f);
        tag(ctx, `${n.name} · ${Math.round(f)} Hz`, chamber.left + 14, chamber.top + 20, 'left');
      }
      if (selected === 'kammer') ring.show(actions('kammer'), (chamber.left + chamber.right) / 2 * scale, chamber.top * scale, 34);
      else if (selected === 'quelle' && src) {
        const k = S.KINDS[src.kind];
        ring.show(actions('quelle'), slot.x * scale, slot.y * scale, Math.max(k.w, k.h) / 2 * scale + 52, Math.PI / 2);
      } else ring.hide();
    }
    const hide = () => { if (document.hidden) audio.stop(); };
    document.addEventListener('visibilitychange', hide);
    sync();
    refresh();
    WW.lab.loop(canvas, frame, { busy: () => !!(src && src.on), onEnd: () => { audio.close(); document.removeEventListener('visibilitychange', hide); } });

    return (key) => {
      if (src && (key === 'Delete' || key === 'Backspace')) { removeSource(); select(null); }
      if (src && (key === ' ' || key === 'Enter') && selected === 'quelle') strike();
    };
  }

  WW.addLesson({
    section: 'physik',
    topic: 'schall',
    id: 'schalllabor',
    title: 'Schall- und Wellenlabor',
    tagline: 'Wie klingt ein Ton, und wie sieht er aus?',
    art,
    view: { radius: 1.7 },
    thumbView: { radius: 2.0 },
    play,
  });
})(window.WW);
