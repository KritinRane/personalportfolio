import { getPublishedPosts } from "@/lib/notion-blog";
import { getBlogViews, recordBlogView } from "@/lib/blog-views";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
type Context = { params: Promise<{ slug: string }> };
const json = (body: unknown, status = 200) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
const exists = async (slug: string) => (await getPublishedPosts()).some(post => post.slug === slug);

export async function GET(_request: Request, { params }: Context) {
  const { slug } = await params;
  if (!await exists(slug)) return json({ error: "Post not found" }, 404);
  try { return json({ views: await getBlogViews(slug) }); }
  catch { return json({ error: "Views temporarily unavailable" }, 503); }
}

export async function POST(request: Request, { params }: Context) {
  const { slug } = await params;
  if (!await exists(slug)) return json({ error: "Post not found" }, 404);
  const origin = request.headers.get("origin");
  const url = new URL(request.url);
  if (!origin || origin !== `${url.protocol}//${request.headers.get("host") || url.host}`) return json({ error: "Invalid origin" }, 403);
  const session = request.headers.get("x-view-session") || "";
  if (!/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(session)) return json({ error: "Invalid session" }, 400);
  try {
    await recordBlogView(slug, session);
    return json({ views: await getBlogViews(slug) });
  } catch { return json({ error: "Views temporarily unavailable" }, 503); }
}
