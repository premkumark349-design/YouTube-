import dotenv from 'dotenv';
import express, {type Request, type Response} from 'express';
import fs from 'fs';
import path from 'path';
import {fileURLToPath} from 'url';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const YOUTUBE_API_BASE = 'https://www.googleapis.com/youtube/v3';
const ALLOWED_YT_HOSTS = new Set([
  'youtube.com',
  'www.youtube.com',
  'm.youtube.com',
  'studio.youtube.com',
]);

interface ParsedChannelTarget {
  type: 'handle' | 'id' | 'username' | 'custom';
  value: string;
  canonicalUrl: string;
}

interface YouTubeApiErrorBody {
  error?: {
    code?: number;
    message?: string;
    errors?: Array<{reason?: string; message?: string}>;
  };
}

interface NormalizedVideo {
  id: string;
  title: string;
  description: string;
  thumbnail: string;
  publishedAt: string;
  channelId: string;
  channelTitle: string;
  channelAvatar?: string;
  viewCount: number | null;
  likeCount: number | null;
  durationSeconds: number;
  durationLabel: string;
  isShort: boolean;
  url: string;
  source?: 'youtube_api' | 'youtube_rss';
}

interface NormalizedPlaylist {
  id: string;
  title: string;
  description: string;
  thumbnail: string;
  itemCount: number;
  publishedAt: string;
  url: string;
}

interface FeedChannelSource {
  id: string;
  title: string;
  handle: string;
  categories: string[];
}

// Verified public official YouTube channel IDs used for keyless RSS fallback feed.
const PUBLIC_FEED_CHANNELS: FeedChannelSource[] = [
  {id: 'UCX6OQ3DkcsbYNE6H8uQQuVA', title: 'MrBeast', handle: '@MrBeast', categories: ['home', 'entertainment']},
  {id: 'UCq-Fj5jknLsUf-MWSy4_brA', title: 'T-Series', handle: '@tseries', categories: ['home', 'music']},
  {id: 'UCBJycsmduvYEL83R_U4JriQ', title: 'Marques Brownlee', handle: '@mkbhd', categories: ['home', 'tech']},
  {id: 'UCsXVk37bltHxD1rDPwtNM8Q', title: 'Kurzgesagt – In a Nutshell', handle: '@kurzgesagt', categories: ['home', 'science']},
  {id: 'UCAuUUnT6oDeKwE6v1NGQxug', title: 'TED', handle: '@TED', categories: ['home', 'podcasts']},
  {id: 'UC16niRr50-MSBwiO3YDb3RA', title: 'BBC News', handle: '@BBCNews', categories: ['home', 'news']},
  {id: 'UCLA_DiR1FfKNvjuUpBHmylQ', title: 'NASA', handle: '@NASA', categories: ['science', 'podcasts']},
  {id: 'UC_x5XG1OV2P6uZZ5FSM9Ttw', title: 'Google for Developers', handle: '@GoogleDevelopers', categories: ['tech']},
];

const FEED_CACHE_TTL_MS = 10 * 60 * 1000;
const feedCache = new Map<string, {fetchedAt: number; videos: NormalizedVideo[]; source: 'youtube_api' | 'youtube_rss'}>();

const YT_CATEGORY_IDS: Record<string, string> = {
  music: '10',
  tech: '28',
  science: '28',
  news: '25',
  podcasts: '22',
  entertainment: '24',
};

// Simple per-IP in-memory rate limit to protect YouTube API quota.
const rateWindowMs = 60_000;
const maxRequestsPerWindow = 24;
const requestBuckets = new Map<string, {count: number; resetAt: number}>();

function isRateLimited(ip: string): boolean {
  const now = Date.now();
  const entry = requestBuckets.get(ip);
  if (!entry || now > entry.resetAt) {
    requestBuckets.set(ip, {count: 1, resetAt: now + rateWindowMs});
    return false;
  }
  entry.count += 1;
  return entry.count > maxRequestsPerWindow;
}

function safeExternalUrl(value: unknown): string {
  if (typeof value !== 'string' || !value.trim()) return '';
  try {
    const parsed = new URL(value.trim());
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return '';
  } catch {
    return '';
  }
}

function parseYouTubeChannelInput(rawInput: string): ParsedChannelTarget | null {
  const trimmed = rawInput.trim();
  if (!trimmed || trimmed.length > 300) return null;

  // Direct handle like @creator
  if (/^@[A-Za-z0-9._-]{2,100}$/.test(trimmed)) {
    const handle = trimmed.replace(/^@+/, '');
    return {
      type: 'handle',
      value: handle,
      canonicalUrl: `https://www.youtube.com/@${handle}`,
    };
  }

  // Direct channel ID like UC...
  if (/^UC[A-Za-z0-9_-]{20,28}$/.test(trimmed)) {
    return {
      type: 'id',
      value: trimmed,
      canonicalUrl: `https://www.youtube.com/channel/${trimmed}`,
    };
  }

  let candidateUrl = trimmed;
  if (!/^https?:\/\//i.test(candidateUrl)) {
    if (/^(www\.|m\.)?youtube\.com\//i.test(candidateUrl)) {
      candidateUrl = `https://${candidateUrl}`;
    } else {
      return null;
    }
  }

  let parsed: URL;
  try {
    parsed = new URL(candidateUrl);
  } catch {
    return null;
  }

  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    return null;
  }

  const host = parsed.hostname.toLowerCase();
  if (!ALLOWED_YT_HOSTS.has(host)) {
    return null;
  }

  const segments = parsed.pathname
    .split('/')
    .map((segment) => decodeURIComponent(segment).trim())
    .filter(Boolean);

  if (segments.length === 0) {
    return null;
  }

  const first = segments[0];
  const second = segments[1] ?? '';

  if (first.startsWith('@') && first.length >= 3) {
    const handle = first.slice(1).replace(/[^A-Za-z0-9._-]/g, '');
    if (!handle) return null;
    return {
      type: 'handle',
      value: handle,
      canonicalUrl: `https://www.youtube.com/@${handle}`,
    };
  }

  if (first === 'channel' && /^UC[A-Za-z0-9_-]{20,28}$/.test(second)) {
    return {
      type: 'id',
      value: second,
      canonicalUrl: `https://www.youtube.com/channel/${second}`,
    };
  }

  if (first === 'c' && second) {
    const clean = second.slice(0, 100);
    return {
      type: 'custom',
      value: clean,
      canonicalUrl: `https://www.youtube.com/c/${encodeURIComponent(clean)}`,
    };
  }

  if (first === 'user' && second) {
    const clean = second.slice(0, 100);
    return {
      type: 'username',
      value: clean,
      canonicalUrl: `https://www.youtube.com/user/${encodeURIComponent(clean)}`,
    };
  }

  // Fallback for legacy custom root paths like youtube.com/GoogleDevelopers
  if (
    segments.length === 1 &&
    !/^(watch|shorts|playlist|feed|results|live|embed|account|premium|gaming)$/i.test(first) &&
    /^[A-Za-z0-9._-]{2,100}$/.test(first)
  ) {
    return {
      type: 'custom',
      value: first,
      canonicalUrl: `https://www.youtube.com/${encodeURIComponent(first)}`,
    };
  }

  return null;
}

function parseIsoDuration(iso: string | undefined): {seconds: number; label: string} {
  if (!iso || typeof iso !== 'string') return {seconds: 0, label: '0:00'};
  const match = iso.match(/^PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/);
  if (!match) return {seconds: 0, label: '0:00'};
  const hours = Number(match[1] || 0);
  const minutes = Number(match[2] || 0);
  const seconds = Number(match[3] || 0);
  const totalSeconds = hours * 3600 + minutes * 60 + seconds;
  const pad = (n: number) => String(n).padStart(2, '0');
  const label =
    hours > 0
      ? `${hours}:${pad(minutes)}:${pad(seconds)}`
      : `${minutes}:${pad(seconds)}`;
  return {seconds: totalSeconds, label};
}

function pickThumbnail(
  thumbnails: Record<string, {url?: string}> | undefined,
  preferred: Array<'maxres' | 'standard' | 'high' | 'medium' | 'default'> = [
    'high',
    'medium',
    'standard',
    'default',
  ],
): string {
  if (!thumbnails) return '';
  for (const key of preferred) {
    const url = safeExternalUrl(thumbnails[key]?.url);
    if (url) return url;
  }
  return '';
}

async function fetchYouTubeJson<T>(
  endpoint: string,
  params: Record<string, string>,
  apiKey: string,
): Promise<T> {
  const url = new URL(`${YOUTUBE_API_BASE}/${endpoint}`);
  for (const [key, value] of Object.entries(params)) {
    url.searchParams.set(key, value);
  }
  url.searchParams.set('key', apiKey);

  const response = await fetch(url.toString(), {
    headers: {Accept: 'application/json'},
    signal: AbortSignal.timeout(12_000),
  });

  if (!response.ok) {
    let reason = '';
    try {
      const errBody = (await response.json()) as YouTubeApiErrorBody;
      reason = errBody?.error?.errors?.[0]?.reason || '';
    } catch {
      // Ignore JSON parsing failure on upstream error body.
    }

    if (response.status === 403 && reason === 'quotaExceeded') {
      throw Object.assign(
        new Error('YouTube Data API daily quota has been reached. Try again later or browse Demo Mode.'),
        {status: 429, code: 'QUOTA_EXCEEDED'},
      );
    }
    if (response.status === 400 || response.status === 403) {
      throw Object.assign(
        new Error('YouTube Data API request was rejected. Verify that YOUTUBE_API_KEY is valid and enabled for YouTube Data API v3.'),
        {status: 502, code: 'API_REJECTED'},
      );
    }
    throw Object.assign(
      new Error('Could not reach the YouTube Data API right now. Please try again.'),
      {status: 502, code: 'UPSTREAM_ERROR'},
    );
  }

  return (await response.json()) as T;
}

async function resolveChannelRecord(
  target: ParsedChannelTarget,
  apiKey: string,
): Promise<Record<string, any> | null> {
  const part = 'snippet,statistics,brandingSettings,contentDetails';

  if (target.type === 'id') {
    const res = await fetchYouTubeJson<{items?: Array<Record<string, any>>}>(
      'channels',
      {part, id: target.value},
      apiKey,
    );
    return res.items?.[0] ?? null;
  }

  if (target.type === 'handle') {
    const res = await fetchYouTubeJson<{items?: Array<Record<string, any>>}>(
      'channels',
      {part, forHandle: target.value},
      apiKey,
    );
    if (res.items?.[0]) return res.items[0];
  }

  if (target.type === 'username') {
    const res = await fetchYouTubeJson<{items?: Array<Record<string, any>>}>(
      'channels',
      {part, forUsername: target.value},
      apiKey,
    );
    if (res.items?.[0]) return res.items[0];
  }

  // Fallback search for /c/NAME, legacy paths, or handles missing direct mapping.
  const searchRes = await fetchYouTubeJson<{items?: Array<{id?: {channelId?: string}; snippet?: {channelId?: string}}>}>(
    'search',
    {
      part: 'snippet',
      type: 'channel',
      q: target.value,
      maxResults: '1',
    },
    apiKey,
  );
  const foundId =
    searchRes.items?.[0]?.id?.channelId ||
    searchRes.items?.[0]?.snippet?.channelId;

  if (!foundId) return null;

  const channelRes = await fetchYouTubeJson<{items?: Array<Record<string, any>>}>(
    'channels',
    {part, id: foundId},
    apiKey,
  );
  return channelRes.items?.[0] ?? null;
}

function decodeXmlEntities(input: string): string {
  return input
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&apos;/g, "'")
    .replace(/&#(\d+);/g, (_m, dec) => String.fromCharCode(Number(dec)))
    .replace(/&#x([0-9a-fA-F]+);/g, (_m, hex) => String.fromCharCode(parseInt(hex, 16)));
}

function extractTag(block: string, tagName: string): string {
  const escaped = tagName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const match = block.match(new RegExp(`<${escaped}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${escaped}>`, 'i'));
  return match ? decodeXmlEntities(match[1].trim()) : '';
}

function parseYouTubeRssXml(
  xml: string,
  fallbackChannelId: string,
  fallbackChannelTitle: string,
): {channelTitle: string; channelUrl: string; videos: NormalizedVideo[]} {
  const feedTitleMatch = xml.match(/<title>([\s\S]*?)<\/title>/i);
  const feedTitle = feedTitleMatch ? decodeXmlEntities(feedTitleMatch[1].trim()) : fallbackChannelTitle;

  const entries = xml.match(/<entry>[\s\S]*?<\/entry>/gi) ?? [];
  const videos: NormalizedVideo[] = [];

  for (const entry of entries) {
    const videoId = extractTag(entry, 'yt:videoId');
    if (!/^[A-Za-z0-9_-]{11}$/.test(videoId)) continue;

    const channelId = extractTag(entry, 'yt:channelId') || fallbackChannelId;
    const authorMatch = entry.match(/<author>[\s\S]*?<name>([\s\S]*?)<\/name>[\s\S]*?<\/author>/i);
    const channelTitle = authorMatch ? decodeXmlEntities(authorMatch[1].trim()) : feedTitle;
    const title = extractTag(entry, 'title') || 'YouTube Video';
    const description = extractTag(entry, 'media:description');
    const publishedAt = extractTag(entry, 'published');

    const thumbMatch = entry.match(/<media:thumbnail[^>]*url="([^"]+)"/i);
    const rawThumb = thumbMatch ? decodeXmlEntities(thumbMatch[1]) : '';
    const thumbnail = safeExternalUrl(rawThumb) || `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`;

    const viewsMatch = entry.match(/<media:statistics[^>]*views="(\d+)"/i);
    const viewCount = viewsMatch ? Number(viewsMatch[1]) : null;

    const linkMatch = entry.match(/<link[^>]*rel="alternate"[^>]*href="([^"]+)"/i);
    const rawLink = linkMatch ? decodeXmlEntities(linkMatch[1]) : '';
    const isShort =
      rawLink.includes('/shorts/') ||
      /#shorts\b/i.test(title) ||
      /#shorts\b/i.test(description);

    videos.push({
      id: videoId,
      title,
      description,
      thumbnail,
      publishedAt,
      channelId,
      channelTitle,
      viewCount: viewCount !== null && Number.isFinite(viewCount) ? viewCount : null,
      likeCount: null,
      durationSeconds: isShort ? 45 : 0,
      durationLabel: isShort ? 'Short' : '',
      isShort,
      url: isShort
        ? `https://www.youtube.com/shorts/${videoId}`
        : `https://www.youtube.com/watch?v=${videoId}`,
      source: 'youtube_rss',
    });
  }

  return {
    channelTitle: feedTitle || fallbackChannelTitle,
    channelUrl: `https://www.youtube.com/channel/${encodeURIComponent(fallbackChannelId)}`,
    videos,
  };
}

async function fetchChannelRssFeed(
  channelId: string,
  fallbackTitle: string,
): Promise<{channelTitle: string; channelUrl: string; videos: NormalizedVideo[]}> {
  if (!/^UC[A-Za-z0-9_-]{20,28}$/.test(channelId)) {
    throw new Error('Invalid YouTube channel ID.');
  }
  const rssUrl = `https://www.youtube.com/feeds/videos.xml?channel_id=${encodeURIComponent(channelId)}`;
  const response = await fetch(rssUrl, {
    headers: {Accept: 'application/atom+xml, application/xml, text/xml'},
    signal: AbortSignal.timeout(9_000),
  });
  if (!response.ok) {
    throw new Error(`RSS feed unavailable (${response.status})`);
  }
  const xml = await response.text();
  return parseYouTubeRssXml(xml, channelId, fallbackTitle);
}

function shuffleVideos<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

async function loadPublicFeed(
  category: string,
  apiKey: string | undefined,
): Promise<{source: 'youtube_api' | 'youtube_rss'; videos: NormalizedVideo[]}> {
  const key = category.toLowerCase();
  const cached = feedCache.get(key);
  if (cached && Date.now() - cached.fetchedAt < FEED_CACHE_TTL_MS && cached.videos.length > 0) {
    return {source: cached.source, videos: shuffleVideos(cached.videos).slice(0, 20)};
  }

  if (apiKey) {
    try {
      const params: Record<string, string> = {
        part: 'snippet,statistics,contentDetails',
        chart: 'mostPopular',
        regionCode: 'IN',
        maxResults: '40',
      };
      if (YT_CATEGORY_IDS[key]) {
        params.videoCategoryId = YT_CATEGORY_IDS[key];
      }

      const data = await fetchYouTubeJson<{items?: Array<Record<string, any>>}>(
        'videos',
        params,
        apiKey,
      );

      const items = data.items ?? [];
      const channelIds = Array.from(
        new Set(
          items
            .map((item) => item?.snippet?.channelId)
            .filter((id): id is string => typeof id === 'string' && id.length > 0),
        ),
      );

      const avatarMap = new Map<string, string>();
      if (channelIds.length > 0) {
        try {
          const chRes = await fetchYouTubeJson<{items?: Array<Record<string, any>>}>(
            'channels',
            {part: 'snippet', id: channelIds.slice(0, 50).join(',')},
            apiKey,
          );
          for (const ch of chRes.items ?? []) {
            if (typeof ch.id === 'string') {
              avatarMap.set(ch.id, pickThumbnail(ch.snippet?.thumbnails, ['medium', 'default']));
            }
          }
        } catch {
          // Non-fatal if avatar lookup fails.
        }
      }

      const videos: NormalizedVideo[] = items.map((item) => {
        const vSnippet = item.snippet ?? {};
        const vStats = item.statistics ?? {};
        const vDetails = item.contentDetails ?? {};
        const {seconds, label} = parseIsoDuration(vDetails.duration);
        const title = String(vSnippet.title || 'YouTube Video');
        const description = String(vSnippet.description || '');
        const isShort =
          (seconds > 0 && seconds <= 61) ||
          /#shorts\b/i.test(title) ||
          /#shorts\b/i.test(description);
        const channelId = String(vSnippet.channelId || '');

        return {
          id: String(item.id),
          title,
          description,
          thumbnail: pickThumbnail(vSnippet.thumbnails, ['maxres', 'standard', 'high', 'medium', 'default']),
          publishedAt: String(vSnippet.publishedAt || ''),
          channelId,
          channelTitle: String(vSnippet.channelTitle || 'YouTube Creator'),
          channelAvatar: avatarMap.get(channelId) || '',
          viewCount: vStats.viewCount !== undefined ? Number(vStats.viewCount) : null,
          likeCount: vStats.likeCount !== undefined ? Number(vStats.likeCount) : null,
          durationSeconds: seconds,
          durationLabel: isShort ? 'Short' : label,
          isShort,
          url: isShort
            ? `https://www.youtube.com/shorts/${encodeURIComponent(String(item.id))}`
            : `https://www.youtube.com/watch?v=${encodeURIComponent(String(item.id))}`,
          source: 'youtube_api',
        };
      });

      const filtered = key === 'shorts' ? videos.filter((v) => v.isShort) : videos;
      if (filtered.length > 0) {
        feedCache.set(key, {fetchedAt: Date.now(), videos: filtered, source: 'youtube_api'});
        return {source: 'youtube_api', videos: shuffleVideos(filtered).slice(0, 20)};
      }
    } catch {
      // Fall back to official keyless YouTube RSS feeds below.
    }
  }

  const matchedSources =
    key === 'shorts'
      ? PUBLIC_FEED_CHANNELS
      : PUBLIC_FEED_CHANNELS.filter((src) => src.categories.includes(key));
  const selectedSources = matchedSources.length > 0 ? matchedSources : PUBLIC_FEED_CHANNELS.slice(0, 6);

  const settled = await Promise.allSettled(
    selectedSources.map((src) => fetchChannelRssFeed(src.id, src.title)),
  );

  // Pull a wide pool across creators so every refresh serves a different mix.
  const buckets: NormalizedVideo[][] = [];
  for (const res of settled) {
    if (res.status === 'fulfilled' && res.value.videos.length > 0) {
      buckets.push(res.value.videos.slice(0, 15));
    }
  }

  const pool: NormalizedVideo[] = [];
  const maxLen = buckets.reduce((max, b) => Math.max(max, b.length), 0);
  for (let i = 0; i < maxLen; i += 1) {
    for (const bucket of buckets) {
      const item = bucket[i];
      if (!item) continue;
      if (key === 'shorts' && !item.isShort) continue;
      pool.push(item);
    }
  }

  const finalPool =
    key === 'shorts' && pool.length === 0
      ? buckets.flat()
      : pool;

  if (finalPool.length > 0) {
    feedCache.set(key, {fetchedAt: Date.now(), videos: finalPool, source: 'youtube_rss'});
  }

  return {source: 'youtube_rss', videos: shuffleVideos(finalPool).slice(0, 20)};
}

async function startServer() {
  const app = express();
  app.disable('x-powered-by');

  // Capacitor Android serves the bundled app from https://localhost and
  // therefore needs an explicit CORS response when calling the hosted API.
  // Browser deployments remain same-origin and do not need CORS.
  const allowedAppOrigins = new Set([
    'https://localhost',
    'http://localhost',
    'capacitor://localhost',
    'ionic://localhost',
  ]);
  app.use((req: Request, res: Response, next) => {
    const origin = req.headers.origin;
    if (origin && allowedAppOrigins.has(origin)) {
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Vary', 'Origin');
      res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
      res.setHeader('Access-Control-Max-Age', '86400');
    }
    if (req.method === 'OPTIONS') {
      res.status(204).end();
      return;
    }
    next();
  });

  app.use(express.json({limit: '16kb'}));

  app.get('/api/health', (_req: Request, res: Response) => {
    const apiConfigured = Boolean(process.env.YOUTUBE_API_KEY?.trim());
    res.json({
      ok: true,
      apiConfigured,
    });
  });

  app.get('/api/youtube/feed', async (req: Request, res: Response) => {
    const rawCat = typeof req.query.category === 'string' ? req.query.category.toLowerCase() : 'home';
    const allowedCats = new Set(['home', 'music', 'tech', 'science', 'news', 'podcasts', 'shorts', 'entertainment']);
    const category = allowedCats.has(rawCat) ? rawCat : 'home';
    const apiKey = process.env.YOUTUBE_API_KEY?.trim();

    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');

    try {
      const {source, videos} = await loadPublicFeed(category, apiKey);
      res.json({
        ok: true,
        source,
        category,
        videos,
      });
    } catch {
      res.status(502).json({
        ok: false,
        code: 'FEED_UNAVAILABLE',
        message: 'Could not load public YouTube videos right now.',
        videos: [],
      });
    }
  });

  app.get('/api/youtube/search', async (req: Request, res: Response) => {
    const query = typeof req.query.q === 'string' ? req.query.q.trim().slice(0, 120) : '';
    if (!query) {
      res.json({ok: true, source: 'cache', videos: []});
      return;
    }

    const apiKey = process.env.YOUTUBE_API_KEY?.trim();
    if (apiKey) {
      try {
        const searchRes = await fetchYouTubeJson<{
          items?: Array<{id?: {videoId?: string}; snippet?: Record<string, any>}>;
        }>(
          'search',
          {part: 'snippet', type: 'video', q: query, maxResults: '12'},
          apiKey,
        );
        const videoIds = (searchRes.items ?? [])
          .map((item) => item.id?.videoId)
          .filter((id): id is string => typeof id === 'string' && id.length > 0);

        if (videoIds.length > 0) {
          const videosRes = await fetchYouTubeJson<{items?: Array<Record<string, any>>}>(
            'videos',
            {part: 'snippet,statistics,contentDetails', id: videoIds.join(',')},
            apiKey,
          );
          const videos: NormalizedVideo[] = (videosRes.items ?? []).map((item) => {
            const vSnippet = item.snippet ?? {};
            const vStats = item.statistics ?? {};
            const vDetails = item.contentDetails ?? {};
            const {seconds, label} = parseIsoDuration(vDetails.duration);
            const title = String(vSnippet.title || 'YouTube Video');
            const description = String(vSnippet.description || '');
            const isShort =
              (seconds > 0 && seconds <= 61) ||
              /#shorts\b/i.test(title) ||
              /#shorts\b/i.test(description);
            return {
              id: String(item.id),
              title,
              description,
              thumbnail: pickThumbnail(vSnippet.thumbnails, ['maxres', 'standard', 'high', 'medium', 'default']),
              publishedAt: String(vSnippet.publishedAt || ''),
              channelId: String(vSnippet.channelId || ''),
              channelTitle: String(vSnippet.channelTitle || 'YouTube Creator'),
              viewCount: vStats.viewCount !== undefined ? Number(vStats.viewCount) : null,
              likeCount: vStats.likeCount !== undefined ? Number(vStats.likeCount) : null,
              durationSeconds: seconds,
              durationLabel: isShort ? 'Short' : label,
              isShort,
              url: isShort
                ? `https://www.youtube.com/shorts/${encodeURIComponent(String(item.id))}`
                : `https://www.youtube.com/watch?v=${encodeURIComponent(String(item.id))}`,
              source: 'youtube_api',
            };
          });
          res.json({ok: true, source: 'youtube_api', videos});
          return;
        }
      } catch {
        // Fall through to cached RSS feed search.
      }
    }

    try {
      const {source, videos} = await loadPublicFeed('home', undefined);
      const qLower = query.toLowerCase();
      const matched = videos.filter(
        (v) =>
          v.title.toLowerCase().includes(qLower) ||
          v.channelTitle.toLowerCase().includes(qLower) ||
          v.description.toLowerCase().includes(qLower),
      );
      res.json({ok: true, source, videos: matched});
    } catch {
      res.json({ok: true, source: 'cache', videos: []});
    }
  });

  app.post('/api/youtube/import', async (req: Request, res: Response) => {
    const clientIp = req.ip || req.socket.remoteAddress || 'local';
    if (isRateLimited(clientIp)) {
      res.status(429).json({
        ok: false,
        code: 'RATE_LIMITED',
        message: 'Too many import requests. Please wait a minute and try again.',
      });
      return;
    }

    const rawUrl = typeof req.body?.url === 'string' ? req.body.url : '';
    const target = parseYouTubeChannelInput(rawUrl);

    if (!target) {
      res.status(400).json({
        ok: false,
        code: 'INVALID_URL',
        message:
          'Enter a valid YouTube channel link such as youtube.com/@handle, /channel/ID, /c/NAME, or /user/USERNAME.',
      });
      return;
    }

    const apiKey = process.env.YOUTUBE_API_KEY?.trim();
    if (!apiKey) {
      // Allow direct /channel/UC... URLs to import live public uploads via official YouTube RSS without an API key.
      if (target.type === 'id') {
        try {
          const rss = await fetchChannelRssFeed(target.value, 'YouTube Channel');
          const regularVideos = rss.videos.filter((v) => !v.isShort);
          const shorts = rss.videos.filter((v) => v.isShort);
          res.json({
            ok: true,
            channel: {
              id: target.value,
              title: rss.channelTitle,
              handle: '',
              description: 'Public uploads fetched via official YouTube channel RSS feed. Add YOUTUBE_API_KEY for banner, avatar, and subscriber count.',
              avatar: rss.videos[0]?.thumbnail || '',
              banner: '',
              subscriberCount: null,
              videoCount: rss.videos.length,
              viewCount: null,
              country: '',
              publishedAt: rss.videos[rss.videos.length - 1]?.publishedAt || '',
              channelUrl: rss.channelUrl,
              source: 'youtube_rss',
              isDemo: false,
              fetchedAt: new Date().toISOString(),
              videos: regularVideos.length > 0 ? regularVideos : rss.videos,
              shorts,
              allUploads: rss.videos,
              playlists: [],
              posts: [],
            },
          });
          return;
        } catch {
          // Fall through to API key guidance.
        }
      }

      res.status(503).json({
        ok: false,
        code: 'API_KEY_MISSING',
        message:
          'To import @handle or /c/ links with full banner and subscriber count, add YOUTUBE_API_KEY on the server. Direct /channel/UC... links work without an API key.',
      });
      return;
    }

    try {
      const channel = await resolveChannelRecord(target, apiKey);
      if (!channel || typeof channel.id !== 'string') {
        res.status(404).json({
          ok: false,
          code: 'CHANNEL_NOT_FOUND',
          message: 'No public YouTube channel was found for that link. Double-check the URL and try again.',
        });
        return;
      }

      const snippet = channel.snippet ?? {};
      const stats = channel.statistics ?? {};
      const branding = channel.brandingSettings ?? {};
      const uploadsPlaylistId =
        channel.contentDetails?.relatedPlaylists?.uploads || '';

      const rawCustomUrl =
        typeof snippet.customUrl === 'string' ? snippet.customUrl.trim() : '';
      const normalizedHandle = rawCustomUrl
        ? rawCustomUrl.startsWith('@')
          ? rawCustomUrl
          : `@${rawCustomUrl}`
        : target.type === 'handle'
          ? `@${target.value}`
          : '';

      const bannerRaw = safeExternalUrl(branding?.image?.bannerExternalUrl);
      const bannerUrl = bannerRaw
        ? bannerRaw.includes('=')
          ? bannerRaw
          : `${bannerRaw}=w1707-fcrop64=1,00005a57ffffa5a8-k-c0xffffffff-no-nd-rj`
        : '';

      const subscriberCountHidden = Boolean(stats.hiddenSubscriberCount);
      const subscriberCount =
        !subscriberCountHidden && stats.subscriberCount !== undefined
          ? Number(stats.subscriberCount)
          : null;

      let videos: NormalizedVideo[] = [];
      if (uploadsPlaylistId) {
        const playlistRes = await fetchYouTubeJson<{
          items?: Array<{
            contentDetails?: {videoId?: string};
            snippet?: Record<string, any>;
          }>;
        }>(
          'playlistItems',
          {
            part: 'snippet,contentDetails',
            playlistId: uploadsPlaylistId,
            maxResults: '20',
          },
          apiKey,
        );

        const videoIds = (playlistRes.items ?? [])
          .map((item) => item.contentDetails?.videoId)
          .filter((id): id is string => typeof id === 'string' && id.length > 0);

        if (videoIds.length > 0) {
          const videosRes = await fetchYouTubeJson<{
            items?: Array<Record<string, any>>;
          }>(
            'videos',
            {
              part: 'snippet,statistics,contentDetails',
              id: videoIds.join(','),
            },
            apiKey,
          );

          videos = (videosRes.items ?? []).map((item) => {
            const vSnippet = item.snippet ?? {};
            const vStats = item.statistics ?? {};
            const vDetails = item.contentDetails ?? {};
            const {seconds, label} = parseIsoDuration(vDetails.duration);
            const title = String(vSnippet.title || 'Untitled video');
            const description = String(vSnippet.description || '');
            const isShort =
              (seconds > 0 && seconds <= 61) ||
              /#shorts\b/i.test(title) ||
              /#shorts\b/i.test(description);

            return {
              id: String(item.id),
              title,
              description,
              thumbnail: pickThumbnail(vSnippet.thumbnails, [
                'maxres',
                'standard',
                'high',
                'medium',
                'default',
              ]),
              publishedAt: String(vSnippet.publishedAt || ''),
              channelId: channel.id,
              channelTitle: String(snippet.title || vSnippet.channelTitle || ''),
              viewCount:
                vStats.viewCount !== undefined ? Number(vStats.viewCount) : null,
              likeCount:
                vStats.likeCount !== undefined ? Number(vStats.likeCount) : null,
              durationSeconds: seconds,
              durationLabel: label,
              isShort,
              url: isShort
                ? `https://www.youtube.com/shorts/${encodeURIComponent(String(item.id))}`
                : `https://www.youtube.com/watch?v=${encodeURIComponent(String(item.id))}`,
            };
          });
        }
      }

      let playlists: NormalizedPlaylist[] = [];
      try {
        const playlistsRes = await fetchYouTubeJson<{
          items?: Array<Record<string, any>>;
        }>(
          'playlists',
          {
            part: 'snippet,contentDetails',
            channelId: channel.id,
            maxResults: '12',
          },
          apiKey,
        );

        playlists = (playlistsRes.items ?? []).map((item) => ({
          id: String(item.id),
          title: String(item.snippet?.title || 'Untitled playlist'),
          description: String(item.snippet?.description || ''),
          thumbnail: pickThumbnail(item.snippet?.thumbnails),
          itemCount: Number(item.contentDetails?.itemCount ?? 0),
          publishedAt: String(item.snippet?.publishedAt || ''),
          url: `https://www.youtube.com/playlist?list=${encodeURIComponent(String(item.id))}`,
        }));
      } catch {
        // Playlists are non-critical if a channel has none visible.
        playlists = [];
      }

      const regularVideos = videos.filter((v) => !v.isShort);
      const shorts = videos.filter((v) => v.isShort);

      res.json({
        ok: true,
        channel: {
          id: channel.id,
          title: String(snippet.title || 'YouTube Channel'),
          handle: normalizedHandle,
          description: String(snippet.description || ''),
          avatar: pickThumbnail(snippet.thumbnails, ['high', 'medium', 'default']),
          banner: bannerUrl,
          subscriberCount:
            subscriberCount !== null && Number.isFinite(subscriberCount)
              ? subscriberCount
              : null,
          videoCount:
            stats.videoCount !== undefined ? Number(stats.videoCount) : null,
          viewCount:
            stats.viewCount !== undefined ? Number(stats.viewCount) : null,
          country: typeof snippet.country === 'string' ? snippet.country : '',
          publishedAt: String(snippet.publishedAt || ''),
          channelUrl: normalizedHandle
            ? `https://www.youtube.com/${normalizedHandle}`
            : `https://www.youtube.com/channel/${encodeURIComponent(channel.id)}`,
          source: 'youtube_api',
          isDemo: false,
          fetchedAt: new Date().toISOString(),
          videos: regularVideos.length > 0 ? regularVideos : videos,
          shorts,
          allUploads: videos,
          playlists,
          posts: [],
        },
      });
    } catch (error: unknown) {
      const err = error as {status?: number; code?: string; message?: string};
      const status = typeof err?.status === 'number' ? err.status : 500;
      res.status(status).json({
        ok: false,
        code: err?.code || 'IMPORT_FAILED',
        message:
          err?.message ||
          'An unexpected error occurred while importing this YouTube channel.',
      });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const {createServer: createViteServer} = await import('vite');
    const vite = await createViteServer({
      server: {middlewareMode: true},
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get('*', (req: Request, res: Response, next) => {
        if (req.path.startsWith('/api/')) {
          next();
          return;
        }
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`WhiteTube Studio running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
