import {ArrowLeft, ExternalLink, RefreshCw, Trash2} from 'lucide-react';
import {useState} from 'react';
import type {ApiHealthStatus, ChannelProfile} from '../types/youtube';
import {formatSubscribersLabel, safeExternalHref} from '../utils/format';
import {ImportChannelBar} from './ImportChannelBar';
import {MediaImage} from './MediaImage';

interface ImportViewProps {
  apiHealth: ApiHealthStatus | null;
  channels: ChannelProfile[];
  demoChannels: ChannelProfile[];
  onBack: () => void;
  onImportChannel: (url: string) => Promise<{
    ok: boolean;
    code?: string;
    message?: string;
    channel?: ChannelProfile;
  }>;
  onLoadDemo: (channel: ChannelProfile) => void;
  onOpenChannel: (channelId: string) => void;
  onRefreshChannel: (channel: ChannelProfile) => Promise<void>;
  onRemoveChannel: (channelId: string) => void;
}

export function ImportView({
  apiHealth,
  channels,
  demoChannels,
  onBack,
  onImportChannel,
  onLoadDemo,
  onOpenChannel,
  onRefreshChannel,
  onRemoveChannel,
}: ImportViewProps) {
  const [refreshingId, setRefreshingId] = useState<string | null>(null);

  const handleRefresh = async (ch: ChannelProfile) => {
    setRefreshingId(ch.id);
    await onRefreshChannel(ch);
    setRefreshingId(null);
  };

  return (
    <div className="min-h-screen bg-white pb-24 md:pb-12">
      <header className="sticky top-0 z-20 bg-white/95 backdrop-blur-sm h-[56px] px-2 sm:px-4 md:px-8 flex items-center gap-2 border-b border-[#f2f2f2]">
        <button
          type="button"
          onClick={onBack}
          className="w-11 h-11 rounded-full flex items-center justify-center hover:bg-[#f2f2f2] text-[#0f0f0f] cursor-pointer md:hidden"
          aria-label="Back"
        >
          <ArrowLeft className="w-[22px] h-[22px]" />
        </button>
        <h1 className="text-[19px] font-bold tracking-tight text-[#0f0f0f]">
          Import Channel
        </h1>
      </header>

      <main className="px-4 md:px-8 pt-5 max-w-4xl space-y-8">
        <ImportChannelBar
          apiHealth={apiHealth}
          onImport={onImportChannel}
          onLoadDemo={onLoadDemo}
          demoChannels={demoChannels}
        />

        {/* Saved Channels Management */}
        <section>
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-[18px] font-bold text-[#0f0f0f]">
              Saved channels ({channels.length})
            </h2>
          </div>

          <div className="divide-y divide-[#e5e5e5] border-t border-b border-[#e5e5e5]">
            {channels.map((ch) => (
              <div
                key={ch.id}
                className="py-3.5 flex items-center gap-3.5"
              >
                <button
                  type="button"
                  onClick={() => onOpenChannel(ch.id)}
                  className="flex items-center gap-3.5 min-w-0 flex-1 text-left cursor-pointer"
                >
                  <span className="w-12 h-12 rounded-full overflow-hidden shrink-0 ring-1 ring-[#e5e5e5]">
                    <MediaImage
                      src={ch.avatar}
                      alt={ch.title}
                      variant="avatar"
                      fallbackLabel={ch.title}
                      className="w-full h-full object-cover"
                    />
                  </span>
                  <div className="min-w-0">
                    <p className="text-[15px] font-semibold text-[#0f0f0f] truncate">
                      {ch.title}
                    </p>
                    <p className="text-[12px] text-[#606060] truncate tabular-nums">
                      {ch.handle || 'Public channel'} · {formatSubscribersLabel(ch.subscriberCount)}
                      {ch.isDemo ? ' · Sample' : ' · Live API'}
                    </p>
                  </div>
                </button>

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleRefresh(ch)}
                    disabled={refreshingId === ch.id}
                    className="w-10 h-10 rounded-full flex items-center justify-center hover:bg-[#f2f2f2] text-[#0f0f0f] disabled:opacity-50 cursor-pointer"
                    aria-label={`Refresh ${ch.title}`}
                  >
                    <RefreshCw
                      className={`w-[18px] h-[18px] ${
                        refreshingId === ch.id ? 'animate-spin' : ''
                      }`}
                    />
                  </button>
                  <a
                    href={safeExternalHref(ch.channelUrl)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-10 h-10 rounded-full flex items-center justify-center hover:bg-[#f2f2f2] text-[#0f0f0f]"
                    aria-label={`Open ${ch.title} on YouTube`}
                  >
                    <ExternalLink className="w-[18px] h-[18px]" />
                  </a>
                  {channels.length > 1 && (
                    <button
                      type="button"
                      onClick={() => onRemoveChannel(ch.id)}
                      className="w-10 h-10 rounded-full flex items-center justify-center hover:bg-[#fff2f2] text-[#b91c1c] cursor-pointer"
                      aria-label={`Remove ${ch.title}`}
                    >
                      <Trash2 className="w-[18px] h-[18px]" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Clear Server Setup Guide */}
        <section className="rounded-3xl border border-[#e5e5e5] p-5 space-y-2.5">
          <h2 className="text-[16px] font-bold text-[#0f0f0f]">
            Connecting live YouTube Data API v3
          </h2>
          <p className="text-[13px] text-[#606060] leading-relaxed">
            WhiteTube Studio keeps your API credentials strictly on the server inside{' '}
            <code className="font-mono text-[#0f0f0f] bg-[#f2f2f2] px-1.5 py-0.5 rounded">
              YOUTUBE_API_KEY
            </code>
            . Never put API keys in frontend code.
          </p>
          <ol className="text-[13px] text-[#0f0f0f] space-y-1.5 list-decimal list-inside leading-relaxed pt-1">
            <li>Enable <strong>YouTube Data API v3</strong> in Google Cloud Console.</li>
            <li>Create a server API key and save it as <code className="font-mono bg-[#f2f2f2] px-1 rounded">YOUTUBE_API_KEY</code> in your environment secrets.</li>
            <li>Restart the app and paste any public channel URL above.</li>
          </ol>
        </section>
      </main>
    </div>
  );
}
