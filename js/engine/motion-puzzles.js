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
    fallStart: 'Zieh die Stahlkugel nach oben und lass sie los.',
    fallKurz: 'Das ging zu schnell. Lass die Kugel aus größerer Höhe los.',
    fallLang: 'Das dauerte zu lange. Lass die Kugel aus geringerer Höhe los.',
    fallErde: 'Auf der Erde fällt sie viel schneller. Wähle den Mond.',
    rutschFest: 'Der Klotz bleibt auf der Rampe liegen. Ändere die Rampe, damit er rutscht.',
    rutschWeg: 'Er rutscht! Warte, bis er unten ist.',
    pendelLeicht: 'Die Kugel ist noch nicht schwer. Tippe sie an und wähle schwer.',
    zweiStart: 'Zieh den Gummiball und die Stahlkugel nach oben und lass sie los.',
    schwerWahl: 'Mach den Gummiball leicht und die Stahlkugel schwer. Tippe sie dazu an.',
    rollenFehlt: 'Zieh den Klotz und die Stahlkugel auf die Rampe.',
    rollenKlotz: 'Der Klotz rutscht noch. Die Kugel soll rollen, der Klotz soll liegen bleiben.',
    rollenKugel: 'Der Klotz liegt. Jetzt muss die Kugel noch unten ankommen.',
    mondLangsam: 'Noch nicht schnell genug. Auf dem Mond hilft nur eine steile Rampe.',
    wettFehlt: 'Zieh die Stahlkugel und den Tischtennisball auf die Rampe.',
    wettWarten: 'Sie rollen noch. Wer ist zuerst unten?',
    wettStahl: 'Die Stahlkugel war zuerst unten. Gib dem Ball einen Vorsprung!',
  };

  const stillHanging = (p) => !p.period && Math.abs(p.phi) < 0.02 && Math.abs(p.w) < 0.02;
  const one = (b, kind) => b.items.find((o) => o.kind === kind);
  const add = (b, kind, x, y, m) => { const o = M.newThing(kind, x, y, m); b.items.push(o); return o; };
  const onRamp = (b, kind, s, m) => { const o = M.newThing(kind, 0, 0, m); M.placeOnRamp(b.world, o, s); b.items.push(o); return o; };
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
      id: 'fallen', title: 'Der erste Fall',
      task: 'Zieh die <b>Stahlkugel</b> nach oben und lass sie los. Sie soll mindestens <b>einen Meter</b> tief <b>fallen</b>. Die Fallzeit steht dann auf dem Schild.',
      hint: 'Greif die Kugel mit dem Finger oder der Maus, zieh sie hoch über den Boden und lass sie los. Die Meterleiste am Rand zeigt dir die Höhe.',
      win: '⭐ Geschafft! Die <b>Schwerkraft</b> zieht die Kugel nach unten. Dabei wird sie immer schneller.',
      allowed: { stahl: 1 }, show: 'fallzeit', setup: {},
      texts: [S.fallStart],
      solve: (b) => { hover(b, ['stahl']); },
      secs: 4,
      check: (b) => ({ done: !!b.ob.falls.stahl, status: S.fallStart }),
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
      id: 'rutschen', title: 'Lass ihn rutschen!',
      task: 'Diese Rampe ist aus <b>Gummi</b>. Der <b>Klotz</b> soll die Rampe <b>hinunter rutschen</b> und unten am Boden ankommen.',
      hint: 'Gummi hat viel <b>Reibung</b> und hält den Klotz fest. Tippe die Rampe an und wähle eine Oberfläche mit wenig Reibung, zum Beispiel <b>Eis</b>.',
      win: '⭐ Geschafft! Auf glattem Eis gibt es wenig <b>Reibung</b>. Darum rutscht der Klotz.',
      allowed: { klotz: 1 }, setup: { angle: 25, surface: 'gummi' },
      texts: [S.klotzFehlt, S.rutschFest, S.rutschWeg],
      solve: (b) => { b.world.ramp.surface = 'eis'; onRamp(b, 'klotz', 60); },
      secs: 4,
      check: (b) => {
        const o = one(b, 'klotz');
        if (!o) return { done: false, status: S.klotzFehlt };
        if (o.arr != null) return { done: true };
        return { done: false, status: o.contact === 'rampe' && o.still ? S.rutschFest : S.rutschWeg };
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
      id: 'schwerschnell', title: 'Schwer, aber schnell',
      task: 'Mach die Pendelkugel <b>schwer</b>. Das Pendel soll trotzdem <b>schnell</b> schwingen: Eine Schwingung soll <b>weniger als 3 Sekunden</b> dauern.',
      hint: 'Tippe die Pendelkugel an: Dort wählst du die <b>Masse</b> und die <b>Länge</b> des Fadens. Was macht das Pendel schneller, die Masse oder die Länge? Probier beides aus.',
      win: '⭐ Geschafft! Die <b>Masse</b> ändert die Schwingzeit nicht. Nur die <b>Länge</b> des Fadens und die Schwerkraft zählen.',
      allowed: {}, show: 'periode', setup: {},
      texts: [S.pendelRuhe, S.pendelWarten, S.pendelLangsam, S.pendelLeicht],
      solve: (b) => { b.pend.mass = 'schwer'; b.pend.len = M.LENGTHS.kurz; b.pend.phi = 0.5; },
      secs: 12,
      check: (b) => {
        const p = b.pend.period;
        if (p > 0 && p < 3 && b.pend.mass === 'schwer') return { done: true };
        if (p > 0 && p < 3) return { done: false, status: S.pendelLeicht };
        return { done: false, status: p >= 3 ? S.pendelLangsam : stillHanging(b.pend) ? S.pendelRuhe : S.pendelWarten };
      },
    },
    {
      id: 'schwerfall', title: 'Schwer und leicht',
      task: 'Mach den <b>Gummiball leicht</b> und die <b>Stahlkugel schwer</b>. Lass beide aus gleicher Höhe fallen. Wer ist zuerst unten? Sie sollen <b>gleichzeitig</b> ankommen.',
      hint: 'Tippe jedes Ding an und wähle seine <b>Masse</b>. Zieh dann beide gleich hoch und lass sie zusammen los. Die Meterleiste hilft dir.',
      win: '⭐ Geschafft! Schwere und leichte Dinge fallen <b>gleich schnell</b>. Nur die Luft bremst leichte Dinge ein wenig.',
      allowed: { gummi: 1, stahl: 1 }, show: 'fallzeit', setup: {},
      texts: [S.zweiStart, S.schwerWahl, S.federUngleich],
      solve: (b) => { hover(b, ['gummi', 'stahl']); one(b, 'gummi').mass = 'leicht'; one(b, 'stahl').mass = 'schwer'; },
      secs: 6,
      check: (b) => {
        const g = b.ob.falls.gummi, k = b.ob.falls.stahl;
        if (!g || !k) return { done: false, status: S.zweiStart };
        if (g.mass !== 'leicht' || k.mass !== 'schwer') return { done: false, status: S.schwerWahl };
        if (Math.abs(g.dur - k.dur) <= 0.15) return { done: true };
        return { done: false, status: S.federUngleich };
      },
    },
    {
      id: 'mondfall', title: 'Langsam fallen',
      task: 'Auf dem <b>Mond</b> soll die Stahlkugel <b>länger als 1,5 Sekunden</b> fallen. Die Fallzeit steht auf dem Schild.',
      hint: 'Auf dem Mond ist die Schwerkraft klein. Tippe den <b>Boden</b> an und wähle den Mond. Lass die Kugel dann aus <b>großer Höhe</b> fallen: Je höher, desto länger dauert es.',
      win: '⭐ Geschafft! Auf dem Mond zieht die Schwerkraft schwächer. Darum fällt die Kugel viel langsamer.',
      allowed: { stahl: 1 }, show: 'fallzeit', setup: {},
      texts: [S.fallStart, S.fallErde, S.fallKurz],
      solve: (b) => { b.world.planet = 'mond'; hover(b, ['stahl']); },
      secs: 5,
      check: (b) => {
        const f = b.ob.falls.stahl;
        if (!f) return { done: false, status: S.fallStart };
        if (f.planet === 'mond' && f.dur > 1.5) return { done: true };
        return { done: false, status: f.planet === 'erde' ? S.fallErde : S.fallKurz };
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
    {
      id: 'rollen', title: 'Rollen oder liegen',
      task: 'Leg den <b>Klotz</b> und die <b>Stahlkugel</b> auf die Rampe. Der Klotz soll <b>liegen bleiben</b>. Die Kugel soll <b>hinunter rollen</b> und unten ankommen.',
      hint: 'Eine Kugel <b>rollt</b>, ein Klotz <b>gleitet</b>. Auf Eis rutschen beide. Mit <b>Gummi</b> hält die Reibung den Klotz fest, aber die Kugel rollt trotzdem. Tippe die Rampe an.',
      win: '⭐ Geschafft! Der Klotz <b>gleitet</b>, darum hält ihn die Reibung. Die Kugel <b>rollt</b>, darum kommt sie unten an.',
      allowed: { klotz: 1, stahl: 1 }, setup: { angle: 25, surface: 'eis' },
      texts: [S.rollenFehlt, S.rollenKlotz, S.rollenKugel],
      solve: (b) => { b.world.ramp.surface = 'gummi'; onRamp(b, 'klotz', 60); onRamp(b, 'stahl', 200); },
      secs: 5,
      check: (b) => {
        const k = one(b, 'klotz'), s = one(b, 'stahl');
        if (!k || !s) return { done: false, status: S.rollenFehlt };
        if (!(k.restT >= 1.5)) return { done: false, status: S.rollenKlotz };
        return s.arr != null ? { done: true } : { done: false, status: S.rollenKugel };
      },
    },
    {
      id: 'mondtempo', title: 'Tempo auf dem Mond',
      task: 'Du bist auf dem <b>Mond</b>. Lass die <b>Stahlkugel</b> auf der Rampe rollen. Sie soll <b>schneller als 1,8 Meter pro Sekunde</b> werden. Dein bestes Tempo steht auf dem Schild.',
      hint: 'Auf dem Mond ist die Schwerkraft klein, darum rollt die Kugel langsam. Stell die Rampe so <b>steil</b> wie möglich. Tippe sie dazu an.',
      win: '⭐ Geschafft! Auch auf dem Mond wird die Kugel auf einer steilen Rampe schnell.',
      allowed: { stahl: 1 }, show: 'tempo', setup: { planet: 'mond', angle: 15, surface: 'holz' },
      texts: [S.kugelFehlt, S.mondLangsam],
      solve: (b) => { b.world.ramp.angle = 50; onRamp(b, 'stahl', 40); },
      secs: 5,
      check: (b) => ({ done: b.ob.rampMoon > 1.8 * M.PX, status: b.ob.rampMax > 0 ? S.mondLangsam : S.kugelFehlt }),
    },
    {
      id: 'wettlauf', title: 'Voll gegen hohl',
      task: 'Die <b>Stahlkugel</b> ist voll, der <b>Tischtennisball</b> ist hohl. Beide rollen die Rampe hinunter. Der <b>Ball</b> soll <b>vor</b> der Stahlkugel unten ankommen.',
      hint: 'Eine volle Kugel rollt schneller als eine hohle. Der Ball braucht einen <b>Vorsprung</b>: Leg ihn <b>weiter unten</b> auf die Rampe als die Stahlkugel.',
      win: '⭐ Geschafft! Eine <b>volle</b> Kugel rollt schneller als eine <b>hohle</b>. Darum brauchte der Ball einen Vorsprung.',
      allowed: { stahl: 1, tischtennis: 1 }, setup: { angle: 25, surface: 'holz' },
      texts: [S.wettFehlt, S.wettWarten, S.wettStahl],
      solve: (b) => { onRamp(b, 'stahl', 30); onRamp(b, 'tischtennis', 200); },
      secs: 6,
      check: (b) => {
        const k = one(b, 'stahl'), t = one(b, 'tischtennis');
        if (!k || !t) return { done: false, status: S.wettFehlt };
        if (k.arr == null && t.arr == null) return { done: false, status: S.wettWarten };
        if (t.arr != null && (k.arr == null || t.arr < k.arr)) return { done: true };
        return { done: false, status: S.wettStahl };
      },
    },
    {
      id: 'fallzeit', title: 'Genau getroffen',
      task: 'Lass die <b>Stahlkugel</b> auf der Erde fallen. Auf dem Schild soll <b>0,6</b> oder <b>0,7 Sekunden</b> stehen. Nicht kürzer, nicht länger!',
      hint: 'Aus etwa <b>zwei Metern</b> Höhe fällt die Kugel ungefähr 0,6 Sekunden. Je höher du sie loslässt, desto länger dauert es. Probier es mit der Meterleiste aus und lies das Schild.',
      win: '⭐ Geschafft! Wer höher loslässt, hat <b>längere</b> Fallzeit. Die Kugel wird beim Fallen immer schneller.',
      allowed: { stahl: 1 }, show: 'fallzeit', setup: {},
      texts: [S.fallStart, S.fallKurz, S.fallLang],
      solve: (b) => { add(b, 'stahl', b.world.ramp.foot[0] + 100, b.world.floorY - 230); },
      secs: 4,
      check: (b) => {
        const f = b.ob.falls.stahl;
        if (!f) return { done: false, status: S.fallStart };
        const r = Math.round(f.dur * 10) / 10;
        if (f.planet === 'erde' && (r === 0.6 || r === 0.7)) return { done: true };
        return { done: false, status: f.dur < 0.6 ? S.fallKurz : S.fallLang };
      },
    },
  ];

  M.LEVELS = LEVELS;
  M.RIDDLE_STATUS = S;
})(window.WW);
