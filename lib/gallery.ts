import * as THREE from 'three';
import { ART_HEIGHT, ART_WIDTH, createArt } from './art';
import type { Mode, ProjectId } from './types';

export interface GalleryState {
  mode: Mode;
  /** Whole number position in the loop; it can go below zero or past the last project. */
  target: number;
  word: string;
  room: string;
  lamp: string;
  /** A project is open: the camera is inside the front panel. */
  open: boolean;
  /** Film shots: how far the camera moves in, from 0 (the whole room) to 1 (inside the panel). */
  closeUp: number;
}

interface Options {
  canvas: HTMLCanvasElement;
  projects: { id: ProjectId; panel: string | null; lamp: string }[];
  fontFamily: string;
  calm: boolean;
  state: GalleryState;
  onTravel: (target: number) => void;
  /** One flick of the wheel or trackpad: 1 is forward, -1 is back. */
  onScroll: (direction: 1 | -1) => void;
  onOpen: () => void;
}

const PANEL_W = 4.6;
const PANEL_H = (PANEL_W * ART_HEIGHT) / ART_WIDTH;
const PANEL_Y = 0.12;
const RADIUS = 7; // the panels stand on the inside of a cylinder
const STEP = PANEL_W + 0.4;
const FLOOR = PANEL_Y - PANEL_H / 2 - 0.06;
const SLOTS = 7;
const WORD_Z = -1.5; // exact in 32-bit floats: compared with stored values
const HEADER_PX = 68;
const STEPS_PER_SECOND = 120;
const WHEEL_LOCK_MS = 650;
const WHEEL_QUIET_MS = 180;

const mod = (a: number, n: number) => ((a % n) + n) % n;
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const spread = (size: number) => (Math.random() - 0.5) * size;

const VERTEX = /* glsl */ `
  uniform float offset, wave, down, mirror;
  varying vec2 vUv; varying float away;
  void main() {
    vUv = uv;
    float s = offset + position.x, a = s / ${RADIUS.toFixed(1)};
    away = abs(s);
    float y = position.y + sin(s * .85 + .6) * wave + ${PANEL_Y.toFixed(3)};
    if (mirror > .5) y = 2. * (${FLOOR.toFixed(4)}) - y;
    y -= down * 7.;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(sin(a) * ${RADIUS.toFixed(1)}, y, ${RADIUS.toFixed(1)} * (1. - cos(a)), 1.);
  }`;

const FRAGMENT = /* glsl */ `
  uniform sampler2D map; uniform vec3 room; uniform float mirror, down, offset;
  varying vec2 vUv; varying float away;
  void main() {
    vec2 p = (abs(vUv - .5) - .5) * vec2(${PANEL_W.toFixed(3)}, ${PANEL_H.toFixed(4)}) + .14;
    float d = length(max(p, 0.)) - .14, w = fwidth(d);
    float alpha = 1. - smoothstep(-w, w, d);
    vec3 color = mix(texture2D(map, vUv).rgb, room, clamp(away * .085 - .12, 0., .62));
    alpha *= 1. - smoothstep(1.5, 1.9, abs(offset) / ${STEP.toFixed(2)}); // on very wide screens no project shows twice
    if (mirror > .5) alpha *= .3 * pow(max(0., 1. - vUv.y * 2.2), 1.5) * (1. - down);
    gl_FragColor = vec4(color, alpha);
  }`;

/** The 3D room: curved project panels, their reflections, and dots that spell words. */
export function createGallery({ canvas, projects, fontFamily, calm, state: initial, onTravel, onScroll, onOpen }: Options) {
  // Colours go to the screen exactly as written in CSS.
  THREE.ColorManagement.enabled = false;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace;

  let state = initial;
  let target = state.target;
  let pos = target;
  const room = new THREE.Color(state.room);
  const lamp = new THREE.Color(state.lamp);
  const wanted = new THREE.Color();
  const white = new THREE.Color('#fff');
  const scene = new THREE.Scene();
  scene.background = room;
  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 60);
  const listeners = new AbortController();
  const { signal } = listeners;

  // ── Panels ────────────────────────────────────────────────────────────
  const art = createArt(fontFamily);
  const pictures = projects.map(({ id, panel, lamp: background }) => {
    const el = document.createElement('canvas');
    el.width = ART_WIDTH;
    el.height = ART_HEIGHT;
    const ctx = el.getContext('2d')!;
    const texture = new THREE.CanvasTexture(el);
    texture.anisotropy = renderer.capabilities.getMaxAnisotropy();
    const draw = art[id];
    const paint = draw && !panel ? (time: number) => { draw(ctx, time); texture.needsUpdate = true; } : null;
    ctx.fillStyle = background;
    ctx.fillRect(0, 0, ART_WIDTH, ART_HEIGHT);
    paint?.(0);
    if (panel) {
      const image = new Image();
      image.src = panel;
      image.decode().then(() => {
        if (signal.aborted) return;
        texture.dispose(); // the size changes, so the graphics card needs a new one
        el.width = image.naturalWidth;
        el.height = image.naturalHeight;
        ctx.drawImage(image, 0, 0);
        texture.needsUpdate = true;
      }, () => {}); // without the picture the panel stays a plain colour
    }
    return { texture, paint };
  });
  const plane = new THREE.PlaneGeometry(PANEL_W, PANEL_H, 56, 1);
  const makePanel = (mirror: boolean) => {
    const uniforms = {
      map: { value: pictures[0].texture }, room: { value: room }, mirror: { value: mirror ? 1 : 0 },
      offset: { value: 0 }, wave: { value: 0 }, down: { value: 0 },
    };
    const material = new THREE.ShaderMaterial({ uniforms, vertexShader: VERTEX, fragmentShader: FRAGMENT, transparent: true, depthWrite: !mirror, side: THREE.DoubleSide });
    const mesh = new THREE.Mesh(plane, material);
    mesh.frustumCulled = false; // the shader moves it, so three.js cannot know where it is
    mesh.renderOrder = mirror ? 1 : 2;
    scene.add(mesh);
    return { mesh, material, uniforms };
  };
  const slots = Array.from({ length: SLOTS }, () => [makePanel(true), makePanel(false)]);

  // ── Dots ──────────────────────────────────────────────────────────────
  const count = window.innerWidth < 760 ? 1700 : 2800;
  const at = new Float32Array(count * 3);
  const goal = new Float32Array(count * 3);
  const speed = new Float32Array(count * 3);
  const color = new Float32Array(count * 3);
  const pull = Float32Array.from({ length: count }, () => 0.008 + Math.random() * 0.016);
  const accent = Array.from({ length: count }, () => Math.random() < 0.12);
  const dotGeometry = new THREE.BufferGeometry();
  dotGeometry.setAttribute('position', new THREE.BufferAttribute(at, 3));
  dotGeometry.setAttribute('color', new THREE.BufferAttribute(color, 3));
  const disc = document.createElement('canvas');
  disc.width = disc.height = 64;
  const discCtx = disc.getContext('2d')!;
  discCtx.fillStyle = '#fff';
  discCtx.arc(32, 32, 30, 0, 7);
  discCtx.fill();
  const discTexture = new THREE.CanvasTexture(disc);
  const dotMaterial = new THREE.PointsMaterial({ vertexColors: true, map: discTexture, transparent: true, alphaTest: 0.4, depthWrite: false });
  const dots = new THREE.Points(dotGeometry, dotMaterial);
  dots.frustumCulled = false;
  scene.add(dots);

  let width = 0, height = 0, distance = 10, viewW = 9, viewH = 6;
  let placed = false;
  let mouse: { x: number; y: number } | null = null;

  /** Where the dots go for a word, in font pixels. Remembered, because measuring it takes a few milliseconds. */
  const letters = new Map<string, { points: [number, number][]; w: number; h: number; gap: number }>();
  function measure(word: string) {
    const known = letters.get(word);
    if (known) return known;
    if (letters.size > 150) letters.clear(); // visitors can type their own words
    const el = document.createElement('canvas');
    const ctx = el.getContext('2d', { willReadFrequently: true })!;
    const font = `700 200px ${fontFamily}`;
    ctx.font = font;
    const m = ctx.measureText(word);
    const w = (el.width = Math.ceil(m.width) + 8);
    const h = (el.height = Math.ceil(m.actualBoundingBoxAscent + m.actualBoundingBoxDescent) + 8);
    ctx.font = font; // resizing a canvas resets it
    ctx.fillText(word, 4, m.actualBoundingBoxAscent + 4);
    const pixels = ctx.getImageData(0, 0, w, h).data;
    const inked = (x: number, y: number) => pixels[(Math.floor(y) * w + Math.floor(x)) * 4 + 3] > 120;
    let area = 0;
    for (let i = 3; i < pixels.length; i += 4) if (pixels[i] > 120) area++;
    const gap = Math.max(1, Math.sqrt(area / (count * 0.9)));
    const points: [number, number][] = [];
    for (let y = 0; y < h; y += gap) for (let x = 0; x < w; x += gap) if (inked(x, y)) points.push([x - w / 2, h / 2 - y]);
    for (let i = points.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [points[i], points[j]] = [points[j], points[i]];
    }
    const result = { points, w, h, gap };
    letters.set(word, result);
    return result;
  }

  /** Gives every dot a place in the word; the rest float in the background. */
  function spell(word: string) {
    const { points, w, h, gap } = measure(word);
    const alone = state.mode !== 'work';
    const portrait = viewW < viewH;
    const far = (distance - WORD_Z) / distance; // the word stands behind the panels, so it needs more room
    const backW = viewW * far, backH = viewH * far;
    const top = viewH * (0.5 - HEADER_PX / height), edge = PANEL_Y + PANEL_H / 2;
    const maxW = backW * (alone ? 0.84 : portrait ? 0.9 : 0.66);
    const maxH = alone ? backH * (state.mode === 'about' ? 0.32 : 0.5) : clamp((top - edge) * far, 0.5, 2.2);
    const scale = Math.min(maxW / w, maxH / h);
    const y0 = alone ? backH * (state.mode === 'about' ? 0.2 : 0.1) : portrait ? edge * far + (h * scale) / 2 + 0.35 : ((edge + top) * far) / 2 - 0.06;
    for (let i = 0; i < count; i++) {
      const j = i * 3, p = points[i];
      goal[j] = p ? p[0] * scale : spread(backW * 1.5);
      goal[j + 1] = p ? y0 + p[1] * scale : spread(backH * 1.2);
      goal[j + 2] = p ? WORD_Z : -2 - Math.random() * 5;
      if (!placed || calm) {
        at[j] = goal[j] + (calm ? 0 : spread(0.9));
        at[j + 1] = goal[j + 1] + (calm ? 0 : spread(0.9));
        at[j + 2] = goal[j + 2];
      }
    }
    dotMaterial.size = (gap * scale * 0.8) / Math.tan((camera.fov * Math.PI) / 360); // three.js leaves the lens angle out of point sizes
    placed = true;
  }

  function resize() {
    width = window.innerWidth;
    height = window.innerHeight;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height, false);
    const lens = 2 * Math.tan((camera.fov * Math.PI) / 360);
    const aspect = width / height;
    distance = Math.max((aspect < 1 ? PANEL_W / 0.86 : 8.6) / (lens * aspect), 6.7 / lens);
    viewH = distance * lens;
    viewW = viewH * aspect;
    camera.aspect = aspect;
    camera.updateProjectionMatrix();
    spell(state.word);
  }
  window.addEventListener('resize', resize, { signal });
  resize();
  document.fonts.load(`700 200px ${fontFamily}`).then(() => {
    if (signal.aborted) return;
    letters.clear();
    pictures.forEach(p => p.paint?.(0));
    spell(state.word);
  }, () => {});

  // ── Input ─────────────────────────────────────────────────────────────
  let drag: { x: number; y: number; from: number; moved: number; last: number; speed: number } | null = null;
  let wheelLockedUntil = 0, lastWheel = 0, lastWheelSize = 0, wheelSum = 0, wheelSpent = false;
  const probe = new THREE.Vector3();

  const overPanels = (y: number) => state.mode === 'work' && Math.abs(y - (height / 2 - (PANEL_Y / viewH) * height)) < (PANEL_H / 2 / viewH) * height * 1.05;
  function nearestPanel(x: number) {
    const ndc = (x / width) * 2 - 1, middle = Math.round(pos);
    let best = middle, bestGap = Infinity;
    for (let i = middle - 2; i <= middle + 2; i++) {
      const a = ((i - pos) * STEP) / RADIUS;
      const gap = Math.abs(probe.set(Math.sin(a) * RADIUS, PANEL_Y, RADIUS * (1 - Math.cos(a))).project(camera).x - ndc);
      if (gap < bestGap) [best, bestGap] = [i, gap];
    }
    return best;
  }
  function trackMouse(e: PointerEvent) {
    const far = (distance - WORD_Z) / distance;
    mouse = { x: (e.clientX / width - 0.5) * viewW * far, y: (0.5 - e.clientY / height) * viewH * far };
  }
  canvas.addEventListener('pointerdown', e => {
    drag = { x: e.clientX, y: e.clientY, from: target, moved: 0, last: e.clientX, speed: 0 };
    canvas.setPointerCapture(e.pointerId);
    trackMouse(e);
  }, { signal });
  canvas.addEventListener('pointermove', e => {
    trackMouse(e);
    if (!drag) return void canvas.classList.toggle('over', overPanels(e.clientY));
    drag.moved = Math.max(drag.moved, Math.hypot(e.clientX - drag.x, e.clientY - drag.y));
    drag.speed = e.clientX - drag.last;
    drag.last = e.clientX;
    if (drag.moved < 7 || state.mode === 'contact') return;
    canvas.classList.add('drag');
    target = drag.from - (((e.clientX - drag.x) / width) * viewW / STEP) * 1.35;
    onTravel(Math.round(target));
  }, { signal });
  /** Blows the word apart around the pointer; the springs bring every dot home. */
  function burst() {
    if (!mouse || calm) return;
    for (let i = 0; i < count; i++) {
      const j = i * 3, dx = at[j] - mouse.x, dy = at[j + 1] - mouse.y, near = Math.hypot(dx, dy) || 0.01;
      if (near > 4) continue;
      const force = 0.34 * (1 - near / 4) * (0.5 + Math.random());
      speed[j] += (dx / near) * force;
      speed[j + 1] += (dy / near) * force;
      speed[j + 2] += force * 0.8 * Math.random();
    }
  }
  const release = (e: PointerEvent) => {
    if (!drag) return;
    const d = drag;
    drag = null;
    canvas.classList.remove('drag');
    if (d.moved >= 7) {
      if (state.mode === 'contact') return;
      const dx = e.clientX - d.x;
      let next = Math.round(target - clamp(d.speed * 0.02, -0.6, 0.6));
      if (next === d.from && Math.abs(dx) > 45) next -= Math.sign(dx);
      target = next;
      onTravel(next);
    } else if (e.type !== 'pointerup') return;
    else if (overPanels(e.clientY)) {
      const hit = nearestPanel(e.clientX);
      if (hit === Math.round(target)) onOpen();
      else onTravel(hit);
    } else {
      trackMouse(e);
      burst();
    }
  };
  canvas.addEventListener('pointerup', release, { signal });
  canvas.addEventListener('pointercancel', release, { signal });
  canvas.addEventListener('pointerleave', () => { mouse = null; }, { signal });
  // On the whole page, so scrolling also works while the mouse is over text or buttons.
  (canvas.parentElement ?? canvas).addEventListener('wheel', e => {
    if (state.open || e.ctrlKey) return; // an open project scrolls by itself, and Ctrl zooms
    e.preventDefault();
    const amount = (Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY) * (e.deltaMode ? 30 : 1);
    const size = Math.abs(amount), now = e.timeStamp;
    // A trackpad keeps sending smaller and smaller events after one flick. Only a pause, a stronger push,
    // or the equal clicks of a mouse wheel count as a new one.
    const fresh = now - lastWheel > WHEEL_QUIET_MS || size > lastWheelSize * 1.5 + 4 || (size >= 50 && size === lastWheelSize);
    lastWheel = now;
    lastWheelSize = size;
    if (now < wheelLockedUntil) return;
    if (fresh && wheelSpent) { wheelSpent = false; wheelSum = 0; }
    if (wheelSpent) return;
    wheelSum = Math.sign(amount) === Math.sign(wheelSum) ? wheelSum + amount : amount;
    if (Math.abs(wheelSum) < 40) return;
    wheelSpent = true;
    wheelLockedUntil = now + WHEEL_LOCK_MS;
    onScroll(wheelSum > 0 ? 1 : -1);
  }, { signal, passive: false });

  // ── Frame ─────────────────────────────────────────────────────────────
  let raf = 0, last = 0, time = 0, painted = 0, momentum = 0;
  let zoom = state.open ? 1 : 0, down = state.mode === 'work' ? 0 : 1;
  const ease = (dt: number, rate: number) => (calm ? 1 : 1 - Math.exp(-dt * rate));

  function moveDots(steps: number) {
    for (let i = 0; i < count; i++) {
      const j = i * 3, inWord = goal[j + 2] === WORD_Z;
      if (!calm) for (let n = 0; n < steps; n++) {
        if (mouse && inWord) {
          const dx = at[j] - mouse.x, dy = at[j + 1] - mouse.y, near = Math.hypot(dx, dy) || 0.01;
          if (near < 0.74) {
            const push = (0.74 - near) * 0.016;
            speed[j] += (dx / near) * push;
            speed[j + 1] += (dy / near) * push;
            speed[j + 2] += push * 0.9;
          }
        }
        for (let k = j; k < j + 3; k++) {
          speed[k] = (speed[k] + (goal[k] - at[k]) * pull[i]) * 0.88;
          at[k] += speed[k];
        }
      }
      const travelling = Math.abs(at[j] - goal[j]) + Math.abs(at[j + 1] - goal[j + 1]) > 0.12;
      const c = accent[i] || travelling ? lamp : white, strength = inWord ? 1 : 0.35;
      color[j] = room.r + (c.r - room.r) * strength;
      color[j + 1] = room.g + (c.g - room.g) * strength;
      color[j + 2] = room.b + (c.b - room.b) * strength;
    }
    dotGeometry.attributes.position.needsUpdate = true;
    dotGeometry.attributes.color.needsUpdate = true;
  }

  function frame(now: number) {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(1.5, last ? (now - last) / 1000 : 0.016);
    last = now;
    if (state.open && zoom > 0.99) return; // the demo covers the room
    time += dt;

    const before = pos;
    pos += (target - pos) * ease(dt, 6.5);
    momentum += (((pos - before) / Math.max(dt, 0.008)) * 0.11 - momentum) * ease(dt, 9);
    const closeUp = state.closeUp * (width < height ? 0.3 : 1); // on a phone the panel already fills the width
    zoom += ((state.open ? 1 : closeUp) - zoom) * ease(dt, state.open || !state.closeUp ? 7 : 1.1);
    if (state.open && zoom > 0.985) zoom = 1;
    down += ((state.mode === 'work' ? 0 : 1) - down) * ease(dt, 4);
    room.lerp(wanted.set(state.room), ease(dt, 4));
    lamp.lerp(wanted.set(state.lamp), ease(dt, 4));

    const middle = Math.round(pos), wave = calm ? 0 : clamp(momentum, -0.42, 0.42) + Math.sin(time * 0.7) * 0.025;
    slots.forEach((pair, i) => {
      const k = middle + i - (SLOTS - 1) / 2;
      for (const { mesh, uniforms } of pair) {
        uniforms.map.value = pictures[mod(k, pictures.length)].texture;
        uniforms.offset.value = (k - pos) * STEP;
        uniforms.wave.value = wave;
        uniforms.down.value = down;
        mesh.visible = down < 0.99;
      }
    });
    if (!calm && state.mode === 'work' && Math.abs(target - pos) < 0.01 && time - painted > 0.05) {
      painted = time;
      pictures[mod(Math.round(target), pictures.length)].paint?.(time);
    }
    moveDots(clamp(Math.round(dt * STEPS_PER_SECOND), 1, STEPS_PER_SECOND));

    const lean = calm || !mouse ? { x: 0, y: 0 } : mouse;
    camera.position.x += (lean.x * 0.09 * (1 - zoom) - camera.position.x) * ease(dt, 3);
    camera.position.y += (lean.y * 0.06 * (1 - zoom) + PANEL_Y * zoom - camera.position.y) * ease(dt, 3);
    camera.position.z = distance + (3.6 - distance) * zoom;
    camera.lookAt(0, PANEL_Y * zoom, 0);
    renderer.render(scene, camera);
  }
  raf = requestAnimationFrame(frame);

  return {
    update(next: GalleryState) {
      const respell = next.word !== state.word || next.mode !== state.mode;
      if (next.mode !== state.mode) { drag = null; pos = next.target; target = next.target; }
      if (state.open && next.open) pos = next.target; // the room is hidden, so it can jump
      state = next;
      if (!drag) target = next.target;
      if (respell) spell(next.word);
    },
    dispose() {
      cancelAnimationFrame(raf);
      listeners.abort();
      plane.dispose();
      slots.flat().forEach(p => p.material.dispose());
      pictures.forEach(p => p.texture.dispose());
      dotGeometry.dispose();
      dotMaterial.dispose();
      discTexture.dispose();
      renderer.dispose();
    },
  };
}

export type Gallery = ReturnType<typeof createGallery>;
