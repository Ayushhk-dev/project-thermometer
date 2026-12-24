export const heroStyles = {
  section: 'relative overflow-x-clip bg-[var(--bg-void)] pt-24 pb-20 sm:pt-28 sm:pb-24',
  bgLayer:
    'pointer-events-none absolute inset-x-0 top-0 h-[92svh] min-h-[620px] max-h-[1040px] overflow-hidden',
  bgImage: 'h-full w-full object-cover object-top',
  scrimTop:
    'absolute inset-0 bg-gradient-to-b from-[var(--overlay-hero-top)] via-[var(--overlay-hero-mid)] to-[var(--bg-void)]',
  scrimLeft:
    'absolute inset-0 bg-gradient-to-r from-[var(--overlay-hero-left)] via-[var(--overlay-hero-left-mid)] to-transparent',
  content: 'relative z-10',
  headline:
    'max-w-[680px] text-4xl font-semibold leading-[1.03] tracking-[-0.035em] text-[var(--ink-primary)] sm:text-6xl lg:text-7xl',
  subtitle:
    'mt-5 max-w-[540px] text-base leading-7 text-[var(--ink-secondary)] sm:mt-6 sm:text-lg sm:leading-8',
} as const;
