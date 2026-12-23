import {Bell, MoreVertical, RefreshCw, Search} from 'lucide-react';
import {useCallback, useEffect, useRef, useState, type TouchEvent} from 'react';
import type {ChannelProfile, ChannelVideo} from '../types/youtube';
import {formatRelativeDate, formatViewsLabel, safeExternalHref} from '../utils/format';
import {BrandMark} from './BrandMark';
import {MediaImage} from './MediaImage';

interface HomeViewProps {
  savedChannels: ChannelProfile[];
  unreadCount: number;
  refreshSignal?: number;
  onOpenImport: () => void;
  onOpenNotifications: () => void;
  onOpenSearch: () => void;
  onOpenSavedChannel: (channelId: string) => void;
  onSelectVideo: (video: ChannelVideo) => void;
}

const FEED_CHIPS: Array<{id: string; label: string}> = [
  {id: 'home', label: 'Home'},
  {id: 'music', label: 'Music'},
  {id: 'tech', label: 'Tech'},
  {id: 'science', label: 'Science'},
  {id: 'news', label: 'News'},
  {id: 'podcasts', label: 'Podcasts'},
];

export function HomeView({
  savedChannels,
  unreadCount,
  refreshSignal = 0,
  onOpenImport,
  onOpenNotifications,
  onOpenSearch,
  onOpenSavedChannel,
  onSelectVideo,
}: HomeViewProps) {
  const [activeChip, setActiveChip] = useState<string>('home');
  const [videos, setVideos] = useState<ChannelVideo[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [pullDistance, setPullDistance] = useState<number>(0);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const touchStartYRef = useRef<number | null>(null);
  const lastSignalRef = useRef<number>(refreshSignal);
  const isPullRefreshingRef = useRef<boolean>(false);

  const loadFeed = useCallback(async (category: string, mode: 'initial' | 'refresh' = 'initial') => {
    if (mode === 'refresh') {
      if (isPullRefreshingRef.current) return;
      isPullRefreshingRef.current = true;
      setIsRefreshing(true);
    } else {
      setLoading(true);
    }
    setErrorMsg(null);
    const startMs = Date.now();

    try {
      const response = await fetch(
        `/api/youtube/feed?category=${encodeURIComponent(category)}&_t=${Date.now()}`,
        {cache: 'no-store'},
      );
      const data = await response.json();
      if (response.ok && data?.ok && Array.isArray(data.videos) && data.videos.length > 0) {
        const incoming = [...(data.videos as ChannelVideo[])];
        const storageKey = `wt_last_top_${category}`;
        try {
          const prevTopId = window.sessionStorage.getItem(storageKey);
          if (prevTopId && incoming.length > 1 && incoming[0].id === prevTopId) {
            const swapIdx = 1 + Math.floor(Math.random() * (incoming.length - 1));
            [incoming[0], incoming[swapIdx]] = [incoming[swapIdx], incoming[0]];
          }
          window.sessionStorage.setItem(storageKey, incoming[0].id);
        } catch {
          // Ignore sessionStorage access errors.
        }
        // Keep spinner visible briefly for tactile pull-to-refresh feedback.
        if (mode === 'refresh') {
          const elapsed = Date.now() - startMs;
          if (elapsed < 600) {
            await new Promise((resolve) => window.setTimeout(resolve, 600 - elapsed));
          }
        }
        setVideos(incoming);
      } else if (mode === 'initial') {
        setVideos([]);
        setErrorMsg('Could not load YouTube videos right now. Tap Retry to try again.');
      }
    } catch {
      if (mode === 'initial') {
        setVideos([]);
        setErrorMsg('Network issue while loading YouTube videos. Tap Retry to try again.');
      }
    } finally {
      if (mode === 'refresh') {
        isPullRefreshingRef.current = false;
        setIsRefreshing(false);
        setPullDistance(0);
      } else {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    loadFeed(activeChip, 'initial');
  }, [activeChip, loadFeed]);

  // Trigger smooth in-app refresh when tapping Home tab while already on Home.
  useEffect(() => {
    if (refreshSignal !== lastSignalRef.current) {
      lastSignalRef.current = refreshSignal;
      window.scrollTo({top: 0, behavior: 'smooth'});
      loadFeed(activeChip, 'refresh');
    }
  }, [refreshSignal, activeChip, loadFeed]);

  const handleTouchStart = (e: TouchEvent<HTMLDivElement>) => {
    if (window.scrollY <= 2 && !isPullRefreshingRef.current) {
      touchStartYRef.current = e.touches[0].clientY;
    } else {
      touchStartYRef.current = null;
    }
  };

  const handleTouchMove = (e: TouchEvent<HTMLDivElement>) => {
    if (touchStartYRef.current === null || isPullRefreshingRef.current) return;
    if (window.scrollY > 2) {
      touchStartYRef.current = null;
      setPullDistance(0);
      return;
    }
    const deltaY = e.touches[0].clientY - touchStartYRef.current;
    if (deltaY > 6) {
      setPullDistance(Math.min(84, deltaY * 0.48));
    } else {
      setPullDistance(0);
    }
  };

  const handleTouchEnd = () => {
    if (touchStartYRef.current === null) return;
    touchStartYRef.current = null;
    if (pullDistance >= 52 && !isPullRefreshingRef.current) {
      setPullDistance(56);
      loadFeed(activeChip, 'refresh');
    } else {
      setPullDistance(0);
    }
  };

  const fallbackVideos =
    videos.length === 0 && !loading && errorMsg
      ? savedChannels.flatMap((ch) => ch.videos)
      : [];

  const displayVideos = videos.length > 0 ? videos : fallbackVideos;
  const indicatorOffset = isRefreshing ? 56 : pullDistance;
  const showSpinner = isRefreshing || pullDistance > 8;

  return (
    <div
      className="min-h-screen bg-white pb-20 md:pb-12 overscroll-y-contain"
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
    >
      {/* Top Bar matching YouTube mobile — tapping YouTube logo opens Channel URL Import */}
      <header className="sticky top-0 z-20 bg-white/95 backdrop-blur-sm h-[52px] px-4 md:px-8 flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={onOpenImport}
          className="md:hidden py-1 -ml-1 px-1 rounded-lg active:bg-[#f2f2f2] transition-colors cursor-pointer"
          aria-label="Open channel link import"
        >
          <BrandMark label="YouTube" />
        </button>

        <button
          type="button"
          onClick={onOpenImport}
          className="hidden md:inline-flex items-center gap-2 py-1 px-2 -ml-2 rounded-lg hover:bg-[#f2f2f2] transition-colors text-[18px] font-bold tracking-tight text-[#0f0f0f] cursor-pointer"
          aria-label="Open channel link import"
        >
          <span>Home</span>
        </button>

        <div className="flex items-center gap-0.5 shrink-0">
          <button
            type="button"
            onClick={onOpenNotifications}
            className="relative w-10 h-10 rounded-full flex items-center justify-center hover:bg-[#f2f2f2] text-[#0f0f0f] transition-colors cursor-pointer"
            aria-label="Notifications"
          >
            <Bell className="w-[22px] h-[22px]" strokeWidth={1.85} />
            {unreadCount > 0 && (
              <span className="absolute top-1 right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[#ff0033] text-white text-[10px] font-bold flex items-center justify-center border-2 border-white tabular-nums">
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={onOpenSearch}
            className="w-10 h-10 rounded-full flex items-center justify-center hover:bg-[#f2f2f2] text-[#0f0f0f] transition-colors cursor-pointer"
            aria-label="Search YouTube videos"
          >
            <Search className="w-[22px] h-[22px]" strokeWidth={1.85} />
          </button>
        </div>
      </header>

      {/* Category Filter Chips matching Reference Screenshot 3 */}
      <div className="sticky top-[52px] z-10 bg-white/95 backdrop-blur-sm px-4 md:px-8 py-2 flex items-center gap-2 overflow-x-auto no-scrollbar">
        {FEED_CHIPS.map((chip) => {
          const active = activeChip === chip.id;
          return (
            <button
              key={chip.id}
              type="button"
              onClick={() => {
                if (chip.id === activeChip) {
                  window.scrollTo({top: 0, behavior: 'smooth'});
                  loadFeed(chip.id, 'refresh');
                } else {
                  setActiveChip(chip.id);
                }
              }}
              className={`h-[34px] px-4 rounded-xl text-[14px] whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                active
                  ? 'bg-[#0f0f0f] text-white font-semibold'
                  : 'bg-[#f2f2f2] text-[#0f0f0f] font-medium hover:bg-[#e5e5e5]'
              }`}
            >
              {chip.label}
            </button>
          );
        })}
      </div>

      {/* Floating YouTube-style Pull-to-Refresh Spinner */}
      <div
        aria-live="polite"
        aria-label={isRefreshing ? 'Refreshing videos' : undefined}
        className="pointer-events-none fixed left-0 right-0 md:left-[236px] top-[98px] z-30 flex justify-center transition-transform duration-200 ease-out"
        style={{
          transform: `translateY(${showSpinner ? Math.max(0, indicatorOffset - 44) : -56}px)`,
          opacity: showSpinner ? Math.min(1, indicatorOffset / 38) : 0,
        }}
      >
        <div className="w-10 h-10 rounded-full bg-white shadow-md border border-[#e5e5e5] flex items-center justify-center">
          <RefreshCw
            className={`w-5 h-5 text-[#0f0f0f] ${isRefreshing ? 'animate-spin' : ''}`}
            strokeWidth={2.2}
            style={
              isRefreshing
                ? undefined
                : {transform: `rotate(${Math.round(pullDistance * 5.2)}deg)`}
            }
          />
        </div>
      </div>

      {/* Live Public YouTube Feed */}
      <main
        className="pt-1 md:px-8 md:pt-4 max-w-6xl transition-transform duration-200 ease-out"
        style={{
          transform: pullDistance > 0 && !isRefreshing ? `translateY(${Math.round(pullDistance * 0.45)}px)` : undefined,
        }}
      >
        {errorMsg && (
          <div className="mx-4 md:mx-0 mb-4 p-3 rounded-2xl bg-[#f2f2f2] flex items-center justify-between gap-3 text-[13px] text-[#0f0f0f]">
            <span className="min-w-0">{errorMsg}</span>
            <button
              type="button"
              onClick={() => loadFeed(activeChip)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white text-[12px] font-semibold text-[#0f0f0f] shrink-0 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Retry</span>
            </button>
          </div>
        )}

        {loading ? (
          <section
            aria-label="Loading videos"
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 sm:gap-x-5 sm:gap-y-7 gap-y-6"
          >
            {Array.from({length: 6}).map((_, idx) => (
              <div key={idx} className="animate-pulse">
                <div className="w-full aspect-video sm:rounded-xl bg-[#f2f2f2]" />
                <div className="flex items-start gap-3 mt-3 px-3 sm:px-0">
                  <div className="w-9 h-9 rounded-full bg-[#f2f2f2] shrink-0" />
                  <div className="flex-1 space-y-2 pt-1">
                    <div className="h-3.5 bg-[#f2f2f2] rounded w-11/12" />
                    <div className="h-3 bg-[#f2f2f2] rounded w-2/3" />
                  </div>
                </div>
              </div>
            ))}
          </section>
        ) : (
          <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 sm:gap-x-5 sm:gap-y-7 gap-y-5">
            {displayVideos.map((video) => {
              const savedMatch = savedChannels.find((ch) => ch.id === video.channelId);
              const avatarSrc = video.channelAvatar || savedMatch?.avatar;
              const channelExternalUrl = video.channelId
                ? `https://www.youtube.com/channel/${encodeURIComponent(video.channelId)}`
                : 'https://www.youtube.com';

              return (
                <article key={`${video.channelId}-${video.id}`} className="group">
                  <button
                    type="button"
                    onClick={() => onSelectVideo(video)}
                    className="relative w-full aspect-video sm:rounded-xl overflow-hidden bg-[#f2f2f2] block cursor-pointer"
                  >
                    <MediaImage
                      src={video.thumbnail}
                      alt={video.title}
                      fallbackLabel={video.title}
                      className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform"
                    />
                    {video.durationLabel && (
                      <span className="absolute bottom-2 right-2 px-1.5 py-0.5 rounded bg-black/80 text-white text-[11px] font-medium tabular-nums">
                        {video.isShort ? 'Short' : video.durationLabel}
                      </span>
                    )}
                  </button>

                  <div className="flex items-start gap-3 mt-3 px-3 sm:px-0">
                    {savedMatch ? (
                      <button
                        type="button"
                        onClick={() => onOpenSavedChannel(savedMatch.id)}
                        className="w-9 h-9 rounded-full overflow-hidden shrink-0 ring-1 ring-[#e5e5e5] cursor-pointer"
                        aria-label={`Visit ${video.channelTitle}`}
                      >
                        <MediaImage
                          src={avatarSrc}
                          alt={video.channelTitle}
                          variant="avatar"
                          fallbackLabel={video.channelTitle}
                          className="w-full h-full object-cover"
                        />
                      </button>
                    ) : (
                      <a
                        href={safeExternalHref(channelExternalUrl)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="w-9 h-9 rounded-full overflow-hidden shrink-0 ring-1 ring-[#e5e5e5] block"
                        aria-label={`Visit ${video.channelTitle} on YouTube`}
                      >
                        <MediaImage
                          src={avatarSrc}
                          alt={video.channelTitle}
                          variant="avatar"
                          fallbackLabel={video.channelTitle}
                          className="w-full h-full object-cover"
                        />
                      </a>
                    )}

                    <button
                      type="button"
                      onClick={() => onSelectVideo(video)}
                      className="min-w-0 flex-1 text-left cursor-pointer"
                    >
                      <h3 className="text-[15px] font-semibold text-[#0f0f0f] leading-[1.3] line-clamp-2">
                        {video.title}
                      </h3>
                      <p className="text-[12px] text-[#606060] mt-1 tabular-nums truncate">
                        {video.channelTitle}
                        {video.viewCount !== null ? ` · ${formatViewsLabel(video.viewCount)}` : ''}
                        {video.publishedAt ? ` · ${formatRelativeDate(video.publishedAt)}` : ''}
                      </p>
                    </button>

                    <button
                      type="button"
                      onClick={() => onSelectVideo(video)}
                      className="w-8 h-8 -mr-2 rounded-full flex items-center justify-center hover:bg-[#f2f2f2] text-[#0f0f0f] shrink-0 cursor-pointer"
                      aria-label={`Open ${video.title}`}
                    >
                      <MoreVertical className="w-4 h-4" />
                    </button>
                  </div>
                </article>
              );
            })}
          </section>
        )}
      </main>
    </div>
  );
}
