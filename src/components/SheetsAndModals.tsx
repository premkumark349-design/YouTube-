import {
  Bell,
  Bookmark,
  Check,
  Copy,
  ExternalLink,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  ThumbsUp,
  Trash2,
  X,
} from 'lucide-react';
import {useEffect, useMemo, useState, type FormEvent, type ReactNode} from 'react';
import type {
  ApiHealthStatus,
  ChannelProfile,
  ChannelVideo,
  NotificationItem,
} from '../types/youtube';
import {
  extractYouTubeVideoId,
  formatCompactCount,
  formatJoinedDate,
  formatRelativeDate,
  formatSubscribersLabel,
  formatViewsLabel,
  safeExternalHref,
} from '../utils/format';
import {MediaImage} from './MediaImage';

function ModalShell({
  open,
  title,
  onClose,
  children,
  maxWidth = 'max-w-lg',
}: {
  open: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
  maxWidth?: string;
}) {
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/45 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={onClose}
    >
      <div
        className={`w-full ${maxWidth} max-h-[88vh] bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl flex flex-col overflow-hidden animate-sheet-in`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sm:hidden w-10 h-1.5 rounded-full bg-[#d4d4d4] mx-auto mt-2.5 mb-1 shrink-0" />
        <div className="flex items-center justify-between gap-3 px-5 py-3.5 border-b border-[#e5e5e5] shrink-0">
          <h2 className="text-[17px] font-bold text-[#0f0f0f] truncate">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-full flex items-center justify-center hover:bg-[#f2f2f2] text-[#0f0f0f] shrink-0 cursor-pointer"
            aria-label={`Close ${title}`}
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="overflow-y-auto px-5 py-4 pb-safe">{children}</div>
      </div>
    </div>
  );
}

export function AccountsSwitcherSheet({
  open,
  onClose,
  channels,
  activeChannelId,
  onSwitchChannel,
  onViewChannel,
  onOpenImport,
  onRefreshChannel,
  onRemoveChannel,
}: {
  open: boolean;
  onClose: () => void;
  channels: ChannelProfile[];
  activeChannelId: string;
  onSwitchChannel: (channelId: string) => void;
  onViewChannel: (channelId: string) => void;
  onOpenImport: () => void;
  onRefreshChannel: (channel: ChannelProfile) => void;
  onRemoveChannel: (channelId: string) => void;
}) {
  const [query, setQuery] = useState('');
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return channels;
    return channels.filter(
      (ch) =>
        ch.title.toLowerCase().includes(q) ||
        ch.handle.toLowerCase().includes(q),
    );
  }, [channels, query]);

  return (
    <ModalShell open={open} title="Accounts & saved channels" onClose={onClose}>
      <label className="relative block mb-3">
        <Search className="w-4 h-4 text-[#606060] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search saved channels"
          className="w-full h-[42px] pl-10 pr-4 rounded-full bg-[#f2f2f2] text-[14px] text-[#0f0f0f] placeholder:text-[#606060] focus:outline-none focus:ring-2 focus:ring-[#0f0f0f]/20"
        />
      </label>

      <div className="divide-y divide-[#f2f2f2]">
        {filtered.length === 0 ? (
          <p className="py-6 text-center text-[13px] text-[#606060]">
            No saved channels match "{query}".
          </p>
        ) : (
          filtered.map((ch) => {
            const active = ch.id === activeChannelId;
            return (
              <div key={ch.id} className="py-3 flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    onSwitchChannel(ch.id);
                    onClose();
                  }}
                  className="flex items-center gap-3 min-w-0 flex-1 text-left cursor-pointer"
                >
                  <span className="w-11 h-11 rounded-full overflow-hidden shrink-0 ring-1 ring-[#e5e5e5]">
                    <MediaImage
                      src={ch.avatar}
                      alt={ch.title}
                      variant="avatar"
                      fallbackLabel={ch.title}
                      className="w-full h-full object-cover"
                    />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-[14px] font-semibold text-[#0f0f0f] truncate">
                      {ch.title}
                    </p>
                    <p className="text-[12px] text-[#606060] truncate tabular-nums">
                      {ch.handle || 'Public channel'} · {formatSubscribersLabel(ch.subscriberCount)}
                    </p>
                  </div>
                  {active && <Check className="w-4 h-4 text-[#0f0f0f] shrink-0" />}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    onRefreshChannel(ch);
                  }}
                  className="w-9 h-9 rounded-full flex items-center justify-center hover:bg-[#f2f2f2] text-[#606060] cursor-pointer"
                  aria-label={`Refresh ${ch.title}`}
                >
                  <RefreshCw className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  onClick={() => {
                    onSwitchChannel(ch.id);
                    onViewChannel(ch.id);
                    onClose();
                  }}
                  className="px-3 py-1.5 rounded-full bg-[#f2f2f2] hover:bg-[#e5e5e5] text-[12px] font-semibold text-[#0f0f0f] shrink-0 cursor-pointer"
                >
                  View
                </button>

                {channels.length > 1 && (
                  <button
                    type="button"
                    onClick={() => onRemoveChannel(ch.id)}
                    className="w-9 h-9 rounded-full flex items-center justify-center hover:bg-[#fff2f2] text-[#b91c1c] cursor-pointer"
                    aria-label={`Remove ${ch.title}`}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            );
          })
        )}
      </div>

      <button
        type="button"
        onClick={() => {
          onClose();
          onOpenImport();
        }}
        className="mt-4 w-full h-[44px] rounded-full bg-[#0f0f0f] hover:bg-[#272727] text-white text-[14px] font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
      >
        <Plus className="w-4 h-4" />
        <span>Import YouTube Channel</span>
      </button>
    </ModalShell>
  );
}

export function VideoDetailModal({
  video,
  isLiked,
  isSaved,
  savedChannelIds,
  onClose,
  onToggleLike,
  onToggleSave,
  onOpenChannel,
}: {
  video: ChannelVideo | null;
  isLiked: boolean;
  isSaved: boolean;
  savedChannelIds: Set<string>;
  onClose: () => void;
  onToggleLike: (video: ChannelVideo) => void;
  onToggleSave: (video: ChannelVideo) => void;
  onOpenChannel: (channelId: string) => void;
}) {
  if (!video) return null;
  const ytVideoId = extractYouTubeVideoId(video);
  const isSavedChannel = savedChannelIds.has(video.channelId);
  const externalChannelUrl = video.channelId
    ? `https://www.youtube.com/channel/${encodeURIComponent(video.channelId)}`
    : video.url;

  return (
    <ModalShell
      open={Boolean(video)}
      title={video.channelTitle || 'Video preview'}
      onClose={onClose}
      maxWidth="max-w-2xl"
    >
      <div className="rounded-2xl overflow-hidden bg-black aspect-video relative">
        {ytVideoId ? (
          <iframe
            src={`https://www.youtube-nocookie.com/embed/${encodeURIComponent(ytVideoId)}?rel=0&modestbranding=1`}
            title={video.title}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            allowFullScreen
            className="w-full h-full border-0"
          />
        ) : (
          <>
            <MediaImage
              src={video.thumbnail}
              alt={video.title}
              fallbackLabel={video.title}
              className="w-full h-full object-cover"
            />
            {video.durationLabel && (
              <span className="absolute bottom-2 right-2 px-2 py-0.5 rounded bg-black/80 text-white text-[12px] font-medium tabular-nums">
                {video.durationLabel}
              </span>
            )}
          </>
        )}
      </div>

      <h3 className="text-[18px] font-bold text-[#0f0f0f] leading-snug mt-4">
        {video.title}
      </h3>
      <p className="text-[13px] text-[#606060] mt-1 tabular-nums">
        {video.viewCount !== null ? formatViewsLabel(video.viewCount) : video.channelTitle}
        {video.publishedAt ? ` · ${formatRelativeDate(video.publishedAt)}` : ''}
      </p>

      <div className="flex flex-wrap gap-2 mt-4">
        <button
          type="button"
          onClick={() => onToggleLike(video)}
          className={`h-[40px] px-4 rounded-full text-[13px] font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer ${
            isLiked
              ? 'bg-[#0f0f0f] text-white'
              : 'bg-[#f2f2f2] text-[#0f0f0f] hover:bg-[#e5e5e5]'
          }`}
        >
          <ThumbsUp className="w-4 h-4" />
          <span>{isLiked ? 'Liked' : 'Like'}</span>
        </button>

        <button
          type="button"
          onClick={() => onToggleSave(video)}
          className={`h-[40px] px-4 rounded-full text-[13px] font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer ${
            isSaved
              ? 'bg-[#0f0f0f] text-white'
              : 'bg-[#f2f2f2] text-[#0f0f0f] hover:bg-[#e5e5e5]'
          }`}
        >
          <Bookmark className="w-4 h-4" />
          <span>{isSaved ? 'Saved' : 'Save'}</span>
        </button>

        <a
          href={safeExternalHref(video.url)}
          target="_blank"
          rel="noopener noreferrer"
          className="h-[40px] px-4 rounded-full bg-[#ff0033] hover:bg-[#e0002d] text-white text-[13px] font-semibold inline-flex items-center gap-2 transition-colors"
        >
          <ExternalLink className="w-4 h-4" />
          <span>Open on YouTube</span>
        </a>
      </div>

      {video.description && (
        <div className="mt-4 p-3.5 rounded-2xl bg-[#f2f2f2] text-[13px] text-[#0f0f0f] leading-relaxed whitespace-pre-line max-h-40 overflow-y-auto">
          {video.description}
        </div>
      )}

      {isSavedChannel ? (
        <button
          type="button"
          onClick={() => {
            onOpenChannel(video.channelId);
            onClose();
          }}
          className="mt-4 text-[13px] font-semibold text-[#0f0f0f] underline underline-offset-2 cursor-pointer"
        >
          Visit {video.channelTitle} channel page
        </button>
      ) : (
        <a
          href={safeExternalHref(externalChannelUrl)}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-4 inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#0f0f0f] underline underline-offset-2"
        >
          <span>Visit {video.channelTitle} on YouTube</span>
          <ExternalLink className="w-3.5 h-3.5" />
        </a>
      )}
    </ModalShell>
  );
}

export function SearchModal({
  open,
  onClose,
  channels,
  onSelectChannel,
  onSelectVideo,
}: {
  open: boolean;
  onClose: () => void;
  channels: ChannelProfile[];
  onSelectChannel: (channelId: string) => void;
  onSelectVideo: (video: ChannelVideo) => void;
}) {
  const [query, setQuery] = useState('');
  const [remoteVideos, setRemoteVideos] = useState<ChannelVideo[]>([]);
  const [searching, setSearching] = useState(false);

  useEffect(() => {
    if (!open) return;
    const trimmed = query.trim();
    if (!trimmed) {
      setRemoteVideos([]);
      setSearching(false);
      return;
    }

    let cancelled = false;
    setSearching(true);
    const timer = window.setTimeout(() => {
      fetch(`/api/youtube/search?q=${encodeURIComponent(trimmed)}`)
        .then((res) => res.json())
        .then((data) => {
          if (!cancelled && data?.ok && Array.isArray(data.videos)) {
            setRemoteVideos(data.videos as ChannelVideo[]);
          }
        })
        .catch(() => {
          if (!cancelled) setRemoteVideos([]);
        })
        .finally(() => {
          if (!cancelled) setSearching(false);
        });
    }, 300);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [open, query]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    const localVideos = q
      ? channels
          .flatMap((ch) => ch.allUploads)
          .filter(
            (v) =>
              v.title.toLowerCase().includes(q) ||
              v.channelTitle.toLowerCase().includes(q),
          )
      : channels.flatMap((ch) => ch.allUploads).slice(0, 6);

    const seen = new Set<string>();
    const combinedVideos: ChannelVideo[] = [];
    for (const v of [...remoteVideos, ...localVideos]) {
      if (seen.has(v.id)) continue;
      seen.add(v.id);
      combinedVideos.push(v);
    }

    return {
      channels: q
        ? channels.filter(
            (ch) =>
              ch.title.toLowerCase().includes(q) ||
              ch.handle.toLowerCase().includes(q) ||
              ch.description.toLowerCase().includes(q),
          )
        : channels,
      videos: combinedVideos.slice(0, 14),
    };
  }, [channels, query, remoteVideos]);

  return (
    <ModalShell open={open} title="Search YouTube & saved channels" onClose={onClose} maxWidth="max-w-xl">
      <label className="relative block mb-4">
        <Search className="w-4 h-4 text-[#606060] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search YouTube videos or saved channels"
          autoFocus
          className="w-full h-[44px] pl-10 pr-4 rounded-full bg-[#f2f2f2] text-[14px] text-[#0f0f0f] placeholder:text-[#606060] focus:outline-none focus:ring-2 focus:ring-[#0f0f0f]/20"
        />
      </label>
      {searching && (
        <p className="text-[12px] text-[#606060] mb-3">Searching YouTube...</p>
      )}

      {results.channels.length > 0 && (
        <div className="mb-5">
          <h3 className="text-[12px] font-semibold text-[#606060] mb-2">Channels</h3>
          <div className="space-y-1">
            {results.channels.map((ch) => (
              <button
                key={ch.id}
                type="button"
                onClick={() => {
                  onSelectChannel(ch.id);
                  onClose();
                }}
                className="w-full flex items-center gap-3 p-2 rounded-xl hover:bg-[#f2f2f2] text-left cursor-pointer"
              >
                <span className="w-10 h-10 rounded-full overflow-hidden shrink-0 ring-1 ring-[#e5e5e5]">
                  <MediaImage
                    src={ch.avatar}
                    alt={ch.title}
                    variant="avatar"
                    fallbackLabel={ch.title}
                    className="w-full h-full object-cover"
                  />
                </span>
                <div className="min-w-0">
                  <p className="text-[14px] font-semibold text-[#0f0f0f] truncate">
                    {ch.title}
                  </p>
                  <p className="text-[12px] text-[#606060] truncate">
                    {ch.handle || 'Public channel'} · {formatSubscribersLabel(ch.subscriberCount)}
                  </p>
                </div>
              </button>
            ))}
          </div>
        </div>
      )}

      {results.videos.length > 0 && (
        <div>
          <h3 className="text-[12px] font-semibold text-[#606060] mb-2">Videos & Shorts</h3>
          <div className="space-y-2">
            {results.videos.map((video) => (
              <button
                key={`${video.channelId}-${video.id}`}
                type="button"
                onClick={() => {
                  onSelectVideo(video);
                  onClose();
                }}
                className="w-full flex items-center gap-3 p-1.5 rounded-xl hover:bg-[#f2f2f2] text-left cursor-pointer"
              >
                <div className="w-24 aspect-video rounded-lg overflow-hidden bg-[#f2f2f2] shrink-0">
                  <MediaImage
                    src={video.thumbnail}
                    alt={video.title}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="min-w-0">
                  <p className="text-[13px] font-semibold text-[#0f0f0f] line-clamp-2">
                    {video.title}
                  </p>
                  <p className="text-[11px] text-[#606060] mt-0.5 truncate tabular-nums">
                    {video.channelTitle} · {formatViewsLabel(video.viewCount)}
                  </p>
                </div>
              </button>
            ))}
          </div>
        </div>
      )}

      {results.channels.length === 0 && results.videos.length === 0 && (
        <p className="py-8 text-center text-[14px] text-[#606060]">
          No channels or uploads matched "{query}".
        </p>
      )}
    </ModalShell>
  );
}

export function NotificationsSheet({
  open,
  onClose,
  notifications,
  onMarkAllRead,
  onOpenChannel,
}: {
  open: boolean;
  onClose: () => void;
  notifications: NotificationItem[];
  onMarkAllRead: () => void;
  onOpenChannel: (channelId: string) => void;
}) {
  return (
    <ModalShell open={open} title="Notifications" onClose={onClose}>
      <div className="flex justify-end mb-2">
        <button
          type="button"
          onClick={onMarkAllRead}
          className="text-[12px] font-semibold text-[#0f0f0f] hover:underline cursor-pointer"
        >
          Mark all as read
        </button>
      </div>
      <div className="divide-y divide-[#f2f2f2]">
        {notifications.map((item) => (
          <div
            key={item.id}
            className={`py-3 flex items-start gap-3 ${item.read ? 'opacity-70' : ''}`}
          >
            <span className="w-9 h-9 rounded-full bg-[#f2f2f2] flex items-center justify-center shrink-0 mt-0.5">
              <Bell className="w-4 h-4 text-[#0f0f0f]" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-[14px] font-semibold text-[#0f0f0f]">{item.title}</p>
              <p className="text-[13px] text-[#606060] mt-0.5 leading-relaxed">{item.body}</p>
              <div className="flex items-center gap-3 mt-1.5 text-[11px] text-[#606060]">
                <span>{formatRelativeDate(item.createdAt)}</span>
                {item.channelId && (
                  <button
                    type="button"
                    onClick={() => {
                      onOpenChannel(item.channelId!);
                      onClose();
                    }}
                    className="font-semibold text-[#0f0f0f] hover:underline cursor-pointer"
                  >
                    Open channel
                  </button>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>
    </ModalShell>
  );
}

export function SettingsSheet({
  open,
  onClose,
  apiHealth,
  onResetDemo,
  onOpenImport,
}: {
  open: boolean;
  onClose: () => void;
  apiHealth: ApiHealthStatus | null;
  onResetDemo: () => void;
  onOpenImport: () => void;
}) {
  return (
    <ModalShell open={open} title="Settings" onClose={onClose}>
      <div className="space-y-4">
        <div className="rounded-2xl bg-[#f2f2f2] p-4">
          <p className="text-[13px] font-semibold text-[#0f0f0f]">
            YouTube Data API v3 status
          </p>
          <p className="text-[13px] text-[#606060] mt-1 leading-relaxed">
            {apiHealth?.apiConfigured
              ? 'Server API key is configured. Live public channel imports are enabled.'
              : 'YOUTUBE_API_KEY is not set on the server. WhiteTube Studio is currently displaying sample Demo Mode data.'}
          </p>
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenImport();
            }}
            className="mt-3 px-4 py-2 rounded-full bg-white text-[13px] font-semibold text-[#0f0f0f] hover:bg-[#e5e5e5] transition-colors cursor-pointer"
          >
            Open Import & API setup
          </button>
        </div>

        <div className="rounded-2xl border border-[#e5e5e5] p-4">
          <p className="text-[13px] font-semibold text-[#0f0f0f]">Local data</p>
          <p className="text-[13px] text-[#606060] mt-1">
            Imported channels, history, saved videos, and local edits are stored only in your browser.
          </p>
          <button
            type="button"
            onClick={() => {
              onResetDemo();
              onClose();
            }}
            className="mt-3 inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#f2f2f2] hover:bg-[#e5e5e5] text-[13px] font-semibold text-[#0f0f0f] cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Reset to sample demo data</span>
          </button>
        </div>

        <p className="text-[12px] text-[#606060] leading-relaxed">
          WhiteTube Studio is an independent frontend viewer for publicly available YouTube channel information. It is not affiliated with or endorsed by YouTube or Google.
        </p>
      </div>
    </ModalShell>
  );
}

export function AnalyticsSheet({
  open,
  onClose,
  channel,
}: {
  open: boolean;
  onClose: () => void;
  channel: ChannelProfile;
}) {
  return (
    <ModalShell open={open} title="Channel overview" onClose={onClose}>
      <p className="text-[13px] text-[#606060] mb-4">
        Public figures currently available for <span className="font-semibold text-[#0f0f0f]">{channel.title}</span>.
        {channel.isDemo
          ? ' Showing sample Demo Mode figures.'
          : ' Source: YouTube Data API v3.'}
      </p>

      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-2xl bg-[#f2f2f2] p-4">
          <p className="text-[12px] text-[#606060]">Subscribers</p>
          <p className="text-[22px] font-bold text-[#0f0f0f] mt-1 tabular-nums">
            {formatCompactCount(channel.subscriberCount) || 'Hidden'}
          </p>
        </div>
        <div className="rounded-2xl bg-[#f2f2f2] p-4">
          <p className="text-[12px] text-[#606060]">Public videos</p>
          <p className="text-[22px] font-bold text-[#0f0f0f] mt-1 tabular-nums">
            {formatCompactCount(channel.videoCount) || channel.allUploads.length}
          </p>
        </div>
        <div className="rounded-2xl bg-[#f2f2f2] p-4">
          <p className="text-[12px] text-[#606060]">Total channel views</p>
          <p className="text-[22px] font-bold text-[#0f0f0f] mt-1 tabular-nums">
            {formatCompactCount(channel.viewCount) || 'Unavailable'}
          </p>
        </div>
        <div className="rounded-2xl bg-[#f2f2f2] p-4">
          <p className="text-[12px] text-[#606060]">Loaded playlists</p>
          <p className="text-[22px] font-bold text-[#0f0f0f] mt-1 tabular-nums">
            {channel.playlists.length}
          </p>
        </div>
      </div>

      <p className="text-[12px] text-[#606060] mt-4">
        Last updated: {formatRelativeDate(channel.fetchedAt) || 'Just now'}
      </p>
    </ModalShell>
  );
}

export function EditChannelSheet({
  open,
  onClose,
  channel,
  onSave,
}: {
  open: boolean;
  onClose: () => void;
  channel: ChannelProfile;
  onSave: (patch: {title: string; description: string; localNote: string}) => void;
}) {
  const [title, setTitle] = useState(channel.title);
  const [description, setDescription] = useState(channel.description);
  const [localNote, setLocalNote] = useState(channel.localNote || '');

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    onSave({title: title.trim() || channel.title, description, localNote});
    onClose();
  };

  return (
    <ModalShell open={open} title="Edit local channel details" onClose={onClose}>
      <p className="text-[12px] text-[#606060] mb-4">
        Edits are saved only on this device inside WhiteTube Studio and never modify the original YouTube channel.
      </p>
      <form onSubmit={handleSubmit} className="space-y-4">
        <label className="block">
          <span className="text-[13px] font-semibold text-[#0f0f0f]">Display name</span>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="mt-1.5 w-full h-[44px] px-4 rounded-xl bg-[#f2f2f2] text-[14px] text-[#0f0f0f] focus:outline-none focus:ring-2 focus:ring-[#0f0f0f]/20"
          />
        </label>

        <label className="block">
          <span className="text-[13px] font-semibold text-[#0f0f0f]">Description</span>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={3}
            className="mt-1.5 w-full p-3.5 rounded-xl bg-[#f2f2f2] text-[14px] text-[#0f0f0f] focus:outline-none focus:ring-2 focus:ring-[#0f0f0f]/20 resize-none"
          />
        </label>

        <label className="block">
          <span className="text-[13px] font-semibold text-[#0f0f0f]">Private study note</span>
          <input
            type="text"
            value={localNote}
            onChange={(e) => setLocalNote(e.target.value)}
            placeholder="Optional personal note about this channel"
            className="mt-1.5 w-full h-[44px] px-4 rounded-xl bg-[#f2f2f2] text-[14px] text-[#0f0f0f] placeholder:text-[#606060] focus:outline-none focus:ring-2 focus:ring-[#0f0f0f]/20"
          />
        </label>

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="h-[42px] px-5 rounded-full bg-[#f2f2f2] text-[14px] font-semibold text-[#0f0f0f] cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="h-[42px] px-5 rounded-full bg-[#0f0f0f] text-white text-[14px] font-semibold cursor-pointer"
          >
            Save locally
          </button>
        </div>
      </form>
    </ModalShell>
  );
}

export function AboutChannelSheet({
  open,
  onClose,
  channel,
  onCopyLink,
}: {
  open: boolean;
  onClose: () => void;
  channel: ChannelProfile;
  onCopyLink: (url: string) => void;
}) {
  return (
    <ModalShell open={open} title={channel.title} onClose={onClose}>
      {channel.description && (
        <p className="text-[14px] text-[#0f0f0f] leading-relaxed whitespace-pre-line mb-5">
          {channel.description}
        </p>
      )}
      {channel.localNote && (
        <div className="mb-4 rounded-2xl bg-[#f2f2f2] p-3.5 text-[13px] text-[#0f0f0f]">
          <span className="font-semibold">Personal note:</span> {channel.localNote}
        </div>
      )}

      <dl className="space-y-2.5 text-[13px] border-t border-[#e5e5e5] pt-4">
        <div className="flex justify-between gap-4">
          <dt className="text-[#606060]">Handle</dt>
          <dd className="text-[#0f0f0f] font-medium truncate">{channel.handle || 'Not set'}</dd>
        </div>
        <div className="flex justify-between gap-4">
          <dt className="text-[#606060]">Subscribers</dt>
          <dd className="text-[#0f0f0f] font-medium tabular-nums">
            {formatSubscribersLabel(channel.subscriberCount)}
          </dd>
        </div>
        {channel.publishedAt && (
          <div className="flex justify-between gap-4">
            <dt className="text-[#606060]">Joined</dt>
            <dd className="text-[#0f0f0f] font-medium">{formatJoinedDate(channel.publishedAt)}</dd>
          </div>
        )}
        {channel.country && (
          <div className="flex justify-between gap-4">
            <dt className="text-[#606060]">Country</dt>
            <dd className="text-[#0f0f0f] font-medium">{channel.country}</dd>
          </div>
        )}
        <div className="flex justify-between gap-4">
          <dt className="text-[#606060]">Data source</dt>
          <dd className="text-[#0f0f0f] font-medium">
            {channel.isDemo ? 'Demo sample data' : 'YouTube Data API v3'}
          </dd>
        </div>
      </dl>

      <div className="grid grid-cols-2 gap-2.5 mt-5">
        <button
          type="button"
          onClick={() => onCopyLink(channel.channelUrl)}
          className="h-[42px] px-4 rounded-full bg-[#f2f2f2] hover:bg-[#e5e5e5] text-[13px] font-semibold text-[#0f0f0f] inline-flex items-center justify-center gap-2 cursor-pointer"
        >
          <Copy className="w-4 h-4" />
          <span>Copy link</span>
        </button>
        <a
          href={safeExternalHref(channel.channelUrl)}
          target="_blank"
          rel="noopener noreferrer"
          className="h-[42px] px-4 rounded-full bg-[#0f0f0f] hover:bg-[#272727] text-white text-[13px] font-semibold inline-flex items-center justify-center gap-2"
        >
          <ExternalLink className="w-4 h-4" />
          <span>Open on YouTube</span>
        </a>
      </div>
    </ModalShell>
  );
}

export function PremiumInfoSheet({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  return (
    <ModalShell open={open} title="About WhiteTube Studio" onClose={onClose}>
      <p className="text-[14px] text-[#0f0f0f] leading-relaxed">
        WhiteTube Studio is a free, lightweight viewer for browsing and organizing public YouTube channel profiles in a clean white interface.
      </p>
      <p className="text-[13px] text-[#606060] leading-relaxed mt-3">
        No subscription is required here, and WhiteTube Studio never collects payments or acts as the official YouTube Premium service.
      </p>
      <div className="mt-5 flex justify-end gap-2">
        <button
          type="button"
          onClick={onClose}
          className="h-[42px] px-5 rounded-full bg-[#0f0f0f] text-white text-[14px] font-semibold cursor-pointer"
        >
          Got it
        </button>
      </div>
    </ModalShell>
  );
}
