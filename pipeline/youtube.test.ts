import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import type { AddressInfo } from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { parseVisibility } from './publish';
import type { VideoScript } from './types';
import { buildMetadata, fitTags, polishTitle, readRecord, uploadVideo } from './youtube';

const script: VideoScript = {
  title: 'Why <Nothing> Rots #shorts', description: 'Lore.\n#Dota2', tags: ['Dota 2 lore', '#Pudge', 'Dota 2 lore'],
  pinnedComment: 'P?', hookText: 'H', scenes: [],
};
const VIDEO = Buffer.from(Array.from({ length: 5000 }, (_, i) => i % 251));

/** A stand-in for YouTube. It can drop the connection after some bytes, or lose its final reply. */
async function fakeYouTube(fault: 'none' | 'cut' | 'lost-reply' | 'expired') {
  let stored = Buffer.alloc(0);
  let sessions = 0;
  let videos = 0;
  let faulted = false;
  const server = http.createServer(async (req, res) => {
    const chunks: Buffer[] = [];
    for await (const c of req) chunks.push(c as Buffer);
    const body = Buffer.concat(chunks);
    if (req.method === 'POST') {
      sessions++;
      stored = Buffer.alloc(0);
      return res.writeHead(200, { Location: `http://127.0.0.1:${(server.address() as AddressInfo).port}/s` }).end();
    }
    if (fault === 'expired') return res.writeHead(404).end();
    const range = req.headers['content-range'] ?? '';
    if (!range.startsWith('bytes */')) {
      assert.equal(Number(range.match(/bytes (\d+)-/)![1]), stored.length);
      if (fault === 'cut' && !faulted) {
        faulted = true;
        stored = Buffer.concat([stored, body.subarray(0, 2000)]);
        return req.socket.destroy();
      }
      stored = Buffer.concat([stored, body]);
      if (stored.length === VIDEO.length) videos++;
      if (fault === 'lost-reply' && !faulted) {
        faulted = true;
        return req.socket.destroy();
      }
    }
    if (stored.length === VIDEO.length) {
      return res.writeHead(201, { 'Content-Type': 'application/json' }).end('{"id":"abc","status":{"privacyStatus":"private"}}');
    }
    res.writeHead(308, stored.length ? { Range: `bytes=0-${stored.length - 1}` } : {}).end();
  });
  await new Promise<void>((r) => server.listen(0, '127.0.0.1', r));
  return {
    url: `http://127.0.0.1:${(server.address() as AddressInfo).port}/start`,
    state: () => ({ stored, sessions, videos }),
    close: () => (server.close(), server.closeAllConnections()),
  };
}

function videoDir() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'yt-test-'));
  fs.writeFileSync(path.join(dir, 'video.mp4'), VIDEO);
  return dir;
}
const metadata = buildMetadata(script, { privacy: 'private' });

for (const fault of ['none', 'cut', 'lost-reply'] as const) {
  test(`upload creates exactly one intact video (${fault})`, async () => {
    const yt = await fakeYouTube(fault);
    const dir = videoDir();
    try {
      const record = await uploadVideo(dir, metadata, 'token', { uploadUrl: yt.url, retryMs: 1 });
      assert.equal(record.videoId, 'abc');
      assert.ok(yt.state().stored.equals(VIDEO));
      assert.deepEqual([yt.state().sessions, yt.state().videos], [1, 1]);
      assert.equal(readRecord(dir).session, undefined);
      await assert.rejects(uploadVideo(dir, metadata, 'token', { uploadUrl: yt.url }), /Already uploaded/);
    } finally {
      yt.close();
      fs.rmSync(dir, { recursive: true });
    }
  });
}

test('an expired unfinished upload stops instead of risking a second video', async () => {
  const yt = await fakeYouTube('expired');
  const dir = videoDir();
  try {
    const session = { uri: yt.url, size: VIDEO.length, metadata: JSON.stringify(metadata) };
    fs.writeFileSync(path.join(dir, 'youtube.json'), JSON.stringify({ session }));
    await assert.rejects(uploadVideo(dir, metadata, 'token', { uploadUrl: yt.url }), /expired/);
    assert.equal(yt.state().sessions, 0);
  } finally {
    yt.close();
    fs.rmSync(dir, { recursive: true });
  }
});

test('details respect YouTube limits', () => {
  assert.equal(metadata.snippet.title, 'Why Nothing Rots | Dota 2 Lore');
  assert.equal(
    metadata.snippet.description,
    'Lore.\n\nA new Dota 2 hero story every day. Subscribe to hear the next one.\n\n#Dota2'
  );
  assert.equal(polishTitle('The Dota Curse #shorts #dota2'), 'The Dota Curse');
  assert.ok(polishTitle('x'.repeat(95)).length <= 100);
  assert.deepEqual(metadata.snippet.tags, ['Dota 2 lore', 'Pudge']);
  const many = fitTags(Array.from({ length: 60 }, (_, i) => `long tag number ${i}`));
  const counted = many.reduce((n, t) => n + t.length + 2, 0) + many.length - 1;
  assert.ok(counted <= 500 && many.length > 10);
  assert.throws(() => buildMetadata({ ...script, title: 'x'.repeat(101) }, { privacy: 'private' }), /title/);
});

test('uploads are private unless asked, and schedules need a future time with a zone', () => {
  const now = Date.parse('2026-12-22T12:00Z');
  assert.deepEqual(parseVisibility([], now), { privacy: 'private' });
  assert.equal(parseVisibility(['public'], now).privacy, 'public');
  assert.deepEqual(parseVisibility(['at', '2026-12-24T21:30+05:00'], now), {
    privacy: 'private', publishAt: '2026-12-24T16:30:00.000Z',
  });
  assert.throws(() => parseVisibility(['at', '2026-12-24T16:30'], now), /zone/);
  assert.throws(() => parseVisibility(['at', '2026-12-22T11:00Z'], now), /10 minutes/);
  assert.throws(() => parseVisibility(['pubilc'], now), /Usage/);
});
