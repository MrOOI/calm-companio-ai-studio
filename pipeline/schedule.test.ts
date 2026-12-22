import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { videosNeeded } from './daily';
import { type Hero, findHero, orderHeroes } from './heroes';
import { type Job, type JobStatus, channelMemory, isTemporary, listJobs } from './jobs';
import { nextSlot } from './review';

const HOUR = 3600_000;
const now = Date.parse('2026-12-22T12:00Z');
const job = (status: JobStatus, publishAt?: string): Job => ({
  dir: '', name: '', status, record: { publishAt }, topic: { heroId: 1, hero: 'X', slug: 'x', createdAt: '' },
});

test('slots fill one per day, skip taken days and never fall in the next hour', () => {
  assert.equal(nextSlot([], now), '2026-12-22T16:30:00.000Z');
  assert.equal(nextSlot([], Date.parse('2026-12-22T15:45Z')), '2026-12-23T16:30:00.000Z');
  assert.equal(nextSlot(['2026-12-22T16:30:00Z', '2026-12-23T16:30:00Z'], now), '2026-12-24T16:30:00.000Z');
  assert.equal(nextSlot(['2026-12-22T16:30:00Z', '2026-12-24T16:30:00Z'], now), '2026-12-23T16:30:00.000Z');
});

test('used-up allowances pause a video; real faults count against it', () => {
  for (const m of [
    'Image generation failed. 429: {"errors":[{"code":4006,"message":"you have used up your daily free allocation of 10,000 neurons"}]}',
    "Claude failed (exit 1): You've hit your session limit",
    'Claude failed (exit 1): Not logged in · Please run /login',
    'ElevenLabs returned 401: {"detail":{"status":"quota_exceeded"}}',
  ]) assert.ok(isTemporary(m), m);
  for (const m of ['No script passed the checks after 4 attempts. Run again.', 'ffmpeg failed: Invalid data', 'Image generation failed. 400: bad prompt']) {
    assert.ok(!isTemporary(m), m);
  }
});

test('daily run fills the plan but never piles up unreviewed videos', () => {
  const future = new Date(now + 24 * HOUR).toISOString();
  const past = new Date(now - 24 * HOUR).toISOString();
  const many = (n: number, s: JobStatus, at?: string) => Array.from({ length: n }, () => job(s, at));
  assert.equal(videosNeeded([], now), 3);
  assert.equal(videosNeeded(many(7, 'waiting'), now), 1);
  assert.equal(videosNeeded(many(8, 'waiting'), now), 0);
  assert.equal(videosNeeded(many(9, 'uploaded', future), now), 1);
  assert.equal(videosNeeded(many(10, 'uploaded', future), now), 0);
  assert.equal(videosNeeded([...many(20, 'uploaded', past), ...many(9, 'rejected')], now), 3);
});

test('heroes: one video each, most played first, rejected ones last; names are matched loosely', () => {
  const heroes: Hero[] = [
    { id: 1, name: 'Anti-Mage', slug: 'antimage', popularity: 5 },
    { id: 2, name: 'Pudge', slug: 'pudge', popularity: 9 },
    { id: 3, name: 'Shadow Fiend', slug: 'nevermore', popularity: 7 },
    { id: 4, name: 'Shadow Shaman', slug: 'shadow_shaman', popularity: 6 },
  ];
  const topic = (heroId: number) => ({ heroId, hero: '', slug: '', createdAt: '' });
  // Pudge was on the channel before the tool existed.
  assert.deepEqual(orderHeroes(heroes, []).map((h) => h.id), [3, 4, 1]);
  assert.deepEqual(orderHeroes(heroes, [topic(4)], [topic(3)]).map((h) => h.id), [1, 3]);
  assert.equal(findHero(heroes, 'antimage').id, 1);
  assert.equal(findHero(heroes, 'shadow fiend').id, 3);
  assert.throws(() => findHero(heroes, 'shadow'), /Which one/);
  assert.throws(() => findHero(heroes, 'mario'), /No Dota 2 hero/);
});

test('video status and channel memory come from the files on disk', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'jobs-test-'));
  try {
    const add = (name: string, files: Record<string, unknown>) => {
      fs.mkdirSync(path.join(root, name));
      const topic = { heroId: 1, hero: name, slug: name, createdAt: name };
      for (const [f, data] of Object.entries({ 'topic.json': topic, ...files })) {
        fs.writeFileSync(path.join(root, name, f), JSON.stringify(data));
      }
    };
    const script = { scenes: [{ narration: 'A hook.' }] };
    add('a', {});
    add('b', { 'error.json': { count: 3 } });
    add('c', { 'report.json': {}, 'script.json': script });
    add('d', { 'report.json': {}, 'rejected.json': { reason: 'too slow' } });
    add('e', { 'report.json': {}, 'youtube.json': { byHand: true } });
    for (let i = 0; i < 8; i++) add(`f${i}`, { 'report.json': {}, 'script.json': script, 'youtube.json': { videoId: `v${i}` } });
    const jobs = listJobs(root);
    assert.deepEqual(jobs.slice(0, 5).map((j) => j.status), ['unfinished', 'failed', 'waiting', 'rejected', 'uploaded']);

    const stats = (ageHours: number) =>
      Object.fromEntries(Array.from({ length: 8 }, (_, i) => [`v${i}`, { views: i * 100, likes: 0, publishedAt: new Date(now - ageHours * HOUR).toISOString() }]));
    const memory = channelMemory(jobs, stats(72), now);
    assert.deepEqual(memory.rejections, ['too slow']);
    assert.equal(memory.results.length, 8);
    assert.match(memory.results[0], /^700 views: f7/);
    assert.equal(channelMemory(jobs, stats(10), now).results.length, 0);
  } finally {
    fs.rmSync(root, { recursive: true });
  }
});
