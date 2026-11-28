/* Wunderwelt – Rätsel für das Schwimmlabor (Stufen für WW.lab.riddles, js/lab.js).
   Eine Stufe ist { id, title, task, hint, allowed, win?, texts?, make(), solve(items, tank), check(info) }.
   make() liefert den Aufbau: fluid (Füllung des Beckens) und items [{ kind, side }]: die festen
     Dinge, die links ('l') oder rechts ('r') vom Becken auf dem Tisch liegen. Das Kind darf sie
     verschieben und umformen, aber nicht wegwerfen. Es gibt kein Inventar (allowed: {}).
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
  const put = (o, tank, i) => { o.tank = true; o.x = tank.left + 70 + i * 110; o.y = tank.top + 40; o.vy = 0; };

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
        return { done, note: inside && !done ? LEVELS[1].texts[0] : undefined };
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
        return { done, note: inside && !done ? LEVELS[2].texts[0] : undefined };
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
        return { ...r, done: all && tank.fluid === 'salzwasser', note: all && tank.fluid !== 'salzwasser' ? LEVELS[3].texts[0] : undefined };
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
        const v = Bu.verdict(o, tank.fluid), t = LEVELS[4].texts;
        if (v === 'schwimmt') return { done: false, note: t[0] };
        if (v === 'sinkt') return { done: false, note: t[1] };
        const k = Bu.KINDS.uboot, level = Bu.level(tank, items);
        const free = Bu.submerged(o, level) >= k.area - 1e-6 && o.y + k.h / 2 < tank.bottom - 2 && Math.abs(o.vy) < 3;
        return { done: free, note: free ? undefined : t[2] };
      },
    },
  ];

  WW.buoyancy.LEVELS = LEVELS;
})(window.WW);
