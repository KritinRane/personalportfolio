import "server-only";
import { cache } from "react";
import { getPosts as getLocalPosts, type BlogPost } from "@/lib/blog";

export const NOTION_BLOG_TAG = "notion-blog";
const API_VERSION = "2026-12-01";
// This API version returns only titles unless properties are explicitly requested.
const POST_PROPERTIES = ["title", "Slug", "Date", "Description", "Tags", "Published"]
  .map(property => `filter_properties=${encodeURIComponent(property)}`).join("&");
type RichText = { plain_text?: string; text?: { content?: string } };
type Property = { type?: string; title?: RichText[]; rich_text?: RichText[]; checkbox?: boolean; date?: { start: string } | null; multi_select?: { name: string }[] };
type Page = { id: string; archived?: boolean; in_trash?: boolean; properties: Record<string, Property> };
type PageList = { results: Page[]; has_more: boolean; next_cursor: string | null };
const text = (value?: RichText[]) => (value || []).map(item => item.plain_text ?? item.text?.content ?? "").join("").trim();
const validId = (id: string) => /^[a-f0-9]{32}$|^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(id);

function configuration() {
  const token = process.env.NOTION_API_KEY;
  const source = process.env.NOTION_BLOG_DATA_SOURCE_ID;
  if (!token && !source) return null;
  if (!token || !source || !validId(source)) throw new Error("Notion blog connection is incomplete");
  return { token, source };
}

async function request<T>(endpoint: string, body?: unknown): Promise<T> {
  const config = configuration();
  if (!config) throw new Error("Notion blog is not connected");
  const response = await fetch(`https://api.notion.com/v1/${endpoint}`, {
    method: body ? "POST" : "GET",
    headers: { Authorization: `Bearer ${config.token}`, "Notion-Version": API_VERSION, "Content-Type": "application/json" },
    ...(body ? { body: JSON.stringify(body) } : {}),
    next: { revalidate: 60, tags: [NOTION_BLOG_TAG] },
    signal: AbortSignal.timeout(15000),
  });
  if (!response.ok) throw new Error(`Notion blog request failed (${response.status})`);
  return response.json() as Promise<T>;
}

export function postFromNotion(page: Page): BlogPost | null {
  const p = page.properties;
  if (page.archived || page.in_trash || p.Published?.checkbox !== true) return null;
  const title = text(Object.values(p).find(property => property.type === "title")?.title);
  const slug = text(p.Slug?.rich_text);
  const date = p.Date?.date?.start.slice(0, 10) || "";
  if (!title || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) || !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
      !Number.isFinite(Date.parse(date)) || new Date(date).toISOString().slice(0, 10) !== date || !validId(page.id)) {
    throw new Error("Published Notion posts need a title, a valid Date, and a lowercase Slug");
  }
  // A future-dated draft stays private even if its checkbox was selected early.
  if (date > new Date().toISOString().slice(0, 10)) return null;
  return { slug, title, date, description: text(p.Description?.rich_text), tags: (p.Tags?.multi_select || []).map(tag => tag.name), sections: [], notionPageId: page.id };
}

export const getPublishedPosts = cache(async (): Promise<BlogPost[]> => {
  const config = configuration();
  if (!config) return getLocalPosts();
  const posts: BlogPost[] = [];
  const slugs = new Set<string>();
  const cursors = new Set<string>();
  let cursor: string | undefined;
  do {
    const page: PageList = await request(`data_sources/${config.source}/query?${POST_PROPERTIES}`, {
      filter: { property: "Published", checkbox: { equals: true } },
      sorts: [{ property: "Date", direction: "descending" }], page_size: 100,
      ...(cursor ? { start_cursor: cursor } : {}),
    });
    if (!Array.isArray(page.results)) throw new Error("Invalid Notion blog response");
    for (const row of page.results) {
      const post = postFromNotion(row);
      if (!post) continue;
      if (slugs.has(post.slug)) throw new Error("Notion blog Slugs must be unique");
      slugs.add(post.slug);
      posts.push(post);
    }
    if (page.has_more && (!page.next_cursor || cursors.has(page.next_cursor))) throw new Error("Incomplete Notion blog response");
    cursor = page.has_more ? page.next_cursor! : undefined;
    if (cursor) cursors.add(cursor);
  } while (cursor);
  return posts.sort((a, b) => b.date.localeCompare(a.date));
});

export const getPublishedPost = cache(async (slug: string): Promise<BlogPost | undefined> => {
  const post = (await getPublishedPosts()).find(item => item.slug === slug);
  if (!post?.notionPageId) return post;
  const content = await request<{ markdown: string; truncated: boolean; unknown_block_ids: string[] }>(`pages/${post.notionPageId}/markdown?markdown_version=v2`);
  if (typeof content.markdown !== "string" || content.truncated || content.unknown_block_ids?.length) throw new Error("Notion post content is incomplete");
  return { ...post, markdown: content.markdown };
});
