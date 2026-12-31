import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { FeatureShowcaseSection } from './FeatureShowcaseSection';

describe('FeatureShowcaseSection', () => {
  it('renders flagship features including Study Together and Distraction blocker ahead of Themes & Sounds', () => {
    render(<FeatureShowcaseSection />);

    const expectedTitles = [
      'Focus timer',
      'Study Together',
      'Distraction blocker',
      'Smart scheduling',
      'Analytics',
      'Session history',
      'Customization',
      'Atmospheric themes',
      'Focus sounds',
    ];
    for (const title of expectedTitles) {
      expect(screen.getByRole('heading', { level: 3, name: title })).toBeInTheDocument();
    }

    // Verify Study Together & Distraction blocker appear before Atmospheric themes & Focus sounds in the DOM.
    const togetherHeading = screen.getByRole('heading', { level: 3, name: 'Study Together' });
    const blockerHeading = screen.getByRole('heading', { level: 3, name: 'Distraction blocker' });
    const themesHeading = screen.getByRole('heading', { level: 3, name: 'Atmospheric themes' });
    expect(
      togetherHeading.compareDocumentPosition(themesHeading) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(
      blockerHeading.compareDocumentPosition(themesHeading) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(screen.getAllByText('Available')).toHaveLength(8);
    expect(screen.getByText('Windows & Android')).toBeInTheDocument();
  });

  it('supports interactive previews across Focus Timer, Study Together, Distraction Blocker, Schedule, Themes, Sounds, and Analytics', async () => {
    const user = userEvent.setup();
    render(<FeatureShowcaseSection />);

    await user.click(screen.getByRole('button', { name: '25 / 5' }));
    expect(screen.getByText('25:00')).toBeInTheDocument();

    // Study Together interactive phase toggle & chat reaction
    await user.click(screen.getByRole('button', { name: 'Break' }));
    expect(screen.getByText('04:52')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: '👍 2' }));
    expect(screen.getByRole('button', { name: '👍 3' })).toHaveAttribute('aria-pressed', 'true');

    // Distraction Blocker waiting delay toggle
    await user.click(screen.getByRole('button', { name: '5m' }));
    expect(screen.getByText(/5-minute pause before any override prompt/i)).toBeInTheDocument();

    const weekGroup = screen.getByRole('group', { name: 'Sample week days' });
    const thuBtn = within(weekGroup).getByRole('button', { name: /Thu/i });
    await user.click(thuBtn);
    expect(thuBtn).toHaveAttribute('aria-pressed', 'true');

    const auroraBtn = screen.getByRole('button', { name: 'Aurora' });
    await user.click(auroraBtn);
    expect(auroraBtn).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByText('halo dial')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Noise' }));
    await user.click(screen.getByRole('button', { name: /White Noise/i }));
    expect(screen.getByText('Active')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'monthly' }));
    expect(screen.getByText('Last 6 months')).toBeInTheDocument();

    expect(screen.queryByText('Untagged')).not.toBeInTheDocument();
    expect(screen.getAllByText('Focus session').length).toBeGreaterThan(0);
  });
});
