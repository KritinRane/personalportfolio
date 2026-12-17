const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const ts = require('typescript');
const objects = new Map();
const env = { BLOB_READ_WRITE_TOKEN: 'test-token' };
const mockBlob = {
  async put(pathname, body, options) {
    assert.equal(options.access, 'private', 'Visitor records and rate-limit keys stay private');
    assert.equal(options.token, 'test-token');
    if (objects.has(pathname) && !options.allowOverwrite) throw new Error('Already exists');
    objects.set(pathname, { body, uploadedAt: new Date() });
    return { pathname, url: pathname };
  },
  async head(pathname) { if (!objects.has(pathname)) throw new Error('Not found'); return { pathname }; },
  async list({ prefix }) { return { blobs: [...objects].filter(([key]) => key.startsWith(prefix)).map(([pathname, blob]) => ({ pathname, url: pathname, uploadedAt: blob.uploadedAt })), hasMore: false }; },
  async get(pathname) { const blob = objects.get(pathname); return blob ? { stream: new Blob([blob.body]).stream() } : null; },
  async del(paths) { for (const key of [paths].flat()) objects.delete(key); },
};
function compile(file, imports = {}) {
  const exported = {};
  vm.runInNewContext(ts.transpileModule(fs.readFileSync(file, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText, {
    exports: exported,
    require(name) { return name in imports ? imports[name] : require(name); },
    process: { env }, Response, Blob,
  });
  return exported;
}
const data = compile('lib/guestbook.ts');
const store = compile('lib/guestbook-storage.ts', { '@vercel/blob': mockBlob, '@/lib/guestbook': data });
const entry = index => ({ id: `test-${index}`, name: 'Storage test', message: `Entry ${index}`, color: '#d8e2e9', strokes: [], createdAt: new Date(Date.UTC(2026, 0, 1) + index * 1000).toISOString() });
(async () => {
  assert.equal((await store.readGuestbook()).length, 0);
  await Promise.all(Array.from({ length: 205 }, (_, index) => store.writeGuestbookEntry(entry(index))));
  const notes = await store.readGuestbook();
  assert.equal(notes.length, 200, 'Latest 200 notes are returned');
  assert.equal(notes[0].id, 'test-204', 'Newest note appears first');
  assert.equal(objects.size, 205, 'Earlier notes remain stored');
  await store.reserveGuestbookPost('visitor-a');
  await assert.rejects(store.reserveGuestbookPost('visitor-a'), store.GuestbookRateLimitError);
  await store.reserveGuestbookPost('visitor-b');
  assert.equal((await store.readGuestbook()).length, 200, 'Rate-limit records never appear in the guestbook');
  objects.set('guestbook/limits/expired', { body: '1', uploadedAt: new Date(0) });
  await store.reserveGuestbookPost('visitor-c');
  assert.equal(objects.has('guestbook/limits/expired'), false, 'Expired reservations are cleaned up');
  delete env.BLOB_READ_WRITE_TOKEN;
  env.VERCEL = '1';
  await assert.rejects(store.readGuestbook(), /Connect a private Vercel Blob/);
  console.log('PASS: Private cloud storage, concurrent notes, newest-first reads, record retention, atomic posting limits, cleanup, and missing-configuration handling.');
})().catch(error => { console.error(error); process.exitCode = 1; });
