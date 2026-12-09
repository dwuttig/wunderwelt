/* Wunderwelt – Rätsel für das Mischlabor (Stufen für WW.lab.riddles, js/lab.js).
   Eine Stufe ist { id, title, task, hint, allowed, start?, win?, texts?, solve, check(glasses) }.
     allowed  Stoffe im Inventar je Stufe (Anzahl Portionen insgesamt); nicht genannte sind versteckt
     start    Gläser, die schon gefüllt sind: { 0: { stoff: portionen } } (Glas 1 = Nr. 0)
     solve    Musterlösung als Liste [Glas-Nr., Stoff] (wird in dieser Reihenfolge eingefüllt)
     check    bekommt die drei Gläser ({ cont, stir }) und liefert { done, note? }
   Die Stufen steigen von leicht nach knifflig (18 Stück).
   tools/check.js prüft jede Stufe: Musterlösung löst, die Startgläser allein nicht. */
(function (WW) {
  'use strict';
  const M = WW.mixing;

  const info = (gs) => gs.map((g) => ({ g, a: M.analyse(g) }));
  const any = (gs, test) => info(gs).some(({ g, a }) => test(g, a));
  /* Farbe der Flüssigkeit als Grundfarbe „orange“? (kein Rotkohlsaft, nur Saft und Zitrone) */
  const orange = (a) => a.V > 0 && a.color[0] >= 205 && a.color[1] >= 105 && a.color[1] <= 175 && a.color[2] <= 115;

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
      id: 'orange', title: 'Der orange Trank',
      task: 'Mische einen <b>orangen</b> Trank! Du hast <b>Himbeersaft</b> (rot) und <b>Zitronensaft</b> (gelb).',
      hint: 'Rot und Gelb ergeben Orange. Nimm von beiden Säften. Ist es noch zu rot, braucht es mehr <b>Gelb</b>.',
      allowed: { saft: 2, zitrone: 3, wasser: 2 },
      win: '⭐ Geschafft! Rot und Gelb mischen sich zu <b>Orange</b>. Mit mehr Gelb wird das Orange heller.',
      texts: ['Das ist noch zu rot oder zu gelb. Probiere ein anderes Mischverhältnis aus.'],
      solve: [[0, 'saft'], [0, 'zitrone'], [0, 'zitrone']],
      check: (gs) => ({
        done: any(gs, (g, a) => !a.kohl && !a.oil && g.cont.saft > 0 && g.cont.zitrone > 0 && orange(a)),
        note: any(gs, (g, a) => g.cont.saft > 0 && g.cont.zitrone > 0 && !orange(a)) ? LEVELS[3].texts[0] : undefined,
      }),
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
      id: 'saftsprudel', title: 'Sprudel ohne Essig',
      task: 'Lass ein Glas sprudeln, in dem <b>Himbeersaft</b> ist! Essig und Zitronensaft sind diesmal nicht da.',
      hint: 'Auch im Himbeersaft steckt ein bisschen <b>Fruchtsäure</b>. Sie ist schwach. Nimm darum <b>mehr Saft</b> und dann das Natron.',
      allowed: { saft: 4, natron: 1, wasser: 2 },
      win: '⭐ Geschafft! Himbeersaft enthält Fruchtsäure. Sie reagiert mit dem Natron. Dabei entsteht <b>Kohlenstoffdioxid</b>.',
      texts: ['Ein bisschen sprudelt es schon. Gib mehr Saft dazu, dann bleibt keine Säure übrig und es sprudelt kräftiger.'],
      solve: [[0, 'saft'], [0, 'saft'], [0, 'natron']],
      check: (gs) => ({ done: any(gs, (g, a) => g.cont.saft > 0 && a.reacted > 0.01) }),
    },
    {
      id: 'sattsalz', title: 'Das Wasser ist satt',
      task: 'Gib so viel <b>Salz</b> in <b>zwei Portionen Wasser</b>, dass ein Teil <b>am Boden liegen bleibt</b>.',
      hint: 'In einer Portion Wasser lösen sich nur begrenzt viele Portionen Salz. Gib Salz dazu, bis es nicht mehr verschwindet.',
      allowed: { wasser: 2, salz: 4 },
      win: '⭐ Geschafft! Das Wasser kann nur eine bestimmte Menge Salz lösen. Ist es <b>satt</b>, bleibt der Rest als Bodensatz liegen.',
      texts: ['Das Wasser nimmt noch mehr Salz auf. Gib noch eine Portion dazu.'],
      solve: [[0, 'wasser'], [0, 'wasser'], [0, 'salz'], [0, 'salz'], [0, 'salz'], [0, 'salz']],
      check: (gs) => {
        const ok = any(gs, (g, a) => a.V >= 2 && a.saltSolved > 0.01 && a.sedSalz > 0.01);
        const some = any(gs, (g, a) => a.V >= 2 && g.cont.salz > 0 && a.sedSalz < 0.01);
        return { done: ok, note: some ? LEVELS[7].texts[0] : undefined };
      },
    },
    {
      id: 'natronwasser', title: 'Natron ganz gelöst',
      task: 'Löse <b>zwei Portionen Natron</b> in Wasser so, dass <b>kein Pulver am Boden</b> liegt.',
      hint: 'Natron löst sich nur wenig. Eine Portion Wasser schafft nicht einmal eine Portion Natron. Du brauchst also <b>viel Wasser</b>.',
      allowed: { wasser: 5, natron: 2 },
      win: '⭐ Geschafft! Natron löst sich nur begrenzt. Mit viel Wasser passt alles hinein, und nichts bleibt am Boden.',
      texts: ['Es liegt noch Natron am Boden. Gib mehr Wasser dazu, damit es sich löst.'],
      solve: [[0, 'wasser'], [0, 'wasser'], [0, 'wasser'], [0, 'wasser'], [0, 'natron'], [0, 'natron']],
      check: (gs) => ({
        done: any(gs, (g, a) => g.cont.natron >= 2 && a.V > 0 && a.sedNatron < 0.01),
        note: any(gs, (g, a) => g.cont.natron >= 2 && a.sedNatron >= 0.01) ? LEVELS[8].texts[0] : undefined,
      }),
    },
    {
      id: 'salzwasser', title: 'Salzwasser ist neutral',
      task: 'Löse <b>Salz</b> in Wasser, ganz ohne Bodensatz. Der <b>Rotkohlsaft</b> soll dabei <b>violett</b> bleiben. Dann ist es weder sauer noch eine Base.',
      hint: 'Du brauchst Rotkohlsaft, Wasser und Salz. Essig und Natron lässt du weg: Sie würden den Rotkohlsaft umfärben.',
      allowed: { kohl: 1, wasser: 2, salz: 2, essig: 1, natron: 1 },
      win: '⭐ Geschafft! Salz ist <b>weder Säure noch Base</b>. Darum bleibt der Rotkohlsaft violett, auch wenn das Salz gelöst ist.',
      solve: [[0, 'kohl'], [0, 'wasser'], [0, 'salz']],
      check: (gs) => ({ done: any(gs, (g, a) => a.kohl && g.cont.salz > 0 && a.kind === 'neutral' && a.saltSolved > 0.01 && a.sedSalz < 0.01) }),
    },
    {
      id: 'oelsprudel', title: 'Sprudel unter dem Öl',
      task: 'Es soll <b>sprudeln</b>, und oben im Glas soll eine <b>Ölschicht</b> schwimmen. Rühre nicht um!',
      hint: 'Öl bleibt oben und sprudeln kann nur die wässrige Schicht darunter. Gib erst <b>Essig</b> und Öl ins Glas, dann das <b>Natron</b>.',
      allowed: { essig: 2, oel: 1, natron: 2, wasser: 1 },
      win: '⭐ Geschafft! Das Gas steigt als Blasen durch das Öl nach oben. Das Öl bleibt trotzdem oben, weil es leichter als Wasser ist.',
      texts: ['Das Öl ist verwirbelt. Warte, bis es sich wieder oben sammelt.'],
      solve: [[0, 'essig'], [0, 'oel'], [0, 'natron']],
      check: (gs) => {
        const hit = any(gs, (g, a) => a.oil > 0 && a.reacted > 0.01);
        const mixed = any(gs, (g, a) => a.oil > 0 && a.reacted > 0.01 && g.stir > 0.05);
        return { done: hit && !mixed, note: mixed ? LEVELS[10].texts[0] : undefined };
      },
    },
    {
      id: 'ampel', title: 'Drei Farben',
      task: 'Alle drei Gläser bekommen <b>Rotkohlsaft</b>. In Glas 1 soll er <b>sauer</b> zeigen (rot), in Glas 2 <b>neutral</b> (violett) und in Glas 3 eine <b>Base</b> (blau).',
      hint: 'Glas 2 braucht nur den Rotkohlsaft, er ist von allein violett. Für Glas 1 nimmst du <b>Essig</b>, für Glas 3 <b>Natron</b>. Natron wirkt nur im Rotkohlsaft, nicht trocken.',
      allowed: { kohl: 3, essig: 1, natron: 1, wasser: 1 },
      win: '⭐ Geschafft! Drei Gläser, drei Farben: <b>rot</b> ist sauer, <b>violett</b> ist neutral, <b>blau</b> ist eine Base.',
      solve: [[0, 'kohl'], [0, 'essig'], [1, 'kohl'], [2, 'kohl'], [2, 'natron']],
      check: (gs) => {
        const a = gs.map((g) => M.analyse(g));
        return { done: !!(a[0].kohl && a[0].kind === 'sauer' && a[1].kohl && a[1].kind === 'neutral' && a[2].kohl && a[2].kind === 'base') };
      },
    },
    {
      id: 'roeter', title: 'Noch röter',
      task: 'Glas 1 ist rosa. Mach in <b>Glas 2</b> den Rotkohlsaft <b>noch röter</b>, also noch saurer!',
      hint: 'Du hast <b>Essig</b> und <b>Zitronensaft</b>. Die eine Säure ist stärker als die andere. Probiere es aus: Welche färbt den Rotkohlsaft roter?',
      allowed: { kohl: 1, wasser: 1, essig: 1, zitrone: 1 },
      start: { 0: { kohl: 1, wasser: 1, essig: 1 } },
      win: '⭐ Geschafft! <b>Zitronensaft</b> ist saurer als Essig. Je mehr Säure im Glas, desto roter wird der Rotkohlsaft.',
      texts: ['Das ist nicht saurer als in Glas 1. Probiere die andere Säure.'],
      solve: [[1, 'kohl'], [1, 'wasser'], [1, 'zitrone']],
      check: (gs) => {
        const a0 = M.analyse(gs[0]), a1 = M.analyse(gs[1]);
        const ok = !!(a0.kohl && a1.kohl && a0.ph !== null && a1.ph !== null && a1.ph < a0.ph - 0.3);
        return { done: ok, note: !ok && a1.kohl && a1.acid > 0 ? LEVELS[12].texts[0] : undefined };
      },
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
        return { done, note: !done && any(gs, (g, a) => a.kohl && a.kind === 'sauer' && a.natron) ? LEVELS[13].texts[0] : undefined };
      },
    },
    {
      id: 'umgekehrt', title: 'Base ausgleichen',
      task: 'Jetzt andersherum: Glas 1 ist eine <b>Base</b> (blau). Gleiche sie mit <b>Säure</b> genau aus, bis der Rotkohlsaft wieder <b>violett</b> ist.',
      hint: 'Zitronensaft ist stärker als Essig. Eine Portion Essig und eine Portion Zitronensaft zusammen gleichen die zwei Portionen Natron genau aus. Gib sie nacheinander dazu und schau auf die Farbe.',
      allowed: { essig: 3, zitrone: 2 },
      start: { 0: { kohl: 1, wasser: 1, natron: 2 } },
      win: '⭐ Geschafft! Die Säuren haben das Natron genau aufgebraucht. Das Gemisch ist <b>neutral</b>, und der Rotkohlsaft ist violett.',
      texts: ['Noch ist es nicht ausgeglichen. Blau heißt: zu wenig Säure. Rot heißt: zu viel. Starte sonst neu.'],
      solve: [[0, 'essig'], [0, 'zitrone']],
      check: (gs) => {
        const done = any(gs, (g, a) => a.kohl && a.reacted > 0.01 && a.kind === 'neutral');
        return { done, note: !done && any(gs, (g, a) => a.kohl && a.reacted > 0.01) ? LEVELS[14].texts[0] : undefined };
      },
    },
    {
      id: 'schaum', title: 'Schaum-Zauber',
      task: 'Lass ein Glas <b>schäumen</b>! Du hast Natron, Essig, Wasser und <b>Seife</b>.',
      hint: 'Natron und Essig sprudeln und machen Gas. Aber die Blasen platzen sofort. Was hält die Blasen fest? Nimm die <b>Seife</b> dazu.',
      allowed: { natron: 2, essig: 2, seife: 1, wasser: 1 },
      win: '⭐ Geschafft! Natron und Essig machen das Gas <b>Kohlenstoffdioxid</b>. Die Seife fängt es in winzigen Blasen ein. Das ergibt <b>Schaum</b>.',
      texts: ['Es sprudelt, aber die Blasen platzen gleich wieder. Es fehlt die <b>Seife</b>: Sie macht aus den Blasen Schaum.'],
      solve: [[0, 'essig'], [0, 'seife'], [0, 'natron']],
      check: (gs) => ({
        done: any(gs, (g, a) => a.foam > 0.3),
        note: any(gs, (g, a) => a.reacted > 0.01 && !a.soap) ? LEVELS[15].texts[0] : undefined,
      }),
    },
    {
      id: 'schaumberg', title: 'Der Schaumberg',
      task: 'Jetzt soll der Schaum <b>über den Glasrand</b> quellen! Du hast von allem etwas mehr.',
      hint: 'Je mehr Gas entsteht und je mehr Seife da ist, desto mehr Schaum gibt es. Probiere es mit <b>zwei Portionen Seife</b> und zwei Portionen Essig und Natron.',
      allowed: { natron: 3, essig: 3, seife: 3, wasser: 1 },
      win: '⭐ Geschafft! Viel Gas und viel Seife ergeben einen <b>Schaumberg</b>. Er quillt über den Rand.',
      texts: ['Der Schaum ist noch nicht hoch genug. Mehr Seife und mehr Natron mit Essig machen mehr Schaum.'],
      solve: [[0, 'essig'], [0, 'essig'], [0, 'seife'], [0, 'seife'], [0, 'natron'], [0, 'natron']],
      check: (gs) => ({
        done: any(gs, (g, a) => a.foam > 0 && a.V + a.foam > M.CAP),
        note: any(gs, (g, a) => a.foam > 0.3 && a.V + a.foam <= M.CAP) ? LEVELS[16].texts[0] : undefined,
      }),
    },
    {
      id: 'mehrschaum', title: 'Mehr Schaum',
      task: 'Glas 1 hat schon ein bisschen Schaum. Mach in <b>Glas 2</b> noch <b>mehr Schaum</b>!',
      hint: 'In Glas 1 ist nur wenig Seife und wenig Gas. Du hast zweimal Essig, Natron und Seife. Gib in Glas 2 von allem <b>mehr</b> hinein.',
      allowed: { natron: 2, essig: 2, seife: 2 },
      start: { 0: { essig: 1, seife: 1, natron: 1 } },
      win: '⭐ Geschafft! Mehr Gas und mehr Seife ergeben mehr <b>Schaum</b>.',
      texts: ['Das ist nicht mehr Schaum als in Glas 1. Gib mehr von allem hinein.'],
      solve: [[1, 'essig'], [1, 'essig'], [1, 'seife'], [1, 'seife'], [1, 'natron'], [1, 'natron']],
      check: (gs) => {
        const a0 = M.analyse(gs[0]), a1 = M.analyse(gs[1]);
        const ok = a1.foam > a0.foam + 1;
        return { done: ok, note: !ok && a1.foam > 0.05 ? LEVELS[17].texts[0] : undefined };
      },
    },
  ];

  M.LEVELS = LEVELS;
})(window.WW);
