import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { videosNeeded } from './daily';
import { type Hero, findHero, orderHeroes } from './heroes';
import { type Job, type JobStatus, channelMemory, listJobs } from './jobs';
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

test('daily run fills the week but never piles up unreviewed videos', () => {
  const future = new Date(now + 24 * HOUR).toISOString();
  const past = new Date(now - 24 * HOUR).toISOString();
  const many = (n: number, s: JobStatus, at?: string) => Array.from({ length: n }, () => job(s, at));
  assert.equal(videosNeeded([], now), 2);
  assert.equal(videosNeeded(many(3, 'waiting'), now), 1);
  assert.equal(videosNeeded(many(4, 'waiting'), now), 0);
  assert.equal(videosNeeded(many(6, 'uploaded', future), now), 1);
  assert.equal(videosNeeded(many(7, 'uploaded', future), now), 0);
  assert.equal(videosNeeded([...many(20, 'uploaded', past), ...many(9, 'rejected')], now), 2);
});

test('heroes: fewest videos first, then most played; names are matched loosely', () => {
  const heroes: Hero[] = [
    { id: 1, name: 'Anti-Mage', slug: 'antimage', popularity: 5 },
    { id: 2, name: 'Pudge', slug: 'pudge', popularity: 9 },
    { id: 3, name: 'Shadow Fiend', slug: 'nevermore', popularity: 7 },
    { id: 4, name: 'Shadow Shaman', slug: 'shadow_shaman', popularity: 6 },
  ];
  const used = [{ heroId: 2, hero: 'Pudge', slug: 'pudge', createdAt: '' }];
  assert.deepEqual(orderHeroes(heroes, used).map((h) => h.id), [3, 4, 1, 2]);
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
