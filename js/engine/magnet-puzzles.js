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

  /* Kompassnadel zeigt (fast) in die Richtung a und schwingt nicht mehr? */
  const needleAt = (c, a, tol = 0.55) => !!c && c.needle !== undefined && turnDiff(c.needle, a) < tol && Math.abs(c.spin || 0) < 0.6;
  /* Feste Sätze, die Stufen mehrfach brauchen (werden mit den Stufen vertont) */
  const OFF = 'Der Elektromagnet ist <b>aus</b>. Schalte ihn wieder an!';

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
      id: 'anziehen', title: 'Magnete ziehen sich an',
      task: 'Schieb den <b>zweiten Magneten</b> an den festen Magneten, bis sie sich <b>anziehen</b> und aneinander kleben.',
      hint: '<b>Verschiedene Pole</b> ziehen sich an: Nordpol (rot) und Südpol (grün). Leg den Magneten mit der Seite an, an der der <b>andere Pol</b> liegt. Mit „Umdrehen“ tauschst du die Pole.',
      win: '⭐ Geschafft! Nordpol und Südpol <b>ziehen sich an</b>.',
      allowed: { stabmagnet: 1 },
      make: (W, H) => ({
        parts: [part('stabmagnet', W * 0.3, H * 0.5)],
        solve: () => ({ parts: [part('stabmagnet', W * 0.3 + 126, H * 0.5)] }),
      }),
      check: ({ objs }) => {
        const [a, b] = of(objs, 'stabmagnet');
        const near = nearestPoles(objs);
        return { done: hang(a, b) && !!near && !near.like };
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
        return { done: needleAt(c, Math.PI / 2, 0.5) };
      },
    },
    {
      id: 'suedpol', title: 'Wo liegt der Südpol?',
      task: 'Der Magnet liegt schräg auf dem Brett. Stell den <b>Kompass</b> so daneben, dass die rote Spitze der Nadel <b>zum Magneten</b> zeigt.',
      hint: 'Die rote Spitze zeigt zum <b>Südpol</b> (grün). Stell den Kompass also an das <b>grüne Ende</b> des Magneten. Am roten Ende zeigt die Nadel von ihm weg.',
      win: '⭐ Geschafft! Die rote Spitze zeigt immer zum <b>Südpol</b> des Magneten.',
      allowed: { kompass: 1 },
      make: (W, H) => {
        const mag = part('stabmagnet', W * 0.5, H * 0.5, { angle: -0.5 });
        return {
          parts: [mag],
          solve: () => {
            const s = M.poles(mag).find((p) => p[2] < 0);
            const d = Math.hypot(s[0] - mag.x, s[1] - mag.y);
            return { parts: [part('kompass', s[0] + (s[0] - mag.x) / d * 78, s[1] + (s[1] - mag.y) / d * 78)] };
          },
        };
      },
      check: ({ objs }) => {
        const [c] = of(objs, 'kompass'), [mag] = of(objs, 'stabmagnet');
        return { done: !!c && needleAt(c, Math.atan2(mag.y - c.y, mag.x - c.x), 0.5) };
      },
    },
    {
      id: 'bruecke', title: 'Der Nagel wird zum Magneten',
      task: 'Der Nagel soll am <b>Magneten</b> hängen. Die <b>Büroklammer</b> soll am <b>Nagel</b> hängen, aber nicht am Magneten.',
      hint: 'Leg den Nagel mit der Spitze an den Magneten. Die Büroklammer legst du an sein <b>anderes Ende</b>. Im Feld wird <b>Eisen selbst zum Magneten</b>.',
      win: '⭐ Geschafft! Der Nagel wird im Feld selbst zum Magneten und hält die Klammer.',
      allowed: { nagel: 1, klammer: 1 },
      make: (W, H) => ({
        parts: [part('stabmagnet', W * 0.3, H * 0.5)],
        solve: () => ({ parts: [part('nagel', W * 0.3 + 62 + 38, H * 0.5), part('klammer', W * 0.3 + 62 + 76 + 24, H * 0.5)] }),
      }),
      check: ({ objs }) => {
        const [mag] = of(objs, 'stabmagnet'), [nail] = of(objs, 'nagel'), [clip] = of(objs, 'klammer');
        return { done: !!nail && !!clip && hang(nail, mag) && hang(clip, nail) && !hang(clip, mag) };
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
        if (!coil.on) return { done: false, note: 'Der Elektromagnet ist noch <b>aus</b>. Schalte ihn an!' };
        return { done: ok >= 2, ok, total: 2 };
      },
    },
    {
      id: 'umpolen', title: 'Plus und Minus tauschen',
      task: 'Der <b>Elektromagnet</b> ist an, aber die rote Spitze der Kompassnadel zeigt von ihm <b>weg</b>. Ändere den Elektromagneten so, dass die Spitze zu ihm hin zeigt.',
      hint: 'Tippe den Elektromagneten an und wähle <b>Umpolen</b>. Dann tauschen <b>Nordpol und Südpol</b> die Plätze, und die Nadel dreht sich um.',
      win: '⭐ Geschafft! Wenn du Plus und Minus tauschst, tauschen auch <b>Nordpol und Südpol</b> die Plätze.',
      texts: [OFF],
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
        if (!coil.on) return { done: false, note: OFF };
        return { done: needleAt(c, Math.PI / 2, 0.6) };
      },
    },
    {
      id: 'staerker', title: 'Viele Windungen, viel Kraft',
      task: 'Der <b>Elektromagnet</b> ist an, aber nur <b>schwach</b>. Gib ihm die <b>meisten Windungen</b> und fang <b>drei Büroklammern</b> damit.',
      hint: 'Tippe den Elektromagneten an und wähle <b>Windungen</b>, bis ③ zu sehen ist. Je mehr Windungen, desto <b>stärker</b> ist der Magnet. Leg die Klammern an sein Ende und an die Seite.',
      win: '⭐ Geschafft! Mehr Windungen machen den Elektromagneten <b>stärker</b>.',
      texts: ['Der Elektromagnet ist noch <b>schwach</b>. Gib ihm mehr Windungen!', OFF],
      allowed: { klammer: 3 },
      make: (W, H) => {
        const coil = part('elektromagnet', W * 0.4, H * 0.5, { on: true, turns: 1 });
        return {
          parts: [coil],
          solve: () => { coil.turns = 3; return { parts: [part('klammer', W * 0.4 + 95, H * 0.5), part('klammer', W * 0.4 - 95, H * 0.5), part('klammer', W * 0.4 + 30, H * 0.5 - 25)] }; },
        };
      },
      check: ({ objs }) => {
        const [coil] = of(objs, 'elektromagnet');
        const ok = of(objs, 'klammer').filter((o) => hang(o, coil)).length;
        if (!coil.on) return { done: false, note: OFF };
        if (coil.turns < 3) return { done: false, ok, total: 3, note: LEVELS[9].texts[0] };
        return { done: ok >= 3, ok, total: 3 };
      },
    },
    {
      id: 'holz2', title: 'Zwei Klötze dazwischen',
      task: 'Leg <b>zwei Holzklötze</b> hintereinander an den Magneten. Die <b>Büroklammer</b> soll am <b>letzten Klotz</b> hängen und den Magneten nicht berühren.',
      hint: 'Leg den ersten Klotz an den Magneten und den zweiten an den ersten. Die Klammer kommt an das <b>freie Ende</b>. Auch durch zwei Klötze wirkt der Magnet noch, nur etwas <b>schwächer</b>.',
      win: '⭐ Geschafft! Die Magnetkraft geht auch durch <b>zwei</b> Klötze. Mit mehr Abstand wird sie immer <b>schwächer</b>.',
      allowed: { holz: 2, klammer: 1 },
      make: (W, H) => ({
        parts: [part('stabmagnet', W * 0.25, H * 0.5)],
        solve: () => ({ parts: [part('holz', W * 0.25 + 62 + 28, H * 0.5), part('holz', W * 0.25 + 62 + 84, H * 0.5), part('klammer', W * 0.25 + 62 + 112 + 24, H * 0.5)] }),
      }),
      check: ({ objs }) => {
        const [mag] = of(objs, 'stabmagnet'), [clip] = of(objs, 'klammer'), wood = of(objs, 'holz');
        if (wood.length < 2 || !clip) return { done: false };
        const first = wood.find((w) => hang(w, mag)), other = wood.find((w) => w !== first);
        return { done: !!first && hang(other, first) && hang(clip, other) && !hang(clip, mag) && !hang(clip, first) };
      },
    },
    {
      id: 'kette', title: 'Eine Kette aus Eisen',
      task: 'Baue eine <b>Kette</b>: Magnet, <b>zwei Nägel</b> hintereinander und am Ende die <b>Büroklammer</b>. Nur der erste Nagel darf den Magneten berühren.',
      hint: 'Der erste Nagel wird im Feld zum Magneten. Er macht den zweiten Nagel zum Magneten. Der wiederum hält die Klammer. Leg alles <b>in einer Reihe</b>.',
      win: '⭐ Geschafft! Jedes Stück Eisen in der Kette wird <b>selbst zum Magneten</b>.',
      allowed: { nagel: 2, klammer: 1 },
      make: (W, H) => ({
        parts: [part('stabmagnet', W * 0.2, H * 0.5)],
        solve: () => ({ parts: [part('nagel', W * 0.2 + 62 + 38, H * 0.5), part('nagel', W * 0.2 + 62 + 114, H * 0.5), part('klammer', W * 0.2 + 62 + 152 + 24, H * 0.5)] }),
      }),
      check: ({ objs }) => {
        const [mag] = of(objs, 'stabmagnet'), [clip] = of(objs, 'klammer'), nails = of(objs, 'nagel');
        if (nails.length < 2 || !clip) return { done: false };
        const first = nails.find((n) => hang(n, mag)), other = nails.find((n) => n !== first);
        return { done: !!first && hang(other, first) && !hang(other, mag) && hang(clip, other) && !hang(clip, mag) && !hang(clip, first) };
      },
    },
    {
      id: 'abstoss-strom', title: 'Strom stößt den Magneten ab',
      task: 'Der <b>Elektromagnet</b> ist an und <b>zieht</b> den Stabmagneten an. Ändere den Elektromagneten so, dass die beiden sich <b>abstoßen</b>.',
      hint: 'Tippe den Elektromagneten an und wähle <b>Umpolen</b>. Dann liegen sich <b>zwei gleiche Pole</b> gegenüber, und gleiche Pole stoßen sich ab.',
      win: '⭐ Geschafft! Mit dem Umpolen entscheidest du, ob der Elektromagnet <b>anzieht</b> oder <b>abstößt</b>.',
      texts: [OFF],
      allowed: {},
      make: (W, H) => {
        const coil = part('elektromagnet', W * 0.3, H * 0.5, { on: true, turns: 3 });
        return {
          parts: [coil, part('stabmagnet', W * 0.3 + 190, H * 0.5)],
          solve: () => { coil.flip = true; return { parts: [] }; },
        };
      },
      check: ({ objs }) => {
        const [coil] = of(objs, 'elektromagnet');
        if (!coil.on) return { done: false, note: OFF };
        const near = nearestPoles(objs);
        return { done: !!near && near.like && near.d < 150 };
      },
    },
    {
      id: 'huf', title: 'Der Nagel zwischen den Polen',
      task: 'Der <b>Hufeisenmagnet</b> hat zwei Pole dicht beieinander. Leg den <b>Nagel</b> so an, dass er <b>quer</b> an beiden Polen hängt.',
      hint: 'Die beiden Enden des Hufeisens sind die Pole. Leg den Nagel <b>senkrecht</b> vor die beiden Enden, sodass er <b>beide</b> berührt.',
      win: '⭐ Geschafft! Beim Hufeisen liegen die Pole nah beieinander. Darum ist es <b>besonders stark</b>.',
      allowed: { nagel: 1 },
      make: (W, H) => ({
        parts: [part('hufeisen', W * 0.3, H * 0.5)],
        solve: () => ({ parts: [part('nagel', W * 0.3 + 54 + 7, H * 0.5, { angle: Math.PI / 2 })] }),
      }),
      check: ({ objs }) => {
        const [mag] = of(objs, 'hufeisen'), [nail] = of(objs, 'nagel');
        if (!mag || !nail || !hang(nail, mag)) return { done: false };
        const ends = M.poles(mag).filter((p) => M.inside(nail, [p[0], p[1]], 22));
        return { done: ends.length >= 2 };
      },
    },
    {
      id: 'zwei-kompasse', title: 'Zwei Nadeln nach links',
      task: 'Zwei Kompasse liegen <b>übereinander</b>. Leg <b>einen</b> Magneten darunter, sodass bei <b>beiden</b> die rote Spitze nach <b>links</b> zeigt.',
      hint: 'Die rote Spitze zeigt zum <b>Südpol</b> (grün). Leg den Magneten <b>waagerecht</b> unter beide Kompasse, mit dem <b>Südpol links</b>. Dann zeigen beide Nadeln nach links.',
      win: '⭐ Geschafft! Ein Magnet lenkt <b>mehrere Nadeln</b> zugleich. Alle folgen dem Feld.',
      allowed: { stabmagnet: 1 },
      make: (W, H) => ({
        parts: [part('kompass', W * 0.5, H * 0.4), part('kompass', W * 0.5, H * 0.4 + 72)],
        solve: () => ({ parts: [part('stabmagnet', W * 0.5, H * 0.4 + 72 + 80)] }),
      }),
      check: ({ objs }) => {
        const cs = of(objs, 'kompass');
        return { done: cs.length >= 2 && cs.every((c) => needleAt(c, Math.PI, 0.6)) };
      },
    },
  ];

  M.LEVELS = LEVELS;
})(window.WW);
