import { createHash, randomUUID } from "node:crypto";
import { validateEntry, type GuestEntry } from "@/lib/guestbook";
import { readGuestbook, reserveGuestbookPost, writeGuestbookEntry, GuestbookRateLimitError } from "@/lib/guestbook-storage";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const json = (body: unknown, status = 200) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

export async function GET() {
  try {
    const entries = await readGuestbook();
    return json({ entries });
  } catch {
    return json({ error: "The journal couldn’t be opened. Please try again in a moment." }, 503);
  }
}

export async function POST(request: Request) {
  const origin = request.headers.get("origin");
  const requestURL = new URL(request.url);
  // Next's internal URL may use localhost even when the browser uses 127.0.0.1.
  const hostOrigin = `${requestURL.protocol}//${request.headers.get("host") || requestURL.host}`;
  if (origin && origin !== hostOrigin && origin !== process.env.GUESTBOOK_ORIGIN) return json({ error: "Please leave your note from this website." }, 403);
  try {
    // Bound the streamed body as well as Content-Length before parsing drawings.
    const reader = request.body?.getReader();
    if (!reader) return json({ error: "Your note is empty." }, 400);
    const chunks: Uint8Array[] = [];
    let length = 0;
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      length += value.byteLength;
      if (length > 350000) { await reader.cancel(); return json({ error: "That drawing is a little too detailed. Please simplify it." }, 413); }
      chunks.push(value);
    }
    let raw: unknown;
    try { raw = JSON.parse(Buffer.concat(chunks).toString("utf8")); } catch { return json({ error: "This note couldn’t be read." }, 400); }
    const data = validateEntry(raw);
    if (!data) return json({ error: "Please add a name and a message (up to 600 characters), with a smaller drawing." }, 400);
    if ((raw as Record<string, unknown>).website) return json({ error: "This note couldn’t be accepted." }, 400);
    const visitor = createHash("sha256").update(request.headers.get("x-forwarded-for")?.split(",")[0].trim() || "local").digest("hex").slice(0, 24);
    await reserveGuestbookPost(visitor);
    const entry: GuestEntry = { ...data, id: randomUUID(), createdAt: new Date().toISOString() };
    await writeGuestbookEntry(entry);
    return json({ entry }, 201);
  } catch (error) {
    if (error instanceof GuestbookRateLimitError) return json({ error: "Let the ink dry. You can leave another note in a minute." }, 429);
    return json({ error: "Your note couldn’t be saved. Please try again; your draft is still here." }, 503);
  }
}
