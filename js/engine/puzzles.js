/* Wunderwelt – Rätsel für das Lichtlabor.
   Jedes Rätsel hat eine feste Lampe und feste Ziele. Die Ziele werden aus einer
   Musterlösung berechnet: Man legt die Lösung auf die Werkbank, verfolgt die
   Strahlen und setzt je Farbe ein Ziel in den Strahl. Das Kind muss dann
   Spiegel und Prismen so legen, dass jedes Ziel sein Licht bekommt. */
(function (WW) {
  'use strict';
  const PI = Math.PI;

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
  ];

  /* Baut ein Rätsel für eine Werkbank der Größe W × H:
     lamp, targets (alle fest), solution (nur zum Prüfen), allowed. */
  function build(def, W, H) {
    const O = WW.optics, spec = def.make(W, H);
    const lamp = { kind: 'lampe', light: 'weiss', bundle: false, angle: 0, ...spec.lamp, locked: true };
    const solution = spec.solution.map((o) => ({ ...o }));
    const rays = O.trace([lamp, ...solution], [0, 0, W, H]);
    /* Letzte Strecke je Farbe = der Strahl, der am Ende bis zum Rand läuft */
    const last = (w) => {
      const color = w === 'weiss' ? O.WHITE : O.SPECTRUM[O.TARGET_KEYS.indexOf(w)].color;
      return rays.filter((r) => r.color === color && r.white === (w === 'weiss')).sort((a, b) => b.dist - a.dist)[0];
    };
    const found = spec.wants.map((w) => ({ w: w.want, r: last(w.want) })).filter((f) => f.r);
    const lens = found.map((f) => Math.hypot(f.r.b[0] - f.r.a[0], f.r.b[1] - f.r.a[1]));
    const D = Math.min(spec.cap || 400, 0.8 * Math.min(...lens));
    const targets = found.map((f) => {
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
    return { lamp, targets, solution, allowed: def.allowed };
  }

  /* Sind alle Ziele mit dem richtigen Licht getroffen? */
  const solved = (rays, targets) => targets.length > 0 && targets.every((t) => rays.targets.get(t) === 'ok');

  WW.puzzles = { LEVELS, build, solved };
})(window.WW);
