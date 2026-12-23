import {useEffect, useState} from 'react';
import {PlaySquare} from 'lucide-react';

interface MediaImageProps {
  src?: string;
  alt: string;
  className?: string;
  fallbackLabel?: string;
  variant?: 'video' | 'avatar' | 'banner';
}

export function MediaImage({
  src,
  alt,
  className = '',
  fallbackLabel,
  variant = 'video',
}: MediaImageProps) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  if (!src || failed) {
    if (variant === 'avatar') {
      const initial = (fallbackLabel || alt || 'C').trim().charAt(0).toUpperCase();
      return (
        <div
          className={`flex items-center justify-center bg-[#e5e5e5] text-[#0f0f0f] font-semibold select-none ${className}`}
          aria-label={alt}
        >
          <span className="text-xl">{initial}</span>
        </div>
      );
    }

    if (variant === 'banner') {
      return (
        <div
          className={`bg-gradient-to-r from-[#a69c9e] via-[#8d8a91] to-[#747885] ${className}`}
          role="img"
          aria-label={alt}
        />
      );
    }

    return (
      <div
        className={`flex flex-col items-center justify-center gap-1.5 bg-gradient-to-br from-[#f2f2f2] to-[#e2e2e2] text-[#606060] ${className}`}
        role="img"
        aria-label={alt}
      >
        <PlaySquare className="w-6 h-6 opacity-60" strokeWidth={1.6} />
        {fallbackLabel ? (
          <span className="px-3 text-center text-[11px] font-medium line-clamp-1 opacity-75">
            {fallbackLabel}
          </span>
        ) : null}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
      loading="lazy"
    />
  );
}
