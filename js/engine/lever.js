/* Wunderwelt – Rechnung für das Hebellabor (Physik › Kräfte).
   Eine Wippe hat Rasten von −6 bis +6 (0 = Mitte). Zustand: { pivot, items }.
   pivot = Rast des Drehpunkts, item = { kind, kg, pos, locked? } (pos = Rast des Gewichts).
   Hebelgesetz: Drehwirkung = Gewicht · Abstand zum Drehpunkt. Ist die Summe links gleich der Summe
   rechts, ist die Wippe im Gleichgewicht. */
(function (WW) {
  'use strict';

  const R = 6, MAX_PIVOT = 4, MAX_STACK = 3, MAX_ITEMS = 14;
  const KINDS = {
    w1: { kg: 1, name: '1-kg-Gewicht', color: '#7ccc5c', edge: '#e8ffc8' },
    w2: { kg: 2, name: '2-kg-Gewicht', color: '#58b8e0', edge: '#dcf6ff' },
    w3: { kg: 3, name: '3-kg-Gewicht', color: '#ffb04e', edge: '#fff0c8' },
    w5: { kg: 5, name: '5-kg-Gewicht', color: '#f0766a', edge: '#ffd0c0' },
    stein: { kg: 0, name: 'Stein', color: '#9aa3b4', edge: '#e4e9f2' },
  };
  const ORDER = ['w1', 'w2', 'w3', 'w5'];

  const newState = (start) => ({
    pivot: start && start.pivot ? start.pivot : 0,
    items: start && start.items ? start.items.map((i) => ({ kind: i.kind, kg: i.kg || KINDS[i.kind].kg, pos: i.pos, locked: !!i.locked })) : [],
  });

  /* Drehwirkung der linken und der rechten Seite um den Drehpunkt */
  function sides(s) {
    let left = 0, right = 0;
    for (const it of s.items) {
      const d = it.pos - s.pivot;
      if (d < 0) left += it.kg * -d; else right += it.kg * d;
    }
    return { left, right };
  }
  const torque = (s) => { const x = sides(s); return x.right - x.left; };  /* > 0: rechts geht nach unten */
  const balanced = (s) => s.items.length > 0 && torque(s) === 0;
  const placed = (s) => s.items.filter((i) => !i.locked);
  const count = (s, kind) => placed(s).filter((i) => i.kind === kind).length;
  /* Kippwinkel im Bogenmaß (rechts unten = positiv) */
  const angle = (s) => { const t = torque(s); return t === 0 ? 0 : Math.sign(t) * Math.min(0.26, 0.07 + Math.abs(t) * 0.012); };

  const stackAt = (s, pos) => s.items.filter((i) => i.pos === pos).length;
  const canAdd = (s, pos) => pos >= -R && pos <= R && stackAt(s, pos) < MAX_STACK && s.items.length < MAX_ITEMS;
  function add(s, kind, pos) {
    if (!canAdd(s, pos)) return false;
    s.items.push({ kind, kg: KINDS[kind].kg, pos, locked: false });
    return true;
  }
  function remove(s, i) { if (!s.items[i] || s.items[i].locked) return false; s.items.splice(i, 1); return true; }
  function move(s, i, dir) {
    const it = s.items[i];
    if (!it || it.locked) return false;
    const to = it.pos + dir;
    if (to < -R || to > R || stackAt(s, to) >= MAX_STACK) return false;
    it.pos = to; return true;
  }
  function movePivot(s, dir) {
    const to = s.pivot + dir;
    if (Math.abs(to) > MAX_PIVOT) return false;
    s.pivot = to; return true;
  }

  const MSG = {
    leer: 'Die Wippe ist leer. Zieh Gewichte auf die Wippe.',
    gleich: 'Die Wippe ist im <b>Gleichgewicht</b>. Links und rechts drehen gleich stark.',
    links: 'Die <b>linke</b> Seite drückt stärker. Sie geht nach unten.',
    rechts: 'Die <b>rechte</b> Seite drückt stärker. Sie geht nach unten.',
    voll: 'Hier ist kein Platz mehr. Es passen höchstens drei Gewichte übereinander.',
    daneben: 'Lass das Gewicht über der Wippe los!',
    rand: 'Weiter geht es nicht. Das ist das Ende.',
    fest: 'Dieses Teil ist fest. Du kannst es nicht verschieben.',
  };
  function status(s) {
    if (!s.items.length) return MSG.leer;
    const t = torque(s);
    return t === 0 ? MSG.gleich : t < 0 ? MSG.links : MSG.rechts;
  }

  WW.lever = { R, MAX_PIVOT, MAX_STACK, KINDS, ORDER, newState, sides, torque, balanced, placed, count, angle, canAdd, add, remove, move, movePivot, MSG, status };
})(window.WW);
