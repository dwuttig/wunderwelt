/* Wunderwelt – Bausteine für die Werkbänke (Lichtlabor, Stromlabor).
   WW.lab.ring:   Ringmenü mit den Aktionen direkt am ausgewählten Teil.
   WW.lab.pickUp: Teil aus dem Inventar ziehen, ein Bild folgt dem Finger. */
(function (WW) {
  'use strict';

  const SIZE = 62;  /* Durchmesser eines Knopfs in Punkten (Touch-Ziel) */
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
            /* Von hier aus fliegt der Knopf beim Erscheinen auf seinen Platz: aus der Mitte des Teils */
            buttons[i].style.setProperty('--fx', `${x - px}px`);
            buttons[i].style.setProperty('--fy', `${y - py}px`);
            buttons[i].style.setProperty('--i', i);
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
    const over = (ev) => {
      const r = target.getBoundingClientRect();
      return ev.clientX >= r.left && ev.clientX <= r.right && ev.clientY >= r.top && ev.clientY <= r.bottom;
    };
    const move = (ev) => {
      if (!moved && Math.hypot(ev.clientX - start[0], ev.clientY - start[1]) > 6) { moved = true; root.append(ghost); }
      ghost.style.transform = `translate(${ev.clientX - size / 2}px, ${ev.clientY - size / 2}px)`;
      target.classList.toggle('target', moved && over(ev));
    };
    const up = (ev) => {
      button.removeEventListener('pointermove', move);
      button.removeEventListener('pointerup', up);
      button.removeEventListener('pointercancel', up);
      ghost.remove();
      target.classList.remove('target');
      if (ev.type === 'pointercancel') return;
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

  WW.lab = { ring, layout, pickUp, over };
})(window.WW);
