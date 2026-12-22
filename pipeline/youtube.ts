import { spawn } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import type { AddressInfo } from 'node:net';
import path from 'node:path';
import { ROOT, requireEnv } from './config';
import type { VideoScript } from './types';

/** Covered by the ".env*" rule in .gitignore. */
export const TOKEN_FILE = path.join(ROOT, '.env.youtube-token.json');
const TOKEN_URL = 'https://oauth2.googleapis.com/token';
const UPLOAD_URL = 'https://www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable&part=snippet,status';
/** Covers uploading, reading results and changing channel settings. */
export const MANAGE_SCOPE = 'https://www.googleapis.com/auth/youtube';
/** Watch time and retention. Useful, but everything else works without it. */
const ANALYTICS_SCOPE = 'https://www.googleapis.com/auth/yt-analytics.readonly';
const SCOPES = [MANAGE_SCOPE, ANALYTICS_SCOPE];

export interface Channel { id: string; title: string }
interface SavedLogin { refreshToken: string; channel: Channel }

export type Visibility = { privacy: 'private' | 'unlisted' | 'public'; publishAt?: string };

// ---------- Sign-in ----------

async function requestToken(params: Record<string, string>) {
  const res = await fetch(TOKEN_URL, {
    method: 'POST',
    body: new URLSearchParams({
      client_id: requireEnv('YOUTUBE_CLIENT_ID'),
      client_secret: requireEnv('YOUTUBE_CLIENT_SECRET'),
      ...params,
    }),
    signal: AbortSignal.timeout(30_000),
  });
  const data = (await res.json()) as {
    access_token?: string; refresh_token?: string; scope?: string; error?: string; error_description?: string;
  };
  if (data.error === 'invalid_grant') {
    throw new Error('The YouTube sign-in has expired. Run: npm run youtube login');
  }
  if (!res.ok || !data.access_token) throw new Error(`Google sign-in failed: ${data.error_description ?? data.error ?? res.status}`);
  return { ...data, access_token: data.access_token };
}

async function fetchChannel(accessToken: string): Promise<Channel> {
  const res = await fetch('https://www.googleapis.com/youtube/v3/channels?part=snippet&mine=true', {
    headers: { Authorization: `Bearer ${accessToken}` },
    signal: AbortSignal.timeout(30_000),
  });
  if (!res.ok) throw new Error(`YouTube returned ${res.status}: ${(await res.text()).slice(0, 400)}`);
  const channel = ((await res.json()) as { items?: Array<{ id: string; snippet: { title: string } }> }).items?.[0];
  if (!channel) throw new Error('This Google account has no YouTube channel. Sign in again and pick the right one.');
  return { id: channel.id, title: channel.snippet.title };
}

export async function login(): Promise<Channel> {
  const clientId = requireEnv('YOUTUBE_CLIENT_ID');
  requireEnv('YOUTUBE_CLIENT_SECRET');
  const state = crypto.randomBytes(16).toString('hex');
  const verifier = crypto.randomBytes(48).toString('base64url');
  const server = http.createServer();
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const redirectUri = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;

  const url = `https://accounts.google.com/o/oauth2/v2/auth?${new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirectUri,
    response_type: 'code',
    scope: SCOPES.join(' '),
    access_type: 'offline',
    prompt: 'consent select_account',
    state,
    code_challenge: crypto.createHash('sha256').update(verifier).digest('base64url'),
    code_challenge_method: 'S256',
  })}`;

  let timer: NodeJS.Timeout | undefined;
  try {
    const code = await new Promise<string>((resolve, reject) => {
      timer = setTimeout(() => reject(new Error('Sign-in timed out after 5 minutes.')), 5 * 60_000);
      server.on('request', (req, res) => {
        const query = new URL(req.url ?? '/', redirectUri).searchParams;
        if (query.get('state') !== state) {
          res.writeHead(404).end();
          return;
        }
        const received = query.get('code');
        res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end(received ? 'Signed in. You can close this tab.' : 'Sign-in was cancelled. You can close this tab.');
        if (received) resolve(received);
        else reject(new Error(`Sign-in was cancelled (${query.get('error')}).`));
      });
      console.log(`Opening your browser. If nothing opens, use this link:\n\n${url}\n`);
      const [command, args] =
        process.platform === 'win32' ? ['rundll32', ['url.dll,FileProtocolHandler', url]]
        : process.platform === 'darwin' ? ['open', [url]]
        : ['xdg-open', [url]];
      spawn(command as string, args as string[], { stdio: 'ignore' }).on('error', () => {});
    });
    const token = await requestToken({
      grant_type: 'authorization_code', code, code_verifier: verifier, redirect_uri: redirectUri,
    });
    const granted = (token.scope ?? '').split(' ');
    if (!token.refresh_token || !granted.includes(MANAGE_SCOPE)) {
      throw new Error('The YouTube permission was not allowed. Sign in again and allow it.');
    }
    const channel = await fetchChannel(token.access_token);
    const saved: SavedLogin = { refreshToken: token.refresh_token, channel };
    fs.writeFileSync(TOKEN_FILE, JSON.stringify(saved, null, 2), { mode: 0o600 });
    return channel;
  } finally {
    clearTimeout(timer);
    server.close();
    server.closeAllConnections();
  }
}

export async function connect(): Promise<{ accessToken: string; channel: Channel; scopes: string[] }> {
  if (!fs.existsSync(TOKEN_FILE)) throw new Error('Not signed in to YouTube yet. Run: npm run youtube login');
  const saved = JSON.parse(fs.readFileSync(TOKEN_FILE, 'utf8')) as SavedLogin;
  const token = await requestToken({ grant_type: 'refresh_token', refresh_token: saved.refreshToken });
  return { accessToken: token.access_token, channel: saved.channel, scopes: (token.scope ?? '').split(' ') };
}

// ---------- Video details ----------

const plain = (text: string) => text.replace(/[<>]/g, '').trim();

/** YouTube counts separators, plus two quote marks around tags that contain spaces; the limit is 500. */
export function fitTags(tags: string[]): string[] {
  const kept: string[] = [];
  let length = 0;
  for (const tag of new Set(tags.map((t) => plain(t).replace(/^#/, '').replace(/[,"]/g, '')))) {
    const cost = tag.length + (/\s/.test(tag) ? 2 : 0) + (kept.length ? 1 : 0);
    if (tag.length < 2 || tag.length > 100 || length + cost > 500) continue;
    kept.push(tag);
    length += cost;
  }
  return kept;
}

const TITLE_SUFFIX = ' | Dota 2 Lore';

/** YouTube recognises Shorts by shape, so "#shorts" only wastes title space; "Dota 2 Lore" is what people search. */
export function polishTitle(raw: string): string {
  const title = plain(raw).replace(/\s*#\w+/g, '').trim();
  return /dota/i.test(title) || title.length + TITLE_SUFFIX.length > 100 ? title : title + TITLE_SUFFIX;
}

function polishDescription(raw: string): string {
  const lines = plain(raw).split('\n');
  const isTagLine = (l: string) => /^\s*#\w+(\s+#\w+)*\s*$/.test(l);
  const story = lines.filter((l) => !isTagLine(l)).join('\n').trim();
  const hashtags = lines.filter(isTagLine).join(' ').trim();
  return [story, 'A new Dota 2 hero story every day. Subscribe to hear the next one.', hashtags].filter(Boolean).join('\n\n').slice(0, 5000);
}

export function buildMetadata(script: VideoScript, visibility: Visibility) {
  const title = polishTitle(script.title);
  if (!title || title.length > 100) throw new Error('The title must have 1-100 characters. Edit script.json.');
  return {
    snippet: {
      title,
      description: polishDescription(script.description),
      tags: fitTags(script.tags),
      categoryId: '20', // Gaming
      defaultLanguage: 'en',
      defaultAudioLanguage: 'en',
    },
    status: {
      privacyStatus: visibility.privacy,
      ...(visibility.publishAt ? { publishAt: visibility.publishAt } : {}),
      selfDeclaredMadeForKids: false,
    },
  };
}

// ---------- Upload ----------

export interface UploadRecord {
  videoId?: string;
  privacy?: string;
  publishAt?: string;
  uploadedAt?: string;
  /** The owner uploaded it in YouTube Studio, so the id is unknown. */
  byHand?: boolean;
  /** Present while an upload is unfinished. */
  session?: { uri: string; size: number; metadata: string };
}

interface UploadedVideo { id: string; status?: { privacyStatus?: string; publishAt?: string } }

export const recordFile = (dir: string) => path.join(dir, 'youtube.json');

export function readRecord(dir: string): UploadRecord {
  return fs.existsSync(recordFile(dir)) ? (JSON.parse(fs.readFileSync(recordFile(dir), 'utf8')) as UploadRecord) : {};
}

export const isUploaded = (record: UploadRecord) => Boolean(record.videoId || record.byHand);

const saveRecord = (dir: string, record: UploadRecord) =>
  fs.writeFileSync(recordFile(dir), JSON.stringify(record, null, 2));

export const markUploadedByHand = (dir: string) => saveRecord(dir, { byHand: true, uploadedAt: new Date().toISOString() });

export async function fetchStats(accessToken: string, ids: string[]) {
  const stats: Record<string, { views: number; likes: number; publishedAt: string }> = {};
  for (let i = 0; i < ids.length; i += 50) {
    const res = await fetch(
      `https://www.googleapis.com/youtube/v3/videos?part=snippet,statistics&id=${ids.slice(i, i + 50).join(',')}`,
      { headers: { Authorization: `Bearer ${accessToken}` }, signal: AbortSignal.timeout(30_000) }
    );
    if (!res.ok) throw new Error(`YouTube returned ${res.status}`);
    const data = (await res.json()) as {
      items?: Array<{ id: string; snippet: { publishedAt: string }; statistics?: { viewCount?: string; likeCount?: string } }>;
    };
    for (const v of data.items ?? []) {
      stats[v.id] = {
        views: Number(v.statistics?.viewCount ?? 0),
        likes: Number(v.statistics?.likeCount ?? 0),
        publishedAt: v.snippet.publishedAt,
      };
    }
  }
  return stats;
}

const VIDEOS_URL = 'https://www.googleapis.com/youtube/v3/videos';

/** Changes when or whether an uploaded video is public, keeps its other settings, and updates the record. */
export async function changeVisibility(dir: string, visibility: Visibility, accessToken: string, base = VIDEOS_URL): Promise<UploadRecord> {
  const record = readRecord(dir);
  if (!record.videoId) throw new Error('This video is not on YouTube.');
  const headers = { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json' };
  const read = await fetch(`${base}?part=status&id=${record.videoId}`, { headers, signal: AbortSignal.timeout(30_000) });
  if (!read.ok) throw new Error(`YouTube returned ${read.status}: ${(await read.text()).slice(0, 300)}`);
  const live = ((await read.json()) as { items?: Array<{ status: Record<string, unknown> }> }).items?.[0]?.status;
  if (!live) throw new Error('YouTube no longer has this video.');
  if (live.privacyStatus === 'public') throw new Error('This video is already public.');
  // An update erases every setting it leaves out.
  const { license, embeddable, publicStatsViewable, selfDeclaredMadeForKids } = live;
  const res = await fetch(`${base}?part=status`, {
    method: 'PUT',
    headers,
    body: JSON.stringify({
      id: record.videoId,
      status: {
        license, embeddable, publicStatsViewable, selfDeclaredMadeForKids,
        privacyStatus: visibility.privacy,
        ...(visibility.publishAt ? { publishAt: visibility.publishAt } : {}),
      },
    }),
    signal: AbortSignal.timeout(30_000),
  });
  if (!res.ok) throw new Error(`YouTube refused the change (${res.status}): ${(await res.text()).slice(0, 300)}`);
  const { status } = (await res.json()) as UploadedVideo;
  const next: UploadRecord = { ...record, privacy: status?.privacyStatus, publishAt: status?.publishAt };
  saveRecord(dir, next);
  return next;
}

/** Deletes the video from YouTube for good. The file on this PC stays. */
export async function deleteFromYouTube(dir: string, accessToken: string, base = VIDEOS_URL) {
  const record = readRecord(dir);
  if (!record.videoId) throw new Error('This video is not on YouTube.');
  const res = await fetch(`${base}?id=${record.videoId}`, {
    method: 'DELETE', headers: { Authorization: `Bearer ${accessToken}` }, signal: AbortSignal.timeout(30_000),
  });
  if (!res.ok && res.status !== 404) throw new Error(`YouTube refused to delete it (${res.status}): ${(await res.text()).slice(0, 300)}`);
  fs.renameSync(recordFile(dir), path.join(dir, `youtube.deleted-${record.videoId}.json`));
}

/** Uploads once. An interrupted upload continues in the same session, so it cannot create a second video. */
export async function uploadVideo(
  dir: string,
  metadata: ReturnType<typeof buildMetadata>,
  accessToken: string,
  opts: { uploadUrl?: string; retryMs?: number } = {}
): Promise<UploadRecord> {
  const record = readRecord(dir);
  if (isUploaded(record)) throw new Error(`Already uploaded${record.videoId ? `: https://youtu.be/${record.videoId}` : ' by hand'}.`);
  const file = fs.readFileSync(path.join(dir, 'video.mp4'));
  const auth = { Authorization: `Bearer ${accessToken}` };
  const body = JSON.stringify(metadata);

  const finish = (video: UploadedVideo): UploadRecord => {
    if (!video.id) throw new Error('YouTube accepted the upload but returned no video id. Check YouTube Studio.');
    const done: UploadRecord = {
      videoId: video.id,
      privacy: video.status?.privacyStatus,
      publishAt: video.status?.publishAt,
      uploadedAt: new Date().toISOString(),
    };
    saveRecord(dir, done);
    return done;
  };

  /** Asks how much arrived: the finished video, or the next byte to send. */
  const checkSession = async (uri: string, size: number): Promise<UploadedVideo | number> => {
    const res = await fetch(uri, {
      method: 'PUT',
      headers: { ...auth, 'Content-Range': `bytes */${size}` },
      signal: AbortSignal.timeout(60_000),
    });
    if (res.ok) return (await res.json()) as UploadedVideo;
    if (res.status === 308) {
      const last = res.headers.get('range')?.match(/-(\d+)$/)?.[1];
      return last ? Number(last) + 1 : 0;
    }
    if (res.status === 404 || res.status === 410) {
      throw new Error(
        `The unfinished upload has expired. Check in YouTube Studio that the video is not there, then delete ${recordFile(dir)} and upload again.`
      );
    }
    throw new Error(`YouTube returned ${res.status} while checking the upload. Try again later.`);
  };

  let offset = 0;
  let uri = record.session?.uri;
  if (record.session) {
    const state = await checkSession(record.session.uri, record.session.size);
    if (typeof state !== 'number') return finish(state);
    // The video or its settings changed: the unfinished session never became a video, so start fresh.
    if (record.session.size !== file.length || record.session.metadata !== body) uri = undefined;
    else offset = state;
  }

  if (!uri) {
    const res = await fetch(opts.uploadUrl ?? UPLOAD_URL, {
      method: 'POST',
      headers: {
        ...auth,
        'Content-Type': 'application/json; charset=UTF-8',
        'X-Upload-Content-Length': String(file.length),
        'X-Upload-Content-Type': 'video/mp4',
      },
      body,
      signal: AbortSignal.timeout(60_000),
    });
    if (!res.ok) throw new Error(`YouTube refused the upload (${res.status}): ${(await res.text()).slice(0, 500)}`);
    uri = res.headers.get('location') ?? undefined;
    if (!uri) throw new Error('YouTube did not return an upload address.');
    saveRecord(dir, { session: { uri, size: file.length, metadata: body } });
  }

  for (let attempt = 0; attempt < 5; attempt++) {
    if (attempt) {
      await new Promise((r) => setTimeout(r, (opts.retryMs ?? 2000) * 2 ** attempt));
      try {
        const state = await checkSession(uri, file.length);
        if (typeof state !== 'number') return finish(state);
        offset = state;
      } catch (err) {
        if (err instanceof Error && err.message.includes('expired')) throw err;
        continue; // Still offline.
      }
    }
    let res: Response;
    try {
      res = await fetch(uri, {
        method: 'PUT',
        headers: {
          ...auth,
          'Content-Type': 'video/mp4',
          'Content-Range': `bytes ${offset}-${file.length - 1}/${file.length}`,
        },
        body: new Uint8Array(file.subarray(offset)),
        signal: AbortSignal.timeout(10 * 60_000),
      });
    } catch {
      console.log('   connection lost, continuing…');
      continue;
    }
    if (res.ok) return finish((await res.json()) as UploadedVideo);
    if (res.status !== 308 && res.status < 500) {
      throw new Error(`YouTube refused the upload (${res.status}): ${(await res.text()).slice(0, 500)}`);
    }
  }
  throw new Error('The upload was interrupted. Run the same command again to continue it.');
}
