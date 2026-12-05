/* Wunderwelt – Rechnung für das Schwerkraftlabor: Fallen, Rollen, Schwingen.
   Alles ist eine Seitenansicht (2D), y zeigt nach unten (wie im Bild).
   100 Bildpunkte sind 1 Meter. Die Schwerkraft g kommt vom Planeten (Erde, Mond).
   Dinge: Kugeln (drehen sich, rollen), Klotz (rutscht), Feder (Luftwiderstand).
   Die Rampe ist ein Keil: Neigung und Oberfläche (Reibung) sind einstellbar.
   Das Pendel hängt an einem Punkt; seine Schwingzeit hängt nur von Länge und g ab. */
(function (WW) {
  'use strict';

  const PX = 100;  /* Bildpunkte je Meter */

  const PLANETS = {
    erde: { title: 'Erde', g: 9.81, air: true },
    mond: { title: 'Mond', g: 1.62, air: false },
  };
  const gpx = (planet) => PLANETS[planet].g * PX;

  /* Reibungszahl μ: wie stark die Fläche „festhält“ */
  const SURFACES = {
    eis: { title: 'Eis', mu: 0.03, color: '#9fe0ff' },
    holz: { title: 'Holz', mu: 0.25, color: '#c08048' },
    gummi: { title: 'Gummi', mu: 0.7, color: '#4a4f5c' },
  };
  const FLOOR_MU = 0.35;

  /* Masse: leicht, mittel, schwer. size: Größe im Bild */
  const MASSES = {
    leicht: { title: 'Leicht', m: 0.5, size: 0.85 },
    mittel: { title: 'Mittel', m: 1, size: 1 },
    schwer: { title: 'Schwer', m: 2, size: 1.22 },
  };

  /* r: Halbmesser (bei Quadern: halbe Höhe), hw: halbe Breite,
     e: Rückprall, k: Drehträgheit (0.4 volle Kugel, 0.67 hohl, 0 = dreht nicht),
     c: Luftwiderstand (je Bildpunkt; kleiner = fällt unbehindert) */
  const KINDS = {
    stahl: { title: 'Stahlkugel', group: 'Kugeln', r: 20, hw: 20, e: 0.3, k: 0.4, c: 0.00001, round: true },
    gummi: { title: 'Gummiball', group: 'Kugeln', r: 24, hw: 24, e: 0.85, k: 0.4, c: 0.00006, round: true },
    tischtennis: { title: 'Tischtennisball', group: 'Kugeln', r: 16, hw: 16, e: 0.75, k: 0.67, c: 0.0006, round: true },
    klotz: { title: 'Klotz', group: 'Anderes', r: 22, hw: 34, e: 0.05, k: 0, c: 0.00003, round: false },
    feder: { title: 'Feder', group: 'Anderes', r: 12, hw: 34, e: 0, k: 0, c: 0.04, round: false },
  };

  /* ---------- Dinge ---------- */
  const mass = (o) => MASSES[o.mass || 'mittel'];
  const radius = (o) => KINDS[o.kind].r * (o.kind === 'feder' ? 1 : mass(o).size);
  const halfWidth = (o) => KINDS[o.kind].hw * (o.kind === 'feder' ? 1 : mass(o).size);
  const newThing = (kind, x, y, m = 'mittel') => ({ kind, x, y, vx: 0, vy: 0, w: 0, ang: 0, mass: m, contact: null, trail: [], tt: 0, still: false });

  /* ---------- Rampe ---------- */
  /* ramp = { foot: [x, y], len, angle (Grad), surface }; links oben, rechts unten am Boden */
  function rampGeom(ramp) {
    const a = ramp.angle * Math.PI / 180, c = Math.cos(a), s = Math.sin(a);
    const F = ramp.foot, T = [F[0] - ramp.len * c, F[1] - ramp.len * s];
    return { T, F, d: [c, s], n: [s, -c], a };
  }

  /* Berührung mit einer Fläche (Normale n zeigt vom Körper weg ins Freie, t ist die Tangente).
     Rückprall, dann Reibung (mit Drehung), dann Rollwiderstand. g: Schwerkraft (Bildpunkte/s²) */
  function contactResponse(o, n, mu, g, dt, rolling) {
    const K = KINDS[o.kind], r = radius(o);
    const t = [-n[1], n[0]];
    let vn = o.vx * n[0] + o.vy * n[1];
    let jn = 0;
    if (vn < 0) {
      const e = -vn < 60 ? 0 : K.e;
      jn = -(1 + e) * vn;
      o.vx += jn * n[0]; o.vy += jn * n[1];
    }
    /* Ruhekontakt: die Schwerkraft drückt in jedem Schritt etwas hinein */
    jn = Math.max(jn, g * dt * Math.abs(n[1]) * 1.0);
    const rc = [-n[0] * r, -n[1] * r];
    const arm = [-rc[1], rc[0]];                          /* Geschwindigkeit des Berührpunkts durch Drehung: w * arm */
    const ut = o.vx * t[0] + o.vy * t[1] + o.w * (arm[0] * t[0] + arm[1] * t[1]);
    const invK = K.k ? 1 / K.k : 0;
    const jStick = -ut / (1 + invK);
    const jt = Math.max(-mu * jn, Math.min(mu * jn, jStick));
    o.vx += jt * t[0]; o.vy += jt * t[1];
    if (K.k) o.w += jt * (rc[0] * t[1] - rc[1] * t[0]) / (K.k * r * r);
    o.slip = Math.abs(jStick) > mu * jn;
    /* Rollwiderstand: Kugeln werden auf ebenem Boden langsam langsamer */
    if (rolling && K.k && !o.slip) {
      const vt = o.vx * t[0] + o.vy * t[1], slow = Math.min(Math.abs(vt), 0.02 * g * Math.abs(n[1]) * dt);
      o.vx -= Math.sign(vt) * slow * t[0]; o.vy -= Math.sign(vt) * slow * t[1];
      const left = o.vx * t[0] + o.vy * t[1];
      o.w = -left / (arm[0] * t[0] + arm[1] * t[1]);
    }
    return jn;
  }

  /* Ein Schritt für alle Dinge. world = { planet, floorY, width, ramp }, held: Ding in der Hand */
  function step(world, things, dt, held) {
    const g = gpx(world.planet), air = PLANETS[world.planet].air;
    const R = world.ramp, G = rampGeom(R), mu = SURFACES[R.surface].mu;
    for (const o of things) {
      if (o === held) continue;
      const K = KINDS[o.kind], r = radius(o), hw = halfWidth(o), m = mass(o).m;
      o.contact = null;
      o.vy += g * dt;
      if (air) {
        const sp = Math.hypot(o.vx, o.vy), c = K.c / m;
        o.vx -= c * sp * o.vx * dt; o.vy -= c * sp * o.vy * dt;
      }
      o.x += o.vx * dt; o.y += o.vy * dt;
      o.ang += o.w * dt;
      /* Wände und Decke */
      if (o.x < hw) { o.x = hw; if (o.vx < 0) o.vx *= -0.5; }
      if (o.x > world.width - hw) { o.x = world.width - hw; if (o.vx > 0) o.vx *= -0.5; }
      if (o.y < r) { o.y = r; if (o.vy < 0) o.vy *= -0.4; }
      /* Rampe */
      const px = o.x - G.T[0], py = o.y - G.T[1];
      const s = px * G.d[0] + py * G.d[1], dist = px * G.n[0] + py * G.n[1];
      if (s > -r * 0.3 && s < R.len + r && dist < r && dist > -r * 1.2) {
        o.x += G.n[0] * (r - dist); o.y += G.n[1] * (r - dist);
        contactResponse(o, G.n, mu, g, dt, false);
        o.contact = 'rampe';
      }
      /* Boden */
      if (o.y > world.floorY - r) {
        o.y = world.floorY - r;
        contactResponse(o, [0, -1], FLOOR_MU, g, dt, true);
        if (!o.contact) o.contact = 'boden';
      }
      /* Ruhe: ganz langsam und in Kontakt = stehen bleiben */
      if (o.contact && Math.hypot(o.vx, o.vy) < 3 && Math.abs(o.w * r) < 3) { o.vx = o.vy = o.w = 0; o.still = true; } else o.still = false;
    }
  }

  /* ---------- Pendel ---------- */
  /* pend = { pivot: [x, y], len, mass, phi (Winkel von unten, rechts +), w, ... } */
  const LENGTHS = { kurz: 120, lang: 240 };
  const bobRadius = (p) => 16 * mass(p).size * 1.15;
  function pendulumPeriod(len, g) { return 2 * Math.PI * Math.sqrt(len / g); }

  function newPendulum(pivot) {
    return { pivot, len: LENGTHS.lang, mass: 'mittel', phi: 0, w: 0, trail: [], tt: 0, t: 0, lastCross: null, period: 0, crossSign: 0 };
  }
  function stepPendulum(world, p, dt, held) {
    const g = gpx(world.planet), air = PLANETS[world.planet].air;
    p.t += dt;
    if (held) { p.w = 0; p.lastCross = null; return; }
    const damp = air ? 0.1 / mass(p).m : 0;
    p.w += (-(g / p.len) * Math.sin(p.phi) - damp * p.w) * dt;
    const before = p.phi;
    p.phi += p.w * dt;
    /* Schwingzeit messen: zwei Nulldurchgänge in gleicher Richtung hintereinander */
    if (before < 0 !== p.phi < 0 && before !== 0) {
      const dir = p.w > 0 ? 1 : -1, at = p.t - dt * Math.abs(p.phi) / (Math.abs(p.phi) + Math.abs(before));
      if (p.lastCross && p.lastCross[dir] !== undefined) p.period = at - p.lastCross[dir];
      p.lastCross = p.lastCross || {};
      p.lastCross[dir] = at;
    }
  }
  const bobPos = (p) => [p.pivot[0] + Math.sin(p.phi) * p.len, p.pivot[1] + Math.cos(p.phi) * p.len];

  /* ---------- Größe der Werkbank (W × H Bildpunkte) ---------- */
  function layout(world, pend, W, H) {
    const R = world.ramp;
    world.floorY = H - 36;
    world.width = W;
    R.len = Math.min(330, W * 0.42);
    R.foot = [R.len + 30, world.floorY];
    pend.pivot = [Math.max(R.foot[0] + 150, W - 210), 40];
  }
  /* Eine ganze Werkbank ohne Browser (für die Rätsel und tools/check.js) */
  function newBench(W, H) {
    const world = { planet: 'erde', floorY: 0, width: 0, ramp: { foot: [0, 0], len: 0, angle: 25, surface: 'holz' } };
    const pend = newPendulum([0, 40]);
    layout(world, pend, W, H);
    return { world, items: [], pend, ob: newWatch() };
  }
  /* Zurück zum Anfang: leere Werkbank; setup = { planet, angle, surface, length } je Rätsel */
  function resetBench(b, setup = {}) {
    b.world.planet = setup.planet || 'erde';
    b.world.ramp.angle = setup.angle || 25;
    b.world.ramp.surface = setup.surface || 'holz';
    b.items.length = 0;
    Object.assign(b.pend, { phi: 0, w: 0, trail: [], period: 0, lastCross: null, len: setup.length || LENGTHS.lang, mass: 'mittel' });
    b.ob = newWatch();
    return b;
  }
  /* Ding auf die Rampe legen, s Bildpunkte vom oberen Ende */
  function placeOnRamp(world, o, s) {
    const G = rampGeom(world.ramp), r = radius(o);
    o.x = G.T[0] + G.d[0] * s + G.n[0] * (r + 1);
    o.y = G.T[1] + G.d[1] * s + G.n[1] * (r + 1);
    return o;
  }

  /* ---------- Beobachten (für die Rätsel) ----------
     watch zählt mit, was auf der Werkbank passiert: Zeit, höchstes Tempo auf der Rampe,
     wie lange ein Ding still auf der Rampe liegt, Fallzeiten von Kugel und Feder. */
  function newWatch() { return { t: 0, rampMax: 0, rampMoon: 0, rest: 0, falls: {} }; }
  function watch(b, dt, held) {
    const ob = b.ob;
    ob.t += dt;
    let rest = 0;
    for (const o of b.items) {
      if (o === held) { o.fa = null; o.restT = 0; o.was = false; o.arr = null; continue; }
      const v = Math.hypot(o.vx, o.vy);
      if (o.contact === 'rampe') {
        ob.rampMax = Math.max(ob.rampMax, v);
        if (b.world.planet === 'mond') ob.rampMoon = Math.max(ob.rampMoon, v);
        o.was = true;
      } else if (o.contact === 'boden' && o.was && o.arr == null) o.arr = ob.t;   /* von der Rampe unten angekommen */
      o.restT = o.contact === 'rampe' && o.still ? (o.restT || 0) + dt : 0;
      rest = Math.max(rest, o.restT);
      if (!o.contact) {
        if (o.fa == null) { o.fa = ob.t; o.fy = o.y; o.f0 = o.vy; }
      } else if (o.fa != null) {
        const drop = o.y - o.fy;
        /* nur echte Fälle zählen, keine Sprünge nach oben (Rückprall) */
        if (drop >= 100 && o.f0 > -40) ob.falls[o.kind] = { dur: ob.t - o.fa, drop, planet: b.world.planet, mass: o.mass || 'mittel' };
        o.fa = null;
      }
    }
    ob.rest = rest;
  }
  /* Eine Zeit lang vorspulen (Rechnung wie im Labor) */
  function runBench(b, secs) {
    for (let i = 0; i < Math.round(secs * 240); i++) {
      step(b.world, b.items, 1 / 240, null);
      stepPendulum(b.world, b.pend, 1 / 240, false);
      watch(b, 1 / 240, null);
    }
  }

  WW.motion = {
    PX, PLANETS, SURFACES, MASSES, KINDS, LENGTHS, FLOOR_MU,
    gpx, mass, radius, halfWidth, newThing, rampGeom, step, newPendulum, stepPendulum, bobPos, bobRadius, pendulumPeriod,
    layout, newBench, resetBench, placeOnRamp, newWatch, watch, runBench,
  };
})(window.WW);
