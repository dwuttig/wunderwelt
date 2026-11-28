/* Wunderwelt – Vorlesen: vorab aufgenommene Sätze (audio/), sonst die beste
   deutsche Stimme des Geräts.
   Der Text wird vorher fürs Ohr aufbereitet (Zahlen, Zeichen, Formeln) und
   Satz für Satz gesprochen: Das klingt natürlicher, macht kleine Pausen und
   umgeht Browser, die lange Texte mittendrin abbrechen. */
(function (WW) {
  'use strict';
  const synth = window.speechSynthesis;
  const tts = !!(synth && window.SpeechSynthesisUtterance);
  /* Vorlesen geht auch ohne Gerätestimme, wenn es Aufnahmen gibt */
  const supported = tts || !!(window.WW && WW.speechAudio && window.Audio);

  /* ---------- Text fürs Ohr ---------- */
  const SUB = { '₀': '0', '₁': '1', '₂': '2', '₃': '3', '₄': '4', '₅': '5', '₆': '6', '₇': '7', '₈': '8', '₉': '9' };
  const FRACTION = { '½': 'einhalb', '¼': 'ein Viertel', '¾': 'drei Viertel', '⅓': 'ein Drittel', '⅔': 'zwei Drittel' };
  const ABBR = [
    [/\bz\. ?B\./g, 'zum Beispiel'], [/\bd\. ?h\./g, 'das heißt'], [/\bu\. ?a\./g, 'unter anderem'],
    [/\bv\. ?Chr\./g, 'vor Christus'], [/\bn\. ?Chr\./g, 'nach Christus'], [/\bca\./g, 'circa'],
    [/\bbzw\./g, 'beziehungsweise'], [/\busw\./g, 'und so weiter'], [/\betc\./g, 'und so weiter'],
    [/\bNr\. ?(?=\d)/g, 'Nummer '], [/\bevtl\./g, 'eventuell'], [/\bggf\./g, 'gegebenenfalls'],
  ];
  /* Einheiten nur direkt hinter einer Zahl */
  const UNITS = [
    ['km/h', 'Kilometer pro Stunde'], ['m/s', 'Meter pro Sekunde'], ['°C', 'Grad Celsius'], ['°', 'Grad'],
    ['%', 'Prozent'], ['km²', 'Quadratkilometer'], ['m²', 'Quadratmeter'], ['cm²', 'Quadratzentimeter'],
    ['m³', 'Kubikmeter'], ['km', 'Kilometer'], ['cm', 'Zentimeter'], ['mm', 'Millimeter'], ['µm', 'Mikrometer'],
    ['nm', 'Nanometer'], ['kg', 'Kilogramm'], ['mg', 'Milligramm'], ['g', 'Gramm'], ['ml', 'Milliliter'],
    ['l', 'Liter'], ['m', 'Meter'], ['h', 'Stunden'], ['min', 'Minuten'], ['s', 'Sekunden'],
  ];
  const esc = (s) => s.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&');
  const UNIT_RE = new RegExp('(\\d)\\s?(' + UNITS.map(([u]) => esc(u)).join('|') + ')(?![\\wäöüßÄÖÜ²³])', 'g');
  const UNIT_NAME = Object.fromEntries(UNITS);

  function spoken(text) {
    let s = ' ' + String(text).replace(/\s+/g, ' ') + ' ';
    /* Rechenzeichen so, wie man sie in der Schule sagt */
    s = s.replace(/ · /g, ' mal ').replace(/(\d) : (\(?−?\d)/g, '$1 geteilt durch $2')
      .replace(/ \+ /g, ' plus ').replace(/ − /g, ' minus ').replace(/−(?=\d)/g, 'minus ').replace(/ = /g, ' ist gleich ')
      .replace(/([\d)]) < (?=[\d(−])/g, '$1 kleiner als ').replace(/([\d)]) > (?=[\d(−])/g, '$1 größer als ')
      .replace(/(^| )<(?= |$)/g, '$1Kleiner-Zeichen').replace(/(^| )>(?= |$)/g, '$1Größer-Zeichen');
    /* Uhrzeit 4:30 Uhr → 4 Uhr 30 */
    s = s.replace(/\b(\d{1,2}):(\d{2}) Uhr/g, (m, hh, mm) => +mm ? `${+hh} Uhr ${+mm}` : `${+hh} Uhr`);
    /* Tausender zusammenziehen: 13 000 / 13.000 → 13000 */
    s = s.replace(/\b\d{1,3}(?:[ .  ]\d{3})+(?![\d,])/g, (m) => m.replace(/[ .  ]/g, ''));
    /* Brüche: 29 ½ → 29 einhalb, 365 ¼ → 365 und ein Viertel */
    s = s.replace(/(\d) ?([½¼¾⅓⅔])/g, (m, d, f) => d + (f === '½' ? ' ' : ' und ') + FRACTION[f])
      .replace(/[½¼¾⅓⅔]/g, (f) => FRACTION[f]);
    /* Formeln: CO₂ → C O 2, C₆H₁₂O₆ → C 6 H 12 O 6; Pfeil in Formeln heißt „wird zu“ */
    s = s.replace(/([₀-₉][A-Za-z]*) ?→/g, '$1 wird zu').replace(/\b(?:[A-Z][a-z]?[₀-₉]*)*[A-Z][a-z]?[₀-₉]+(?:[A-Z][a-z]?[₀-₉]*)*/g,
      (f) => f.match(/[A-Z][a-z]?|[₀-₉]+/g).map((p) => p.replace(/[₀-₉]/g, (c) => SUB[c])).join(' '));
    s = s.replace(/(\d)²/g, '$1 hoch 2').replace(/(\d)³/g, '$1 hoch 3');
    s = s.replace(UNIT_RE, (m, d, u) => d + ' ' + UNIT_NAME[u]);
    for (const [re, word] of ABBR) s = s.replace(re, word);
    /* 3-mal → 3 mal, „1-, 2- und 5-Cent“ → „1, 2 und 5 Cent“ */
    s = s.replace(/(\d)-(?=[a-zäöüß])/g, '$1 ').replace(/(\d)-(?=,| (?:und|oder|bis) )/g, '$1').replace(/(\d)-(?=[A-ZÄÖÜ])/g, '$1 ');
    /* Zeichen ohne Klang: (+), (−), (●) */
    s = s.replace(/ ?\((?:[+−-]|[●○•])\)/g, '').replace(/[●○•]/g, '');
    /* Zeichen, die eine Pause meinen */
    s = s.replace(/ → /g, ', dann ').replace(/→/g, ' ').replace(/ [–—] /g, ', ').replace(/[–—]/g, ' bis ')
      .replace(/ ?… ?(?=[.!?]?\s*$)/g, ' und so weiter. ').replace(/…/g, ', ')
      .replace(/ ?& ?/g, ' und ').replace(/[„“”"»«]/g, '').replace(/ ?\((.*?)\) ?/g, ', $1, ');
    /* Aufräumen */
    return s.replace(/\s+([.,!?;:])/g, '$1').replace(/([,;])(?:\s*[,;])+/g, '$1').replace(/([.!?]),/g, '$1').replace(/,([.!?])/g, '$1')
      .replace(/^[\s,]+/, '').replace(/\s+/g, ' ').trim();
  }

  /* Ein Teil (Überschrift, Absatz) → einzelne Sätze. Nicht hinter Zahlen
     trennen, damit „29. Februar“ zusammenbleibt. */
  function sentences(part) {
    const t = spoken(part);
    if (!t) return [];
    return t.replace(/([^\d\s][.!?])\s+(?=[A-ZÄÖÜ0-9])/g, '$1\n').split('\n').map((x) => x.trim()).filter(Boolean);
  }

  /* ---------- Stimmen ---------- */
  /* Spaßstimmen von macOS, die blechern klingen */
  const NOVELTY = /\b(albert|bad news|bahh|bells|boing|bubbles|cellos|deranged|eddy|flo|fred|good news|grandma|grandpa|hysterical|jester|junior|kathy|oma|opa|organ|pipe organ|ralph|reed|rocko|sandy|shelley|superstar|trinoids|whisper|wobble|zarvox)\b/i;
  function score(v) {
    const name = v.name || '';
    const lang = (v.lang || '').toLowerCase().replace('_', '-');
    let s = 0;
    if (lang === 'de-de') s += 6; else if (lang.startsWith('de')) s += 3;
    if (/natural|neural/i.test(name)) s += 60;
    if (/premium/i.test(name)) s += 55;
    if (/enhanced|erweitert|verbessert/i.test(name)) s += 45;
    if (/multilingual/i.test(name)) s -= 5;
    if (/google/i.test(name)) s += 30;
    if (/online/i.test(name)) s += 20;
    if (/siri/i.test(name)) s += 40;
    if (/seraphina|katja|amala|louisa|anna|petra|helena|vicki/i.test(name)) s += 4;
    if (/compact|espeak/i.test(name)) s -= 30;
    if (NOVELTY.test(name)) s -= 80;
    return s;
  }
  const german = () => tts ? synth.getVoices().filter((v) => (v.lang || '').toLowerCase().startsWith('de')) : [];
  /* Beste zuerst; gleich gute behalten die Reihenfolge des Geräts */
  const ranked = () => german().map((v, i) => [v, score(v), i]).sort((a, b) => b[1] - a[1] || a[2] - b[2]).map((x) => x[0]);
  const label = (v) => v.name.replace(/^(Microsoft|Google) /, '').replace(/ Online/, '').replace(/ - .*$/, '')
    .replace(/\s*\(Natural\)/, ' (natürlich)') + (v.localService ? '' : ' · Internet');

  /* Einstellungen merken (auf file:// kann localStorage fehlen) */
  const store = {
    get(k) { try { return localStorage.getItem('ww.' + k); } catch (e) { return null; } },
    set(k, v) { try { if (v === null) localStorage.removeItem('ww.' + k); else localStorage.setItem('ww.' + k, v); } catch (e) { /* egal */ } },
  };
  const SPEEDS = [['🐢 Langsam', 0.8], ['Normal', 0.95], ['🐇 Schnell', 1.1]];
  const prefs = { voice: store.get('voice'), rate: +store.get('rate') || 0.95 };
  /* Stimmen, die gerade nicht gehen (z. B. Internetstimme ohne Netz) */
  const broken = new Set();

  /* ---------- Vorab erzeugte Sätze (audio/, Liste in audio/index.js) ---------- */
  const AUDIO = 'ww';
  const recorded = () => WW.speechAudio || null;
  /* Kurzer Schlüssel je Satz (FNV-1a), gleich in Browser und tools/vorlesen.js */
  function key(sentence) {
    let x = 0x811c9dc5;
    for (let i = 0; i < sentence.length; i++) x = Math.imul(x ^ sentence.charCodeAt(i), 0x01000193) >>> 0;
    return ('0000000' + x.toString(16)).slice(-8);
  }
  const fileOf = (sentence) => { const a = recorded(), k = key(sentence); return a && a.files[k] ? 'audio/' + k + '.mp3' : null; };
  const useRecorded = () => !!recorded() && (!prefs.voice || prefs.voice === AUDIO);

  function pick() {
    const list = ranked().filter((v) => !broken.has(v.voiceURI));
    return list.find((v) => v.voiceURI === prefs.voice) || list[0] || null;
  }

  /* HTML (Absätze, Listen) → Teile, die nacheinander vorgelesen werden */
  const ENTITY = { amp: '&', lt: '<', gt: '>', quot: '"', nbsp: ' ', shy: '' };
  function partsOfHtml(html) {
    return String(html || '').split(/<\/?(?:p|li|ul|ol|br|div|h\d)\b[^>]*>/i)
      .map((s) => s.replace(/<[^>]*>/g, '').replace(/&(\w+|#\d+);/g, (m, e) => e[0] === '#' ? String.fromCharCode(+e.slice(1)) : (ENTITY[e] ?? m)).trim())
      .filter(Boolean);
  }

  /* ---------- Sprechen ---------- */
  let run = 0, button = null, timer = 0, current = null, player = null;

  function stop() {
    run++;
    clearTimeout(timer);
    current = null;
    if (player) { player.onended = player.onerror = null; player.pause(); player = null; }
    if (tts) synth.cancel();
    if (button) { button.textContent = '🔊 Vorlesen'; button.classList.remove('active'); button = null; }
  }

  /* parts: Text oder Liste von Teilen (Überschrift, Absätze …).
     Zwischen Teilen gibt es eine etwas längere Pause als zwischen Sätzen.
     Gibt es einen Satz als Aufnahme, wird sie abgespielt, sonst spricht die Gerätestimme. */
  function speak(parts, btn) {
    if (!supported) return;
    if (btn && button === btn) { stop(); return; }
    stop();
    const id = run;
    const queue = [];
    for (const part of [].concat(parts)) {
      const list = sentences(part);
      list.forEach((text, i) => queue.push({ text, pause: i === list.length - 1 ? 380 : 120 }));
    }
    if (!queue.length) return;
    if (btn) { button = btn; btn.textContent = '⏹ Stopp'; btn.classList.add('active'); }
    const own = useRecorded();
    let i = 0, voice = pick();
    const finish = () => { if (id === run) stop(); };
    const done = (item) => { if (id !== run) return; i++; timer = setTimeout(next, i < queue.length ? item.pause : 0); };
    function viaDevice(item) {
      if (!tts) { done(item); return; }
      const u = new SpeechSynthesisUtterance(item.text);
      if (voice) { u.voice = voice; u.lang = voice.lang; } else u.lang = 'de-DE';
      u.rate = prefs.rate;
      u.pitch = 1;
      u.onend = () => { if (current === u) done(item); };
      u.onerror = (e) => {
        if (id !== run || current !== u || e.error === 'interrupted' || e.error === 'canceled') return;
        /* Stimme geht nicht (oft: Internetstimme offline) → nächstbeste nehmen */
        if (voice) broken.add(voice.voiceURI);
        const other = pick();
        if (other && other !== voice) { voice = other; next(); } else finish();
      };
      current = u; /* festhalten, sonst räumt Chrome sie weg und onend kommt nie */
      synth.speak(u);
    }
    function next() {
      if (id !== run) return;
      if (i >= queue.length) { finish(); return; }
      const item = queue[i];
      const src = own && fileOf(item.text);
      if (!src) { viaDevice(item); return; }
      const a = new Audio(src);
      a.playbackRate = prefs.rate / 0.95;
      a.onended = () => { if (player === a) done(item); };
      a.onerror = () => { if (player === a) { player = null; viaDevice(item); } };
      player = a;
      const p = a.play();
      if (p && p.catch) p.catch(() => { if (player === a) { player = null; viaDevice(item); } });
    }
    /* manche Browser hängen nach einer Pause, bis man sie anstößt */
    if (tts && synth.paused) synth.resume();
    next();
  }

  /* ---------- Einstellungen: Stimme und Tempo ---------- */
  function settings(h) {
    if (!supported) return null;
    const select = h('select', { 'aria-label': 'Stimme' });
    const fill = () => {
      const list = tts ? ranked() : [];
      const own = recorded();
      const chosen = useRecorded() ? AUDIO : (pick() || {}).voiceURI;
      const options = list.map((v, i) => h('option', { value: v.voiceURI, selected: v.voiceURI === chosen },
        label(v) + (i === 0 && !own ? ' ★' : '')));
      if (own) options.unshift(h('option', { value: AUDIO, selected: chosen === AUDIO }, 'Wunderwelt-Stimme (' + own.voice + ') ★'));
      select.replaceChildren(...(options.length ? options : [h('option', { value: '' }, 'Standardstimme')]));
    };
    select.addEventListener('change', () => {
      prefs.voice = select.value || null;
      broken.delete(prefs.voice);
      store.set('voice', prefs.voice);
      speak('Hallo! So klinge ich, wenn ich dir vorlese.');
    });
    const speeds = h('div', { class: 'speeds', role: 'group', 'aria-label': 'Tempo' },
      ...SPEEDS.map(([name, rate]) => h('button', { type: 'button', class: 'ghost' + (rate === prefs.rate ? ' on' : ''), onclick: (e) => {
        prefs.rate = rate;
        store.set('rate', String(rate));
        [...speeds.children].forEach((b) => b.classList.toggle('on', b === e.currentTarget));
        speak('So schnell lese ich jetzt vor.');
      } }, name)));
    const hint = h('p', { class: 'note' }, 'Die Stimme mit ★ klingt am natürlichsten.');
    const box = h('details', { class: 'voicebox' },
      h('summary', { class: 'ghost', 'aria-label': 'Stimme einstellen', title: 'Stimme einstellen' }, '🗣️'),
      h('div', { class: 'voicepop glass' }, h('b', {}, 'Stimme'), select, h('b', {}, 'Tempo'), speeds, hint));
    box.addEventListener('toggle', () => { if (box.open) fill(); });
    fill();
    if (tts && synth.addEventListener) synth.addEventListener('voiceschanged', fill);
    return box;
  }

  /* Ein Tipp daneben schließt das Fenster */
  if (supported) document.addEventListener('pointerdown', (e) => {
    for (const box of document.querySelectorAll('.voicebox[open]')) if (!box.contains(e.target)) box.open = false;
  });

  /* Chrome lädt die Stimmen erst nach und nach */
  if (tts) synth.getVoices();

  /* Feste Sätze, die eine Werkbank je nach Lage vorliest, damit tools/vorlesen.js sie aufnimmt */
  const extra = [];
  const known = (...texts) => { extra.push(...texts.flat()); };

  WW.speech = { supported, speak, stop, settings, spoken, sentences, score, key, partsOfHtml, known, extra };
})(window.WW = window.WW || {});
