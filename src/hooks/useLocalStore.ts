import {useCallback, useEffect, useState} from 'react';
import {
  DEMO_CHANNELS,
  INITIAL_HISTORY,
  INITIAL_NOTIFICATIONS,
} from '../data/demoChannels';
import type {
  ChannelProfile,
  ChannelVideo,
  HistoryEntry,
  NotificationItem,
} from '../types/youtube';

const STORAGE_KEY = 'whitetube_studio_state_v1';

export interface PersistedState {
  channels: ChannelProfile[];
  activeChannelId: string;
  history: HistoryEntry[];
  likedVideos: ChannelVideo[];
  savedVideos: ChannelVideo[];
  notifications: NotificationItem[];
}

function defaultState(): PersistedState {
  return {
    channels: DEMO_CHANNELS,
    activeChannelId: DEMO_CHANNELS[0].id,
    history: INITIAL_HISTORY,
    likedVideos: [DEMO_CHANNELS[0].videos[0], DEMO_CHANNELS[0].shorts[0]],
    savedVideos: [DEMO_CHANNELS[0].videos[1], DEMO_CHANNELS[1].videos[0]],
    notifications: INITIAL_NOTIFICATIONS,
  };
}

function readStoredState(): PersistedState {
  if (typeof window === 'undefined') return defaultState();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultState();
    const parsed = JSON.parse(raw) as Partial<PersistedState>;
    const channels =
      Array.isArray(parsed.channels) && parsed.channels.length > 0
        ? parsed.channels
        : DEMO_CHANNELS;
    const activeChannelId =
      typeof parsed.activeChannelId === 'string' &&
      channels.some((c) => c.id === parsed.activeChannelId)
        ? parsed.activeChannelId
        : channels[0].id;
    return {
      channels,
      activeChannelId,
      history: Array.isArray(parsed.history) ? parsed.history : INITIAL_HISTORY,
      likedVideos: Array.isArray(parsed.likedVideos) ? parsed.likedVideos : [],
      savedVideos: Array.isArray(parsed.savedVideos) ? parsed.savedVideos : [],
      notifications: Array.isArray(parsed.notifications)
        ? parsed.notifications
        : INITIAL_NOTIFICATIONS,
    };
  } catch {
    return defaultState();
  }
}

export function useLocalStore() {
  const [state, setState] = useState<PersistedState>(() => readStoredState());

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors gracefully.
    }
  }, [state]);

  const upsertChannel = useCallback((channel: ChannelProfile, setActive = true) => {
    setState((prev) => {
      const existingIndex = prev.channels.findIndex((c) => c.id === channel.id);
      const nextChannels =
        existingIndex >= 0
          ? prev.channels.map((c, idx) =>
              idx === existingIndex
                ? {
                    ...channel,
                    localNote: channel.localNote ?? c.localNote,
                  }
                : c,
            )
          : [channel, ...prev.channels];

      const notification: NotificationItem = {
        id: `notif-${Date.now()}`,
        title: existingIndex >= 0 ? `Refreshed ${channel.title}` : `Imported ${channel.title}`,
        body: channel.isDemo
          ? 'Loaded sample demo channel data locally.'
          : 'Fetched latest public channel profile and uploads from YouTube Data API v3.',
        createdAt: new Date().toISOString(),
        read: false,
        channelId: channel.id,
      };

      return {
        ...prev,
        channels: nextChannels,
        activeChannelId: setActive ? channel.id : prev.activeChannelId,
        notifications: [notification, ...prev.notifications].slice(0, 25),
      };
    });
  }, []);

  const removeChannel = useCallback((channelId: string) => {
    setState((prev) => {
      if (prev.channels.length <= 1) return prev;
      const nextChannels = prev.channels.filter((c) => c.id !== channelId);
      const nextActive =
        prev.activeChannelId === channelId ? nextChannels[0].id : prev.activeChannelId;
      return {
        ...prev,
        channels: nextChannels,
        activeChannelId: nextActive,
      };
    });
  }, []);

  const setActiveChannel = useCallback((channelId: string) => {
    setState((prev) => ({
      ...prev,
      activeChannelId: channelId,
    }));
  }, []);

  const updateChannelLocalMeta = useCallback(
    (channelId: string, patch: {title?: string; localNote?: string; description?: string}) => {
      setState((prev) => ({
        ...prev,
        channels: prev.channels.map((ch) =>
          ch.id === channelId
            ? {
                ...ch,
                title: patch.title !== undefined && patch.title.trim() ? patch.title.trim() : ch.title,
                description:
                  patch.description !== undefined ? patch.description : ch.description,
                localNote: patch.localNote !== undefined ? patch.localNote : ch.localNote,
              }
            : ch,
        ),
      }));
    },
    [],
  );

  const recordHistory = useCallback((video: ChannelVideo) => {
    setState((prev) => {
      const filtered = prev.history.filter((entry) => entry.video.id !== video.id);
      return {
        ...prev,
        history: [{video, watchedAt: new Date().toISOString()}, ...filtered].slice(0, 40),
      };
    });
  }, []);

  const toggleLikeVideo = useCallback((video: ChannelVideo) => {
    setState((prev) => {
      const exists = prev.likedVideos.some((v) => v.id === video.id);
      return {
        ...prev,
        likedVideos: exists
          ? prev.likedVideos.filter((v) => v.id !== video.id)
          : [video, ...prev.likedVideos],
      };
    });
  }, []);

  const toggleSaveVideo = useCallback((video: ChannelVideo) => {
    setState((prev) => {
      const exists = prev.savedVideos.some((v) => v.id === video.id);
      return {
        ...prev,
        savedVideos: exists
          ? prev.savedVideos.filter((v) => v.id !== video.id)
          : [video, ...prev.savedVideos],
      };
    });
  }, []);

  const markAllNotificationsRead = useCallback(() => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => ({...n, read: true})),
    }));
  }, []);

  const resetDemoData = useCallback(() => {
    const fresh = defaultState();
    setState(fresh);
  }, []);

  const activeChannel =
    state.channels.find((c) => c.id === state.activeChannelId) ?? state.channels[0];

  const unreadCount = state.notifications.filter((n) => !n.read).length;

  return {
    ...state,
    activeChannel,
    unreadCount,
    upsertChannel,
    removeChannel,
    setActiveChannel,
    updateChannelLocalMeta,
    recordHistory,
    toggleLikeVideo,
    toggleSaveVideo,
    markAllNotificationsRead,
    resetDemoData,
  };
}
