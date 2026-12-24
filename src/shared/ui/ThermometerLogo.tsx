import { cn } from '@/shared/utils/cn';
import { SITE_CONFIG } from '@/shared/constants/site';

export interface IThermometerLogoProps {
  className?: string;
  showWordmark?: boolean;
  size?: 'sm' | 'md';
}

export function ThermometerLogo({
  className,
  showWordmark = true,
  size = 'md',
}: IThermometerLogoProps) {
  const iconSize = size === 'sm' ? 'h-6 w-6' : 'h-7 w-7';
  const textSize = size === 'sm' ? 'text-[15px]' : 'text-base';

  return (
    <span className={cn('inline-flex items-center gap-2.5 select-none', className)}>
      <svg
        viewBox="0 0 28 28"
        fill="none"
        aria-hidden="true"
        className={cn(iconSize, 'shrink-0')}
      >
        <rect
          x="0.75"
          y="0.75"
          width="26.5"
          height="26.5"
          rx="7"
          fill="#070E10"
          stroke="rgba(212, 234, 236, 0.16)"
          strokeWidth="1"
        />
        <path
          d="M12.5 6.5a2 2 0 0 1 4 0v8.4a3.6 3.6 0 1 1-4 0V6.5Z"
          transform="translate(-0.5 0.5)"
          stroke="#EEF4F4"
          strokeWidth="1.45"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M14 11.4v6.6"
          stroke="#5EB5BA"
          strokeWidth="1.65"
          strokeLinecap="round"
        />
        <circle cx="14" cy="19.1" r="1.85" fill="#5EB5BA" />
        <path
          d="M18.8 8.7h2.1M18.8 11.7h1.4M18.8 14.7h2.1"
          stroke="#5EB5BA"
          strokeOpacity="0.65"
          strokeWidth="1.15"
          strokeLinecap="round"
        />
      </svg>
      {showWordmark ? (
        <span
          className={cn(
            textSize,
            'font-semibold tracking-[-0.02em] text-[var(--ink-primary)]',
          )}
        >
          {SITE_CONFIG.name}
        </span>
      ) : null}
    </span>
  );
}
