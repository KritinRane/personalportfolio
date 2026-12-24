# Notion publishing setup

Status: the Notion database and production connection are live. The production
deployment was verified on December 24, 2026: Blog 1 appears on `/blog` and its
complete article opens at `/blog/blog-1`. Keep the source fix in
`lib/notion-blog.ts` on the GitHub production branch before a future Git-based
redeploy; the current deployment was uploaded directly to Vercel.

- Database: [Portfolio Blog](https://app.notion.com/p/440920b4bb9081c78d28dd6b7db625d8)
- Data source ID: `440920b4-bb90-8168-ac2c-000b0ba7155e`
- Imported post: [Blog 1](https://app.notion.com/p/440920b4bb9081688452d295eb32ec46)
- Blog 1 preserves the complete body from `lib/blog.ts`, slug `blog-1`, date
  `2026-12-16`, and description. Published is checked, ready for connection.

## Database

The dedicated **Portfolio Blog** database has these exact properties:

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

The existing first post is imported with Slug `blog-1` and Date `2026-12-16`,
preserving its body from `lib/blog.ts`. This preserves the URL and accumulated views.

## Private website connection

The Notion connection in chat permits workspace setup; it does not provide the
website with a runtime credential. Create a read-content-only Notion internal
connection in the Notion Developer portal and grant it access only to the blog
database. Do not make your workspace public.

In the Vercel project's environment settings, add:

- `NOTION_API_KEY`: the private connection token (never paste it into chat or commit it).
- `NOTION_BLOG_DATA_SOURCE_ID`: `440920b4-bb90-8168-ac2c-000b0ba7155e`.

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
