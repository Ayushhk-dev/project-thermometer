import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { HeroSection } from './HeroSection';

describe('HeroSection and tabbed ProductPreview', () => {
  it('renders underwater-hero.jpg backdrop, primary CTAs, and never shows a fake Download button', () => {
    const { container } = render(
      <MemoryRouter>
        <HeroSection />
      </MemoryRouter>,
    );

    const heroImg = container.querySelector('img[src="/images/underwater-hero.jpg"]');
    expect(heroImg).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(
      /Plan the work\.\s*Hold the focus\.\s*Make time count\./i,
    );
    expect(screen.getByRole('link', { name: /Download/i })).toHaveAttribute('href', '/download');
    expect(screen.getByRole('link', { name: /Launch in Web/i })).toHaveAttribute('href', '/app');
    expect(screen.queryByRole('button', { name: /download/i })).not.toBeInTheDocument();
  });

  it('switches between Focus, Schedule, and Analytics previews via clicks and arrow keys', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <HeroSection />
      </MemoryRouter>,
    );

    const focusTab = screen.getByRole('tab', { name: 'Focus' });
    const scheduleTab = screen.getByRole('tab', { name: 'Schedule' });
    const analyticsTab = screen.getByRole('tab', { name: 'Analytics' });

    expect(focusTab).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByText(/Magnetic effects/i)).toBeInTheDocument();

    await user.click(scheduleTab);
    expect(scheduleTab).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByText(/Dec 21–27 · Stored locally in your browser/i)).toBeInTheDocument();
    expect(screen.getByText(/Selected day/i)).toBeInTheDocument();

    scheduleTab.focus();
    await user.keyboard('{ArrowRight}');
    expect(analyticsTab).toHaveFocus();
    expect(analyticsTab).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByText(/Total focus time/i)).toBeInTheDocument();
    expect(screen.getByText(/By subject/i)).toBeInTheDocument();
    expect(screen.getByText(/Representative sample data/i)).toBeInTheDocument();
  });
});
