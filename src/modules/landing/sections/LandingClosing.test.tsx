import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { FreeForeverSection } from './FreeForeverSection';
import { HowItWorksSection } from './HowItWorksSection';
import { FaqSection } from './FaqSection';
import { FinalCtaSection } from './FinalCtaSection';

describe('Closing sections: Free Forever, How It Works, FAQ, Final CTA', () => {
  it('displays 100% Free. Always. and all five permanent pricing commitments', () => {
    render(<FreeForeverSection />);
    expect(screen.getByRole('heading', { name: '100% Free. Always.' })).toBeInTheDocument();
    expect(screen.getByText('No advertisements')).toBeInTheDocument();
    expect(screen.getByText('No subscriptions')).toBeInTheDocument();
    expect(screen.getByText('No premium tiers')).toBeInTheDocument();
    expect(screen.getByText('No locked features')).toBeInTheDocument();
    expect(screen.getByText('No paid upgrades')).toBeInTheDocument();
  });

  it('displays the three ordered How It Works steps', () => {
    render(<HowItWorksSection />);
    expect(screen.getByText('Open Thermometer')).toBeInTheDocument();
    expect(screen.getByText('Plan your study session')).toBeInTheDocument();
    expect(screen.getByText('Focus, track and improve')).toBeInTheDocument();
  });

  it('toggles accessible FAQ items cleanly with matching aria-expanded and aria-controls', async () => {
    const user = userEvent.setup();
    render(<FaqSection />);

    const downloadTrigger = screen.getByRole('button', {
      name: /Will a downloadable version be available\?/i,
    });
    expect(downloadTrigger).toHaveAttribute('aria-expanded', 'false');

    await user.click(downloadTrigger);
    expect(downloadTrigger).toHaveAttribute('aria-expanded', 'true');
    const panelId = downloadTrigger.getAttribute('aria-controls');
    expect(panelId).toBeTruthy();
    expect(document.getElementById(panelId!)).toHaveTextContent(
      /future plans, not current functionality/i,
    );

    await user.click(downloadTrigger);
    expect(downloadTrigger).toHaveAttribute('aria-expanded', 'false');
  });

  it('routes Final CTA Download to /download and Launch in Web to /app', () => {
    render(
      <MemoryRouter>
        <FinalCtaSection />
      </MemoryRouter>,
    );
    expect(screen.getByRole('link', { name: /Download/i })).toHaveAttribute('href', '/download');
    expect(screen.getByRole('link', { name: /Launch in Web/i })).toHaveAttribute('href', '/app');
  });
});
