import {useCallback, useEffect, useMemo, useState} from 'react';
import {BottomNav, DesktopSidebar} from './components/BottomNav';
import {ChannelView} from './components/ChannelView';
import {HomeView} from './components/HomeView';
import {ImportView} from './components/ImportView';
import {ProfileView} from './components/ProfileView';
import {
  AboutChannelSheet,
  AccountsSwitcherSheet,
  AnalyticsSheet,
  EditChannelSheet,
  NotificationsSheet,
  PremiumInfoSheet,
  SearchModal,
  SettingsSheet,
  VideoDetailModal,
} from './components/SheetsAndModals';
import {ShortsView} from './components/ShortsView';
import {DEMO_CHANNELS} from './data/demoChannels';
import {useLocalStore} from './hooks/useLocalStore';
import {useRouter} from './hooks/useRouter';
import type {ApiHealthStatus, ChannelProfile, ChannelVideo} from './types/youtube';

// Capacitor Android runs the web app on https://localhost. Route API calls
// to the deployed backend there; regular web deployments remain same-origin.
const API_BASE_URL =
  window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1'
    ? 'https://youtube-white-clone.onrender.com'
    : '';

export default function App() {
  const {route, navigate, goBack} = useRouter();
  const store = useLocalStore();

  const [apiHealth, setApiHealth] = useState<ApiHealthStatus | null>(null);
  const [refreshingChannel, setRefreshingChannel] = useState(false);
  const [homeRefreshTick, setHomeRefreshTick] = useState(0);
  const [toast, setToast] = useState<string | null>(null);

  // Modal & sheet state
  const [accountsOpen, setAccountsOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [premiumOpen, setPremiumOpen] = useState(false);
  const [analyticsOpen, setAnalyticsOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [aboutOpen, setAboutOpen] = useState(false);
  const [selectedVideo, setSelectedVideo] = useState<ChannelVideo | null>(null);

  const showToast = useCallback((message: string) => {
    setToast(message);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 2800);
    return () => window.clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    let active = true;
    fetch(`${API_BASE_URL}/api/health`)
      .then((res) => res.json())
      .then((data: ApiHealthStatus) => {
        if (active && typeof data?.apiConfigured === 'boolean') {
          setApiHealth({ok: Boolean(data.ok), apiConfigured: data.apiConfigured});
        }
      })
      .catch(() => {
        if (active) setApiHealth({ok: false, apiConfigured: false});
      });
    return () => {
      active = false;
    };
  }, []);

  const importPublicChannel = useCallback(
    async (
      url: string,
    ): Promise<{
      ok: boolean;
      code?: string;
      message?: string;
      channel?: ChannelProfile;
    }> => {
      try {
        const response = await fetch(`${API_BASE_URL}/api/youtube/import`, {
          method: 'POST',
          headers: {'Content-Type': 'application/json'},
          body: JSON.stringify({url}),
        });
        const data = await response.json();

        if (!response.ok || !data?.ok || !data?.channel) {
          return {
            ok: false,
            code: data?.code || 'IMPORT_FAILED',
            message:
              data?.message ||
              'Unable to import this channel right now. Please try again.',
          };
        }

        const imported = data.channel as ChannelProfile;
        store.upsertChannel(imported, true);
        navigate({page: 'channel', channelId: imported.id});
        showToast(`Imported ${imported.title}`);
        return {ok: true, channel: imported};
      } catch {
        return {
          ok: false,
          code: 'NETWORK_ERROR',
          message: 'Could not reach the server endpoint. Check your connection and try again.',
        };
      }
    },
    [navigate, showToast, store],
  );

  const handleLoadDemo = useCallback(
    (sample: ChannelProfile) => {
      store.upsertChannel(sample, true);
      navigate({page: 'channel', channelId: sample.id});
      showToast(`Opened sample channel: ${sample.title}`);
    },
    [navigate, showToast, store],
  );

  const handleRefreshChannel = useCallback(
    async (channel: ChannelProfile) => {
      if (channel.isDemo) {
        store.upsertChannel({...channel, fetchedAt: new Date().toISOString()}, false);
        showToast('Refreshed sample demo channel');
        return;
      }
      setRefreshingChannel(true);
      const targetUrl =
        channel.channelUrl || `https://www.youtube.com/channel/${channel.id}`;
      const res = await importPublicChannel(targetUrl);
      setRefreshingChannel(false);
      if (!res.ok) {
        showToast(res.message || 'Could not refresh channel data');
      }
    },
    [importPublicChannel, showToast, store],
  );

  const handleRemoveChannel = useCallback(
    (channelId: string) => {
      if (store.channels.length <= 1) {
        showToast('Keep at least one saved channel');
        return;
      }
      const target = store.channels.find((c) => c.id === channelId);
      store.removeChannel(channelId);
      showToast(target ? `Removed ${target.title}` : 'Removed channel');
      if (route.page === 'channel' && route.channelId === channelId) {
        navigate({page: 'profile'}, true);
      }
    },
    [navigate, route, showToast, store],
  );

  const handleSelectVideo = useCallback(
    (video: ChannelVideo) => {
      store.recordHistory(video);
      setSelectedVideo(video);
    },
    [store],
  );

  const handleCopyLink = useCallback(
    (url: string) => {
      navigator.clipboard?.writeText(url).then(
        () => showToast('Link copied to clipboard'),
        () => showToast('Copy unavailable in this browser'),
      );
    },
    [showToast],
  );

  const likedIds = useMemo(
    () => new Set(store.likedVideos.map((v) => v.id)),
    [store.likedVideos],
  );

  const savedIds = useMemo(
    () => new Set(store.savedVideos.map((v) => v.id)),
    [store.savedVideos],
  );

  const savedChannelIds = useMemo(
    () => new Set(store.channels.map((c) => c.id)),
    [store.channels],
  );

  const currentChannel =
    route.page === 'channel'
      ? store.channels.find((c) => c.id === route.channelId) ?? store.activeChannel
      : store.activeChannel;

  const handleNavigate = useCallback(
    (next: typeof route) => {
      if (next.page === 'home' && route.page === 'home') {
        setHomeRefreshTick((prev) => prev + 1);
        return;
      }
      navigate(next);
    },
    [navigate, route.page],
  );

  return (
    <div className="min-h-screen bg-white text-[#0f0f0f]">
      <DesktopSidebar
        route={route}
        activeChannel={store.activeChannel}
        savedChannelsCount={store.channels.length}
        onNavigate={handleNavigate}
      />

      <div className="md:pl-[236px]">
        {route.page === 'home' && (
          <HomeView
            savedChannels={store.channels}
            unreadCount={store.unreadCount}
            refreshSignal={homeRefreshTick}
            onOpenImport={() => navigate({page: 'import'})}
            onOpenNotifications={() => setNotificationsOpen(true)}
            onOpenSearch={() => setSearchOpen(true)}
            onOpenSavedChannel={(channelId) => navigate({page: 'channel', channelId})}
            onSelectVideo={handleSelectVideo}
          />
        )}

        {route.page === 'shorts' && (
          <ShortsView
            activeChannel={store.activeChannel}
            likedIds={likedIds}
            onSelectVideo={handleSelectVideo}
            onToggleLike={(video) => {
              store.toggleLikeVideo(video);
              showToast(likedIds.has(video.id) ? 'Removed from Liked videos' : 'Added to Liked videos');
            }}
            onOpenChannel={(channelId) => navigate({page: 'channel', channelId})}
            onOpenSearch={() => setSearchOpen(true)}
          />
        )}

        {route.page === 'import' && (
          <ImportView
            apiHealth={apiHealth}
            channels={store.channels}
            demoChannels={DEMO_CHANNELS}
            onBack={() => goBack({page: 'home'})}
            onImportChannel={importPublicChannel}
            onLoadDemo={handleLoadDemo}
            onOpenChannel={(channelId) => {
              store.setActiveChannel(channelId);
              navigate({page: 'channel', channelId});
            }}
            onRefreshChannel={handleRefreshChannel}
            onRemoveChannel={handleRemoveChannel}
          />
        )}

        {route.page === 'profile' && (
          <ProfileView
            activeChannel={store.activeChannel}
            history={store.history}
            likedVideos={store.likedVideos}
            savedVideos={store.savedVideos}
            unreadCount={store.unreadCount}
            onOpenAccountsSheet={() => setAccountsOpen(true)}
            onOpenNotifications={() => setNotificationsOpen(true)}
            onOpenSearch={() => setSearchOpen(true)}
            onOpenSettings={() => setSettingsOpen(true)}
            onViewChannel={(channelId) => navigate({page: 'channel', channelId})}
            onOpenPremium={() => setPremiumOpen(true)}
            onSelectVideo={handleSelectVideo}
            onOpenHistoryVideoMenu={handleSelectVideo}
          />
        )}

        {route.page === 'channel' && (
          <ChannelView
            channel={currentChannel}
            savedChannels={store.channels}
            refreshing={refreshingChannel}
            onBack={() => goBack({page: 'profile'})}
            onOpenSearch={() => setSearchOpen(true)}
            onOpenAnalytics={() => setAnalyticsOpen(true)}
            onOpenEdit={() => setEditOpen(true)}
            onOpenAbout={() => setAboutOpen(true)}
            onRefresh={() => handleRefreshChannel(currentChannel)}
            onRemoveChannel={() => handleRemoveChannel(currentChannel.id)}
            onSelectVideo={handleSelectVideo}
            canRemove={store.channels.length > 1}
          />
        )}
      </div>

      <BottomNav
        route={route}
        activeChannel={store.activeChannel}
        savedChannelsCount={store.channels.length}
        onNavigate={handleNavigate}
      />

      {/* Sheets & Modals */}
      <AccountsSwitcherSheet
        open={accountsOpen}
        onClose={() => setAccountsOpen(false)}
        channels={store.channels}
        activeChannelId={store.activeChannelId}
        onSwitchChannel={(id) => {
          store.setActiveChannel(id);
          const ch = store.channels.find((c) => c.id === id);
          if (ch) showToast(`Switched to ${ch.title}`);
        }}
        onViewChannel={(channelId) => navigate({page: 'channel', channelId})}
        onOpenImport={() => navigate({page: 'import'})}
        onRefreshChannel={handleRefreshChannel}
        onRemoveChannel={handleRemoveChannel}
      />

      <VideoDetailModal
        video={selectedVideo}
        isLiked={selectedVideo ? likedIds.has(selectedVideo.id) : false}
        isSaved={selectedVideo ? savedIds.has(selectedVideo.id) : false}
        savedChannelIds={savedChannelIds}
        onClose={() => setSelectedVideo(null)}
        onToggleLike={(video) => {
          store.toggleLikeVideo(video);
          showToast(likedIds.has(video.id) ? 'Removed from Liked videos' : 'Added to Liked videos');
        }}
        onToggleSave={(video) => {
          store.toggleSaveVideo(video);
          showToast(savedIds.has(video.id) ? 'Removed from saved list' : 'Saved locally');
        }}
        onOpenChannel={(channelId) => navigate({page: 'channel', channelId})}
      />

      <SearchModal
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        channels={store.channels}
        onSelectChannel={(channelId) => navigate({page: 'channel', channelId})}
        onSelectVideo={handleSelectVideo}
      />

      <NotificationsSheet
        open={notificationsOpen}
        onClose={() => setNotificationsOpen(false)}
        notifications={store.notifications}
        onMarkAllRead={() => {
          store.markAllNotificationsRead();
          showToast('All notifications marked read');
        }}
        onOpenChannel={(channelId) => {
          store.setActiveChannel(channelId);
          navigate({page: 'channel', channelId});
        }}
      />

      <SettingsSheet
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        apiHealth={apiHealth}
        onResetDemo={() => {
          store.resetDemoData();
          showToast('Reset to sample demo channels');
        }}
        onOpenImport={() => navigate({page: 'import'})}
      />

      <AnalyticsSheet
        open={analyticsOpen}
        onClose={() => setAnalyticsOpen(false)}
        channel={currentChannel}
      />

      <EditChannelSheet
        key={currentChannel.id + String(editOpen)}
        open={editOpen}
        onClose={() => setEditOpen(false)}
        channel={currentChannel}
        onSave={(patch) => {
          store.updateChannelLocalMeta(currentChannel.id, patch);
          showToast('Channel details saved locally');
        }}
      />

      <AboutChannelSheet
        open={aboutOpen}
        onClose={() => setAboutOpen(false)}
        channel={currentChannel}
        onCopyLink={handleCopyLink}
      />

      <PremiumInfoSheet
        open={premiumOpen}
        onClose={() => setPremiumOpen(false)}
      />

      {/* Minimal feedback toast */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-[72px] md:bottom-6 left-1/2 -translate-x-1/2 z-[60] max-w-[90vw] px-4 py-2.5 rounded-xl bg-[#0f0f0f] text-white text-[13px] font-medium shadow-lg whitespace-nowrap truncate"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
