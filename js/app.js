/* Wunderwelt – Seiten, Navigation, Vorlesen. */
(function (WW) {
  'use strict';
  const ui = document.getElementById('ui');
  let stage, flat;
  /* Seite mit 2D-Bild (lesson.flat): 3D-Bühne schläft, die 2D-Bühne zeichnet. Sonst umgekehrt. */
  const use2D = (on) => {
    document.body.classList.toggle('flat-page', on);
    if (on) { stage.sleep(); } else { flat.hide(); stage.wake(); }
  };

  const h = (tag, attrs = {}, ...children) => {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (k === 'html') el.innerHTML = v;
      else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
      else if (v !== false && v !== null && v !== undefined) el.setAttribute(k, v === true ? '' : v);
    }
    el.append(...children.filter(Boolean));
    return el;
  };

  /* ---------- Vorlesen (js/speech.js) ---------- */
  const speech = WW.speech.supported;
  const speak = WW.speech.speak;
  const stopSpeaking = WW.speech.stop;
  /* Überschrift, jeder Absatz und „Wusstest du?“ als eigene Teile, damit dazwischen Pausen entstehen.
     tools/vorlesen.js nimmt genau diese Teile auf. */
  const stepParts = (step) => [step.title, ...WW.speech.partsOfHtml(step.text), ...(step.fact ? ['Wusstest du?', ...WW.speech.partsOfHtml(step.fact)] : [])];

  /* ---------- Kacheln ---------- */
  const thumbs = new Map();
  function thumb(item) {
    if (!thumbs.has(item)) thumbs.set(item, stage.thumbnail(item.thumb || item.art, item.thumbView || item.view, 360, item.theme));
    return thumbs.get(item);
  }
  const card = (href, item, note, empty) => h('a', { class: 'card' + (empty ? ' soon' : ''), href, 'data-theme': item.theme },
    h('img', { src: thumb(item), alt: '' }),
    h('strong', {}, item.title),
    h('span', {}, item.tagline || item.summary || ''),
    note && h('em', {}, note));

  /* Zählt Entdeckungen (mit Schritten) und Werkbänke (zum Ausprobieren). */
  const tally = (lessons) => {
    const play = lessons.filter((l) => l.play).length, n = lessons.length - play;
    const parts = [];
    if (n) parts.push(n === 1 ? '1 Entdeckung' : n + ' Entdeckungen');
    if (play) parts.push(play + ' zum Ausprobieren');
    return parts.join('\n') || 'Kommt bald';
  };
  const lessonsOf = (topics) => topics.flatMap((t) => t.lessons);

  const count = (n, one, many) => n === 0 ? 'Kommt bald' : n === 1 ? '1 ' + one : n + ' ' + many;

  /* ---------- Seiten ---------- */
  function crumbs(trail) {
    const nav = h('nav', { class: 'crumbs', 'aria-label': 'Wo bin ich?' });
    trail.forEach(([label, href], i) => {
      if (i) nav.append(h('i', {}, '›'));
      nav.append(href ? h('a', { href }, label) : h('span', { 'aria-current': 'page' }, label));
    });
    return nav;
  }

  // Kachelreihe mit Pfeilen links/rechts; die Pfeile erscheinen nur, wenn die Reihe seitlich scrollen kann
  function chevron(sign) {
    const NS = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(NS, 'svg'), path = document.createElementNS(NS, 'path');
    svg.setAttribute('viewBox', '0 0 24 24'); svg.setAttribute('aria-hidden', 'true');
    path.setAttribute('d', sign < 0 ? 'M15 4 L7 12 L15 20' : 'M9 4 L17 12 L9 20');
    svg.append(path);
    return svg;
  }
  function cardRow(cards) {
    const row = h('div', { class: 'cards' }, ...cards);
    const mk = (dir, label, sign) => h('button', { class: 'ghost cards-arrow ' + dir, 'aria-label': label, type: 'button',
      onclick: () => row.scrollBy({ left: sign * Math.max(200, row.clientWidth * 0.8), behavior: 'smooth' }) }, chevron(sign));
    const left = mk('left', 'Nach links blättern', -1), right = mk('right', 'Nach rechts blättern', 1);
    const sync = () => {
      const max = row.scrollWidth - row.clientWidth;
      left.disabled = row.scrollLeft < 4;
      right.disabled = row.scrollLeft > max - 4;
    };
    row.addEventListener('scroll', sync, { passive: true });
    window.addEventListener('resize', sync);
    requestAnimationFrame(sync); setTimeout(sync, 400);
    return h('div', { class: 'cardrow' }, left, row, right);
  }

  function overview({ trail, title, subtitle, art, view, cards, empty }) {
    const hero = h('div', { class: 'hero', 'aria-hidden': 'true' });
    ui.append(h('main', { class: 'overview' + (trail ? '' : ' home') },
      trail && crumbs(trail),
      h('header', {}, h('h1', {}, title), h('p', {}, subtitle)),
      hero,
      cards.length ? cardRow(cards)
        : h('p', { class: 'empty glass' }, empty),
      !trail && h('footer', { class: 'privacy' }, '🔒 ' + WW.privacy + ' ', speech && h('button', { class: 'ghost', 'aria-label': 'Hinweis vorlesen', onclick: (e) => speak([WW.privacy], e.currentTarget) }, '🔊'))));
    use2D(false);
    stage.pane = stage.caption = stage.onCalc = null;
    stage.show(art, view);
    stage.attach(hero);
  }

  function lessonPage(section, topic, lesson, start) {
    let index = 0;
    const is2D = !!lesson.flat;
    use2D(is2D);
    const frame = h('div', { class: 'frame', role: 'img' });
    /* Themen mit lesson.window bekommen links ein Zusatzfenster. */
    let pane = null, caption = null;
    if (lesson.window) {
      pane = h('div', { class: 'pane' });
      caption = h('span', {});
    }
    /* Schritte mit "calc" bekommen unter dem Bild eine Rechentafel. */
    const hasBoard = lesson.steps.some((s) => s.calc);
    const lines = hasBoard && h('ol', {});
    const written = hasBoard && h('pre', { 'aria-label': 'Schriftlich gerechnet' });
    const board = hasBoard && h('div', { class: 'board glass', 'aria-live': 'polite' }, lines, written);
    const viewport = h('div', { class: 'viewport' + (hasBoard ? ' column' : '') },
      pane && h('figure', { class: 'window' }, h('figcaption', {}, h('b', {}, lesson.window), caption), pane),
      frame, board);
    const counter = h('p', { class: 'counter' });
    const title = h('h2', {});
    const body = h('div', { class: 'text' });
    const fact = h('aside', { class: 'fact' });
    const text = h('div', { class: 'scroll' }, counter, title, body, fact);
    const prev = h('button', { class: 'ghost', onclick: () => go(index - 1) }, '‹ Zurück');
    const next = h('button', { class: 'primary', onclick: () => index < lesson.steps.length - 1 ? go(index + 1) : go(0) });
    const read = speech && h('button', { class: 'ghost', onclick: () => speak(stepParts(lesson.steps[index]), read) }, '🔊 Vorlesen');
    const again = h('button', { class: 'ghost', onclick: () => (is2D ? flat : stage).restart() }, '↻ Nochmal zeigen');
    const dots = h('div', { class: 'dots' }, ...lesson.steps.map((s, i) =>
      h('button', { 'aria-label': `Schritt ${i + 1}: ${s.title}`, title: s.title, onclick: () => go(i) })));

    ui.append(h('main', { class: 'lesson' + (hasBoard ? ' has-board' : '') },
      crumbs([['Start', '#/'], [section.title, `#/${section.id}`], [topic.title, `#/${section.id}/${topic.id}`], [lesson.title]]),
      viewport,
      h('section', { class: 'panel glass', 'aria-live': 'polite' }, text,
        h('div', { class: 'tools' }, read, speech && WW.speech.settings(h), again), dots,
        h('div', { class: 'steps' }, prev, next)),
      !is2D && h('p', { class: 'hint' }, 'Mit dem Finger oder der Maus drehen')));
    if (is2D) flat.attach(frame); else stage.attach(frame);
    stage.pane = pane;
    stage.caption = caption;

    function go(i) {
      index = WW.clamp(i, 0, lesson.steps.length - 1);
      const step = lesson.steps[index];
      stopSpeaking();
      counter.textContent = `Schritt ${index + 1} von ${lesson.steps.length}`;
      title.textContent = step.title;
      body.innerHTML = step.text;
      fact.innerHTML = step.fact ? `<b>Wusstest du?</b> ${step.fact}` : '';
      fact.hidden = !step.fact;
      frame.setAttribute('aria-label', (is2D ? 'Bild: ' : '3D-Bild: ') + step.title);
      prev.disabled = index === 0;
      next.textContent = index === lesson.steps.length - 1 ? 'Von vorn ↺' : 'Weiter ›';
      [...dots.children].forEach((d, k) => {
        d.classList.toggle('on', k === index);
        d.classList.toggle('done', k < index);
      });
      text.scrollTop = 0;
      let shown = -1;
      const calcHost = is2D ? flat : stage;
      calcHost.onCalc = null;
      if (hasBoard) {
        const calc = step.calc || [];
        board.hidden = !calc.length;
        lines.replaceChildren(...calc.map((line) => h('li', { html: line })));
        written.textContent = step.written || '';
        calcHost.onCalc = (n) => {
          if (n === shown) return;
          shown = n;
          [...lines.children].forEach((li, k) => {
            li.classList.toggle('on', k < n);
            li.classList.toggle('now', k === n - 1);
          });
          written.classList.toggle('on', n >= calc.length);
          if (n > 0) lines.children[Math.min(n, calc.length) - 1].scrollIntoView({ block: 'nearest' });
        };
      }
      if (is2D) flat.show(step.scene, step.view, { still: step.still });
      else stage.show(step.scene, step.view);
      history.replaceState(null, '', `#/${section.id}/${topic.id}/${lesson.id}/${index + 1}`);
    }
    go(start);
    return (key) => {
      if (key === 'ArrowRight') go(index + 1);
      if (key === 'ArrowLeft') go(index - 1);
    };
  }

  /* Unterthemen mit lesson.play sind Werkbänke zum Ausprobieren statt Schritten.
     play(element, { h, speak, voice }) baut die Seite und darf eine Tastenfunktion liefern. */
  function labPage(section, topic, lesson) {
    const main = h('main', { class: 'lab' },
      crumbs([['Start', '#/'], [section.title, `#/${section.id}`], [topic.title, `#/${section.id}/${topic.id}`], [lesson.title]]));
    ui.append(main);
    use2D(false);
    stage.pane = stage.caption = stage.onCalc = null;
    stage.show(() => {}, lesson.view);
    return lesson.play(main, { h, speak: speech && speak, voice: () => speech && WW.speech.settings(h) }) || null;
  }

  /* ---------- Navigation ---------- */
  let keys = null;
  function route() {
    stopSpeaking();
    const [sid, tid, lid, step] = location.hash.replace(/^#\/?/, '').split('/').filter(Boolean);
    const section = sid && WW.find(WW.sections, sid);
    const topic = section && tid && WW.find(section.topics, tid);
    const lesson = topic && lid && WW.find(topic.lessons, lid);
    /* Alte Kacheln zuerst entfernen, dann neue Bilder erzeugen. */
    ui.replaceChildren();
    ui.scrollTop = 0;
    keys = null;
    /* Zuerst die Welt wählen, damit die Szenen sie schon kennen. */
    stage.setTheme((lesson || topic || section || {}).theme);
    document.title = [lesson, topic, section].filter(Boolean).map((x) => x.title).concat('Wunderwelt').join(' – ');

    if (lesson && lesson.play) {
      keys = labPage(section, topic, lesson);
    } else if (lesson) {
      keys = lessonPage(section, topic, lesson, (parseInt(step, 10) || 1) - 1);
    } else if (topic) {
      overview({
        trail: [['Start', '#/'], [section.title, `#/${section.id}`], [topic.title]],
        title: topic.title, subtitle: topic.summary, art: topic.art, view: topic.view,
        cards: topic.lessons.map((l) => card(`#/${section.id}/${topic.id}/${l.id}`, l, l.play ? 'Zum Ausprobieren' : count(l.steps.length, 'Schritt', 'Schritte'))),
        empty: 'Hier gibt es bald etwas zu entdecken!',
      });
    } else if (section) {
      overview({
        trail: [['Start', '#/'], [section.title]],
        title: section.title, subtitle: section.tagline, art: section.art, view: section.view,
        cards: section.topics.map((t) => card(`#/${section.id}/${t.id}`, t, tally(t.lessons))),
        empty: 'Hier gibt es bald etwas zu entdecken!',
      });
    } else {
      overview({
        title: 'Wunderwelt', subtitle: 'Was möchtest du heute entdecken?',
        art: WW.sections[0].art, view: WW.sections[0].view,
        cards: WW.sections.map((s) => card(`#/${s.id}`, s, tally(lessonsOf(s.topics)), !s.topics.length)),
      });
    }
  }

  try {
    stage = new WW.Stage(document.getElementById('stage'), document.getElementById('labels'));
    WW.stage = stage;
    flat = new WW.flat.FlatStage(document.getElementById('flat'), document.getElementById('labels'));
    WW.flatStage = flat;
    window.addEventListener('hashchange', route);
    window.addEventListener('pagehide', stopSpeaking);
    window.addEventListener('keydown', (e) => keys && keys(e.key));
    route();
  } catch (error) {
    console.error(error);
    ui.replaceChildren(h('p', { class: 'empty glass' }, 'Die 3D-Bilder können nicht gestartet werden. Bitte öffne die Seite in einem aktuellen Browser (Edge, Chrome, Firefox oder Safari).'),
      h('p', { class: 'empty glass', style: 'font-size:14px;opacity:.8' }, 'Technische Meldung: ' + (error && error.message || error) + ((error && error.stack || '').split('\n')[0] ? ' (' + error.stack.split('\n')[0].split('/').slice(-2).join('/') + ')' : '')));
  }
})(window.WW);
