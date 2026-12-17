import { mkdir, readdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { createHash } from "node:crypto";
import { head, list, put } from "@vercel/blob";

const directory = () => process.env.BLOG_VIEWS_DATA_DIR || path.join(process.cwd(), ".data", "blog-views");
function cloudStorage() {
  if (process.env.BLOG_VIEWS_DATA_DIR) return false;
  if (process.env.BLOB_READ_WRITE_TOKEN) return true;
  if (process.env.VERCEL === "1") throw new Error("Blog view storage is unavailable");
  return false;
}
function prefix(slug: string) {
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) throw new Error("Invalid post slug");
  return `blog/views/${slug}/`;
}

export async function getBlogViews(slug: string): Promise<number> {
  const key = prefix(slug);
  if (cloudStorage()) {
    let total = 0;
    let cursor: string | undefined;
    do {
      const page = await list({ prefix: key, limit: 1000, cursor });
      total += page.blobs.length;
      cursor = page.hasMore ? page.cursor : undefined;
    } while (cursor);
    return total;
  }
  const dir = path.join(/* turbopackIgnore: true */ directory(), slug);
  await mkdir(dir, { recursive: true });
  return (await readdir(/* turbopackIgnore: true */ dir)).filter(name => /^[a-f0-9]{64}$/.test(name)).length;
}

// One immutable receipt per post/session: concurrent visits cannot lose increments,
// and retries or page refreshes cannot count the same session twice.
export async function recordBlogView(slug: string, session: string) {
  const key = prefix(slug);
  if (!/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(session)) throw new Error("Invalid session");
  const id = createHash("sha256").update(session).digest("hex");
  if (cloudStorage()) {
    try {
      await put(`${key}${id}`, "1", { access: "private", addRandomSuffix: false, allowOverwrite: false });
    } catch (error) {
      if (!await head(`${key}${id}`).catch(() => null)) throw error;
    }
    return;
  }
  const dir = path.join(/* turbopackIgnore: true */ directory(), slug);
  await mkdir(dir, { recursive: true });
  try { await writeFile(/* turbopackIgnore: true */ path.join(/* turbopackIgnore: true */ dir, id), "1", { flag: "wx" }); }
  catch (error) { if ((error as NodeJS.ErrnoException).code !== "EEXIST") throw error; }
}
