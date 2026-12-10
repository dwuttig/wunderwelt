/* Wunderwelt – Bühne: Knoten, Kamera, Beschriftungen, Hintergrund, Animationsschleife. */
(function (WW) {
  'use strict';
  const { V, M, geo, clamp } = WW;

  /* ---------- Bausteine für Szenen ---------- */

  class Node {
    constructor(o = {}) {
      this.geo = o.geo || null;
      this.mat = o.mat || null;
      this.cloud = o.cloud || null;
      this.pos = o.pos ? o.pos.slice() : [0, 0, 0];
      this.rot = o.rot ? o.rot.slice() : [0, 0, 0];
      this.scale = [1, 1, 1];
      if (o.scale !== undefined) this.setScale(o.scale);
      this.basis = o.dir ? M.alignY(o.dir) : null;
      this.alpha = o.alpha === undefined ? 1 : o.alpha;
      this.order = o.order || 0;
      this.visible = true;
      this.children = [];
      this.world = M.identity();
    }
    add(...nodes) { this.children.push(...nodes); return nodes[0]; }
    setScale(s) { this.scale = Array.isArray(s) ? s.slice() : [s, s, s]; return this; }
  }

  const node = (o) => new Node(o);

  /* Farben als '#rrggbb' */
  const rgb = (c) => Array.isArray(c) ? c : [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16) / 255);

  function mat(o = {}) {
    return {
      color: rgb(o.color || '#e8a06a'),
      rim: rgb(o.rim || '#000000'),
      opacity: o.opacity === undefined ? 1 : o.opacity,
      rimPower: o.rimPower || 2.4,
      rimAlpha: o.rimAlpha || 0,
      emissive: o.emissive || 0,
      noise: o.noise || 0,
      noiseScale: o.noiseScale || 3,
      add: o.add ? 1 : 0,
      spec: o.spec === undefined ? 0.35 : o.spec,
      cut: o.cut || [0, 0, 0, 0],
      sun: o.sun || [0, 0, 0],        /* Richtung zur Sonne (Weltkoordinaten) */
      color2: rgb(o.color2 || '#000000'),
      blend: o.blend || 0,            /* >0: Flecken in color2, Wert = Feinheit */
      flat: o.flat ? 1 : 0,           /* ohne Schattierung (Lichtstrahlen) */
    };
  }

  const KIND = { glow: 0, bubble: 1, bokeh: 2 };

  /* Wolke aus Leuchtpunkten; set(i, position, größe, farbe, deckkraft, art) */
  function cloud(count, o) {
    const n = node(o);
    const data = new Float32Array(count * 9);
    n.cloud = { data, dirty: true };
    n.count = count;
    n.set = (i, p, size, color = '#ffffff', a = 1, kind = 'glow') => {
      data.set([p[0], p[1], p[2], size, ...rgb(color), a, KIND[kind]], i * 9);
      n.cloud.dirty = true;
    };
    return n;
  }

  /* Schwebende Lichtblasen in einer Kugelschale. */
  function bubbles({ count = 60, inner = 3, outer = 8, size = 0.35, color = '#ffe9c4', seed = 7, kind = 'bubble', alpha = 0.9, speed = 1, raw = false } = {}) {
    /* Weit außen liegende Blasen sind Deko: Sie passen sich der Welt an. */
    const d = !raw && inner >= 2 && WW.decor;
    if (d) { color = d.color; kind = d.kind; size *= d.size; alpha *= d.alpha; }
    const r = WW.random(seed);
    const c = cloud(count);
    const items = [];
    for (let i = 0; i < count; i++) {
      const dir = V.norm([r() - 0.5, r() - 0.5, r() - 0.5]);
      const p = V.mul(dir, inner + (outer - inner) * r());
      items.push({ p, s: size * (0.25 + Math.pow(r(), 2.5) * 1.3), a: alpha * (0.35 + r() * 0.65), f: r() * 6.28, v: 0.15 + r() * 0.35 });
    }
    c.update = (t) => {
      items.forEach((b, i) => {
        const w = t * b.v * speed + b.f;
        c.set(i, [b.p[0] + Math.sin(w) * 0.25, b.p[1] + Math.cos(w * 0.8) * 0.3, b.p[2] + Math.sin(w * 0.6) * 0.25],
          b.s, color, b.a * (0.8 + 0.2 * Math.sin(w * 3)), kind);
      });
    };
    c.update(0);
    return c;
  }

  /* ---------- Bühne ---------- */

  const FOV = 0.62;

  function camera(eye, target, width, height, shiftX = 0, shiftY = 0) {
    const proj = M.perspective(FOV, width / height, 0.1, 200, shiftX, shiftY);
    return { eye, viewProj: M.multiply(proj, M.lookAt(eye, target)), pointScale: height / (2 * Math.tan(FOV / 2)) };
  }

  const orbit = (yaw, pitch, dist, target) => V.add(target, [
    Math.sin(yaw) * Math.cos(pitch) * dist, Math.sin(pitch) * dist, Math.cos(yaw) * Math.cos(pitch) * dist]);

  const IDLE_MS = 60000;   /* so lange ohne Eingabe, dann bleibt das Bild stehen */

  class Stage {
    constructor(canvas, labelLayer) {
      this.canvas = canvas;
      this.labelLayer = labelLayer;
      this._renderer = null;   /* WebGL erst anlegen, wenn eine 3D-Seite es braucht */
      this.asleep = false;
      this.raf = 0;
      this.back = null;
      this.theme = '';
      this.calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      this.frame = null;
      this.pane = null;       /* HTML-Element, hinter dem das Zusatzfenster gezeichnet wird */
      this.caption = null;
      this.inset = [];
      this.nodes = [];
      this.hud = [];
      this.updaters = [];
      this.labels = [];
      this.view = { yaw: 0, pitch: 0.15, radius: 3, target: [0, 0, 0] };
      this.goal = { ...this.view };
      this.user = { yaw: 0, pitch: 0, zoom: 1 };
      this.time = 0;
      this.sceneTime = 0;
      this.paused = false;
      this.last = performance.now();
      this.setTheme('zelle');
      /* Energie sparen: nach IDLE_MS ohne Eingabe oder im verdeckten Tab bleibt das letzte Bild stehen;
         jede Eingabe (Tippen, Ziehen, Taste, Größenänderung) zeichnet wieder. */
      this.lastInput = performance.now();
      const poke = () => this.poke();
      ['pointerdown', 'pointermove', 'keydown', 'wheel', 'touchstart', 'input', 'change'].forEach((e) => document.addEventListener(e, poke, { capture: true, passive: true }));
      document.addEventListener('visibilitychange', poke);
      window.addEventListener('resize', poke);
      this.raf = requestAnimationFrame((t) => this.tick(t));
    }
    poke() {
      this.lastInput = performance.now();
      if (this.asleep || this.raf || document.hidden) return;
      this.last = this.lastInput;
      this.raf = requestAnimationFrame((t) => this.tick(t));
    }

    get renderer() { return this._renderer || (this._renderer = new WW.Renderer(this.canvas)); }

    /* Für 2D-Seiten (js/engine/flat.js): 3D-Zeichnen ganz anhalten und Bild verstecken. */
    sleep() {
      this.asleep = true;
      if (this.raf) cancelAnimationFrame(this.raf);
      this.raf = 0;
      this.canvas.hidden = true;
      this.labels.forEach((l) => l.el.remove());
      this.labels = [];
      if (this._renderer) this._renderer.release(this.nodes.concat(this.hud, this.inset));
      this.nodes = []; this.hud = []; this.inset = []; this.updaters = [];
    }
    wake() {
      if (!this.asleep) return;
      this.asleep = false;
      this.canvas.hidden = false;
      this.last = this.lastInput = performance.now();
      if (!this.raf) this.raf = requestAnimationFrame((t) => this.tick(t));
    }

    /* Welt wechseln: Hintergrund, Deko und Oberflächenfarben. */
    setTheme(name) {
      const theme = WW.themes[name] ? name : 'zelle';
      WW.decor = WW.themes[theme].decor;
      document.documentElement.dataset.theme = theme;
      if (theme === this.theme) return;
      if (this.back && this._renderer) this._renderer.release([this.back]);
      this.theme = theme;
      this.back = WW.themes[theme].backdrop();
    }

    /* Neue Szene aufbauen. build(scene) darf eine update(t, dt)-Funktion liefern. */
    show(build, view = {}) {
      if (this._renderer) this._renderer.release(this.nodes.concat(this.hud, this.inset));
      this.inset = [];
      if (this.caption) this.caption.textContent = '';
      this.labels.forEach((l) => l.el.remove());
      this.nodes = [];
      this.hud = [];
      this.updaters = [];
      this.labels = [];
      this.sceneTime = 0;
      this.paused = false;
      this.goal = { yaw: 0, pitch: 0.15, radius: 3, target: [0, 0, 0], ...view };
      this.user = { yaw: 0, pitch: 0, zoom: 1 };
      this.view = { ...this.goal, radius: this.goal.radius * 1.35, yaw: this.goal.yaw - 0.35 };
      const scene = {
        add: (n) => { this.nodes.push(n); if (n.update) this.updaters.push(n.update); return n; },
        /* Schild an einem Knoten; offset in Koordinaten des Knotens. */
        label: (text, target, offset = [0, 0, 0]) => {
          const el = document.createElement('div');
          el.className = 'label';
          const span = document.createElement('span');
          span.textContent = text;
          el.appendChild(span);
          this.labelLayer.appendChild(el);
          const l = { el, target, offset, visible: true, setText: (s) => { span.textContent = s; } };
          this.labels.push(l);
          return l;
        },
        onUpdate: (fn) => this.updaters.push(fn),
        /* Einblendung, die beim Drehen stehen bleibt (z. B. Thermometer).
           Gleiche Maße wie die Szene, (0,0) = Mitte des Bildausschnitts. */
        hud: (n) => { this.hud.push(n); if (n.update) this.updaters.push(n.update); return n; },
        hudLabel: (text, target, offset) => { const l = scene.label(text, target, offset); l.hud = true; return l; },
        /* Zusatzfenster (nur bei Themen mit lesson.window). Modelle um (0,0,0)
           mit Radius 1 füllen es gut aus; caption setzt die Zeile darunter. */
        window: (n) => { this.inset.push(n); if (n.update) this.updaters.push(n.update); return n; },
        caption: (text) => { if (this.caption && this.caption.textContent !== text) this.caption.textContent = text; },
        /* Rechentafel: die ersten n Zeilen von step.calc zeigen */
        calc: (n) => { if (this.onCalc) this.onCalc(n); },
      };
      const update = build(scene);
      if (update) this.updaters.push(update);
      this.updaters.forEach((u) => u(0, 0));
    }

    restart() { this.sceneTime = 0; this.paused = false; }

    /* Ziehen zum Drehen, Rad oder zwei Finger zum Zoomen. */
    attach(el) {
      this.frame = el;
      const pointers = new Map();
      let pinch = 0;
      el.addEventListener('pointerdown', (e) => { pointers.set(e.pointerId, [e.clientX, e.clientY]); el.setPointerCapture(e.pointerId); });
      const end = (e) => { pointers.delete(e.pointerId); pinch = 0; };
      el.addEventListener('pointerup', end);
      el.addEventListener('pointercancel', end);
      el.addEventListener('pointermove', (e) => {
        const old = pointers.get(e.pointerId);
        if (!old) return;
        pointers.set(e.pointerId, [e.clientX, e.clientY]);
        if (pointers.size === 1) {
          this.user.yaw -= (e.clientX - old[0]) * 0.008;
          this.user.pitch = clamp(this.user.pitch + (e.clientY - old[1]) * 0.006, -1.1, 1.1);
        } else {
          const [a, b] = [...pointers.values()];
          const d = Math.hypot(a[0] - b[0], a[1] - b[1]);
          if (pinch) this.user.zoom = clamp(this.user.zoom * pinch / d, 0.45, 1.8);
          pinch = d;
        }
      });
      el.addEventListener('wheel', (e) => {
        e.preventDefault();
        this.user.zoom = clamp(this.user.zoom * Math.exp(e.deltaY * 0.001), 0.45, 1.8);
      }, { passive: false });
    }

    tick(now) {
      if (this.asleep) { this.raf = 0; return; }
      /* Verdeckter Tab oder lange keine Eingabe: nichts mehr zeichnen, poke() startet wieder */
      if (document.hidden || now - this.lastInput > IDLE_MS) { this.raf = 0; return; }
      this.raf = requestAnimationFrame((t) => this.tick(t));
      /* Höchstens 30 Bilder pro Sekunde; kurz nach einer Eingabe (Drehen, Zoomen) volle Rate */
      if (now - this.lastInput > 1500 && now - this.last < 30) return;
      const dt = Math.min(0.1, Math.max(0, (now - this.last) / 1000));
      this.last = now;
      this.time += dt;
      const sdt = this.paused ? 0 : dt;
      this.sceneTime += sdt;

      const cssW = window.innerWidth, cssH = window.innerHeight;
      if (!cssW || !cssH) return;
      const ratio = Math.min(window.devicePixelRatio || 1, 1.25);
      const width = Math.round(cssW * ratio), height = Math.round(cssH * ratio);

      const ease = 1 - Math.exp(-dt * 3.5);
      const v = this.view, g = this.goal;
      v.yaw += (g.yaw - v.yaw) * ease;
      v.pitch += (g.pitch - v.pitch) * ease;
      v.radius += (g.radius - v.radius) * ease;
      v.target = V.lerp(v.target, g.target, ease);

      const rect = this.frame && this.frame.isConnected ? this.frame.getBoundingClientRect() : { left: 0, top: 0, width: cssW, height: cssH };
      const shiftX = ((rect.left + rect.width / 2) / cssW) * 2 - 1;
      const shiftY = 1 - ((rect.top + rect.height / 2) / cssH) * 2;
      const fit = cssH / Math.max(120, Math.min(rect.width, rect.height));
      const dist = (v.radius * fit / Math.tan(FOV / 2)) * this.user.zoom;
      const sway = this.calm ? 0 : Math.sin(this.time * 0.22) * 0.14;
      const yaw = v.yaw + this.user.yaw + sway;
      const pitch = clamp(v.pitch + this.user.pitch, -1.35, 1.35);

      this.back.update(this.calm ? 0 : this.time, this.calm ? 0 : dt);
      for (const u of this.updaters) u(this.sceneTime, sdt);

      const main = camera(orbit(yaw, pitch, dist, v.target), v.target, width, height, shiftX, shiftY);
      const far = camera(orbit(yaw * 0.15, pitch * 0.12, 22, [0, 0, 0]), [0, 0, 0], width, height);
      const front = camera([0, 0, v.radius * fit / Math.tan(FOV / 2)], [0, 0, 0], width, height, shiftX, shiftY);
      const layers = [{ nodes: [this.back], camera: far }, { nodes: this.nodes, camera: main }, { nodes: this.hud, camera: front }];
      const pane = this.pane && this.pane.isConnected && this.pane.getBoundingClientRect();
      if (pane && pane.width > 4 && pane.height > 4) {
        const w = Math.round(pane.width * ratio), h = Math.round(pane.height * ratio);
        layers.push({
          nodes: this.inset, clear: [0.016, 0.035, 0.062],
          viewport: [Math.round(pane.left * ratio), height - Math.round(pane.top * ratio) - h, w, h],
          camera: camera([0, 0, 1.3 / Math.tan(FOV / 2)], [0, 0, 0], w, h),
        });
      }
      this.renderer.render(layers, { width, height, background: true, bloom: this.nodes.length > 0 || this.inset.length > 0, time: this.time, theme: WW.themes[this.theme].index });
      this.placeLabels(main, front, cssW, cssH, rect);
    }

    placeLabels(main, front, w, h, rect) {
      for (const l of this.labels) {
        const m = (l.hud ? front : main).viewProj;
        const p = l.target.world ? M.point(l.target.world, l.offset) : V.add(l.target, l.offset);
        const cw = m[3] * p[0] + m[7] * p[1] + m[11] * p[2] + m[15];
        const clip = M.point(m, p);
        const x = (clip[0] / cw * 0.5 + 0.5) * w, y = (0.5 - clip[1] / cw * 0.5) * h;
        const inside = x > rect.left && x < rect.left + rect.width && y > rect.top + 20 && y < rect.top + rect.height;
        const show = l.visible && cw > 0 && inside && l.target.visible !== false;
        l.el.classList.toggle('on', show);
        if (!show) continue;
        const half = l.el.firstChild.offsetWidth / 2 + 6;
        const cx = clamp(x, rect.left + half, Math.max(rect.left + half, rect.left + rect.width - half));
        l.el.style.transform = `translate(${cx.toFixed(1)}px, ${y.toFixed(1)}px)`;
      }
    }

    /* Einzelnes Modell als Bild mit durchsichtigem Hintergrund (für Kacheln). */
    thumbnail(build, view = {}, size = 360, theme = this.theme) {
      const before = WW.decor;
      WW.decor = WW.themes[theme] && WW.themes[theme].decor;
      const nodes = [];
      const add = (n) => { nodes.push(n); return n; };
      const none = () => {};
      const scene = { add, hud: add, window: (n) => n, caption: none, calc: none, label: () => ({}), hudLabel: () => ({}), onUpdate: none };
      const update = build(scene);
      nodes.forEach((n) => n.update && n.update(1.3, 0));
      if (update) update(1.3, 0);
      const v = { yaw: 0, pitch: 0.2, radius: 2, target: [0, 0, 0], ...view };
      const cam = camera(orbit(v.yaw, v.pitch, v.radius / Math.tan(FOV / 2), v.target), v.target, size, size);
      this.renderer.render([{ nodes, camera: cam }], { width: size, height: size, background: false, time: 0 });
      const url = this.canvas.toDataURL('image/png');
      WW.decor = before;
      this.renderer.release(nodes);
      return url;
    }
  }

  Object.assign(WW, { Stage, node, mat, cloud, bubbles, rgb });
})(window.WW);
