import {AlertCircle, ArrowRight, CheckCircle2, Info, Link2, Loader2} from 'lucide-react';
import {useState, type FormEvent} from 'react';
import type {ApiHealthStatus, ChannelProfile} from '../types/youtube';
import {validateChannelUrlInput} from '../utils/format';

interface ImportChannelBarProps {
  apiHealth: ApiHealthStatus | null;
  onImport: (url: string) => Promise<{
    ok: boolean;
    code?: string;
    message?: string;
    channel?: ChannelProfile;
  }>;
  onLoadDemo: (channel: ChannelProfile) => void;
  demoChannels: ChannelProfile[];
  compact?: boolean;
}

const EXAMPLE_LINKS = [
  'youtube.com/@mkbhd',
  'youtube.com/@GoogleDevelopers',
  'youtube.com/channel/UC_x5XG1OV2P6uZZ5FSM9Ttw',
];

export function ImportChannelBar({
  apiHealth,
  onImport,
  onLoadDemo,
  demoChannels,
  compact = false,
}: ImportChannelBarProps) {
  const [urlInput, setUrlInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: 'error' | 'api_missing' | 'success';
    text: string;
  } | null>(null);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    const check = validateChannelUrlInput(urlInput);
    if (!check.valid) {
      setFeedback({type: 'error', text: check.message || 'Enter a valid YouTube channel URL.'});
      return;
    }

    setLoading(true);
    setFeedback(null);
    const result = await onImport(urlInput.trim());
    setLoading(false);

    if (result.ok && result.channel) {
      setUrlInput('');
      setFeedback({
        type: 'success',
        text: `Imported ${result.channel.title}. Opening channel profile.`,
      });
    } else if (result.code === 'API_KEY_MISSING') {
      setFeedback({
        type: 'api_missing',
        text:
          result.message ||
          'YouTube Data API v3 key is not configured on the server yet. Add YOUTUBE_API_KEY in server secrets, or load a sample channel in Demo Mode below.',
      });
    } else {
      setFeedback({
        type: 'error',
        text: result.message || 'Could not import that channel. Check the link and try again.',
      });
    }
  };

  const apiMissing = apiHealth !== null && !apiHealth.apiConfigured;

  return (
    <section
      aria-label="Import YouTube Channel"
      className={
        compact
          ? 'bg-[#f2f2f2] rounded-2xl p-3.5 sm:p-4'
          : 'bg-[#f2f2f2] rounded-3xl p-4 sm:p-6'
      }
    >
      <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
        <div className="min-w-0">
          <h2 className={`${compact ? 'text-[15px]' : 'text-[20px]'} font-bold text-[#0f0f0f] tracking-tight`}>
            {compact ? 'Import a public YouTube channel' : 'Paste YouTube Channel URL'}
          </h2>
          {!compact && (
            <p className="text-[13px] text-[#606060] mt-0.5 leading-relaxed">
              Supports <span className="text-[#0f0f0f] font-medium">/@handle</span>,{' '}
              <span className="text-[#0f0f0f] font-medium">/channel/ID</span>,{' '}
              <span className="text-[#0f0f0f] font-medium">/c/NAME</span>, and{' '}
              <span className="text-[#0f0f0f] font-medium">/user/USERNAME</span>.
            </p>
          )}
        </div>
        <span className="text-[12px] text-[#606060] whitespace-nowrap">
          {apiHealth === null
            ? 'Checking API'
            : apiHealth.apiConfigured
              ? 'Live API connected'
              : 'Demo mode ready'}
        </span>
      </div>

      <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-2.5">
        <label className="relative flex-1 min-w-0">
          <span className="sr-only">Paste YouTube Channel URL</span>
          <Link2
            className="w-[18px] h-[18px] text-[#606060] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            strokeWidth={1.8}
          />
          <input
            type="text"
            value={urlInput}
            onChange={(e) => {
              setUrlInput(e.target.value);
              if (feedback) setFeedback(null);
            }}
            placeholder="Paste YouTube Channel URL"
            inputMode="url"
            autoComplete="off"
            spellCheck={false}
            className="w-full h-[46px] pl-10 pr-4 rounded-full bg-white text-[14px] text-[#0f0f0f] placeholder:text-[#606060] border border-[#e5e5e5] focus:outline-none focus:ring-2 focus:ring-[#0f0f0f]/20 focus:border-[#0f0f0f] transition-colors"
          />
        </label>

        <button
          type="submit"
          disabled={loading}
          className="h-[46px] px-5 rounded-full bg-[#0f0f0f] text-white text-[14px] font-semibold inline-flex items-center justify-center gap-2 hover:bg-[#272727] active:scale-[0.99] transition-all disabled:opacity-60 whitespace-nowrap shrink-0 cursor-pointer"
        >
          {loading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Importing</span>
            </>
          ) : (
            <>
              <span>Import Channel</span>
              <ArrowRight className="w-4 h-4" />
            </>
          )}
        </button>
      </form>

      {!compact && (
        <div className="flex flex-wrap items-center gap-2 mt-3">
          <span className="text-[12px] text-[#606060]">Examples:</span>
          {EXAMPLE_LINKS.map((example) => (
            <button
              key={example}
              type="button"
              onClick={() => {
                setUrlInput(`https://${example}`);
                setFeedback(null);
              }}
              className="text-[12px] font-medium text-[#0f0f0f] bg-white hover:bg-[#e5e5e5] px-3 py-1.5 rounded-full transition-colors cursor-pointer"
            >
              {example}
            </button>
          ))}
        </div>
      )}

      {feedback && (
        <div
          role={feedback.type === 'error' ? 'alert' : 'status'}
          className={`mt-3 rounded-2xl p-3.5 text-[13px] leading-relaxed flex items-start gap-2.5 ${
            feedback.type === 'success'
              ? 'bg-white text-[#0f0f0f] border border-[#e5e5e5]'
              : feedback.type === 'api_missing'
                ? 'bg-white text-[#0f0f0f] border border-[#d4d4d4]'
                : 'bg-[#fff2f2] text-[#7f1d1d] border border-[#fecaca]'
          }`}
        >
          {feedback.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0 text-[#0f0f0f]" />
          ) : feedback.type === 'api_missing' ? (
            <Info className="w-4 h-4 mt-0.5 shrink-0 text-[#0f0f0f]" />
          ) : (
            <AlertCircle className="w-4 h-4 mt-0.5 shrink-0 text-[#b91c1c]" />
          )}
          <div className="min-w-0 flex-1">
            <p className="font-medium">{feedback.text}</p>
            {feedback.type === 'api_missing' && (
              <div className="mt-2.5">
                <p className="text-[12px] text-[#606060] mb-2">
                  Set <code className="font-mono text-[#0f0f0f] bg-[#f2f2f2] px-1.5 py-0.5 rounded">YOUTUBE_API_KEY</code> on the server to pull live public channels. Or jump straight into a sample channel:
                </p>
                <div className="flex flex-wrap gap-2">
                  {demoChannels.map((sample) => (
                    <button
                      key={sample.id}
                      type="button"
                      onClick={() => onLoadDemo(sample)}
                      className="px-3.5 py-1.5 rounded-full bg-[#f2f2f2] hover:bg-[#e5e5e5] text-[12px] font-semibold text-[#0f0f0f] transition-colors cursor-pointer"
                    >
                      Open {sample.title}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {!feedback && apiMissing && (
        <div className="mt-3 rounded-2xl bg-white border border-[#e5e5e5] p-3 text-[12px] text-[#606060] leading-relaxed flex flex-wrap items-center justify-between gap-2">
          <span>
            Live API key (<code className="font-mono text-[#0f0f0f]">YOUTUBE_API_KEY</code>) not detected on server. Browsing sample Demo Mode channels.
          </span>
          <button
            type="button"
            onClick={() => onLoadDemo(demoChannels[0])}
            className="text-[12px] font-semibold text-[#0f0f0f] underline underline-offset-2 whitespace-nowrap cursor-pointer"
          >
            Preview sample channel
          </button>
        </div>
      )}
    </section>
  );
}
