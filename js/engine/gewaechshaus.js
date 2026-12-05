/* Wunderwelt – Gewächshaus im Tüftler-Raum: Strom für Licht und Wind einer Pflanze bauen.
   Nutzt die Werkbank des Stromlabors (WW.circuit.play) mit eigenen Stufen (gleicher Aufbau wie
   js/engine/circuit-puzzles.js: make(W, H) → { parts, wires, solve }, check(info) → { done, note? }).
   Die Pflanze steht fest rechts auf dem Brett (plantAt). Sie braucht Licht (Lampe) und Wind (Ventilator):
   Ein Teil im Kreis „genügt“, wenn seine Stärke 1 erreicht (eine Batterie je Verbraucher im Kreis).
   state(parts, res) liefert { light, wind } (je 0 … 1,5) für das Bild der Pflanze. */
(function (WW) {
  'use strict';

  const part = (kind, x, y, extra) => ({ kind, x, y, rot: 0, on: false, ...extra });
  const wire = (a, ai, b, bi) => ({ a: [a, ai], b: [b, bi] });
  const plantAt = (W, H) => ({ x: W * 0.8, y: H * 0.93 });

  const live = (info, kind) => Math.max(0, ...info.parts.filter((p) => p.kind === kind).map((p) => info.res.live.get(p) || 0));
  const state = (parts, res) => ({
    light: Math.max(0, ...parts.filter((p) => p.kind === 'lampe').map((p) => res.live.get(p) || 0)),
    wind: Math.max(0, ...parts.filter((p) => p.kind === 'ventilator').map((p) => res.live.get(p) || 0)),
  });
  /* Alle Lampen und Ventilatoren des Bretts genügen? */
  const enough = (info) => info.parts.filter((p) => p.kind === 'lampe' || p.kind === 'ventilator').every((p) => (info.res.live.get(p) || 0) >= 1);
  const inLoop = (m, kind) => !!m && m.state === 'fliesst' && m.path.some((s) => s.part.kind === kind);
  const loads = (info) => info.parts.filter((p) => p.kind === 'lampe' || p.kind === 'ventilator');
  const count = (m, kind) => (m ? m.path.filter((s) => s.part.kind === kind).length : 0);
  /* Der fließende Kreis, in dem ein Teil dieser Art hängt (mehrere Kreise möglich) */
  const loopWith = (info, kind) => info.res.loops.find((l) => l.state === 'fliesst' && l.path.some((s) => s.part.kind === kind)) || null;
  const has = (l, kind) => !!l && l.path.some((s) => s.part.kind === kind);
  const dark = (info, kind) => info.parts.filter((p) => p.kind === kind).every((p) => !(info.res.live.get(p) > 0));

  /* Feste Hinweise einzelner Stufen (werden mit vorgelesen) */
  const NOTE = {
    schalter: 'Es läuft schon, aber noch ohne <b>Schalter</b>. Nimm ihn mit in den Kreis!',
    metall: 'Es leuchtet schon. Aber setz die <b>Büroklammer</b> in die Lücke und lass das Kabel weg!',
    getrennt: 'Licht und Wind laufen. Aber jeder soll einen <b>eigenen Kreis</b> mit einem <b>eigenen Schalter</b> haben.',
    dreiSchalter: 'Es läuft schon, aber noch ohne <b>Schalter</b>. Nimm ihn mit in den Kreis!',
  };

  const LEVELS = [
    {
      id: 'licht', title: 'Licht für die Pflanze',
      task: 'Die Pflanze steht im Dunkeln und lässt die Blätter hängen. Verbinde <b>Batterie</b> und <b>Lampe</b>, damit sie Licht bekommt.',
      hint: 'Zieh ein Kabel vom <b>Pluspol</b> (+) der Batterie zur Lampe und ein zweites zurück zum <b>Minuspol</b> (−).',
      win: '⭐ Geschafft! Die Lampe leuchtet, und die Pflanze richtet sich auf. Pflanzen brauchen Licht zum Wachsen.',
      allowed: {},
      make: (W, H) => {
        const bat = part('batterie', W * 0.2, H * 0.72), lamp = part('lampe', W * 0.8, H * 0.28);
        return { parts: [bat, lamp], wires: [], solve: () => ({ parts: [], wires: [wire(bat, 1, lamp, 0), wire(lamp, 1, bat, 0)] }) };
      },
      check: (info) => ({ done: live(info, 'lampe') >= 1 }),
    },
    {
      id: 'wind', title: 'Wind für die Pflanze',
      task: 'Draußen weht der Wind und macht den Stängel kräftig. Hier drinnen muss der <b>Ventilator</b> das übernehmen. Bring ihn zum <b>Drehen</b>.',
      hint: 'Der Ventilator ist ein Verbraucher wie die Lampe. Er braucht einen <b>Kreis</b> mit der Batterie.',
      win: '⭐ Geschafft! Der Ventilator dreht sich und macht Wind. Die Pflanze wiegt sich hin und her.',
      allowed: {},
      make: (W, H) => {
        const bat = part('batterie', W * 0.2, H * 0.72), fan = part('ventilator', W * 0.55, H * 0.7);
        return { parts: [bat, fan], wires: [], solve: () => ({ parts: [], wires: [wire(bat, 1, fan, 0), wire(fan, 1, bat, 0)] }) };
      },
      check: (info) => ({ done: live(info, 'ventilator') >= 1 }),
    },
    {
      id: 'aus', title: 'Der Schalter ist aus',
      task: 'Hier hat schon jemand alles verkabelt. Trotzdem bleibt die Pflanze im Dunkeln. <b>Woran liegt das?</b> Bring die Lampe zum Leuchten.',
      hint: 'Der <b>Schalter</b> ist aus. Dann ist der Weg unterbrochen. Tipp ihn an und schalte ihn <b>ein</b>.',
      win: '⭐ Geschafft! Ein Schalter, der aus ist, unterbricht den Kreis. Erst wenn er an ist, fließt der Strom.',
      allowed: {},
      make: (W, H) => {
        const bat = part('batterie', W * 0.15, H * 0.72), sw = part('schalter', W * 0.45, H * 0.72), lamp = part('lampe', W * 0.8, H * 0.28);
        return {
          parts: [bat, sw, lamp],
          wires: [wire(bat, 1, sw, 0), wire(sw, 1, lamp, 0), wire(lamp, 1, bat, 0)],
          solve: () => { sw.on = true; return { parts: [], wires: [] }; },
        };
      },
      check: (info) => ({ done: live(info, 'lampe') >= 1 }),
    },
    {
      id: 'metall', title: 'Die Lücke im Kreis',
      task: 'Im Kreis fehlt ein Stück. Du hast <b>eine Büroklammer</b> und <b>einen Radiergummi</b>. Eins von beiden lässt den Strom durch. Bring die Lampe zum Leuchten.',
      hint: '<b>Metall</b> leitet den Strom, <b>Gummi</b> nicht. Leg die Büroklammer in die Lücke zwischen Lampe und Batterie. Verbinde sie mit beiden.',
      win: '⭐ Geschafft! Metall ist ein <b>Leiter</b>, Gummi ein <b>Nichtleiter</b>. Darum ist ein Kabel mit Gummi umhüllt.',
      texts: [NOTE.metall],
      allowed: { klammer: 1, gummi: 1 },
      make: (W, H) => {
        const bat = part('batterie', W * 0.2, H * 0.72), lamp = part('lampe', W * 0.8, H * 0.28);
        return {
          parts: [bat, lamp], wires: [wire(bat, 1, lamp, 0)],
          solve: () => { const k = part('klammer', W * 0.5, H * 0.5); return { parts: [k], wires: [wire(lamp, 1, k, 0), wire(k, 1, bat, 0)] }; },
        };
      },
      check: (info) => {
        const lit = live(info, 'lampe') >= 1, done = lit && inLoop(info.main, 'klammer');
        return { done, note: lit && !done ? NOTE.metall : undefined };
      },
    },
    {
      id: 'hell', title: 'Extra hell',
      task: 'Die Pflanze mag es richtig hell. Die Lampe soll <b>heller als sonst</b> leuchten. Du hast eine <b>zweite Batterie</b>.',
      hint: 'Setz die zweite Batterie <b>hintereinander</b> in den Kreis: Plus der einen an Minus der anderen. Mehr Batterien geben der Lampe mehr Kraft.',
      win: '⭐ Geschafft! Zwei Batterien hintereinander geben mehr Kraft. Darum leuchtet die Lampe heller.',
      allowed: { batterie: 1 },
      make: (W, H) => {
        const bat = part('batterie', W * 0.15, H * 0.72), lamp = part('lampe', W * 0.8, H * 0.28);
        return {
          parts: [bat, lamp], wires: [],
          solve: () => { const b = part('batterie', W * 0.4, H * 0.3); return { parts: [b], wires: [wire(bat, 1, lamp, 0), wire(lamp, 1, b, 0), wire(b, 1, bat, 0)] }; },
        };
      },
      check: (info) => ({ done: live(info, 'lampe') > 1.2 }),
    },
    {
      id: 'heiss', title: 'Zu heiß!',
      task: 'Im Gewächshaus ist es heiß, und die Lampe macht es noch wärmer. Die <b>Lampe soll aus</b> bleiben. Nur der <b>Ventilator</b> soll voll drehen und die Pflanze kühlen.',
      hint: 'Lass die Lampe einfach <b>außerhalb</b> des Kreises. Verbinde nur Batterie und Ventilator.',
      win: '⭐ Geschafft! Der Ventilator kühlt, die Lampe bleibt aus. Nur Teile im Kreis bekommen Strom.',
      allowed: {},
      make: (W, H) => {
        const bat = part('batterie', W * 0.15, H * 0.72), lamp = part('lampe', W * 0.8, H * 0.28), fan = part('ventilator', W * 0.5, H * 0.7);
        return { parts: [bat, lamp, fan], wires: [], solve: () => ({ parts: [], wires: [wire(bat, 1, fan, 0), wire(fan, 1, bat, 0)] }) };
      },
      check: (info) => ({ done: live(info, 'ventilator') >= 1 && dark(info, 'lampe') }),
    },
    {
      id: 'halbe', title: 'Nur halbe Kraft',
      task: 'Lampe und Ventilator sind schon verkabelt, aber der Kreis ist noch <b>offen</b>. Schließ ihn so, dass beide <b>voll</b> arbeiten. Du hast eine <b>zweite Batterie</b>.',
      hint: 'Schließ den Kreis erst mal mit einem Kabel und sieh dir an, wie schwach alles ist. Dann setz die <b>zweite Batterie</b> in die Lücke.',
      win: '⭐ Geschafft! Zwei Verbraucher teilen sich den Strom einer Batterie. Mit zwei Batterien arbeiten beide voll.',
      allowed: { batterie: 1 },
      make: (W, H) => {
        const bat = part('batterie', W * 0.15, H * 0.72), lamp = part('lampe', W * 0.8, H * 0.28), fan = part('ventilator', W * 0.55, H * 0.7);
        return {
          parts: [bat, lamp, fan], wires: [wire(bat, 1, lamp, 0), wire(lamp, 1, fan, 0)],
          solve: () => { const b = part('batterie', W * 0.35, H * 0.3); return { parts: [b], wires: [wire(fan, 1, b, 0), wire(b, 1, bat, 0)] }; },
        };
      },
      check: (info) => ({ done: enough(info) && inLoop(info.main, 'lampe') && inLoop(info.main, 'ventilator') }),
    },
    {
      id: 'beides', title: 'Licht und Wind zusammen',
      task: 'Jetzt soll die Pflanze <b>Licht und Wind</b> bekommen. Beide sollen <b>voll</b> arbeiten: Die Lampe leuchtet hell und der Ventilator dreht schnell. Du hast eine <b>zweite Batterie</b>.',
      hint: 'Leg <b>Lampe und Ventilator hintereinander</b> in einen Kreis. Sie teilen sich den Strom, darum braucht der Kreis <b>zwei Batterien</b>. Setz sie nacheinander dazu.',
      win: '⭐ Geschafft! Zwei Teile im Kreis teilen sich den Strom. Mit zwei Batterien arbeiten beide voll.',
      allowed: { batterie: 1 },
      make: (W, H) => {
        const bat = part('batterie', W * 0.15, H * 0.72), lamp = part('lampe', W * 0.8, H * 0.28), fan = part('ventilator', W * 0.55, H * 0.7);
        return {
          parts: [bat, lamp, fan], wires: [],
          solve: () => { const b = part('batterie', W * 0.35, H * 0.3); return { parts: [b], wires: [wire(bat, 1, lamp, 0), wire(lamp, 1, fan, 0), wire(fan, 1, b, 0), wire(b, 1, bat, 0)] }; },
        };
      },
      check: (info) => ({ done: enough(info) && inLoop(info.main, 'lampe') && inLoop(info.main, 'ventilator') }),
    },
    {
      id: 'schalter', title: 'Alles mit einem Schalter',
      task: 'Die Pflanze soll <b>Licht und Wind</b> bekommen, und du willst alles mit <b>einem Schalter</b> an- und ausmachen. Lampe und Ventilator sollen <b>voll</b> arbeiten.',
      hint: 'Der <b>Schalter</b> gehört mit in den Kreis. Du brauchst <b>zwei Batterien</b>. Zum Schluss den Schalter antippen.',
      win: '⭐ Geschafft! Ein Schalter im Kreis schaltet alles zugleich an und aus.',
      texts: [NOTE.schalter],
      allowed: { batterie: 1, schalter: 1 },
      make: (W, H) => {
        const bat = part('batterie', W * 0.15, H * 0.72), lamp = part('lampe', W * 0.8, H * 0.28), fan = part('ventilator', W * 0.55, H * 0.7);
        return {
          parts: [bat, lamp, fan], wires: [],
          solve: () => {
            const b = part('batterie', W * 0.3, H * 0.3), sw = part('schalter', W * 0.5, H * 0.28, { on: true });
            return { parts: [b, sw], wires: [wire(bat, 1, lamp, 0), wire(lamp, 1, fan, 0), wire(fan, 1, sw, 0), wire(sw, 1, b, 0), wire(b, 1, bat, 0)] };
          },
        };
      },
      check: (info) => {
        const full = enough(info) && inLoop(info.main, 'lampe') && inLoop(info.main, 'ventilator');
        const done = full && inLoop(info.main, 'schalter');
        return { done, note: full && !done ? NOTE.schalter : undefined };
      },
    },
    {
      id: 'drei', title: 'Das große Gewächshaus',
      task: 'Im großen Gewächshaus hängen <b>zwei Lampen</b> und ein <b>Ventilator</b>. Alle drei sollen <b>voll</b> arbeiten. Du hast <b>zwei weitere Batterien</b>.',
      hint: 'Je Verbraucher im Kreis braucht es eine Batterie. Bei <b>drei Verbrauchern</b> sind es <b>drei Batterien</b>. Leg alles hintereinander in einen Kreis.',
      win: '⭐ Geschafft! Drei Verbraucher, drei Batterien: Alle arbeiten voll. Die Pflanze blüht!',
      allowed: { batterie: 2 },
      make: (W, H) => {
        const bat = part('batterie', W * 0.12, H * 0.72), lamp = part('lampe', W * 0.8, H * 0.28), lamp2 = part('lampe', W * 0.55, H * 0.28), fan = part('ventilator', W * 0.55, H * 0.7);
        return {
          parts: [bat, lamp, lamp2, fan], wires: [],
          solve: () => {
            const b2 = part('batterie', W * 0.3, H * 0.28), b3 = part('batterie', W * 0.3, H * 0.5);
            return { parts: [b2, b3], wires: [wire(bat, 1, lamp, 0), wire(lamp, 1, lamp2, 0), wire(lamp2, 1, fan, 0), wire(fan, 1, b2, 0), wire(b2, 1, b3, 0), wire(b3, 1, bat, 0)] };
          },
        };
      },
      check: (info) => ({ done: loads(info).length === 3 && enough(info) && ['lampe', 'ventilator'].every((k) => inLoop(info.main, k)) && count(info.main, 'lampe') === 2 }),
    },
    {
      id: 'getrennt', title: 'Zwei Kreise, zwei Schalter',
      task: 'Die Pflanze soll <b>Licht</b> und <b>Wind</b> getrennt bekommen. Baue <b>zwei Kreise</b>: einen mit Lampe, einen mit Ventilator. Jeder bekommt <b>seinen eigenen Schalter</b>. Beide Batterien sind schon da.',
      hint: 'Jeder Kreis braucht eine <b>eigene Batterie</b>. Verbinde Batterie, Schalter und Lampe zu einem Kreis. Mach dasselbe mit Batterie, Schalter und Ventilator. Schalte beide Schalter ein.',
      win: '⭐ Geschafft! Zwei getrennte Kreise: Jeden Schalter kannst du allein an- und ausmachen.',
      texts: [NOTE.getrennt],
      allowed: { schalter: 2 },
      make: (W, H) => {
        const ba = part('batterie', W * 0.12, H * 0.28), bb = part('batterie', W * 0.12, H * 0.72), lamp = part('lampe', W * 0.8, H * 0.28), fan = part('ventilator', W * 0.55, H * 0.72);
        return {
          parts: [ba, bb, lamp, fan], wires: [],
          solve: () => {
            const s1 = part('schalter', W * 0.4, H * 0.28, { on: true }), s2 = part('schalter', W * 0.32, H * 0.72, { on: true });
            return { parts: [s1, s2], wires: [wire(ba, 1, s1, 0), wire(s1, 1, lamp, 0), wire(lamp, 1, ba, 0), wire(bb, 1, s2, 0), wire(s2, 1, fan, 0), wire(fan, 1, bb, 0)] };
          },
        };
      },
      check: (info) => {
        const a = loopWith(info, 'lampe'), b = loopWith(info, 'ventilator');
        const full = enough(info) && !!a && !!b;
        const done = full && a !== b && has(a, 'schalter') && has(b, 'schalter');
        return { done, note: full && !done ? NOTE.getrennt : undefined };
      },
    },
    {
      id: 'zweiwind', title: 'Zwei Ventilatoren',
      task: 'Es ist ein heißer Tag. Die Pflanze braucht <b>eine Lampe</b> und <b>zwei Ventilatoren</b>, alle <b>voll</b>. Dazu soll <b>ein Schalter</b> alles ausmachen. Du hast <b>zwei weitere Batterien</b> und den Schalter.',
      hint: 'Drei Verbraucher brauchen <b>drei Batterien</b> in einem Kreis. Der <b>Schalter</b> kommt mit in den Kreis. Zum Schluss einschalten.',
      win: '⭐ Geschafft! Ein Schalter stoppt Licht und beide Ventilatoren. Drei Verbraucher teilen sich drei Batterien.',
      texts: [NOTE.dreiSchalter],
      allowed: { batterie: 2, schalter: 1 },
      make: (W, H) => {
        const bat = part('batterie', W * 0.12, H * 0.72), lamp = part('lampe', W * 0.8, H * 0.28), f1 = part('ventilator', W * 0.55, H * 0.72), f2 = part('ventilator', W * 0.55, H * 0.28);
        return {
          parts: [bat, lamp, f1, f2], wires: [],
          solve: () => {
            const b2 = part('batterie', W * 0.3, H * 0.28), b3 = part('batterie', W * 0.3, H * 0.5), sw = part('schalter', W * 0.12, H * 0.4, { on: true });
            return { parts: [b2, b3, sw], wires: [wire(bat, 1, lamp, 0), wire(lamp, 1, f1, 0), wire(f1, 1, f2, 0), wire(f2, 1, b2, 0), wire(b2, 1, b3, 0), wire(b3, 1, sw, 0), wire(sw, 1, bat, 0)] };
          },
        };
      },
      check: (info) => {
        const full = loads(info).length === 3 && enough(info) && inLoop(info.main, 'lampe') && count(info.main, 'ventilator') === 2;
        const done = full && inLoop(info.main, 'schalter');
        return { done, note: full && !done ? NOTE.dreiSchalter : undefined };
      },
    },
    {
      id: 'knapp', title: 'Zu wenig Batterien',
      task: 'Hier hängen <b>zwei Lampen</b> und <b>zwei Ventilatoren</b>. Du hast aber nur <b>drei Batterien</b>. Lass <b>beide Lampen</b> und <b>einen</b> Ventilator <b>voll</b> arbeiten. Der andere Ventilator bleibt <b>aus</b>.',
      hint: 'Drei Batterien reichen für <b>drei Verbraucher</b>. Such dir einen Ventilator aus. Der andere bleibt <b>außerhalb</b> des Kreises.',
      win: '⭐ Geschafft! Du hast gut geplant: Drei Batterien versorgen genau drei Verbraucher. Der vierte bleibt aus.',
      allowed: { batterie: 2 },
      make: (W, H) => {
        const bat = part('batterie', W * 0.12, H * 0.72), lamp = part('lampe', W * 0.8, H * 0.28), lamp2 = part('lampe', W * 0.55, H * 0.28), fan = part('ventilator', W * 0.55, H * 0.7), fan2 = part('ventilator', W * 0.33, H * 0.72);
        return {
          parts: [bat, lamp, lamp2, fan, fan2], wires: [],
          solve: () => {
            const b2 = part('batterie', W * 0.3, H * 0.28), b3 = part('batterie', W * 0.3, H * 0.5);
            return { parts: [b2, b3], wires: [wire(bat, 1, lamp, 0), wire(lamp, 1, lamp2, 0), wire(lamp2, 1, fan, 0), wire(fan, 1, b2, 0), wire(b2, 1, b3, 0), wire(b3, 1, bat, 0)] };
          },
        };
      },
      check: (info) => {
        const lamps = info.parts.filter((p) => p.kind === 'lampe'), fans = info.parts.filter((p) => p.kind === 'ventilator');
        const on = (p) => (info.res.live.get(p) || 0) >= 1, off = (p) => !(info.res.live.get(p) > 0);
        return { done: lamps.every(on) && fans.filter(on).length === 1 && fans.filter(off).length === 1 };
      },
    },
    {
      id: 'zweischalter', title: 'Licht-Schalter und Wind-Schalter',
      task: 'Zwei Lampen und ein Ventilator, alle <b>voll</b>. Das <b>Licht</b> und der <b>Wind</b> sollen <b>getrennte Kreise</b> mit je <b>einem Schalter</b> haben. Zwei Batterien sind da. Du hast <b>eine weitere Batterie</b> und <b>zwei Schalter</b>.',
      hint: 'Zwei Lampen brauchen <b>zwei Batterien</b> in ihrem Kreis, der Ventilator <b>eine</b>. Verteile die drei Batterien richtig. Beide Schalter einschalten.',
      win: '⭐ Geschafft! Du hast den Strom klug verteilt: zwei Batterien fürs Licht, eine für den Wind, jedes mit eigenem Schalter.',
      texts: [NOTE.getrennt],
      allowed: { batterie: 1, schalter: 2 },
      make: (W, H) => {
        const ba = part('batterie', W * 0.12, H * 0.28), bb = part('batterie', W * 0.12, H * 0.72), lamp = part('lampe', W * 0.8, H * 0.28), lamp2 = part('lampe', W * 0.55, H * 0.28), fan = part('ventilator', W * 0.55, H * 0.72);
        return {
          parts: [ba, bb, lamp, lamp2, fan], wires: [],
          solve: () => {
            const c = part('batterie', W * 0.32, H * 0.5), sa = part('schalter', W * 0.32, H * 0.28, { on: true }), sb = part('schalter', W * 0.32, H * 0.72, { on: true });
            return { parts: [c, sa, sb], wires: [wire(ba, 1, sa, 0), wire(sa, 1, lamp2, 0), wire(lamp2, 1, lamp, 0), wire(lamp, 1, c, 0), wire(c, 1, ba, 0), wire(bb, 1, sb, 0), wire(sb, 1, fan, 0), wire(fan, 1, bb, 0)] };
          },
        };
      },
      check: (info) => {
        const a = loopWith(info, 'lampe'), b = loopWith(info, 'ventilator');
        const full = enough(info) && !!a && !!b;
        const done = full && a !== b && count(a, 'lampe') === 2 && has(a, 'schalter') && has(b, 'schalter');
        return { done, note: full && !done ? NOTE.getrennt : undefined };
      },
    },
    {
      id: 'super', title: 'Das Super-Gewächshaus',
      task: 'Die Königsaufgabe: <b>zwei Lampen</b> und <b>zwei Ventilatoren</b> arbeiten alle <b>voll</b>. Ein <b>Schalter</b> macht alles zugleich aus. Du hast <b>drei weitere Batterien</b> und den Schalter.',
      hint: 'Vier Verbraucher brauchen <b>vier Batterien</b> in einem Kreis. Leg alles <b>hintereinander</b>: immer Plus an Minus. Der <b>Schalter</b> kommt mit in den Kreis.',
      win: '⭐ Geschafft! Vier Verbraucher, vier Batterien und ein Schalter. Du bist ein echter Gewächshaus-Tüftler!',
      texts: [NOTE.schalter],
      allowed: { batterie: 3, schalter: 1 },
      make: (W, H) => {
        const bat = part('batterie', W * 0.12, H * 0.72), lamp = part('lampe', W * 0.8, H * 0.28), lamp2 = part('lampe', W * 0.55, H * 0.28), fan = part('ventilator', W * 0.55, H * 0.7), fan2 = part('ventilator', W * 0.33, H * 0.72);
        return {
          parts: [bat, lamp, lamp2, fan, fan2], wires: [],
          solve: () => {
            const b2 = part('batterie', W * 0.32, H * 0.5), b3 = part('batterie', W * 0.32, H * 0.28), b4 = part('batterie', W * 0.12, H * 0.5), sw = part('schalter', W * 0.12, H * 0.28, { on: true });
            return { parts: [b2, b3, b4, sw], wires: [wire(bat, 1, lamp, 0), wire(lamp, 1, lamp2, 0), wire(lamp2, 1, fan, 0), wire(fan, 1, fan2, 0), wire(fan2, 1, b2, 0), wire(b2, 1, b3, 0), wire(b3, 1, b4, 0), wire(b4, 1, sw, 0), wire(sw, 1, bat, 0)] };
          },
        };
      },
      check: (info) => {
        const full = loads(info).length === 4 && enough(info) && count(info.main, 'lampe') === 2 && count(info.main, 'ventilator') === 2;
        const done = full && inLoop(info.main, 'schalter');
        return { done, note: full && !done ? NOTE.schalter : undefined };
      },
    },
  ];

  WW.garden = { LEVELS, plantAt, state };
})(window.WW);
