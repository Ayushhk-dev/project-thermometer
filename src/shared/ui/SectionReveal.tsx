import { useEffect, useRef, useState, type ReactNode } from 'react';
import { cn } from '@/shared/utils/cn';

export type RevealVariant = 'fade-up' | 'scale-in';

export interface ISectionRevealProps {
  children: ReactNode;
  className?: string;
  delayMs?: number;
  variant?: RevealVariant;
}

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) {
    return false;
  }
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function SectionReveal({
  children,
  className,
  delayMs = 0,
  variant = 'fade-up',
}: ISectionRevealProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState<boolean>(() => {
    if (typeof window === 'undefined') return true;
    if (typeof IntersectionObserver === 'undefined') return true;
    return prefersReducedMotion();
  });

  useEffect(() => {
    if (visible) return;
    const node = ref.current;
    if (!node || typeof IntersectionObserver === 'undefined') {
      setVisible(true);
      return;
    }

    const mq = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    const onMotionChange = (e: MediaQueryListEvent) => {
      if (e.matches) setVisible(true);
    };
    mq?.addEventListener?.('change', onMotionChange);

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            window.requestAnimationFrame(() => {
              setVisible(true);
            });
            observer.disconnect();
            break;
          }
        }
      },
      { threshold: 0.15, rootMargin: '0px 0px -40px 0px' },
    );

    observer.observe(node);
    return () => {
      observer.disconnect();
      mq?.removeEventListener?.('change', onMotionChange);
    };
  }, [visible]);

  return (
    <div
      ref={ref}
      style={delayMs > 0 ? { transitionDelay: `${delayMs}ms` } : undefined}
      className={cn(
        'transition-[opacity,translate,scale] duration-[600ms] ease-[var(--ease-calm)] motion-reduce:translate-y-0 motion-reduce:scale-100 motion-reduce:opacity-100 motion-reduce:transition-none',
        variant === 'scale-in'
          ? visible
            ? 'translate-y-0 scale-100 opacity-100'
            : 'translate-y-5 scale-[0.97] opacity-0'
          : visible
            ? 'translate-y-0 opacity-100'
            : 'translate-y-5 opacity-0',
        className,
      )}
    >
      {children}
    </div>
  );
}
