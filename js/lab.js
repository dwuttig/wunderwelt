/* Wunderwelt – Bausteine für die Werkbänke (alle Labore).
   WW.lab.ring:         Ringmenü mit den Aktionen direkt am ausgewählten Teil.
   WW.lab.pickUp:       Teil aus dem Inventar ziehen, ein Bild folgt dem Finger.
   WW.lab.riddles:      Rätselmodus (Knopf, Stufen, Tipp, Speichern, Erfolg) für jedes Labor.
   WW.lab.riddleTexts:  alle festen Rätseltexte, damit sie vertont werden können. */
(function (WW) {
  'use strict';

  const SIZE = 72;  /* Durchmesser eines Knopfs in Punkten (Touch-Ziel) */
  const GAP = 10;   /* Abstand zwischen zwei Knöpfen */
  const EDGE = 4;   /* Abstand zum Rand der Werkbank */

  /* Wo die Knöpfe sitzen: n Knöpfe auf einem Bogen um (x, y) mit Radius r.
     Bevorzugt in Richtung first (Standard oben), sonst die Richtung, in der alle in die Fläche w × h passen. */
  function layout(n, x, y, r, w, h, size = SIZE, first = -Math.PI / 2) {
    const fits = (p) => p[0] - size / 2 >= EDGE && p[0] + size / 2 <= w - EDGE && p[1] - size / 2 >= EDGE && p[1] + size / 2 <= h - EDGE;
    const spot = (rad, mid, step) => Array.from({ length: n }, (_, i) => {
      const a = mid + (i - (n - 1) / 2) * step;
      return [x + Math.cos(a) * rad, y + Math.sin(a) * rad];
    });
    let best = null;
    for (let rad = r; rad <= r + 3 * size; rad += size / 2) {
      const step = Math.min(2 * Math.asin(Math.min(1, (size + GAP) / (2 * rad))), (2 * Math.PI) / n);
      for (let k = 0; k < 24; k++) {
        /* oben zuerst, dann abwechselnd links und rechts davon */
        const mid = first + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * (Math.PI / 12);
        const pts = spot(rad, mid, step);
        const inside = pts.filter(fits).length;
        if (inside === n) return pts;
        if (!best || inside > best.inside) best = { pts, inside };
      }
    }
    /* Passt nirgends ganz: in die Fläche schieben */
    return best.pts.map(([px, py]) => [
      Math.min(Math.max(px, size / 2 + EDGE), w - size / 2 - EDGE),
      Math.min(Math.max(py, size / 2 + EDGE), h - size / 2 - EDGE),
    ]);
  }

  /* host: das Element über der Werkbank (position: relative), h: Bauhelfer der App.
     Eine Aktion ist { id, icon, label, run, on?, color?, wide? }. */
  function ring(host, h) {
    const el = h('div', { class: 'ring', role: 'toolbar', 'aria-label': 'Aktionen für das Teil', hidden: true });
    host.append(el);
    let key = '', buttons = [], at = null;

    function build(actions) {
      el.replaceChildren(...actions.map((a) => {
        const b = h('button', { class: 'ring-btn', type: 'button' },
          h('span', { class: 'ring-icon', 'aria-hidden': 'true' }),
          h('span', { class: 'ring-text' }));
        /* Nicht durch die Werkbank fallen lassen: sonst wählt der Tipp ein anderes Teil */
        b.addEventListener('pointerdown', (e) => e.stopPropagation());
        b.addEventListener('click', (e) => { e.stopPropagation(); b.action.run(); });
        return b;
      }));
      buttons = [...el.children];
    }
    /* Beschriftung und Zustand nur ändern, die Knöpfe bleiben stehen */
    function update(actions) {
      actions.forEach((a, i) => {
        const b = buttons[i];
        b.action = a;
        if (b.title !== a.label) { b.title = a.label; b.setAttribute('aria-label', a.label); }
        const icon = b.children[0], txt = b.children[1], short = a.short || a.label;
        if (icon.textContent !== a.icon) icon.textContent = a.icon;
        if (txt.textContent !== short) txt.textContent = short;
        if (a.color) b.style.setProperty('--chip', a.color); else b.style.removeProperty('--chip');
        b.classList.toggle('chip', !!a.color);
        b.classList.toggle('on', !!a.on);
        b.setAttribute('aria-pressed', a.on === undefined ? 'false' : String(!!a.on));
      });
    }
    /* Einblendung nur, wenn der Ring neu erscheint, nicht bei jeder Änderung */
    function enter() {
      el.classList.remove('enter');
      void el.offsetWidth;
      el.classList.add('enter');
    }

    return {
      el,
      /* Zeigt die Aktionen um den Punkt (x, y) in Punkten der Werkbank, r: Abstand vom Teil */
      show(actions, x, y, r, first) {
        const k = actions.map((a) => a.id).join('|');
        const fresh = el.hidden || k !== key;
        if (k !== key) { build(actions); key = k; at = null; }
        update(actions);
        const w = host.clientWidth, hh = host.clientHeight;
        const size = buttons[0] ? buttons[0].offsetWidth || SIZE : SIZE;
        const where = [x, y, r, w, hh, actions.length, first || 0].map((v) => Math.round(v)).join(',');
        if (where !== at) {
          at = where;
          layout(actions.length, x, y, r, w, hh, size, first).forEach(([px, py], i) => {
            buttons[i].style.transform = `translate(${px - size / 2}px, ${py - size / 2}px)`;
          });
        }
        el.hidden = !actions.length;
        if (fresh) enter();
      },
      hide() { el.hidden = true; },
    };
  }

  /* Aus dem Inventar ziehen. drop(at) bekommt die Stelle auf der Ablage
     ([clientX, clientY]) oder null, wenn nur angetippt wurde. */
  function pickUp(e, { root, button, target, picture, drop }) {
    if (e.button) return;
    e.preventDefault();
    button.setPointerCapture(e.pointerId);
    const start = [e.clientX, e.clientY];
    const ghost = document.createElement('div');
    ghost.className = 'ghost-item';
    ghost.append(picture);
    const size = parseFloat(picture.style.width) || 64;
    let moved = false;
    /* Handy: Ist die Liste länger als sichtbar, scrollt ein überwiegend senkrechtes Wischen die Liste
       (touch-action: none am Teil, sonst bräche der Browser jedes schräge Ziehen ab). */
    const list = button.closest('.inventory');
    const canScroll = e.pointerType === 'touch' && list && list.scrollHeight > list.clientHeight + 1;
    let scrolling = false;
    const from = list ? list.scrollTop : 0;
    const over = (ev) => {
      const r = target.getBoundingClientRect();
      return ev.clientX >= r.left && ev.clientX <= r.right && ev.clientY >= r.top && ev.clientY <= r.bottom;
    };
    const move = (ev) => {
      const dx = ev.clientX - start[0], dy = ev.clientY - start[1];
      if (scrolling) { list.scrollTop = from - dy; return; }
      if (!moved && Math.hypot(dx, dy) > 6) {
        if (canScroll && Math.abs(dy) > 1.7 * Math.abs(dx)) { scrolling = true; list.scrollTop = from - dy; return; }
        moved = true; root.append(ghost);
      }
      ghost.style.transform = `translate(${ev.clientX - size / 2}px, ${ev.clientY - size / 2}px)`;
      target.classList.toggle('target', moved && over(ev));
    };
    const up = (ev) => {
      button.removeEventListener('pointermove', move);
      button.removeEventListener('pointerup', up);
      button.removeEventListener('pointercancel', up);
      ghost.remove();
      target.classList.remove('target');
      if (ev.type === 'pointercancel' || scrolling) return;
      if (!moved) drop(null);
      else if (over(ev)) drop([ev.clientX, ev.clientY]);
    };
    button.addEventListener('pointermove', move);
    button.addEventListener('pointerup', up);
    button.addEventListener('pointercancel', up);
    move(e);
  }

  /* Liegt der Zeiger über dem Element? */
  const over = (el, e) => {
    const r = el.getBoundingClientRect();
    return e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
  };

  /* ---------- Rätselmodus ----------
     Jedes Labor beschreibt seine Rätsel als Liste von Stufen und bekommt von
     WW.lab.riddles die ganze Bedienung: Knopf „🧩 Rätsel“, Stufenliste, Aufgabe,
     Tipp, „Getroffen x von y“, „⭐ Geschafft!“, „Nächstes Rätsel“, gelöste Stufen
     im Browser gemerkt. Was Aufbau und Prüfung angeht, entscheidet das Labor.

     Stufe: { id, title, task, hint, allowed: { teil: anzahl }, win?, texts?, … }
       task / hint  Aufgabe und Tipp (HTML, feste Sätze → werden vertont)
       allowed      Inventar in diesem Rätsel (fehlende Teile sind versteckt)
       win          eigener Erfolgssatz (sonst „⭐ Geschafft!“)
       texts        weitere feste Sätze dieser Stufe (z. B. Statusmeldungen)
       Alles Weitere (make, solution, check …) liest nur das Labor. */
  const WIN = '⭐ Geschafft!', ALL = '🏆 Super! Du hast <b>alle Rätsel</b> gelöst!';
  const heading = (i, def) => 'Rätsel ' + (i + 1) + ': ' + def.title;
  const taskHtml = (def, hint) => def.task + (hint ? ' <i>Tipp:</i> ' + def.hint : '');
  const score = (ok, total) => 'Getroffen: <b>' + ok + '</b> von <b>' + total + '</b>.';

  /* Alle festen Texte der Stufen als Liste für WW.speech.known(...).
     maxTotal: größte Zielzahl bei „Getroffen x von y“; notes: Zusatzsätze dazu. */
  function riddleTexts(levels, { win, maxTotal = 0, notes = [] } = {}) {
    const out = [WIN, ALL, win, ...notes];
    levels.forEach((d, i) => out.push(heading(i, d), d.task, taskHtml(d, true), d.win, ...(d.texts || [])));
    for (let total = 1; total <= maxTotal; total++) for (let ok = 0; ok < total; ok++) out.push(score(ok, total));
    return out.filter(Boolean);
  }

  /* opts:
       h, id           Bauhelfer der App; id des Labors (Speicher: wunderwelt-<id>-raetsel)
       levels          die Stufen (s. o.)
       bench, about    Werkbank (bekommt .won) und der Normaltext der Leiste (wird im Rätsel versteckt)
       refresh()       zeichnet die Leiste des Labors neu (ruft rd.refresh() auf)
       load(def, a)    baut das Rätsel auf der Werkbank auf (gesperrte Teile, Ziele …) und gibt
                       den Aufbau zurück (landet in rd.active.built); a = rd.active
       free()          stellt die freie Werkbank wieder her
       check(a)        nach jeder Änderung: { done, ok?, total?, note?, status? }
                       status = fertiger Meldungstext, sonst „Getroffen ok von total“ + note
       win             Standard-Erfolgssatz;  samples: längste Statustexte (für die Höhe der Leiste)
     Ergebnis rd: el (in die Leiste legen), modeBtn, active (null = frei), solved, hintShown,
       start(i), free(), judge(), refresh(), limit(teil), full(teil, anzahl), measure(tall),
       speak() (Teile zum Vorlesen). */
  function riddles({ h, id, levels, bench, about, refresh, load, free, check, win = WIN, samples = [] }) {
    const SAVE = 'wunderwelt-' + id + '-raetsel';
    const read = () => { try { return JSON.parse(localStorage.getItem(SAVE)) || []; } catch (e) { return []; } };
    const solved = new Set(read());
    const rd = { active: null, hintShown: false, solved };

    const rTitle = h('h2', {});
    const rText = h('p', {});
    const rStatus = h('p', { class: 'status' });
    const hintBtn = h('button', { class: 'ghost', onclick: () => { rd.hintShown = true; refresh(); } }, '💡 Tipp');
    const nextBtn = h('button', { class: 'primary', onclick: () => rd.start(rd.active.index + 1) }, 'Nächstes Rätsel ➜');
    const levelBtns = levels.map((l, i) => h('button', { class: 'ghost', title: l.title, 'aria-label': 'Rätsel ' + (i + 1) + ': ' + l.title, onclick: () => rd.start(i) }, String(i + 1)));
    const el = h('div', { class: 'riddle', hidden: true },
      h('div', { class: 'levels', role: 'group', 'aria-label': 'Rätsel wählen' }, ...levelBtns),
      h('div', { class: 'task' }, rTitle, rText, rStatus),
      h('div', { class: 'tools' }, hintBtn, nextBtn));
    const modeBtn = h('button', { class: 'ghost', onclick: () => (rd.active ? rd.free() : rd.start(Math.max(0, levels.findIndex((l) => !solved.has(l.id))))) }, '🧩 Rätsel');
    const set = (node, html) => { if (node.innerHTML !== html) node.innerHTML = html; };

    Object.assign(rd, {
      el, modeBtn,
      /* Beschriftung und Zustand der Rätselleiste; das Labor ruft es in seinem refresh() */
      refresh() {
        const a = rd.active;
        modeBtn.textContent = a ? '🔬 Frei ausprobieren' : '🧩 Rätsel';
        el.hidden = !a;
        about.hidden = !!a;
        bench.classList.toggle('won', !!a && a.won);
        if (!a) return;
        rTitle.textContent = heading(a.index, a.def);
        set(rText, taskHtml(a.def, rd.hintShown));
        hintBtn.hidden = rd.hintShown;
        levelBtns.forEach((b, i) => {
          b.classList.toggle('on', i === a.index);
          b.classList.toggle('done', solved.has(levels[i].id));
          /* Handy: Die Nummernleiste ist eine Zeile zum Wischen, die aktive Nummer soll sichtbar sein */
          if (i === a.index && b.scrollIntoView && b.offsetParent) b.scrollIntoView({ block: 'nearest', inline: 'nearest' });
        });
      },
      start(i) {
        const def = levels[i];
        if (!def) return;
        rd.active = { index: i, def, built: null, won: false, last: i === levels.length - 1 };
        rd.hintShown = false;
        nextBtn.hidden = true;
        set(rStatus, '');
        rd.refresh();
        rd.active.built = load(def, rd.active);
      },
      free() { rd.active = null; rd.hintShown = false; rd.refresh(); free(); },
      /* Prüft den Stand (das Labor ruft es nach jeder Änderung der Werkbank) */
      judge() {
        const a = rd.active;
        if (!a) return;
        const r = check(a) || {};
        a.won = !!r.done;
        let msg;
        if (a.won) {
          if (!solved.has(a.def.id)) {
            solved.add(a.def.id);
            try { localStorage.setItem(SAVE, JSON.stringify([...solved])); } catch (e) { /* ohne Speicher geht es auch */ }
          }
          msg = a.last ? ALL : a.def.win || win;
        } else {
          msg = r.status != null ? r.status : r.total ? score(r.ok, r.total) + (r.note ? ' ' + r.note : '') : r.note || '';
        }
        set(rStatus, msg);
        nextBtn.hidden = !a.won || a.last;
        bench.classList.toggle('won', a.won);
        levelBtns[a.index].classList.toggle('done', solved.has(a.def.id));
      },
      /* Inventar im Rätsel: erlaubte Anzahl eines Teils (null = frei, alles erlaubt) */
      limit: (kind) => (rd.active ? rd.active.def.allowed[kind] || 0 : null),
      full: (kind, count) => !!rd.active && count >= (rd.active.def.allowed[kind] || 0),
      /* Höhe der Leiste: ruft tall() für jeden möglichen Text auf (längster gewinnt) */
      measure(tall) {
        if (!rd.active) return;
        const keep = [rText.innerHTML, rStatus.innerHTML];
        for (const l of levels) for (const s of samples.length ? samples : ['']) { rText.innerHTML = taskHtml(l, true); rStatus.innerHTML = s; tall(); }
        [rText.innerHTML, rStatus.innerHTML] = keep;
      },
      speak: () => [rTitle.textContent, rText.textContent, rStatus.textContent],
    });
    return rd;
  }

  /* Energie sparen: Zeichenschleife einer Werkbank.
     Ruft frame(now) bei jedem Bildschirmtakt auf (die Werkbank begrenzt selbst auf 30 Bilder/s),
     pausiert aber ganz, wenn der Tab verdeckt ist oder `idleMs` lang nichts angetippt, gezogen
     oder getippt wurde. Jede Eingabe weckt die Schleife wieder. `busy()` (optional) hält sie wach,
     solange etwas läuft (Ton, Zeitraffer, bewegte Körper). Endet von selbst, wenn die Werkbank
     aus der Seite verschwindet. */
  function loop(canvas, frame, { idleMs = 45000, busy, onEnd } = {}) {
    const EVENTS = ['pointerdown', 'pointermove', 'pointerup', 'keydown', 'wheel', 'touchstart', 'input', 'change'];
    let raf = 0, lastInput = performance.now(), dead = false;
    function tick(now) {
      raf = 0;
      if (!canvas.isConnected) { stop(); return; }
      if (document.hidden) return;                       /* visibilitychange startet wieder */
      if (busy && busy()) lastInput = now;
      if (now - lastInput > idleMs) return;              /* Ruhe: Standbild, Eingabe startet wieder */
      raf = requestAnimationFrame(tick);
      frame(now);
    }
    function wake() {
      lastInput = performance.now();
      if (!raf && !dead && !document.hidden) raf = requestAnimationFrame(tick);
    }
    function stop() {
      if (dead) return;
      dead = true;
      if (onEnd) onEnd();
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
      EVENTS.forEach((e) => document.removeEventListener(e, wake, true));
      document.removeEventListener('visibilitychange', wake);
      window.removeEventListener('resize', wake);
    }
    EVENTS.forEach((e) => document.addEventListener(e, wake, { capture: true, passive: true }));
    document.addEventListener('visibilitychange', wake);
    window.addEventListener('resize', wake);
    raf = requestAnimationFrame(tick);
    return { wake, stop };
  }

  WW.lab = { ring, layout, pickUp, over, riddles, riddleTexts, loop };
})(window.WW);
