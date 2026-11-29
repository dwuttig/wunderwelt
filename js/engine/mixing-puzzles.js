/* Wunderwelt – Rätsel für das Mischlabor (Stufen für WW.lab.riddles, js/lab.js).
   Eine Stufe ist { id, title, task, hint, allowed, start?, win?, texts?, solve, check(glasses) }.
     allowed  Stoffe im Inventar je Stufe (Anzahl Portionen insgesamt); nicht genannte sind versteckt
     start    Gläser, die schon gefüllt sind: { 0: { stoff: portionen } } (Glas 1 = Nr. 0)
     solve    Musterlösung als Liste [Glas-Nr., Stoff] (wird in dieser Reihenfolge eingefüllt)
     check    bekommt die drei Gläser ({ cont, stir }) und liefert { done, note? }
   tools/check.js prüft jede Stufe: Musterlösung löst, die Startgläser allein nicht. */
(function (WW) {
  'use strict';
  const M = WW.mixing;

  const info = (gs) => gs.map((g) => ({ g, a: M.analyse(g) }));
  const any = (gs, test) => info(gs).some(({ g, a }) => test(g, a));

  const LEVELS = [
    {
      id: 'sprudel', title: 'Sprudel-Zauber',
      task: 'Bring ein Glas zum <b>Sprudeln</b>! Du darfst Natron, Essig, Zitronensaft und Wasser benutzen.',
      hint: 'Natron allein sprudelt nicht. Es braucht einen Partner: eine <b>Säure</b>. Schmeckt etwas sauer, ist es eine Säure.',
      allowed: { natron: 2, essig: 2, zitrone: 1, wasser: 1 },
      win: '⭐ Geschafft! Natron und Säure reagieren miteinander. Dabei entsteht das Gas <b>Kohlenstoffdioxid</b>. Das sind die Blasen.',
      texts: ['Das Natron allein sprudelt nicht. Du brauchst noch eine <b>Säure</b>, zum Beispiel Essig.'],
      solve: [[0, 'essig'], [0, 'natron']],
      check: (gs) => ({
        done: any(gs, (g, a) => a.reacted > 0.01),
        note: any(gs, (g, a) => a.natron && !a.acid) ? LEVELS[0].texts[0] : undefined,
      }),
    },
    {
      id: 'schichten', title: 'Zwei Schichten',
      task: 'Mach ein Glas mit <b>zwei Schichten</b>: unten roter <b>Himbeersaft</b>, oben <b>Öl</b>.',
      hint: 'Öl mischt sich nicht mit Wasser und ist leichter. Darum schwimmt es oben. Hast du umgerührt? Dann warte, bis sich das Öl wieder oben sammelt.',
      allowed: { saft: 2, oel: 2, wasser: 1 },
      win: '⭐ Geschafft! Das Öl ist leichter als der Saft und mischt sich nicht damit. Darum schwimmt es oben.',
      texts: ['Das Öl ist gerade in winzige Tröpfchen verwirbelt. Warte, bis es sich wieder oben sammelt.'],
      solve: [[0, 'saft'], [0, 'saft'], [0, 'oel']],
      check: (gs) => {
        const ok = any(gs, (g, a) => a.oil > 0 && g.cont.saft > 0);
        const mixed = any(gs, (g, a) => a.oil > 0 && g.cont.saft > 0 && g.stir > 0.05);
        return { done: ok && !mixed, note: mixed ? LEVELS[1].texts[0] : undefined };
      },
    },
    {
      id: 'salz', title: 'Das Salz verschwindet',
      task: 'Lass in einem Glas das <b>Salz verschwinden</b>: Es soll im Glas sein, aber nichts darf mehr am Boden liegen.',
      hint: 'Salz löst sich in <b>Wasser</b> auf. In Öl löst es sich nicht, da sinkt es nur nach unten.',
      allowed: { salz: 2, wasser: 2, oel: 1 },
      win: '⭐ Geschafft! Das Salz hat sich im Wasser <b>gelöst</b>. Du siehst es nicht mehr, aber es ist noch da.',
      solve: [[0, 'wasser'], [0, 'salz']],
      check: (gs) => ({ done: any(gs, (g, a) => g.cont.salz > 0 && a.saltSolved > 0.01 && a.sedSalz < 0.01) }),
    },
    {
      id: 'rosa', title: 'Der rosa Trank',
      task: 'Färbe den <b>Rotkohlsaft</b> rot oder rosa! Er soll zeigen: Im Glas ist eine <b>Säure</b>.',
      hint: 'Rotkohlsaft ist ein Anzeiger. Mit Säure wird er rot bis rosa. Welcher Stoff schmeckt sauer?',
      allowed: { kohl: 1, wasser: 2, essig: 2 },
      win: '⭐ Geschafft! Der Rotkohlsaft wird in einer <b>Säure</b> rot bis rosa.',
      solve: [[0, 'kohl'], [0, 'essig']],
      check: (gs) => ({ done: any(gs, (g, a) => a.kohl && a.kind === 'sauer') }),
    },
    {
      id: 'blau', title: 'Der blaue Trank',
      task: 'Jetzt soll der Rotkohlsaft <b>blau</b> werden! Dann ist im Glas eine <b>Base</b>.',
      hint: 'Eine Base ist so etwas wie das Gegenteil einer Säure. Aus der Küche kennst du das weiße Pulver <b>Natron</b>. Es braucht etwas Flüssigkeit, um zu wirken.',
      allowed: { kohl: 1, wasser: 2, natron: 2, essig: 1 },
      win: '⭐ Geschafft! In einer <b>Base</b> wird der Rotkohlsaft blau.',
      solve: [[0, 'kohl'], [0, 'wasser'], [0, 'natron']],
      check: (gs) => ({ done: any(gs, (g, a) => a.kohl && a.kind === 'base') }),
    },
    {
      id: 'neutral', title: 'Genau ausgeglichen',
      task: 'Glas 1 ist sauer. Gib <b>Natron</b> dazu, bis es sprudelt und der Rotkohlsaft wieder <b>violett</b> ist. Dann ist das Gemisch <b>neutral</b>.',
      hint: 'Jede Portion Natron macht ein Stück Säure weg. Gib erst eine dazu und schau, welche Farbe der Rotkohlsaft hat. Wird er blau, war es zu viel: Starte neu.',
      allowed: { natron: 4 },
      start: { 0: { kohl: 1, essig: 1, zitrone: 1 } },
      win: '⭐ Geschafft! Säure und Base haben sich genau ausgeglichen. Das Gemisch ist <b>neutral</b>, und der Rotkohlsaft ist violett.',
      texts: ['Es ist noch Säure da. Gib mehr Natron dazu!'],
      solve: [[0, 'natron'], [0, 'natron']],
      check: (gs) => {
        const done = any(gs, (g, a) => a.kohl && a.reacted > 0.01 && a.kind === 'neutral');
        return { done, note: !done && any(gs, (g, a) => a.kohl && a.kind === 'sauer' && a.natron) ? LEVELS[5].texts[0] : undefined };
      },
    },
  ];

  M.LEVELS = LEVELS;
})(window.WW);
