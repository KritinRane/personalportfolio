import { mkdir, readdir, readFile, writeFile, rename } from "node:fs/promises";
import path from "node:path";
import { get, head, list, put, del } from "@vercel/blob";
import { validateEntry, type GuestEntry } from "@/lib/guestbook";

export class GuestbookRateLimitError extends Error {}
const directory = () => process.env.GUESTBOOK_DATA_DIR || path.join(process.cwd(), ".data", "guestbook");
const auth = () => process.env.BLOB_READ_WRITE_TOKEN ? { token: process.env.BLOB_READ_WRITE_TOKEN } : {};
function cloudStorage() {
  if (process.env.GUESTBOOK_DATA_DIR) return false;
  if (process.env.BLOB_READ_WRITE_TOKEN) return true;
  if (process.env.VERCEL === "1") throw new Error("Connect a private Vercel Blob store before accepting guestbook notes.");
  return false;
}

function readEntry(raw: unknown): GuestEntry {
  const data = validateEntry(raw);
  if (!data || !raw || typeof raw !== "object") throw new Error("Invalid guestbook record");
  const record = raw as Record<string, unknown>;
  if (typeof record.id !== "string" || typeof record.createdAt !== "string" || !Number.isFinite(Date.parse(record.createdAt))) throw new Error("Invalid guestbook record");
  return { ...data, id: record.id, createdAt: record.createdAt };
}

export async function readGuestbook(): Promise<GuestEntry[]> {
  if (cloudStorage()) {
    const blobs: { pathname: string; uploadedAt: Date }[] = [];
    let cursor: string | undefined;
    do {
      const page = await list({ prefix: "guestbook/entries/", limit: 1000, cursor, ...auth() });
      blobs.push(...page.blobs);
      cursor = page.hasMore ? page.cursor : undefined;
    } while (cursor);
    const latest = blobs.sort((a, b) => b.uploadedAt.getTime() - a.uploadedAt.getTime()).slice(0, 200);
    const entries: GuestEntry[] = [];
    // Limit concurrent object reads while retaining all notes on storage.
    for (let start = 0; start < latest.length; start += 12) {
      const batch = await Promise.all(latest.slice(start, start + 12).map(async blob => {
        const result = await get(blob.pathname, { access: "private", ...auth() });
        if (!result || !result.stream) throw new Error("Guestbook record could not be read");
        return readEntry(await new Response(result.stream).json());
      }));
      entries.push(...batch);
    }
    return entries.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }
  await mkdir(directory(), { recursive: true });
  const files = (await readdir(/* turbopackIgnore: true */ directory())).filter(f => /^\d+-[a-f0-9-]+\.json$/.test(f)).sort().reverse().slice(0, 200);
  return Promise.all(files.map(async file => readEntry(JSON.parse(await readFile(/* turbopackIgnore: true */ path.join(/* turbopackIgnore: true */ directory(), file), "utf8")))));
}

export async function reserveGuestbookPost(visitor: string) {
  const minute = Math.floor(Date.now() / 60000);
  if (cloudStorage()) {
    const key = `guestbook/limits/${minute}-${visitor}`;
    try {
      await put(key, "1", { access: "private", addRandomSuffix: false, allowOverwrite: false, ...auth() });
    } catch (error) {
      const existing = await head(key, auth()).catch(() => null);
      if (existing) throw new GuestbookRateLimitError();
      throw error;
    }
    // Rate-limit reservations are temporary and separate from visitor notes.
    try {
      const old = (await list({ prefix: "guestbook/limits/", limit: 1000, ...auth() })).blobs.filter(blob => blob.uploadedAt.getTime() < Date.now() - 600000);
      if (old.length) await del(old.map(blob => blob.url), auth());
    } catch { /* Reservation cleanup must not reject a valid visitor note. */ }
    return;
  }
  const dir = directory();
  await mkdir(path.join(dir, ".limits"), { recursive: true });
  try { await writeFile(path.join(dir, ".limits", `${minute}-${visitor}`), "", { flag: "wx" }); }
  catch (error) {
    if ((error as NodeJS.ErrnoException).code === "EEXIST") throw new GuestbookRateLimitError();
    throw error;
  }
}

export async function writeGuestbookEntry(entry: GuestEntry) {
  if (cloudStorage()) {
    await put(`guestbook/entries/${entry.createdAt.slice(0, 10)}/${entry.id}.json`, JSON.stringify(entry), {
      access: "private", addRandomSuffix: false, allowOverwrite: false, contentType: "application/json", ...auth(),
    });
    return;
  }
  const file = path.join(directory(), `${Date.now()}-${entry.id}.json`);
  await writeFile(`${file}.tmp`, JSON.stringify(entry), { flag: "wx" });
  await rename(`${file}.tmp`, file);
}
