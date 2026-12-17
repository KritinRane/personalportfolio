# Notion publishing setup

Status: site-side integration is ready; the Notion workspace and server credential
still need connecting. Until both are configured, the existing Blog 1 stays live.

## Database

Create a dedicated **Portfolio Blog** database, with these exact properties:

| Property | Type | Purpose |
| --- | --- | --- |
| Title | Title | Headline shown on the website |
| Slug | Text | Stable URL, such as `blog-1` |
| Date | Date | Publication date |
| Description | Text | Short excerpt on the blog list |
| Tags | Multi-select | Optional labels |
| Published | Checkbox | Only checked posts appear publicly |

Write the article inside each database page. Use ordinary Notion paragraphs,
headings, bold/italic text, links, quotes, lists, code blocks, images and simple
tables. Advanced Notion-specific XML blocks/embeds are displayed as text rather
than executable HTML. Truncated or inaccessible Markdown is rejected.

Import the existing first post with Slug `blog-1` and Date `2026-12-16`, preserving
its body from `lib/blog.ts`. This preserves the URL and accumulated views. Finish
the import before enabling the production connection.

## Private website connection

The Notion connection in chat permits workspace setup; it does not provide the
website with a runtime credential. Create a read-content-only Notion internal
connection in the Notion Developer portal and grant it access only to the blog
database. Do not make your workspace public.

In the Vercel project's environment settings, add:

- `NOTION_API_KEY`: the private connection token (never paste it into chat or commit it).
- `NOTION_BLOG_DATA_SOURCE_ID`: the database's data source ID, not its view ID.

Use the ID returned by the database's `data_sources` list or the Notion connector.
Keep these variables server-only, without a `NEXT_PUBLIC_` prefix. Configure both
together, then redeploy to load the new environment.

## Publishing

Write the draft in Notion, choose a unique Slug and Date, then check Published.
Updates refresh on website visits after the 60-second cache interval; a first
request may show the previous cached version while refreshing. No code commit
or deployment is needed for content edits. Uncheck Published to remove a post
after the cache refresh. Future dates are hidden until that UTC date.

Once connected, Notion is authoritative: an empty database or unchecked first
post does not fall back to a local copy. Keep Slugs unchanged to retain links
and view counts. Temporary Notion errors never expose drafts.

This adapts the write-in-Notion workflow to Next.js's native data cache; it does
not add GitHub Actions, webhooks, or redeploy for each edit. The repository still
contains the initial first-post backup.

## Checks

`node scripts/test-notion-blog.cjs` verifies mocked API pagination, published-only
filtering, date/slug validation, incomplete content, and the unconfigured fallback.
`node scripts/test-blog-views.cjs` verifies that view counts still work. Final
live verification needs the connected database: publish a draft, confirm it
appears and opens, edit it, then unpublish it and confirm it disappears.
