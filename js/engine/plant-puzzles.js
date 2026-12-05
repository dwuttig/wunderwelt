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
      id: 'durst', title: 'Die Bohne hat Durst', day: 14,
      task: 'Die Bohne steht im Licht, aber niemand gießt sie. Hol die <b>Gießkanne</b>, damit sie nach <b>14 Tagen groß</b> ist.',
      hint: 'Ohne <b>Wasser</b> wacht der Samen nicht richtig auf. Stelle die Gießkanne auf <b>Genug</b>. Wenig Wasser reicht nicht ganz.',
      win: '⭐ Geschafft! Mit <b>Wasser</b> keimt der Samen, und die Wurzeln holen sich, was die Pflanze braucht.',
      texts: ['Die Bohne ist noch <b>nicht groß genug</b>. Probier eine andere Menge Wasser.'],
      allowed: { kanne: 1 },
      make: () => ({
        seed: 'bohne', soil: 'erde', parts: { sonne: 'hell' }, fixed: ['sonne'],
        solve: () => ({ seed: 'bohne', soil: 'erde', parts: { sonne: 'hell', kanne: 'genug' } }),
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
      id: 'schatten', title: 'Schatten und Lampe', day: 14,
      task: 'Die Bohne steht im <b>Schatten</b>. Das ist zu dunkel. Mach mit der <b>Lampe</b> mehr Licht, damit sie nach <b>14 Tagen groß</b> ist.',
      hint: 'Licht von der <b>Sonne</b> und von der <b>Lampe</b> zählt zusammen. Die Lampe muss <b>hell</b> sein. Tippe sie an und wähle die Stufe.',
      win: '⭐ Geschafft! Das Licht von Sonne und Lampe <b>zählt zusammen</b>. So macht die Pflanze genug Zucker.',
      texts: ['Es ist noch <b>zu wenig Licht</b>. Die Lampe kann heller sein.'],
      allowed: { lampe: 1 },
      make: () => ({
        seed: 'bohne', soil: 'erde', parts: { sonne: 'schattig', kanne: 'genug' }, fixed: ['sonne', 'kanne'],
        solve: () => ({ seed: 'bohne', soil: 'erde', parts: { sonne: 'schattig', kanne: 'genug', lampe: 'hell' } }),
      }),
      goal: grown,
    },
    {
      id: 'faul', title: 'Der Samen fault', day: 6,
      task: 'Die Bohne liegt in <b>Lehm</b>. Der hält viel Wasser fest, und es wurde <b>zu viel gegossen</b>. Der Samen soll bis <b>Tag 6</b> <b>keimen</b>.',
      hint: 'Lehm lässt das Wasser nicht ablaufen. Dann bekommt der Samen <b>keine Luft</b> und fault. Gieße in Lehm <b>weniger</b>.',
      win: '⭐ Geschafft! In Lehm bleibt das Wasser lange. Darum braucht die Pflanze dort <b>weniger Wasser</b>.',
      texts: ['Der Samen ist noch <b>nicht gekeimt</b>. Ist es zu nass oder zu trocken?'],
      allowed: { kanne: 1 },
      make: () => ({
        seed: 'bohne', soil: 'lehm', parts: { sonne: 'hell', kanne: 'viel' }, fixed: ['sonne'],
        solve: () => ({ seed: 'bohne', soil: 'lehm', parts: { sonne: 'hell', kanne: 'genug' } }),
      }),
      goal: (r) => r.germinated && !r.dead && r.health > 0.9,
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
      id: 'heiss', title: 'Zu heiß und zu trocken', day: 14,
      task: 'Die Bohne steht an der <b>Heizung</b>, und die Erde ist fast trocken. Bring beides in Ordnung, damit sie nach <b>14 Tagen groß</b> ist.',
      hint: 'Zwei Dinge stimmen nicht. <b>Mehr Wärme</b> ist nicht besser: Am wohlsten fühlt sich die Bohne bei <b>Zimmerwärme</b>. Außerdem fehlt <b>Wasser</b>.',
      win: '⭐ Geschafft! Zimmerwärme und <b>genug Wasser</b>: So wächst die Bohne am besten.',
      texts: ['Die Bohne wächst noch <b>zu langsam</b>. Prüfe Wärme und Wasser.'],
      allowed: { kanne: 1, heizung: 1, eis: 1 },
      make: () => ({
        seed: 'bohne', soil: 'erde', parts: { sonne: 'hell', kanne: 'wenig', heizung: 'heiss' }, fixed: ['sonne'],
        solve: () => ({ seed: 'bohne', soil: 'erde', parts: { sonne: 'hell', kanne: 'genug' } }),
      }),
      goal: grown,
    },
    {
      id: 'sand', title: 'Magerer Sand', day: 14,
      task: 'Die Kresse wächst in <b>Sand</b>. Dort fehlen Nährstoffe, und du kannst die Erde nicht tauschen. Hilf ihr mit <b>Dünger</b>, damit sie nach <b>14 Tagen groß</b> ist.',
      hint: 'Dünger bringt <b>Nährstoffe</b> zu den Wurzeln. Tippe auf den Dünger und wähle <b>Wenig</b>. Zu viel Dünger schadet.',
      win: '⭐ Geschafft! Mit etwas <b>Dünger</b> bekommt die Kresse auch im Sand genug Nährstoffe.',
      texts: ['Die Kresse ist noch <b>zu klein</b>. Es fehlen Nährstoffe.'],
      allowed: { duenger: 1 },
      make: () => ({
        seed: 'kresse', soil: 'sand', parts: { sonne: 'hell', kanne: 'genug' }, fixed: ['sonne', 'kanne'],
        solve: () => ({ seed: 'kresse', soil: 'sand', parts: { sonne: 'hell', kanne: 'genug', duenger: 'wenig' } }),
      }),
      goal: grown,
    },
    {
      id: 'zuviel', title: 'Die Riesenbohne', day: 14,
      task: 'Jemand hat <b>viel Dünger</b> gestreut. Bring die Bohne bis <b>Tag 14</b> dazu, <b>größer</b> zu werden, als sie ohne Dünger würde.',
      hint: 'Zu viel Dünger <b>verbrennt</b> die Wurzeln. Ohne Dünger wird die Bohne nur mittelgroß. Stelle den Dünger auf <b>Wenig</b>. Das ist genau richtig.',
      win: '⭐ Geschafft! <b>Ein bisschen</b> Dünger hilft. <b>Zu viel</b> ist wie zu viel Salz: Das schadet den Wurzeln.',
      texts: ['Die Bohne ist <b>noch nicht riesig</b>. Probier eine andere Menge Dünger.'],
      allowed: { duenger: 1 },
      make: () => ({
        seed: 'bohne', soil: 'erde', parts: { sonne: 'hell', kanne: 'genug', duenger: 'viel' }, fixed: ['sonne', 'kanne'],
        solve: () => ({ seed: 'bohne', soil: 'erde', parts: { sonne: 'hell', kanne: 'genug', duenger: 'wenig' } }),
      }),
      goal: (r) => !r.dead && r.m >= 0.7 && r.health > 0.6,
    },
    {
      id: 'schreibtisch', title: 'Bohne am Schreibtisch', day: 14,
      task: 'Die Bohne steht am Schreibtisch. Es gibt <b>keine Sonne</b>, nur eine <b>Lampe</b>. Allein ist sie zu schwach. Gleiche das aus, damit die Bohne nach <b>14 Tagen groß</b> ist.',
      hint: 'Mach die Lampe <b>hell</b>. Dann fehlt noch etwas Kraft. Mit <b>Dünger</b> nutzt die Pflanze das wenige Licht besser aus. Nimm <b>wenig</b>.',
      win: '⭐ Geschafft! Wenn <b>ein Faktor knapp</b> ist, hilft es, die anderen zu verbessern.',
      texts: ['Die Bohne ist noch <b>zu klein</b>. Mehr Licht gibt es nicht. Was kann helfen?'],
      allowed: { lampe: 1, duenger: 1 },
      make: () => ({
        seed: 'bohne', soil: 'erde', parts: { kanne: 'genug' }, fixed: ['kanne'],
        solve: () => ({ seed: 'bohne', soil: 'erde', parts: { kanne: 'genug', lampe: 'hell', duenger: 'wenig' } }),
      }),
      goal: grown,
    },
    {
      id: 'kresse', title: 'Kresse im Eiltempo', day: 10,
      task: 'Nichts stimmt: Die Kresse steckt in <b>Lehm</b>, es ist dunkel und die Erde fast trocken. Bring sie bis <b>Tag 10</b> zum <b>Blühen</b>.',
      hint: 'Kresse wächst schnell, wenn <b>alles</b> passt: <b>Blumenerde</b>, <b>Sonne</b>, <b>genug Wasser</b>. Für die Blüte schon an Tag 10 braucht sie auch noch etwas <b>Dünger</b>.',
      win: '⭐ Geschafft! Wenn <b>alles</b> stimmt, blüht die Kresse in nur wenigen Tagen.',
      texts: ['Die Kresse blüht <b>noch nicht</b>. Etwas bremst sie. Fehlt noch etwas?'],
      allowed: { sonne: 1, lampe: 1, kanne: 1, erde: 1, lehm: 1, duenger: 1 },
      make: () => ({
        seed: 'kresse', soil: 'lehm', parts: { kanne: 'wenig' }, fixed: [],
        solve: () => ({ seed: 'kresse', soil: 'erde', parts: { sonne: 'hell', kanne: 'genug', duenger: 'wenig' } }),
      }),
      goal: (r) => r.stage === 'bluete' && r.health > 0.6,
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
    {
      id: 'wettlauf', title: 'Wettlauf der Sonnenblume', day: 21,
      task: 'Die Sonnenblume soll <b>schon an Tag 21</b> blühen, sieben Tage früher als sonst. Alles ist falsch eingestellt. Jetzt zählt <b>jede Kleinigkeit</b>!',
      hint: 'Prüfe alles: <b>Blumenerde</b>, <b>Sonne hell</b>, <b>genug Wasser</b>, <b>Zimmerwärme</b>. Mehr Wärme macht <b>nicht</b> schneller. Für das Tempo brauchst du noch etwas <b>Dünger</b>.',
      win: '⭐ Geschafft! Du hast alles ausgeglichen. Mit <b>Licht, Wasser, Wärme, Erde und Nährstoffen</b> wächst die Sonnenblume am schnellsten.',
      texts: ['Die Sonnenblume blüht <b>noch nicht</b>. Sie ist zu langsam. Was bremst sie noch?'],
      allowed: { sonne: 1, lampe: 1, kanne: 1, heizung: 1, eis: 1, erde: 1, lehm: 1, sand: 1, duenger: 1 },
      make: () => ({
        seed: 'sonnenblume', soil: 'lehm', parts: { sonne: 'schattig', kanne: 'viel', heizung: 'warm' }, fixed: [],
        solve: () => ({ seed: 'sonnenblume', soil: 'erde', parts: { sonne: 'hell', kanne: 'genug', duenger: 'wenig' } }),
      }),
      goal: (r) => r.stage === 'bluete' && r.health > 0.6,
    },
  ];

  WW.plant.LEVELS = LEVELS;
})(window.WW);
