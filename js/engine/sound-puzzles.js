/* Wunderwelt – Rätsel für das Schall- und Wellenlabor (16 Stufen, von leicht nach knifflig) (Stufen für WW.lab.riddles, js/lab.js).
   Eine Stufe ist { id, title, task, hint, allowed, win, texts, check(info), solve(), wrong }.
   Es gibt nur eine Schallquelle und die Luftkammer, darum sind die Stufen reine Zustandsprüfungen:
     info  = { src, air }  mit src = null oder { kind, freq (Hz), amp (0 … 1), on, struck }
             und air = 'voll' | 'halb' | 'leer'
     check(info) liefert { done, status? } (status = Satz aus texts, der sagt, was noch fehlt)
     solve()     ist eine Musterlösung (ein info), wrong() sind Fehlversuche, die nicht gewinnen dürfen.
   struck heißt: Die Quelle wurde angeschlagen bzw. gezupft (Lautsprecher: on).
   tools/check.js prüft jede Stufe: Musterlösung löst, leere Kammer und Fehlversuche nicht. */
(function (WW) {
  'use strict';

  const state = (kind, o = {}, air = 'voll') => ({ src: { kind, freq: 440, amp: 0.6, on: false, struck: false, ...o }, air });
  const sounds = (src) => !!src && (src.kind === 'lautsprecher' ? src.on : src.struck);
  const T = (id) => LEVELS.find((l) => l.id === id).texts;
  const OFF = 'Der Lautsprecher ist <b>aus</b>. Schalte ihn an!';

  const LEVELS = [
    {
      id: 'anschlagen', title: 'Ein Ton entsteht',
      task: 'Zieh die <b>Stimmgabel</b> in die Kammer und schlag sie an, sodass sie <b>klingt</b>.',
      hint: 'Tippe die Stimmgabel an. Im Ring erscheint ein Glöckchen zum <b>Anschlagen</b>.',
      win: '⭐ Geschafft! Die Zinken schwingen schnell hin und her. Das ist ein Ton.',
      texts: ['Die Stimmgabel steht in der Kammer, aber sie klingt noch nicht. Schlag sie an!'],
      allowed: { gabel: 1 },
      check: ({ src }) => ({ done: !!src && src.kind === 'gabel' && src.struck, status: src && src.kind === 'gabel' ? T('anschlagen')[0] : '' }),
      solve: () => state('gabel', { freq: 440, struck: true }),
      wrong: () => [state('gabel')],
    },
    {
      id: 'hoch', title: 'Ein hoher Ton',
      task: 'Nimm die <b>Saite</b> und mach einen <b>hohen Ton</b> mit mehr als <b>700 Hertz</b>. Dann zupf die Saite.',
      hint: 'Mit dem Schieber „Tonhöhe“ machst du die Saite <b>kürzer</b>. Eine kurze Saite schwingt schneller und klingt höher.',
      win: '⭐ Geschafft! Je kürzer die Saite, desto höher der Ton.',
      texts: ['Die Saite klingt noch nicht <b>hoch</b> genug.', 'Der Ton ist hoch genug. Jetzt zupf die Saite!'],
      allowed: { saite: 1 },
      check: ({ src }) => {
        if (!src || src.kind !== 'saite') return { done: false, status: '' };
        const high = src.freq >= 700;
        return { done: high && src.struck, status: T('hoch')[high ? 1 : 0] };
      },
      solve: () => state('saite', { freq: 800, struck: true }),
      wrong: () => [state('saite', { freq: 800 }), state('saite', { freq: 440, struck: true })],
    },
    {
      id: 'gabel-hoch', title: 'Die hohe Stimmgabel',
      task: 'Es gibt <b>drei Stimmgabeln</b>: tief, mittel und hoch. Nimm die <b>hohe</b> (880 Hertz) und schlag sie an.',
      hint: 'Tippe die Stimmgabel an. Im Ring wählst du <b>Hoch</b>. Dann schlag sie mit dem Glöckchen an.',
      win: '⭐ Geschafft! Die hohe Gabel hat 880 Hertz. Das ist doppelt so viel wie beim Ton A.',
      texts: ['Diese Stimmgabel klingt noch nicht <b>hoch</b> genug. Wähle im Ring eine andere.', 'Die hohe Stimmgabel ist bereit. Schlag sie an!'],
      allowed: { gabel: 1 },
      check: ({ src }) => {
        if (!src || src.kind !== 'gabel') return { done: false, status: '' };
        const high = src.freq >= 800;
        return { done: high && src.struck, status: T('gabel-hoch')[high ? 1 : 0] };
      },
      solve: () => state('gabel', { freq: 880, struck: true }),
      wrong: () => [state('gabel', { freq: 880 }), state('gabel', { freq: 440, struck: true }), state('gabel', { freq: 262, struck: true })],
    },
    {
      id: 'tief', title: 'Ein tiefer Ton',
      task: 'Nimm die <b>Saite</b> und mach einen <b>tiefen Ton</b> mit weniger als <b>220 Hertz</b>. Dann zupf die Saite.',
      hint: 'Schieb die Tonhöhe nach <b>links</b>. Dann wird die Saite <b>länger</b>. Eine lange Saite schwingt langsamer und klingt tiefer.',
      win: '⭐ Geschafft! Je länger die Saite, desto tiefer der Ton.',
      texts: ['Die Saite klingt noch nicht <b>tief</b> genug.', 'Der Ton ist tief genug. Jetzt zupf die Saite!'],
      allowed: { saite: 1 },
      check: ({ src }) => {
        if (!src || src.kind !== 'saite') return { done: false, status: '' };
        const low = src.freq <= 220;
        return { done: low && src.struck, status: T('tief')[low ? 1 : 0] };
      },
      solve: () => state('saite', { freq: 190, struck: true }),
      wrong: () => [state('saite', { freq: 190 }), state('saite', { freq: 440, struck: true }), state('saite', { freq: 800, struck: true })],
    },
    {
      id: 'leise', title: 'Ganz leise',
      task: 'Schalte den <b>Lautsprecher</b> an, aber ganz <b>leise</b>: unter <b>25 Prozent</b>, doch nicht null.',
      hint: 'Der Schieber „Lautstärke“ macht den Ton leiser. Die Lautstärke ist die <b>Höhe der Welle</b>: Eine leise Welle ist flach.',
      win: '⭐ Geschafft! Ein leiser Ton macht eine flache Welle.',
      texts: [OFF, 'Der Lautsprecher ist noch zu <b>laut</b>.', 'Das ist fast gar nichts. Dreh ein kleines Stück lauter.'],
      allowed: { lautsprecher: 1 },
      check: ({ src }) => {
        if (!src || src.kind !== 'lautsprecher') return { done: false, status: '' };
        const X = T('leise');
        if (!src.on) return { done: false, status: X[0] };
        if (src.amp > 0.25) return { done: false, status: X[1] };
        if (src.amp < 0.05) return { done: false, status: X[2] };
        return { done: true };
      },
      solve: () => state('lautsprecher', { amp: 0.15, on: true }),
      wrong: () => [state('lautsprecher', { amp: 0.15 }), state('lautsprecher', { on: true }), state('lautsprecher', { amp: 0, on: true })],
    },
    {
      id: 'laut', title: 'Ganz laut',
      task: 'Schalte den <b>Lautsprecher</b> an und mach ihn <b>laut</b>: mindestens <b>90 Prozent</b>.',
      hint: 'Schieb die Lautstärke nach <b>rechts</b>. Eine laute Welle ist <b>hoch</b>: Die Teilchen schwingen weit hin und her.',
      win: '⭐ Geschafft! Ein lauter Ton macht eine hohe Welle.',
      texts: [OFF, 'Der Lautsprecher ist noch nicht <b>laut</b> genug.'],
      allowed: { lautsprecher: 1 },
      check: ({ src }) => {
        if (!src || src.kind !== 'lautsprecher') return { done: false, status: '' };
        if (!src.on) return { done: false, status: T('laut')[0] };
        return src.amp < 0.9 ? { done: false, status: T('laut')[1] } : { done: true };
      },
      solve: () => state('lautsprecher', { amp: 0.95, on: true }),
      wrong: () => [state('lautsprecher', { amp: 0.95 }), state('lautsprecher', { on: true }), state('lautsprecher', { amp: 0.5, on: true })],
    },
    {
      id: 'lang', title: 'Eine lange Welle',
      task: 'Der Lautsprecher soll eine <b>lange Welle</b> machen, länger als <b>2 Meter</b>. Schalte ihn an.',
      hint: 'Tiefe Töne haben lange Wellen. Schieb die Tonhöhe nach <b>links</b>, bis neben dem Schieber weniger als <b>160 Hertz</b> stehen.',
      win: '⭐ Geschafft! Tiefe Töne haben lange Wellen, hohe Töne kurze.',
      texts: [OFF, 'Die Welle ist noch zu <b>kurz</b>. Der Ton muss tiefer werden.'],
      allowed: { lautsprecher: 1 },
      check: ({ src }) => {
        if (!src || src.kind !== 'lautsprecher') return { done: false, status: '' };
        if (!src.on) return { done: false, status: T('lang')[0] };
        if (src.freq > 160) return { done: false, status: T('lang')[1] };
        return { done: src.amp > 0 };
      },
      solve: () => state('lautsprecher', { freq: 120, on: true }),
      wrong: () => [state('lautsprecher', { freq: 120 }), state('lautsprecher', { freq: 440, on: true }), state('lautsprecher', { freq: 120, amp: 0, on: true })],
    },
    {
      id: 'kurz', title: 'Eine kurze Welle',
      task: 'Der Lautsprecher soll eine <b>kurze Welle</b> machen, kürzer als <b>40 Zentimeter</b>. Schalte ihn an.',
      hint: 'Hohe Töne haben kurze Wellen. Schieb die Tonhöhe nach <b>rechts</b>, bis mehr als <b>900 Hertz</b> neben dem Schieber stehen.',
      win: '⭐ Geschafft! Hohe Töne haben kurze Wellen, tiefe Töne lange.',
      texts: [OFF, 'Die Welle ist noch zu <b>lang</b>. Der Ton muss höher werden.'],
      allowed: { lautsprecher: 1 },
      check: ({ src }) => {
        if (!src || src.kind !== 'lautsprecher') return { done: false, status: '' };
        if (!src.on) return { done: false, status: T('kurz')[0] };
        if (src.freq < 900) return { done: false, status: T('kurz')[1] };
        return { done: src.amp > 0 };
      },
      solve: () => state('lautsprecher', { freq: 950, on: true }),
      wrong: () => [state('lautsprecher', { freq: 950 }), state('lautsprecher', { freq: 440, on: true }), state('lautsprecher', { freq: 950, amp: 0, on: true })],
    },
    {
      id: 'ton-a', title: 'Triff den Ton A',
      task: 'Stimm die <b>Saite</b> auf den <b>Ton A</b>. Er hat <b>440 Hertz</b>. Triff ihn genau und zupf dann die Saite.',
      hint: 'Schieb zuerst grob in die Nähe. Dann geh ganz langsam weiter, bis neben dem Schieber <b>440 Hz</b> stehen.',
      win: '⭐ Geschafft! Das ist der Ton A. Danach stimmen Musiker ihre Instrumente.',
      texts: ['Der Ton ist noch zu <b>tief</b>.', 'Der Ton ist noch zu <b>hoch</b>.', 'Der Ton stimmt! Jetzt zupf die Saite.'],
      allowed: { saite: 1 },
      check: ({ src }) => {
        if (!src || src.kind !== 'saite') return { done: false, status: '' };
        const X = T('ton-a'), off = src.freq - 440;
        if (Math.abs(off) > 8) return { done: false, status: X[off < 0 ? 0 : 1] };
        return { done: src.struck && src.amp > 0, status: X[2] };
      },
      solve: () => state('saite', { freq: 440, struck: true }),
      wrong: () => [state('saite', { freq: 440 }), state('saite', { freq: 500, struck: true }), state('saite', { freq: 400, struck: true })],
    },
    {
      id: 'halb', title: 'Dünne Luft',
      task: 'Lass den <b>Lautsprecher</b> spielen. Sauge dann nur einen Teil der Luft ab, sodass <b>wenig Luft</b> übrig ist.',
      hint: 'Tippe die Kammer an. Im Ring wählst du <b>Wenig</b>. Der Ton wird leiser, aber nicht still.',
      win: '⭐ Geschafft! Mit weniger Luft sind weniger Teilchen da, die sich anstoßen. Der Ton wird leiser.',
      texts: [OFF, 'Es ist noch <b>viel</b> Luft in der Kammer.', 'Jetzt ist <b>keine</b> Luft mehr da. Lass wieder ein wenig hinein.'],
      allowed: { lautsprecher: 1 },
      check: ({ src, air }) => {
        if (!src || src.kind !== 'lautsprecher') return { done: false, status: '' };
        if (!src.on) return { done: false, status: T('halb')[0] };
        if (air === 'voll') return { done: false, status: T('halb')[1] };
        return air === 'leer' ? { done: false, status: T('halb')[2] } : { done: true };
      },
      solve: () => state('lautsprecher', { on: true }, 'halb'),
      wrong: () => [state('lautsprecher', { on: true }), state('lautsprecher', { on: true }, 'leer'), state('lautsprecher', {}, 'halb')],
    },
    {
      id: 'still', title: 'Stille im Weltall',
      task: 'Im Weltall hört dich niemand schreien. Lass den <b>Lautsprecher</b> spielen und sorge dann dafür, dass man <b>gar nichts</b> mehr hört.',
      hint: 'Tippe die Kammer an. Im Ring findest du die Pumpe: <b>Luft absaugen</b>.',
      win: '⭐ Geschafft! Ohne Luft kann der Schall nicht laufen. Darum ist es im Weltall ganz still.',
      texts: [OFF, 'Der Lautsprecher spielt, aber es ist noch Luft in der Kammer.'],
      allowed: { lautsprecher: 1 },
      check: ({ src, air }) => {
        if (!src || src.kind !== 'lautsprecher') return { done: false, status: '' };
        if (!src.on) return { done: false, status: T('still')[0] };
        return air === 'leer' ? { done: true } : { done: false, status: T('still')[1] };
      },
      solve: () => state('lautsprecher', { on: true }, 'leer'),
      wrong: () => [state('lautsprecher', { on: true }), state('lautsprecher', { on: true }, 'halb'), state('lautsprecher', {}, 'leer')],
    },
    {
      id: 'fluestern', title: 'Tiefes Flüstern',
      task: 'Schalte den <b>Lautsprecher</b> an: ein <b>tiefer</b> Ton (unter <b>150 Hertz</b>) und ganz <b>leise</b> (unter <b>25 Prozent</b>, nicht null).',
      hint: 'Du brauchst <b>beide</b> Schieber. Die Tonhöhe nach <b>links</b>, die Lautstärke weit nach <b>links</b>, aber nicht ganz.',
      win: '⭐ Geschafft! Tonhöhe und Lautstärke sind zwei verschiedene Dinge. Du kannst beide einzeln einstellen.',
      texts: [OFF, 'Der Ton ist noch zu <b>hoch</b>.', 'Der Ton ist noch zu <b>laut</b>.', 'Das ist fast gar nichts. Dreh ein kleines Stück lauter.'],
      allowed: { lautsprecher: 1 },
      check: ({ src }) => {
        if (!src || src.kind !== 'lautsprecher') return { done: false, status: '' };
        const X = T('fluestern');
        if (!src.on) return { done: false, status: X[0] };
        if (src.freq >= 150) return { done: false, status: X[1] };
        if (src.amp > 0.25) return { done: false, status: X[2] };
        if (src.amp < 0.05) return { done: false, status: X[3] };
        return { done: true };
      },
      solve: () => state('lautsprecher', { freq: 120, amp: 0.15, on: true }),
      wrong: () => [state('lautsprecher', { freq: 120, amp: 0.15 }), state('lautsprecher', { freq: 440, amp: 0.15, on: true }), state('lautsprecher', { freq: 120, on: true }), state('lautsprecher', { freq: 120, amp: 0, on: true })],
    },
    {
      id: 'muecke', title: 'Das Mückensummen',
      task: 'Eine Mücke summt <b>hoch</b> und <b>leise</b>. Mach das nach: Lautsprecher an, mehr als <b>800 Hertz</b>, unter <b>25 Prozent</b> laut (nicht null).',
      hint: 'Die Tonhöhe nach <b>rechts</b>, die Lautstärke nach <b>links</b>. Eine hohe, leise Welle ist <b>kurz</b> und <b>flach</b>.',
      win: '⭐ Geschafft! Hoch und leise: kurze, flache Wellen.',
      texts: [OFF, 'Der Ton ist noch zu <b>tief</b>.', 'Der Ton ist noch zu <b>laut</b>.', 'Das ist fast gar nichts. Dreh ein kleines Stück lauter.'],
      allowed: { lautsprecher: 1 },
      check: ({ src }) => {
        if (!src || src.kind !== 'lautsprecher') return { done: false, status: '' };
        const X = T('muecke');
        if (!src.on) return { done: false, status: X[0] };
        if (src.freq < 800) return { done: false, status: X[1] };
        if (src.amp > 0.25) return { done: false, status: X[2] };
        if (src.amp < 0.05) return { done: false, status: X[3] };
        return { done: true };
      },
      solve: () => state('lautsprecher', { freq: 900, amp: 0.15, on: true }),
      wrong: () => [state('lautsprecher', { freq: 900, amp: 0.15 }), state('lautsprecher', { freq: 300, amp: 0.15, on: true }), state('lautsprecher', { freq: 900, on: true }), state('lautsprecher', { freq: 900, amp: 0, on: true })],
    },
    {
      id: 'ton-c', title: 'Triff das tiefe C',
      task: 'Stimm die <b>Saite</b> auf das <b>tiefe C</b>. Es hat etwa <b>262 Hertz</b>. Triff es genau und zupf dann die Saite.',
      hint: 'Die Saite muss dafür <b>länger</b> sein als beim Ton A. Geh ganz langsam weiter, bis neben dem Schieber <b>262 Hz</b> stehen.',
      win: '⭐ Geschafft! Das ist das C. Es ist der erste Ton der Tonleiter C-Dur.',
      texts: ['Der Ton ist noch zu <b>tief</b>.', 'Der Ton ist noch zu <b>hoch</b>.', 'Der Ton stimmt! Jetzt zupf die Saite.'],
      allowed: { saite: 1 },
      check: ({ src }) => {
        if (!src || src.kind !== 'saite') return { done: false, status: '' };
        const X = T('ton-c'), off = src.freq - 262;
        if (Math.abs(off) > 5) return { done: false, status: X[off < 0 ? 0 : 1] };
        return { done: src.struck && src.amp > 0, status: X[2] };
      },
      solve: () => state('saite', { freq: 262, struck: true }),
      wrong: () => [state('saite', { freq: 262 }), state('saite', { freq: 300, struck: true }), state('saite', { freq: 220, struck: true })],
    },
    {
      id: 'oktave', title: 'Eine Oktave höher',
      task: 'Eine <b>Oktave</b> höher heißt: <b>doppelt</b> so viele Schwingungen. Stimm die <b>Saite</b> auf <b>880 Hertz</b>, eine Oktave über dem Ton A. Dann zupf sie.',
      hint: 'Rechne: 440 mal 2 sind 880. Die Saite wird dabei <b>halb so lang</b>. Triff 880 Hz ganz genau.',
      win: '⭐ Geschafft! Doppelte Frequenz ist eine Oktave höher. Der Ton klingt gleich, nur höher.',
      texts: ['Der Ton ist noch zu <b>tief</b>.', 'Der Ton ist noch zu <b>hoch</b>.', 'Der Ton stimmt! Jetzt zupf die Saite.'],
      allowed: { saite: 1 },
      check: ({ src }) => {
        if (!src || src.kind !== 'saite') return { done: false, status: '' };
        const X = T('oktave'), off = src.freq - 880;
        if (Math.abs(off) > 8) return { done: false, status: X[off < 0 ? 0 : 1] };
        return { done: src.struck && src.amp > 0, status: X[2] };
      },
      solve: () => state('saite', { freq: 880, struck: true }),
      wrong: () => [state('saite', { freq: 880 }), state('saite', { freq: 440, struck: true }), state('saite', { freq: 960, struck: true })],
    },
    {
      id: 'mix', title: 'Laut, tief und dünne Luft',
      task: 'Alles zusammen: Der <b>Lautsprecher</b> spielt <b>laut</b> (über <b>80 Prozent</b>) mit einer <b>langen Welle</b> (unter <b>160 Hertz</b>). In der Kammer ist nur <b>wenig Luft</b>.',
      hint: 'Du brauchst die zwei Schieber und die Kammer. Tippe die Kammer an und wähle <b>Wenig</b>.',
      win: '⭐ Geschafft! Du hast Tonhöhe, Lautstärke und Luftmenge zusammen gesteuert.',
      texts: [OFF, 'Der Ton ist noch zu <b>hoch</b>.', 'Der Lautsprecher ist noch zu <b>leise</b>.', 'Es ist noch <b>viel</b> Luft in der Kammer.', 'Jetzt ist <b>keine</b> Luft mehr da. Lass wieder ein wenig hinein.'],
      allowed: { lautsprecher: 1 },
      check: ({ src, air }) => {
        if (!src || src.kind !== 'lautsprecher') return { done: false, status: '' };
        const X = T('mix');
        if (!src.on) return { done: false, status: X[0] };
        if (src.freq > 160) return { done: false, status: X[1] };
        if (src.amp < 0.8) return { done: false, status: X[2] };
        if (air === 'voll') return { done: false, status: X[3] };
        return air === 'leer' ? { done: false, status: X[4] } : { done: true };
      },
      solve: () => state('lautsprecher', { freq: 120, amp: 0.9, on: true }, 'halb'),
      wrong: () => [state('lautsprecher', { freq: 120, amp: 0.9, on: true }), state('lautsprecher', { freq: 120, amp: 0.9, on: true }, 'leer'), state('lautsprecher', { freq: 440, amp: 0.9, on: true }, 'halb'), state('lautsprecher', { freq: 120, amp: 0.5, on: true }, 'halb'), state('lautsprecher', { freq: 120, amp: 0.9 }, 'halb')],
    },
  ];

  WW.sound.LEVELS = LEVELS;
  WW.sound.sounds = sounds;
})(window.WW);
