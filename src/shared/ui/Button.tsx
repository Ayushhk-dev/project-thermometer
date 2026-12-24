import { cn } from '@/shared/utils/cn';
import type { ReactNode } from 'react';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost';
export type ButtonSize = 'sm' | 'md' | 'lg';

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    'bg-[var(--ink-primary)] text-[var(--ink-control-dark)] hover:bg-white active:scale-[0.98] shadow-[0_1px_0_rgba(255,255,255,0.45)_inset,0_10px_28px_-14px_rgba(94,181,186,0.55)]',
  secondary:
    'bg-[rgba(11,18,20,0.72)] text-[var(--ink-primary)] border border-[var(--border-strong)] hover:border-[rgba(94,181,186,0.45)] hover:bg-[rgba(16,27,30,0.88)] active:scale-[0.98] backdrop-blur-sm',
  ghost:
    'bg-transparent text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] hover:bg-[rgba(212,234,236,0.06)] active:scale-[0.98]',
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: 'h-9 px-3.5 text-sm gap-1.5 rounded-lg',
  md: 'h-11 px-5 text-sm font-semibold gap-2 rounded-lg',
  lg: 'h-12 px-6 text-base font-semibold gap-2.5 rounded-xl',
};

export function buttonClasses({
  variant = 'primary',
  size = 'md',
  className,
}: {
  variant?: ButtonVariant;
  size?: ButtonSize;
  className?: string;
} = {}): string {
  return cn(
    'inline-flex items-center justify-center whitespace-nowrap font-medium tracking-[-0.01em] transition-[background-color,color,border-color,transform,opacity] duration-300 ease-[var(--ease-calm)] focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-[var(--accent-teal)] disabled:pointer-events-none disabled:opacity-50',
    VARIANT_CLASSES[variant],
    SIZE_CLASSES[size],
    className,
  );
}

export interface IButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  children: ReactNode;
}

export function Button({
  variant = 'primary',
  size = 'md',
  className,
  type = 'button',
  children,
  ...props
}: IButtonProps) {
  return (
    <button
      type={type}
      className={buttonClasses({ variant, size, className })}
      {...props}
    >
      {children}
    </button>
  );
}
