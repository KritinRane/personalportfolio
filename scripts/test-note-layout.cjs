const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const ts = require('typescript');
const exported = {};
vm.runInNewContext(ts.transpileModule(fs.readFileSync('lib/note-layout.ts', 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText, { exports: exported });
const { notePlacement, clampNote, NOTE_WIDTH, NOTE_HEIGHT } = exported;
for (const width of [280, 340, 600, 1080]) {
  for (const height of [250, 400, 590]) {
    const cardWidth = Math.min(NOTE_WIDTH, width - 36);
    for (let index = 0; index < 200; index++) {
      const id = `note-${index}`;
      const p = notePlacement(id, width, height);
      assert.ok(p.x >= 12 && p.y >= 12, 'Notes have space around their rotated edges');
      assert.ok(p.x + cardWidth <= width - 12, 'Card fits horizontally');
      assert.ok(p.y + NOTE_HEIGHT <= height - 12, 'Card fits vertically');
      assert.ok(Math.abs(p.rotation) <= 4, 'Rotation stays subtle');
      assert.deepEqual(notePlacement(id, width, height), p, 'Layout is stable across renders');
    }
    for (const [x, y] of [[-500, -500], [9999, 9999], [40, 55]]) {
      const p = clampNote(x, y, width, height);
      assert.ok(p.x >= 12 && p.y >= 12);
      assert.ok(p.x + cardWidth <= width - 12);
      assert.ok(p.y + NOTE_HEIGHT <= height - 12);
    }
  }
}
const a = notePlacement('first', 1080, 590);
const b = notePlacement('second', 1080, 590);
assert.notDeepEqual(a, b, 'Different cards get different positions');
console.log('PASS: Compact note bounds, drag bounds, rotations, stable placement, and responsive layouts.');
