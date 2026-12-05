/* Wunderwelt – Rätsel für das Schwimmlabor (Stufen für WW.lab.riddles, js/lab.js).
   Eine Stufe ist { id, title, task, hint, allowed, win?, texts?, make(), solve(items, tank), check(info) }.
   make() liefert den Aufbau: fluid (Füllung des Beckens) und items [{ kind, side }]: die festen
     Dinge, die links ('l') oder rechts ('r') vom Becken auf dem Tisch liegen. Das Kind darf sie
     verschieben und umformen, aber nicht wegwerfen. Es gibt kein Inventar (allowed: {}).
   Optional: fluids (Liste der Flüssigkeiten im Ringmenü des Beckens, sonst alle außer „Wenig Salz“),
     mark in make() (Fläche, die das Wasser verdrängen soll: rote Zielline am Becken).
   solve(items, tank) legt eine Musterlösung an: Dinge ins Becken ({ tank: true, x, y }), Flüssigkeit
     oder Füllung ändern, Knete umformen.
   check({ items, tank, held }) bekommt die Dinge (kind, x, y, vy, tank, fill), das Becken
     { fluid, top, bottom, … } und das Ding in der Hand; es liefert { done, ok?, total?, note? }
     (note = Hinweis dieser Stufe, alle Hinweise stehen in texts).
   tools/check.js prüft jede Stufe: Musterlösung löst, der Anfangsaufbau nicht. */
(function (WW) {
  'use strict';

  const B = () => WW.buoyancy;
  const swims = (o, fluid) => B().verdict(o, fluid) === 'schwimmt';
  /* Sortieren: Was in der Flüssigkeit schwimmt, gehört ins Becken, alles andere bleibt draußen */
  const sorted = (items, tank, held, fluid) => {
    const ok = items.filter((o) => o !== held && (o.tank && o !== held) === swims(o, fluid)).length;
    return { ok, total: items.length };
  };
  /* Fläche, die ein Ding in der Flüssigkeit verdrängt: sinkt/schwebt = ganze Form, schwimmt = sein Gewicht */
  const disp = (kind, fluid, fill) => {
    const o = { kind, fill: fill || 'leer' }, k = B().KINDS[kind];
    return B().verdict(o, fluid) === 'schwimmt' ? B().density(o) * k.area / B().FLUIDS[fluid].density : k.area;
  };
  /* Frei im Wasser: ganz eingetaucht, nicht am Boden, ruhig */
  const free = (o, tank, items) => {
    const k = B().KINDS[o.kind];
    return B().submerged(o, B().level(tank, items)) >= k.area - 1e-6 && o.y + k.h / 2 < tank.bottom - 2 && Math.abs(o.vy) < 3;
  };
  const inTank = (items, held, kind) => items.find((o) => o.kind === kind && o.tank && o !== held);
  const calm = (items, held) => items.filter((o) => o.tank && o !== held).every((o) => Math.abs(o.vy) < 3);
  /* Verdrängte Fläche im Becken (aus dem Pegel zurückgerechnet) */
  const risen = (tank, items, held) => (tank.bottom - tank.fill - B().level(tank, items.filter((o) => o !== held))) * tank.width;
  const TOL = 250;
  /* Schweben: Prüfung für ein Ding, dessen Dichte zur Flüssigkeit passen muss */
  const hover = (kind, t) => ({ items, tank, held }) => {
    const o = inTank(items, held, kind);
    if (!o) return { done: false };
    const v = B().verdict(o, tank.fluid);
    if (v === 'schwimmt') return { done: false, note: t[0] };
    if (v === 'sinkt') return { done: false, note: t[1] };
    const f = free(o, tank, items);
    return { done: f, note: f ? undefined : t[2] };
  };
  const put = (o, tank, i) => { o.tank = true; o.x = tank.left + 70 + i * 110; o.y = tank.top + 40; o.vy = 0; };

  const T = (id) => LEVELS.find((l) => l.id === id);
  const LEVELS = [
    {
      id: 'sortieren', title: 'Schwimmt oder sinkt?',
      task: 'Auf dem Tisch liegen vier Dinge. Leg alle ins Becken, die <b>schwimmen</b>. Die anderen bleiben draußen.',
      hint: 'Probier es aus: Zieh ein Ding ins Becken und sieh zu. Was <b>sinkt</b>, holst du wieder heraus.',
      win: '⭐ Geschafft! Kork und Apfel sind <b>leichter</b> als Wasser und schwimmen. Stein und Eisen sind <b>schwerer</b> und sinken.',
      allowed: {},
      make: () => ({ fluid: 'wasser', items: [{ kind: 'kork', side: 'l' }, { kind: 'apfel', side: 'l' }, { kind: 'stein', side: 'r' }, { kind: 'eisen', side: 'r' }] }),
      solve: (items, tank) => items.filter((o) => ['kork', 'apfel'].includes(o.kind)).forEach((o, i) => put(o, tank, i)),
      check: ({ items, tank, held }) => ({ ...sorted(items, tank, held, tank.fluid), get done() { return this.ok === this.total; } }),
    },
    {
      id: 'ei', title: 'Das Ei will schwimmen',
      task: 'Ein <b>Ei</b> sinkt im Wasser. Bring es im Becken zum <b>Schwimmen</b>. Du darfst nur das Becken verändern.',
      hint: 'Tippe aufs <b>Becken</b>. Dann kannst du eine andere <b>Flüssigkeit</b> einfüllen. Welche ist <b>schwerer</b> als Wasser?',
      win: '⭐ Geschafft! <b>Salzwasser</b> ist schwerer als Wasser und trägt das Ei.',
      texts: ['Das Ei ist im Becken, aber es <b>sinkt</b> noch. Probier eine andere Flüssigkeit!'],
      allowed: {},
      make: () => ({ fluid: 'wasser', items: [{ kind: 'ei', side: 'l' }] }),
      solve: (items, tank) => { put(items[0], tank, 1); tank.fluid = 'salzwasser'; },
      check: ({ items, tank, held }) => {
        const ei = items.find((o) => o.kind === 'ei');
        const inside = !!ei && ei.tank && ei !== held;
        const done = inside && swims(ei, tank.fluid);
        return { done, note: inside && !done ? T('ei').texts[0] : undefined };
      },
    },
    {
      id: 'knete', title: 'Die Knete schwimmt',
      task: 'Diese <b>Knete</b> ist eine Kugel und geht unter. Bring die Knete im Wasser zum <b>Schwimmen</b>. Du darfst sie nur umformen.',
      hint: 'Tippe die Knete an. Im Ringmenü kannst du sie zum <b>Boot</b> formen. Dann leg sie ins Becken.',
      win: '⭐ Geschafft! Als Boot <b>verdrängt</b> die Knete viel mehr Wasser. Darum schwimmt sie.',
      texts: ['Die Knete ist im Becken, aber sie <b>sinkt</b> noch. Forme sie anders!'],
      allowed: {},
      make: () => ({ fluid: 'wasser', items: [{ kind: 'knetkugel', side: 'l' }] }),
      solve: (items, tank) => { items[0].kind = 'knetboot'; put(items[0], tank, 1); },
      check: ({ items, tank, held }) => {
        const k = items.find((o) => o.kind === 'knetkugel' || o.kind === 'knetboot');
        const inside = !!k && k.tank && k !== held;
        const done = inside && swims(k, tank.fluid);
        return { done, note: inside && !done ? T('knete').texts[0] : undefined };
      },
    },
    {
      id: 'salz', title: 'Im Salzwasser',
      task: 'Das Becken ist voll <b>Salzwasser</b>. Leg alle Dinge hinein, die darin <b>schwimmen</b>. Die anderen bleiben draußen.',
      hint: 'Salzwasser trägt <b>besser</b> als Wasser. Probier alle vier aus. Vielleicht überrascht dich eines!',
      win: '⭐ Geschafft! Im Salzwasser schwimmt sogar das <b>Ei</b>. Eisen und Knete sind auch hier zu schwer.',
      texts: ['Alles stimmt, aber im Becken soll <b>Salzwasser</b> sein. Tippe aufs Becken!'],
      allowed: {},
      make: () => ({ fluid: 'salzwasser', items: [{ kind: 'ei', side: 'l' }, { kind: 'apfel', side: 'l' }, { kind: 'knetkugel', side: 'r' }, { kind: 'eisen', side: 'r' }] }),
      solve: (items, tank) => items.filter((o) => ['ei', 'apfel'].includes(o.kind)).forEach((o, i) => put(o, tank, i)),
      check: ({ items, tank, held }) => {
        const r = sorted(items, tank, held, 'salzwasser');
        const all = r.ok === r.total;
        return { ...r, done: all && tank.fluid === 'salzwasser', note: all && tank.fluid !== 'salzwasser' ? T('salz').texts[0] : undefined };
      },
    },
    {
      id: 'oel', title: 'Im Öl',
      task: 'Das Becken ist voll <b>Öl</b>. Leg alle Dinge hinein, die darin <b>schwimmen</b>. Die anderen bleiben draußen.',
      hint: 'Öl trägt <b>schlechter</b> als Wasser. Probier alle vier aus. Eines davon sinkt!',
      win: '⭐ Geschafft! Das <b>Ei</b> sinkt im Öl, denn Öl trägt schlechter. Holz, Apfel und Knete-Boot schwimmen.',
      texts: ['Alles stimmt, aber im Becken soll <b>Öl</b> sein. Tippe aufs Becken!'],
      allowed: {},
      make: () => ({ fluid: 'oel', items: [{ kind: 'holz', side: 'l' }, { kind: 'ei', side: 'l' }, { kind: 'apfel', side: 'r' }, { kind: 'knetboot', side: 'r' }] }),
      solve: (items, tank) => items.filter((o) => o.kind !== 'ei').forEach((o, i) => put(o, tank, i)),
      check: ({ items, tank, held }) => {
        const r = sorted(items, tank, held, 'oel');
        const all = r.ok === r.total;
        return { ...r, done: all && tank.fluid === 'oel', note: all && tank.fluid !== 'oel' ? T('oel').texts[0] : undefined };
      },
    },
    {
      id: 'tiefer', title: 'Der Apfel taucht tiefer',
      task: 'Der <b>Apfel</b> schwimmt im Wasser. Lass ihn <b>tiefer</b> eintauchen: Mehr als <b>8 von 10</b> Teilen sollen unter der Oberfläche sein.',
      hint: 'Tippe aufs <b>Becken</b>. Eine Flüssigkeit, die <b>leichter</b> ist als Wasser, trägt <b>schlechter</b>. Dann taucht der Apfel tiefer ein.',
      win: '⭐ Geschafft! Im <b>Öl</b> trägt die Flüssigkeit schlechter. Darum taucht der Apfel tiefer ein.',
      texts: ['Der Apfel taucht noch nicht tief genug ein. Probier eine andere Flüssigkeit!'],
      allowed: {},
      make: () => ({ fluid: 'wasser', items: [{ kind: 'apfel', side: 'l' }] }),
      solve: (items, tank) => { put(items[0], tank, 1); tank.fluid = 'oel'; },
      check: ({ items, tank, held }) => {
        const o = inTank(items, held, 'apfel');
        if (!o) return { done: false };
        const k = B().KINDS.apfel, deep = B().submerged(o, B().level(tank, items.filter((x) => x !== held))) / k.area;
        const done = swims(o, tank.fluid) && deep > 0.82 && calm(items, held);
        return { done, note: !done && deep <= 0.82 ? T('tiefer').texts[0] : undefined };
      },
    },
    {
      id: 'schweben', title: 'Das U-Boot schwebt',
      task: 'Das <b>U-Boot</b> soll im Becken <b>schweben</b>. Es soll weder oben schwimmen noch am Boden liegen.',
      hint: 'Fülle die Tanks <b>halb</b> mit Wasser (Ringmenü). Dann ist das U-Boot genau so schwer wie das Wasser, das es verdrängt. Schiebe es mitten ins Wasser.',
      texts: [
        'Das U-Boot schwimmt noch oben. Lass <b>mehr Wasser</b> in die Tanks!',
        'Das U-Boot sinkt noch. Lass <b>etwas Wasser</b> aus den Tanks!',
        'Die Füllung stimmt. Jetzt muss das U-Boot <b>frei im Wasser</b> stehen. Schiebe es in die Mitte des Beckens!',
      ],
      allowed: {},
      make: () => ({ fluid: 'wasser', items: [{ kind: 'uboot', side: 'l' }] }),
      solve: (items, tank) => { const o = items[0]; put(o, tank, 1); o.fill = 'halb'; o.y = (tank.top + tank.bottom) / 2 + 40; },
      check: ({ items, tank, held }) => {
        const Bu = B(), o = items.find((x) => x.kind === 'uboot');
        if (!o || !o.tank || o === held) return { done: false };
        const v = Bu.verdict(o, tank.fluid), t = T('schweben').texts;
        if (v === 'schwimmt') return { done: false, note: t[0] };
        if (v === 'sinkt') return { done: false, note: t[1] };
        const k = Bu.KINDS.uboot, level = Bu.level(tank, items);
        const free = Bu.submerged(o, level) >= k.area - 1e-6 && o.y + k.h / 2 < tank.bottom - 2 && Math.abs(o.vy) < 3;
        return { done: free, note: free ? undefined : t[2] };
      },
    },
    {
      id: 'eisoel', title: 'Der Eiswürfel schwebt',
      task: 'Der <b>Eiswürfel</b> schwimmt im Wasser. Bring ihn im Becken zum <b>Schweben</b>. Du darfst nur das Becken verändern.',
      hint: 'Tippe aufs <b>Becken</b>. Der Eiswürfel schwebt, wenn die Flüssigkeit <b>genauso schwer</b> ist wie er. Welche ist <b>leichter</b> als Wasser? Dann schiebe ihn in die Mitte.',
      win: '⭐ Geschafft! Im <b>Öl</b> ist der Eiswürfel etwa genauso schwer wie gleich viel Öl. Darum schwebt er.',
      texts: [
        'Der Eiswürfel schwimmt oben. Probier eine <b>leichtere</b> Flüssigkeit!',
        'Der Eiswürfel sinkt. Probier eine andere Flüssigkeit!',
        'Die Flüssigkeit stimmt. Jetzt muss der Eiswürfel <b>frei im Öl</b> stehen. Schiebe ihn in die Mitte des Beckens!',
      ],
      allowed: {},
      make: () => ({ fluid: 'wasser', items: [{ kind: 'eis', side: 'l' }] }),
      solve: (items, tank) => { const o = items[0]; put(o, tank, 1); tank.fluid = 'oel'; o.y = (tank.top + tank.bottom) / 2 + 40; },
      check: (i) => hover('eis', T('eisoel').texts)(i),
    },
    {
      id: 'eischweben', title: 'Das Ei schwebt',
      task: 'Das <b>Ei</b> sinkt im Wasser und schwimmt im Salzwasser. Bring es im Becken zum <b>Schweben</b>.',
      hint: 'Tippe aufs <b>Becken</b>. Es gibt Wasser mit <b>wenig Salz</b>: Es liegt zwischen Wasser und Salzwasser. Dann schiebe das Ei in die Mitte.',
      win: '⭐ Geschafft! Mit <b>wenig Salz</b> ist die Flüssigkeit genauso schwer wie das Ei. Darum schwebt es.',
      texts: [
        'Das Ei schwimmt oben. Die Flüssigkeit trägt zu gut. Probier eine mit <b>weniger Salz</b>!',
        'Das Ei sinkt noch. Die Flüssigkeit muss <b>schwerer</b> sein. Probier eine mit <b>mehr Salz</b>!',
        'Die Flüssigkeit stimmt. Jetzt muss das Ei <b>frei im Wasser</b> stehen. Schiebe es in die Mitte des Beckens!',
      ],
      fluids: ['wasser', 'salzleicht', 'salzwasser', 'oel'],
      allowed: {},
      make: () => ({ fluid: 'wasser', items: [{ kind: 'ei', side: 'l' }] }),
      solve: (items, tank) => { const o = items[0]; put(o, tank, 1); tank.fluid = 'salzleicht'; o.y = (tank.top + tank.bottom) / 2 + 40; },
      check: (i) => hover('ei', T('eischweben').texts)(i),
    },
    {
      id: 'pegel', title: 'Pegel bis zur Linie',
      task: 'Der <b>Pegel</b> soll genau bis zur <b>roten Linie</b> steigen. Leg dafür die richtigen Dinge ins Becken.',
      hint: 'Was <b>sinkt</b>, verdrängt seine ganze Größe. Was <b>schwimmt</b>, taucht nur zum Teil ein. Probier verschiedene Dinge aus. Du darfst sie wieder herausholen.',
      win: '⭐ Geschafft! Je mehr Wasser die Dinge <b>verdrängen</b>, desto höher steigt der <b>Pegel</b>. Stein und Eisen sinken und verdrängen ihre ganze Größe.',
      texts: ['Der Pegel ist noch <b>zu niedrig</b>. Es muss mehr Wasser verdrängt werden!', 'Der Pegel ist <b>zu hoch</b>. Nimm etwas wieder heraus!'],
      allowed: {},
      make: () => ({ fluid: 'wasser', mark: disp('stein', 'wasser') + disp('eisen', 'wasser'), items: [{ kind: 'holz', side: 'l' }, { kind: 'eisen', side: 'l' }, { kind: 'stein', side: 'r' }] }),
      solve: (items, tank) => items.filter((o) => o.kind !== 'holz').forEach((o, i) => put(o, tank, i)),
      check: ({ items, tank, held }) => {
        const mark = disp('stein', 'wasser') + disp('eisen', 'wasser'), r = risen(tank, items, held), t = T('pegel').texts;
        const some = items.some((o) => o.tank && o !== held);
        const done = Math.abs(r - mark) < TOL && calm(items, held);
        return { done, note: done || !some ? undefined : r < mark ? t[0] : t[1] };
      },
    },
    {
      id: 'pegelknete', title: 'Pegel mit Knete',
      task: 'Der <b>Pegel</b> soll bis zur <b>roten Linie</b> steigen. Du hast nur diese <b>Knete</b>. Du darfst sie umformen.',
      hint: 'Die Kugel sinkt. Sie verdrängt nur ihre eigene Größe. Ein <b>Boot</b> schwimmt. Es verdrängt so viel Wasser, wie es <b>wiegt</b>. Probier beides aus!',
      win: '⭐ Geschafft! Das Boot schwimmt. Es verdrängt so viel Wasser, wie es <b>wiegt</b>. Darum steigt der Pegel höher als bei der Kugel.',
      texts: ['Der Pegel ist noch <b>zu niedrig</b>. Forme die Knete anders!'],
      allowed: {},
      make: () => ({ fluid: 'wasser', mark: disp('knetboot', 'wasser'), items: [{ kind: 'knetkugel', side: 'l' }] }),
      solve: (items, tank) => { items[0].kind = 'knetboot'; put(items[0], tank, 1); },
      check: ({ items, tank, held }) => {
        const mark = disp('knetboot', 'wasser'), r = risen(tank, items, held);
        const some = items.some((o) => o.tank && o !== held);
        const done = Math.abs(r - mark) < TOL && calm(items, held);
        return { done, note: !done && some ? T('pegelknete').texts[0] : undefined };
      },
    },
    {
      id: 'eisberg', title: 'Der Eisberg im Meer',
      task: 'Der <b>Eiswürfel</b> schwimmt im Wasser. Nur etwa <b>1 von 10</b> Teilen schaut heraus. Bring ihn dazu, dass mindestens <b>2 von 10</b> Teilen herausschauen.',
      hint: 'Tippe aufs <b>Becken</b>. Welche Flüssigkeit trägt <b>besser</b> als Wasser? Im Meer schwimmen Eisberge auch höher.',
      win: '⭐ Geschafft! Im <b>Salzwasser</b> trägt die Flüssigkeit besser. Darum ragt der Eiswürfel höher heraus.',
      texts: ['Der Eiswürfel ragt noch nicht genug heraus. Probier eine andere Flüssigkeit!'],
      allowed: {},
      make: () => ({ fluid: 'wasser', items: [{ kind: 'eis', side: 'l' }] }),
      solve: (items, tank) => { put(items[0], tank, 1); tank.fluid = 'salzwasser'; },
      check: ({ items, tank, held }) => {
        const o = inTank(items, held, 'eis');
        if (!o) return { done: false };
        const k = B().KINDS.eis, part = B().submerged(o, B().level(tank, items.filter((x) => x !== held))) / k.area;
        const done = swims(o, tank.fluid) && part <= 0.8 && calm(items, held);
        return { done, note: !done && part > 0.8 ? T('eisberg').texts[0] : undefined };
      },
    },
    {
      id: 'schichten', title: 'Drei Schichten',
      task: 'Leg <b>Ei</b>, <b>Apfel</b> und <b>Eisenkugel</b> ins Becken. Das Ei soll <b>schweben</b>, der Apfel <b>schwimmen</b> und das Eisen am Boden <b>liegen</b>.',
      hint: 'Zuerst muss das Ei schweben. Das klappt mit <b>wenig Salz</b> im Wasser. Dann schwimmt der Apfel von selbst oben, und das Eisen sinkt.',
      win: '⭐ Geschafft! Drei Dinge, drei Plätze: Das <b>leichte</b> schwimmt oben, das <b>schwere</b> sinkt. Das Ei ist genauso schwer wie die Flüssigkeit und schwebt.',
      texts: [
        'Es fehlt noch etwas. Leg <b>alle drei</b> Dinge ins Becken!',
        'Das Ei schwebt noch nicht. Probier die Flüssigkeit mit <b>wenig Salz</b>!',
        'Alles ist drin. Das Ei muss noch <b>frei im Wasser</b> stehen. Schiebe es in die Mitte!',
      ],
      fluids: ['wasser', 'salzleicht', 'salzwasser', 'oel'],
      allowed: {},
      make: () => ({ fluid: 'wasser', items: [{ kind: 'ei', side: 'l' }, { kind: 'eisen', side: 'l' }, { kind: 'apfel', side: 'r' }] }),
      solve: (items, tank) => {
        tank.fluid = 'salzleicht';
        items.forEach((o, i) => put(o, tank, i));
        const ei = items.find((o) => o.kind === 'ei'); ei.y = (tank.top + tank.bottom) / 2 + 40;
      },
      check: ({ items, tank, held }) => {
        const ei = inTank(items, held, 'ei'), ap = inTank(items, held, 'apfel'), fe = inTank(items, held, 'eisen'), t = T('schichten').texts;
        if (!ei || !ap || !fe) return { done: false, note: [ei, ap, fe].some(Boolean) ? t[0] : undefined };
        if (B().verdict(ei, tank.fluid) !== 'schwebt') return { done: false, note: t[1] };
        const ok = free(ei, tank, items) && swims(ap, tank.fluid) && Math.abs(ap.vy) < 3 && fe.y + B().KINDS.eisen.h / 2 >= tank.bottom - 1;
        return { done: ok, note: ok ? undefined : t[2] };
      },
    },
    {
      id: 'taucher', title: 'Taucher mit Last',
      task: 'Das <b>U-Boot</b> soll <b>schweben</b>. Gleichzeitig soll der <b>Pegel</b> bis zur <b>roten Linie</b> steigen. Such dir das passende zweite Ding aus.',
      hint: 'Das U-Boot schwebt mit <b>halb</b> vollen Tanks. Beide Dinge sinken oder schweben, also verdrängen sie ihre ganze Größe. Welches zweite Ding passt? Probier <b>Stein</b> und <b>Eisen</b> aus!',
      win: '⭐ Geschafft! Das U-Boot schwebt und verdrängt seine ganze Größe. Das Eisen ist kleiner als der Stein. Darum stimmt der Pegel.',
      texts: [
        'Das U-Boot schwebt noch nicht. Fülle die Tanks <b>halb</b> mit Wasser und schiebe es mitten ins Wasser!',
        'Der Pegel ist noch <b>zu niedrig</b>. Leg das passende Ding dazu!',
        'Der Pegel ist <b>zu hoch</b>. Probier ein anderes Ding!',
      ],
      allowed: {},
      make: () => ({ fluid: 'wasser', mark: disp('uboot', 'wasser', 'halb') + disp('eisen', 'wasser'), items: [{ kind: 'uboot', side: 'l' }, { kind: 'eisen', side: 'r' }, { kind: 'stein', side: 'r' }] }),
      solve: (items, tank) => {
        const u = items.find((o) => o.kind === 'uboot'), e = items.find((o) => o.kind === 'eisen');
        put(u, tank, 1); u.fill = 'halb'; u.y = (tank.top + tank.bottom) / 2 + 40;
        put(e, tank, 0); e.x = tank.left + 40;
      },
      check: ({ items, tank, held }) => {
        const u = inTank(items, held, 'uboot'), t = T('taucher').texts;
        if (!u || B().verdict(u, tank.fluid) !== 'schwebt' || !free(u, tank, items)) return { done: false, note: u ? t[0] : undefined };
        const mark = disp('uboot', 'wasser', 'halb') + disp('eisen', 'wasser'), r = risen(tank, items, held);
        const done = Math.abs(r - mark) < TOL && calm(items, held);
        return { done, note: done ? undefined : r < mark ? t[1] : t[2] };
      },
    },
    {
      id: 'finale', title: 'Das große Finale',
      task: 'Das <b>Ei</b> soll <b>schweben</b>. Die <b>Knete</b> soll <b>schwimmen</b>. Der <b>Pegel</b> soll bis zur <b>roten Linie</b> steigen. Die Eisenkugel brauchst du nicht.',
      hint: 'Wenig Salz im Wasser lässt das Ei schweben. Die Knete schwimmt als <b>Boot</b>. Die rote Linie passt nur zu <b>Ei und Boot</b>. Das Eisen würde den Pegel zu hoch machen.',
      win: '⭐ Geschafft! Du hast alles verstanden: <b>Schweben</b>, <b>Schwimmen</b> und <b>Verdrängen</b>. Du bist ein echter Schwimm-Profi!',
      texts: [
        'Leg das <b>Ei</b> und die <b>Knete</b> ins Becken. Das Ei muss <b>schweben</b>, die Knete <b>schwimmen</b>.',
        'Das Ei schwebt noch nicht. Probier die Flüssigkeit mit <b>wenig Salz</b>!',
        'Der Pegel ist noch <b>zu niedrig</b>. Forme die Knete zum Boot!',
        'Der Pegel ist <b>zu hoch</b>. Nimm etwas wieder heraus!',
      ],
      fluids: ['wasser', 'salzleicht', 'salzwasser', 'oel'],
      allowed: {},
      make: () => ({ fluid: 'wasser', mark: disp('ei', 'salzleicht') + disp('knetboot', 'salzleicht'), items: [{ kind: 'knetkugel', side: 'l' }, { kind: 'ei', side: 'l' }, { kind: 'eisen', side: 'r' }] }),
      solve: (items, tank) => {
        tank.fluid = 'salzleicht';
        const ei = items.find((o) => o.kind === 'ei'), k = items.find((o) => o.kind === 'knetkugel');
        k.kind = 'knetboot'; put(k, tank, 1); put(ei, tank, 0); ei.x = tank.left + 60; ei.y = (tank.top + tank.bottom) / 2 + 40;
      },
      check: ({ items, tank, held }) => {
        const ei = inTank(items, held, 'ei'), kn = items.find((o) => (o.kind === 'knetboot' || o.kind === 'knetkugel') && o.tank && o !== held), t = T('finale').texts;
        if (!ei || !kn) return { done: false, note: ei || kn ? t[0] : undefined };
        if (B().verdict(ei, tank.fluid) !== 'schwebt' || !free(ei, tank, items)) return { done: false, note: t[1] };
        if (!swims(kn, tank.fluid)) return { done: false, note: t[2] };
        const mark = disp('ei', 'salzleicht') + disp('knetboot', 'salzleicht'), r = risen(tank, items, held);
        const done = Math.abs(r - mark) < TOL && calm(items, held);
        return { done, note: done ? undefined : r < mark ? t[2] : t[3] };
      },
    },
  ];

  WW.buoyancy.LEVELS = LEVELS;
})(window.WW);
