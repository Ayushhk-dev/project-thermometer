import { useEffect, useMemo, useRef, useState } from 'react';
import { cn } from '@/shared/utils/cn';

export interface ITaglineRevealProps {
  text: string;
  className?: string;
}

function getInitialRevealed(): boolean {
  if (typeof window === 'undefined') return true;
  if (typeof IntersectionObserver === 'undefined') return true;
  if (
    window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  ) {
    return true;
  }
  return false;
}

export function TaglineReveal({ text, className }: ITaglineRevealProps) {
  const words = useMemo(() => text.split(' '), [text]);
  const containerRef = useRef<HTMLParagraphElement>(null);
  const triggeredRef = useRef(false);
  const [activatedCount, setActivatedCount] = useState<number>(() =>
    getInitialRevealed() ? words.length : 0,
  );

  useEffect(() => {
    triggeredRef.current = false;
    if (getInitialRevealed()) {
      setActivatedCount(words.length);
      return;
    }

    const node = containerRef.current;
    if (!node || typeof IntersectionObserver === 'undefined') {
      setActivatedCount(words.length);
      return;
    }

    const mq = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    const onMotionChange = (e: MediaQueryListEvent) => {
      if (e.matches) {
        triggeredRef.current = true;
        setActivatedCount(words.length);
      }
    };
    mq?.addEventListener?.('change', onMotionChange);

    const timers: number[] = [];
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting && !triggeredRef.current) {
            triggeredRef.current = true;
            observer.disconnect();
            words.forEach((_, idx) => {
              const id = window.setTimeout(() => {
                setActivatedCount((prev) => Math.max(prev, idx + 1));
              }, idx * 40);
              timers.push(id);
            });
            break;
          }
        }
      },
      { threshold: 0.25 },
    );

    observer.observe(node);
    return () => {
      observer.disconnect();
      mq?.removeEventListener?.('change', onMotionChange);
      timers.forEach((id) => window.clearTimeout(id));
    };
  }, [words]);

  return (
    <p
      ref={containerRef}
      className={cn(
        'text-2xl font-medium leading-[1.32] tracking-[-0.025em] sm:text-4xl lg:text-[42px] lg:leading-[1.24]',
        className,
      )}
    >
      {words.map((word, idx) => {
        const active = idx < activatedCount;
        return (
          <span
            key={`${word}-${idx}`}
            className={cn(
              'inline-block transition-colors duration-500 ease-[var(--ease-calm)] motion-reduce:transition-none',
              active ? 'text-[var(--ink-primary)]' : 'text-[var(--ink-tagline-idle)]',
            )}
          >
            {word}
            {idx < words.length - 1 ? '\u00A0' : ''}
          </span>
        );
      })}
    </p>
  );
}
