/* Wunderwelt – Rechnung für das Pflanzenlabor: Wächst die Pflanze oder kümmert sie?
   Eine Pflanze hat Licht, Wasser, Wärme und Erde. Jeder Wert gibt einen Faktor von
   0 (geht gar nicht) bis 1 (ideal). Die Wachstumsgeschwindigkeit ist ihr Produkt:
   Fehlt eins, bremst es alles (Minimumgesetz, stark vereinfacht).
   simulate(cond, tag) rechnet immer vom Samen aus bis zum Tag, damit der
   Zeitraffer-Regler vor und zurück laufen kann. */
(function (WW) {
  'use strict';

  const DAYS = 30;     /* Länge des Zeitraffers */
  const STEP = 0.1;    /* Rechenschritt in Tagen */

  /* germ: Tage bis zur Keimung unter besten Bedingungen; k: Wachstum; reserve: Tage, die der Vorrat im Samen reicht */
  const SEEDS = {
    kresse: { title: 'Kressesamen', germ: 1.5, k: 0.5, reserve: 4, size: 0.5 },
    bohne: { title: 'Bohne', germ: 2.5, k: 0.27, reserve: 6, size: 1 },
    sonnenblume: { title: 'Sonnenblumenkern', germ: 3.5, k: 0.2, reserve: 6, size: 1.35 },
  };
  /* water: wie viel Wasser bleibt im Boden (Sand lässt es durch), food: Nährstoffe und Lockerheit */
  const SOILS = {
    sand: { title: 'Sand', water: 0.6, food: 0.45 },
    erde: { title: 'Blumenerde', water: 1, food: 1 },
    lehm: { title: 'Lehm', water: 1.35, food: 0.7 },
  };

  /* Stückweise gerade Kurve durch Punkte [x, y] */
  function curve(points, x) {
    if (x <= points[0][0]) return points[0][1];
    for (let i = 1; i < points.length; i++) {
      if (x <= points[i][0]) {
        const [x0, y0] = points[i - 1], [x1, y1] = points[i];
        return y0 + (y1 - y0) * (x - x0) / (x1 - x0);
      }
    }
    return points[points.length - 1][1];
  }
  /* Wasser: 0 trocken, 0,5 wenig, 1 genau richtig, ab 2 Staunässe */
  const waterCurve = (a) => curve([[0, 0], [0.5, 0.6], [1, 1], [1.5, 0.75], [2.5, 0.15], [3, 0.1]], a);
  const heatCurve = (t) => curve([[0, 0], [8, 0.15], [15, 0.65], [20, 1], [26, 1], [32, 0.6], [38, 0.15], [45, 0]], t);
  /* Licht: von dunkel bis hell */
  const lightCurve = (l) => curve([[0, 0], [0.3, 0.3], [0.5, 0.55], [1, 1]], l);

  /* Nährstoffe: Erde plus Dünger. Etwas Dünger hilft (bis 1,3), zu viel „verbrennt“ die Wurzeln. */
  const OVERDOSE = 1.5;
  function foodOf(soilId, dose) {
    const food = (SOILS[soilId] || SOILS.erde).food;
    return dose > OVERDOSE ? food * 0.25 : food + 0.3 * (dose || 0);
  }

  function factors(c) {
    const soil = SOILS[c.soil] || SOILS.erde;
    return {
      L: lightCurve(c.light),
      W: waterCurve(c.water * soil.water),
      T: heatCurve(c.temp),
      S: foodOf(c.soil, c.dung),
    };
  }

  /* Was bremst am meisten? */
  function limit(F) {
    let worst = 'L';
    for (const k of ['W', 'T', 'S']) if (F[k] < F[worst]) worst = k;
    return worst;
  }

  function simulate(c, day) {
    const out = {
      seed: c.seed, F: factors(c), day, germinated: false, germDay: null, m: 0, health: 1, dead: false,
      etio: false, flower: 0, reserve: 1, stretch: 0, stage: 'leer', f: 0, deadDay: null, why: null,
    };
    if (!c.seed) return out;
    const sd = SEEDS[c.seed], F = out.F, soilWater = (SOILS[c.soil] || SOILS.erde).water;
    out.stage = 'samen';
    let germ = 0, m = 0.04, health = 1, reserve = 1, stretch = 0, t = 0;
    for (; t < day - 1e-9; t += STEP) {
      const dt = Math.min(STEP, day - t);
      /* Ohne Gießen ist nur am Anfang etwas Feuchtigkeit in der Erde, sie trocknet in 6 Tagen aus */
      const wet = c.water > 0 ? 1 : Math.max(0, 1 - t / 6) * 0.8;
      F.W = waterCurve((c.water > 0 ? c.water : wet) * (SOILS[c.soil] || SOILS.erde).water);
      const rate = F.W * F.T;
      if (!out.germinated) {
        germ += dt * rate;
        if (germ >= sd.germ) { out.germinated = true; out.germDay = t + dt; }
        continue;
      }
      if (health <= 0) break;
      /* Stress: Was zu schlecht ist, schadet. Ohne Stress erholt sich die Pflanze. */
      const bad = (x) => Math.max(0, 0.35 - x) / 0.35;
      const stress = bad(F.W) + bad(F.T) + bad(F.S);
      if (F.L < 0.05) {
        /* Dunkel: Der Vorrat im Samen wird für einen langen, blassen Trieb verbraucht */
        reserve = Math.max(0, reserve - dt / sd.reserve);
        if (reserve > 0) stretch = Math.min(1, stretch + dt * 0.07 * Math.min(1, F.W * F.T * 1.2) / sd.size);
        else health -= dt * 0.14;
        health -= dt * 0.09 * stress;
      } else {
        /* Licht: Photosynthese baut Zucker, daraus wächst die Pflanze */
        reserve = Math.min(1, reserve + dt * 0.3);
        const f = F.L * F.W * F.T * F.S;
        m += dt * sd.k * f * (m + 0.02) * (1 - m);
        stretch = Math.max(0, stretch - dt * 0.2);
        health -= dt * 0.09 * (stress + 0.5 * bad(F.L / 0.8));
        if (!stress && F.L > 0.3) health = Math.min(1, health + dt * 0.05);
      }
      health = Math.min(1, health);
      m = Math.min(1, m);
    }
    if (c.water <= 0) F.W = waterCurve(Math.max(0, 1 - day / 6) * 0.8 * soilWater);
    out.m = m;
    out.stretch = stretch;
    out.reserve = reserve;
    out.health = Math.max(0, health);
    out.dead = out.germinated && health <= 0;
    out.etio = out.germinated && F.L < 0.05;
    out.f = F.L * F.W * F.T * F.S;
    if (out.dead) { out.stage = 'tot'; }
    else if (!out.germinated) out.stage = 'samen';
    else if (out.etio) out.stage = 'dunkel';
    else if (m < 0.12) out.stage = 'keimling';
    else if (m < 0.5) out.stage = 'jung';
    else if (m < 0.85) out.stage = 'gross';
    else out.stage = 'bluete';
    if (!out.etio && !out.dead && m > 0.8 && out.health > 0.6) out.flower = Math.min(1, (m - 0.8) / 0.15);
    return out;
  }

  /* Grund für das Ergebnis: ok, oder der Faktor, der am meisten bremst */
  function reason(r, c) {
    const F = r.F;
    if (!c.seed) return 'leer';
    if (!r.germinated) {
      const wet = c.water * (SOILS[c.soil] || SOILS.erde).water;
      if (wet > 1.8 && F.W < 0.2) return 'samenNass';
      if (F.W < 0.15) return 'samenTrocken';
      if (F.T < 0.3) return c.temp > 25 ? 'samenHeiss' : 'samenKalt';
      return 'samenWartet';
    }
    if (r.etio) return r.dead ? 'dunkelTot' : r.reserve > 0 ? 'dunkel' : 'dunkelLeer';
    const w = limit(F);
    if (r.dead || F[w] < 0.6) {
      if (w === 'L') return 'schatten';
      if (w === 'W') return c.water * (SOILS[c.soil] || SOILS.erde).water > 1 ? 'nass' : 'trocken';
      if (w === 'T') return c.temp > 22 ? 'heiss' : 'kalt';
      if (c.dung > OVERDOSE) return 'duengerViel';
      return c.soil === 'sand' ? 'sand' : 'lehm';
    }
    return 'ok';
  }

  /* Werte der Stufen der Teile (Licht 0–1, Wasser als Gießmenge, Wärme in °C) */
  const VALUES = {
    sonne: { schattig: 0.5, hell: 1 }, lampe: { schwach: 0.3, hell: 0.75 },
    kanne: { wenig: 0.5, genug: 1, viel: 2.5 }, duenger: { wenig: 1, viel: 3 }, heizung: { warm: 28, heiss: 40 }, eis: { kuehl: 10, kalt: 3 },
  };
  /* Bedingungen aus dem Zustand der Werkbank { seed, soil, parts: { teil: stufe } } */
  function cond(state) {
    const p = state.parts, lv = (k) => (p[k] ? VALUES[k][p[k]] : 0);
    const warm = ['heizung', 'eis'].find((k) => p[k]);
    return {
      seed: state.seed, soil: state.soil,
      light: p.kiste ? 0 : Math.min(1, lv('sonne') + lv('lampe')),
      water: lv('kanne'),
      dung: lv('duenger'),
      temp: warm ? lv(warm) : 20,
    };
  }

  WW.plant = { DAYS, VALUES, cond, SEEDS, SOILS, simulate, factors, reason, waterCurve, heatCurve, lightCurve, curve };
})(window.WW);
