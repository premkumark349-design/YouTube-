export interface ChannelVideo {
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
  source?: 'youtube_api' | 'youtube_rss' | 'demo';
}

export interface ChannelPlaylist {
  id: string;
  title: string;
  description: string;
  thumbnail: string;
  itemCount: number;
  publishedAt: string;
  url: string;
}

export interface ChannelPost {
  id: string;
  text: string;
  publishedAt: string;
  likeCount: number;
  commentCount: number;
  image?: string;
}

export interface ChannelProfile {
  id: string;
  title: string;
  handle: string;
  description: string;
  avatar: string;
  banner: string;
  subscriberCount: number | null;
  videoCount: number | null;
  viewCount: number | null;
  country?: string;
  publishedAt: string;
  channelUrl: string;
  source: 'youtube_api' | 'youtube_rss' | 'demo';
  isDemo: boolean;
  fetchedAt: string;
  videos: ChannelVideo[];
  shorts: ChannelVideo[];
  allUploads: ChannelVideo[];
  playlists: ChannelPlaylist[];
  posts: ChannelPost[];
  localNote?: string;
  localAccent?: string;
}

export interface HistoryEntry {
  video: ChannelVideo;
  watchedAt: string;
}

export interface NotificationItem {
  id: string;
  title: string;
  body: string;
  createdAt: string;
  read: boolean;
  channelId?: string;
}

export type AppRoute =
  | {page: 'home'}
  | {page: 'shorts'}
  | {page: 'import'}
  | {page: 'profile'}
  | {page: 'channel'; channelId: string};

export type ChannelTab = 'home' | 'videos' | 'shorts' | 'playlists' | 'posts';
export type LibraryFilter = 'recent' | 'downloaded' | 'playlists';

export interface ApiHealthStatus {
  ok: boolean;
  apiConfigured: boolean;
}
