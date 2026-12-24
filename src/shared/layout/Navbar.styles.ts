export const navbarStyles = {
  header:
    'fixed inset-x-0 top-0 z-40 transition-[background-color,border-color,backdrop-filter] duration-300 ease-[var(--ease-calm)]',
  headerTop: 'border-b border-transparent bg-transparent',
  headerScrolled:
    'border-b border-[var(--border-subtle)] bg-[rgba(4,7,8,0.82)] backdrop-blur-md',
  inner: 'flex h-16 items-center justify-between gap-4',
  navDesktop: 'hidden items-center gap-1 md:flex',
  navLink:
    'rounded-lg px-3 py-2 text-sm font-medium text-[var(--ink-secondary)] transition-colors duration-200 hover:bg-[rgba(212,234,236,0.05)] hover:text-[var(--ink-primary)]',
  menuToggle:
    'inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[rgba(7,12,14,0.72)] text-[var(--ink-primary)] transition-colors duration-200 hover:border-[var(--border-strong)] md:hidden',
  mobilePanel:
    'fixed inset-0 z-50 flex flex-col justify-between bg-[rgba(4,7,8,0.97)] px-6 pt-5 pb-10 backdrop-blur-xl transition-[opacity,transform] duration-500 ease-[var(--ease-calm)] md:hidden',
} as const;
