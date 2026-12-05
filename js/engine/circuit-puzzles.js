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
  /* Kreis aus Schritten [Teil, Eingang]: Anschluss „Eingang“ liegt am Vorgänger, der andere geht weiter; der letzte Schritt schließt zum Minuspol des ersten (Batterie). */
  const loop = (steps) => steps.map(([p, e = 0], i) => { const [q, qe = 0] = steps[(i + 1) % steps.length]; return wire(p, 1 - e, q, qe); });
  const parts = (info, kind) => info.parts.filter((p) => p.kind === kind);
  const full = (info, kind) => parts(info, kind).every((p) => (info.res.live.get(p) || 0) >= 1);
  const on = (info, kind) => parts(info, kind).some((p) => (info.res.live.get(p) || 0) > 0);
  const pole = (info) => { const m = parts(info, 'spule')[0]; return m ? info.res.poles.get(m) : undefined; };
  const lit = (info) => info.parts.some((p) => p.kind === 'lampe' && info.res.live.get(p) > 0);


  const NOTE = {
    schalter: 'Die Lampe leuchtet schon, aber der <b>Schalter</b> ist noch nicht im Kreis. Nimm ihn mit in den Weg!',
    leiter: 'Die Lampe leuchtet, aber der Strom soll <b>durch die Büroklammer</b> laufen.',
    kette: 'Die Lampe leuchtet, aber der Strom soll durch <b>beide Metallteile</b> laufen: Büroklammer und Münze.',
    hellschalter: 'Die Lampe leuchtet hell, aber der <b>Schalter</b> ist nicht im Kreis. Nimm ihn mit in den Weg!',
    und: 'Die Lampe leuchtet, aber <b>beide Schalter</b> sollen im Kreis liegen. Nimm den anderen auch mit!',
    magnetschalter: 'Der Magnet ist an, aber der <b>Schalter</b> liegt nicht im Kreis. Nimm ihn mit in den Weg!',
  };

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
      texts: [NOTE.schalter],
      allowed: {},
      make: (W, H) => {
        const bat = part('batterie', W * 0.22, H * 0.7), sw = part('schalter', W * 0.5, H * 0.3), lamp = part('lampe', W * 0.78, H * 0.7);
        return { parts: [bat, sw, lamp], wires: [], solve: () => { sw.on = true; return { parts: [], wires: [wire(bat, 1, sw, 0), wire(sw, 1, lamp, 0), wire(lamp, 1, bat, 0)] }; } };
      },
      check: (info) => {
        const done = lit(info) && inLoop(info.main, 'schalter');
        return { done, note: lit(info) && !done ? NOTE.schalter : undefined };
      },
    },
    {
      id: 'ventilator', title: 'Der Ventilator',
      task: 'Hier liegt ein <b>Ventilator</b> neben der Batterie. Bau einen Kreis, sodass er sich <b>dreht</b>.',
      hint: 'Auch der Ventilator braucht einen <b>Kreis</b>: ein Kabel vom <b>Pluspol</b> (+) zu ihm und ein zweites von ihm zurück zum <b>Minuspol</b> (−).',
      win: '⭐ Geschafft! Strom kann auch etwas <b>bewegen</b>: Der Ventilator dreht sich und macht Wind.',
      allowed: {},
      make: (W, H) => {
        const bat = part('batterie', W * 0.3, H * 0.7), fan = part('ventilator', W * 0.7, H * 0.3);
        return { parts: [bat, fan], wires: [], solve: () => ({ parts: [], wires: loop([[bat], [fan]]) }) };
      },
      check: (info) => ({ done: on(info, 'ventilator') }),
    },
    {
      id: 'leiter', title: 'Leiter oder Nichtleiter',
      task: 'Im Kreis fehlt noch ein Stück zwischen Lampe und Minuspol. Schließe die Lücke mit einem Teil, das den Strom <b>durchlässt</b>. Du hast eine <b>Büroklammer</b> und einen <b>Radiergummi</b>.',
      hint: 'Metall ist ein <b>Leiter</b>, Gummi ein <b>Nichtleiter</b>. Probier beide aus: Setz ein Teil in die Lücke und verbinde es mit Kabeln.',
      win: '⭐ Geschafft! Metall ist ein <b>Leiter</b>: Der Strom kommt durch.',
      texts: [NOTE.leiter],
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
        return { done, note: lit(info) && !done ? NOTE.leiter : undefined };
      },
    },
    {
      id: 'kette', title: 'Die Metallkette',
      task: 'Die Lampe soll leuchten. Der Strom soll durch <b>alle Teile aus Metall</b> laufen. Du hast vier Teile. Welche sind aus Metall?',
      hint: '<b>Metall</b> leitet den Strom, <b>Gummi</b> und <b>Holz</b> nicht. Häng die zwei Metallteile <b>hintereinander</b> in die Lücke: Lampe, Metall, Metall, Batterie.',
      win: '⭐ Geschafft! Büroklammer und Münze sind aus <b>Metall</b>. Metall ist ein <b>Leiter</b>, Gummi und Holz sind <b>Nichtleiter</b>.',
      texts: [NOTE.kette],
      allowed: { klammer: 1, muenze: 1, gummi: 1, holz: 1 },
      make: (W, H) => {
        const bat = part('batterie', W * 0.2, H * 0.74), lamp = part('lampe', W * 0.8, H * 0.74);
        return {
          parts: [bat, lamp], wires: [wire(bat, 1, lamp, 0)],
          solve: () => {
            const k = part('klammer', W * 0.62, H * 0.26), m = part('muenze', W * 0.36, H * 0.26);
            return { parts: [k, m], wires: [wire(lamp, 1, k, 1), wire(k, 0, m, 1), wire(m, 0, bat, 0)] };
          },
        };
      },
      check: (info) => {
        const done = lit(info) && inLoop(info.main, 'klammer') && inLoop(info.main, 'muenze');
        return { done, note: lit(info) && !done ? NOTE.kette : undefined };
      },
    },
    {
      id: 'hell', title: 'Heller leuchten',
      task: 'Bau einen Kreis, in dem die Lampe <b>besonders hell</b> leuchtet. Dafür darfst du eine zweite Batterie benutzen.',
      hint: 'Setz die Batterien <b>hintereinander</b>: Der <b>Pluspol</b> der einen zeigt zum <b>Minuspol</b> der anderen. Schieben sie gegeneinander, schließ eine <b>andersherum</b> an.',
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
    {
      id: 'hellschalter', title: 'Hell mit Schalter',
      task: 'Die Lampe soll <b>besonders hell</b> leuchten, und du willst sie mit dem <b>Schalter</b> ein- und ausschalten. Du darfst eine zweite Batterie benutzen.',
      hint: 'Setz Batterie, Schalter, Lampe und die zweite Batterie <b>hintereinander</b> in einen Kreis. Plus einer Batterie geht immer zum Minus der nächsten. Dann schalte an.',
      win: '⭐ Geschafft! Der Schalter macht den Weg auf und zu, und zwei Batterien machen die Lampe heller.',
      texts: [NOTE.hellschalter],
      allowed: { batterie: 1 },
      make: (W, H) => {
        const bat = part('batterie', W * 0.2, H * 0.72), sw = part('schalter', W * 0.5, H * 0.28), lamp = part('lampe', W * 0.8, H * 0.72);
        return {
          parts: [bat, sw, lamp], wires: [],
          solve: () => { sw.on = true; const b = part('batterie', W * 0.5, H * 0.72); return { parts: [b], wires: loop([[bat], [sw], [lamp], [b]]) }; },
        };
      },
      check: (info) => {
        const m = info.main, bright = !!m && m.state === 'fliesst' && m.brightness > 1, done = bright && inLoop(m, 'schalter');
        return { done, note: bright && !done ? NOTE.hellschalter : undefined };
      },
    },
    {
      id: 'zweilampen', title: 'Zwei Lampen',
      task: 'Zwei Lampen hängen schon an der Batterie. Sie teilen sich den Strom und leuchten <b>schwach</b>. Mach <b>beide</b> mit einer zweiten Batterie wieder <b>voll hell</b>.',
      hint: 'Jede Lampe braucht <b>eine Batterie</b> für volle Helligkeit. Hol die zweite Batterie und häng sie <b>in den Kreis</b>, zwischen die zweite Lampe und die erste Batterie.',
      win: '⭐ Geschafft! Zwei Lampen teilen sich den Strom. Mit <b>zwei Batterien</b> leuchten beide wieder hell.',
      allowed: { batterie: 1 },
      make: (W, H) => {
        const bat = part('batterie', W * 0.18, H * 0.72), a = part('lampe', W * 0.4, H * 0.28), b = part('lampe', W * 0.78, H * 0.28);
        return {
          parts: [bat, a, b], wires: [wire(bat, 1, a, 0), wire(a, 1, b, 0)],
          solve: () => { const c = part('batterie', W * 0.55, H * 0.74); return { parts: [c], wires: [wire(b, 1, c, 0), wire(c, 1, bat, 0)] }; },
        };
      },
      check: (info) => ({ done: parts(info, 'lampe').length >= 2 && full(info, 'lampe') }),
    },
    {
      id: 'lampeventilator', title: 'Lampe und Ventilator',
      task: 'Lampe <b>und</b> Ventilator sollen zusammen mit <b>voller Kraft</b> laufen. Verbinde alles selbst. Du darfst eine zweite Batterie benutzen.',
      hint: 'Bau <b>einen</b> Kreis: Batterie, Lampe, Ventilator, zweite Batterie, dann zurück. Zwei Verbraucher teilen sich den Strom, darum braucht jeder <b>eine Batterie</b>.',
      win: '⭐ Geschafft! Lampe und Ventilator teilen sich den Strom. Zwei Batterien reichen für beide.',
      allowed: { batterie: 1 },
      make: (W, H) => {
        const bat = part('batterie', W * 0.2, H * 0.72), lamp = part('lampe', W * 0.5, H * 0.28), fan = part('ventilator', W * 0.8, H * 0.72);
        return {
          parts: [bat, lamp, fan], wires: [],
          solve: () => { const c = part('batterie', W * 0.5, H * 0.74); return { parts: [c], wires: loop([[bat], [lamp], [fan], [c]]) }; },
        };
      },
      check: (info) => ({ done: on(info, 'lampe') && on(info, 'ventilator') && full(info, 'lampe') && full(info, 'ventilator') }),
    },
    {
      id: 'magnet', title: 'Der Elektromagnet',
      task: 'Ein Eisennagel mit Drahtspule wird zum <b>Magneten</b>, wenn Strom fließt. Verbinde ihn mit der Batterie, sodass er ein <b>Magnet</b> wird.',
      hint: 'Bau einen Kreis wie bei der Lampe: Kabel vom <b>Pluspol</b> (+) zum Elektromagneten und von ihm zurück zum <b>Minuspol</b> (−). Dann leuchten seine <b>Pole</b>.',
      win: '⭐ Geschafft! Strom macht den Nagel zum <b>Elektromagneten</b>. Ohne Strom ist er kein Magnet mehr.',
      allowed: {},
      make: (W, H) => {
        const bat = part('batterie', W * 0.3, H * 0.7), coil = part('spule', W * 0.7, H * 0.3);
        return { parts: [bat, coil], wires: [], solve: () => ({ parts: [], wires: loop([[bat], [coil]]) }) };
      },
      check: (info) => ({ done: on(info, 'spule') }),
    },
    {
      id: 'pole', title: 'Nordpol links',
      task: 'Der Elektromagnet hat zwei Pole: <b>Nordpol (N)</b> und <b>Südpol (S)</b>. Schließ ihn so an, dass der <b>Nordpol links</b> liegt.',
      hint: 'Probier es aus: Verbinde den Magneten mit der Batterie und schau, wo das <b>N</b> leuchtet. Ist es rechts? Dann <b>tausch die beiden Kabel</b> am Magneten.',
      win: '⭐ Geschafft! Wenn der Strom andersherum fließt, tauschen Nordpol und Südpol die <b>Plätze</b>.',
      allowed: {},
      make: (W, H) => {
        const bat = part('batterie', W * 0.3, H * 0.7), coil = part('spule', W * 0.7, H * 0.3);
        return { parts: [bat, coil], wires: [], solve: () => ({ parts: [], wires: loop([[bat], [coil, 1]]) }) };
      },
      check: (info) => ({ done: pole(info) === -1 }),
    },
    {
      id: 'zweischalter', title: 'Zwei Schalter',
      task: 'Die Lampe soll nur leuchten, wenn <b>beide Schalter</b> an sind. Bau <b>beide</b> in den Kreis und schalte beide an.',
      hint: 'Setz die beiden Schalter <b>hintereinander</b> in den Kreis, wie zwei Tore auf einem Weg. Ist ein Schalter aus, ist der Weg <b>zu</b>.',
      win: '⭐ Geschafft! Hintereinander geschaltet fließt der Strom nur, wenn <b>beide</b> Schalter an sind.',
      texts: [NOTE.und],
      allowed: {},
      make: (W, H) => {
        const bat = part('batterie', W * 0.15, H * 0.72), s1 = part('schalter', W * 0.35, H * 0.28), s2 = part('schalter', W * 0.65, H * 0.28), lamp = part('lampe', W * 0.85, H * 0.72);
        return { parts: [bat, s1, s2, lamp], wires: [], solve: () => { s1.on = true; s2.on = true; return { parts: [], wires: loop([[bat], [s1], [s2], [lamp]]) }; } };
      },
      check: (info) => {
        const both = inLoop(info.main, 'schalter') && info.main.path.filter((s) => s.part.kind === 'schalter').length === 2, done = lit(info) && both;
        return { done, note: lit(info) && !done ? NOTE.und : undefined };
      },
    },
    {
      id: 'magnetschalter', title: 'Magnet zum Ausschalten',
      task: 'Bau einen Elektromagneten, den du mit dem <b>Schalter</b> an- und ausschalten kannst. Sein <b>Nordpol</b> soll <b>links</b> liegen. Schalte ihn an.',
      hint: 'Der Schalter gehört <b>in den Kreis</b>. Liegt das <b>N</b> rechts, dann <b>tausch die beiden Kabel</b> am Magneten.',
      win: '⭐ Geschafft! Du schaltest den Magneten mit dem Schalter an und aus.',
      texts: [NOTE.magnetschalter],
      allowed: {},
      make: (W, H) => {
        const bat = part('batterie', W * 0.2, H * 0.72), sw = part('schalter', W * 0.5, H * 0.28), coil = part('spule', W * 0.8, H * 0.72);
        return { parts: [bat, sw, coil], wires: [], solve: () => { sw.on = true; return { parts: [], wires: loop([[bat], [sw], [coil, 1]]) }; } };
      },
      check: (info) => {
        const magnet = pole(info) === -1, done = magnet && inLoop(info.main, 'schalter');
        return { done, note: magnet && !done ? NOTE.magnetschalter : undefined };
      },
    },
    {
      id: 'drei', title: 'Drei Verbraucher',
      task: 'Lampe, Ventilator und Elektromagnet sollen <b>zusammen</b> mit <b>voller Kraft</b> laufen. Du darfst <b>zwei</b> Batterien dazunehmen.',
      hint: 'Drei Teile teilen sich den Strom. Jedes braucht <b>eine Batterie</b>. Setz alle drei Batterien und alle drei Teile <b>abwechselnd hintereinander</b> in einen Kreis.',
      win: '⭐ Geschafft! Drei Teile, drei Batterien: So bekommt jedes Teil genug Strom.',
      allowed: { batterie: 2 },
      make: (W, H) => {
        const bat = part('batterie', W * 0.15, H * 0.74), lamp = part('lampe', W * 0.2, H * 0.28), fan = part('ventilator', W * 0.5, H * 0.28), coil = part('spule', W * 0.8, H * 0.28);
        return {
          parts: [bat, lamp, fan, coil], wires: [],
          solve: () => {
            const b1 = part('batterie', W * 0.45, H * 0.74), b2 = part('batterie', W * 0.75, H * 0.74);
            return { parts: [b1, b2], wires: loop([[bat], [lamp], [fan], [coil], [b1], [b2]]) };
          },
        };
      },
      check: (info) => ({ done: ['lampe', 'ventilator', 'spule'].every((k) => on(info, k) && full(info, k)) }),
    },
    {
      id: 'alles', title: 'Das große Kraftwerk',
      task: 'Das Meisterstück: Lampe, Ventilator und Elektromagnet laufen <b>zusammen</b> mit <b>voller Kraft</b>. Der <b>Schalter</b> ist im Kreis und <b>an</b>, und der <b>Nordpol</b> liegt <b>links</b>. Du darfst zwei Batterien dazunehmen.',
      hint: 'Brauchst du Hilfe? Ein Kreis mit <b>allen</b> Teilen und <b>drei Batterien</b>. Liegt das <b>N</b> rechts, tausch die Kabel am Magneten. Schalte zuletzt den Schalter an.',
      win: '⭐ Meisterstück! Du hast Schalter, Lampe, Ventilator und Elektromagnet mit drei Batterien zum Laufen gebracht.',
      allowed: { batterie: 2 },
      make: (W, H) => {
        const bat = part('batterie', W * 0.2, H * 0.74), sw = part('schalter', W * 0.14, H * 0.28), lamp = part('lampe', W * 0.38, H * 0.28), fan = part('ventilator', W * 0.62, H * 0.28), coil = part('spule', W * 0.86, H * 0.28);
        return {
          parts: [bat, sw, lamp, fan, coil], wires: [],
          solve: () => {
            sw.on = true;
            const b1 = part('batterie', W * 0.5, H * 0.74), b2 = part('batterie', W * 0.8, H * 0.74);
            return { parts: [b1, b2], wires: loop([[bat], [sw], [lamp], [fan], [coil, 1], [b1], [b2]]) };
          },
        };
      },
      check: (info) => ({ done: ['lampe', 'ventilator', 'spule'].every((k) => on(info, k) && full(info, k)) && pole(info) === -1 && inLoop(info.main, 'schalter') }),
    },
  ];

  WW.circuit.LEVELS = LEVELS;
})(window.WW);
