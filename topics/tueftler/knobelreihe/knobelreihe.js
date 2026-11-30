/* Tüftler-Raum › Knobelreihe: Rätsel aus mehreren Bereichen (Stufen in js/engine/knobel.js).
   Nutzt den Rätselbaustein WW.lab.riddles; die „Werkbank“ besteht aus Karten zum Antippen. */
(function (WW) {
  'use strict';
  const K = WW.knobel;
  const WIN = '⭐ Geschafft!';
  const INTRO = 'Willkommen im Tüftler-Raum! Hier brauchst du Wissen aus mehreren Laboren. Wähle ein Rätsel.';
  const CLEAR = 'Neu starten';

  if (WW.speech) {
    WW.speech.known(WW.lab.riddleTexts(K.LEVELS, { win: WIN }), K.MORE, K.STEP, K.AGAIN, INTRO,
      K.NOTNUM, K.LEVELS.flatMap((l) => l.kind === 'zahl' ? [l.no, l.unit] : [...l.tiles.map((t) => t.label), ...l.tiles.map((t) => t.no).filter(Boolean)]));
  }

  function play(root, { h, speak, voice }) {
    root.classList.add('knobel');
    const grid = h('div', { class: 'knobel-grid' });
    const picture = h('div', { class: 'knobel-picture', 'aria-hidden': 'true' });
    const chips = h('div', { class: 'knobel-labs' });
    const intro = h('p', { class: 'knobel-intro' }, INTRO);
    const bench = h('div', { class: 'bench glass knobel-bench' }, chips, picture, intro, grid);
    const about = h('div', { class: 'about' }, h('h2', {}, 'Tüftler-Raum'), h('p', {}, INTRO));
    let st = K.fresh(), buttons = [];

    const rd = WW.lab.riddles({
      h, id: 'knobelreihe', levels: K.LEVELS, bench, about, win: WIN,
      samples: K.LEVELS.flatMap((l) => [l.win, ...(l.tiles || []).map((t) => t.no).filter(Boolean), l.no, K.MORE, K.STEP, K.AGAIN].filter(Boolean)),
      refresh: () => refresh(),
      load: (def) => {
        st = K.fresh();
        chips.replaceChildren(...def.labs.map((n) => h('span', { class: 'chip' }, n)));
        picture.textContent = def.picture;
        intro.hidden = true;
        grid.replaceChildren();
        buttons = [];
        if (def.kind === 'zahl') {
          const input = h('input', { class: 'knobel-num', type: 'text', inputmode: 'numeric', autocomplete: 'off', maxlength: 4, 'aria-label': 'Deine Antwort' });
          const go = () => { if (a() && !a().won && K.submit(def, st, input.value)) { rd.judge(); paint(); } };
          input.addEventListener('keydown', (e) => { if (e.key === 'Enter') go(); });
          grid.append(input, h('span', { class: 'unit' }, def.unit), h('button', { class: 'primary', onclick: go }, K.CHECK));
          setTimeout(() => { if (input.isConnected) input.focus(); }, 0);
          paint();
          return {};
        }
        buttons = def.tiles.map((t, i) => {
          const b = h('button', { class: 'knobel-tile', onclick: () => press(i) },
            h('span', { class: 'ico', 'aria-hidden': 'true' }, t.icon), h('span', { class: 'lbl' }, t.label), h('i', { class: 'num' }));
          grid.append(b);
          return b;
        });
        paint();
        return {};
      },
      free: () => { grid.replaceChildren(); chips.replaceChildren(); picture.textContent = '🧩'; intro.hidden = false; buttons = []; },
      check: (a) => {
        const r = K.judge(a.def, st);
        return { done: a.won || r.done, status: r.status || '' };
      },
    });

    const a = () => rd.active;
    function paint() {
      const a = rd.active;
      if (!a) return;
      if (a.def.kind === 'zahl') { grid.classList.add('zahl'); grid.querySelectorAll('input,button').forEach((e) => { e.disabled = a.won; }); return; }
      grid.classList.remove('zahl');
      a.def.tiles.forEach((t, i) => {
        const b = buttons[i];
        const on = st.sel.includes(i) || st.seq.includes(i);
        b.classList.toggle('on', on);
        b.classList.toggle('bad', st.bad === i || (a.def.kind !== 'reihe' && on && !t.ok));
        b.classList.toggle('good', a.won && (a.def.kind === 'reihe' || t.ok));
        b.querySelector('.num').textContent = a.def.kind === 'reihe' && st.seq.includes(i) ? String(st.seq.indexOf(i) + 1) : '';
        b.disabled = a.won;
      });
    }
    function press(i) {
      const a = rd.active;
      if (!a || a.won) return;
      K.tap(a.def, st, i);
      rd.judge();
      paint();
    }
    function refresh() { rd.refresh(); clear.hidden = !rd.active; }

    const read = speak && h('button', { class: 'ghost', onclick: () => {
      if (!rd.active) return speak([INTRO], read);
      const [t, x, s] = rd.speak();
      speak([t, x, ...(rd.active.won || !rd.active.def.tiles ? [] : rd.active.def.tiles.map((k) => k.label)), s], read);
    } }, '🔊 Vorlesen');
    const clear = h('button', { class: 'ghost', hidden: true, onclick: () => rd.active && rd.start(rd.active.index) }, '↺ ' + CLEAR);
    const bar = h('section', { class: 'labbar glass', 'aria-live': 'polite' }, rd.el, about,
      h('div', { class: 'tools' }, read, voice && voice(), rd.modeBtn, clear));
    root.append(bench, bar);
    rd.start(Math.max(0, K.LEVELS.findIndex((l) => !rd.solved.has(l.id))));
  }

  WW.addLesson({
    section: 'tueftler', topic: 'knobelreihe', id: 'knobelreihe',
    title: 'Knobelreihe', tagline: 'Licht, Strom, Magnete, Wasser, Pflanzen … alles zusammen', play,
  });
})(window.WW);
