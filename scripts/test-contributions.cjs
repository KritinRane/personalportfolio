const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const ts = require('typescript');
function compile(file, globals = {}) {
  const exports = {};
  vm.runInNewContext(ts.transpileModule(fs.readFileSync(file, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText, { exports, ...globals });
  return exports;
}
const contributions = compile('lib/contributions.ts');
const { parseGitHubContributions, validContributionData } = contributions;

// GitHub table/tooltip structure with synthetic numbers, never shipped as site data.
const start = Date.UTC(2026, 0, 1);
const days = Array.from({ length: 365 }, (_, index) => ({
  date: new Date(start + index * 86400000).toISOString().slice(0, 10),
  count: index === 200 ? 1234 : index % 5,
  level: index === 200 ? 4 : index % 5,
}));
function fixture(records = days, { total = records.reduce((sum, day) => sum + day.count, 0), rangeFrom = days[0].date, rangeTo = days.at(-1).date } = {}) {
  const cells = records.map((day, index) => `<td id="contribution-day-component-${index}" data-date="${day.date}" data-level="${day.level}" class="ContributionCalendar-day"></td>`);
  const tips = records.map((day, index) => `<tool-tip for="contribution-day-component-${index}">${day.count ? day.count.toLocaleString('en-US') : 'No'} ${day.count === 1 ? 'contribution' : 'contributions'} on December 14th.</tool-tip>`);
  return `<h2 id="js-contribution-activity-description">\n${total.toLocaleString('en-US')}\n contributions\n in 2026\n</h2>
    <div data-graph-url="/users/KritinRane/contributions" data-from="${rangeFrom} 00:00:00 UTC" data-to="${rangeTo} 23:59:59 UTC">
    <table>${cells.reverse().join('')}</table>${tips.join('')}</div>`;
}
const html = fixture();
const result = parseGitHubContributions(html);
assert.equal(result.days.length, 365);
assert.equal(result.total, days.reduce((sum, day) => sum + day.count, 0), 'Published total matches every daily count');
assert.equal(result.days[0].date, days[0].date, 'Rows are sorted into calendar order');
assert.equal(result.days.at(-1).date, days.at(-1).date);
assert.equal(result.days[200].count, 1234, 'Comma-separated counts are parsed exactly');
assert.equal(result.days[4].level, 4, 'GitHub numeric intensity maps to existing CSS levels');
assert.equal(result.days[0].count, 0, 'No contributions means a genuine zero');
assert.equal(parseGitHubContributions(html.replaceAll('"', "'")).total, result.total);
assert.equal(parseGitHubContributions(html.replace('No contributions', '<span>No</span>&nbsp;contributions')).total, result.total);
assert.equal(validContributionData(result), true);
assert.equal(validContributionData({ ...result, total: result.total + 1 }), false);
assert.equal(validContributionData({ ...result, total: -1 }), false);
assert.equal(validContributionData({ ...result, days: result.days.slice().reverse() }), false);
assert.equal(validContributionData({ ...result, days: [{ ...result.days[0], date: '2025-02-30' }, ...result.days.slice(1)] }), false);
assert.equal(validContributionData({ ...result, days: [{ ...result.days[0], level: 1 }, ...result.days.slice(1)] }), false);
assert.equal(validContributionData({ ...result, days: [{ ...result.days[0], count: -1 }, ...result.days.slice(1)] }), false);
assert.equal(parseGitHubContributions(fixture(days.map(day => ({ ...day, count: 0, level: 0 })))).total, 0);

for (const malformed of [
  '<html>Sign in to GitHub</html>', '<svg></svg>',
  html.replace('js-contribution-activity-description', 'unrelated-heading'),
  fixture(days, { total: result.total + 1 }),
  html.replace('in 2026', 'in the last year'),
  html.replace('in 2026', 'in 2025'),
  fixture(days.slice(1)), // A missing leading zero cannot be caught by checking the sum alone.
  fixture(days.slice(0, -1)),
  fixture(days.filter((_, index) => index !== 100)),
  fixture([...days.slice(0, -1), days[0]]),
  html.replace('data-date="2026-01-01"', 'data-date="2025-02-30"'),
  html.replace('data-level="0"', 'data-level="5"'),
  html.replace('No contributions', '-1 contributions'),
  html.replace('1,234 contributions', '1,23 contributions'),
  html.replace(/<tool-tip for="contribution-day-component-0">[\s\S]*?<\/tool-tip>/, ''),
  html.replace('</div>', '<tool-tip for="contribution-day-component-0">No contributions on December 14th.</tool-tip></div>'),
]) assert.throws(() => parseGitHubContributions(malformed), 'Incomplete or inconsistent data must never become a calendar');

let upstream = () => new Response(html);
let requested;
const route = compile('app/api/contributions/route.ts', {
  require(name) { assert.equal(name, '@/lib/contributions'); return contributions; },
  Response, AbortSignal,
  fetch: async (url, options) => { requested = { url, options }; return upstream(); },
});
(async () => {
  const response = await route.GET();
  assert.equal(response.status, 200);
  const payload = await response.json();
  assert.equal(payload.total, result.total);
  assert.equal(payload.days.length, 365);
  assert.equal(requested.url, 'https://github.com/users/KritinRane/contributions?from=2026-01-01&to=2026-12-31');
  assert.equal(requested.options.next.revalidate, 300);
  assert.equal(requested.options.headers.Accept, 'text/html');
  assert.equal(Object.keys(payload).sort().join(','), 'days,total', 'API returns only calendar data');
  assert.match(response.headers.get('cache-control'), /s-maxage=300/);
  for (const failure of [
    () => new Response('rate limited', { status: 429 }),
    () => new Response('temporarily unavailable', { status: 503 }),
    () => new Response('<html>Sign in</html>'),
    () => new Response(fixture(days.slice(1))),
    () => new Response('x'.repeat(1000001)),
    () => { throw new Error('network failure'); },
  ]) {
    upstream = failure;
    const failed = await route.GET();
    assert.equal(failed.status, 502);
    assert.equal(failed.headers.get('cache-control'), 'no-store');
    const error = await failed.json();
    assert.equal('total' in error, false, 'Failures are never reported as zero contributions');
    assert.equal('days' in error, false);
  }
  if (process.argv[2]) {
    const live = parseGitHubContributions(fs.readFileSync(process.argv[2], 'utf8'));
    console.log(`GitHub fixture verified: ${live.total} contributions across ${live.days.length} days (${live.days[0].date} to ${live.days.at(-1).date}).`);
  }
  console.log('PASS: GitHub daily counts, totals, numeric levels, comma-separated counts, zero activity, complete date ranges, validation, and API success/failure handling.');
})().catch(error => { console.error(error); process.exitCode = 1; });
