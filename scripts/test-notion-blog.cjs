const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const ts = require('typescript');
const source = '11111111-1111-4111-8111-111111111111';
const id = '22222222-2222-4222-8222-222222222222';
const rich = value => [{ plain_text: value }];
const row = (slug = 'blog-1') => ({ id, properties: {
  Title: { type: 'title', title: rich('Blog 1') },
  Slug: { rich_text: rich(slug) }, Date: { date: { start: '2026-12-16' } },
  Published: { checkbox: true }, Description: { rich_text: rich('First post') }, Tags: { multi_select: [{ name: 'Personal' }] },
} });
const local = [{ slug: 'blog-1', title: 'Local first post' }];
function load(env = {}, fetch = () => { throw Error('Unexpected fetch'); }) {
  const exports = {};
  vm.runInNewContext(ts.transpileModule(fs.readFileSync('lib/notion-blog.ts', 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText, {
    exports, process: { env }, fetch, AbortSignal,
    require: name => name === 'react' ? { cache: fn => fn } : name === '@/lib/blog' ? { getPosts: () => local } : {},
  });
  return exports;
}
const env = { NOTION_API_KEY: 'test-only', NOTION_BLOG_DATA_SOURCE_ID: source };
(async () => {
  assert.equal((await load().getPublishedPosts())[0], local[0], 'Local post stays live before setup');
  await assert.rejects(() => load({ NOTION_API_KEY: 'test-only' }).getPublishedPosts(), /incomplete/);
  // Model the actual 2026-12-01 API projection, including its title-only default.
  const projected = load(env, async url => {
    const fields = new URL(url).searchParams.getAll('filter_properties');
    const page = row();
    page.properties = Object.fromEntries(Object.entries(page.properties).filter(([name]) =>
      fields.length ? fields.includes(name) || (name === 'Title' && fields.includes('title')) : name === 'Title'));
    return Response.json({ results: [page], has_more: false });
  });
  const projectedPosts = await projected.getPublishedPosts();
  assert.equal(projectedPosts.length, 1, 'Published posts survive the title-only API default');
  assert.equal(projectedPosts[0].description, 'First post');
  assert.equal(projectedPosts[0].tags[0], 'Personal');
  const requests = [];
  const api = load(env, async (url, options) => {
    requests.push({ url, options });
    assert.equal(options.headers['Notion-Version'], '2026-12-01');
    assert.equal(options.next.revalidate, 60);
    if (url.includes('/markdown')) return Response.json({ markdown: '# Hello\n\nOriginal text.', truncated: false, unknown_block_ids: [] });
    const body = JSON.parse(options.body);
    assert.equal(body.filter.checkbox.equals, true);
    if (body.start_cursor) return Response.json({ results: [row('blog-2')], has_more: false, next_cursor: null });
    const draft = row('draft'); draft.properties.Published.checkbox = false;
    const future = row('future'); future.properties.Date.date.start = '2999-01-01';
    const archived = { ...row('archived'), archived: true };
    return Response.json({ results: [row(), draft, future, archived], has_more: true, next_cursor: 'next' });
  });
  const posts = await api.getPublishedPosts();
  assert.equal(posts.length, 2, 'Only published, non-archived, current posts are public');
  assert.equal(posts[0].slug, 'blog-1');
  assert.equal((await api.getPublishedPost('blog-1')).markdown, '# Hello\n\nOriginal text.');
  const before = requests.length;
  assert.equal(await api.getPublishedPost('draft'), undefined);
  assert.ok(requests.slice(before).every(r => !r.url.includes('/markdown')), 'Draft body is never fetched');
  const invalid = row('../secret'); assert.throws(() => api.postFromNotion(invalid));
  const badDate = row(); badDate.properties.Date.date.start = '2026-02-30'; assert.throws(() => api.postFromNotion(badDate));
  const empty = load(env, async () => Response.json({ results: [], has_more: false }));
  assert.equal((await empty.getPublishedPosts()).length, 0, 'Unpublishing does not resurrect a local copy');
  const duplicate = load(env, async () => Response.json({ results: [row(), row()], has_more: false }));
  await assert.rejects(() => duplicate.getPublishedPosts(), /unique/);
  const broken = load(env, async () => new Response('', { status: 401 }));
  await assert.rejects(() => broken.getPublishedPosts(), /401/);
  const truncated = load(env, async url => Response.json(url.includes('/markdown') ? { markdown: 'partial', truncated: true, unknown_block_ids: [id] } : { results: [row()], has_more: false }));
  await assert.rejects(() => truncated.getPublishedPost('blog-1'), /incomplete/);
  console.log('PASS: setup fallback, publication rules, pagination, stable slugs, metadata, Markdown retrieval, private drafts, invalid/duplicate posts, upstream errors and incomplete content.');
})().catch(error => { console.error(error); process.exitCode = 1; });
