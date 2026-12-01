"use client";

import { useEffect, useRef, useState } from "react";

import { stepFish, type Swimmer as Fish } from "@/lib/fish-motion";
type Mark = { x: number; y: number; depth: number; light: number; char: string; patch?: boolean; tail?: boolean };
type Ring = { x: number; y: number; born: number };

const CHARS = ".,:;-=+*ox%#@";
const PEARL = Array.from({ length: 24 }, (_, i) => {
  const t = i / 23;
  return `rgb(${Math.round(78 + t * 177)},${Math.round(87 + t * 162)},${Math.round(88 + t * 148)})`;
});
const COPPER = Array.from({ length: 24 }, (_, i) => {
  const t = i / 23;
  return `rgb(${Math.round(104 + t * 141)},${Math.round(51 + t * 95)},${Math.round(29 + t * 60)})`;
});
const FIN = Array.from({ length: 24 }, (_, i) => {
  const t = i / 23;
  return `rgb(${Math.round(42 + t * 112)},${Math.round(65 + t * 118)},${Math.round(73 + t * 117)})`;
});
const GOLD = Array.from({ length: 24 }, (_, i) => {
  const t = i / 23;
  return `rgb(${Math.round(87 + t * 157)},${Math.round(67 + t * 132)},${Math.round(36 + t * 77)})`;
});
const hash = (n: number) => { const h = Math.sin(n * 127.1 + 311.7) * 43758.5453; return h - Math.floor(h); };
const clamp = (n: number, min: number, max: number) => Math.max(min, Math.min(max, n));

/** Original, procedural fish geometry sampled into a moving field of characters. */
function specimen(seed: number): Mark[] {
  const marks: Mark[] = [];
  for (let ix = 0; ix < 59; ix++) {
    const x = -.94 + ix / 58 * 1.9;
    const radius = Math.sqrt(Math.max(0, 1 - (x / 1.01) ** 2));
    for (let iy = 0; iy < 28; iy++) {
      const a = -Math.PI / 2 + iy / 27 * Math.PI;
      const y = Math.sin(a) * radius * .31;
      const z = Math.cos(a) * radius;
      const scale = hash(ix * 31 + iy * 7 + seed);
      const patch = Math.sin(x * 7 + seed) * Math.cos(y * 10) > .38;
      const light = clamp(.24 + z * .39 - y * .24 + scale * .21 + (patch ? .12 : -.06), 0, 1);
      marks.push({ x, y, depth: z, light, patch, char: CHARS[Math.floor(clamp(light + scale * .2, 0, .99) * CHARS.length)] });
    }
  }
  // A translucent, split fan tail, attached to the narrow end of the body.
  for (let ix = 0; ix < 31; ix++) {
    const t = ix / 30;
    const x = -.91 - t * .63;
    const spread = .025 + t * .31;
    for (let iy = 0; iy < 26; iy++) {
      const y = (iy / 25 * 2 - 1) * spread;
      if (t > .65 && Math.abs(y) < (t - .65) * .42) continue;
      marks.push({ x, y, depth: -.2, light: .21 + hash(ix * 19 + iy + seed) * .34, char: iy % 4 === 0 ? "/" : ":", tail: true });
    }
  }
  // Dorsal and ventral fins: striated, tapering, and slightly translucent.
  for (let ix = 0; ix < 29; ix++) {
    const t = ix / 28;
    const x = -.59 + t * .93;
    const height = Math.sin(t * Math.PI) * .17;
    for (let iy = 0; iy < 12; iy++) {
      const y = -.22 - iy / 11 * height;
      marks.push({ x, y, depth: -.3, light: .21 + hash(ix * 12 + iy) * .28, char: ix % 3 === 0 ? "|" : "." });
      if (t < .65) marks.push({ x: x - .1, y: .22 + iy / 11 * height * .8, depth: -.3, light: .19 + hash(ix + iy) * .24, char: "\\" });
    }
  }
  // Small pectoral fin, laid over the body.
  for (let i = 0; i < 80; i++) {
    const t = i / 79;
    marks.push({ x: .28 - t * .38, y: .16 + t * .23, depth: 1.1, light: .47 + hash(i) * .17, char: i % 3 === 0 ? "/" : ":" });
  }
  return marks.sort((a, b) => b.depth - a.depth);
}

type BedMark = { x: number; y: number; char: string; shade: number };
function pondBed(): BedMark[] {
  const marks: BedMark[] = [];
  const stones = [[.065, .84, .11, .10], [.165, .94, .085, .065], [.93, .88, .105, .08], [.995, .47, .07, .13], [.025, .31, .08, .065]];
  for (const [cx, cy, rx, ry] of stones) {
    for (let row = -12; row <= 12; row++) {
      for (let col = -22; col <= 22; col++) {
        const u = col / 22;
        const v = row / 12;
        const noise = hash(col * 23 + row * 7 + cx * 100);
        if (u * u + v * v > .87 + noise * .16 || noise < .21) continue;
        const shade = .2 + (1 - v) * .13 + noise * .18;
        marks.push({ x: cx + u * rx, y: cy + v * ry, shade, char: noise > .85 ? ":" : noise > .5 ? ";" : "." });
      }
    }
  }
  return marks;
}
const BED = pondBed();

export default function AsciiOcean() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [paused, setPaused] = useState(false);
  const [, setBehavior] = useState("drifting");
  const pausedRef = useRef(false);
  const behaviorRef = useRef("drifting");

  useEffect(() => { pausedRef.current = paused; }, [paused]);
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const context = canvas.getContext("2d", { alpha: false });
    if (!context) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    pausedRef.current = reduced.matches;
    setPaused(reduced.matches);
    let width = 1000;
    let height = 650;
    let frame = 0;
    let previousTime = 0;
    let elapsed = 0;
    let visible = true;
    let alive = true;
    let lastBehaviorUpdate = 0;
    let needsPaint = true;
    let previouslyPaused = false;
    const pointer = { x: -1000, y: -1000, speed: 0, last: 0, active: false };
    const rings: Ring[] = [];
    const models = [specimen(1), specimen(7), specimen(15), specimen(23)];
    const fish: Fish[] = [];

    function resize() {
      needsPaint = true;
      const bounds = canvas!.getBoundingClientRect();
      const oldWidth = width;
      const oldHeight = height;
      width = Math.max(bounds.width, 1);
      height = Math.max(bounds.height, 1);
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas!.width = Math.round(width * dpr);
      canvas!.height = Math.round(height * dpr);
      context!.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (fish.length) {
        for (const f of fish) { f.x *= width / oldWidth; f.y *= height / oldHeight; }
      } else {
        const positions = width < 700 ? [[.25, .34, .88], [.7, .65, .67], [.8, .25, .46]] : [[.18, .42, 1], [.43, .67, .76], [.7, .29, .56], [.88, .6, .46]];
        positions.forEach(([x, y, size], i) => fish.push({ x: width * x, y: height * y, vx: i % 2 ? -.35 : .32, vy: i % 2 ? .12 : -.08, angle: i % 2 ? Math.PI - .35 : -.25, size, phase: i * 2.3, seed: i, fright: 0 }));
      }
    }
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(canvas);
    function onMove(event: PointerEvent) {
      const bounds = canvas!.getBoundingClientRect();
      const now = performance.now();
      const x = event.clientX - bounds.left;
      const y = event.clientY - bounds.top;
      const dt = Math.max(16, now - pointer.last);
      pointer.speed = pointer.active ? Math.hypot(x - pointer.x, y - pointer.y) / dt : 0;
      pointer.x = x; pointer.y = y; pointer.last = now; pointer.active = true;
    }
    function onLeave() { pointer.active = false; }
    function onClick(event: PointerEvent) {
      if (pausedRef.current) return;
      const bounds = canvas!.getBoundingClientRect();
      const x = event.clientX - bounds.left;
      const y = event.clientY - bounds.top;
      rings.push({ x, y, born: elapsed });
      if (rings.length > 6) rings.shift();
      for (const f of fish) {
        const distance = Math.hypot(f.x - x, f.y - y);
        if (distance < 450) {
          f.fright = 1;
          // Accelerate on the current course; do not spin to face away from the click.
        }
      }
    }
    function onVisibility() { visible = !document.hidden; previousTime = 0; }
    function onPreference() { pausedRef.current = reduced.matches; setPaused(reduced.matches); }
    canvas.addEventListener("pointermove", onMove);
    canvas.addEventListener("pointerleave", onLeave);
    canvas.addEventListener("pointerdown", onClick);
    document.addEventListener("visibilitychange", onVisibility);
    reduced.addEventListener("change", onPreference);

    function draw(time: number) {
      if (!alive) return;
      frame = requestAnimationFrame(draw);
      if (!visible || time - previousTime < 1000 / 30) return;
      if (pausedRef.current && previouslyPaused && !needsPaint) return;
      const dt = previousTime ? Math.min((time - previousTime) / 16.67, 3) : 1;
      previousTime = time;
      const running = !pausedRef.current;
      previouslyPaused = !running;
      needsPaint = false;
      if (running) elapsed += dt * .01667;
      context!.fillStyle = "#0e151d";
      context!.fillRect(0, 0, width, height);
      context!.textAlign = "center";
      context!.textBaseline = "middle";
      context!.font = '9px "Courier New", monospace';
      // Submerged stones remain low contrast, giving the water depth at the edges.
      for (const mark of BED) {
        context!.fillStyle = `rgba(110,129,127,${mark.shade * .31})`;
        context!.fillText(mark.char, mark.x * width, mark.y * height);
      }
      // A little reed growth anchors the bottom corners without crowding the fish.
      for (let side = 0; side < 2; side++) {
        for (let stem = 0; stem < 9; stem++) {
          const stemHeight = 45 + hash(stem + side * 17) * 105;
          const baseX = side ? width - 20 - stem * 7 : 17 + stem * 7;
          for (let segment = 0; segment < stemHeight / 9; segment++) {
            const t = segment * 9 / stemHeight;
            const lean = (side ? -1 : 1) * t * t * (18 + stem * 2);
            const sway = Math.sin(elapsed * .55 + stem * .7) * t * 4;
            context!.fillStyle = `rgba(99,136,117,${.16 + t * .11})`;
            context!.fillText(t > .55 ? side ? "/" : "\\" : "|", baseX + lean + sway, height - 8 - segment * 9);
          }
        }
      }
      // Broad, quiet surface reflections move much more slowly than the koi.
      for (let band = 0; band < 5; band++) {
        const centerX = width * (.23 + band * .15);
        const centerY = height * (.17 + band * .14);
        const sway = Math.sin(elapsed * .17 + band) * 8;
        context!.fillStyle = "rgba(144,168,174,.09)";
        for (let point = 0; point < 21; point++) {
          const x = centerX + (point - 10) * 7;
          const y = centerY + Math.sin(point * .25 + elapsed * .2 + band) * 9 + sway;
          if (hash(point * 3 + band) > .4) context!.fillText(point % 3 === 0 ? "~" : "-", x, y);
        }
      }
      // Sparse suspended characters give depth without building a pond scene.
      for (let i = 0; i < 75; i++) {
        const x = hash(i + 101) * width;
        const y = ((hash(i + 999) * height - elapsed * (1 + hash(i) * 2)) % height + height) % height;
        const intensity = .12 + Math.sin(elapsed * .4 + i) * .045;
        context!.fillStyle = `rgba(117,148,155,${intensity})`;
        context!.fillText(i % 9 === 0 ? "+" : ".", x, y);
      }
      let state = "drifting";
      const baseSize = Math.min(width * .14, height * .25, 140);
      for (let index = fish.length - 1; index >= 0; index--) {
        const f = fish[index];
        if (f.fright > .1) state = "startled";
        if (running) {
          const next = stepFish(f, fish, pointer, width, height, time, elapsed, dt);
          if (next === "startled" || state === "drifting") state = next;
        }
        const size = baseSize * f.size;
        const cos = Math.cos(f.angle);
        const sin = Math.sin(f.angle);
        // Keep the fish upright while allowing a full, smooth heading change.
        const upright = cos < 0 ? -1 : 1;
        const charSize = clamp(size * .055, 5, 9);
        context!.font = `600 ${charSize}px "Courier New", monospace`;
        const used = new Set<string>();
        for (const mark of models[index]) {
          const flex = Math.max(0, .7 - mark.x);
          const flutter = Math.sin(f.phase + mark.x * 3.1) * (mark.tail ? .085 : .018 * flex * flex);
          const lx = mark.x * size;
          const ly = (mark.y * upright + flutter) * size;
          const px = f.x + lx * cos - ly * sin;
          const py = f.y + lx * sin + ly * cos;
          // Quantization makes the image a true character field, rather than dots.
          const gx = Math.round(px / (charSize * .63));
          const gy = Math.round(py / charSize);
          const key = `${gx},${gy}`;
          if (used.has(key)) continue;
          used.add(key);
          const shimmer = .025 * Math.sin(f.phase * .45 + mark.x * 8);
          const brightness = clamp(mark.light + shimmer + (index === 0 ? .16 : .07), 0, 1);
          const palette = mark.depth < 0 ? FIN : index === 1 ? GOLD : mark.patch ? COPPER : PEARL;
          context!.fillStyle = palette[Math.round(brightness * 23)];
          context!.fillText(mark.char, gx * charSize * .63, gy * charSize);
        }
        // A faint, widening wake trails the moving tail, then dissolves.
        for (let wake = 0; wake < 9; wake++) {
          const behind = (1.6 + wake * .085) * size;
          const spread = wake * size * .025;
          const wobble = Math.sin(f.phase - wake * .5) * size * .025;
          context!.fillStyle = `rgba(145,175,179,${(.16 - wake * .015) * (running ? 1 : .6)})`;
          for (const edge of [-1, 1]) {
            const wy = spread * edge + wobble;
            context!.fillText("·", f.x - behind * cos - wy * sin, f.y - behind * sin + wy * cos);
          }
        }
        // A dark eye with a single bright catchlight makes each silhouette readable.
        const eyeX = .59 * size;
        const eyeY = -.11 * size * upright;
        const ex = f.x + eyeX * cos - eyeY * sin;
        const ey = f.y + eyeX * sin + eyeY * cos;
        context!.fillStyle = "#0e151d";
        context!.fillRect(ex - charSize * .55, ey - charSize * .5, charSize * 1.1, charSize);
        context!.fillStyle = "#e8eee3";
        context!.fillText("·", ex - 1, ey - 1);
      }
      for (let i = rings.length - 1; i >= 0; i--) {
        const age = elapsed - rings[i].born;
        if (age > 2) { rings.splice(i, 1); continue; }
        context!.font = '10px "Courier New", monospace';
        context!.fillStyle = `rgba(158,180,175,${(1 - age / 2) * .5})`;
        const radius = age * 100;
        for (let step = 0; step < 44; step++) { const a = step / 44 * Math.PI * 2; context!.fillText("·", rings[i].x + Math.cos(a) * radius, rings[i].y + Math.sin(a) * radius * .5); }
      }
      if (time - lastBehaviorUpdate > 350) {
        const next = running ? state : "paused";
        if (next !== behaviorRef.current) { behaviorRef.current = next; setBehavior(next); }
        lastBehaviorUpdate = time;
      }
    }
    frame = requestAnimationFrame(draw);
    return () => {
      alive = false; cancelAnimationFrame(frame); observer.disconnect();
      canvas.removeEventListener("pointermove", onMove); canvas.removeEventListener("pointerleave", onLeave); canvas.removeEventListener("pointerdown", onClick);
      document.removeEventListener("visibilitychange", onVisibility); reduced.removeEventListener("change", onPreference);
    };
  }, []);

  return <div className="ascii-scene"><canvas ref={canvasRef} aria-label="An original animated school of white, orange, and gold ASCII koi in a night pond. Move slowly and they glance toward you while swimming past; quick movement or a tap makes them dart ahead." role="img"/><div className="scene-status"><button onClick={() => setPaused(!paused)} aria-pressed={paused} aria-label={paused ? "Play animation" : "Pause animation"}>{paused ? "play" : "pause"}</button></div></div>;
}
