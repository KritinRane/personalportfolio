const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const { randomUUID } = require('node:crypto');
const vm = require('node:vm');
const ts = require('typescript');
async function compile(file, globals = {}) {
  const exports = {};
  vm.runInNewContext(ts.transpileModule(await fs.readFile(file, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true },
  }).outputText, { exports, require, process, ...globals });
  return exports;
}
(async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'portfolio-blog-views-'));
  process.env.BLOG_VIEWS_DATA_DIR = dir;
  try {
    const storage = await compile('lib/blog-views.ts');
    const blog = await compile('lib/blog.ts');
    const post = blog.getPosts()[0];
    assert.equal(post.title, 'Blog 1');
    assert.equal(post.date, '2026-12-16');
    assert.equal(post.sections[0].paragraphs.length, 33);
    assert.ok(post.sections[0].paragraphs.at(-1).endsWith('🙏🏻.'));
    const route = await compile('app/api/blog/[slug]/views/route.ts', {
      require: name => name === '@/lib/notion-blog' ? { getPublishedPosts: async () => blog.getPosts() } : storage, Response, URL,
    });
    const context = { params: Promise.resolve({ slug: 'blog-1' }) };
    const get = () => route.GET(new Request('https://example.com/api/blog/blog-1/views'), context);
    const send = (id, origin = 'https://example.com', ctx = context) => route.POST(new Request('https://example.com/api/blog/blog-1/views', {
      method: 'POST', headers: { origin, 'x-view-session': id },
    }), ctx);
    assert.equal((await (await get()).json()).views, 0);
    const session = randomUUID();
    const repeats = await Promise.all(Array.from({ length: 8 }, () => send(session)));
    assert.ok(repeats.every(r => r.status === 200));
    assert.equal((await (await get()).json()).views, 1, 'Concurrent retries count once');
    await Promise.all(Array.from({ length: 12 }, () => send(randomUUID())));
    assert.equal((await (await get()).json()).views, 13, 'Distinct concurrent sessions lose no views');
    assert.equal((await send(randomUUID(), 'https://elsewhere.com')).status, 403);
    assert.equal((await send('invalid')).status, 400);
    assert.equal((await send(randomUUID(), 'https://example.com', { params: Promise.resolve({ slug: 'missing' }) })).status, 404);
    assert.equal((await (await get()).json()).views, 13, 'Reads and rejected requests do not count');
    const unavailable = await compile('app/api/blog/[slug]/views/route.ts', {
      require: name => name === '@/lib/notion-blog' ? { getPublishedPosts: async () => blog.getPosts() } : { getBlogViews: async () => { throw Error('offline'); } }, Response,
    });
    assert.equal((await unavailable.GET(null, context)).status, 503);
    // Exercise the private Blob path, duplicates, and pagination without touching production.
    const receipts = new Map();
    const cloud = await compile('lib/blog-views.ts', {
      process: { env: { VERCEL: '1', BLOB_READ_WRITE_TOKEN: 'test-only' } },
      require: name => name === '@vercel/blob' ? {
        put: async (key, value, options) => {
          assert.equal(options.access, 'private'); assert.equal(options.allowOverwrite, false);
          if (receipts.has(key)) throw Error('exists'); receipts.set(key, value);
        },
        head: async key => receipts.has(key) ? { pathname: key } : null,
        list: async ({ prefix, cursor }) => {
          const keys = [...receipts.keys()].filter(k => k.startsWith(prefix));
          const start = Number(cursor || 0);
          return { blobs: keys.slice(start, start + 2).map(pathname => ({ pathname })), hasMore: keys.length > start + 2, cursor: String(start + 2) };
        },
      } : require(name),
    });
    await Promise.all([session, session, randomUUID(), randomUUID()].map(id => cloud.recordBlogView('blog-1', id)));
    assert.equal(await cloud.getBlogViews('blog-1'), 3);
    console.log('PASS: full post, view reads/writes, concurrent deduplication, distinct sessions, invalid requests, storage failure, private Blob pagination.');
  } finally { await fs.rm(dir, { recursive: true, force: true }); }
})().catch(error => { console.error(error); process.exitCode = 1; });
