import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { PhilosophySection } from './PhilosophySection';

describe('PhilosophySection and HourglassFrame', () => {
  it('renders hourglass.png separately with descriptive alt text and keeps the tagline legible without JS observer', () => {
    render(<PhilosophySection />);

    const hourglass = screen.getByAltText(/Warm wood and brass hourglass/i);
    expect(hourglass).toHaveAttribute('src', '/images/hourglass.png');
    expect(screen.getByText(/Time, made visible/i)).toBeInTheDocument();
    expect(screen.getByText('Be')).toBeInTheDocument();
    expect(screen.getByText('remains')).toBeInTheDocument();
  });
});
