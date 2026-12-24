import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { App } from './App';

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  );
}

describe('App routing, navigation, and mobile drawer', () => {
  it('renders the Thermometer landing page at / with skip link and primary nav items', { timeout: 15000 }, () => {
    renderAt('/');
    expect(screen.getByRole('link', { name: 'Skip to content' })).toHaveAttribute('href', '#main-content');
    const nav = screen.getByRole('navigation', { name: 'Primary' });
    expect(within(nav).getByRole('link', { name: 'Features' })).toHaveAttribute('href', '#features');
    expect(within(nav).getByRole('link', { name: 'How It Works' })).toHaveAttribute('href', '#how-it-works');
    expect(within(nav).getByRole('link', { name: 'FAQ' })).toHaveAttribute('href', '#faq');
  });

  it('navigates to the live Thermometer study dashboard when Launch in Web is clicked', { timeout: 15000 }, async () => {
    const user = userEvent.setup();
    renderAt('/');
    const launchLinks = screen.getAllByRole('link', { name: /Launch in Web/i });
    expect(launchLinks[0]).toHaveAttribute('href', '/app');

    await user.click(launchLinks[0]!);

    expect(await screen.findByRole('timer')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Start' })).toBeInTheDocument();
    expect(screen.getByRole('navigation', { name: 'Dashboard navigation' })).toBeInTheDocument();
    expect(screen.getByRole('navigation', { name: 'Mobile dashboard navigation' })).toBeInTheDocument();
  });

  it('renders the /download page with comparison table and Coming Soon platforms', { timeout: 15000 }, () => {
    renderAt('/download');
    expect(screen.getByRole('heading', { level: 1, name: /Download Thermometer/i })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: /Website vs Windows app/i })).toBeInTheDocument();
    expect(screen.getAllByText('Coming Soon')).toHaveLength(2);
  });

  it('renders the zero-tracking privacy notice at /privacy and rewrites header anchors to /#...', () => {
    renderAt('/privacy');
    expect(screen.getByRole('heading', { name: /Built without tracking/i })).toBeInTheDocument();
    const nav = screen.getByRole('navigation', { name: 'Primary' });
    expect(within(nav).getByRole('link', { name: 'Features' })).toHaveAttribute('href', '/#features');
  });

  it('renders the branded 404 page for unknown routes', () => {
    renderAt('/does-not-exist');
    expect(screen.getByRole('heading', { name: /This page could not be found/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Return home/i })).toHaveAttribute('href', '/');
  });

  it('opens the mobile navigation drawer, makes background inert, traps focus, unlocks on desktop resize, and restores focus on Escape', { timeout: 15000 }, async () => {
    const listeners = new Set<(event: MediaQueryListEvent) => void>();
    const originalMatchMedia = window.matchMedia;
    window.matchMedia = (query: string) =>
      ({
        matches: false,
        media: query,
        onchange: null,
        addListener: () => {},
        removeListener: () => {},
        addEventListener: (_type: string, cb: (event: MediaQueryListEvent) => void) => {
          if (query === '(min-width: 768px)') listeners.add(cb);
        },
        removeEventListener: (_type: string, cb: (event: MediaQueryListEvent) => void) => {
          listeners.delete(cb);
        },
        dispatchEvent: () => false,
      }) as unknown as MediaQueryList;

    try {
      const user = userEvent.setup();
      renderAt('/');
      const trigger = screen.getByRole('button', { name: 'Open navigation menu' });
      const header = document.querySelector('header')!;
      const footer = document.querySelector('footer')!;
      expect(trigger).toHaveAttribute('aria-expanded', 'false');

      await user.click(trigger);
      expect(trigger).toHaveAttribute('aria-expanded', 'true');
      expect(document.body.style.overflow).toBe('hidden');
      expect(header).toHaveAttribute('inert');
      expect(footer).toHaveAttribute('inert');

      // Tab trap wraps from last focusable button inside drawer back to first
      const dialog = screen.getByRole('dialog', { name: 'Mobile navigation' });
      const closeBtn = within(dialog).getByRole('button', { name: 'Close menu' });
      const firstCloseIcon = within(dialog).getByRole('button', { name: 'Close navigation menu' });
      closeBtn.focus();
      await user.keyboard('{Tab}');
      expect(firstCloseIcon).toHaveFocus();
      await user.keyboard('{Shift>}{Tab}{/Shift}');
      expect(closeBtn).toHaveFocus();

      await user.keyboard('{Escape}');
      expect(trigger).toHaveAttribute('aria-expanded', 'false');
      expect(document.body.style.overflow).toBe('');
      expect(header).not.toHaveAttribute('inert');
      expect(trigger).toHaveFocus();

      // Re-open and simulate viewport widening past md breakpoint (768px)
      await user.click(trigger);
      expect(document.body.style.overflow).toBe('hidden');
      act(() => {
        for (const listener of listeners) {
          listener({ matches: true } as MediaQueryListEvent);
        }
      });
      expect(screen.getByRole('button', { name: 'Open navigation menu' })).toHaveAttribute(
        'aria-expanded',
        'false',
      );
      expect(document.body.style.overflow).toBe('');
    } finally {
      window.matchMedia = originalMatchMedia;
    }
  });
});
