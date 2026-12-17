// Unit harness for the animation lifecycle and input behavior. No browser required.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const ts = require('typescript');

const refs = [];
const states = [];
const dependencies = [];
const cleanups = [];
let cursor = 0;
let now = 1000;
let nextFrame;
let effects = [];
let paints = 0;
let glyphs = 0;
let firstCoordinates = [];
const events = new Map();
const documentEvents = new Map();
const context = {
  setTransform() {},
  fillRect(x, y, width, height) { paints++; if (x === 0 && y === 0 && width === 1000 && height === 650) firstCoordinates = []; },
  fillText(char, x, y) {
    assert.ok(Number.isFinite(x) && Number.isFinite(y), 'All characters have finite coordinates');
    assert.ok(typeof char === 'string' && char.length > 0, 'Characters are valid');
    glyphs++;
    if (firstCoordinates.length < 16000) firstCoordinates.push([x, y]);
  },
};
const canvas = {
  getContext: () => context,
  getBoundingClientRect: () => ({ left: 0, top: 0, width: 1000, height: 650 }),
  addEventListener: (name, listener) => events.set(name, listener),
  removeEventListener: name => events.delete(name),
};
const react = {
  useRef(initial) { const index = cursor++; return refs[index] ||= { current: index === 0 ? canvas : initial }; },
  useState(initial) {
    const index = cursor++;
    if (!(index in states)) states[index] = initial;
    return [states[index], value => { states[index] = typeof value === 'function' ? value(states[index]) : value; }];
  },
  useEffect(effect, deps) {
    const index = cursor++;
    if (!dependencies[index] || deps.some((value, i) => !Object.is(value, dependencies[index][i]))) {
      dependencies[index] = deps;
      effects.push(() => { cleanups[index]?.(); cleanups[index] = effect(); });
    }
  },
};
const preference = { matches: false, addEventListener() {}, removeEventListener() {} };
const jsx = (type, props) => ({ type, props });
const motionModule = { exports: {} };
vm.runInNewContext(ts.transpileModule(fs.readFileSync('lib/fish-motion.ts', 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText, { exports: motionModule.exports });
const moduleObject = { exports: {} };
const source = ts.transpileModule(fs.readFileSync('components/AsciiOcean.tsx', 'utf8'), {
  compilerOptions: { jsx: ts.JsxEmit.ReactJSX, module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText;
vm.runInNewContext(source, {
  exports: moduleObject.exports,
  require(name) {
    if (name === '@/lib/fish-motion') return motionModule.exports;
    if (name === 'react') return react;
    if (name === 'react/jsx-runtime') return { jsx, jsxs: jsx };
    throw new Error(`Unexpected import ${name}`);
  },
  window: { devicePixelRatio: 2, matchMedia: () => preference },
  document: { hidden: false, addEventListener: (name, fn) => documentEvents.set(name, fn), removeEventListener: name => documentEvents.delete(name) },
  performance: { now: () => now },
  ResizeObserver: class { observe() {} disconnect() {} },
  requestAnimationFrame(fn) { nextFrame = fn; return 1; },
  cancelAnimationFrame() { nextFrame = undefined; },
});
function render() {
  cursor = 0;
  const tree = moduleObject.exports.default();
  const pending = effects;
  effects = [];
  pending.forEach(fn => fn());
  return tree;
}
function frames(count) { for (let i = 0; i < count; i++) { now += 34; nextFrame(now); } }
function findButton(tree) {
  if (!tree || typeof tree !== 'object') return;
  if (tree.type === 'button') return tree;
  for (const child of [tree.props?.children].flat(Infinity)) { const found = findButton(child); if (found) return found; }
}
render();
frames(1);
assert.ok(glyphs > 1000, 'The scene renders a substantial character field');
assert.equal(canvas.width, 2000, 'High-DPI canvas is sized correctly');
const initial = firstCoordinates.slice();
firstCoordinates = [];
frames(50);
assert.notDeepEqual(firstCoordinates, initial, 'The scene moves while idle');
events.get('pointermove')({ clientX: 720, clientY: 220 });
frames(12);
assert.equal(states[2], 'curious', 'Fish investigate a slow or stationary cursor');
now += 16;
events.get('pointermove')({ clientX: 550, clientY: 200 });
frames(2);
events.get('pointerdown')({ clientX: 550, clientY: 200 });
frames(12);
assert.equal(states[2], 'startled', 'Fish react to sudden movement and taps');
const tree = render();
findButton(tree).props.onClick();
render();
frames(12);
const stoppedAt = paints;
frames(20);
assert.equal(paints, stoppedAt, 'Pause stops expensive canvas rendering');
findButton(render()).props.onClick();
render();
frames(2);
assert.ok(paints > stoppedAt, 'Play resumes the scene');
cleanups.forEach(fn => fn?.());
assert.equal(events.size, 0, 'Pointer listeners are removed on unmount');
assert.equal(documentEvents.size, 0, 'Visibility listener is removed on unmount');
assert.equal(nextFrame, undefined, 'Animation frame is canceled on unmount');
// A cursor moving around the fish must never produce an orbit or heading reversal.
const swimmer = { x: 300, y: 300, vx: .37, vy: 0, angle: 0, size: 1, phase: 0, seed: 1, fright: 0 };
for (let i = 0; i < 1800; i++) {
  const pointer = { x: swimmer.x + Math.cos(i * .04) * 130, y: swimmer.y + Math.sin(i * .04) * 130, speed: i % 180 < 30 ? 1 : .1, last: i * 16.67, active: true };
  motionModule.exports.stepFish(swimmer, [swimmer], pointer, 1000, 650, i * 16.67, i / 60, 1);
  assert.ok(swimmer.vx > 0, 'Cursor interaction never reverses forward progress');
  assert.ok(Math.abs(swimmer.angle) < .6, 'Steering stays shallow rather than orbiting');
  assert.ok(swimmer.y >= 30 && swimmer.y <= 620, 'Fish stays inside vertical bounds');
}
console.log('PASS: Character rendering, idle movement, cursor response without orbiting, high-DPI sizing, pause/play, and cleanup.');
