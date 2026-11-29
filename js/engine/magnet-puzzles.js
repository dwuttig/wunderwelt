/* Wunderwelt – Rätsel für das Magnetlabor (Stufen für WW.lab.riddles, js/lab.js).
   Eine Stufe ist { id, title, task, hint, allowed, win?, texts?, latch?, make(W, H), check(info) }.
   make(W, H) baut den festen Aufbau für eine Werkbank W × H und liefert
     parts   feste Teile { kind, x, y, angle, … } (das Labor setzt locked: true),
     solve() legt eine Musterlösung an: { parts: neue Teile } (darf feste Teile umschalten).
   check({ objs }) bekommt alle Teile und liefert { done, ok?, total?, note? }.
   latch: Das Rätsel gilt als gelöst, sobald es einmal geklappt hat (z. B. Magnete, die sich
   abstoßen und davonrutschen). allowed: Teile im Inventar je Stufe.
   tools/check.js prüft jede Stufe: Musterlösung löst, leeres Brett nicht. */
(function (WW) {
  'use strict';
  const M = WW.magnet;

  const part = (kind, x, y, extra) => ({ kind, x, y, angle: 0, vx: 0, vy: 0, on: true, turns: 2, flip: false, ...extra });
  /* Berühren sich die Teile (oder liegen höchstens 4 Punkte auseinander)? */
  const hang = (a, b) => !!a && !!b && !!M.touch(a, b, 4);
  const of = (objs, kind) => objs.filter((o) => o.kind === kind);
  /* Abstand zweier Pole gleicher Sorte? Liefert das nächste Polpaar zwischen den Magneten (ohne gleiche Teile) */
  const nearestPoles = (objs) => {
    const mags = objs.filter(M.active);
    let best = null;
    for (let i = 0; i < mags.length; i++) for (let j = i + 1; j < mags.length; j++) {
      for (const p of M.poles(mags[i])) for (const q of M.poles(mags[j])) {
        const d = Math.hypot(p[0] - q[0], p[1] - q[1]);
        if (!best || d < best.d) best = { d, like: Math.sign(p[2]) === Math.sign(q[2]) };
      }
    }
    return best;
  };
  const turnDiff = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));

  const LEVELS = [
    {
      id: 'eisen', title: 'Was zieht der Magnet an?',
      task: 'Der Magnet liegt fest auf dem Brett. Probier <b>vier Dinge</b> aus: Büroklammer, Eisennagel, Kupferdraht und Radiergummi. Lass die <b>beiden Dinge</b> am Magneten hängen, die er anzieht.',
      hint: 'Magnete ziehen vor allem <b>Eisen</b> an. Schieb ein Ding nah an den Magneten. Hängt es fest, ist es aus Eisen.',
      win: '⭐ Geschafft! Büroklammer und Nagel sind aus <b>Eisen</b>. Kupfer und Gummi zieht der Magnet nicht an.',
      allowed: { klammer: 1, nagel: 1, kupfer: 1, gummi: 1 },
      make: (W, H) => ({
        parts: [part('stabmagnet', W * 0.35, H * 0.5)],
        solve: () => ({ parts: [part('klammer', W * 0.35 + 90, H * 0.5), part('nagel', W * 0.35 - 120, H * 0.5)] }),
      }),
      check: ({ objs }) => {
        const [mag] = of(objs, 'stabmagnet');
        const ok = [...of(objs, 'klammer'), ...of(objs, 'nagel')].filter((o) => hang(o, mag)).length;
        return { done: ok >= 2, ok, total: 2 };
      },
    },
    {
      id: 'holz', title: 'Durch das Holz hindurch',
      task: 'Die <b>Büroklammer</b> soll am <b>Holzklotz</b> hängen, aber der Holzklotz muss <b>zwischen</b> Magnet und Klammer liegen. Die Klammer darf den Magneten nicht berühren.',
      hint: 'Leg den Holzklotz mit einer Seite an den Magneten. Die Büroklammer legst du auf die andere Seite des Klotzes. Der Magnet wirkt <b>durch Holz hindurch</b>.',
      win: '⭐ Geschafft! Die Magnetkraft geht durch Holz <b>hindurch</b>. Die Klammer wird trotzdem angezogen.',
      allowed: { holz: 1, klammer: 1 },
      make: (W, H) => ({
        parts: [part('stabmagnet', W * 0.3, H * 0.5)],
        solve: () => ({ parts: [part('holz', W * 0.3 + 62 + 29, H * 0.5), part('klammer', W * 0.3 + 62 + 58 + 28, H * 0.5)] }),
      }),
      check: ({ objs }) => {
        const [mag] = of(objs, 'stabmagnet'), [wood] = of(objs, 'holz'), [clip] = of(objs, 'klammer');
        const done = !!wood && !!clip && hang(wood, mag) && hang(clip, wood) && !hang(clip, mag);
        return { done };
      },
    },
    {
      id: 'abstossen', title: 'Magnete stoßen sich ab',
      task: 'Schieb den <b>zweiten Magneten</b> so an den festen Magneten, dass sie sich <b>abstoßen</b>.',
      hint: 'Verschiedene Pole ziehen sich an, <b>gleiche Pole</b> stoßen sich ab. Leg also zwei <b>Nordpole</b> (rot) oder zwei <b>Südpole</b> (grün) nebeneinander. Mit „Umdrehen“ tauschst du die Pole.',
      win: '⭐ Geschafft! Gleiche Pole <b>stoßen sich ab</b>.',
      latch: true,
      allowed: { stabmagnet: 1 },
      make: (W, H) => ({
        parts: [part('stabmagnet', W * 0.3, H * 0.5)],
        solve: () => ({ parts: [part('stabmagnet', W * 0.3 + 190, H * 0.5, { angle: Math.PI })] }),
      }),
      check: ({ objs }) => {
        const near = nearestPoles(objs);
        return { done: !!near && near.like && near.d < 150 };
      },
    },
    {
      id: 'kompass', title: 'Die Nadel zeigt nach unten',
      task: 'Die Kompassnadel zeigt ohne Magnet nach <b>Norden</b> (oben). Stell einen Magneten so hin, dass ihre rote Spitze nach <b>unten</b> zeigt.',
      hint: 'Die rote Spitze zeigt <b>vom Nordpol weg</b> und zum Südpol hin. Leg den Magneten <b>über</b> den Kompass und dreh ihn so, dass sein <b>Nordpol</b> (rot) nach unten zeigt.',
      win: '⭐ Geschafft! Die Nadel folgt den <b>Feldlinien</b> des Magneten.',
      allowed: { stabmagnet: 1 },
      make: (W, H) => ({
        parts: [part('kompass', W * 0.6, H * 0.55)],
        solve: () => ({ parts: [part('stabmagnet', W * 0.6, H * 0.55 - 130, { angle: Math.PI / 2 })] }),
      }),
      check: ({ objs }) => {
        const [c] = of(objs, 'kompass');
        return { done: !!c && c.needle !== undefined && turnDiff(c.needle, Math.PI / 2) < 0.5 && Math.abs(c.spin || 0) < 0.6 };
      },
    },
    {
      id: 'elektro', title: 'Strom macht Magnet',
      task: 'Der <b>Elektromagnet</b> liegt fest auf dem Brett, aber er ist <b>aus</b>. Schalte ihn an und fang mit ihm <b>zwei Büroklammern</b>.',
      hint: 'Tippe den Elektromagneten an und schalte den <b>Strom</b> ein. Dann zieht er Eisen an. Leg die Büroklammern nah an sein Ende. Mehr <b>Windungen</b> machen ihn stärker.',
      win: '⭐ Geschafft! Mit Strom wird der Nagel zum <b>Magneten</b>. Schaltest du aus, fallen die Klammern ab.',
      texts: ['Der Elektromagnet ist noch <b>aus</b>. Schalte ihn an!'],
      allowed: { klammer: 2 },
      make: (W, H) => {
        const coil = part('elektromagnet', W * 0.3, H * 0.5, { on: false, turns: 2 });
        return {
          parts: [coil],
          solve: () => { coil.on = true; return { parts: [part('klammer', W * 0.3 + 95, H * 0.5), part('klammer', W * 0.3 - 95, H * 0.5)] }; },
        };
      },
      check: ({ objs }) => {
        const [coil] = of(objs, 'elektromagnet');
        const ok = of(objs, 'klammer').filter((o) => hang(o, coil)).length;
        if (!coil.on) return { done: false, note: LEVELS[4].texts[0] };
        return { done: ok >= 2, ok, total: 2 };
      },
    },
    {
      id: 'umpolen', title: 'Plus und Minus tauschen',
      task: 'Der <b>Elektromagnet</b> ist an, aber die rote Spitze der Kompassnadel zeigt von ihm <b>weg</b>. Ändere den Elektromagneten so, dass die Spitze zu ihm hin zeigt.',
      hint: 'Tippe den Elektromagneten an und wähle <b>Umpolen</b>. Dann tauschen <b>Nordpol und Südpol</b> die Plätze, und die Nadel dreht sich um.',
      win: '⭐ Geschafft! Wenn du Plus und Minus tauschst, tauschen auch <b>Nordpol und Südpol</b> die Plätze.',
      texts: ['Der Elektromagnet ist <b>aus</b>. Schalte ihn wieder an!'],
      allowed: {},
      make: (W, H) => {
        const coil = part('elektromagnet', W * 0.5, H * 0.7, { angle: Math.PI / 2, on: true, turns: 3, flip: true });
        return {
          parts: [coil, part('kompass', W * 0.5, H * 0.7 - 180)],
          solve: () => { coil.flip = false; return { parts: [] }; },
        };
      },
      check: ({ objs }) => {
        const [c] = of(objs, 'kompass'), [coil] = of(objs, 'elektromagnet');
        if (!coil.on) return { done: false, note: LEVELS[5].texts[0] };
        return { done: !!c && c.needle !== undefined && turnDiff(c.needle, Math.PI / 2) < 0.6 && Math.abs(c.spin || 0) < 0.6 };
      },
    },
  ];

  M.LEVELS = LEVELS;
})(window.WW);
