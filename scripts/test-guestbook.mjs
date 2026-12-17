import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { once } from "node:events";

const directory = await mkdtemp(path.join(tmpdir(), "beyond-winter-test-"));
const port = 4317;
const base = `http://127.0.0.1:${port}`;
let server;
let logs = "";

async function start() {
  server = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "--hostname", "127.0.0.1", "--port", String(port)], {
    env: { ...process.env, GUESTBOOK_DATA_DIR: directory }, stdio: ["ignore", "pipe", "pipe"],
  });
  server.stdout.on("data", chunk => { logs += chunk; });
  server.stderr.on("data", chunk => { logs += chunk; });
  for (let attempt = 0; attempt < 100; attempt++) {
    if (server.exitCode !== null) throw new Error(`Test server exited: ${logs}`);
    try { if ((await fetch(`${base}/api/guestbook`)).ok) return; } catch {}
    await new Promise(resolve => setTimeout(resolve, 100));
  }
  throw new Error(`Test server did not start: ${logs}`);
}
async function stop() {
  if (!server || server.exitCode !== null) return;
  const ended = once(server, "exit");
  server.kill("SIGTERM");
  await ended;
}
const post = (data, headers = {}) => fetch(`${base}/api/guestbook`, { method: "POST", headers: { "Content-Type": "application/json", ...headers }, body: typeof data === "string" ? data : JSON.stringify(data) });

try {
  await start();
  for (const route of ["/", "/projects", "/blog", "/guestbook"]) {
    const response = await fetch(`${base}${route}`);
    assert.equal(response.status, 200, route);
    const html = await response.text();
    assert.match(html, /aria-label="Main navigation"/);
    if (route === "/") assert.match(html, /class="wordmark"/);
    else assert.doesNotMatch(html, /class="wordmark"/);
  }
  const oldAbout = await fetch(`${base}/about`, { redirect: "manual" });
  assert.equal(oldAbout.status, 308, "Old About URL redirects permanently");
  assert.equal(new URL(oldAbout.headers.get("location"), base).pathname, "/blog");
  assert.equal((await fetch(`${base}/blog/not-a-published-post`)).status, 404);
  assert.deepEqual((await (await fetch(`${base}/api/guestbook`)).json()).entries, []);
  const valid = { name: "Integration visitor", message: "A little hello from the test suite.", color: "#738465", strokes: [{ color: "#b57858", points: [{ x: 20, y: 20 }, { x: 200, y: 100 }] }] };
  assert.equal((await post("{" )).status, 400, "Malformed JSON");
  assert.equal((await post({ ...valid, name: " " })).status, 400, "Blank name");
  assert.equal((await post({ ...valid, message: "x".repeat(601) })).status, 400, "Message limit");
  assert.equal((await post({ ...valid, color: "url(javascript:alert(1))" })).status, 400, "Unrecognized ink");
  assert.equal((await post({ ...valid, strokes: [{ color: "#738465", points: [{ x: -1, y: 0 }] }] })).status, 400, "Out-of-bounds drawing");
  assert.equal((await post(valid, { Origin: "https://unrelated.example" })).status, 403, "Cross-origin write");
  assert.equal((await post("x".repeat(350001))).status, 413, "Request size limit");
  const response = await post(valid, { Origin: base });
  assert.equal(response.status, 201, await response.clone().text());
  const { entry } = await response.json();
  assert.equal(entry.name, valid.name);
  assert.deepEqual(entry.strokes, valid.strokes);
  assert.equal((await post(valid)).status, 429, "Repeated posting is limited");
  let entries = (await (await fetch(`${base}/api/guestbook`)).json()).entries;
  assert.equal(entries[0].id, entry.id);
  await stop();
  await start();
  entries = (await (await fetch(`${base}/api/guestbook`)).json()).entries;
  assert.equal(entries[0].id, entry.id, "Notes survive a server restart");
  assert.deepEqual(entries[0].strokes, valid.strokes, "Drawings survive a server restart");
  console.log("PASS: All four pages, validation, drawing persistence, cross-origin protection, size limit, rate limit, and server restart.");
} finally {
  await stop();
  await rm(directory, { recursive: true, force: true });
}
