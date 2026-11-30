/* Wunderwelt – 2D-Bühne (Canvas 2D) für Entdeckungen, die kein 3D brauchen.

   Warum: Die 3D-Bühne (WebGL + Glühen) läuft ununterbrochen und kostet viel Strom.
   Die 2D-Bühne zeichnet ein einfaches Canvas-Bild mit höchstens 30 Bildern pro Sekunde,
   spielt jede Szene genau einmal ab (`still` Sekunden, Standard 14) und hört dann ganz
   auf zu zeichnen. Antippen des Bildes oder „Nochmal zeigen“ spielt sie wieder ab.

   Szenen schreibt man fast wie in 3D: `scene(scene)` baut mit `scene.add(F.…)` auf und gibt
   `update(t)` zurück. Koordinaten: x nach rechts, y nach OBEN, Einheit wie in 3D, (0,0) ist
   die Mitte des Bildausschnitts (`view.radius` = halber sichtbarer Ausschnitt, `view.target`
   = [x, y] der Mitte). Texte im Bild sind wie in 3D HTML-Schilder (`scene.label`).

   Bausteine (alle liefern ein Objekt mit `pos`, `rot` (Bogenmaß), `scale`, `alpha`, `visible`):
     F.disc({ pos, r, color, glow })          leuchtende Kugel (Zählkugel, Teilchen, Sonne …)
     F.ring({ pos, r, w, color })             Ring
     F.rect({ pos, w, h, color, radius, stroke })  Rechteck (mittig), optional mit runden Ecken
     F.line(a, b, { color, w, glow, dash })   Linie; Eigenschaften a, b, w änderbar; `.set(a, b)`
     F.poly(punkte, { fill, stroke, w, close, smooth, glow })   Vieleck oder Kurve; `.points` änderbar
     F.arrow(a, b, { color, w })              Pfeil
     F.text(str, { size, color, bold })       Schrift im Bild (Einheit: Szeneneinheiten)
     F.group({ pos, rot, scale })             fasst Kinder zusammen: `g.add(…)`
     F.path(draw, opts)                       eigene Zeichnung: draw(ctx, k) in Szeneneinheiten
     F.cloud(n, opts)                         n weiche Leuchtpunkte, `set(i, pos, size, color, alpha)`
     F.sparkles(opts)                         ruhige Deko-Punkte im Hintergrund
   Hilfen: F.hex, F.mix, F.shade, F.TONES.

   Gezeichnet wird nur, solange die Szene läuft (WW.flatStage). */
(function (WW) {
  'use strict';
  const { clamp } = WW;
  const TAU = Math.PI * 2;

  /* ---------- Farben ---------- */
  const hexToRgb = (c) => {
    if (Array.isArray(c)) return c.map((v) => Math.round(v * 255));
    const s = String(c);
    if (s[0] === '#') {
      const h = s.length === 4 ? s.slice(1).replace(/./g, (x) => x + x) : s.slice(1, 7);
      return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
    }
    return [255, 255, 255];
  };
  const toCss = (rgb, a = 1) => `rgba(${rgb[0] | 0},${rgb[1] | 0},${rgb[2] | 0},${a})`;
  /* Farbe mischen: mix('#ff0000', '#0000ff', 0.5) */
  const mix = (a, b, f) => { const x = hexToRgb(a), y = hexToRgb(b); return toCss(x.map((v, i) => v + (y[i] - v) * f)); };
  /* heller (f > 0, zu Weiß) oder dunkler (f < 0, zu Schwarz) */
  const shade = (c, f) => f >= 0 ? mix(c, '#ffffff', f) : mix(c, '#000000', -f);
  const rgba = (c, a) => { const x = hexToRgb(c); return toCss(x, a); };

  /* Gleiche Farbwelt wie die 3D-Zählkugeln (js/models/math.js): [Farbe, Glanz] */
  const TONES = {
    amber: ['#ffb04e', '#fff0c8'],
    coral: ['#f0766a', '#ffd0c0'],
    ice: ['#58b8e0', '#dcf6ff'],
    green: ['#7ccc5c', '#e8ffc8'],
  };

  /* ---------- Bausteine ---------- */
  class Item {
    constructor(draw, o = {}) {
      this.pos = o.pos ? o.pos.slice() : [0, 0, 0];
      if (this.pos.length < 3) this.pos[2] = 0;
      this.rot = o.rot || 0;
      this.scale = o.scale === undefined ? 1 : o.scale;
      this.alpha = o.alpha === undefined ? 1 : o.alpha;
      this.order = o.order || 0;
      this.visible = true;
      this.children = [];
      this.draw = draw;
      this.screen = [0, 0];
    }
    add(...nodes) { this.children.push(...nodes); return nodes[0]; }
    setScale(s) { this.scale = s; return this; }
  }

  const item = (draw, o) => new Item(draw, o);

  function disc(o = {}) {
    const n = item(null, o);
    n.r = o.r === undefined ? 0.2 : o.r;
    n.color = o.color || '#ffb04e';
    n.glow = o.glow === undefined ? 0.35 : o.glow;
    n.flat = !!o.flat;           /* ohne Glanzpunkt */
    n.edge = o.edge || null;     /* Randfarbe (optional) */
    n.draw = (ctx) => {
      const r = n.r;
      if (n.glow > 0) {
        const g = ctx.createRadialGradient(0, 0, r * 0.6, 0, 0, r * (1.5 + n.glow * 2));
        g.addColorStop(0, rgba(n.color, 0.38 * n.glow + 0.1));
        g.addColorStop(1, rgba(n.color, 0));
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(0, 0, r * (1.5 + n.glow * 2), 0, TAU); ctx.fill();
      }
      const g = n.flat ? null : ctx.createRadialGradient(-r * 0.35, r * 0.4, r * 0.05, 0, 0, r);
      if (g) {
        g.addColorStop(0, shade(n.color, 0.75));
        g.addColorStop(0.45, n.color);
        g.addColorStop(1, shade(n.color, -0.3));
      }
      ctx.fillStyle = g || n.color;
      ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.fill();
      if (n.edge) { ctx.strokeStyle = n.edge; ctx.lineWidth = r * 0.12; ctx.stroke(); }
    };
    return n;
  }

  /* Zählkugel in den Farben der 3D-Version; size = Radius */
  function bead(tone = 'amber', size = 0.22, o = {}) {
    const d = disc({ ...o, r: size, color: (TONES[tone] || TONES.amber)[0] });
    d.tone = (name) => { d.color = (TONES[name] || TONES.amber)[0]; };
    return d;
  }

  function ring(o = {}) {
    const n = item(null, o);
    n.r = o.r === undefined ? 0.5 : o.r;
    n.w = o.w || 0.05;
    n.color = o.color || '#fff0c8';
    n.glow = o.glow || 0;
    n.draw = (ctx) => {
      if (n.glow > 0) { ctx.shadowColor = n.color; ctx.shadowBlur = n.glow * ctx.k * 0.3; }
      ctx.strokeStyle = n.color; ctx.lineWidth = n.w;
      ctx.beginPath(); ctx.arc(0, 0, n.r, 0, TAU); ctx.stroke();
    };
    return n;
  }

  function roundRect(ctx, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }

  function rect(o = {}) {
    const n = item(null, o);
    n.w = o.w || 1; n.h = o.h || 1;
    n.color = o.color || '#a9d6e6';
    n.radius = o.radius || 0;
    n.stroke = o.stroke || null;
    n.strokeW = o.strokeW || 0.04;
    n.glow = o.glow || 0;
    n.shine = o.shine === undefined ? 0 : o.shine;   /* sanfter Farbverlauf von oben nach unten */
    n.draw = (ctx) => {
      roundRect(ctx, -n.w / 2, -n.h / 2, n.w, n.h, n.radius);
      if (n.glow > 0) { ctx.shadowColor = n.color; ctx.shadowBlur = n.glow * ctx.k * 0.25; }
      if (n.color) {
        if (n.shine) {
          const g = ctx.createLinearGradient(0, n.h / 2, 0, -n.h / 2);
          g.addColorStop(0, shade(n.color, -n.shine)); g.addColorStop(1, shade(n.color, n.shine));
          ctx.fillStyle = g;
        } else ctx.fillStyle = n.color;
        ctx.fill();
      }
      ctx.shadowBlur = 0;
      if (n.stroke) { ctx.strokeStyle = n.stroke; ctx.lineWidth = n.strokeW; ctx.stroke(); }
    };
    return n;
  }

  function line(a, b, o = {}) {
    const n = item(null, o);
    n.a = a.slice(); n.b = b.slice();
    n.color = o.color || '#ffe6c6';
    n.w = o.w || 0.04;
    n.glow = o.glow || 0;
    n.dash = o.dash || null;
    n.cap = o.cap || 'round';
    n.set = (p, q) => { n.a = p.slice(); n.b = q.slice(); return n; };
    n.draw = (ctx) => {
      ctx.strokeStyle = n.color; ctx.lineWidth = n.w; ctx.lineCap = n.cap;
      if (n.dash) ctx.setLineDash(n.dash);
      if (n.glow > 0) { ctx.shadowColor = n.color; ctx.shadowBlur = n.glow * ctx.k * 0.25; }
      ctx.beginPath(); ctx.moveTo(n.a[0], n.a[1]); ctx.lineTo(n.b[0], n.b[1]); ctx.stroke();
      ctx.setLineDash([]);
    };
    return n;
  }

  function poly(points, o = {}) {
    const n = item(null, o);
    n.points = points;
    n.fill = o.fill === undefined ? null : o.fill;
    n.stroke = o.stroke || null;
    n.w = o.w || 0.04;
    n.close = o.close === undefined ? !!n.fill : o.close;
    n.smooth = !!o.smooth;
    n.glow = o.glow || 0;
    n.join = o.join || 'round';
    n.draw = (ctx) => {
      const p = n.points;
      if (p.length < 2) return;
      ctx.beginPath();
      ctx.moveTo(p[0][0], p[0][1]);
      if (n.smooth && p.length > 2) {
        for (let i = 1; i < p.length - 1; i++) ctx.quadraticCurveTo(p[i][0], p[i][1], (p[i][0] + p[i + 1][0]) / 2, (p[i][1] + p[i + 1][1]) / 2);
        ctx.lineTo(p[p.length - 1][0], p[p.length - 1][1]);
      } else for (let i = 1; i < p.length; i++) ctx.lineTo(p[i][0], p[i][1]);
      if (n.close) ctx.closePath();
      if (n.glow > 0) { ctx.shadowColor = n.stroke || n.fill; ctx.shadowBlur = n.glow * ctx.k * 0.25; }
      if (n.fill) { ctx.fillStyle = n.fill; ctx.fill(); }
      ctx.shadowBlur = n.fill ? 0 : ctx.shadowBlur;
      if (n.stroke) { ctx.strokeStyle = n.stroke; ctx.lineWidth = n.w; ctx.lineJoin = n.join; ctx.lineCap = 'round'; ctx.stroke(); }
    };
    return n;
  }

  /* Pfeil von a nach b mit Spitze */
  function arrow(a, b, o = {}) {
    const n = item(null, o);
    n.a = a.slice(); n.b = b.slice();
    n.color = o.color || '#ffe6c6';
    n.w = o.w || 0.05;
    n.head = o.head || 0.22;
    n.glow = o.glow || 0;
    n.set = (p, q) => { n.a = p.slice(); n.b = q.slice(); return n; };
    n.draw = (ctx) => {
      const dx = n.b[0] - n.a[0], dy = n.b[1] - n.a[1], len = Math.hypot(dx, dy);
      if (len < 1e-6) return;
      const ux = dx / len, uy = dy / len, h = Math.min(n.head, len * 0.6);
      ctx.strokeStyle = n.color; ctx.fillStyle = n.color; ctx.lineWidth = n.w; ctx.lineCap = 'round';
      if (n.glow > 0) { ctx.shadowColor = n.color; ctx.shadowBlur = n.glow * ctx.k * 0.25; }
      ctx.beginPath(); ctx.moveTo(n.a[0], n.a[1]); ctx.lineTo(n.b[0] - ux * h * 0.6, n.b[1] - uy * h * 0.6); ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(n.b[0], n.b[1]);
      ctx.lineTo(n.b[0] - ux * h - uy * h * 0.5, n.b[1] - uy * h + ux * h * 0.5);
      ctx.lineTo(n.b[0] - ux * h + uy * h * 0.5, n.b[1] - uy * h - ux * h * 0.5);
      ctx.closePath(); ctx.fill();
    };
    return n;
  }

  /* Schrift im Bild; size in Szeneneinheiten (0.3 ≈ gut lesbar) */
  function text(str, o = {}) {
    const n = item(null, o);
    n.text = String(str);
    n.size = o.size || 0.3;
    n.color = o.color || '#fff4e4';
    n.bold = o.bold !== false;
    n.align = o.align || 'center';
    n.setText = (s) => { n.text = String(s); };
    n.draw = (ctx) => {
      ctx.scale(1, -1);
      ctx.fillStyle = n.color;
      ctx.font = `${n.bold ? 700 : 400} ${n.size}px "Nunito", "Segoe UI", system-ui, sans-serif`;
      ctx.textAlign = n.align; ctx.textBaseline = 'middle';
      ctx.fillText(n.text, 0, 0);
    };
    return n;
  }

  function group(o = {}) { return item(null, o); }
  function path(draw, o = {}) { return item(draw, o); }

  /* Weiche Leuchtpunkte (wie die 3D-Wolke): set(i, pos, size, color, alpha) */
  const spriteCache = new Map();
  function sprite(color) {
    let c = spriteCache.get(color);
    if (!c) {
      c = document.createElement('canvas');
      c.width = c.height = 64;
      const g = c.getContext('2d');
      const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
      grad.addColorStop(0, rgba(color, 1)); grad.addColorStop(0.25, rgba(color, 0.55)); grad.addColorStop(1, rgba(color, 0));
      g.fillStyle = grad; g.fillRect(0, 0, 64, 64);
      spriteCache.set(color, c);
    }
    return c;
  }
  function cloud(count, o = {}) {
    const n = item(null, o);
    n.count = count;
    n.data = Array.from({ length: count }, () => ({ x: 0, y: 0, s: 0, c: '#ffffff', a: 0 }));
    n.set = (i, p, size, color = '#ffffff', a = 1) => { const d = n.data[i]; d.x = p[0]; d.y = p[1]; d.s = size; d.c = color; d.a = a; };
    n.draw = (ctx) => {
      if (typeof document === 'undefined') return;
      for (const d of n.data) {
        if (d.a <= 0.01 || d.s <= 0) continue;
        ctx.globalAlpha = Math.min(1, d.a) * (ctx.alpha0 === undefined ? 1 : ctx.alpha0);
        const sp = sprite(d.c);
        if (sp.getContext) ctx.drawImage(sp, d.x - d.s / 2, d.y - d.s / 2, d.s, d.s);
      }
    };
    return n;
  }

  /* Ruhige Deko-Punkte (Staub im Licht), unabhängig von der Welt */
  function sparkles({ count = 18, seed = 301, spread = [4.5, 2.8], color = '#ffe8c0', size = 0.12, alpha = 0.5 } = {}) {
    const r = WW.random(seed);
    const c = cloud(count, { order: -10 });
    const items = Array.from({ length: count }, () => ({ x: (r() * 2 - 1) * spread[0], y: (r() * 2 - 1) * spread[1], f: r() * 6.28, v: 0.15 + r() * 0.3, s: size * (0.5 + r()) }));
    c.update = (t) => items.forEach((p, i) => {
      const w = t * p.v + p.f;
      c.set(i, [p.x + Math.sin(w) * 0.15, p.y + Math.cos(w * 0.8) * 0.18], p.s * 3, color, alpha * (0.6 + 0.4 * Math.sin(w * 3)));
    });
    c.update(0);
    return c;
  }

  /* ---------- Die Welt einer Szene (ohne Browser nutzbar, wird auch von tools/check.js geprüft) ---------- */
  class World {
    constructor(labelLayer) {
      this.labelLayer = labelLayer || null;
      this.items = [];
      this.updaters = [];
      this.labels = [];
      this.calcShown = 0;
      this.onCalc = null;
    }
    scene() {
      const add = (n) => {
        if (!n) throw new Error('add() ohne Knoten');
        if (!(n instanceof Item)) throw new Error('add() braucht einen F.-Baustein (2D-Szene)');
        this.items.push(n); if (n.update) this.updaters.push(n.update); return n;
      };
      const noop = () => {};
      const scene = {
        flat: true,
        add,
        hud: add,
        window: add,
        label: (text, target, offset = [0, 0, 0]) => {
          if (!target) throw new Error('label ohne Ziel: ' + text);
          let el = { classList: { add() {} } }, span = { textContent: '' };
          if (this.labelLayer) {
            el = document.createElement('div');
            el.className = 'label';
            span = document.createElement('span');
            span.textContent = text;
            el.appendChild(span);
            this.labelLayer.appendChild(el);
          }
          const l = { el, target, offset, visible: true, setText: (s) => { if (span.textContent !== s) span.textContent = s; } };
          this.labels.push(l);
          return l;
        },
        hudLabel: (text, target, offset) => { const l = scene.label(text, target, offset); l.hud = true; return l; },
        onUpdate: (fn) => this.updaters.push(fn),
        caption: noop,
        calc: (n) => { this.calcShown = Math.max(this.calcShown, n); if (this.onCalc) this.onCalc(n); },
      };
      return scene;
    }
    build(build) {
      const update = build(this.scene());
      if (update) this.updaters.push(update);
    }
    update(t, dt) { for (const u of this.updaters) u(t, dt); }
    clear() { this.labels.forEach((l) => l.el.remove && l.el.remove()); this.labels = []; this.items = []; this.updaters = []; }
  }

  /* Zeichnet alle Knoten; k = { x0, y0, s } Bildmitte und Pixel je Einheit */
  function drawItems(ctx, items, k, alpha = 1) {
    const order = items.length > 1 ? items.slice().sort((a, b) => (a.order - b.order) || (a.pos[2] - b.pos[2])) : items;
    for (const n of order) {
      if (!n.visible) continue;
      ctx.save();
      const a = alpha * n.alpha;
      ctx.globalAlpha = a;
      ctx.alpha0 = a;
      ctx.translate(k.x0 + n.pos[0] * k.s, k.y0 - n.pos[1] * k.s);
      n.screen[0] = k.x0 + n.pos[0] * k.s; n.screen[1] = k.y0 - n.pos[1] * k.s;
      if (n.rot) ctx.rotate(-n.rot);
      ctx.scale(k.s * n.scale, -k.s * n.scale);
      ctx.k = k.s * n.scale;
      if (n.draw) n.draw(ctx);
      if (n.children.length) drawChildren(ctx, n.children, a, k.s * n.scale);
      ctx.restore();
    }
  }
  /* Kinder: Koordinaten relativ zum Elternknoten (schon im Szenenmaßstab) */
  function drawChildren(ctx, kids, alpha, ks) {
    const order = kids.length > 1 ? kids.slice().sort((a, b) => (a.order - b.order) || (a.pos[2] - b.pos[2])) : kids;
    for (const n of order) {
      if (!n.visible) continue;
      ctx.save();
      const a = alpha * n.alpha;
      ctx.globalAlpha = a; ctx.alpha0 = a;
      ctx.translate(n.pos[0], n.pos[1]);
      if (n.rot) ctx.rotate(-n.rot);
      if (n.scale !== 1) ctx.scale(n.scale, n.scale);
      ctx.k = ks * n.scale;
      if (n.draw) n.draw(ctx);
      if (n.children.length) drawChildren(ctx, n.children, a, ks * n.scale);
      ctx.restore();
    }
  }

  /* ---------- Die Bühne im Browser ---------- */
  class FlatStage {
    constructor(canvas, labelLayer) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.labelLayer = labelLayer;
      this.world = null;
      this.view = { radius: 3, target: [0, 0] };
      this.frame = null;
      this.sceneTime = 0;
      this.still = 14;
      this.active = false;
      this.raf = 0;
      this.last = 0;
      this.frames = 0;           /* gezeichnete Bilder (zum Messen) */
      this.drawMs = 0;           /* Zeichenzeit insgesamt in ms (zum Messen) */
      this.onCalc = null;
      this.size = [0, 0];
      this.step = (now) => this.tick(now);
      window.addEventListener('resize', () => this.active && this.redraw());
      if (typeof ResizeObserver !== 'undefined') this.observer = new ResizeObserver(() => this.active && this.redraw());
    }

    /* Szene zeigen: build(scene) wie in 3D, view = { radius, target }, opts.still = Sekunden bis zum Stillstand */
    show(build, view = {}, opts = {}) {
      this.stopLoop();
      if (this.world) this.world.clear();
      this.world = new World(this.labelLayer);
      this.world.onCalc = (n) => this.onCalc && this.onCalc(n);
      this.view = { radius: view.radius || 3, target: (view.target || [0, 0, 0]).slice(0, 2) };
      this.still = opts.still || 14;
      this.sceneTime = 0;
      this.active = true;
      this.canvas.hidden = false;
      this.world.build(build);
      this.world.update(0, 0);
      this.redraw();
      this.startLoop();
    }

    /* Ganz aufhören (andere Seite): nichts läuft mehr */
    hide() {
      this.stopLoop();
      this.active = false;
      this.onCalc = null;
      if (this.world) this.world.clear();
      this.world = null;
      this.canvas.hidden = true;
      if (this.observer) this.observer.disconnect();
    }

    restart() {
      if (!this.active) return;
      this.sceneTime = 0;
      this.startLoop();
    }

    /* Antippen: läuft die Szene nicht mehr, noch einmal von vorn */
    attach(el) {
      this.frame = el;
      if (this.observer) { this.observer.disconnect(); this.observer.observe(el); }
      el.addEventListener('pointerdown', () => { if (this.active && !this.raf) this.restart(); });
    }

    startLoop() {
      if (this.raf || !this.active || document.hidden) return;
      this.last = performance.now();
      this.raf = requestAnimationFrame(this.step);
    }
    stopLoop() { if (this.raf) cancelAnimationFrame(this.raf); this.raf = 0; }

    tick(now) {
      this.raf = 0;
      if (!this.active) return;
      if (document.hidden) return;          /* Tab verdeckt: nichts tun; visibilitychange startet wieder */
      /* höchstens 30 Bilder pro Sekunde */
      if (now - this.last < 30) { this.raf = requestAnimationFrame(this.step); return; }
      const dt = Math.min(0.1, (now - this.last) / 1000);
      this.last = now;
      this.sceneTime = Math.min(this.still, this.sceneTime + dt);
      this.world.update(this.sceneTime, dt);
      this.redraw();
      if (this.sceneTime < this.still) this.raf = requestAnimationFrame(this.step);
    }

    /* Rahmen und Größe bestimmen und alles zeichnen */
    redraw() {
      if (!this.world) return;
      const t0 = performance.now();
      const cssW = window.innerWidth, cssH = window.innerHeight;
      if (!cssW || !cssH) return;
      const ratio = Math.min(window.devicePixelRatio || 1, 1.5);
      const w = Math.round(cssW * ratio), h = Math.round(cssH * ratio);
      if (this.canvas.width !== w || this.canvas.height !== h) { this.canvas.width = w; this.canvas.height = h; }
      const rect = this.frame && this.frame.isConnected ? this.frame.getBoundingClientRect() : { left: 0, top: 0, width: cssW, height: cssH };
      const s = Math.min(rect.width, rect.height) / (2 * this.view.radius);
      const k = { x0: rect.left + rect.width / 2 - this.view.target[0] * s, y0: rect.top + rect.height / 2 + this.view.target[1] * s, s };
      const ctx = this.ctx;
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      ctx.clearRect(0, 0, cssW, cssH);
      ctx.save();
      /* nur im Rahmen zeichnen */
      ctx.beginPath(); ctx.rect(rect.left, rect.top, rect.width, rect.height); ctx.clip();
      drawItems(ctx, this.world.items, k);
      ctx.restore();
      this.placeLabels(k, rect);
      this.frames++;
      this.drawMs += performance.now() - t0;
    }

    placeLabels(k, rect) {
      for (const l of this.world.labels) {
        let x, y;
        const t = l.target;
        if (Array.isArray(t)) { x = k.x0 + (t[0] + l.offset[0]) * k.s; y = k.y0 - (t[1] + l.offset[1]) * k.s; }
        else { x = t.screen[0] + (l.offset[0] || 0) * k.s; y = t.screen[1] - (l.offset[1] || 0) * k.s; }
        const inside = x > rect.left && x < rect.left + rect.width && y > rect.top + 20 && y < rect.top + rect.height;
        const show = l.visible && inside && t.visible !== false;
        l.el.classList.toggle('on', show);
        if (!show) continue;
        const half = l.el.firstChild.offsetWidth / 2 + 6;
        const cx = clamp(x, rect.left + half, Math.max(rect.left + half, rect.left + rect.width - half));
        l.el.style.transform = `translate(${cx.toFixed(1)}px, ${y.toFixed(1)}px)`;
      }
    }
  }

  /* Prüfung ohne Browser (tools/check.js): baut die Szene, lässt sie ablaufen und zeichnet
     mit einem Zeichenstift, der alle Zahlen prüft. Liefert die Anzahl gezeigter Rechenzeilen. */
  function selfTest(build, view = {}) {
    const world = new World(null);
    world.build(build);
    const bad = [];
    const num = (v) => { if (typeof v === 'number' && !Number.isFinite(v)) bad.push(v); };
    const grad = { addColorStop() {} };
    const ctx = new Proxy({}, {
      get: (o, key) => {
        if (key in o) return o[key];
        if (key === 'createRadialGradient' || key === 'createLinearGradient') return () => grad;
        return (...args) => { args.forEach(num); };
      },
      set: (o, key, value) => { o[key] = value; return true; },
    });
    const k = { x0: 400, y0: 300, s: 100 };
    const checkNode = (n) => {
      [...n.pos, n.rot, n.scale, n.alpha].forEach((v) => { if (!Number.isFinite(v)) throw new Error('ungültige Zahl (NaN/Infinity/undefined)'); });
      n.children.forEach(checkNode);
    };
    for (let t = 0; t <= 20; t += 0.2) {
      world.update(t, 0.05);
      world.items.forEach(checkNode);
      for (const l of world.labels) {
        const p = Array.isArray(l.target) ? l.target : l.target.pos;
        if ([...p, ...l.offset].some((v) => !Number.isFinite(v))) throw new Error('Schild mit ungültiger Position');
      }
      drawItems(ctx, world.items, k);
      if (bad.length) throw new Error('ungültige Zahl beim Zeichnen');
    }
    return world.calcShown;
  }

  const F = { Item, World, FlatStage, disc, bead, ring, rect, line, poly, arrow, text, group, path, cloud, sparkles, hex: hexToRgb, mix, shade, rgba, TONES, selfTest, drawItems };
  WW.flat = F;
})(window.WW);
