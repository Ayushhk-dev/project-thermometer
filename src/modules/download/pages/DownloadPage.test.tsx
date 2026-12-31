import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { DownloadPage } from './DownloadPage';

describe('DownloadPage', () => {
  it('renders header, Coming Soon platforms, comparison table, and honest Windows build state', () => {
    render(
      <MemoryRouter>
        <DownloadPage />
      </MemoryRouter>,
    );

    expect(screen.getByRole('heading', { level: 1, name: /Download Thermometer/i })).toBeInTheDocument();
    expect(screen.getByText(/Choose the version that fits your workflow/i)).toBeInTheDocument();

    expect(screen.getByRole('heading', { level: 2, name: /Thermometer for Windows/i })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: 'Linux' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: 'Android APK' })).toBeInTheDocument();
    expect(screen.getAllByText('Coming Soon')).toHaveLength(1);
    const linuxWorkflowLink = screen.getByRole('link', { name: /Linux Build Workflow/i });
    expect(linuxWorkflowLink).toHaveAttribute(
      'href',
      'https://github.com/Ayushhk-dev/project-thermometer/actions/workflows/build-linux.yml',
    );
    const androidLink = screen.getByRole('link', { name: /Download Android APK/i });
    expect(androidLink).toHaveAttribute('href', '/downloads/Thermometer-Android-v1.0.apk');

    // Real compiled NSIS installer link is active
    const downloadLinks = screen.getAllByRole('link', { name: /Download for Windows/i });
    expect(downloadLinks.length).toBeGreaterThan(0);
    expect(downloadLinks[0]).toHaveAttribute('href', '/downloads/Thermometer-Setup-x64.exe');
    expect(screen.getAllByText(/7\.40 MB/i).length).toBeGreaterThan(0);
    expect(screen.getByRole('link', { name: /Launch in Web/i })).toHaveAttribute('href', '/app');

    expect(screen.getByRole('heading', { level: 2, name: /Website vs Windows app/i })).toBeInTheDocument();
    expect(screen.getAllByText(/Native scheduled reminders while closed/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/System-tray operation/i).length).toBeGreaterThan(0);
    expect(screen.queryByText(/Website distraction blocking/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Windows application blocking/i)).not.toBeInTheDocument();
  });
});
