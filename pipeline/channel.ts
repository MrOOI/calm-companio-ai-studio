import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import readline from 'node:readline/promises';
import { CHANNEL_PLAN } from './channel-plan';
import { ROOT, VIDEOS_DIR } from './config';
import { MANAGE_SCOPE, connect } from './youtube';

const API = 'https://www.googleapis.com/youtube/v3';
const GAMING = '20';
const BANNER_STATE = path.join(VIDEOS_DIR, 'channel-banner.json');

type Localizations = Record<string, { title: string; description: string }>;
export interface Current {
  channel: { id: string; brandingSettings: { channel: Record<string, unknown> }; localizations?: Localizations };
  playlists: Array<{ id: string; snippet: { title: string; description: string; defaultLanguage?: string }; status: { privacyStatus: string } }>;
  videos: Array<{
    id: string;
    snippet: { title: string; description: string; categoryId: string; tags?: string[]; defaultLanguage?: string; defaultAudioLanguage?: string };
  }>;
}
export interface Change {
  label: string;
  lines: Array<{ field: string; before: string; after: string }>;
  request: { resource: string; part: string; body: Record<string, unknown> };
}

const toKeywords = (words: string[]) => words.map((w) => (w.includes(' ') ? `"${w}"` : w)).join(' ');

/** Compares the live channel with the plan. YouTube erases fields an update omits, so every body starts from the live values. */
export function buildChanges(current: Current, plan: typeof CHANNEL_PLAN): Change[] {
  const changes: Change[] = [];
  const add = (label: string, fields: Array<[string, unknown, unknown]>, request: Change['request']) => {
    const lines = fields
      .filter(([, before, after]) => String(before ?? '').trim() !== String(after ?? '').trim())
      .map(([field, before, after]) => ({ field, before: String(before ?? ''), after: String(after ?? '') }));
    if (lines.length) changes.push({ label, lines, request });
  };

  const { channel } = current;
  const live = channel.brandingSettings.channel;
  const keywords = toKeywords(plan.keywords);
  add(
    'Channel',
    [['Description', live.description, plan.description], ['Keywords', live.keywords, keywords]],
    {
      resource: 'channels',
      part: 'brandingSettings',
      body: { id: channel.id, brandingSettings: { channel: { ...live, description: plan.description, keywords } } },
    }
  );
  const localized = Object.fromEntries(
    Object.entries(channel.localizations ?? {}).map(([lang, text]) => {
      const description = /^en/i.test(lang) ? plan.description : /^ru/i.test(lang) ? plan.descriptionRu : text.description;
      return [lang, { ...text, description }];
    })
  );
  add(
    'Channel translations',
    Object.entries(localized).map(([lang, text]) => [`Description (${lang})`, channel.localizations![lang].description, text.description]),
    { resource: 'channels', part: 'localizations', body: { id: channel.id, localizations: localized } }
  );

  for (const playlist of current.playlists) {
    const wanted = plan.playlists[playlist.id];
    if (!wanted) continue;
    const { title, description, defaultLanguage } = playlist.snippet;
    const next = {
      title: wanted.title ?? title,
      description: wanted.description ?? description,
      ...(defaultLanguage ? { defaultLanguage } : {}),
    };
    const privacyStatus = wanted.privacy ?? playlist.status.privacyStatus;
    add(
      `Playlist "${title}"`,
      [['Title', title, next.title], ['Description', description, next.description], ['Visibility', playlist.status.privacyStatus, privacyStatus]],
      { resource: 'playlists', part: 'snippet,status', body: { id: playlist.id, snippet: next, status: { privacyStatus } } }
    );
  }

  for (const video of current.videos) {
    const wanted = plan.videos[video.id];
    if (!wanted) continue;
    const s = video.snippet;
    const next = {
      title: wanted.title ?? s.title,
      description: (wanted.fix ?? []).reduce((text, [from, to]) => (text.includes(to) ? text : text.replace(from, () => to)), s.description),
      tags: wanted.tags,
      categoryId: GAMING,
      defaultLanguage: s.defaultLanguage ?? 'en',
      defaultAudioLanguage: s.defaultAudioLanguage ?? 'en',
    };
    add(
      `Video "${s.title}"`,
      [
        ['Title', s.title, next.title],
        ['Description', s.description, next.description],
        ['Category', s.categoryId === '22' ? 'People & Blogs' : s.categoryId === GAMING ? 'Gaming' : s.categoryId, 'Gaming'],
        // YouTube may return tags in another order.
        ['Tags', [...(s.tags ?? [])].sort().join(', '), [...next.tags].sort().join(', ')],
      ],
      { resource: 'videos', part: 'snippet', body: { id: video.id, snippet: next } }
    );
  }
  return changes;
}

async function call<T>(token: string, url: string, init: RequestInit = {}): Promise<T> {
  const res = await fetch(url, {
    ...init,
    headers: { Authorization: `Bearer ${token}`, ...init.headers },
    signal: AbortSignal.timeout(60_000),
  });
  if (!res.ok) throw new Error(`YouTube returned ${res.status}: ${(await res.text()).slice(0, 400)}`);
  return (await res.json()) as T;
}

async function fetchCurrent(token: string): Promise<Current> {
  const ids = Object.keys(CHANNEL_PLAN.videos).join(',');
  const [channels, playlists, videos] = await Promise.all([
    call<{ items: Current['channel'][] }>(token, `${API}/channels?part=brandingSettings,localizations&mine=true`),
    call<{ items: Current['playlists'] }>(token, `${API}/playlists?part=snippet,status&mine=true&maxResults=50`),
    call<{ items: Current['videos'] }>(token, `${API}/videos?part=snippet&id=${ids}`),
  ]);
  return { channel: channels.items[0], playlists: playlists.items, videos: videos.items };
}

/** Descriptions with a small fix show only the changed lines. */
function show({ field, before, after }: Change['lines'][number]) {
  const [old, now] = [before.split('\n'), after.split('\n')];
  const small = old.length === now.length && old.filter((l, i) => l !== now[i]).length <= 2;
  const pairs = small ? old.flatMap((l, i) => (l === now[i] ? [] : [[l, now[i]]])) : [[before, after]];
  for (const [a, b] of pairs) {
    console.log(`  ${field}\n    - ${(a || '(empty)').replace(/\n/g, '\n      ')}\n    + ${b.replace(/\n/g, '\n      ')}`);
  }
}

async function main() {
  const { accessToken, channel, scopes } = await connect();
  const current = await fetchCurrent(accessToken);
  if (current.channel.id !== channel.id) throw new Error('The sign-in belongs to another channel. Run: npm run youtube login');
  const changes = buildChanges(current, CHANNEL_PLAN);

  const banner = fs.readFileSync(path.join(ROOT, CHANNEL_PLAN.banner));
  const bannerHash = crypto.createHash('sha256').update(banner).digest('hex');
  const newBanner = !fs.existsSync(BANNER_STATE) || JSON.parse(fs.readFileSync(BANNER_STATE, 'utf8')).hash !== bannerHash;
  if (!changes.length && !newBanner) return console.log(`${channel.title} already matches the plan.`);

  console.log(`Changes for ${channel.title}   (- now, + new)`);
  for (const change of changes) {
    console.log(`\n${change.label}`);
    change.lines.forEach(show);
  }
  if (newBanner) console.log(`\nBanner\n    + ${CHANNEL_PLAN.banner}`);

  if (!scopes.includes(MANAGE_SCOPE)) {
    return console.log('\nNothing was changed. To apply this, allow the tool to manage the channel: npm run youtube login\nThen run: npm run channel');
  }
  if (!process.stdin.isTTY) return console.log('\nNothing was changed. Run this yourself in a terminal to approve it.');
  const prompt = readline.createInterface({ input: process.stdin, output: process.stdout });
  const answer = await prompt.question('\nApply all of this to the live channel? Type yes: ');
  prompt.close();
  if (answer.trim().toLowerCase() !== 'yes') return console.log('Nothing was changed.');

  const backup = path.join(VIDEOS_DIR, `channel-backup-${new Date().toISOString().replace(/[:.]/g, '-')}.json`);
  fs.mkdirSync(VIDEOS_DIR, { recursive: true });
  fs.writeFileSync(backup, JSON.stringify(current, null, 2));
  console.log(`\nOld settings saved in ${backup}`);

  let failed = 0;
  const attempt = async (label: string, work: () => Promise<unknown>) => {
    try {
      await work();
      console.log(`✓ ${label}`);
    } catch (err) {
      failed++;
      console.log(`✗ ${label}: ${err instanceof Error ? err.message : err}`);
    }
  };
  for (const { label, request } of changes) {
    await attempt(label, () =>
      call(accessToken, `${API}/${request.resource}?part=${request.part}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(request.body),
      })
    );
  }
  if (newBanner) {
    await attempt('Banner', async () => {
      await call(accessToken, 'https://www.googleapis.com/upload/youtube/v3/channelBanners/insert?uploadType=media', {
        method: 'POST',
        headers: { 'Content-Type': 'image/jpeg' },
        body: new Uint8Array(banner),
      });
      fs.writeFileSync(BANNER_STATE, JSON.stringify({ hash: bannerHash }));
    });
  }

  const left = buildChanges(await fetchCurrent(accessToken), CHANNEL_PLAN);
  if (failed || left.length) {
    process.exitCode = 1;
    console.log(`\nNot everything is confirmed yet: ${left.map((c) => c.label).join(', ') || 'see above'}. YouTube can be slow to update; run npm run channel again in a few minutes.`);
  } else {
    console.log('\nDone. YouTube confirms the new texts.');
  }
}

if (/channel\.ts$/.test(process.argv[1] ?? '')) {
  main().catch((err) => {
    console.error(`\n${err instanceof Error ? err.message : err}`);
    process.exitCode = 1;
  });
}
