import fs from 'node:fs';
import path from 'node:path';
import { VIDEOS_DIR } from './config';

const API = 'https://www.googleapis.com/youtube/v3';
const HISTORY_FILE = path.join(VIDEOS_DIR, 'stats-history.json');

export interface LiveVideo {
  id: string;
  title: string;
  thumbnail: string;
  publishedAt: string;
  privacy: string;
  publishAt?: string;
  views: number;
  likes: number;
  comments: number;
}
export interface Overview { title: string; handle: string; subscribers: number; views: number; videos: LiveVideo[] }
/** One entry a day; the newest reading of a day wins. */
export type History = Record<string, { subscribers: number; views: number; videos: Record<string, number> }>;

export interface Analytics {
  days: Array<{ day: string; views: number; minutes: number; subscribers: number }>;
  videos: Record<string, { watchedPercent: number; seconds: number; subscribers: number }>;
  sources: Array<{ name: string; views: number }>;
}

async function get<T>(token: string, url: string): Promise<T> {
  const res = await fetch(url, { headers: { Authorization: `Bearer ${token}` }, signal: AbortSignal.timeout(30_000) });
  if (!res.ok) throw new Error(`YouTube returned ${res.status}: ${(await res.text()).slice(0, 600)}`);
  return (await res.json()) as T;
}

/** Channel totals and every video on it, including the ones made before this tool. Costs about 3 of 10,000 daily units. */
export async function fetchOverview(token: string): Promise<Overview> {
  const { items } = await get<{
    items: Array<{
      snippet: { title: string; customUrl?: string };
      statistics: { viewCount: string; subscriberCount: string };
      contentDetails: { relatedPlaylists: { uploads: string } };
    }>;
  }>(token, `${API}/channels?part=snippet,statistics,contentDetails&mine=true`);
  const [channel] = items;
  const ids: string[] = [];
  let page = '';
  do {
    const list = await get<{ items: Array<{ contentDetails: { videoId: string } }>; nextPageToken?: string }>(
      token, `${API}/playlistItems?part=contentDetails&maxResults=50&playlistId=${channel.contentDetails.relatedPlaylists.uploads}${page && `&pageToken=${page}`}`
    );
    ids.push(...list.items.map((i) => i.contentDetails.videoId));
    page = list.nextPageToken ?? '';
  } while (page);
  const videos: LiveVideo[] = [];
  for (let i = 0; i < ids.length; i += 50) {
    const batch = await get<{
      items: Array<{
        id: string;
        snippet: { title: string; publishedAt: string; thumbnails: Record<string, { url: string }> };
        status: { privacyStatus: string; publishAt?: string };
        statistics?: { viewCount?: string; likeCount?: string; commentCount?: string };
      }>;
    }>(token, `${API}/videos?part=snippet,status,statistics&id=${ids.slice(i, i + 50).join(',')}`);
    for (const v of batch.items) {
      videos.push({
        id: v.id,
        title: v.snippet.title,
        thumbnail: (v.snippet.thumbnails.medium ?? v.snippet.thumbnails.default)?.url ?? '',
        publishedAt: v.snippet.publishedAt,
        privacy: v.status.privacyStatus,
        publishAt: v.status.publishAt,
        views: Number(v.statistics?.viewCount ?? 0),
        likes: Number(v.statistics?.likeCount ?? 0),
        comments: Number(v.statistics?.commentCount ?? 0),
      });
    }
  }
  return {
    title: channel.snippet.title,
    handle: channel.snippet.customUrl ?? '',
    subscribers: Number(channel.statistics.subscriberCount),
    views: Number(channel.statistics.viewCount),
    videos,
  };
}

const localDay = (d: Date) => d.toLocaleDateString('sv');

export function readHistory(file = HISTORY_FILE): History {
  return fs.existsSync(file) ? (JSON.parse(fs.readFileSync(file, 'utf8')) as History) : {};
}

export function saveHistory(overview: Overview, file = HISTORY_FILE, now = new Date()): History {
  const history = readHistory(file);
  history[localDay(now)] = {
    subscribers: overview.subscribers,
    views: overview.views,
    videos: Object.fromEntries(overview.videos.filter((v) => v.privacy === 'public').map((v) => [v.id, v.views])),
  };
  fs.writeFileSync(file, JSON.stringify(history));
  return history;
}

const SOURCE_NAMES: Record<string, string> = {
  SHORTS: 'Shorts feed', YT_SEARCH: 'YouTube search', YT_CHANNEL: 'Channel page', SUBSCRIBER: 'Subscribers and home',
  RELATED_VIDEO: 'Suggested videos', EXT_URL: 'Other websites', NO_LINK_OTHER: 'Direct or unknown', PLAYLIST: 'Playlists',
  YT_OTHER_PAGE: 'Other YouTube pages', NOTIFICATION: 'Notifications', HASHTAGS: 'Hashtags', SOUND_PAGE: 'Sound pages',
};

/** Watch time and retention for the last 28 days. Needs the separate YouTube Analytics API. */
export async function fetchAnalytics(token: string, now = new Date()): Promise<Analytics> {
  const day = (ago: number) => new Date(now.getTime() - ago * 86400_000).toISOString().slice(0, 10);
  const report = async (query: string) =>
    (await get<{ rows?: Array<Array<string | number>> }>(
      token, `https://youtubeanalytics.googleapis.com/v2/reports?ids=channel==MINE&startDate=${day(28)}&endDate=${day(0)}&${query}`
    )).rows ?? [];
  const [days, videos, sources] = await Promise.all([
    report('dimensions=day&sort=day&metrics=views,estimatedMinutesWatched,subscribersGained'),
    report('dimensions=video&sort=-views&maxResults=200&metrics=views,averageViewPercentage,averageViewDuration,subscribersGained'),
    report('dimensions=insightTrafficSourceType&sort=-views&metrics=views'),
  ]);
  return {
    days: days.map(([d, views, minutes, subs]) => ({ day: String(d), views: Number(views), minutes: Number(minutes), subscribers: Number(subs) })),
    videos: Object.fromEntries(videos.map(([id, , percent, seconds, subs]) => [id, { watchedPercent: Number(percent), seconds: Number(seconds), subscribers: Number(subs) }])),
    sources: sources.map(([name, views]) => ({ name: SOURCE_NAMES[name] ?? String(name), views: Number(views) })),
  };
}
