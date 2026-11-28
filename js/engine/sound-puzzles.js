/* Wunderwelt – Rätsel für das Schall- und Wellenlabor (Stufen für WW.lab.riddles, js/lab.js).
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
  const OFF = 'Der Lautsprecher ist <b>aus</b>. Schalte ihn an!';

  const LEVELS = [
    {
      id: 'anschlagen', title: 'Ein Ton entsteht',
      task: 'Zieh die <b>Stimmgabel</b> in die Kammer und schlag sie an, sodass sie <b>klingt</b>.',
      hint: 'Tippe die Stimmgabel an. Im Ring erscheint ein Glöckchen zum <b>Anschlagen</b>.',
      win: '⭐ Geschafft! Die Zinken schwingen schnell hin und her. Das ist ein Ton.',
      texts: ['Die Stimmgabel steht in der Kammer, aber sie klingt noch nicht. Schlag sie an!'],
      allowed: { gabel: 1 },
      check: ({ src }) => ({ done: !!src && src.kind === 'gabel' && src.struck, status: src && src.kind === 'gabel' ? LEVELS[0].texts[0] : '' }),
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
        return { done: high && src.struck, status: LEVELS[1].texts[high ? 1 : 0] };
      },
      solve: () => state('saite', { freq: 800, struck: true }),
      wrong: () => [state('saite', { freq: 800 }), state('saite', { freq: 440, struck: true })],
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
        const T = LEVELS[2].texts;
        if (!src.on) return { done: false, status: T[0] };
        if (src.amp > 0.25) return { done: false, status: T[1] };
        if (src.amp < 0.05) return { done: false, status: T[2] };
        return { done: true };
      },
      solve: () => state('lautsprecher', { amp: 0.15, on: true }),
      wrong: () => [state('lautsprecher', { amp: 0.15 }), state('lautsprecher', { on: true }), state('lautsprecher', { amp: 0, on: true })],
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
        if (!src.on) return { done: false, status: LEVELS[3].texts[0] };
        if (src.freq > 160) return { done: false, status: LEVELS[3].texts[1] };
        return { done: src.amp > 0 };
      },
      solve: () => state('lautsprecher', { freq: 120, on: true }),
      wrong: () => [state('lautsprecher', { freq: 120 }), state('lautsprecher', { freq: 440, on: true }), state('lautsprecher', { freq: 120, amp: 0, on: true })],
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
        const T = LEVELS[4].texts, off = src.freq - 440;
        if (Math.abs(off) > 8) return { done: false, status: T[off < 0 ? 0 : 1] };
        return { done: src.struck && src.amp > 0, status: T[2] };
      },
      solve: () => state('saite', { freq: 440, struck: true }),
      wrong: () => [state('saite', { freq: 440 }), state('saite', { freq: 500, struck: true }), state('saite', { freq: 400, struck: true })],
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
        if (!src.on) return { done: false, status: LEVELS[5].texts[0] };
        return air === 'leer' ? { done: true } : { done: false, status: LEVELS[5].texts[1] };
      },
      solve: () => state('lautsprecher', { on: true }, 'leer'),
      wrong: () => [state('lautsprecher', { on: true }), state('lautsprecher', { on: true }, 'halb'), state('lautsprecher', {}, 'leer')],
    },
  ];

  WW.sound.LEVELS = LEVELS;
  WW.sound.sounds = sounds;
})(window.WW);
