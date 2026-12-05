/* Wunderwelt – Rechnung für das Schwimmlabor: Was schwimmt, schwebt oder sinkt?
   Alles ist eine Seitenansicht (2D): Ein Gegenstand { kind, x, y, vy, tank } hat
   eine Form mit Fläche A und eine Dichte (g pro cm³). Taucht ein Teil der Form in
   die Flüssigkeit, drückt der Auftrieb nach oben: so stark, wie die verdrängte
   Flüssigkeit wiegt (Archimedes). Der Pegel steigt um die verdrängte Fläche
   geteilt durch die Breite des Beckens. y zeigt nach unten (wie im Bild). */
(function (WW) {
  'use strict';

  const G = 900;  /* Erdbeschleunigung in Bildpunkten pro s² */

  const FLUIDS = {
    wasser: { title: 'Wasser', density: 1.0, color: '#4aa8e8' },
    salzleicht: { title: 'Wenig Salz', density: 1.08, color: '#6ec0e8' },
    salzwasser: { title: 'Salzwasser', density: 1.2, color: '#5fd0c4' },
    oel: { title: 'Öl', density: 0.92, color: '#e8c24a' },
  };

  /* Breite der Form in der Höhe dy (von −h/2 oben bis h/2 unten) */
  const ellipse = (w, h) => (dy) => w * Math.sqrt(Math.max(0, 1 - (2 * dy / h) ** 2));
  const rect = (w) => () => w;
  const trapez = (top, bottom, h) => (dy) => top + (bottom - top) * (dy / h + 0.5);

  /* w, h: Maße der Form; density: Dichte; tanks: Füllungen beim U-Boot */
  const KINDS = {
    kork: { title: 'Korken', group: 'Leicht', w: 40, h: 54, density: 0.24, width: rect(40) },
    holz: { title: 'Holzklotz', group: 'Leicht', w: 96, h: 52, density: 0.5, width: rect(96) },
    apfel: { title: 'Apfel', group: 'Leicht', w: 66, h: 62, density: 0.8, width: ellipse(66, 62) },
    eis: { title: 'Eiswürfel', group: 'Knapp', w: 56, h: 56, density: 0.92, width: rect(56) },
    ei: { title: 'Ei', group: 'Knapp', w: 44, h: 58, density: 1.08, width: ellipse(44, 58) },
    uboot: { title: 'U-Boot', group: 'Knapp', w: 112, h: 42, width: ellipse(112, 42), tanks: { leer: 0.85, halb: 1.0, voll: 1.15 } },
    knetboot: { title: 'Knete als Boot', group: 'Knete', w: 140, h: 44, width: trapez(140, 100, 44) },
    knetkugel: { title: 'Knete als Kugel', group: 'Knete', w: 52, h: 52, density: 1.6, width: ellipse(52, 52) },
    stein: { title: 'Stein', group: 'Schwer', w: 74, h: 56, density: 2.6, width: ellipse(74, 56) },
    eisen: { title: 'Eisenkugel', group: 'Schwer', w: 46, h: 46, density: 7.9, width: ellipse(46, 46) },
  };

  /* Fläche der Form unterhalb von depth (Abstand von der Oberkante), in Scheiben gerechnet */
  const SLICES = 48;
  for (const k of Object.values(KINDS)) {
    const dh = k.h / SLICES;
    k.below = [0];
    for (let i = 0; i < SLICES; i++) k.below.push(k.below[i] + k.width(-k.h / 2 + (i + 0.5) * dh) * dh);
    k.area = k.below[SLICES];
  }
  /* Die Knete ist dieselbe: gleiche Masse wie die Kugel, nur anders geformt */
  KINDS.knetboot.density = KINDS.knetkugel.density * KINDS.knetkugel.area / KINDS.knetboot.area;

  const density = (o) => {
    const k = KINDS[o.kind];
    return k.tanks ? k.tanks[o.fill || 'leer'] : k.density;
  };
  /* Eingetauchte Fläche, wenn die Oberfläche bei y = level liegt */
  function submerged(o, level) {
    const k = KINDS[o.kind], d = WW.clamp(o.y + k.h / 2 - level, 0, k.h);
    const f = (k.h - d) / k.h * SLICES, i = Math.floor(f);
    const top = i >= SLICES ? k.area : k.below[i] + (k.below[Math.min(SLICES, i + 1)] - k.below[i]) * (f - i);
    return k.area - top;
  }

  /* Wie verhält sich der Gegenstand in der Flüssigkeit? */
  function verdict(o, fluid) {
    const r = density(o) / FLUIDS[fluid].density;
    return Math.abs(r - 1) < 0.01 ? 'schwebt' : r < 1 ? 'schwimmt' : 'sinkt';
  }

  /* Pegel (y der Oberfläche): Anfangsfüllung plus verdrängte Fläche durch Breite */
  function level(tank, items) {
    let y = tank.bottom - tank.fill;
    for (let n = 0; n < 4; n++) {
      let d = 0;
      for (const o of items) if (o.tank) d += submerged(o, y);
      y = tank.bottom - tank.fill - d / tank.width;
    }
    return Math.max(y, tank.top);
  }

  /* Ein Zeitschritt. tank: { left, right, top, bottom, width, fill, fluid },
     floor: Höhe des Tischs außerhalb des Beckens. held: Gegenstand in der Hand. */
  function step(tank, floor, items, dt, held) {
    const fluid = FLUIDS[tank.fluid].density;
    const y0 = level(tank, items);
    for (const o of items) {
      if (o === held) { o.vy = 0; continue; }
      const k = KINDS[o.kind], rho = density(o);
      const s = o.tank ? submerged(o, y0) / k.area : 0;
      /* Gewicht zieht nach unten (+y), Auftrieb drückt nach oben; mitbewegte Flüssigkeit bremst */
      const m = rho + 0.5 * fluid * s;
      o.vy += G * (rho - fluid * s) / m * dt;
      /* Bremsen: schwere Dinge sinken schneller, leichte schaukeln kurz und kommen zur Ruhe */
      o.vy -= o.vy * Math.min(1, dt * (0.2 + (2.5 + 0.02 * Math.abs(o.vy)) * fluid * s / m));
      o.y += o.vy * dt;
      const ground = o.tank ? tank.bottom : floor;
      if (o.y + k.h / 2 > ground) { o.y = ground - k.h / 2; o.vy = 0; }
    }
    /* Nicht ineinander: nebeneinanderliegende Gegenstände weichen zur Seite aus */
    for (let pass = 0; pass < 3; pass++) {
      for (let i = 0; i < items.length; i++) for (let j = i + 1; j < items.length; j++) {
        const a = items[i], b = items[j];
        if (a.tank !== b.tank || a === held || b === held) continue;
        const ka = KINDS[a.kind], kb = KINDS[b.kind];
        const ox = (ka.w + kb.w) / 2 + 4 - Math.abs(a.x - b.x), oy = (ka.h + kb.h) / 2 - Math.abs(a.y - b.y);
        if (ox <= 0 || oy <= 0) continue;
        const s = a.x < b.x || (a.x === b.x && i < j) ? -1 : 1;
        a.x += s * ox / 2; b.x -= s * ox / 2;
      }
      for (const o of items) if (o !== held) keep(tank, o);
    }
  }

  /* Im Becken bleiben: zwischen den Wänden */
  function keep(tank, o) {
    if (!o.tank) return;
    const w = KINDS[o.kind].w / 2;
    o.x = WW.clamp(o.x, tank.left + w + 2, tank.right - w - 2);
  }

  WW.buoyancy = { G, FLUIDS, KINDS, density, submerged, verdict, level, step, keep };
})(window.WW);
