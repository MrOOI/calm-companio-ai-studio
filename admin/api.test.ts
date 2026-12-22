import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import type { AddressInfo } from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { closeGaps } from '../pipeline/review';
import { changeVisibility } from '../pipeline/youtube';
import { createApi, type Live } from './api';
import { Runner } from './runner';

const DAY = 86400_000;
const slotIn = (days: number) => `${new Date(Date.now() + days * DAY).toISOString().slice(0, 10)}T16:30:00.000Z`;
const script = { title: 'T', description: 'D', tags: ['a'], pinnedComment: 'P?', hookText: 'H', scenes: [{ narration: 'N', image: 'I', showsHero: false }] };

/** A panel on temporary files and a pretend YouTube that only writes down what it was asked. */
async function panel(work: (p: { root: string; calls: string[]; send: (url: string, body?: unknown, headers?: Record<string, string>) => Promise<{ status: number; body: any }> }) => Promise<void>) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'panel-test-'));
  const add = (name: string, files: Record<string, unknown>) => {
    fs.mkdirSync(path.join(root, name));
    const topic = { heroId: 1, hero: name.toUpperCase(), slug: name, createdAt: name };
    for (const [f, data] of Object.entries({ 'topic.json': topic, 'script.json': script, 'report.json': { problems: [] }, ...files })) {
      fs.writeFileSync(path.join(root, name, f), JSON.stringify(data));
    }
  };
  add('waiting', {});
  add('one', { 'youtube.json': { videoId: 'v1', publishAt: slotIn(2) } });
  add('two', { 'youtube.json': { videoId: 'v2', publishAt: slotIn(3) } });
  const calls: string[] = [];
  const save = (dir: string, data: unknown) => fs.writeFileSync(path.join(dir, 'youtube.json'), JSON.stringify(data));
  const youtube = {
    connect: async () => ({ accessToken: 't', channel: { id: 'c', title: 'C' }, scopes: [] }),
    uploadVideo: async (dir: string, m: { status: { privacyStatus: string; publishAt?: string } }) => {
      await new Promise((r) => setTimeout(r, 30));
      calls.push(`upload ${path.basename(dir)} ${m.status.privacyStatus} ${m.status.publishAt ?? ''}`.trim());
      save(dir, { videoId: 'new', publishAt: m.status.publishAt });
      return {};
    },
    changeVisibility: async (dir: string, v: { privacy: string; publishAt?: string }) => {
      calls.push(`change ${path.basename(dir)} ${v.privacy} ${v.publishAt ?? ''}`.trim());
      save(dir, { videoId: 'x', publishAt: v.publishAt });
      return {};
    },
    deleteFromYouTube: async (dir: string) => {
      calls.push(`delete ${path.basename(dir)}`);
      fs.rmSync(path.join(dir, 'youtube.json'));
    },
    fetchOverview: async () => ({ title: 'C', handle: '', subscribers: 1, views: 1, videos: [] }),
    fetchAnalytics: async () => { throw new Error('insufficient scope'); },
  } as unknown as Live;
  const server = http.createServer();
  await new Promise<void>((r) => server.listen(0, '127.0.0.1', r));
  const { port } = server.address() as AddressInfo;
  server.on('request', createApi({ root, port, youtube, runner: new Runner() }));
  const send = (url: string, body?: unknown, headers: Record<string, string> = {}) =>
    new Promise<{ status: number; body: any }>((resolve, reject) => {
      const req = http.request({ port, host: '127.0.0.1', path: url, method: body === undefined ? 'GET' : 'POST',
        headers: { host: `localhost:${port}`, 'content-type': 'application/json', 'x-panel': '1', ...headers } }, (res) => {
        let text = '';
        res.on('data', (d) => (text += d)).on('end', () => resolve({ status: res.statusCode!, body: text.startsWith('{') || text.startsWith('[') ? JSON.parse(text) : text }));
      });
      req.on('error', reject);
      req.end(body === undefined ? undefined : JSON.stringify(body));
    });
  try {
    await work({ root, calls, send });
  } finally {
    server.closeAllConnections();
    await new Promise((r) => server.close(r));
    fs.rmSync(root, { recursive: true });
  }
}

test('other websites and other addresses cannot use the panel', () =>
  panel(async ({ calls, send }) => {
    const target = '/api/jobs/one/publish';
    assert.equal((await send(target, {}, { host: 'evil.example' })).status, 403);
    assert.equal((await send(target, {}, { origin: 'https://evil.example' })).status, 403);
    assert.equal((await send(target, {}, { 'x-panel': '' })).status, 403);
    assert.equal((await send('/api/state', undefined, { host: 'evil.example' })).status, 403);
    assert.deepEqual(calls, []);
  }));

test('only video files are served', () =>
  panel(async ({ send }) => {
    for (const url of ['/media/one/script.json', '/media/one/youtube.json', '/media/one/..%2F..%2F.env', '/media/..%2Fone/video.mp4']) {
      assert.equal((await send(url)).status, 404, url);
    }
  }));

test('approval uses the day that was shown, once', () =>
  panel(async ({ calls, send }) => {
    const { nextSlot } = (await send('/api/state')).body;
    assert.equal((await send('/api/jobs/waiting/approve', { when: slotIn(9) })).status, 409);
    assert.equal((await send('/api/jobs/waiting/approve', {})).status, 409);
    const both = await Promise.all([1, 2].map(() => send('/api/jobs/waiting/approve', { when: nextSlot })));
    assert.deepEqual(both.map((r) => r.status).sort(), [200, 409]);
    assert.deepEqual(calls, [`upload waiting private ${nextSlot}`]);
  }));

test('moving to a taken day swaps the two videos', () =>
  panel(async ({ calls, send }) => {
    assert.equal((await send('/api/jobs/one/move', { day: '2020-01-01' })).status, 400);
    const { body } = await send('/api/jobs/one/move', { day: slotIn(3).slice(0, 10) });
    assert.equal(body.swappedWith, 'TWO');
    assert.deepEqual(calls, [`change one private ${slotIn(3)}`, `change two private ${slotIn(2)}`]);
  }));

test('deleting needs the hero name, and the video cannot be reviewed again by accident', () =>
  panel(async ({ calls, send }) => {
    assert.equal((await send('/api/jobs/one/delete', { confirm: 'x' })).status, 400);
    assert.equal((await send('/api/jobs/one/delete', { confirm: 'ONE' })).status, 200);
    assert.deepEqual(calls, ['delete one']);
    const { jobs } = (await send('/api/state')).body;
    assert.equal(jobs.find((j: { name: string }) => j.name === 'one').status, 'rejected');
  }));

test('texts are checked before they are saved', () =>
  panel(async ({ root, send }) => {
    const good = { title: 'New', description: 'D', pinnedComment: 'P', tags: ['x'] };
    assert.equal((await send('/api/jobs/waiting/text', { ...good, title: 'x'.repeat(101) })).status, 400);
    assert.equal((await send('/api/jobs/one/text', good)).status, 409);
    assert.equal((await send('/api/jobs/waiting/text', good)).status, 200);
    const saved = JSON.parse(fs.readFileSync(path.join(root, 'waiting', 'script.json'), 'utf8'));
    assert.equal(saved.title, 'New');
    assert.equal(saved.scenes.length, 1);
  }));

test('closing gaps only moves videos forward, one a day', () => {
  const now = Date.parse('2026-12-22T12:00Z');
  const at = (d: number) => `2026-12-${d}T16:30:00.000Z`;
  assert.deepEqual(closeGaps([{ name: 'b', publishAt: at(26) }, { name: 'a', publishAt: at(23) }], now), [
    { name: 'a', publishAt: at(22) }, { name: 'b', publishAt: at(23) },
  ]);
  assert.deepEqual(closeGaps([{ name: 'a', publishAt: at(22) }, { name: 'b', publishAt: at(23) }], now), []);
});

test('changing the publish time keeps the other settings, and a public video is left alone', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'visibility-'));
  fs.writeFileSync(path.join(dir, 'youtube.json'), JSON.stringify({ videoId: 'v', uploadedAt: 'u' }));
  let status: Record<string, unknown> = { privacyStatus: 'private', license: 'youtube', embeddable: true, publicStatsViewable: true, selfDeclaredMadeForKids: false };
  const server = http.createServer(async (req, res) => {
    let body = '';
    for await (const c of req) body += c;
    if (req.method === 'PUT') status = JSON.parse(body).status;
    res.end(JSON.stringify(req.method === 'PUT' ? { id: 'v', status } : { items: [{ status }] }));
  });
  await new Promise<void>((r) => server.listen(0, '127.0.0.1', r));
  const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}/`;
  try {
    const record = await changeVisibility(dir, { privacy: 'private', publishAt: slotIn(5) }, 't', base);
    assert.equal(record.publishAt, slotIn(5));
    assert.equal(record.uploadedAt, 'u');
    assert.equal(status.license, 'youtube');
    assert.equal(status.selfDeclaredMadeForKids, false);
    await changeVisibility(dir, { privacy: 'public' }, 't', base);
    assert.equal(status.publishAt, undefined);
    await assert.rejects(changeVisibility(dir, { privacy: 'private' }, 't', base), /already public/);
  } finally {
    server.closeAllConnections();
    server.close();
    fs.rmSync(dir, { recursive: true });
  }
});

test('one job runs at a time, its output is kept, and it can be stopped', async () => {
  const runner = new Runner();
  const finished = async () => { while (runner.busy) await new Promise((r) => setTimeout(r, 50)); };
  runner.start('Help', 'publish.ts', ['help']);
  assert.throws(() => runner.start('Second', 'publish.ts', ['help']), /Still working on: Help/);
  await finished();
  assert.equal(runner.state?.ok, true);
  assert.ok(runner.state?.log.some((l) => l.includes('npm run youtube login')));
  runner.start('Stopped', 'publish.ts', ['help']);
  runner.stop();
  await finished();
  assert.equal(runner.state?.ok, false);
  assert.match(runner.state!.log.at(-1)!, /Stopped/);
});
