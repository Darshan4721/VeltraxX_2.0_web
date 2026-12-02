import React from 'react';
import { ArrowUpRight } from 'lucide-react';
import { eventConfig } from '../../config/eventConfig';

function InstagramGlyph({ className = 'w-4 h-4' }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.1"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
      <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
    </svg>
  );
}

function LinkedInGlyph({ className = 'w-4 h-4' }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.1"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z" />
      <rect width="4" height="12" x="2" y="9" />
      <circle cx="4" cy="4" r="2" />
    </svg>
  );
}

const CHANNEL_META = [
  {
    id: 'instagram',
    label: 'Instagram',
    handleKey: 'instagramHandle',
    urlKey: 'instagram',
    ariaLabel: 'Follow SIET EE VLSI Department on Instagram (opens in a new tab)',
    Icon: InstagramGlyph,
    lightClasses:
      'bg-[#FF2E93] text-[#111116] border-2 border-[#111116] shadow-[3px_3px_0px_0px_#111116] hover:bg-[#e62583] hover:-translate-x-[1px] hover:-translate-y-[1px] hover:shadow-[4px_4px_0px_0px_#111116] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none focus-visible:ring-[#111116] focus-visible:ring-offset-white',
    darkClasses:
      'bg-[#161622] text-white border-2 border-[#FF2E93] shadow-[3px_3px_0px_0px_#FF2E93] hover:bg-[#1E1E2E] hover:-translate-x-[1px] hover:-translate-y-[1px] hover:shadow-[4px_4px_0px_0px_#FF2E93] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none focus-visible:ring-[#FFE500] focus-visible:ring-offset-[#0D0D11]',
    darkIconClass: 'text-[#FF2E93]',
    subtleDarkClasses:
      'bg-[#111116] text-white border border-[#FF2E93] hover:bg-[#1A1A26] hover:-translate-y-[1px] active:translate-y-0 focus-visible:ring-[#FFE500] focus-visible:ring-offset-[#0D0D11]'
  },
  {
    id: 'linkedin',
    label: 'LinkedIn',
    handleKey: 'linkedinLabel',
    urlKey: 'linkedin',
    ariaLabel: 'Connect with SIET EE VLSI Department on LinkedIn (opens in a new tab)',
    Icon: LinkedInGlyph,
    lightClasses:
      'bg-[#0055FF] text-white border-2 border-[#111116] shadow-[3px_3px_0px_0px_#111116] hover:bg-[#0044CC] hover:-translate-x-[1px] hover:-translate-y-[1px] hover:shadow-[4px_4px_0px_0px_#111116] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none focus-visible:ring-[#111116] focus-visible:ring-offset-white',
    darkClasses:
      'bg-[#161622] text-white border-2 border-[#00E5FF] shadow-[3px_3px_0px_0px_#00E5FF] hover:bg-[#1E1E2E] hover:-translate-x-[1px] hover:-translate-y-[1px] hover:shadow-[4px_4px_0px_0px_#00E5FF] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none focus-visible:ring-[#FFE500] focus-visible:ring-offset-[#0D0D11]',
    darkIconClass: 'text-[#00E5FF]',
    subtleDarkClasses:
      'bg-[#111116] text-white border border-[#00E5FF] hover:bg-[#1A1A26] hover:-translate-y-[1px] active:translate-y-0 focus-visible:ring-[#FFE500] focus-visible:ring-offset-[#0D0D11]'
  }
];

export default function SocialLinks({
  theme = 'dark',
  variant = 'default',
  showHandle = false,
  className = '',
  itemClassName = ''
}) {
  const socials = eventConfig?.contacts?.socials || {};
  const isLight = theme === 'light';
  const isCompact = variant === 'compact';
  const isSubtle = variant === 'subtle';

  const layoutClass = isCompact
    ? 'grid grid-cols-2 gap-2.5'
    : 'flex flex-wrap items-center gap-3';

  const baseMotionClass =
    'inline-flex items-center justify-center gap-2 rounded-lg font-mono font-bold tracking-tight transition-[transform,box-shadow,background-color] duration-150 ease-out motion-reduce:transition-none motion-reduce:duration-0 motion-reduce:hover:transform-none motion-reduce:active:transform-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 select-none max-w-full';

  const sizeClass = isSubtle
    ? 'min-h-[40px] px-3 py-1.5 text-xs'
    : isCompact
      ? 'min-h-[44px] px-3 py-2 text-xs'
      : 'min-h-[44px] px-3.5 py-2 text-xs';

  return (
    <div className={`${layoutClass} ${className}`.trim()}>
      {CHANNEL_META.map((channel) => {
        const href = socials[channel.urlKey];
        if (!href) return null;

        const Icon = channel.Icon;
        const themeClasses = isLight
          ? channel.lightClasses
          : isSubtle
            ? channel.subtleDarkClasses
            : channel.darkClasses;

        const iconColorClass = isLight ? 'text-current' : channel.darkIconClass;
        const handleText = showHandle ? socials[channel.handleKey] : null;

        return (
          <a
            key={channel.id}
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={channel.ariaLabel}
            className={`${baseMotionClass} ${sizeClass} ${themeClasses} ${itemClassName}`.trim()}
          >
            <Icon className={`w-4 h-4 shrink-0 ${iconColorClass}`} />
            <span className="truncate">
              {handleText ? `${channel.label} · ${handleText}` : channel.label}
            </span>
            {!isSubtle && <ArrowUpRight className="w-3.5 h-3.5 shrink-0 opacity-80" aria-hidden="true" />}
          </a>
        );
      })}
    </div>
  );
}
