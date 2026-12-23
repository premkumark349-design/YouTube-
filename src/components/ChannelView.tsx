import {
  ArrowLeft,
  BarChart3,
  ChevronRight,
  ExternalLink,
  List,
  LayoutGrid,
  MoreVertical,
  Pencil,
  RefreshCw,
  Search,
  Trash2,
} from 'lucide-react';
import {useEffect, useRef, useState} from 'react';
import type {ChannelProfile, ChannelTab, ChannelVideo} from '../types/youtube';
import {
  formatCompactCount,
  formatRelativeDate,
  formatSubscribersLabel,
  formatViewsLabel,
  safeExternalHref,
} from '../utils/format';
import {MediaImage} from './MediaImage';

interface ChannelViewProps {
  channel: ChannelProfile;
  savedChannels: ChannelProfile[];
  refreshing: boolean;
  onBack: () => void;
  onOpenSearch: () => void;
  onOpenAnalytics: () => void;
  onOpenEdit: () => void;
  onOpenAbout: () => void;
  onRefresh: () => void;
  onRemoveChannel: () => void;
  onSelectVideo: (video: ChannelVideo) => void;
  canRemove: boolean;
}

const CHANNEL_TABS: Array<{id: ChannelTab; label: string}> = [
  {id: 'home', label: 'Home'},
  {id: 'videos', label: 'Videos'},
  {id: 'shorts', label: 'Shorts'},
  {id: 'playlists', label: 'Playlists'},
  {id: 'posts', label: 'Posts'},
];

export function ChannelView({
  channel,
  savedChannels,
  refreshing,
  onBack,
  onOpenSearch,
  onOpenAnalytics,
  onOpenEdit,
  onOpenAbout,
  onRefresh,
  onRemoveChannel,
  onSelectVideo,
  canRemove,
}: ChannelViewProps) {
  const [activeTab, setActiveTab] = useState<ChannelTab>('home');
  const [videoLayout, setVideoLayout] = useState<'grid' | 'list'>('grid');
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setActiveTab('home');
    setMenuOpen(false);
  }, [channel.id]);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    if (menuOpen) document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [menuOpen]);

  const forYouItems = channel.shorts.length > 0 ? channel.shorts : channel.videos;
  const subAvatars = savedChannels.slice(0, 3);

  return (
    <div className="min-h-screen bg-white pb-24 md:pb-12">
      {/* Top Bar matching Reference Screenshot 2 */}
      <header className="sticky top-0 z-20 bg-white/95 backdrop-blur-sm h-[56px] px-2 sm:px-4 md:px-8 md:max-w-5xl md:mx-auto flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={onBack}
          className="w-11 h-11 rounded-full flex items-center justify-center hover:bg-[#f2f2f2] text-[#0f0f0f] transition-colors cursor-pointer"
          aria-label="Go back"
        >
          <ArrowLeft className="w-[23px] h-[23px]" strokeWidth={2} />
        </button>

        <div className="flex items-center gap-0.5 shrink-0">
          <button
            type="button"
            onClick={onOpenSearch}
            className="w-11 h-11 rounded-full flex items-center justify-center hover:bg-[#f2f2f2] text-[#0f0f0f] transition-colors cursor-pointer"
            aria-label="Search channel videos"
          >
            <Search className="w-[22px] h-[22px]" strokeWidth={1.9} />
          </button>

          <div className="relative" ref={menuRef}>
            <button
              type="button"
              onClick={() => setMenuOpen((prev) => !prev)}
              className="w-11 h-11 rounded-full flex items-center justify-center hover:bg-[#f2f2f2] text-[#0f0f0f] transition-colors cursor-pointer"
              aria-label="More channel options"
              aria-expanded={menuOpen}
            >
              <MoreVertical className="w-[22px] h-[22px]" strokeWidth={1.9} />
            </button>

            {menuOpen && (
              <div className="absolute right-0 top-12 w-56 rounded-2xl bg-white shadow-xl border border-[#e5e5e5] py-1.5 z-40 animate-sheet-in">
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    onRefresh();
                  }}
                  disabled={refreshing}
                  className="w-full px-4 py-2.5 text-left text-[14px] text-[#0f0f0f] hover:bg-[#f2f2f2] flex items-center gap-3 cursor-pointer disabled:opacity-50"
                >
                  <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
                  <span>{refreshing ? 'Refreshing...' : 'Refresh channel data'}</span>
                </button>
                <a
                  href={safeExternalHref(channel.channelUrl)}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => setMenuOpen(false)}
                  className="w-full px-4 py-2.5 text-left text-[14px] text-[#0f0f0f] hover:bg-[#f2f2f2] flex items-center gap-3"
                >
                  <ExternalLink className="w-4 h-4" />
                  <span>Open on YouTube</span>
                </a>
                {canRemove && (
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      onRemoveChannel();
                    }}
                    className="w-full px-4 py-2.5 text-left text-[14px] text-[#b91c1c] hover:bg-[#fff2f2] flex items-center gap-3 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                    <span>Remove saved channel</span>
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </header>

      <main className="md:max-w-5xl md:mx-auto md:px-8">
        {/* Channel Banner */}
        <div className="px-4 md:px-0 pt-1">
          <div className="w-full h-[108px] sm:h-[164px] md:h-[196px] rounded-2xl overflow-hidden bg-[#a69c9e]">
            <MediaImage
              src={channel.banner}
              alt={`${channel.title} banner`}
              variant="banner"
              className="w-full h-full object-cover"
            />
          </div>
        </div>

        {/* Avatar, Name, Handle, Subscribers matching Reference Screenshot 2 */}
        <section className="px-4 md:px-0 pt-4">
          <div className="flex items-start gap-4">
            <div className="w-[78px] h-[78px] sm:w-[92px] sm:h-[92px] rounded-full overflow-hidden shrink-0 ring-1 ring-[#e5e5e5]">
              <MediaImage
                src={channel.avatar}
                alt={channel.title}
                variant="avatar"
                fallbackLabel={channel.title}
                className="w-full h-full object-cover"
              />
            </div>

            <div className="min-w-0 flex-1 pt-0.5">
              <h1 className="text-[26px] sm:text-[30px] font-bold tracking-tight text-[#0f0f0f] leading-[1.12] break-words">
                {channel.title}
              </h1>
              <p className="text-[14px] font-medium text-[#0f0f0f] mt-1 truncate">
                {channel.handle || 'Public channel'}
                {channel.isDemo ? ' · Sample data' : ''}
              </p>

              <button
                type="button"
                onClick={onOpenAbout}
                className="mt-1.5 inline-flex items-center gap-2 text-[13px] text-[#606060] hover:text-[#0f0f0f] cursor-pointer"
              >
                <span className="flex -space-x-1.5 shrink-0" aria-hidden="true">
                  {subAvatars.map((item) => (
                    <span
                      key={item.id}
                      className="w-5 h-5 rounded-full overflow-hidden border border-white bg-[#e5e5e5]"
                    >
                      <MediaImage
                        src={item.avatar}
                        alt=""
                        variant="avatar"
                        fallbackLabel={item.title}
                        className="w-full h-full object-cover"
                      />
                    </span>
                  ))}
                </span>
                <span className="tabular-nums font-medium text-[#0f0f0f]">
                  {formatSubscribersLabel(channel.subscriberCount)}
                </span>
                <ChevronRight className="w-4 h-4 text-[#606060]" />
              </button>
            </div>
          </div>

          {/* Description + ...more */}
          <button
            type="button"
            onClick={onOpenAbout}
            className="mt-3 text-left w-full text-[14px] text-[#0f0f0f] leading-relaxed cursor-pointer"
          >
            <span className="line-clamp-1 sm:line-clamp-2 inline">
              {channel.description || 'View channel details, links, and public uploads.'}
            </span>{' '}
            <span className="font-semibold text-[#0f0f0f]">...more</span>
          </button>

          {/* Two light-grey pill action buttons: Analytics & Edit channel */}
          <div className="grid grid-cols-2 gap-3 mt-4 max-w-md">
            <button
              type="button"
              onClick={onOpenAnalytics}
              className="h-[44px] px-4 rounded-full bg-[#f2f2f2] hover:bg-[#e5e5e5] text-[#0f0f0f] text-[14px] font-semibold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap cursor-pointer"
            >
              <BarChart3 className="w-[18px] h-[18px]" strokeWidth={2} />
              <span>Analytics</span>
            </button>
            <button
              type="button"
              onClick={onOpenEdit}
              className="h-[44px] px-4 rounded-full bg-[#f2f2f2] hover:bg-[#e5e5e5] text-[#0f0f0f] text-[14px] font-semibold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap cursor-pointer"
            >
              <Pencil className="w-[17px] h-[17px]" strokeWidth={2} />
              <span>Edit channel</span>
            </button>
          </div>
        </section>

        {/* Horizontally scrollable underline tabs */}
        <nav
          aria-label="Channel sections"
          className="mt-4 border-b border-[#e5e5e5] flex items-center gap-6 px-4 md:px-0 overflow-x-auto no-scrollbar"
        >
          {CHANNEL_TABS.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`relative py-3 text-[15px] whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  active ? 'font-bold text-[#0f0f0f]' : 'font-medium text-[#606060] hover:text-[#0f0f0f]'
                }`}
                aria-current={active ? 'page' : undefined}
              >
                {tab.label}
                {active && (
                  <span className="absolute left-0 right-0 bottom-0 h-[2.5px] bg-[#0f0f0f] rounded-full" />
                )}
              </button>
            );
          })}
        </nav>

        {/* Tab Panels */}
        <div className="pt-4">
          {activeTab === 'home' && (
            <div className="space-y-7">
              {/* For you portrait carousel matching Reference Screenshot 2 */}
              <section>
                <h2 className="px-4 md:px-0 text-[20px] font-bold tracking-tight text-[#0f0f0f] mb-3">
                  For you
                </h2>
                {forYouItems.length === 0 ? (
                  <p className="mx-4 md:mx-0 py-8 text-center text-[14px] text-[#606060] bg-[#f2f2f2] rounded-2xl">
                    No public uploads found for this channel.
                  </p>
                ) : (
                  <div className="flex gap-3 overflow-x-auto no-scrollbar px-4 md:px-0 pb-1 snap-x">
                    {forYouItems.slice(0, 8).map((video) => (
                      <button
                        key={video.id}
                        type="button"
                        onClick={() => onSelectVideo(video)}
                        className="relative w-[174px] sm:w-[196px] aspect-[3/4] rounded-2xl overflow-hidden bg-[#f2f2f2] shrink-0 snap-start text-left group cursor-pointer"
                      >
                        <MediaImage
                          src={video.thumbnail}
                          alt={video.title}
                          fallbackLabel={video.title}
                          className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/15 to-transparent" />
                        <span className="absolute top-2.5 right-2.5 w-7 h-7 rounded-full bg-black/30 text-white flex items-center justify-center">
                          <MoreVertical className="w-4 h-4" />
                        </span>
                        <div className="absolute left-3 right-3 bottom-3 text-white">
                          <p className="text-[14px] font-semibold leading-[1.25] line-clamp-2">
                            {video.title}
                          </p>
                          <p className="text-[12px] text-white/90 mt-1 tabular-nums">
                            {formatViewsLabel(video.viewCount)}
                          </p>
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </section>

              {/* Videos preview row */}
              <section>
                <button
                  type="button"
                  onClick={() => setActiveTab('videos')}
                  className="px-4 md:px-0 inline-flex items-center gap-1 text-[20px] font-bold tracking-tight text-[#0f0f0f] mb-3 cursor-pointer"
                >
                  <span>Videos</span>
                  <ChevronRight className="w-5 h-5 text-[#606060]" strokeWidth={2.2} />
                </button>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 px-4 md:px-0">
                  {channel.videos.slice(0, 6).map((video) => (
                    <button
                      key={video.id}
                      type="button"
                      onClick={() => onSelectVideo(video)}
                      className="text-left group cursor-pointer"
                    >
                      <div className="relative aspect-video rounded-xl overflow-hidden bg-[#f2f2f2]">
                        <MediaImage
                          src={video.thumbnail}
                          alt={video.title}
                          fallbackLabel={video.title}
                          className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform"
                        />
                        {video.durationLabel && (
                          <span className="absolute bottom-2 right-2 px-1.5 py-0.5 rounded bg-black/80 text-white text-[11px] font-medium tabular-nums">
                            {video.durationLabel}
                          </span>
                        )}
                      </div>
                      <h3 className="text-[15px] font-semibold text-[#0f0f0f] leading-snug mt-2 line-clamp-2">
                        {video.title}
                      </h3>
                      <p className="text-[12px] text-[#606060] mt-1 tabular-nums">
                        {formatViewsLabel(video.viewCount)}
                        {video.publishedAt ? ` · ${formatRelativeDate(video.publishedAt)}` : ''}
                      </p>
                    </button>
                  ))}
                </div>
              </section>
            </div>
          )}

          {activeTab === 'videos' && (
            <section className="px-4 md:px-0">
              <div className="flex items-center justify-between mb-4">
                <p className="text-[13px] text-[#606060] tabular-nums">
                  {channel.videos.length} uploaded video{channel.videos.length === 1 ? '' : 's'}
                </p>
                <div className="inline-flex items-center p-1 bg-[#f2f2f2] rounded-xl gap-0.5">
                  <button
                    type="button"
                    onClick={() => setVideoLayout('grid')}
                    className={`p-1.5 rounded-lg cursor-pointer ${
                      videoLayout === 'grid' ? 'bg-white text-[#0f0f0f] shadow-sm' : 'text-[#606060]'
                    }`}
                    aria-label="Grid layout"
                  >
                    <LayoutGrid className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setVideoLayout('list')}
                    className={`p-1.5 rounded-lg cursor-pointer ${
                      videoLayout === 'list' ? 'bg-white text-[#0f0f0f] shadow-sm' : 'text-[#606060]'
                    }`}
                    aria-label="List layout"
                  >
                    <List className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {channel.videos.length === 0 ? (
                <p className="py-10 text-center text-[14px] text-[#606060] bg-[#f2f2f2] rounded-2xl">
                  No regular videos found for this channel.
                </p>
              ) : videoLayout === 'grid' ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                  {channel.videos.map((video) => (
                    <button
                      key={video.id}
                      type="button"
                      onClick={() => onSelectVideo(video)}
                      className="text-left group cursor-pointer"
                    >
                      <div className="relative aspect-video rounded-xl overflow-hidden bg-[#f2f2f2]">
                        <MediaImage
                          src={video.thumbnail}
                          alt={video.title}
                          fallbackLabel={video.title}
                          className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform"
                        />
                        {video.durationLabel && (
                          <span className="absolute bottom-2 right-2 px-1.5 py-0.5 rounded bg-black/80 text-white text-[11px] font-medium tabular-nums">
                            {video.durationLabel}
                          </span>
                        )}
                      </div>
                      <h3 className="text-[15px] font-semibold text-[#0f0f0f] mt-2 line-clamp-2">
                        {video.title}
                      </h3>
                      <p className="text-[12px] text-[#606060] mt-1 tabular-nums">
                        {formatViewsLabel(video.viewCount)}
                        {video.publishedAt ? ` · ${formatRelativeDate(video.publishedAt)}` : ''}
                      </p>
                    </button>
                  ))}
                </div>
              ) : (
                <div className="divide-y divide-[#e5e5e5]">
                  {channel.videos.map((video) => (
                    <button
                      key={video.id}
                      type="button"
                      onClick={() => onSelectVideo(video)}
                      className="w-full flex items-start gap-3.5 py-3.5 text-left group cursor-pointer"
                    >
                      <div className="relative w-[144px] sm:w-[196px] aspect-video rounded-xl overflow-hidden bg-[#f2f2f2] shrink-0">
                        <MediaImage
                          src={video.thumbnail}
                          alt={video.title}
                          fallbackLabel={video.title}
                          className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform"
                        />
                        {video.durationLabel && (
                          <span className="absolute bottom-1.5 right-1.5 px-1.5 py-0.5 rounded bg-black/80 text-white text-[11px] font-medium tabular-nums">
                            {video.durationLabel}
                          </span>
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <h3 className="text-[15px] font-semibold text-[#0f0f0f] line-clamp-2">
                          {video.title}
                        </h3>
                        <p className="text-[12px] text-[#606060] mt-1 tabular-nums">
                          {formatViewsLabel(video.viewCount)}
                          {video.publishedAt ? ` · ${formatRelativeDate(video.publishedAt)}` : ''}
                        </p>
                        {video.description && (
                          <p className="text-[12px] text-[#606060] mt-1.5 line-clamp-2 hidden sm:block">
                            {video.description}
                          </p>
                        )}
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </section>
          )}

          {activeTab === 'shorts' && (
            <section className="px-2 md:px-0">
              {channel.shorts.length === 0 ? (
                <p className="mx-2 md:mx-0 py-10 text-center text-[14px] text-[#606060] bg-[#f2f2f2] rounded-2xl">
                  No Shorts detected among recent public uploads.
                </p>
              ) : (
                <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-1.5 sm:gap-2.5">
                  {channel.shorts.map((short) => (
                    <button
                      key={short.id}
                      type="button"
                      onClick={() => onSelectVideo(short)}
                      className="relative aspect-[9/16] rounded-xl overflow-hidden bg-[#f2f2f2] text-left group cursor-pointer"
                    >
                      <MediaImage
                        src={short.thumbnail}
                        alt={short.title}
                        fallbackLabel={short.title}
                        className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent" />
                      <div className="absolute left-2 right-2 bottom-2 text-white">
                        <p className="text-[11px] sm:text-[12px] font-semibold line-clamp-2 leading-tight">
                          {short.title}
                        </p>
                        <p className="text-[11px] text-white/90 mt-0.5 tabular-nums">
                          {formatCompactCount(short.viewCount) || '—'} views
                        </p>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </section>
          )}

          {activeTab === 'playlists' && (
            <section className="px-4 md:px-0">
              {channel.playlists.length === 0 ? (
                <p className="py-10 text-center text-[14px] text-[#606060] bg-[#f2f2f2] rounded-2xl">
                  No public playlists available for this channel.
                </p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                  {channel.playlists.map((playlist) => (
                    <a
                      key={playlist.id}
                      href={safeExternalHref(playlist.url)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="block group"
                    >
                      <div className="relative pt-2">
                        <div className="absolute top-0 left-3 right-3 h-3 rounded-t-lg bg-[#d4d4d4]" />
                        <div className="relative aspect-video rounded-xl overflow-hidden bg-[#f2f2f2]">
                          <MediaImage
                            src={playlist.thumbnail}
                            alt={playlist.title}
                            fallbackLabel={playlist.title}
                            className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform"
                          />
                          <span className="absolute bottom-2 right-2 px-2 py-0.5 rounded bg-black/80 text-white text-[11px] font-medium tabular-nums">
                            {playlist.itemCount} videos
                          </span>
                        </div>
                      </div>
                      <h3 className="text-[15px] font-semibold text-[#0f0f0f] mt-2 line-clamp-2">
                        {playlist.title}
                      </h3>
                      <p className="text-[12px] text-[#606060] mt-0.5">
                        View playlist on YouTube
                      </p>
                    </a>
                  ))}
                </div>
              )}
            </section>
          )}

          {activeTab === 'posts' && (
            <section className="px-4 md:px-0">
              {channel.posts.length === 0 ? (
                <div className="py-10 px-6 text-center bg-[#f2f2f2] rounded-2xl">
                  <p className="text-[14px] font-medium text-[#0f0f0f]">
                    No public community posts available
                  </p>
                  <p className="text-[13px] text-[#606060] mt-1">
                    The official YouTube Data API v3 does not expose Community tab posts for imported channels.
                  </p>
                </div>
              ) : (
                <div className="max-w-2xl divide-y divide-[#e5e5e5]">
                  {channel.posts.map((post) => (
                    <article key={post.id} className="py-5 first:pt-1">
                      <div className="flex items-center gap-3 mb-3">
                        <span className="w-9 h-9 rounded-full overflow-hidden shrink-0 ring-1 ring-[#e5e5e5]">
                          <MediaImage
                            src={channel.avatar}
                            alt={channel.title}
                            variant="avatar"
                            fallbackLabel={channel.title}
                            className="w-full h-full object-cover"
                          />
                        </span>
                        <div>
                          <p className="text-[14px] font-semibold text-[#0f0f0f]">
                            {channel.title}
                          </p>
                          <p className="text-[12px] text-[#606060]">
                            {formatRelativeDate(post.publishedAt)}
                          </p>
                        </div>
                      </div>
                      <p className="text-[14px] text-[#0f0f0f] leading-relaxed">{post.text}</p>
                      {post.image && (
                        <div className="mt-3 rounded-2xl overflow-hidden aspect-video bg-[#f2f2f2]">
                          <MediaImage
                            src={post.image}
                            alt={post.text.slice(0, 60)}
                            className="w-full h-full object-cover"
                          />
                        </div>
                      )}
                      <p className="mt-3 text-[12px] text-[#606060] tabular-nums">
                        {formatCompactCount(post.likeCount)} likes · {formatCompactCount(post.commentCount)} comments
                      </p>
                    </article>
                  ))}
                </div>
              )}
            </section>
          )}
        </div>
      </main>
    </div>
  );
}
