import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { put, get, head, del } from '@vercel/blob';

assert.ok(process.env.BLOB_READ_WRITE_TOKEN, 'Production Blob storage must be connected');
const auth = { token: process.env.BLOB_READ_WRITE_TOKEN };
const pathname = `guestbook/verification/${randomUUID()}.json`;
let created = false;
try {
  await put(pathname, JSON.stringify({ check: 'portfolio-storage', ok: true }), {
    access: 'private', addRandomSuffix: false, allowOverwrite: false, contentType: 'application/json', ...auth,
  });
  created = true;
  const result = await get(pathname, { access: 'private', ...auth });
  assert.ok(result?.stream, 'Private storage record must be readable');
  assert.deepEqual(await new Response(result.stream).json(), { check: 'portfolio-storage', ok: true });
  await assert.rejects(put(pathname, '{}', { access: 'private', addRandomSuffix: false, allowOverwrite: false, ...auth }));
  assert.ok(await head(pathname, auth));
  console.log('PASS: Production private storage write, read, and duplicate-write protection.');
} finally {
  if (created) {
    await del(pathname, auth);
    console.log('Temporary storage verification record removed; no guestbook note was posted.');
  }
}
