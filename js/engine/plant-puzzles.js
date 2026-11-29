/* Wunderwelt – Rätsel für das Pflanzenlabor (Stufen für WW.lab.riddles, js/lab.js).
   Eine Stufe ist { id, title, task, hint, allowed, win?, texts?, day, make(), goal(r) }.
     day      Tag, an dem die Pflanze beurteilt wird (der Zeitraffer springt dorthin)
     make()   Aufbau { seed, soil, parts: { teil: stufe }, fixed: [Teile, die fest sind], solve() }
              solve() liefert die Musterlösung als Zustand { seed, soil, parts }
     goal(r)  bekommt das Ergebnis von WW.plant.simulate zum Tag und sagt, ob es gelöst ist
   allowed: Teile im Inventar (Samen und Erde eingeschlossen); was nicht dasteht, ist versteckt.
   tools/check.js prüft jede Stufe: Musterlösung löst, Aufbau allein nicht, falsche Wege nicht. */
(function (WW) {
  'use strict';

  const grown = (r) => !r.dead && !r.etio && r.m >= 0.5 && r.health > 0.6;

  const LEVELS = [
    {
      id: 'licht', title: 'Die Bohne braucht Licht', day: 14,
      task: 'Die Bohne hat Erde und Wasser, aber es ist dunkel. Hol <b>Licht</b> dazu, damit sie nach <b>14 Tagen groß</b> ist.',
      hint: 'Pflanzen machen aus Licht Zucker. Die <b>Sonne</b> ist stark. Eine <b>Lampe</b> allein ist zu schwach. Probier aus, was reicht.',
      win: '⭐ Geschafft! Mit viel <b>Licht</b> macht die Pflanze genug Zucker zum Wachsen.',
      texts: ['Es ist <b>noch zu dunkel</b>. Die Pflanze soll bis Tag 14 groß werden.'],
      allowed: { sonne: 1, lampe: 1 },
      make: () => ({
        seed: 'bohne', soil: 'erde', parts: { kanne: 'genug' }, fixed: ['kanne'],
        solve: () => ({ seed: 'bohne', soil: 'erde', parts: { kanne: 'genug', sonne: 'hell' } }),
      }),
      goal: grown,
    },
    {
      id: 'wasser', title: 'Nicht zu viel Wasser', day: 14,
      task: 'Die Bohne steht im Licht, aber jemand hat <b>zu viel gegossen</b>. Stelle die Gießkanne richtig ein, damit die Bohne nach <b>14 Tagen groß</b> ist.',
      hint: 'Tippe die <b>Gießkanne</b> an. Pflanzen brauchen Wasser, aber auch <b>Luft</b> an den Wurzeln. Nicht zu wenig und nicht zu viel!',
      win: '⭐ Geschafft! Die richtige Menge Wasser: Die Wurzeln bekommen Wasser und Luft.',
      texts: ['Das ist noch <b>nicht die richtige Menge</b> Wasser. Probier eine andere Stufe.'],
      allowed: { kanne: 1 },
      make: () => ({
        seed: 'bohne', soil: 'erde', parts: { sonne: 'hell', kanne: 'viel' }, fixed: ['sonne'],
        solve: () => ({ seed: 'bohne', soil: 'erde', parts: { sonne: 'hell', kanne: 'genug' } }),
      }),
      goal: grown,
    },
    {
      id: 'waerme', title: 'Warm genug?', day: 14,
      task: 'Die Bohne liegt im <b>Kalten</b> und keimt nicht. Sorge für die richtige <b>Wärme</b>, damit sie nach <b>14 Tagen groß</b> ist.',
      hint: 'Eis macht es kalt, die Heizung heiß. Für die meisten Pflanzen ist es am besten <b>wie im Zimmer</b>. Vielleicht musst du nur etwas wegnehmen.',
      win: '⭐ Geschafft! Bei <b>Zimmerwärme</b> läuft in der Pflanze alles gut ab.',
      texts: ['Die Bohne wächst, aber <b>noch zu langsam</b>. Ist es zu kalt oder zu warm?'],
      allowed: { heizung: 1, eis: 1 },
      make: () => ({
        seed: 'bohne', soil: 'erde', parts: { sonne: 'hell', kanne: 'genug', eis: 'kalt' }, fixed: ['sonne', 'kanne'],
        solve: () => ({ seed: 'bohne', soil: 'erde', parts: { sonne: 'hell', kanne: 'genug' } }),
      }),
      goal: grown,
    },
    {
      id: 'erde', title: 'Die richtige Erde', day: 14,
      task: 'Die Bohne steckt in <b>Sand</b>. Wähle eine bessere <b>Erde</b>, damit sie nach <b>14 Tagen groß</b> ist.',
      hint: 'Tippe auf den <b>Glastopf</b>. Sand hat kaum Nährstoffe, und das Wasser läuft durch. Lehm ist fest. Die Pflanze braucht <b>lockere Erde</b> mit Nährstoffen.',
      win: '⭐ Geschafft! <b>Blumenerde</b> hat viele Nährstoffe und hält das Wasser fest.',
      texts: ['In dieser Erde wächst die Bohne <b>noch zu langsam</b>. Probier eine andere.'],
      allowed: { erde: 1, lehm: 1 },
      make: () => ({
        seed: 'bohne', soil: 'sand', parts: { sonne: 'hell', kanne: 'genug' }, fixed: ['sonne', 'kanne'],
        solve: () => ({ seed: 'bohne', soil: 'erde', parts: { sonne: 'hell', kanne: 'genug' } }),
      }),
      goal: grown,
    },
    {
      id: 'dunkel', title: 'Im Dunkeln keimen', day: 7,
      task: 'Zeige, was ein Keimling <b>im Dunkeln</b> macht: Nach <b>7 Tagen</b> soll er <b>lang, dünn und blass</b> sein, aber noch leben.',
      hint: 'Stülpe die <b>Dunkelkiste</b> über den Topf. Der Keimling sucht Licht und lebt von seinem <b>Vorrat</b> im Samen. Das hält nur ein paar Tage.',
      win: '⭐ Geschafft! Der Keimling streckt sich nach Licht und lebt noch vom <b>Vorrat</b> im Samen.',
      texts: ['Die Bohne hat noch <b>Licht</b>. Sie soll im Dunkeln wachsen.'],
      allowed: { kiste: 1 },
      make: () => ({
        seed: 'bohne', soil: 'erde', parts: { sonne: 'hell', kanne: 'genug' }, fixed: ['sonne', 'kanne'],
        solve: () => ({ seed: 'bohne', soil: 'erde', parts: { sonne: 'hell', kanne: 'genug', kiste: 'an' } }),
      }),
      goal: (r) => r.etio && !r.dead && r.reserve > 0 && r.health > 0.9,
    },
    {
      id: 'profi', title: 'Die Sonnenblume blüht', day: 28,
      task: 'Alles ist falsch eingestellt! Bring die Sonnenblume dazu, bis zu <b>Tag 28</b> zu <b>blühen</b>.',
      hint: 'Prüfe nacheinander: <b>Licht</b>, <b>Wasser</b>, <b>Wärme</b> und <b>Erde</b>. Ein Teil, das nicht stimmt, bremst alles andere.',
      win: '⭐ Geschafft! Wenn <b>alles</b> passt, wächst die Sonnenblume schnell und blüht.',
      texts: ['Die Sonnenblume wächst, aber blüht <b>noch nicht</b>. Etwas bremst sie noch.'],
      allowed: { sonne: 1, lampe: 1, kanne: 1, heizung: 1, eis: 1, erde: 1, lehm: 1 },
      make: () => ({
        seed: 'sonnenblume', soil: 'sand', parts: { sonne: 'schattig', kanne: 'viel', eis: 'kuehl' }, fixed: [],
        solve: () => ({ seed: 'sonnenblume', soil: 'erde', parts: { sonne: 'hell', kanne: 'genug' } }),
      }),
      goal: (r) => r.stage === 'bluete' && r.health > 0.6,
    },
  ];

  WW.plant.LEVELS = LEVELS;
})(window.WW);
