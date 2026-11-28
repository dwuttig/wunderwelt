/* Wunderwelt – 3D-Formen. Jede Form ist {pos, nrm, idx}. */
(function (WW) {
  'use strict';
  const { V } = WW;

  /* Wie fein alle Formen unterteilt werden (1 = früher). Zentral für die ganze App:
     mehr Dreiecke = glattere Kanten und Rundungen. Die Formen werden einmal erzeugt
     und danach nur noch wiederverwendet, deshalb kostet mehr Detail kaum Leistung. */
  const DETAIL = WW.detail = 1.6;
  const fine = (n, max = 160) => Math.min(max, Math.max(3, Math.round(n * DETAIL)));

  function computeNormals(g) {
    const { pos, idx, nrm } = g;
    nrm.fill(0);
    for (let i = 0; i < idx.length; i += 3) {
      const a = idx[i] * 3, b = idx[i + 1] * 3, c = idx[i + 2] * 3;
      const ux = pos[b] - pos[a], uy = pos[b + 1] - pos[a + 1], uz = pos[b + 2] - pos[a + 2];
      const vx = pos[c] - pos[a], vy = pos[c + 1] - pos[a + 1], vz = pos[c + 2] - pos[a + 2];
      const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
      for (const k of [a, b, c]) { nrm[k] += nx; nrm[k + 1] += ny; nrm[k + 2] += nz; }
    }
    for (let i = 0; i < nrm.length; i += 3) {
      const l = Math.hypot(nrm[i], nrm[i + 1], nrm[i + 2]) || 1;
      nrm[i] /= l; nrm[i + 1] /= l; nrm[i + 2] /= l;
    }
    g.dirty = true;
    return g;
  }

  /* Gitter aus (nu+1) x (nv+1) Punkten; fn(u, v) liefert [x, y, z]. */
  function surface(fn, nu, nv) {
    const pos = new Float32Array((nu + 1) * (nv + 1) * 3);
    const idx = [];
    let k = 0;
    for (let j = 0; j <= nv; j++) {
      for (let i = 0; i <= nu; i++) {
        const p = fn(i / nu, j / nv);
        pos[k++] = p[0]; pos[k++] = p[1]; pos[k++] = p[2];
      }
    }
    for (let j = 0; j < nv; j++) {
      for (let i = 0; i < nu; i++) {
        const a = j * (nu + 1) + i, b = a + 1, c = a + nu + 1, d = c + 1;
        idx.push(a, b, d, a, d, c);
      }
    }
    return { pos, nrm: new Float32Array(pos.length), idx: new Uint32Array(idx), dirty: true };
  }

  /* Kugel; displace(richtung) liefert optional einen Radius-Faktor. */
  function sphere(radius = 1, detail = 40, displace) {
    const g = surface((u, v) => {
      const phi = u * Math.PI * 2, theta = (1 - v) * Math.PI;
      const d = [Math.sin(theta) * Math.cos(phi), Math.cos(theta), -Math.sin(theta) * Math.sin(phi)];
      const r = radius * (displace ? displace(d) : 1);
      return [d[0] * r, d[1] * r, d[2] * r];
    }, fine(detail, 72) * 2, fine(detail, 72));
    if (displace) {
      computeNormals(g);
      /* Naht und Pole glätten: Normalen gleicher Punkte zusammenlegen */
      const seen = new Map();
      for (let i = 0; i < g.pos.length; i += 3) {
        const key = [g.pos[i], g.pos[i + 1], g.pos[i + 2]].map((x) => Math.round(x * 1000)).join();
        if (!seen.has(key)) seen.set(key, []);
        seen.get(key).push(i);
      }
      for (const list of seen.values()) {
        if (list.length < 2) continue;
        let n = [0, 0, 0];
        for (const i of list) n = V.add(n, [g.nrm[i], g.nrm[i + 1], g.nrm[i + 2]]);
        n = V.norm(n);
        for (const i of list) g.nrm.set(n, i);
      }
    } else {
      for (let i = 0; i < g.pos.length; i++) g.nrm[i] = g.pos[i] / radius;
    }
    return g;
  }

  /* Sanfte "organische" Beulen für sphere(). */
  function wobble(amount, freq = 2.2, seed = 1) {
    const r = WW.random(seed);
    const p = [r() * 6, r() * 6, r() * 6];
    return (d) => 1 + amount * (
      Math.sin(d[0] * freq + p[0]) * Math.sin(d[1] * freq * 1.3 + p[1]) +
      0.5 * Math.sin(d[2] * freq * 2.1 + p[2]) * Math.sin(d[0] * freq * 1.7));
  }

  /* Rotationskörper um die y-Achse. profile = [[radius, y], ...] von unten nach oben. */
  function lathe(profile, segments = 24) {
    const g = surface((u, v) => {
      const p = profile[Math.round(v * (profile.length - 1))];
      const a = u * Math.PI * 2;
      return [Math.cos(a) * p[0], p[1], -Math.sin(a) * p[0]];
    }, fine(segments), profile.length - 1);
    return computeNormals(g);
  }

  /* Pille mit abgerundeten Enden, liegt entlang der x-Achse. */
  function capsule(length, radius, bend = 0) {
    const half = length / 2;
    const g = surface((u, v) => {
      const a = u * Math.PI * 2;
      const t = v * Math.PI;
      const s = -Math.cos(t);
      const x = s * radius + Math.sign(s) * half * WW.smooth(0, 0.75, Math.abs(s));
      const r = Math.pow(Math.sin(t), 0.7) * radius;
      const nx = x / (half + radius);
      return [x, Math.cos(a) * r + bend * (nx * nx - 0.35), -Math.sin(a) * r];
    }, fine(48), fine(56));
    return computeNormals(g);
  }

  function catmull(p, t) {
    const n = p.length - 1;
    const i = Math.min(n - 1, Math.floor(t * n)), f = t * n - i;
    const a = p[Math.max(0, i - 1)], b = p[i], c = p[i + 1], d = p[Math.min(n, i + 2)];
    const f2 = f * f, f3 = f2 * f;
    return [0, 1, 2].map((k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * f +
      (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * f2 + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * f3));
  }

  /* Schlauch durch eine Punktliste. radius: Zahl oder Funktion(t). */
  function tube(points, radius = 0.1, segments = 80, sides = 10) {
    segments = fine(segments, 240); sides = fine(sides, 32);
    const frames = [];
    let normal = null;
    for (let i = 0; i <= segments; i++) {
      const t = i / segments;
      const p = catmull(points, t);
      const tan = V.norm(V.sub(catmull(points, Math.min(1, t + 0.002)), catmull(points, Math.max(0, t - 0.002))));
      if (!normal) normal = Math.abs(tan[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0];
      normal = V.norm(V.sub(normal, V.mul(tan, V.dot(normal, tan))));
      frames.push({ p, n: normal, b: V.cross(tan, normal), tan });
    }
    const g = surface((u, v) => {
      const f = frames[Math.round(v * segments)];
      const a = u * Math.PI * 2;
      /* Enden abrunden */
      const edge = Math.min(v, 1 - v) * segments;
      const cap = edge < 1 ? 0.05 + 0.7 * edge : 1;
      const r = (typeof radius === 'function' ? radius(v) : radius) * cap;
      const c = Math.cos(a) * r, s = Math.sin(a) * r;
      return [0, 1, 2].map((k) => f.p[k] + f.n[k] * c + f.b[k] * s);
    }, sides, segments);
    return computeNormals(g);
  }

  function torus(R = 1, r = 0.05, nu = 96, nv = 10) {
    nu = fine(nu); nv = fine(nv, 32);
    const g = surface((u, v) => {
      const a = u * Math.PI * 2, b = v * Math.PI * 2;
      const q = R + r * Math.cos(b);
      return [Math.cos(a) * q, r * Math.sin(b), -Math.sin(a) * q];
    }, nu, nv);
    return computeNormals(g);
  }

  /* Flacher Ring (z. B. Planetenringe). */
  function ring(inner, outer, segments = 96) {
    segments = fine(segments);
    const g = surface((u, v) => {
      const a = u * Math.PI * 2, r = inner + (outer - inner) * v;
      return [Math.cos(a) * r, 0, Math.sin(a) * r];
    }, segments, 1);
    return computeNormals(g);
  }

  /* Zwanzigflächner mit harten Kanten; liefert auch Ecken und Kanten. */
  function icosahedron(radius = 1) {
    const t = (1 + Math.sqrt(5)) / 2;
    const v = [[-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]]
      .map((p) => V.mul(V.norm(p), radius));
    const f = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]];
    const pos = new Float32Array(f.length * 9);
    let k = 0;
    for (const face of f) for (const i of face) { pos.set(v[i], k); k += 3; }
    const idx = new Uint32Array(f.length * 3).map((_, i) => i);
    const g = computeNormals({ pos, nrm: new Float32Array(pos.length), idx });
    const edges = new Map();
    for (const face of f) {
      for (let i = 0; i < 3; i++) {
        const a = face[i], b = face[(i + 1) % 3];
        edges.set(Math.min(a, b) + '-' + Math.max(a, b), [v[a], v[b]]);
      }
    }
    g.corners = v;
    g.edges = [...edges.values()];
    return g;
  }

  /* Quader mit runden Kanten (Kantenlängen sx, sy, sz). */
  function roundedBox(sx = 1, sy = 1, sz = 1, round = 0.25, detail = 28) {
    const f = (x) => Math.sign(x) * Math.pow(Math.abs(x), round);
    return computeNormals(surface((u, v) => {
      const a = u * Math.PI * 2, t = (v - 0.5) * Math.PI;
      const c = f(Math.cos(t));
      return [c * f(Math.cos(a)) * sx / 2, f(Math.sin(t)) * sy / 2, -c * f(Math.sin(a)) * sz / 2];
    }, fine(detail, 72) * 2, fine(detail, 72)));
  }

  /* Dreikant-Prisma (Glasprisma), Dreieck in der x-y-Ebene. */
  function prism(radius = 1, depth = 1) {
    const c = [90, 210, 330].map((d) => [Math.cos(d * Math.PI / 180) * radius, Math.sin(d * Math.PI / 180) * radius]);
    const front = c.map((p) => [p[0], p[1], depth / 2]), back = c.map((p) => [p[0], p[1], -depth / 2]);
    const tris = [front, [back[0], back[2], back[1]]];
    for (let i = 0; i < 3; i++) {
      const j = (i + 1) % 3;
      tris.push([front[i], back[i], back[j]], [front[i], back[j], front[j]]);
    }
    const pos = new Float32Array(tris.flat(2));
    const g = computeNormals({ pos, nrm: new Float32Array(pos.length), idx: new Uint32Array(pos.length / 3).map((_, i) => i) });
    g.edges = [0, 1, 2].flatMap((i) => [[front[i], front[(i + 1) % 3]], [back[i], back[(i + 1) % 3]], [front[i], back[i]]]);
    return g;
  }

  WW.geo = { roundedBox, prism, surface, computeNormals, sphere, wobble, lathe, capsule, tube, torus, ring, icosahedron };
})(window.WW);
