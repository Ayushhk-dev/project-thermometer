import type { ReactNode } from 'react';
import { cn } from '@/shared/utils/cn';

export interface IContainerProps {
  children: ReactNode;
  className?: string;
  size?: 'default' | 'narrow' | 'wide';
}

const SIZE_MAP = {
  narrow: 'max-w-4xl',
  default: 'max-w-6xl',
  wide: 'max-w-[1240px]',
} as const;

export function Container({
  children,
  className,
  size = 'wide',
}: IContainerProps) {
  return (
    <div className={cn('mx-auto w-full px-5 sm:px-8 lg:px-10', SIZE_MAP[size], className)}>
      {children}
    </div>
  );
}
