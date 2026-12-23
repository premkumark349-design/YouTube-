export function BrandMark({
  compact = false,
  label = 'WhiteTube',
}: {
  compact?: boolean;
  label?: string;
}) {
  return (
    <span className="inline-flex items-center gap-1.5 select-none whitespace-nowrap shrink-0">
      <svg
        width={compact ? 26 : 30}
        height={compact ? 19 : 22}
        viewBox="0 0 32 24"
        fill="none"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect x="0.5" y="1" width="31" height="22" rx="6.5" fill="#FF0033" />
        <path d="M12.5 7.4L21.2 12L12.5 16.6V7.4Z" fill="#FFFFFF" />
        <path d="M10.5 9.2L14.2 12L10.5 14.8V9.2Z" fill="#FFFFFF" opacity="0.55" />
      </svg>
      <span className="font-display text-[22px] font-bold tracking-tight text-[#0f0f0f] leading-none">
        {label}
      </span>
    </span>
  );
}

export function ShortsOutlineIcon({className = 'w-6 h-6'}: {className?: string}) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M14.7 3.8a3.2 3.2 0 0 1 4.4 1.2 3.2 3.2 0 0 1-1.2 4.4l-1.9 1.1 1.6.9a3.2 3.2 0 0 1 1.2 4.4 3.2 3.2 0 0 1-1.2 1.2l-8.3 4.8a3.2 3.2 0 0 1-4.4-1.2 3.2 3.2 0 0 1 1.2-4.4l1.9-1.1-1.6-.9A3.2 3.2 0 0 1 6.4 8.6L14.7 3.8Z" />
      <path d="M10.4 9.7v4.6l4-2.3-4-2.3Z" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function ShortsFilledIcon({className = 'w-6 h-6'}: {className?: string}) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path
        d="M14.7 3.3a3.7 3.7 0 0 1 5.1 1.3 3.7 3.7 0 0 1-1.4 5.1l-1.2.7.8.5a3.7 3.7 0 0 1 0 6.4l-8.3 4.8a3.7 3.7 0 0 1-5.1-1.3 3.7 3.7 0 0 1 1.4-5.1l1.2-.7-.8-.5a3.7 3.7 0 0 1 0-6.4l8.3-4.8Z"
        fill="currentColor"
      />
      <path d="M10.2 9.4v5.2l4.5-2.6-4.5-2.6Z" fill="#FFFFFF" />
    </svg>
  );
}
