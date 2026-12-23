export function formatCompactCount(value: number | null | undefined): string {
  if (value === null || value === undefined || !Number.isFinite(value)) {
    return '';
  }
  const abs = Math.abs(value);
  if (abs >= 1_000_000_000) {
    return `${(value / 1_000_000_000).toFixed(abs >= 10_000_000_000 ? 0 : 1).replace(/\.0$/, '')}B`;
  }
  if (abs >= 1_000_000) {
    return `${(value / 1_000_000).toFixed(abs >= 10_000_000 ? 0 : 1).replace(/\.0$/, '')}M`;
  }
  if (abs >= 1_000) {
    return `${(value / 1_000).toFixed(abs >= 10_000 ? 1 : 2).replace(/\.?0+$/, '')}k`;
  }
  return String(Math.round(value));
}

export function formatViewsLabel(views: number | null | undefined): string {
  const formatted = formatCompactCount(views);
  if (!formatted) return 'Views unavailable';
  return `${formatted} views`;
}

export function formatSubscribersLabel(subs: number | null | undefined): string {
  const formatted = formatCompactCount(subs);
  if (!formatted) return 'Subscribers hidden';
  return `${formatted} subscribers`;
}

export function formatRelativeDate(iso: string): string {
  if (!iso) return '';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  const diffMs = Date.now() - date.getTime();
  const diffSec = Math.max(0, Math.floor(diffMs / 1000));
  if (diffSec < 60) return 'Just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 7) return `${diffDay} day${diffDay === 1 ? '' : 's'} ago`;
  const diffWeek = Math.floor(diffDay / 7);
  if (diffWeek < 5) return `${diffWeek} week${diffWeek === 1 ? '' : 's'} ago`;
  const diffMonth = Math.floor(diffDay / 30);
  if (diffMonth < 12) return `${diffMonth} month${diffMonth === 1 ? '' : 's'} ago`;
  const diffYear = Math.floor(diffDay / 365);
  return `${diffYear} year${diffYear === 1 ? '' : 's'} ago`;
}

export function formatJoinedDate(iso: string): string {
  if (!iso) return '';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function safeExternalHref(url: string | undefined): string {
  if (!url) return '#';
  try {
    const parsed = new URL(url);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return '#';
  } catch {
    return '#';
  }
}

export function validateChannelUrlInput(input: string): {valid: boolean; message?: string} {
  const trimmed = input.trim();
  if (!trimmed) {
    return {
      valid: false,
      message: 'Paste a YouTube channel URL, @handle, or UC channel ID.',
    };
  }
  if (/^@[A-Za-z0-9._-]{2,100}$/.test(trimmed)) return {valid: true};
  if (/^UC[A-Za-z0-9_-]{20,28}$/.test(trimmed)) return {valid: true};
  const candidate = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    const parsed = new URL(candidate);
    const host = parsed.hostname.toLowerCase();
    if (!['youtube.com', 'www.youtube.com', 'm.youtube.com', 'studio.youtube.com'].includes(host)) {
      return {
        valid: false,
        message: 'Only youtube.com channel links are supported.',
      };
    }
    const cleanPath = parsed.pathname.replace(/^\/+|\/+$/g, '');
    if (!cleanPath) {
      return {
        valid: false,
        message: 'Add a channel path like /@handle, /channel/ID, /c/NAME, or /user/USERNAME.',
      };
    }
    return {valid: true};
  } catch {
    return {
      valid: false,
      message: 'Enter a valid URL such as https://youtube.com/@handle.',
    };
  }
}

export function extractYouTubeVideoId(video: {id: string; url: string}): string | null {
  if (/^[A-Za-z0-9_-]{11}$/.test(video.id)) {
    return video.id;
  }
  try {
    const parsed = new URL(video.url);
    const host = parsed.hostname.toLowerCase();
    if (host.includes('youtube.com')) {
      const vParam = parsed.searchParams.get('v');
      if (vParam && /^[A-Za-z0-9_-]{11}$/.test(vParam)) return vParam;
      const parts = parsed.pathname.split('/').filter(Boolean);
      if ((parts[0] === 'shorts' || parts[0] === 'embed') && parts[1] && /^[A-Za-z0-9_-]{11}$/.test(parts[1])) {
        return parts[1];
      }
    }
    if (host === 'youtu.be') {
      const id = parsed.pathname.replace(/^\/+/, '').split('/')[0];
      if (/^[A-Za-z0-9_-]{11}$/.test(id)) return id;
    }
  } catch {
    // Ignore malformed URLs.
  }
  return null;
}

