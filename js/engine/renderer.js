/* Wunderwelt – WebGL2-Zeichner: durchscheinendes Material, Leuchtpunkte, Glüh-Effekt. */
(function (WW) {
  'use strict';
  const { M } = WW;

  /* Wie stark alles leuchtet – zentral für die ganze App (1 = das frühere, sehr starke Glühen).
     bloom: Lichthof um helle Stellen, threshold: ab welcher Helligkeit etwas überhaupt glüht,
     rim: leuchtende Ränder der glasigen Modelle, emissive: Eigenleuchten der Modelle,
     flat: Leuchtschatten der Oberfläche (CSS) und der 2D-Werkbänke. */
  const GLOW = WW.glow = { bloom: 0.5, threshold: 0.68, rim: 0.7, emissive: 0.75, flat: 0.55 };
  if (typeof document !== 'undefined' && document.documentElement) document.documentElement.style.setProperty('--glow', GLOW.flat);

  const MESH_VS = `#version 300 es
  layout(location=0) in vec3 aPos;
  layout(location=1) in vec3 aNrm;
  uniform mat4 uModel, uViewProj;
  uniform mat3 uNormal;
  out vec3 vWorld, vNrm, vObj;
  void main() {
    vec4 w = uModel * vec4(aPos, 1.0);
    vWorld = w.xyz; vNrm = uNormal * aNrm; vObj = aPos;
    gl_Position = uViewProj * w;
  }`;

  const MESH_FS = `#version 300 es
  precision highp float;
  in vec3 vWorld, vNrm, vObj;
  uniform vec3 uEye, uColor, uRim;
  uniform float uOpacity, uRimPower, uEmissive, uRimAlpha, uNoise, uNoiseScale, uAdd, uSpec;
  uniform vec4 uCut;
  uniform vec3 uSun, uColor2;
  uniform float uBlend, uFlat, uRimGain, uEmitGain;
  out vec4 outColor;
  float hash(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
  float noise(vec3 p) {
    vec3 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x), mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
               mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x), mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y), f.z);
  }
  void main() {
    if (dot(uCut.xyz, uCut.xyz) > 0.0 && dot(vObj, uCut.xyz) > uCut.w) discard;
    vec3 v = normalize(uEye - vWorld);
    vec3 n = normalize(vNrm);
    vec3 outward = n;
    if (dot(n, v) < 0.0) n = -n;
    vec3 base = uColor;
    if (uBlend > 0.0) {   /* zweite Farbe in Flecken (Kontinente, Mondmeere) */
      float f = noise(vObj * uBlend) * 0.7 + noise(vObj * uBlend * 2.6) * 0.3;
      base = mix(uColor, uColor2, smoothstep(0.5, 0.58, f));
    }
    float facing = clamp(dot(n, v), 0.0, 1.0);
    float fres = pow(1.0 - facing, uRimPower);
    vec3 key = normalize(vec3(-0.45, 0.75, 0.6));
    vec3 fill = normalize(vec3(0.7, -0.35, 0.3));
    float diff = max(dot(n, key) * 0.6 + 0.4, 0.0);
    vec3 col = base * (0.18 + 0.78 * diff) + base * vec3(0.55, 0.75, 0.9) * max(dot(n, fill), 0.0) * 0.18;
    float day = 1.0;
    if (dot(uSun, uSun) > 0.0) {   /* nur die Sonne beleuchtet: klare Tag-Nacht-Grenze */
      float d = dot(outward, normalize(uSun));
      day = smoothstep(-0.03, 0.1, d);
      col = base * (0.07 + day * (0.42 + 0.62 * max(d, 0.0)));
    }
    if (uNoise > 0.0) {
      float t = noise(vObj * uNoiseScale) * 0.65 + noise(vObj * uNoiseScale * 2.7) * 0.35;
      col *= 1.0 + (t - 0.5) * uNoise * 2.0;
    }
    col += base * uEmissive * uEmitGain;
    col += uRim * fres * day * uRimGain;
    col += vec3(1.0, 0.95, 0.88) * pow(max(dot(reflect(-key, n), v), 0.0), 40.0) * uSpec;
    if (uFlat > 0.0) col = base * (1.0 + uEmissive);
    float a = clamp(uOpacity + fres * uRimAlpha, 0.0, 1.0);
    float fade = min(uOpacity * 20.0, 1.0);
    a *= fade;
    outColor = vec4(col * a, a * (1.0 - uAdd));
  }`;

  const POINT_VS = `#version 300 es
  layout(location=0) in vec4 aPosSize;
  layout(location=1) in vec4 aColor;
  layout(location=2) in float aKind;
  uniform mat4 uModel, uViewProj;
  uniform float uScale, uAlpha, uSizeScale;
  out vec4 vColor; out float vKind;
  void main() {
    gl_Position = uViewProj * uModel * vec4(aPosSize.xyz, 1.0);
    gl_PointSize = aPosSize.w * uSizeScale * uScale / max(gl_Position.w, 0.1);
    vColor = vec4(aColor.rgb, aColor.a * uAlpha); vKind = aKind;
  }`;

  const POINT_FS = `#version 300 es
  precision highp float;
  in vec4 vColor; in float vKind;
  out vec4 outColor;
  void main() {
    vec2 p = gl_PointCoord * 2.0 - 1.0;
    float d = length(p);
    if (d > 1.0) discard;
    float i;
    vec3 col = vColor.rgb;
    if (vKind < 0.5) {            /* weicher Schein */
      i = exp(-d * d * 5.0) * (1.0 - d);
    } else if (vKind < 1.5) {     /* Lichtblase */
      float edge = 1.0 - smoothstep(0.62, 0.72, d);
      float rim = smoothstep(0.3, 0.64, d) * edge;
      float shine = exp(-dot(p - vec2(-0.2, -0.24), p - vec2(-0.2, -0.24)) * 55.0);
      float core = exp(-d * d * 16.0) * 0.55;
      float halo = exp(-d * d * 3.5) * (1.0 - d) * 0.45;
      i = rim * 0.75 + shine + core + halo + edge * 0.08;
      col = mix(col, vec3(1.0), clamp(shine + core, 0.0, 1.0));
    } else {                      /* unscharfes Bokeh */
      i = (1.0 - smoothstep(0.6, 1.0, d)) * (0.5 + 0.5 * smoothstep(0.35, 0.75, d));
    }
    outColor = vec4(col * i * vColor.a, 0.0);
  }`;

  const QUAD_VS = `#version 300 es
  out vec2 vUv;
  void main() {
    vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
    vUv = p; gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
  }`;

  /* Ein Bild je Welt; uTheme = themes[...].index. Helle Flächen bleiben unter
     etwa 0.55, sonst lässt der Glüh-Effekt sie ausbleichen. */
  const BACK_FS = `#version 300 es
  precision highp float;
  in vec2 vUv; uniform vec2 uRes; uniform float uTime; uniform int uTheme;
  out vec4 outColor;
  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1,0)), f.x), mix(hash(i + vec2(0,1)), hash(i + vec2(1,1)), f.x), f.y);
  }
  float fbm(vec2 p) { float s = 0.0, a = 0.5; for (int i = 0; i < 5; i++) { s += a * noise(p); p *= 2.03; a *= 0.5; } return s; }

  vec3 zelle(vec2 p) {
    float cloud = fbm(p * 2.4 + vec2(uTime * 0.008, -uTime * 0.005));
    float fine = fbm(p * 6.0 + cloud * 2.0);
    float center = exp(-dot(p, p) * 1.9);
    vec3 col = mix(vec3(0.035, 0.065, 0.085), vec3(0.19, 0.28, 0.32), center * 0.75 + cloud * 0.35 - 0.12);
    col += vec3(0.07, 0.1, 0.11) * smoothstep(0.42, 0.85, fine) * 0.7;
    float r = length(p * vec2(0.8, 1.1)) + (cloud - 0.5) * 0.35;
    return col + vec3(0.08, 0.12, 0.14) * exp(-pow((r - 0.66) * 13.0, 2.0)) * 0.6;
  }

  vec3 garten(vec2 p, float aspect) {
    vec3 col = mix(vec3(0.47, 0.60, 0.54), vec3(0.10, 0.31, 0.54), smoothstep(-0.2, 0.5, p.y));
    vec2 s = p - vec2(aspect * 0.34, 0.36);
    col += vec3(0.42, 0.30, 0.08) * exp(-dot(s, s) * 22.0);
    float cloud = fbm(p * vec2(1.7, 3.4) + vec2(uTime * 0.012, 0.0));
    col = mix(col, vec3(0.50, 0.55, 0.56), smoothstep(0.52, 0.8, cloud) * 0.6 * smoothstep(-0.05, 0.3, p.y));
    for (int k = 0; k < 3; k++) {
      float f = float(k);
      float h = -0.13 - f * 0.11 + 0.17 * (noise(vec2(p.x * (1.5 + f * 0.7) + f * 9.0, f)) - 0.45);
      vec3 hill = mix(vec3(0.22, 0.46, 0.24), vec3(0.04, 0.16, 0.05), f * 0.5);
      hill *= 0.8 + 0.45 * fbm(p * (9.0 + f * 5.0));
      col = mix(col, hill, smoothstep(0.012 - f * 0.003, -0.004, p.y - h));
    }
    float blades = -0.43 + 0.07 * noise(vec2(p.x * 38.0 + sin(uTime * 0.8 + p.x * 4.0) * 0.5, 3.0)) * noise(vec2(p.x * 9.0, 1.0)) * 1.7;
    return mix(col, vec3(0.02, 0.085, 0.03), smoothstep(0.006, -0.006, p.y - blades));
  }

  vec3 licht(vec2 p) {
    vec3 col = mix(vec3(0.018, 0.01, 0.055), vec3(0.13, 0.065, 0.23), exp(-dot(p, p) * 1.7));
    col += vec3(0.04, 0.015, 0.07) * fbm(p * 3.0 + uTime * 0.01);
    float across = dot(p, normalize(vec2(-0.55, 1.0)));
    for (int i = 0; i < 6; i++) {
      float f = float(i);
      vec3 hue = 0.5 + 0.5 * cos(6.2831 * (f / 7.0 + vec3(0.0, 0.67, 0.33)));
      float d = across - 0.19 - f * 0.036 - 0.012 * sin(uTime * 0.2);
      col += hue * exp(-d * d * 2600.0) * 0.12 * (0.7 + 0.3 * noise(vec2(p.x * 5.0 - uTime * 0.2, f)));
    }
    if (p.y < -0.16) {
      float depth = 0.16 / (-p.y - 0.12);
      vec2 g = vec2(p.x * depth * 14.0, depth * 14.0 + uTime * 0.12);
      vec2 q = abs(fract(g) - 0.5) / fwidth(g);
      float line = 1.0 - min(min(q.x, q.y), 1.0);
      col += vec3(0.2, 0.35, 0.6) * line * smoothstep(-0.17, -0.45, p.y) * 0.5;
    }
    return col;
  }

  float hexEdge(vec2 p) {
    vec2 s = vec2(1.0, 1.7320508);
    vec2 a = mod(p, s) - s * 0.5, b = mod(p - s * 0.5, s) - s * 0.5;
    vec2 h = abs(dot(a, a) < dot(b, b) ? a : b);
    return 0.5 - max(dot(h, s * 0.5), h.x);
  }

  vec3 labor(vec2 p) {
    vec3 col = mix(vec3(0.012, 0.055, 0.085), vec3(0.06, 0.23, 0.26), exp(-dot(p - vec2(0.0, 0.15), p - vec2(0.0, 0.15)) * 1.6));
    float e = hexEdge(p * 9.0);
    col += vec3(0.07, 0.2, 0.2) * (1.0 - smoothstep(0.0, 0.05, e)) * (0.25 + 0.5 * fbm(p * 2.5 + uTime * 0.02));
    col += vec3(0.1, 0.16, 0.14) * exp(-pow(p.x * 1.9, 2.0)) * smoothstep(0.0, 0.55, p.y) * 0.6;
    if (p.y < -0.375) {
      vec3 bench = mix(vec3(0.16, 0.1, 0.075), vec3(0.04, 0.025, 0.03), smoothstep(-0.375, -0.52, p.y));
      col = bench * (0.85 + 0.3 * noise(vec2(p.x * 4.0, p.y * 60.0)));
    }
    return col + vec3(0.25, 0.4, 0.4) * exp(-pow((p.y + 0.375) * 260.0, 2.0)) * 0.5;
  }

  float stars(vec2 p, float scale, float rare) {
    vec2 g = p * scale, i = floor(g), f = fract(g);
    float h = hash(i);
    if (h < rare) return 0.0;
    vec2 at = 0.2 + 0.6 * vec2(hash(i + 3.1), hash(i + 7.7));
    float twinkle = 0.65 + 0.35 * sin(uTime * (0.6 + 2.0 * hash(i + 1.3)) + h * 60.0);
    return exp(-dot(f - at, f - at) * 130.0) * twinkle;
  }

  vec3 weltraum(vec2 p) {
    vec3 col = vec3(0.006, 0.01, 0.032);
    float n = fbm(p * 2.2 + 4.0), m = fbm(p * 4.5 - n * 1.5);
    float band = exp(-pow(dot(p, normalize(vec2(-0.45, 1.0))) * 3.2 + (n - 0.5) * 1.2, 2.0));
    col += vec3(0.10, 0.07, 0.19) * band * smoothstep(0.25, 0.8, m);
    col += vec3(0.02, 0.07, 0.15) * smoothstep(0.45, 0.85, n) * 0.8;
    col += vec3(0.13, 0.03, 0.09) * smoothstep(0.55, 0.9, fbm(p * 3.0 + 11.0)) * 0.6;
    col += vec3(0.8, 0.86, 1.0) * stars(p, 22.0, 0.9) * 0.9;
    col += vec3(1.0, 0.92, 0.8) * stars(p + 5.0, 55.0, 0.88) * 0.55;
    return col + vec3(0.7, 0.75, 0.9) * stars(p + 9.0, 130.0, 0.9 - band * 0.2) * 0.35;
  }

  vec3 tafel(vec2 p, float aspect) {
    vec3 col = mix(vec3(0.035, 0.105, 0.08), vec3(0.085, 0.215, 0.16), exp(-dot(p, p) * 1.2));
    float smudge = fbm(p * vec2(2.2, 4.5) + vec2(fbm(p * 3.0) * 1.5, 0.0));
    col += vec3(0.09, 0.1, 0.09) * smoothstep(0.45, 0.9, smudge) * 0.55;
    vec2 g = p * 11.0;
    vec2 q = abs(fract(g) - 0.5) / fwidth(g);
    col += vec3(0.5, 0.6, 0.55) * (1.0 - min(min(q.x, q.y), 1.0)) * 0.05;
    col += (noise(p * 420.0) - 0.5) * 0.035;
    /* Holzrahmen */
    float edge = min(aspect * 0.5 - abs(p.x), 0.5 - abs(p.y));
    if (edge < 0.017) {
      bool side = aspect * 0.5 - abs(p.x) < 0.5 - abs(p.y);
      vec2 along = side ? p.yx : p;
      col = vec3(0.27, 0.15, 0.07) * (0.7 + 0.6 * noise(along * vec2(7.0, 260.0)));
      col *= smoothstep(0.0, 0.004, abs(edge - 0.0155)) * (0.75 + 0.25 * smoothstep(0.0, 0.017, edge));
    }
    return col;
  }

  /* Im Körper: warmes Dunkelrot, weiche Gewebefalten */
  vec3 koerper(vec2 p) {
    float n = fbm(p * 2.0 + vec2(uTime * 0.015, 0.0));
    vec3 col = mix(vec3(0.07, 0.012, 0.028), vec3(0.30, 0.07, 0.09), exp(-dot(p, p) * 1.5) * 0.8 + n * 0.35 - 0.12);
    float w = p.y * 7.0 + fbm(p * 2.6 - uTime * 0.01) * 5.0;
    col += vec3(0.13, 0.035, 0.04) * pow(0.5 + 0.5 * sin(w), 6.0) * 0.6;
    return col + vec3(0.1, 0.03, 0.05) * smoothstep(0.55, 0.9, fbm(p * 7.0 + n));
  }

  /* Werkstatt: Blaupause mit Rechenpapier und Leiterbahnen */
  vec3 werkstatt(vec2 p) {
    vec3 col = mix(vec3(0.012, 0.045, 0.11), vec3(0.045, 0.15, 0.30), exp(-dot(p, p) * 1.3));
    for (int k = 0; k < 2; k++) {
      float s = k == 0 ? 14.0 : 2.8;
      vec2 g = p * s, q = abs(fract(g) - 0.5) / fwidth(g);
      col += vec3(0.35, 0.6, 0.9) * (1.0 - min(min(q.x, q.y), 1.0)) * (k == 0 ? 0.07 : 0.13);
    }
    vec2 c = floor(p * 7.0), f = fract(p * 7.0) - 0.5;
    float h = hash(c);
    float far = smoothstep(0.18, 0.55, length(p * vec2(0.65, 1.0)));
    float track = h > 0.82 ? smoothstep(0.05, 0.02, abs(h > 0.91 ? f.x : f.y)) : 0.0;
    float dot_ = h > 0.82 ? smoothstep(0.13, 0.09, length(f)) : 0.0;
    float pulse = 0.5 + 0.5 * sin(uTime * 1.3 + h * 50.0);
    col += vec3(0.9, 0.62, 0.22) * (track * 0.12 + dot_ * 0.22 * pulse) * far;
    return col + (noise(p * 300.0) - 0.5) * 0.02;
  }

  /* Himmel: Blau mit ziehenden Wolken */
  vec3 himmel(vec2 p) {
    vec3 col = mix(vec3(0.40, 0.55, 0.62), vec3(0.05, 0.19, 0.43), smoothstep(-0.45, 0.45, p.y));
    for (int k = 0; k < 2; k++) {
      float f = float(k);
      float c = fbm(p * vec2(1.6 + f, 3.0 + f * 1.5) + vec2(uTime * (0.015 + f * 0.012), f * 5.0));
      col = mix(col, vec3(0.55, 0.60, 0.66), smoothstep(0.52, 0.82, c) * (0.55 - f * 0.2));
    }
    return col;
  }

  /* Landschaft: Abendhimmel, Berge, Meer */
  vec3 erde(vec2 p, float aspect) {
    vec3 col = mix(vec3(0.50, 0.40, 0.34), vec3(0.06, 0.16, 0.33), smoothstep(-0.15, 0.45, p.y));
    vec2 s = p - vec2(-aspect * 0.3, 0.12);
    col += vec3(0.40, 0.20, 0.05) * exp(-dot(s, s) * 16.0);
    col = mix(col, vec3(0.52, 0.46, 0.46), smoothstep(0.55, 0.85, fbm(p * vec2(1.4, 4.0) + vec2(uTime * 0.01, 2.0))) * 0.4 * smoothstep(0.0, 0.25, p.y));
    for (int k = 0; k < 2; k++) {
      float f = float(k);
      float x = p.x * (1.3 + f * 0.8) + f * 4.0;
      float h = -0.12 - f * 0.1 + 0.34 * (noise(vec2(x, f)) - 0.45) + 0.09 * (noise(vec2(x * 3.5, f + 2.0)) - 0.5);
      vec3 rock = mix(vec3(0.19, 0.19, 0.27), vec3(0.08, 0.10, 0.13), f) * (0.82 + 0.4 * fbm(p * 14.0));
      col = mix(col, rock, smoothstep(0.005, -0.003, p.y - h));
    }
    if (p.y < -0.33) {
      vec3 sea = mix(vec3(0.10, 0.24, 0.31), vec3(0.015, 0.06, 0.11), smoothstep(-0.33, -0.5, p.y));
      sea += vec3(0.25, 0.30, 0.30) * smoothstep(0.62, 0.9, noise(vec2(p.x * 14.0 + uTime * 0.25, p.y * 110.0))) * 0.35;
      col = sea;
    }
    return col;
  }

  /* Vulkanland: Glut am Horizont, dunkler Fels, Aschewolken */
  vec3 vulkan(vec2 p) {
    vec3 col = mix(vec3(0.34, 0.10, 0.04), vec3(0.045, 0.022, 0.035), smoothstep(-0.35, 0.3, p.y));
    float smoke = fbm(p * vec2(2.0, 2.6) + vec2(uTime * 0.02, -uTime * 0.035));
    col = mix(col, vec3(0.12, 0.085, 0.085), smoothstep(0.45, 0.8, smoke) * 0.7);
    float h = -0.31 + 0.12 * (noise(vec2(p.x * 3.0, 1.0)) - 0.5) + 0.05 * (noise(vec2(p.x * 13.0, 4.0)) - 0.5);
    if (p.y < h) {
      col = vec3(0.045, 0.028, 0.03) * (0.7 + 0.8 * fbm(p * 12.0));
      float crack = 1.0 - smoothstep(0.0, 0.035, abs(fbm(p * vec2(5.0, 11.0) + 3.0) - 0.5));
      col += vec3(0.8, 0.24, 0.03) * crack * smoothstep(h, h - 0.12, p.y) * (0.45 + 0.2 * sin(uTime + p.x * 8.0));
    }
    return col;
  }

  void main() {
    float aspect = uRes.x / uRes.y;
    vec2 p = (vUv - 0.5) * vec2(aspect, 1.0);
    vec3 col;
    if (uTheme == 1) col = garten(p, aspect);
    else if (uTheme == 2) col = licht(p);
    else if (uTheme == 3) col = labor(p);
    else if (uTheme == 4) col = weltraum(p);
    else if (uTheme == 5) col = tafel(p, aspect);
    else if (uTheme == 6) col = koerper(p);
    else if (uTheme == 7) col = werkstatt(p);
    else if (uTheme == 8) col = himmel(p);
    else if (uTheme == 9) col = erde(p, aspect);
    else if (uTheme == 10) col = vulkan(p);
    else col = zelle(p);
    outColor = vec4(col + (hash(gl_FragCoord.xy) - 0.5) / 180.0, 1.0);
  }`;

  const BRIGHT_FS = `#version 300 es
  precision highp float;
  in vec2 vUv; uniform sampler2D uTex; uniform vec2 uTexel; uniform float uThreshold; out vec4 outColor;
  void main() {
    vec3 c = vec3(0.0);
    for (int x = -1; x <= 1; x += 2) for (int y = -1; y <= 1; y += 2) c += texture(uTex, vUv + vec2(x, y) * uTexel).rgb;
    c *= 0.25;
    float l = max(c.r, max(c.g, c.b));
    outColor = vec4(c * smoothstep(uThreshold, uThreshold + 0.5, l), 1.0);
  }`;

  const BLUR_FS = `#version 300 es
  precision highp float;
  in vec2 vUv; uniform sampler2D uTex; uniform vec2 uDir; out vec4 outColor;
  void main() {
    vec3 c = texture(uTex, vUv).rgb * 0.227;
    c += (texture(uTex, vUv + uDir * 1.385).rgb + texture(uTex, vUv - uDir * 1.385).rgb) * 0.316;
    c += (texture(uTex, vUv + uDir * 3.231).rgb + texture(uTex, vUv - uDir * 3.231).rgb) * 0.070;
    outColor = vec4(c, 1.0);
  }`;

  const FINAL_FS = `#version 300 es
  precision highp float;
  in vec2 vUv; uniform sampler2D uScene, uGlowA, uGlowB; uniform float uOpaque, uBloom; out vec4 outColor;
  void main() {
    vec4 s = texture(uScene, vUv);
    vec3 glow = (texture(uGlowA, vUv).rgb * 0.55 + texture(uGlowB, vUv).rgb * 0.65) * uBloom;
    vec3 c = s.rgb + glow * (1.0 - s.rgb * 0.55);
    c = mix(c, 1.0 - exp(-c * 1.9), smoothstep(0.75, 1.3, max(c.r, max(c.g, c.b))));
    vec2 q = vUv - 0.5;
    c *= mix(1.0, 1.0 - dot(q, q) * 0.75, uOpaque);
    float a = max(uOpaque, max(s.a, clamp(max(c.r, max(c.g, c.b)), 0.0, 1.0)));
    outColor = vec4(min(c, vec3(a)), a);
  }`;

  class Renderer {
    constructor(canvas) {
      const gl = canvas.getContext('webgl2', { antialias: false, alpha: true, premultipliedAlpha: true });
      if (!gl) throw new Error('WebGL2 nicht verfügbar');
      this.gl = gl;
      this.canvas = canvas;
      this.buffers = new WeakMap();
      this.programs = {
        mesh: this.program(MESH_VS, MESH_FS),
        point: this.program(POINT_VS, POINT_FS),
        back: this.program(QUAD_VS, BACK_FS),
        bright: this.program(QUAD_VS, BRIGHT_FS),
        blur: this.program(QUAD_VS, BLUR_FS),
        final: this.program(QUAD_VS, FINAL_FS),
      };
      this.emptyVao = gl.createVertexArray();
      this.targets = null;
      this.samples = Math.min(4, gl.getParameter(gl.MAX_SAMPLES));
    }

    program(vs, fs) {
      const gl = this.gl;
      const p = gl.createProgram();
      for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
        const s = gl.createShader(type);
        gl.shaderSource(s, src);
        gl.compileShader(s);
        if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
        gl.attachShader(p, s);
      }
      gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
      const u = {};
      const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
      for (let i = 0; i < n; i++) {
        const name = gl.getActiveUniform(p, i).name;
        u[name] = gl.getUniformLocation(p, name);
      }
      return { p, u };
    }

    meshBuffer(geo) {
      const gl = this.gl;
      let b = this.buffers.get(geo);
      if (!b) {
        b = { vao: gl.createVertexArray(), pos: gl.createBuffer(), nrm: gl.createBuffer(), idx: gl.createBuffer() };
        gl.bindVertexArray(b.vao);
        [b.pos, b.nrm].forEach((buf, i) => {
          gl.bindBuffer(gl.ARRAY_BUFFER, buf);
          gl.enableVertexAttribArray(i);
          gl.vertexAttribPointer(i, 3, gl.FLOAT, false, 0, 0);
        });
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, b.idx);
        gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, geo.idx, gl.STATIC_DRAW);
        this.buffers.set(geo, b);
        geo.dirty = true;
      }
      gl.bindVertexArray(b.vao);
      if (geo.dirty) {
        gl.bindBuffer(gl.ARRAY_BUFFER, b.pos);
        gl.bufferData(gl.ARRAY_BUFFER, geo.pos, gl.DYNAMIC_DRAW);
        gl.bindBuffer(gl.ARRAY_BUFFER, b.nrm);
        gl.bufferData(gl.ARRAY_BUFFER, geo.nrm, gl.DYNAMIC_DRAW);
        geo.dirty = false;
      }
    }

    cloudBuffer(cloud) {
      const gl = this.gl;
      let b = this.buffers.get(cloud);
      if (!b) {
        b = { vao: gl.createVertexArray(), data: gl.createBuffer() };
        gl.bindVertexArray(b.vao);
        gl.bindBuffer(gl.ARRAY_BUFFER, b.data);
        [[4, 0], [4, 16], [1, 32]].forEach(([size, off], i) => {
          gl.enableVertexAttribArray(i);
          gl.vertexAttribPointer(i, size, gl.FLOAT, false, 36, off);
        });
        this.buffers.set(cloud, b);
        cloud.dirty = true;
      }
      gl.bindVertexArray(b.vao);
      if (cloud.dirty) {
        gl.bindBuffer(gl.ARRAY_BUFFER, b.data);
        gl.bufferData(gl.ARRAY_BUFFER, cloud.data, gl.DYNAMIC_DRAW);
        cloud.dirty = false;
      }
    }

    /* Grafikspeicher einer Szene wieder freigeben. */
    release(nodes) {
      const gl = this.gl;
      const walk = (n) => {
        for (const key of [n.geo, n.cloud]) {
          const b = key && this.buffers.get(key);
          if (!b) continue;
          gl.deleteVertexArray(b.vao);
          for (const name of ['pos', 'nrm', 'idx', 'data']) if (b[name]) gl.deleteBuffer(b[name]);
          this.buffers.delete(key);
        }
        n.children.forEach(walk);
      };
      nodes.forEach(walk);
    }

    makeTarget(w, h) {
      const gl = this.gl;
      const tex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, w, h);
      for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) {
        gl.texParameteri(gl.TEXTURE_2D, k, v);
      }
      const fbo = gl.createFramebuffer();
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
      return { fbo, tex, w, h };
    }

    resize(w, h) {
      const gl = this.gl;
      if (this.targets && this.targets.w === w && this.targets.h === h) return;
      if (this.targets) {
        const t = this.targets;
        for (const x of [t.scene, t.a1, t.a2, t.b1, t.b2]) { gl.deleteFramebuffer(x.fbo); gl.deleteTexture(x.tex); }
        gl.deleteFramebuffer(t.msaa);
        t.rbos.forEach((r) => gl.deleteRenderbuffer(r));
      }
      this.canvas.width = w;
      this.canvas.height = h;
      const msaa = gl.createFramebuffer();
      gl.bindFramebuffer(gl.FRAMEBUFFER, msaa);
      const rbos = [[gl.RGBA8, gl.COLOR_ATTACHMENT0], [gl.DEPTH_COMPONENT24, gl.DEPTH_ATTACHMENT]].map(([format, att]) => {
        const r = gl.createRenderbuffer();
        gl.bindRenderbuffer(gl.RENDERBUFFER, r);
        gl.renderbufferStorageMultisample(gl.RENDERBUFFER, this.samples, format, w, h);
        gl.framebufferRenderbuffer(gl.FRAMEBUFFER, att, gl.RENDERBUFFER, r);
        return r;
      });
      const small = (d) => this.makeTarget(Math.max(1, w >> d), Math.max(1, h >> d));
      this.targets = { w, h, msaa, rbos, scene: small(0), a1: small(2), a2: small(2), b1: small(3), b2: small(3) };
    }

    pass(prog, target, textures, setup) {
      const gl = this.gl;
      gl.bindFramebuffer(gl.FRAMEBUFFER, target ? target.fbo : null);
      gl.viewport(0, 0, target ? target.w : this.targets.w, target ? target.h : this.targets.h);
      gl.useProgram(prog.p);
      Object.entries(textures).forEach(([name, t], i) => {
        gl.activeTexture(gl.TEXTURE0 + i);
        gl.bindTexture(gl.TEXTURE_2D, t.tex);
        gl.uniform1i(prog.u[name], i);
      });
      if (setup) setup(prog.u);
      gl.bindVertexArray(this.emptyVao);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }

    collect(nodes, parent, alpha, list) {
      for (const n of nodes) {
        if (!n.visible) continue;
        const local = M.compose(n.pos, n.rot, n.scale, n.basis);
        n.world = parent ? M.multiply(parent, local) : local;
        const a = alpha * n.alpha;
        if (a <= 0.004) continue;
        if (n.geo || n.cloud) list.push({ n, a });
        if (n.children.length) this.collect(n.children, n.world, a, list);
      }
    }

    drawLayer(nodes, cam) {
      const gl = this.gl;
      const list = [];
      this.collect(nodes, null, 1, list);
      const opaque = [], clear = [], points = [];
      for (const it of list) {
        if (it.n.cloud) { points.push(it); continue; }
        const m = it.n.mat;
        if (m.opacity >= 1 && it.a >= 0.999 && !m.add) opaque.push(it);
        else {
          const w = it.n.world;
          it.depth = Math.hypot(w[12] - cam.eye[0], w[13] - cam.eye[1], w[14] - cam.eye[2]) - it.n.order;
          clear.push(it);
        }
      }
      clear.sort((a, b) => b.depth - a.depth);

      const mesh = this.programs.mesh;
      gl.useProgram(mesh.p);
      gl.uniformMatrix4fv(mesh.u.uViewProj, false, cam.viewProj);
      gl.uniform3fv(mesh.u.uEye, cam.eye);
      gl.uniform1f(mesh.u.uRimGain, GLOW.rim);
      gl.uniform1f(mesh.u.uEmitGain, GLOW.emissive);
      const draw = ({ n, a }) => {
        const m = n.mat, u = mesh.u;
        gl.uniformMatrix4fv(u.uModel, false, n.world);
        gl.uniformMatrix3fv(u.uNormal, false, M.normalMatrix(n.world));
        gl.uniform3fv(u.uColor, m.color);
        gl.uniform3fv(u.uRim, m.rim);
        gl.uniform1f(u.uOpacity, m.opacity * a);
        gl.uniform1f(u.uRimPower, m.rimPower);
        gl.uniform1f(u.uRimAlpha, m.rimAlpha * a);
        gl.uniform1f(u.uEmissive, m.emissive);
        gl.uniform1f(u.uNoise, m.noise);
        gl.uniform1f(u.uNoiseScale, m.noiseScale);
        gl.uniform1f(u.uAdd, m.add);
        gl.uniform1f(u.uSpec, m.spec);
        gl.uniform4fv(u.uCut, m.cut);
        gl.uniform3fv(u.uSun, m.sun);
        gl.uniform3fv(u.uColor2, m.color2);
        gl.uniform1f(u.uBlend, m.blend);
        gl.uniform1f(u.uFlat, m.flat);
        this.meshBuffer(n.geo);
        gl.drawElements(gl.TRIANGLES, n.geo.idx.length, gl.UNSIGNED_INT, 0);
      };
      gl.enable(gl.DEPTH_TEST);
      gl.depthMask(true);
      gl.disable(gl.BLEND);
      opaque.forEach(draw);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.depthMask(false);
      clear.forEach(draw);

      const pt = this.programs.point;
      gl.useProgram(pt.p);
      gl.uniformMatrix4fv(pt.u.uViewProj, false, cam.viewProj);
      gl.uniform1f(pt.u.uScale, cam.pointScale);
      for (const { n, a } of points) {
        gl.uniformMatrix4fv(pt.u.uModel, false, n.world);
        gl.uniform1f(pt.u.uAlpha, a);
        gl.uniform1f(pt.u.uSizeScale, Math.hypot(n.world[0], n.world[1], n.world[2]));
        this.cloudBuffer(n.cloud);
        gl.drawArrays(gl.POINTS, 0, n.cloud.data.length / 9);
      }
      gl.depthMask(true);
    }

    /* layers: [{nodes, camera}], von hinten nach vorne. */
    render(layers, { width, height, background, time, theme = 0, bloom = true }) {
      const gl = this.gl;
      this.resize(width, height);
      const t = this.targets;
      gl.bindFramebuffer(gl.FRAMEBUFFER, t.msaa);
      gl.viewport(0, 0, width, height);
      gl.depthMask(true);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      if (background) {
        gl.disable(gl.DEPTH_TEST);
        gl.disable(gl.BLEND);
        gl.useProgram(this.programs.back.p);
        gl.uniform2f(this.programs.back.u.uRes, width, height);
        gl.uniform1f(this.programs.back.u.uTime, time);
        gl.uniform1i(this.programs.back.u.uTheme, theme);
        gl.bindVertexArray(this.emptyVao);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      }
      for (const layer of layers) {
        const box = layer.viewport;   /* [x, y von unten, Breite, Höhe]: eigenes Fenster */
        if (box) {
          gl.enable(gl.SCISSOR_TEST);
          gl.scissor(...box);
          gl.viewport(...box);
          gl.clearColor(...layer.clear, 1);
          gl.depthMask(true);
          gl.clear(gl.COLOR_BUFFER_BIT);
        }
        gl.clear(gl.DEPTH_BUFFER_BIT);
        this.drawLayer(layer.nodes, layer.camera);
        if (box) {
          gl.disable(gl.SCISSOR_TEST);
          gl.viewport(0, 0, width, height);
        }
      }
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, t.msaa);
      gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, t.scene.fbo);
      gl.blitFramebuffer(0, 0, width, height, 0, 0, width, height, gl.COLOR_BUFFER_BIT, gl.NEAREST);

      gl.disable(gl.DEPTH_TEST);
      gl.disable(gl.BLEND);
      const { bright, blur, final } = this.programs;
      const blurPair = (a, b) => {
        for (let i = 0; i < 2; i++) {
          this.pass(blur, b, { uTex: a }, (u) => gl.uniform2f(u.uDir, 1 / a.w, 0));
          this.pass(blur, a, { uTex: b }, (u) => gl.uniform2f(u.uDir, 0, 1 / a.h));
        }
      };
      if (bloom) {
        this.pass(bright, t.a1, { uTex: t.scene }, (u) => { gl.uniform2f(u.uTexel, 1 / width, 1 / height); gl.uniform1f(u.uThreshold, GLOW.threshold); });
        blurPair(t.a1, t.a2);
        this.pass(blur, t.b1, { uTex: t.a1 }, (u) => gl.uniform2f(u.uDir, 0, 0));
        blurPair(t.b1, t.b2);
      }
      this.pass(final, null, { uScene: t.scene, uGlowA: t.a1, uGlowB: t.b1 }, (u) => { gl.uniform1f(u.uOpaque, background ? 1 : 0); gl.uniform1f(u.uBloom, bloom ? GLOW.bloom : 0); });
    }
  }

  WW.Renderer = Renderer;
})(window.WW);
