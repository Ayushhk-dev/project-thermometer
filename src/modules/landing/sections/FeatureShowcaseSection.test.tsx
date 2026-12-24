import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { FeatureShowcaseSection } from './FeatureShowcaseSection';

describe('FeatureShowcaseSection', () => {
  it('renders all 7 live capabilities without Distraction blocker and marks them Available', () => {
    render(<FeatureShowcaseSection />);

    const expectedTitles = [
      'Focus timer',
      'Smart scheduling',
      'Atmospheric themes',
      'Focus sounds',
      'Analytics',
      'Session history',
      'Customization',
    ];
    for (const title of expectedTitles) {
      expect(screen.getByRole('heading', { level: 3, name: title })).toBeInTheDocument();
    }

    expect(screen.queryByRole('heading', { level: 3, name: 'Distraction blocker' })).not.toBeInTheDocument();
    expect(screen.getAllByText('Available')).toHaveLength(7);
  });

  it('supports interactive previews across Focus Timer, Schedule, Themes, Sounds, and Analytics', async () => {
    const user = userEvent.setup();
    render(<FeatureShowcaseSection />);

    await user.click(screen.getByRole('button', { name: '25 / 5' }));
    expect(screen.getByText('25:00')).toBeInTheDocument();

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
