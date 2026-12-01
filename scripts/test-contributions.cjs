const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const ts = require('typescript');
const exportsObject = {};
vm.runInNewContext(ts.transpileModule(fs.readFileSync('lib/contributions.ts', 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText, { exports: exportsObject });
const { parseContributionSVG, validContributionData } = exportsObject;
// Synthetic fixture in the upstream SVGPlot format; never shipped as site data.
const start = Date.UTC(2025, 11, 1);
const palette = ['#eeeeee', '#c6e48b', '#7bc96f', '#239a3b', '#196127'];
const rects = Array.from({ length: 365 }, (_, index) => {
  const date = new Date(start + index * 86400000).toISOString().slice(0, 10);
  const count = index % 5;
  return `<rect x="${index}" y="0" data-score="${count}" data-date="${date}" style="fill: ${palette[count]}; shape-rendering: crispedges"/>`;
});
const fixture = `<svg>${rects.join('')}</svg>`;
const result = parseContributionSVG(fixture);
assert.equal(result.days.length, 365);
assert.equal(result.total, 730, 'Total is the sum of every daily contribution count');
assert.equal(result.days[0].date, '2025-12-01');
assert.equal(result.days[364].date, '2026-11-30');
assert.equal(result.days[4].level, 4, 'Upstream intensity levels are preserved');
assert.equal(result.days[0].level, 0);
assert.equal(validContributionData(result), true);
assert.equal(validContributionData({ ...result, total: 99 }), false, 'Incorrect totals are rejected');
assert.throws(() => parseContributionSVG('<html>Service unavailable</html>'));
assert.throws(() => parseContributionSVG('<svg></svg>'));
assert.throws(() => parseContributionSVG(fixture.replace('data-score="0"', 'data-score="-1"')));
assert.throws(() => parseContributionSVG(fixture.replace('data-date="2025-12-01"', 'data-date="2025-02-30"')));
assert.throws(() => parseContributionSVG(`<svg>${rects.slice(1).join('')}${rects[1]}</svg>`), /count/);
assert.throws(() => parseContributionSVG(`<svg>${rects.filter((_, i) => i !== 100).join('')}</svg>`), /missing/);
const singleQuoted = fixture.replaceAll('"', "'");
assert.equal(parseContributionSVG(singleQuoted).total, 730, 'Both XML quote styles are supported');
console.log('PASS: SVG parsing, daily counts, totals, intensity levels, date validation, duplicate/missing days, and invalid upstream responses.');
