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
      texts: ['Es läuft schon, aber noch ohne <b>Schalter</b>. Nimm ihn mit in den Kreis!'],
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
        return { done, note: full && !done ? LEVELS[3].texts[0] : undefined };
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
      check: (info) => ({ done: loads(info).length === 3 && enough(info) && ['lampe', 'ventilator'].every((k) => inLoop(info.main, k)) && info.main.path.filter((s) => s.part.kind === 'lampe').length === 2 }),
    },
  ];

  WW.garden = { LEVELS, plantAt, state };
})(window.WW);
