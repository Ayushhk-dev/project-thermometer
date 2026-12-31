import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { DownloadPage } from './DownloadPage';

describe('DownloadPage', () => {
  it('renders header, live v2.0.0 release downloads for Windows, Android, and Linux, and comparison table', () => {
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

    const base = 'https://github.com/Ayushhk-dev/project-thermometer/releases/download/v2.0.0';
    const androidLink = screen.getByRole('link', { name: /Download Android APK/i });
    expect(androidLink).toHaveAttribute('href', `${base}/thermometer_v2.0-android.apk`);

    const downloadLinks = screen.getAllByRole('link', { name: /Download for Windows/i });
    expect(downloadLinks.length).toBeGreaterThan(0);
    expect(downloadLinks[0]).toHaveAttribute('href', `${base}/thermometer_v2.0-setup.exe`);
    expect(screen.getAllByText(/7\.67 MB/i).length).toBeGreaterThan(0);

    const linuxLink = screen.getByRole('link', { name: /Download for Linux/i });
    expect(linuxLink).toHaveAttribute('href', `${base}/Thermometer-Linux-x64.AppImage`);
    expect(screen.getByRole('link', { name: /\.deb \(8\.27 MB\)/i })).toHaveAttribute(
      'href',
      `${base}/Thermometer-Linux-x64.deb`,
    );
    expect(screen.getByRole('link', { name: /\.rpm \(8\.28 MB\)/i })).toHaveAttribute(
      'href',
      `${base}/Thermometer-Linux-x64.rpm`,
    );
    expect(screen.getByRole('link', { name: /Launch in Web/i })).toHaveAttribute('href', '/app');

    expect(screen.getByRole('heading', { level: 2, name: /Website vs Windows app/i })).toBeInTheDocument();
    expect(screen.getAllByText(/Native scheduled reminders while closed/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/System-tray operation/i).length).toBeGreaterThan(0);
    expect(screen.queryByText(/Website distraction blocking/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Windows application blocking/i)).not.toBeInTheDocument();
  });
});
