/* Wunderwelt – kleine Mathe-Helfer (Matrizen spaltenweise, wie WebGL sie erwartet). */
window.WW = window.WW || {};

(function (WW) {
  'use strict';

  const V = {
    add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]],
    sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
    mul: (a, s) => [a[0] * s, a[1] * s, a[2] * s],
    dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
    cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
    len: (a) => Math.hypot(a[0], a[1], a[2]),
    norm: (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; },
    lerp: (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t],
  };

  const M = {
    identity: () => new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]),
    multiply(a, b) {
      const o = new Float32Array(16);
      for (let c = 0; c < 4; c++) {
        for (let r = 0; r < 4; r++) {
          o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
        }
      }
      return o;
    },
    /* Verschieben * (Basis) * Drehen (x, dann y, dann z) * Skalieren */
    compose(pos, rot, scale, basis) {
      const cx = Math.cos(rot[0]), sx = Math.sin(rot[0]);
      const cy = Math.cos(rot[1]), sy = Math.sin(rot[1]);
      const cz = Math.cos(rot[2]), sz = Math.sin(rot[2]);
      let m = new Float32Array([
        cy * cz, cy * sz, -sy, 0,
        sx * sy * cz - cx * sz, sx * sy * sz + cx * cz, sx * cy, 0,
        cx * sy * cz + sx * sz, cx * sy * sz - sx * cz, cx * cy, 0,
        0, 0, 0, 1,
      ]);
      if (basis) m = M.multiply(basis, m);
      for (let i = 0; i < 3; i++) {
        m[i] *= scale[0]; m[4 + i] *= scale[1]; m[8 + i] *= scale[2];
      }
      m[12] = pos[0]; m[13] = pos[1]; m[14] = pos[2];
      return m;
    },
    /* Drehmatrix, die die y-Achse in Richtung dir zeigen lässt. */
    alignY(dir) {
      const y = V.norm(dir);
      const helper = Math.abs(y[1]) > 0.95 ? [1, 0, 0] : [0, 1, 0];
      const x = V.norm(V.cross(helper, y));
      const z = V.cross(x, y);
      return new Float32Array([x[0], x[1], x[2], 0, y[0], y[1], y[2], 0, z[0], z[1], z[2], 0, 0, 0, 0, 1]);
    },
    perspective(fov, aspect, near, far, shiftX, shiftY) {
      const f = 1 / Math.tan(fov / 2);
      return new Float32Array([
        f / aspect, 0, 0, 0,
        0, f, 0, 0,
        -shiftX, -shiftY, (far + near) / (near - far), -1,
        0, 0, (2 * far * near) / (near - far), 0,
      ]);
    },
    lookAt(eye, target) {
      const z = V.norm(V.sub(eye, target));
      const x = V.norm(V.cross([0, 1, 0], z));
      const y = V.cross(z, x);
      return new Float32Array([
        x[0], y[0], z[0], 0,
        x[1], y[1], z[1], 0,
        x[2], y[2], z[2], 0,
        -V.dot(x, eye), -V.dot(y, eye), -V.dot(z, eye), 1,
      ]);
    },
    /* Inverse-Transponierte des 3x3-Teils (für Normalen). */
    normalMatrix(m) {
      const a = m[0], b = m[1], c = m[2], d = m[4], e = m[5], f = m[6], g = m[8], h = m[9], i = m[10];
      const A = e * i - f * h, B = f * g - d * i, C = d * h - e * g;
      let det = a * A + b * B + c * C;
      det = Math.abs(det) < 1e-12 ? 1 : 1 / det;
      return new Float32Array([
        A * det, B * det, C * det,
        (c * h - b * i) * det, (a * i - c * g) * det, (b * g - a * h) * det,
        (b * f - c * e) * det, (c * d - a * f) * det, (a * e - b * d) * det,
      ]);
    },
    point(m, p) {
      return [
        m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12],
        m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13],
        m[2] * p[0] + m[6] * p[1] + m[10] * p[2] + m[14],
      ];
    },
  };

  /* Wiederholbarer Zufall, damit Szenen immer gleich aussehen. */
  function random(seed) {
    let s = seed >>> 0 || 1;
    return function () {
      s = (s + 0x6d2b79f5) >>> 0;
      let t = s;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
  const mix = (a, b, t) => a + (b - a) * t;

  /* Gleichmäßig verteilte Richtungen auf einer Kugel. */
  function sphereDirections(n) {
    const out = [];
    const golden = Math.PI * (3 - Math.sqrt(5));
    for (let i = 0; i < n; i++) {
      const y = 1 - ((i + 0.5) / n) * 2;
      const r = Math.sqrt(1 - y * y);
      out.push([Math.cos(golden * i) * r, y, Math.sin(golden * i) * r]);
    }
    return out;
  }

  Object.assign(WW, { V, M, random, clamp, smooth, mix, sphereDirections });
})(window.WW);
