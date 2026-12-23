import {
  Bell,
  ChevronDown,
  ChevronRight,
  MoreHorizontal,
  PlaySquare,
  Search,
  Settings,
  ThumbsUp,
} from 'lucide-react';
import {useMemo, useState} from 'react';
import type {
  ChannelProfile,
  ChannelVideo,
  HistoryEntry,
  LibraryFilter,
} from '../types/youtube';
import {ShortsFilledIcon} from './BrandMark';
import {MediaImage} from './MediaImage';

interface ProfileViewProps {
  activeChannel: ChannelProfile;
  history: HistoryEntry[];
  likedVideos: ChannelVideo[];
  savedVideos: ChannelVideo[];
  unreadCount: number;
  onOpenAccountsSheet: () => void;
  onOpenNotifications: () => void;
  onOpenSearch: () => void;
  onOpenSettings: () => void;
  onViewChannel: (channelId: string) => void;
  onOpenPremium: () => void;
  onSelectVideo: (video: ChannelVideo) => void;
  onOpenHistoryVideoMenu: (video: ChannelVideo) => void;
}

export function ProfileView({
  activeChannel,
  history,
  likedVideos,
  savedVideos,
  unreadCount,
  onOpenAccountsSheet,
  onOpenNotifications,
  onOpenSearch,
  onOpenSettings,
  onViewChannel,
  onOpenPremium,
  onSelectVideo,
  onOpenHistoryVideoMenu,
}: ProfileViewProps) {
  const [libraryFilter, setLibraryFilter] = useState<LibraryFilter>('recent');
  const [sortOldest, setSortOldest] = useState(false);

  // Profile screen strictly shows ONLY your own active channel's content.
  const channelHistory = useMemo(
    () => history.filter((entry) => entry.video.channelId === activeChannel.id),
    [history, activeChannel.id],
  );

  const playlists = useMemo(
    () =>
      activeChannel.playlists.map((pl) => ({
        ...pl,
        channelId: activeChannel.id,
        channelTitle: activeChannel.title,
      })),
    [activeChannel],
  );

  const visibleSaved = useMemo(
    () => (sortOldest ? [...savedVideos].reverse() : savedVideos),
    [savedVideos, sortOldest],
  );

  const yourVideosPreview =
    activeChannel.videos[0]?.thumbnail || activeChannel.allUploads[0]?.thumbnail;
  const likedPreview = likedVideos[0]?.thumbnail || activeChannel.shorts[0]?.thumbnail;

  return (
    <div className="min-h-screen bg-white pb-24 md:pb-12">
      {/* Top Bar matching Reference Screenshot 1 */}
      <header className="sticky top-0 z-20 bg-white/95 backdrop-blur-sm px-4 h-[58px] flex items-center justify-between gap-3 md:max-w-5xl md:mx-auto md:px-8">
        <button
          type="button"
          onClick={onOpenAccountsSheet}
          className="inline-flex items-center gap-1.5 h-[40px] pl-4 pr-3 rounded-full bg-[#f2f2f2] hover:bg-[#e5e5e5] text-[15px] font-medium text-[#0f0f0f] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          aria-label="Switch saved channel account"
        >
          <span>Accounts</span>
          <ChevronDown className="w-4 h-4 text-[#0f0f0f]" strokeWidth={2} />
        </button>

        <div className="flex items-center gap-0.5 shrink-0">
          <button
            type="button"
            onClick={onOpenNotifications}
            className="relative w-11 h-11 rounded-full flex items-center justify-center hover:bg-[#f2f2f2] transition-colors text-[#0f0f0f] cursor-pointer"
            aria-label="Notifications"
          >
            <Bell className="w-[23px] h-[23px]" strokeWidth={1.8} />
            {unreadCount > 0 && (
              <span className="absolute top-1.5 right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#ff0033] text-white text-[10px] font-bold flex items-center justify-center border-2 border-white tabular-nums">
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={onOpenSearch}
            className="w-11 h-11 rounded-full flex items-center justify-center hover:bg-[#f2f2f2] transition-colors text-[#0f0f0f] cursor-pointer"
            aria-label="Search imported channels"
          >
            <Search className="w-[23px] h-[23px]" strokeWidth={1.8} />
          </button>

          <button
            type="button"
            onClick={onOpenSettings}
            className="w-11 h-11 rounded-full flex items-center justify-center hover:bg-[#f2f2f2] transition-colors text-[#0f0f0f] cursor-pointer"
            aria-label="Settings"
          >
            <Settings className="w-[23px] h-[23px]" strokeWidth={1.8} />
          </button>
        </div>
      </header>

      <main className="md:max-w-5xl md:mx-auto md:px-8">
        {/* Channel Profile Header matching Reference Screenshot 1 */}
        <section className="px-4 md:px-0 pt-3 pb-4">
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => onViewChannel(activeChannel.id)}
              className="w-[78px] h-[78px] sm:w-[92px] sm:h-[92px] rounded-full overflow-hidden shrink-0 ring-1 ring-[#e5e5e5] cursor-pointer"
              aria-label={`Open ${activeChannel.title} channel`}
            >
              <MediaImage
                src={activeChannel.avatar}
                alt={activeChannel.title}
                variant="avatar"
                fallbackLabel={activeChannel.title}
                className="w-full h-full object-cover"
              />
            </button>

            <div className="min-w-0 flex-1">
              <h1 className="text-[26px] sm:text-[30px] font-bold tracking-tight text-[#0f0f0f] leading-[1.12] truncate">
                {activeChannel.title}
              </h1>
              <p className="text-[14px] text-[#606060] mt-1 truncate">
                {activeChannel.handle || 'Public channel'}
                {activeChannel.isDemo ? ' · Sample' : ''}
              </p>
            </div>
          </div>

          {/* Two equal pill buttons side-by-side */}
          <div className="grid grid-cols-2 gap-3 mt-5 max-w-md">
            <button
              type="button"
              onClick={() => onViewChannel(activeChannel.id)}
              className="h-[44px] px-4 rounded-full bg-[#0f0f0f] hover:bg-[#272727] text-white text-[14px] font-semibold transition-colors whitespace-nowrap cursor-pointer"
            >
              View channel
            </button>
            <button
              type="button"
              onClick={onOpenPremium}
              className="h-[44px] px-4 rounded-full bg-[#f2f2f2] hover:bg-[#e5e5e5] text-[#0f0f0f] text-[14px] font-semibold transition-colors whitespace-nowrap cursor-pointer"
            >
              Get Premium
            </button>
          </div>
        </section>

        {/* History Horizontal Scroll Section */}
        <section className="pt-4 pb-2" aria-label="History">
          <div className="px-4 md:px-0 flex items-center justify-between mb-3">
            <button
              type="button"
              onClick={() => {
                if (channelHistory[0]) onSelectVideo(channelHistory[0].video);
              }}
              className="inline-flex items-center gap-1 text-[21px] font-bold tracking-tight text-[#0f0f0f] cursor-pointer"
            >
              <span>History</span>
              <ChevronRight className="w-5 h-5 text-[#606060]" strokeWidth={2.2} />
            </button>
          </div>

          {channelHistory.length === 0 ? (
            <div className="px-4 md:px-0">
              <p className="text-[14px] text-[#606060] py-6 bg-[#f2f2f2] rounded-2xl text-center">
                Videos you preview from {activeChannel.title} will appear here.
              </p>
            </div>
          ) : (
            <div className="flex gap-3 overflow-x-auto no-scrollbar px-4 md:px-0 pb-2 snap-x">
              {channelHistory.map((entry) => (
                <article
                  key={`${entry.video.id}-${entry.watchedAt}`}
                  className="w-[172px] sm:w-[204px] shrink-0 snap-start"
                >
                  <button
                    type="button"
                    onClick={() => onSelectVideo(entry.video)}
                    className="relative w-full aspect-video rounded-xl overflow-hidden bg-[#f2f2f2] block text-left cursor-pointer"
                  >
                    <MediaImage
                      src={entry.video.thumbnail}
                      alt={entry.video.title}
                      fallbackLabel={entry.video.title}
                      className="w-full h-full object-cover"
                    />
                    {entry.video.isShort ? (
                      <span
                        className="absolute bottom-2 right-2 w-7 h-7 rounded-full bg-black/75 text-white flex items-center justify-center"
                        aria-label="Short video"
                      >
                        <ShortsFilledIcon className="w-4 h-4" />
                      </span>
                    ) : entry.video.durationLabel ? (
                      <span className="absolute bottom-1.5 right-1.5 px-1.5 py-0.5 rounded bg-black/80 text-white text-[11px] font-medium tabular-nums">
                        {entry.video.durationLabel}
                      </span>
                    ) : null}
                  </button>

                  <div className="flex items-start justify-between gap-1 mt-2">
                    <button
                      type="button"
                      onClick={() => onSelectVideo(entry.video)}
                      className="text-left min-w-0 flex-1 cursor-pointer"
                    >
                      <h3 className="text-[14px] font-semibold text-[#0f0f0f] leading-[1.28] line-clamp-2">
                        {entry.video.title}
                      </h3>
                      <p className="text-[12px] text-[#606060] mt-1 truncate">
                        {entry.video.channelTitle}
                      </p>
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenHistoryVideoMenu(entry.video)}
                      className="w-8 h-8 -mr-2 rounded-full flex items-center justify-center text-[#0f0f0f] hover:bg-[#f2f2f2] shrink-0 cursor-pointer"
                      aria-label={`More options for ${entry.video.title}`}
                    >
                      <MoreHorizontal className="w-4 h-4" />
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        {/* Library Section matching Reference Screenshot 1 */}
        <section className="px-4 md:px-0 pt-5 pb-4" aria-label="Library">
          <h2 className="text-[21px] font-bold tracking-tight text-[#0f0f0f] mb-3.5">
            Library
          </h2>

          {/* Interactive Library Chips */}
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1 mb-4">
            <button
              type="button"
              onClick={() => {
                if (libraryFilter === 'recent') {
                  setSortOldest((prev) => !prev);
                } else {
                  setLibraryFilter('recent');
                }
              }}
              className={`h-[38px] px-4 rounded-xl text-[14px] font-medium inline-flex items-center gap-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                libraryFilter === 'recent'
                  ? 'bg-[#0f0f0f] text-white'
                  : 'bg-[#f2f2f2] text-[#0f0f0f] hover:bg-[#e5e5e5]'
              }`}
            >
              <span>{sortOldest && libraryFilter === 'recent' ? 'Oldest' : 'Recent'}</span>
              <ChevronDown className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => setLibraryFilter('downloaded')}
              className={`h-[38px] px-4 rounded-xl text-[14px] font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                libraryFilter === 'downloaded'
                  ? 'bg-[#0f0f0f] text-white'
                  : 'bg-[#f2f2f2] text-[#0f0f0f] hover:bg-[#e5e5e5]'
              }`}
            >
              Downloaded
            </button>

            <button
              type="button"
              onClick={() => setLibraryFilter('playlists')}
              className={`h-[38px] px-4 rounded-xl text-[14px] font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                libraryFilter === 'playlists'
                  ? 'bg-[#0f0f0f] text-white'
                  : 'bg-[#f2f2f2] text-[#0f0f0f] hover:bg-[#e5e5e5]'
              }`}
            >
              Playlists
            </button>
          </div>

          {/* Stacked Thumbnail List Rows */}
          <div className="space-y-4 md:grid md:grid-cols-2 md:gap-5 md:space-y-0">
            {libraryFilter === 'recent' && (
              <>
                <button
                  type="button"
                  onClick={() => onViewChannel(activeChannel.id)}
                  className="w-full flex items-center gap-4 text-left group cursor-pointer"
                >
                  <div className="relative w-[148px] sm:w-[164px] shrink-0 pt-2">
                    <div className="absolute top-0 left-3 right-3 h-3 rounded-t-lg bg-[#d4d4d4]" />
                    <div className="relative aspect-video rounded-xl overflow-hidden bg-[#1e293b]">
                      <MediaImage
                        src={yourVideosPreview}
                        alt="Your videos"
                        fallbackLabel={activeChannel.title}
                        className="w-full h-full object-cover opacity-80 group-hover:scale-[1.03] transition-transform"
                      />
                      <span className="absolute inset-0 bg-black/25 flex items-center justify-center">
                        <span className="w-11 h-11 rounded-xl bg-white/95 text-[#0f0f0f] flex items-center justify-center shadow-sm">
                          <PlaySquare className="w-5 h-5" strokeWidth={2} />
                        </span>
                      </span>
                    </div>
                  </div>
                  <div className="min-w-0 flex-1">
                    <h3 className="text-[16px] font-semibold text-[#0f0f0f]">Your videos</h3>
                    <p className="text-[13px] text-[#606060] mt-0.5 tabular-nums">
                      {activeChannel.allUploads.length} public uploads
                    </p>
                  </div>
                  <MoreHorizontal className="w-5 h-5 text-[#606060] shrink-0" />
                </button>

                <button
                  type="button"
                  onClick={() => {
                    if (likedVideos[0]) onSelectVideo(likedVideos[0]);
                  }}
                  className="w-full flex items-center gap-4 text-left group cursor-pointer"
                >
                  <div className="relative w-[148px] sm:w-[164px] shrink-0 pt-2">
                    <div className="absolute top-0 left-3 right-3 h-3 rounded-t-lg bg-[#d4d4d4]" />
                    <div className="relative aspect-video rounded-xl overflow-hidden bg-[#1f2937]">
                      <MediaImage
                        src={likedPreview}
                        alt="Liked videos"
                        fallbackLabel="Liked videos"
                        className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform"
                      />
                      <span className="absolute bottom-2 right-2 w-8 h-8 rounded-full bg-black/75 text-white flex items-center justify-center">
                        <ThumbsUp className="w-4 h-4" strokeWidth={2} />
                      </span>
                    </div>
                  </div>
                  <div className="min-w-0 flex-1">
                    <h3 className="text-[16px] font-semibold text-[#0f0f0f]">Liked videos</h3>
                    <p className="text-[13px] text-[#606060] mt-0.5 tabular-nums">
                      Private · {likedVideos.length} saved
                    </p>
                  </div>
                  <MoreHorizontal className="w-5 h-5 text-[#606060] shrink-0" />
                </button>
              </>
            )}

            {libraryFilter === 'downloaded' &&
              (visibleSaved.length === 0 ? (
                <p className="text-[14px] text-[#606060] py-6 bg-[#f2f2f2] rounded-2xl text-center col-span-2">
                  No saved items yet. Tap the bookmark button on any video to save it locally.
                </p>
              ) : (
                visibleSaved.map((video) => (
                  <button
                    key={video.id}
                    type="button"
                    onClick={() => onSelectVideo(video)}
                    className="w-full flex items-center gap-4 text-left group cursor-pointer"
                  >
                    <div className="relative w-[148px] sm:w-[164px] shrink-0 aspect-video rounded-xl overflow-hidden bg-[#f2f2f2]">
                      <MediaImage
                        src={video.thumbnail}
                        alt={video.title}
                        fallbackLabel={video.title}
                        className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform"
                      />
                      <span className="absolute bottom-1.5 right-1.5 px-1.5 py-0.5 rounded bg-black/80 text-white text-[11px] font-medium tabular-nums">
                        {video.durationLabel}
                      </span>
                    </div>
                    <div className="min-w-0 flex-1">
                      <h3 className="text-[15px] font-semibold text-[#0f0f0f] line-clamp-2">
                        {video.title}
                      </h3>
                      <p className="text-[13px] text-[#606060] mt-1 truncate">
                        {video.channelTitle} · Saved locally
                      </p>
                    </div>
                  </button>
                ))
              ))}

            {libraryFilter === 'playlists' &&
              (playlists.length === 0 ? (
                <p className="text-[14px] text-[#606060] py-6 bg-[#f2f2f2] rounded-2xl text-center col-span-2">
                  No playlists available across your saved channels yet.
                </p>
              ) : (
                playlists.map((playlist) => (
                  <button
                    key={`${playlist.channelId}-${playlist.id}`}
                    type="button"
                    onClick={() => onViewChannel(playlist.channelId)}
                    className="w-full flex items-center gap-4 text-left group cursor-pointer"
                  >
                    <div className="relative w-[148px] sm:w-[164px] shrink-0 pt-2">
                      <div className="absolute top-0 left-3 right-3 h-3 rounded-t-lg bg-[#d4d4d4]" />
                      <div className="relative aspect-video rounded-xl overflow-hidden bg-[#f2f2f2]">
                        <MediaImage
                          src={playlist.thumbnail}
                          alt={playlist.title}
                          fallbackLabel={playlist.title}
                          className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform"
                        />
                        <span className="absolute bottom-1.5 right-1.5 px-1.5 py-0.5 rounded bg-black/80 text-white text-[11px] font-medium tabular-nums">
                          {playlist.itemCount} videos
                        </span>
                      </div>
                    </div>
                    <div className="min-w-0 flex-1">
                      <h3 className="text-[15px] font-semibold text-[#0f0f0f] line-clamp-2">
                        {playlist.title}
                      </h3>
                      <p className="text-[13px] text-[#606060] mt-1 truncate">
                        {playlist.channelTitle}
                      </p>
                    </div>
                  </button>
                ))
              ))}
          </div>
        </section>
      </main>
    </div>
  );
}
