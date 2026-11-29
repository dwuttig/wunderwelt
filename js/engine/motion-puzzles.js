/* Wunderwelt – Rätsel für das Schwerkraftlabor (Stufen für WW.lab.riddles, js/lab.js).
   Eine Stufe ist { id, title, task, hint, allowed, win?, texts, show?, setup, solve(b), check(b) }.
   setup   Anfang des Rätsels: { planet, angle, surface, length } (Rampe und Pendel gibt es immer)
   solve   legt eine Musterlösung auf die Werkbank b (b = WW.motion.newBench: world, items, pend, ob)
   check   liefert { done, status }; status ist einer der festen Sätze (S), damit alles vertont ist
   show    Schild auf der Werkbank: 'tempo' (höchstes Tempo auf der Rampe), 'periode', 'fallzeit'
   Die Rechnung steckt in js/engine/motion.js; tools/check.js löst jede Stufe mit der Musterlösung. */
(function (WW) {
  'use strict';
  const M = WW.motion;

  /* Feste Statussätze (alle werden vorgelesen) */
  const S = {
    pendelRuhe: 'Das Pendel hängt still. Zieh die Kugel zur Seite und lass sie los.',
    pendelWarten: 'Es schwingt! Warte noch einen Moment, dann ist die Schwingzeit gemessen.',
    pendelLangsam: 'Das dauert noch zu lange. Probier etwas anderes!',
    pendelErde: 'Auf der Erde klappt das nicht. Wo ist die Schwerkraft kleiner?',
    klotzFehlt: 'Zieh den Klotz aus dem Inventar auf die Rampe.',
    klotzRutscht: 'Der Klotz rutscht noch.',
    klotzBoden: 'Der Klotz liegt am Boden. Er soll auf der Rampe liegen.',
    klotzLiegt: 'Er liegt auf der Rampe. Bleibt er auch liegen?',
    kugelFehlt: 'Zieh die Stahlkugel auf die Rampe, dann rollt sie los.',
    kugelLangsam: 'Noch nicht schnell genug. Probier es noch einmal!',
    federStart: 'Zieh die Feder und die Stahlkugel nach oben und lass sie los.',
    federErde: 'Die Feder braucht viel länger. Die Luft bremst sie!',
    federUngleich: 'Sie sind nicht gleichzeitig unten angekommen. Probier es noch einmal aus gleicher Höhe.',
  };

  const stillHanging = (p) => !p.period && Math.abs(p.phi) < 0.02 && Math.abs(p.w) < 0.02;
  const one = (b, kind) => b.items.find((o) => o.kind === kind);
  const add = (b, kind, x, y) => { const o = M.newThing(kind, x, y); b.items.push(o); return o; };
  const onRamp = (b, kind, s) => { const o = M.newThing(kind, 0, 0); M.placeOnRamp(b.world, o, s); b.items.push(o); return o; };
  /* Zwei Dinge in gleicher Höhe über dem Boden, jedes vor der Rampe */
  const hover = (b, kinds) => kinds.forEach((k, i) => add(b, k, b.world.ramp.foot[0] + 60 + i * 90, b.world.floorY - 280));

  const LEVELS = [
    {
      id: 'schwingen', title: 'Das Pendel schwingt',
      task: 'Zieh die <b>Pendelkugel</b> zur Seite und lass sie los. Das Pendel soll <b>schwingen</b>, bis seine Schwingzeit gemessen ist.',
      hint: 'Greif die gelbe Kugel am Faden, zieh sie nach links oder rechts und lass sie einfach los. Warte ein bisschen: Die Zeit erscheint neben dem Pendel.',
      win: '⭐ Geschafft! So lange dauert eine Schwingung hin und zurück.',
      allowed: {}, show: 'periode', setup: {},
      texts: [S.pendelRuhe, S.pendelWarten],
      solve: (b) => { b.pend.phi = 0.5; },
      secs: 12,
      check: (b) => ({ done: b.pend.period > 0, status: stillHanging(b.pend) ? S.pendelRuhe : S.pendelWarten }),
    },
    {
      id: 'liegen', title: 'Bleib liegen!',
      task: 'Die Rampe ist glatt wie <b>Eis</b>. Leg den <b>Klotz</b> auf die Rampe. Er soll dort <b>liegen bleiben</b>, ohne zu rutschen.',
      hint: 'Was einen Klotz festhält, ist die <b>Reibung</b>. Tippe die Rampe an: Dort kannst du die Oberfläche ändern oder sie flacher stellen.',
      win: '⭐ Geschafft! Die <b>Reibung</b> hält den Klotz fest.',
      allowed: { klotz: 1 }, setup: { angle: 30, surface: 'eis' },
      texts: [S.klotzFehlt, S.klotzRutscht, S.klotzBoden, S.klotzLiegt],
      solve: (b) => { b.world.ramp.surface = 'gummi'; onRamp(b, 'klotz', 60); },
      secs: 4,
      check: (b) => {
        const o = one(b, 'klotz');
        if (!o) return { done: false, status: S.klotzFehlt };
        if (b.ob.rest >= 1.5) return { done: true };
        if (o.contact === 'rampe' && o.still) return { done: false, status: S.klotzLiegt };
        return { done: false, status: o.contact === 'boden' ? S.klotzBoden : S.klotzRutscht };
      },
    },
    {
      id: 'tempo', title: 'Die schnelle Rampe',
      task: 'Lass die <b>Stahlkugel</b> auf der Rampe rollen. Sie soll <b>schneller als 4 Meter pro Sekunde</b> werden. Dein bestes Tempo steht auf dem Schild.',
      hint: 'Je <b>steiler</b> die Rampe, desto schneller rollt die Kugel. Tippe die Rampe an und stell sie steiler.',
      win: '⭐ Geschafft! Auf einer steilen Rampe zieht die Schwerkraft die Kugel stärker nach unten.',
      allowed: { stahl: 1 }, show: 'tempo', setup: { angle: 15, surface: 'holz' },
      texts: [S.kugelFehlt, S.kugelLangsam],
      solve: (b) => { b.world.ramp.angle = 40; onRamp(b, 'stahl', 40); },
      secs: 3,
      check: (b) => ({ done: b.ob.rampMax > 4 * M.PX, status: b.ob.rampMax > 0 ? S.kugelLangsam : S.kugelFehlt }),
    },
    {
      id: 'schnell', title: 'Der schnelle Schwinger',
      task: 'Das Pendel soll <b>schneller</b> schwingen: Eine Schwingung soll <b>weniger als 3 Sekunden</b> dauern. Die Zeit erscheint neben dem Pendel.',
      hint: 'Die Schwingzeit hängt von der <b>Länge</b> des Fadens ab. Tippe die Pendelkugel an und wähle einen anderen Faden. Zieh sie dann zur Seite und lass sie los.',
      win: '⭐ Geschafft! Ein <b>kurzes</b> Pendel schwingt schneller als ein langes.',
      allowed: {}, show: 'periode', setup: {},
      texts: [S.pendelRuhe, S.pendelWarten, S.pendelLangsam],
      solve: (b) => { b.pend.len = M.LENGTHS.kurz; b.pend.phi = 0.5; },
      secs: 12,
      check: (b) => {
        const p = b.pend.period;
        if (p > 0 && p < 3) return { done: true };
        return { done: false, status: p >= 3 ? S.pendelLangsam : stillHanging(b.pend) ? S.pendelRuhe : S.pendelWarten };
      },
    },
    {
      id: 'mond', title: 'Das Pendel auf dem Mond',
      task: 'Auf dem <b>Mond</b> ist vieles anders. Bring dort das Pendel zum Schwingen, und zwar so langsam, dass eine Schwingung <b>länger als 5 Sekunden</b> dauert.',
      hint: 'Auf dem Mond ist die <b>Schwerkraft</b> viel kleiner. Tippe den <b>Boden</b> an und wähle den Mond. Dann zieh die Kugel zur Seite und lass sie los.',
      win: '⭐ Geschafft! Auf dem Mond zieht die Schwerkraft schwächer, darum schwingt das Pendel langsamer.',
      allowed: {}, show: 'periode', setup: {},
      texts: [S.pendelRuhe, S.pendelWarten, S.pendelErde],
      solve: (b) => { b.world.planet = 'mond'; b.pend.phi = 0.5; },
      secs: 25,
      check: (b) => {
        const p = b.pend.period;
        if (b.world.planet === 'mond' && p > 5) return { done: true };
        if (p > 0 && b.world.planet === 'erde') return { done: false, status: S.pendelErde };
        return { done: false, status: stillHanging(b.pend) ? S.pendelRuhe : S.pendelWarten };
      },
    },
    {
      id: 'feder', title: 'Feder und Kugel',
      task: 'Die <b>Feder</b> und die <b>Stahlkugel</b> sollen aus gleicher Höhe fallen und <b>gleichzeitig unten ankommen</b>. Die Meterleiste am Rand hilft dir, die Fallzeiten siehst du am Schild.',
      hint: 'Auf der Erde bremst die <b>Luft</b> die Feder. Auf dem <b>Mond</b> gibt es keine Luft. Tippe den Boden an und wähle den Mond. Zieh dann beide gleich hoch und lass sie los.',
      win: '⭐ Geschafft! Ohne Luft fallen Feder und Kugel gleich schnell.',
      allowed: { stahl: 1, feder: 1 }, show: 'fallzeit', setup: {},
      texts: [S.federStart, S.federErde, S.federUngleich],
      solve: (b) => { b.world.planet = 'mond'; hover(b, ['stahl', 'feder']); },
      secs: 6,
      check: (b) => {
        const f = b.ob.falls.feder, k = b.ob.falls.stahl;
        if (!f || !k) return { done: false, status: S.federStart };
        if (f.planet === 'mond' && k.planet === 'mond' && Math.abs(f.dur - k.dur) <= 0.25) return { done: true };
        return { done: false, status: f.planet === 'erde' && f.dur > k.dur + 0.4 ? S.federErde : S.federUngleich };
      },
    },
  ];

  M.LEVELS = LEVELS;
  M.RIDDLE_STATUS = S;
})(window.WW);
