/* Wunderwelt – Rätsel für das Hebellabor (Stufen für WW.lab.riddles, js/lab.js).
   Eine Stufe ist { id, title, task, hint, allowed, start, pivotFree?, win?, solve, check(s) }.
     allowed    Gewichte im Inventar: { w1, w2, w3, w5 } (nicht genannte sind versteckt)
     start      Aufbau: { pivot, items: [{ kind, kg?, pos, locked: true }] }
     pivotFree  das Kind darf den Drehpunkt verschieben (sonst fest)
     solve      Musterlösung: Liste von ['add', kind, pos] oder ['pivot', rast]
     check      bekommt den Zustand und liefert { done, note? }
   tools/check.js prüft jede Stufe: Musterlösung löst, der Start allein nicht. */
(function (WW) {
  'use strict';
  const L = WW.lever;
  const ok = (s) => ({ done: L.balanced(s) });

  const LEVELS = [
    {
      id: 'gleich', title: 'Gleich schwer',
      task: 'Links sitzt ein <b>2-kg-Gewicht</b> im Abstand 3. Bring die Wippe ins <b>Gleichgewicht</b>.',
      hint: 'Setze das zweite 2-kg-Gewicht auf die <b>rechte</b> Seite, im gleichen Abstand wie links.',
      allowed: { w2: 1 },
      start: { pivot: 0, items: [{ kind: 'w2', pos: -3, locked: true }] },
      win: '⭐ Geschafft! Links 2 · 3 = 6 und rechts 2 · 3 = 6. Gleiche Gewichte brauchen den gleichen Abstand.',
      solve: [['add', 'w2', 3]],
      check: ok,
    },
    {
      id: 'weit', title: 'Weit weg',
      task: 'Links liegt ein schwerer <b>Stein</b> (4 kg) im Abstand 2. Du hast nur ein <b>2-kg-Gewicht</b>.',
      hint: 'Ein leichtes Gewicht muss <b>weiter vom Drehpunkt</b> weg. Links ist 4 · 2 = 8. Rechts brauchst du auch 8: 2 · 4.',
      allowed: { w2: 1 },
      start: { pivot: 0, items: [{ kind: 'stein', kg: 4, pos: -2, locked: true }] },
      win: '⭐ Geschafft! Links 4 · 2 = 8 und rechts 2 · 4 = 8. Ein leichtes Gewicht muss weiter weg vom Drehpunkt sitzen.',
      solve: [['add', 'w2', 4]],
      check: ok,
    },
    {
      id: 'mehrere', title: 'Mehrere Gewichte',
      task: 'Links liegt ein <b>Stein</b> (6 kg) im Abstand 3. Gleiche ihn mit den Gewichten aus, die du hast.',
      hint: 'Links ist 6 · 3 = 18. Rechts brauchst du auch 18. Zum Beispiel zwei 3-kg-Gewichte im Abstand 3: 3 · 3 + 3 · 3.',
      allowed: { w3: 2, w2: 1, w1: 2 },
      start: { pivot: 0, items: [{ kind: 'stein', kg: 6, pos: -3, locked: true }] },
      win: '⭐ Geschafft! Links 6 · 3 = 18. Rechts kommt auch 18 heraus. Dafür gibt es viele Wege.',
      solve: [['add', 'w3', 3], ['add', 'w3', 3]],
      check: ok,
    },
    {
      id: 'drehpunkt', title: 'Der Drehpunkt',
      task: 'Links sitzt ein <b>1-kg-Gewicht</b> ganz außen, rechts ein <b>4-kg-Stein</b>. Verschiebe den <b>Drehpunkt</b> (das Dreieck).',
      hint: 'Tippe auf das Dreieck und schiebe es mit den Pfeilen nach <b>rechts</b>. Der schwere Stein soll näher am Drehpunkt sein.',
      allowed: {},
      pivotFree: true,
      start: { pivot: 0, items: [{ kind: 'w1', pos: -5, locked: true }, { kind: 'stein', kg: 4, pos: 5, locked: true }] },
      win: '⭐ Geschafft! Links 1 · 8 = 8 und rechts 4 · 2 = 8. Je schwerer die Seite, desto näher am Drehpunkt.',
      solve: [['pivot', 3]],
      check: ok,
    },
    {
      id: 'stein', title: 'Der schwere Stein',
      task: 'Links liegt ein riesiger <b>Stein</b> (12 kg) im Abstand 2. Halte ihn mit den kleinen Gewichten im Gleichgewicht.',
      hint: 'Links ist 12 · 2 = 24. Setze zwei 3-kg-Gewichte weit nach rechts: 3 · 4 + 3 · 4 = 24. Oder schiebe den Drehpunkt.',
      allowed: { w3: 2, w2: 1, w1: 2 },
      pivotFree: true,
      start: { pivot: 0, items: [{ kind: 'stein', kg: 12, pos: -2, locked: true }] },
      win: '⭐ Geschafft! Der schwere Stein wird von kleinen Gewichten gehalten. Das ist die Kraft des Hebels.',
      solve: [['add', 'w3', 4], ['add', 'w3', 4]],
      check: (s) => ({ done: L.balanced(s) && L.placed(s).length > 0 }),
    },
  ];

  L.LEVELS = LEVELS;
})(window.WW);
