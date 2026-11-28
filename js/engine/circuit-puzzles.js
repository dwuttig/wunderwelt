/* Wunderwelt – Rätsel für das Stromlabor (Stufen für WW.lab.riddles, js/lab.js).
   Eine Stufe ist { id, title, task, hint, allowed, win?, texts?, make(W, H), check(info) }.
   make(W, H) baut den festen Aufbau für eine Werkbank W × H und liefert
     parts   feste Teile (werden vom Labor mit locked: true angelegt),
     wires   feste Kabel { a: [Teil, Nr], b: [Teil, Nr] },
     solve() legt eine Musterlösung an (neue Teile + Kabel; darf feste Teile umschalten).
   check({ parts, res, main }) bekommt alle Teile, das Ergebnis von circuit.analyze und den
   wichtigsten Kreis; es liefert { done, note? } (note = Hinweis dieser Stufe statt der
   üblichen Meldung, alle Hinweise stehen in texts). allowed: Teile im Inventar je Stufe;
   Kabel gibt es immer. tools/check.js prüft jede Stufe: Musterlösung löst, leeres Brett nicht. */
(function (WW) {
  'use strict';

  const part = (kind, x, y, extra) => ({ kind, x, y, rot: 0, on: false, ...extra });
  const wire = (a, ai, b, bi) => ({ a: [a, ai], b: [b, bi] });
  const inLoop = (m, kind) => !!m && m.state === 'fliesst' && m.path.some((s) => s.part.kind === kind);
  const lit = (info) => info.parts.some((p) => p.kind === 'lampe' && info.res.live.get(p) > 0);

  const LEVELS = [
    {
      id: 'kreis', title: 'Die Lampe leuchtet',
      task: 'Batterie und Lampe liegen schon auf dem Brett. Verbinde sie mit <b>Kabeln</b>, sodass die <b>Lampe leuchtet</b>.',
      hint: 'Der Strom braucht einen <b>Kreis</b>. Zieh ein Kabel vom <b>Pluspol</b> (+) der Batterie zur Lampe und ein zweites von der Lampe zurück zum <b>Minuspol</b> (−).',
      allowed: {},
      make: (W, H) => {
        const bat = part('batterie', W * 0.3, H * 0.68), lamp = part('lampe', W * 0.7, H * 0.32);
        return { parts: [bat, lamp], wires: [], solve: () => ({ parts: [], wires: [wire(bat, 1, lamp, 0), wire(lamp, 1, bat, 0)] }) };
      },
      check: (info) => ({ done: lit(info) }),
    },
    {
      id: 'schalter', title: 'Der Schalter',
      task: 'Diesmal ist ein <b>Schalter</b> dabei. Bau einen Kreis aus Batterie, Schalter und Lampe, und schalte die Lampe <b>an</b>.',
      hint: 'Der Schalter gehört <b>in den Kreis</b>, wie ein Tor im Weg des Stroms. Verbinde Batterie, Schalter und Lampe nacheinander. Dann tippe den Schalter an.',
      texts: ['Die Lampe leuchtet schon, aber der <b>Schalter</b> ist noch nicht im Kreis. Nimm ihn mit in den Weg!'],
      allowed: {},
      make: (W, H) => {
        const bat = part('batterie', W * 0.22, H * 0.7), sw = part('schalter', W * 0.5, H * 0.3), lamp = part('lampe', W * 0.78, H * 0.7);
        return { parts: [bat, sw, lamp], wires: [], solve: () => { sw.on = true; return { parts: [], wires: [wire(bat, 1, sw, 0), wire(sw, 1, lamp, 0), wire(lamp, 1, bat, 0)] }; } };
      },
      check: (info) => {
        const done = lit(info) && inLoop(info.main, 'schalter');
        return { done, note: lit(info) && !done ? LEVELS[1].texts[0] : undefined };
      },
    },
    {
      id: 'leiter', title: 'Leiter oder Nichtleiter',
      task: 'Im Kreis fehlt noch ein Stück zwischen Lampe und Minuspol. Schließe die Lücke mit einem Teil, das den Strom <b>durchlässt</b>. Du hast eine <b>Büroklammer</b> und einen <b>Radiergummi</b>.',
      hint: 'Metall ist ein <b>Leiter</b>, Gummi ein <b>Nichtleiter</b>. Probier beide aus: Setz ein Teil in die Lücke und verbinde es mit Kabeln.',
      win: '⭐ Geschafft! Metall ist ein <b>Leiter</b>: Der Strom kommt durch.',
      texts: ['Die Lampe leuchtet, aber der Strom soll <b>durch die Büroklammer</b> laufen.'],
      allowed: { klammer: 1, gummi: 1 },
      make: (W, H) => {
        const bat = part('batterie', W * 0.25, H * 0.72), lamp = part('lampe', W * 0.75, H * 0.72);
        return {
          parts: [bat, lamp], wires: [wire(bat, 1, lamp, 0)],
          solve: () => { const k = part('klammer', W * 0.5, H * 0.28); return { parts: [k], wires: [wire(lamp, 1, k, 1), wire(k, 0, bat, 0)] }; },
        };
      },
      check: (info) => {
        const done = lit(info) && inLoop(info.main, 'klammer');
        return { done, note: lit(info) && !done ? LEVELS[2].texts[0] : undefined };
      },
    },
    {
      id: 'hell', title: 'Heller leuchten',
      task: 'Bau einen Kreis, in dem die Lampe <b>besonders hell</b> leuchtet. Dafür darfst du eine zweite Batterie benutzen.',
      hint: 'Setz die Batterien <b>hintereinander</b>: Der <b>Pluspol</b> der einen zeigt zum <b>Minuspol</b> der anderen. Schieben sie gegeneinander, dreh eine um.',
      win: '⭐ Geschafft! Zwei Batterien schieben stärker, darum leuchtet die Lampe heller.',
      allowed: { batterie: 1 },
      make: (W, H) => {
        const bat = part('batterie', W * 0.25, H * 0.72), lamp = part('lampe', W * 0.75, H * 0.72);
        return {
          parts: [bat, lamp], wires: [],
          solve: () => { const b = part('batterie', W * 0.5, H * 0.28); return { parts: [b], wires: [wire(bat, 1, lamp, 0), wire(lamp, 1, b, 0), wire(b, 1, bat, 0)] }; },
        };
      },
      check: (info) => ({ done: !!info.main && info.main.state === 'fliesst' && info.main.brightness > 1 }),
    },
  ];

  WW.circuit.LEVELS = LEVELS;
})(window.WW);
