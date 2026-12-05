/* Wunderwelt – Rätsel für das Lichtlabor.
   Jedes Rätsel hat eine feste Lampe und feste Ziele. Die Ziele werden aus einer
   Musterlösung berechnet: Man legt die Lösung auf die Werkbank, verfolgt die
   Strahlen und setzt je Farbe ein Ziel in den Strahl. Das Kind muss dann
   Spiegel und Prismen so legen, dass jedes Ziel sein Licht bekommt. */
(function (WW) {
  'use strict';
  const PI = Math.PI;
  /* Mauer der Länge len, mittig bei (x, y); angle 0 = senkrecht */
  const wall = (x, y, len, angle = 0) => ({ kind: 'wand', x, y, angle, len, locked: true });

  /* Reihenfolge von leicht nach schwer. make(W, H) liefert Lampe, Musterlösung
     und die gewünschten Ziele (want: 'weiss' oder Farbname) für eine Werkbank W × H. */
  const LEVELS = [
    {
      id: 'spiegel', title: 'Um die Ecke',
      task: 'Das <b>Licht</b> soll ins <b>weiße Ziel</b>. Aber der Strahl läuft geradeaus an ihm vorbei.',
      hint: 'Stell einen <b>Spiegel</b> in den Strahl und dreh ihn so, dass er das Licht nach <b>oben</b> wirft.',
      allowed: { spiegel: 1 },
      make: (W, H) => ({
        lamp: { x: 70, y: H * 0.72, angle: 0 },
        solution: [{ kind: 'spiegel', x: W * 0.6, y: H * 0.72, angle: PI / 4 }],
        wants: [{ want: 'weiss' }], len: 96,
      }),
    },
    {
      id: 'zwei', title: 'Rot und Violett',
      task: 'Weißes Licht besteht aus <b>allen Regenbogenfarben</b>. Teile es und schicke <b>Rot</b> und <b>Violett</b> jedes in sein Ziel.',
      hint: 'Ein <b>Prisma</b> teilt das Licht in Farben auf. Stell es mitten in den Strahl, dann fächern sich die Farben auf.',
      allowed: { prisma: 1 },
      make: (W, H) => ({
        lamp: { x: 70, y: H * 0.28, angle: 0 },
        solution: [{ kind: 'prisma', x: W * 0.3, y: H * 0.28, angle: 0.3 }],
        wants: [{ want: 'rot' }, { want: 'violett' }], len: 70, cap: 330,
      }),
    },
    {
      id: 'drei', title: 'Drei Farben',
      task: 'Diesmal gibt es <b>drei Ziele</b>: Rot, Grün und Violett. Jede Farbe muss ins passende Ziel.',
      hint: 'Verschiebe das Prisma ein kleines Stück, bis alle drei Ziele leuchten. Die Ziele zeigen, wer getroffen ist.',
      allowed: { prisma: 1 },
      make: (W, H) => ({
        lamp: { x: 70, y: H * 0.28, angle: 0 },
        solution: [{ kind: 'prisma', x: W * 0.3, y: H * 0.28, angle: 0.3 }],
        wants: [{ want: 'rot' }, { want: 'gruen' }, { want: 'violett' }], len: 56, cap: 340,
      }),
    },
    {
      id: 'ecke', title: 'Spiegel und Prisma',
      task: 'Das Licht läuft nach rechts, aber die Ziele sind weiter <b>oben</b>. Wirf das Licht nach oben und teile es dann in <b>Rot, Grün und Violett</b>.',
      hint: 'Zuerst ein <b>Spiegel</b>, der das Licht nach oben lenkt. Dahinter ein <b>Prisma</b>, das du ein ganzes Stück <b>drehen</b> musst.',
      allowed: { spiegel: 1, prisma: 1 },
      make: (W, H) => ({
        lamp: { x: 70, y: H * 0.82, angle: 0 },
        solution: [
          { kind: 'spiegel', x: W * 0.28, y: H * 0.82, angle: PI / 4 },
          { kind: 'prisma', x: W * 0.28, y: H * 0.5, angle: 0.3 - PI / 2 },
        ],
        wants: [{ want: 'rot' }, { want: 'gruen' }, { want: 'violett' }], len: 56, cap: 300,
      }),
    },
    {
      id: 'regenbogen', title: 'Der ganze Regenbogen',
      task: 'Jetzt kommt das Schwerste: <b>Sechs Ziele</b>, sechs Farben. Jede Farbe muss genau in ihr Ziel.',
      hint: 'Die Farben liegen eng nebeneinander. Verschiebe das Prisma nur ganz <b>wenig</b>, und dreh es am Griff für feine Schritte.',
      allowed: { prisma: 1 },
      make: (W, H) => ({
        lamp: { x: 70, y: H * 0.25, angle: 0 },
        solution: [{ kind: 'prisma', x: W * 0.28, y: H * 0.25, angle: 0.3 }],
        wants: ['rot', 'orange', 'gelb', 'gruen', 'blau', 'violett'].map((want) => ({ want })), len: 60, cap: 400,
      }),
    },

    /* ---------- Teil 2: Hindernisse, Filter, Strahlteiler, Linse ---------- */
    {
      id: 'mauer', title: 'Hinter der Mauer',
      task: 'Eine hohe <b>Mauer</b> hält das Licht auf. Das <b>weiße Ziel</b> liegt oben rechts. Bring den Strahl an der Mauer vorbei!',
      hint: 'Du brauchst <b>zwei Spiegel</b>. Der erste wirft das Licht nach <b>oben</b>, der zweite dann nach <b>rechts</b> über die Mauer.',
      allowed: { spiegel: 2 },
      make: (W, H) => ({
        lamp: { x: 70, y: H * 0.8, angle: 0 },
        walls: [wall(W * 0.45, H * 0.69, H * 0.62)],
        solution: [{ kind: 'spiegel', x: W * 0.25, y: H * 0.8, angle: PI / 4 }, { kind: 'spiegel', x: W * 0.25, y: H * 0.2, angle: PI / 4 }],
        targets: [{ want: 'weiss', x: W * 0.82, y: H * 0.2, angle: 0, len: 80 }],
      }),
    },
    {
      id: 'rotglas', title: 'Das rote Glas',
      task: 'Das <b>Ziel</b> will <b>rotes</b> Licht, aber die Lampe leuchtet weiß. Mach das Licht rot und lenke es dann nach oben ins Ziel.',
      hint: 'Ein <b>Farbfilter</b> lässt nur seine eigene Farbe durch. Stell den <b>roten Filter</b> in den Strahl, dahinter einen <b>Spiegel</b>.',
      allowed: { 'filter-rot': 1, spiegel: 1 },
      make: (W, H) => ({
        lamp: { x: 70, y: H * 0.7, angle: 0 },
        solution: [{ kind: 'filter-rot', x: W * 0.2, y: H * 0.7, angle: 0 }, { kind: 'spiegel', x: W * 0.55, y: H * 0.7, angle: PI / 4 }],
        targets: [{ want: 'rot', x: W * 0.55, y: H * 0.2, angle: -PI / 2, len: 80 }],
      }),
    },
    {
      id: 'teiler', title: 'Der Strahlteiler',
      task: 'Es gibt <b>zwei weiße Ziele</b>, aber nur einen Strahl. Teile das Licht, damit <b>beide</b> leuchten.',
      hint: 'Ein <b>Strahlteiler</b> lässt die Hälfte des Lichts durch und wirft die andere Hälfte zur Seite. Stell ihn schräg in den Strahl.',
      allowed: { strahlteiler: 1 },
      make: (W, H) => ({
        lamp: { x: 70, y: H * 0.7, angle: 0 },
        solution: [{ kind: 'strahlteiler', x: W * 0.35, y: H * 0.7, angle: PI / 4 }],
        targets: [{ want: 'weiss', x: W * 0.8, y: H * 0.7, angle: 0, len: 80 }, { want: 'weiss', x: W * 0.35, y: H * 0.2, angle: -PI / 2, len: 80 }],
      }),
    },
    {
      id: 'spalt', title: 'Durch den Spalt',
      task: 'Zwei <b>Mauern</b> lassen nur einen schmalen <b>Spalt</b> frei. Schick das Licht genau hindurch ins weiße Ziel.',
      hint: 'Wirf das Licht mit dem ersten Spiegel nach <b>oben</b> und mit dem zweiten <b>in Höhe des Spalts</b> nach rechts. Der Spalt liegt in der Mitte zwischen den Mauern.',
      allowed: { spiegel: 2 },
      make: (W, H) => ({
        lamp: { x: 70, y: H * 0.8, angle: 0 },
        walls: [wall(W * 0.4, H * 0.775, H * 0.45), wall(W * 0.6, H * 0.225, H * 0.45)],
        solution: [{ kind: 'spiegel', x: W * 0.2, y: H * 0.8, angle: PI / 4 }, { kind: 'spiegel', x: W * 0.2, y: H * 0.5, angle: PI / 4 }],
        targets: [{ want: 'weiss', x: W * 0.9, y: H * 0.5, angle: 0, len: 80 }],
      }),
    },
    {
      id: 'farbwege', title: 'Zwei Farben, zwei Wege',
      task: 'Ein Ziel will <b>Rot</b>, das andere <b>Blau</b>. Du hast nur eine weiße Lampe. Teile das Licht und färbe jeden Strahl.',
      hint: 'Erst der <b>Strahlteiler</b>, dann in <b>jeden</b> der beiden Strahlen einen <b>Filter</b>: Rot für das rote Ziel, Blau für das blaue.',
      allowed: { strahlteiler: 1, 'filter-rot': 1, 'filter-blau': 1 },
      make: (W, H) => ({
        lamp: { x: 70, y: H * 0.7, angle: 0 },
        solution: [
          { kind: 'strahlteiler', x: W * 0.3, y: H * 0.7, angle: PI / 4 },
          { kind: 'filter-rot', x: W * 0.55, y: H * 0.7, angle: 0 },
          { kind: 'filter-blau', x: W * 0.3, y: H * 0.45, angle: PI / 2 },
        ],
        targets: [{ want: 'rot', x: W * 0.85, y: H * 0.7, angle: 0, len: 80 }, { want: 'blau', x: W * 0.3, y: H * 0.15, angle: -PI / 2, len: 80 }],
      }),
    },
    {
      id: 'linse', title: 'Licht sammeln',
      task: 'Die Lampe schickt <b>viele Strahlen</b>. Doch die Mauern lassen nur einen <b>winzigen Spalt</b> frei. Das Ziel braucht <b>alle fünf Strahlen</b>.',
      hint: 'Eine <b>Sammellinse</b> lenkt die Strahlen zueinander. Stell sie so in den Strahl, dass sich alle Strahlen <b>im Spalt</b> treffen. Der Treffpunkt liegt ein Stück hinter der Linse.',
      allowed: { sammellinse: 1 },
      make: (W, H) => ({
        lamp: { x: 70, y: H * 0.5, angle: 0, bundle: true },
        walls: [wall(W * 0.72, (H * 0.5 - 12) / 2, H * 0.5 - 12), wall(W * 0.72, (H * 0.5 + 12 + H) / 2, H * 0.5 - 12)],
        solution: [{ kind: 'sammellinse', x: W * 0.72 - 170, y: H * 0.5, angle: 0 }],
        targets: [{ want: 'weiss', x: W * 0.8, y: H * 0.5, angle: 0, len: 70, need: 5 }],
      }),
    },
    {
      id: 'zickzack', title: 'Der Zickzack-Weg',
      task: 'Mitten im Weg steht eine <b>dicke Mauer</b>. Das Ziel liegt direkt dahinter. Führe das Licht <b>oben herum</b>.',
      hint: 'Vier Spiegel: <b>hoch</b>, dann <b>nach rechts</b> über die Mauer, dann wieder <b>runter</b> und zuletzt <b>nach rechts</b> ins Ziel.',
      allowed: { spiegel: 4 },
      make: (W, H) => ({
        lamp: { x: 70, y: H * 0.5, angle: 0 },
        walls: [wall(W * 0.42, H * 0.5, H * 0.6)],
        solution: [
          { kind: 'spiegel', x: W * 0.2, y: H * 0.5, angle: PI / 4 },
          { kind: 'spiegel', x: W * 0.2, y: H * 0.1, angle: PI / 4 },
          { kind: 'spiegel', x: W * 0.64, y: H * 0.1, angle: -PI / 4 },
          { kind: 'spiegel', x: W * 0.64, y: H * 0.5, angle: -PI / 4 },
        ],
        targets: [{ want: 'weiss', x: W * 0.9, y: H * 0.5, angle: 0, len: 80 }],
      }),
    },
    {
      id: 'prismamauer', title: 'Farben hinter der Mauer',
      task: 'Eine <b>Mauer</b> versperrt den Weg. Hinter ihr warten die Ziele <b>Rot</b>, <b>Grün</b> und <b>Violett</b>. Lenke das Licht herum und teile es in Farben.',
      hint: 'Ein <b>Spiegel</b> bringt das Licht nach oben und am Ende steht das <b>Prisma</b>. Drehe das Prisma ein Stück, bis alle drei Ziele leuchten.',
      allowed: { spiegel: 1, prisma: 1 },
      make: (W, H) => ({
        lamp: { x: 70, y: H * 0.82, angle: 0 },
        walls: [wall(W * 0.42, H * 0.82, H * 0.3)],
        solution: [
          { kind: 'spiegel', x: W * 0.28, y: H * 0.82, angle: PI / 4 },
          { kind: 'prisma', x: W * 0.28, y: H * 0.5, angle: 0.3 - PI / 2 },
        ],
        wants: [{ want: 'rot' }, { want: 'gruen' }, { want: 'violett' }], len: 56, cap: 300,
      }),
    },
    {
      id: 'zweiwege', title: 'Zwei Wege um die Mauer',
      task: 'Beide <b>weißen Ziele</b> liegen weit weg, und in der Mitte steht eine <b>Mauer</b>. Teile den Strahl und führe <b>beide Hälften</b> ans Ziel.',
      hint: 'Der <b>Strahlteiler</b> macht aus einem Strahl zwei. Den einen wirfst du mit einem Spiegel nach rechts oben, den anderen mit <b>zwei Spiegeln</b> an der Mauer vorbei nach unten.',
      allowed: { strahlteiler: 1, spiegel: 3 },
      make: (W, H) => ({
        lamp: { x: 70, y: H * 0.5, angle: 0 },
        walls: [wall(W * 0.55, H * 0.5, H * 0.3)],
        solution: [
          { kind: 'strahlteiler', x: W * 0.2, y: H * 0.5, angle: PI / 4 },
          { kind: 'spiegel', x: W * 0.2, y: H * 0.1, angle: PI / 4 },
          { kind: 'spiegel', x: W * 0.35, y: H * 0.5, angle: -PI / 4 },
          { kind: 'spiegel', x: W * 0.35, y: H * 0.85, angle: -PI / 4 },
        ],
        targets: [{ want: 'weiss', x: W * 0.85, y: H * 0.1, angle: 0, len: 80 }, { want: 'weiss', x: W * 0.85, y: H * 0.85, angle: 0, len: 80 }],
      }),
    },
    {
      id: 'finale', title: 'Das große Finale',
      task: 'Jetzt kommt alles zusammen! Das <b>blaue</b> Ziel oben will blaues Licht. Außerdem wollen <b>Rot</b> und <b>Violett</b> ihr Licht. Nutze alle Teile.',
      hint: 'Der <b>Strahlteiler</b> macht zwei Strahlen. Der obere geht über einen <b>Spiegel</b> und durch den <b>blauen Filter</b>. Der andere läuft durch das <b>Prisma</b>, das du ein wenig drehst.',
      allowed: { strahlteiler: 1, spiegel: 1, 'filter-blau': 1, prisma: 1 },
      make: (W, H) => ({
        lamp: { x: 70, y: H * 0.5, angle: 0 },
        solution: [
          { kind: 'strahlteiler', x: W * 0.2, y: H * 0.5, angle: PI / 4 },
          { kind: 'spiegel', x: W * 0.2, y: H * 0.12, angle: PI / 4 },
          { kind: 'filter-blau', x: W * 0.45, y: H * 0.12, angle: 0 },
          { kind: 'prisma', x: W * 0.4, y: H * 0.5, angle: 0.3 },
        ],
        targets: [{ want: 'blau', x: W * 0.88, y: H * 0.12, angle: 0, len: 80 }],
        wants: [{ want: 'rot' }, { want: 'violett' }], len: 60, cap: 330,
      }),
    },
  ];

  /* Baut ein Rätsel für eine Werkbank der Größe W × H:
     lamp, targets (alle fest), solution (nur zum Prüfen), allowed. */
  function build(def, W, H) {
    const O = WW.optics, spec = def.make(W, H);
    const lamp = { kind: 'lampe', light: 'weiss', bundle: false, angle: 0, ...spec.lamp, locked: true };
    const solution = spec.solution.map((o) => ({ ...o }));
    const walls = (spec.walls || []).map((w) => ({ ...w }));
    const rays = O.trace([lamp, ...walls, ...solution], [0, 0, W, H]);
    /* Letzte Strecke je Farbe = der Strahl, der am Ende bis zum Rand läuft */
    const last = (w) => {
      const color = w === 'weiss' ? O.WHITE : O.SPECTRUM[O.TARGET_KEYS.indexOf(w)].color;
      return rays.filter((r) => r.color === color && r.white === (w === 'weiss')).sort((a, b) => b.dist - a.dist)[0];
    };
    const found = (spec.wants || []).map((w) => ({ w: w.want, r: last(w.want) })).filter((f) => f.r);
    const lens = found.map((f) => Math.hypot(f.r.b[0] - f.r.a[0], f.r.b[1] - f.r.a[1]));
    const D = Math.min(spec.cap || 400, 0.8 * Math.min(...lens));
    let targets = found.map((f) => {
      const dx = f.r.b[0] - f.r.a[0], dy = f.r.b[1] - f.r.a[1], l = Math.hypot(dx, dy);
      return { kind: 'ziel-' + f.w, x: f.r.a[0] + (dx / l) * D, y: f.r.a[1] + (dy / l) * D, angle: Math.atan2(dy, dx), len: spec.len, locked: true };
    });
    /* Nachbarn dürfen sich nicht überlappen: Länge nach dem engsten Abstand */
    if (targets.length > 1) {
      let gap = Infinity;
      for (let i = 0; i < targets.length; i++) for (let j = i + 1; j < targets.length; j++) gap = Math.min(gap, Math.hypot(targets[i].x - targets[j].x, targets[i].y - targets[j].y));
      const len = Math.max(20, Math.min(spec.len, gap * 0.9));
      targets.forEach((t) => { t.len = len; });
    }
    /* Ziele mit festem Ort (kind, Lage und Länge stehen in der Stufe) */
    targets = targets.concat((spec.targets || []).map((t) => ({ kind: 'ziel-' + t.want, x: t.x, y: t.y, angle: t.angle, len: t.len, need: t.need, locked: true })));
    return { lamp, targets, walls, solution, allowed: def.allowed };
  }

  /* Sind alle Ziele mit dem richtigen Licht getroffen? */
  const solved = (rays, targets) => targets.length > 0 && targets.every((t) => rays.targets.get(t) === 'ok');

  WW.puzzles = { LEVELS, build, solved };
})(window.WW);
