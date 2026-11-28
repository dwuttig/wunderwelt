/* Wunderwelt – Rechnung und Ton für das Schall- und Wellenlabor.
   Schall ist eine Welle: Etwas schwingt, die Luftteilchen davor werden
   zusammengedrückt und wieder auseinandergezogen. Die Tonhöhe ist die
   Frequenz (Schwingungen pro Sekunde, Hertz). Die Lautstärke ist die Amplitude
   (wie weit es ausschlägt). Wellenlänge = Schallgeschwindigkeit : Frequenz.
   WW.sound.audio() spielt den Ton über Web Audio: sanft, leise begrenzt und
   erst nach dem ersten Tippen. */
(function (WW) {
  'use strict';

  const SPEED = 343;  /* Schallgeschwindigkeit in Luft bei 20 °C in m/s */
  const FMIN = 100, FMAX = 1000;  /* Bereich der Regler in Hz (angenehm für die Ohren) */

  /* Schallquellen.
     decay: Sekunden, bis der Ton leiser wird (0 = bleibt, solange er an ist)
     tone: Anteile der Obertöne fürs Hören (1 = nur der Grundton) */
  const KINDS = {
    saite: { title: 'Saite', group: 'Zupfen und Schlagen', w: 120, h: 56, decay: 1.8, tone: [1, 0.35, 0.16, 0.08] },
    gabel: { title: 'Stimmgabel', group: 'Zupfen und Schlagen', w: 62, h: 104, decay: 3.2, tone: [1] },
    lautsprecher: { title: 'Lautsprecher', group: 'Strom', w: 86, h: 98, decay: 0, tone: [1] },
  };

  /* Drei Stimmgabeln: c′ (tief), a′ (Kammerton), a″ (eine Oktave höher) */
  const FORKS = { tief: 262, mittel: 440, hoch: 880 };

  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

  /* Saite: Je kürzer, desto höher der Ton. 40 cm ergeben 440 Hz (Ton a′). */
  const stringFreq = (cm) => 17600 / cm;
  const STRING_MIN = 18, STRING_MAX = 100;  /* Länge in cm */

  /* Wellenlänge in Metern */
  const wavelength = (f) => SPEED / f;

  /* So viel Schall kommt bei dieser Luftmenge an (voll, halb, leer) */
  const AIR = { voll: 1, halb: 0.35, leer: 0 };

  const NOTES = ['c', 'cis', 'd', 'dis', 'e', 'f', 'fis', 'g', 'gis', 'a', 'b', 'h'];
  const NOTE_TITLES = ['C', 'Cis', 'D', 'Dis', 'E', 'F', 'Fis', 'G', 'Gis', 'A', 'B', 'H'];
  /* Nächster Ton der Tonleiter, z. B. 440 → { name: 'A', cents: 0 } */
  function note(f) {
    const n = 12 * Math.log2(f / 440) + 69;
    const r = Math.round(n);
    return { name: NOTE_TITLES[((r % 12) + 12) % 12], midi: r, cents: Math.round((n - r) * 100) };
  }

  const pitchWord = (f) => f < 160 ? 'sehr tief' : f < 300 ? 'tief' : f < 600 ? 'mittelhoch' : f < 850 ? 'hoch' : 'sehr hoch';
  const loudWord = (a) => a < 0.15 ? 'sehr leise' : a < 0.4 ? 'leise' : a < 0.7 ? 'mittellaut' : a < 0.9 ? 'laut' : 'sehr laut';

  /* Wie stark schwingt die Quelle nach der Zeit age (Sekunden) seit dem Anschlagen? 0 … 1 */
  function swing(kind, age) {
    const k = KINDS[kind];
    if (age < 0) return 0;
    if (!k.decay) return 1;
    const attack = Math.min(1, age / 0.02);
    return attack * Math.exp(-age / k.decay) * (age < 14 ? 1 : 0);
  }

  /* Ausschlag eines Luftteilchens im Abstand x (Bildpunkte) von der Quelle zur Zeit t.
     lambda: Wellenlänge im Bild, speed: Wellengeschwindigkeit im Bild (Zeitlupe),
     env(ts): wie stark die Quelle zur Zeit ts schwang (0 … 1). Die Welle braucht
     x / speed Sekunden bis dorthin; davor ist es noch ruhig. */
  function particle(x, t, amp, lambda, speed, air, env) {
    const ts = t - x / speed;
    if (ts < 0) return 0;
    return amp * air * (env ? env(ts) : 1) * Math.sin(2 * Math.PI * ts * speed / lambda);
  }

  /* Bild: Wellenlänge in Bildpunkten für die Frequenz f (nur zum Anschauen, nicht maßstäblich) */
  const LAMBDA_K = 30000;
  const lambdaPx = (f) => LAMBDA_K / f;

  /* ---------- Ton über Web Audio ----------
     Alles läuft über einen Begrenzer und eine feste Obergrenze der Lautstärke.
     Der Ton blendet immer weich ein und aus (kein Knacken, kein Schreck). */
  const MASTER = 0.16;  /* höchste Gesamtlautstärke */
  const MAX_SECONDS = 20;  /* Dauerton schaltet sich selbst aus */

  function audio() {
    const AC = window.AudioContext || window.webkitAudioContext;
    let ctx = null, master = null, voice = null, muted = false, killTimer = 0;
    const api = {
      supported: !!AC,
      /* Muss aus einem Tippen heraus aufgerufen werden, sonst bleibt der Ton stumm */
      wake() {
        if (!AC) return false;
        if (!ctx) {
          ctx = new AC();
          const limiter = ctx.createDynamicsCompressor();
          limiter.threshold.value = -24; limiter.knee.value = 12; limiter.ratio.value = 12;
          limiter.attack.value = 0.003; limiter.release.value = 0.25;
          master = ctx.createGain();
          master.gain.value = muted ? 0 : MASTER;
          master.connect(limiter); limiter.connect(ctx.destination);
        }
        if (ctx.state === 'suspended') ctx.resume();
        return true;
      },
      /* Ton starten: freq in Hz, level 0 … 1 (Lautstärke), kind = Schallquelle, air 0 … 1 */
      play(kind, freq, level, air) {
        if (!api.wake()) return;
        api.stop(0.04);
        const k = KINDS[kind], now = ctx.currentTime;
        const real = new Float32Array([0, ...k.tone]);
        const wave = ctx.createPeriodicWave(real, new Float32Array(real.length));
        const osc = ctx.createOscillator();
        osc.setPeriodicWave(wave);
        osc.frequency.value = clamp(freq, 40, 2000);
        const gain = ctx.createGain();
        gain.gain.value = 0;
        osc.connect(gain); gain.connect(master);
        const peak = level * air * 0.9;
        gain.gain.setValueAtTime(0, now);
        gain.gain.linearRampToValueAtTime(peak, now + (k.decay ? 0.015 : 0.08));
        if (k.decay) gain.gain.setTargetAtTime(0, now + 0.02, k.decay);
        osc.start(now);
        voice = { osc, gain, kind, peak, born: now };
        if (k.decay) { osc.stop(now + 14); osc.onended = () => { if (voice && voice.osc === osc) voice = null; }; }
        else { clearTimeout(killTimer); killTimer = setTimeout(() => api.stop(), MAX_SECONDS * 1000); }
      },
      /* Tonhöhe, Lautstärke oder Luftmenge ändern, während der Ton klingt */
      update(freq, level, air) {
        if (!voice || !ctx) return;
        const now = ctx.currentTime, k = KINDS[voice.kind];
        voice.osc.frequency.setTargetAtTime(clamp(freq, 40, 2000), now, 0.03);
        const peak = level * air * 0.9;
        if (!k.decay) voice.gain.gain.setTargetAtTime(peak, now, 0.05);
        else {
          /* Abklingender Ton: leiser oder lauter stellen, ohne neu anzuschlagen */
          const left = voice.gain.gain.value * (peak / (voice.peak || 1) || 0);
          voice.gain.gain.cancelScheduledValues(now);
          voice.gain.gain.setValueAtTime(isFinite(left) ? left : 0, now);
          voice.gain.gain.setTargetAtTime(0, now, k.decay);
        }
        voice.peak = peak;
      },
      playing() { return !!voice; },
      stop(fade = 0.12) {
        clearTimeout(killTimer);
        if (!voice || !ctx) { voice = null; return; }
        const { osc, gain } = voice, now = ctx.currentTime;
        voice = null;
        gain.gain.cancelScheduledValues(now);
        gain.gain.setValueAtTime(gain.gain.value, now);
        gain.gain.linearRampToValueAtTime(0, now + fade);
        try { osc.stop(now + fade + 0.02); } catch (e) { /* war schon aus */ }
      },
      mute(on) {
        muted = !!on;
        if (master) master.gain.setTargetAtTime(muted ? 0 : MASTER, ctx.currentTime, 0.04);
      },
      close() {
        api.stop(0.03);
        const c = ctx; ctx = null; master = null;
        if (c) setTimeout(() => c.close().catch(() => {}), 120);
      },
    };
    return api;
  }

  WW.sound = {
    SPEED, FMIN, FMAX, KINDS, FORKS, AIR, STRING_MIN, STRING_MAX, MASTER, MAX_SECONDS,
    clamp, stringFreq, wavelength, note, pitchWord, loudWord, swing, particle, lambdaPx, audio,
  };
})(window.WW);
