import {ExternalLink, Heart, Search} from 'lucide-react';
import {useEffect, useState} from 'react';
import type {ChannelProfile, ChannelVideo} from '../types/youtube';
import {formatCompactCount, safeExternalHref} from '../utils/format';
import {MediaImage} from './MediaImage';

interface ShortsViewProps {
  activeChannel: ChannelProfile;
  likedIds: Set<string>;
  onSelectVideo: (video: ChannelVideo) => void;
  onToggleLike: (video: ChannelVideo) => void;
  onOpenChannel: (channelId: string) => void;
  onOpenSearch: () => void;
}

export function ShortsView({
  activeChannel,
  likedIds,
  onSelectVideo,
  onToggleLike,
  onOpenChannel,
  onOpenSearch,
}: ShortsViewProps) {
  const [liveShorts, setLiveShorts] = useState<ChannelVideo[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    fetch('/api/youtube/feed?category=shorts')
      .then((res) => res.json())
      .then((data) => {
        if (active && data?.ok && Array.isArray(data.videos)) {
          setLiveShorts(data.videos as ChannelVideo[]);
        }
      })
      .catch(() => {
        // Fallback to active channel shorts silently.
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const items = liveShorts.length > 0 ? liveShorts : activeChannel.shorts;

  return (
    <div className="min-h-screen bg-white pb-24 md:pb-12">
      <header className="sticky top-0 z-20 bg-white/95 backdrop-blur-sm h-[52px] px-4 md:px-8 flex items-center justify-between border-b border-[#f2f2f2]">
        <h1 className="text-[20px] font-bold tracking-tight text-[#0f0f0f]">Shorts</h1>
        <button
          type="button"
          onClick={onOpenSearch}
          className="w-10 h-10 rounded-full flex items-center justify-center hover:bg-[#f2f2f2] text-[#0f0f0f] cursor-pointer"
          aria-label="Search Shorts"
        >
          <Search className="w-[22px] h-[22px]" strokeWidth={1.85} />
        </button>
      </header>

      <main className="px-3 md:px-8 pt-4 max-w-6xl">
        {loading && items.length === 0 ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
            {Array.from({length: 8}).map((_, idx) => (
              <div key={idx} className="aspect-[9/16] rounded-2xl bg-[#f2f2f2] animate-pulse" />
            ))}
          </div>
        ) : items.length === 0 ? (
          <div className="py-12 px-6 text-center bg-[#f2f2f2] rounded-3xl">
            <p className="text-[15px] font-semibold text-[#0f0f0f]">No Shorts available yet</p>
            <p className="text-[13px] text-[#606060] mt-1">
              Check back shortly or import a public YouTube channel.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
            {items.map((short, index) => {
              const liked = likedIds.has(short.id);
              const isActiveOwner = short.channelId === activeChannel.id;

              return (
                <article
                  key={`${short.channelId}-${short.id}-${index}`}
                  className="relative aspect-[9/16] rounded-2xl overflow-hidden bg-[#f2f2f2] group"
                >
                  <button
                    type="button"
                    onClick={() => onSelectVideo(short)}
                    className="w-full h-full block cursor-pointer"
                    aria-label={`Play ${short.title}`}
                  >
                    <MediaImage
                      src={short.thumbnail}
                      alt={short.title}
                      fallbackLabel={short.title}
                      className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/15 to-transparent" />
                  </button>

                  <div className="absolute right-2.5 bottom-20 flex flex-col gap-2">
                    <button
                      type="button"
                      onClick={() => onToggleLike(short)}
                      className="w-9 h-9 rounded-full bg-black/45 backdrop-blur-sm text-white flex items-center justify-center hover:bg-black/65 transition-colors cursor-pointer"
                      aria-label={liked ? 'Remove like' : 'Like Short'}
                    >
                      <Heart
                        className="w-4 h-4"
                        fill={liked ? '#ff0033' : 'none'}
                        stroke={liked ? '#ff0033' : 'currentColor'}
                      />
                    </button>
                    <a
                      href={safeExternalHref(short.url)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-9 h-9 rounded-full bg-black/45 backdrop-blur-sm text-white flex items-center justify-center hover:bg-black/65 transition-colors"
                      aria-label="Open on YouTube"
                    >
                      <ExternalLink className="w-4 h-4" />
                    </a>
                  </div>

                  <div className="absolute left-3 right-3 bottom-3 text-white pointer-events-none">
                    <p className="text-[13px] font-semibold leading-snug line-clamp-2">
                      {short.title}
                    </p>
                    {isActiveOwner ? (
                      <button
                        type="button"
                        onClick={() => onOpenChannel(activeChannel.id)}
                        className="mt-1.5 flex items-center gap-1.5 text-[11px] text-white/90 pointer-events-auto cursor-pointer"
                      >
                        <span className="truncate">{short.channelTitle}</span>
                        {short.viewCount !== null && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="tabular-nums shrink-0">
                              {formatCompactCount(short.viewCount)}
                            </span>
                          </>
                        )}
                      </button>
                    ) : (
                      <p className="mt-1.5 flex items-center gap-1.5 text-[11px] text-white/90">
                        <span className="truncate">{short.channelTitle}</span>
                        {short.viewCount !== null && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="tabular-nums shrink-0">
                              {formatCompactCount(short.viewCount)}
                            </span>
                          </>
                        )}
                      </p>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
