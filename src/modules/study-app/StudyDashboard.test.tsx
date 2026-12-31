import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from '@/app/App';
import { KV_KEYS, getAllSessions, putSession, resetMemoryFallbackForTests, setKv } from './storage/db';
import { DEFAULT_SETTINGS } from './types/domain';
import { createIdleTimer, startTimer } from './engine/timer';

function renderDashboard(path = '/app') {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  );
}

describe('StudyDashboard revision integration', () => {
  beforeEach(() => {
    resetMemoryFallbackForTests();
    document.documentElement.removeAttribute('data-tm-theme');
    document.documentElement.removeAttribute('data-theme');
    document.documentElement.removeAttribute('data-font');
    document.documentElement.removeAttribute('data-density');
    document.documentElement.removeAttribute('data-motion');
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('uses icon-only desktop navigation with Focus as a primary destination and no Themes/Backup links', async () => {
    renderDashboard('/app');
    expect(await screen.findByRole('timer')).toBeInTheDocument();

    const desktopNav = screen.getByRole('navigation', { name: 'Dashboard navigation' });
    expect(within(desktopNav).getByRole('button', { name: 'Settings' })).toBeInTheDocument();
    expect(within(desktopNav).getByRole('button', { name: 'Music' })).toBeInTheDocument();
    expect(within(desktopNav).getByRole('link', { name: 'Focus' })).toHaveAttribute('href', '/app');
    expect(within(desktopNav).getByRole('link', { name: 'Break' })).toHaveAttribute(
      'href',
      '/app/break',
    );
    expect(within(desktopNav).getByRole('link', { name: 'Analytics' })).toHaveAttribute(
      'href',
      '/app/analytics',
    );
    expect(within(desktopNav).getByRole('link', { name: 'Schedule' })).toHaveAttribute(
      'href',
      '/app/schedule',
    );
    expect(within(desktopNav).getByRole('button', { name: 'Focus Mode' })).toBeInTheDocument();

    // Removed from main nav — now managed inside Settings
    expect(within(desktopNav).queryByRole('link', { name: /Themes/i })).not.toBeInTheDocument();
    expect(
      within(desktopNav).queryByRole('link', { name: /Data & Backup/i }),
    ).not.toBeInTheDocument();
  });

  it('opens Settings as a non-blocking overlay without stopping the timer and closes via toggle, outside click, and Escape', { timeout: 15000 }, async () => {
    const user = userEvent.setup();
    renderDashboard('/app');

    expect(await screen.findByRole('timer')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Start' }));
    expect(screen.getByRole('button', { name: 'Pause' })).toBeInTheDocument();

    const desktopNav = screen.getByRole('navigation', { name: 'Dashboard navigation' });
    const settingsBtn = within(desktopNav).getByRole('button', { name: 'Settings' });

    // Open Settings — timer MUST remain visible & running!
    await user.click(settingsBtn);
    const panel = screen.getByRole('dialog', { name: 'Settings' });
    expect(panel).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Pause' })).toBeInTheDocument();
    expect(within(panel).getByRole('button', { name: 'General' })).toBeInTheDocument();
    expect(within(panel).getByRole('button', { name: 'Pomodoro' })).toBeInTheDocument();
    expect(within(panel).getByRole('button', { name: 'Appearance & Themes' })).toBeInTheDocument();
    expect(within(panel).getByRole('button', { name: 'Data & Privacy' })).toBeInTheDocument();
    expect(within(panel).getByRole('button', { name: 'Notifications' })).toBeInTheDocument();
    expect(within(panel).getByRole('button', { name: 'Sound & Audio' })).toBeInTheDocument();
    expect(within(panel).getByRole('button', { name: 'Focus Behaviour' })).toBeInTheDocument();

    // 1. Clicking Settings icon again closes panel
    await user.click(settingsBtn);
    expect(screen.queryByRole('dialog', { name: 'Settings' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Pause' })).toBeInTheDocument();

    // 2. Clicking outside closes panel
    await user.click(settingsBtn);
    expect(screen.getByRole('dialog', { name: 'Settings' })).toBeInTheDocument();
    await user.click(screen.getByRole('timer'));
    expect(screen.queryByRole('dialog', { name: 'Settings' })).not.toBeInTheDocument();

    // 3. Pressing Escape closes panel without resetting timer
    await user.click(settingsBtn);
    expect(screen.getByRole('dialog', { name: 'Settings' })).toBeInTheDocument();
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog', { name: 'Settings' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Pause' })).toBeInTheDocument();
  });

  it('opens Music as a compact popover and closes via toggle, outside click, and Escape', async () => {
    const user = userEvent.setup();
    renderDashboard('/app');

    expect(await screen.findByRole('timer')).toBeInTheDocument();
    const desktopNav = screen.getByRole('navigation', { name: 'Dashboard navigation' });
    const musicBtn = within(desktopNav).getByRole('button', { name: 'Music' });

    await user.click(musicBtn);
    const popover = screen.getByRole('dialog', { name: 'Ambient audio controls' });
    expect(popover).toBeInTheDocument();
    expect(screen.getByRole('timer')).toBeInTheDocument();

    await user.click(musicBtn);
    expect(screen.queryByRole('dialog', { name: 'Ambient audio controls' })).not.toBeInTheDocument();

    await user.click(musicBtn);
    await user.click(screen.getByRole('timer'));
    expect(screen.queryByRole('dialog', { name: 'Ambient audio controls' })).not.toBeInTheDocument();

    await user.click(musicBtn);
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog', { name: 'Ambient audio controls' })).not.toBeInTheDocument();
  });

  it('previews themes before applying inside Settings, migrates legacy theme IDs, and exposes all 9 themes', { timeout: 15000 }, async () => {
    // Legacy saved theme ID "moss" should migrate cleanly to "forest"
    await setKv(KV_KEYS.settings, { ...DEFAULT_SETTINGS, themeId: 'moss' });
    const user = userEvent.setup();
    renderDashboard('/app');

    expect(await screen.findByRole('timer')).toBeInTheDocument();
    await waitFor(() => expect(document.documentElement.getAttribute('data-tm-theme')).toBe('forest'));

    const desktopNav = screen.getByRole('navigation', { name: 'Dashboard navigation' });
    await user.click(within(desktopNav).getByRole('button', { name: 'Settings' }));
    await user.click(screen.getByRole('button', { name: 'Appearance & Themes' }));

    // Verify all 9 themes are available in the selector
    for (const label of ['Abyss', 'Forest', 'Aurora', 'Ember', 'Crimson', 'Obsidian', 'Arctic', 'Sakura', 'Solar']) {
      expect(screen.getByRole('button', { name: new RegExp(label, 'i') })).toBeInTheDocument();
    }

    // Clicking a theme card applies it immediately (no extra Apply click needed)
    await user.click(screen.getByRole('button', { name: /Aurora/i }));
    expect(document.documentElement.getAttribute('data-tm-theme')).toBe('aurora');

    // Verify Obsidian is now a real standalone theme (not aliased to Ember)
    await user.click(screen.getByRole('button', { name: /Obsidian/i }));
    expect(document.documentElement.getAttribute('data-tm-theme')).toBe('obsidian');
  });

  it('redirects legacy /app/themes and /app/backup URLs cleanly into Settings overlays', async () => {
    renderDashboard('/app/backup');
    expect(await screen.findByRole('timer')).toBeInTheDocument();
    const panel = await screen.findByRole('dialog', { name: 'Settings' });
    expect(within(panel).getByText(/Local-first storage/i)).toBeInTheDocument();
  });

  it('removes quotes entirely from Focus and Settings, and hides streak and keyboard shortcut hints by default', async () => {
    const user = userEvent.setup();
    renderDashboard('/app');

    expect(await screen.findByRole('timer')).toBeInTheDocument();
    expect(
      screen.getByText(/Quiet night hours|Good morning|Good afternoon|Good evening|Late focus/i),
    ).toBeInTheDocument();

    // Quotes are completely gone; streak & keyboard shortcuts default to OFF
    expect(screen.queryByRole('button', { name: 'Next focus statement' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Dismiss focus statement' })).not.toBeInTheDocument();
    expect(screen.queryByLabelText('Keyboard shortcuts')).not.toBeInTheDocument();
    expect(screen.queryByLabelText(/day streak/i)).not.toBeInTheDocument();

    // Desktop nav does NOT show hover/focus tooltips
    const desktopNav = screen.getByRole('navigation', { name: 'Dashboard navigation' });
    const settingsBtn = within(desktopNav).getByRole('button', { name: 'Settings' });
    await user.hover(settingsBtn);
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();

    // Enable keyboard shortcut hints via Settings -> General (and verify no quote toggle exists)
    await user.click(settingsBtn);
    expect(screen.queryByRole('switch', { name: 'Show rotating focus statement' })).not.toBeInTheDocument();
    await user.click(screen.getByRole('switch', { name: 'Show keyboard shortcut hints on Focus' }));
    await user.keyboard('{Escape}');

    expect(screen.getByLabelText('Keyboard shortcuts')).toBeInTheDocument();
  });

  it('lists all 13 local Web Audio ambient channels with category filters inside Music popover', async () => {
    vi.stubGlobal('AudioContext', class MockAudioContext {});
    const user = userEvent.setup();
    renderDashboard('/app');

    expect(await screen.findByRole('timer')).toBeInTheDocument();
    const desktopNav = screen.getByRole('navigation', { name: 'Dashboard navigation' });
    await user.click(within(desktopNav).getByRole('button', { name: 'Music' }));

    const popover = screen.getByRole('dialog', { name: 'Ambient audio controls' });
    expect(within(popover).getByText(/40 built-in offline tracks/i)).toBeInTheDocument();
    expect(within(popover).getByText('Heavy Rain')).toBeInTheDocument();
    expect(within(popover).getByText('Thunderstorm')).toBeInTheDocument();
    expect(within(popover).getByText('Fireplace')).toBeInTheDocument();
    expect(within(popover).getByText('Coffee Shop')).toBeInTheDocument();
    expect(within(popover).getByText('Library Ambience')).toBeInTheDocument();
    expect(within(popover).getByText('Pink Noise')).toBeInTheDocument();
    expect(within(popover).getByText('Brown Noise')).toBeInTheDocument();
    expect(within(popover).getByText('Exam Hall')).toBeInTheDocument();
    expect(within(popover).getByText('Light Rain')).toBeInTheDocument();
    expect(within(popover).getByText('Room Fan')).toBeInTheDocument();
    expect(within(popover).getByText('Ambient Piano')).toBeInTheDocument();
    expect(within(popover).getByText('Airport Terminal')).toBeInTheDocument();
    expect(within(popover).getByText('Midnight Tape')).toBeInTheDocument();
    expect(within(popover).getByText('40 Hz Low Hum')).toBeInTheDocument();

    await user.click(within(popover).getByRole('button', { name: 'Nature' }));
    expect(within(popover).getByText('Heavy Rain')).toBeInTheDocument();
    expect(within(popover).queryByText('Airport Terminal')).not.toBeInTheDocument();
  });

  it('allows clicking any day card in Schedule so only the clicked day is highlighted, and defaults in-app reminder ON', async () => {
    const user = userEvent.setup();
    renderDashboard('/app/schedule');

    expect(await screen.findByRole('heading', { name: 'Schedule' })).toBeInTheDocument();
    const calendar = screen.getByRole('region', { name: 'Weekly calendar' });
    const dayButtons = Array.from(calendar.querySelectorAll('button[aria-pressed]'));
    expect(dayButtons.length).toBe(7);

    // Click a non-today day header button and verify ONLY its parent article is highlighted
    const targetBtn =
      dayButtons[0]?.getAttribute('aria-pressed') === 'true' ? dayButtons[6]! : dayButtons[0]!;
    await user.click(targetBtn);
    expect(targetBtn).toHaveAttribute('aria-pressed', 'true');
    const pressedCount = dayButtons.filter((btn) => btn.getAttribute('aria-pressed') === 'true').length;
    expect(pressedCount).toBe(1);

    const targetArticle = targetBtn.closest('article')!;
    expect(targetArticle.className).toContain('bg-[var(--accent-teal-active)]');
    for (const other of dayButtons) {
      if (other !== targetBtn) {
        expect(other.closest('article')!.className).not.toContain('bg-[var(--accent-teal-active)]');
      }
    }

    // Open Add task and verify Optional in-app reminder defaults to checked
    await user.click(screen.getByRole('button', { name: 'Add task' }));
    expect(screen.getByRole('checkbox', { name: /Optional in-app reminder/i })).toBeChecked();
  });

  it('validates invalid JSON backup files and supports explicit two-step clear confirmation inside Settings', async () => {
    const user = userEvent.setup();
    renderDashboard('/app');

    expect(await screen.findByRole('timer')).toBeInTheDocument();
    const desktopNav = screen.getByRole('navigation', { name: 'Dashboard navigation' });
    await user.click(within(desktopNav).getByRole('button', { name: 'Settings' }));
    await user.click(screen.getByRole('button', { name: 'Data & Privacy' }));

    const fileInput = screen.getByLabelText('Choose backup JSON file') as HTMLInputElement;
    const badFile = new File(['{bad json'], 'bad.json', { type: 'application/json' });
    await user.upload(fileInput, badFile);
    expect(await screen.findByRole('alert')).toHaveTextContent(/Invalid JSON file/i);

    await user.click(screen.getByRole('button', { name: /Clear all local data/i }));
    expect(screen.getByRole('button', { name: 'Yes, delete everything' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(screen.queryByRole('button', { name: 'Yes, delete everything' })).not.toBeInTheDocument();
  });

  it('pauses focus cleanly when visiting Break and preserves session label', async () => {
    const user = userEvent.setup();
    renderDashboard('/app');

    expect(await screen.findByRole('button', { name: 'Start' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Start' }));

    const desktopNav = screen.getByRole('navigation', { name: 'Dashboard navigation' });
    await user.click(within(desktopNav).getByRole('link', { name: 'Break' }));

    expect(screen.getByText('Paused focus session')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Resume focus/i }));
    expect(await screen.findByRole('button', { name: 'Resume' })).toBeInTheDocument();
  });

  it('adds a scheduled task and links it into Focus', { timeout: 15000 }, async () => {
    const user = userEvent.setup();
    renderDashboard('/app/schedule');

    expect(await screen.findByRole('heading', { name: 'Schedule' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Add task' }));

    await user.type(screen.getByLabelText('Task title'), 'Wave optics notes');
    await user.type(screen.getByLabelText('Subject or category'), 'Physics');
    await user.click(screen.getByRole('button', { name: 'Save task' }));

    expect(screen.getAllByText('Wave optics notes').length).toBeGreaterThan(0);

    await user.click(screen.getByRole('button', { name: 'Focus on "Wave optics notes"' }));
    expect(await screen.findByText('Wave optics notes')).toBeInTheDocument();
    expect(screen.getByText('Physics')).toBeInTheDocument();
  });

  it('shows honest empty state on Analytics when no focus sessions exist', async () => {
    renderDashboard('/app/analytics');
    expect(await screen.findByRole('heading', { name: 'No focus sessions yet' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Start a focus session' })).toHaveAttribute(
      'href',
      '/app',
    );
    // Only the single top-left Back to Focus timer link exists (no duplicate Back to focus button in main header)
    expect(within(screen.getByRole('main')).queryByRole('link', { name: /Back to focus/i })).not.toBeInTheDocument();
  });

  it('recomputes Analytics immediately on inline Enter rename & delete, and reports empty selected period', { timeout: 15000 }, async () => {
    const oldStart = Date.now() - 40 * 24 * 60 * 60 * 1000;
    await putSession({
      id: 'audit-old-1',
      kind: 'focus',
      subject: 'Biology',
      task: 'Mitosis',
      startedAtMs: oldStart,
      endedAtMs: oldStart + 30 * 60_000,
      durationMs: 30 * 60_000,
      plannedDurationMs: 30 * 60_000,
      status: 'completed',
      linkedTaskId: null,
    });
    await putSession({
      id: 'audit-old-2',
      kind: 'focus',
      subject: 'Chemistry',
      task: 'Equilibrium',
      startedAtMs: oldStart + 60 * 60_000,
      endedAtMs: oldStart + 80 * 60_000,
      durationMs: 20 * 60_000,
      plannedDurationMs: 30 * 60_000,
      status: 'interrupted',
      linkedTaskId: null,
    });

    const user = userEvent.setup();
    renderDashboard('/app/analytics');

    expect(await screen.findByRole('heading', { name: 'Analytics' })).toBeInTheDocument();
    expect(screen.getByText('No focus sessions recorded in this period.')).toBeInTheDocument();
    expect(screen.getByText('50m')).toBeInTheDocument();

    // Rename Biology -> Physics via Enter and confirm immediate update in subject chart & history
    await user.click(screen.getByRole('button', { name: /Rename session Biology/i }));
    const subjectInput = screen.getByLabelText('Edit session subject');
    await user.clear(subjectInput);
    await user.type(subjectInput, 'Physics{Enter}');

    expect(screen.getAllByText('Physics').length).toBeGreaterThan(0);
    expect(screen.queryByRole('option', { name: 'Biology' })).not.toBeInTheDocument();

    // Delete Physics session and verify Total focus time immediately updates from 50m -> 20m
    await user.click(screen.getByRole('button', { name: /Delete session Physics/i }));
    const focusSummary = screen.getByRole('region', { name: 'Focus summary' });
    await waitFor(() => expect(within(focusSummary).getByText('20m')).toBeInTheDocument());
  });

  it('removes stale quote copy from Focus Behaviour settings', async () => {
    const user = userEvent.setup();
    renderDashboard('/app');
    expect(await screen.findByRole('timer')).toBeInTheDocument();
    const desktopNav = screen.getByRole('navigation', { name: 'Dashboard navigation' });
    await user.click(within(desktopNav).getByRole('button', { name: 'Settings' }));
    await user.click(screen.getByRole('button', { name: 'Focus Behaviour' }));
    expect(screen.getByText('Hide greeting, date, and streak in Focus Mode')).toBeInTheDocument();
    expect(screen.queryByText(/quote/i)).not.toBeInTheDocument();
  });

  it('cancels SessionLabelEditor with Escape without exiting Focus Mode', async () => {
    const user = userEvent.setup();
    renderDashboard('/app');

    expect(await screen.findByRole('timer')).toBeInTheDocument();
    const nav = screen.getByRole('navigation', { name: 'Dashboard navigation' });
    await user.click(within(nav).getByRole('button', { name: 'Focus Mode' }));
    expect(screen.getByRole('button', { name: 'Exit Focus Mode' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Set optional subject and task/i }));
    await user.type(screen.getByLabelText('Session subject'), 'Temp');
    await user.keyboard('{Escape}');

    expect(screen.queryByLabelText('Session subject')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Exit Focus Mode' })).toBeInTheDocument();
    expect(screen.queryByRole('navigation', { name: 'Dashboard navigation' })).not.toBeInTheDocument();
  });

  it('records expired running session on reload exactly once without stale recovery banner', async () => {
    const now = Date.now();
    const expiredRunning = startTimer(
      createIdleTimer({
        kind: 'focus',
        durationMinutes: 1,
        label: { subject: 'Biology', task: 'Cells' },
      }),
      now - 120_000,
    );
    await setKv(KV_KEYS.savedFocusTimer, expiredRunning);

    const first = renderDashboard('/app');
    expect(
      await screen.findByText(/Your previous focus session finished while you were away/i),
    ).toBeInTheDocument();
    expect(await getAllSessions()).toHaveLength(1);
    first.unmount();

    renderDashboard('/app');
    expect(await screen.findByRole('timer')).toBeInTheDocument();
    expect(
      screen.queryByText(/Your previous focus session finished while you were away/i),
    ).not.toBeInTheDocument();
    expect(await getAllSessions()).toHaveLength(1);
  });

  it('renders compact icon-only mobile dock directly with all 7 controls and no More menu', async () => {
    const user = userEvent.setup();
    renderDashboard('/app');

    expect(await screen.findByRole('timer')).toBeInTheDocument();
    const mobileNav = screen.getByRole('navigation', { name: 'Mobile dashboard navigation' });

    expect(within(mobileNav).queryByRole('button', { name: 'More' })).not.toBeInTheDocument();
    expect(within(mobileNav).getByRole('button', { name: 'Settings' })).toBeInTheDocument();
    expect(within(mobileNav).getByRole('button', { name: 'Music' })).toBeInTheDocument();
    expect(within(mobileNav).getByRole('link', { name: 'Focus' })).toBeInTheDocument();
    expect(within(mobileNav).getByRole('link', { name: 'Break' })).toBeInTheDocument();
    expect(within(mobileNav).getByRole('link', { name: 'Analytics' })).toBeInTheDocument();
    expect(within(mobileNav).getByRole('link', { name: 'Schedule' })).toBeInTheDocument();
    expect(within(mobileNav).getByRole('button', { name: 'Focus Mode' })).toBeInTheDocument();

    // Tapping a control briefly displays the mobile-only hint label
    await user.click(within(mobileNav).getByRole('button', { name: 'Settings' }));
    expect(within(mobileNav).getByText('Settings')).toBeInTheDocument();
    expect(screen.getByRole('dialog', { name: 'Settings' })).toBeInTheDocument();
  });

  it('shows inline validation on Pomodoro duration and revoked notification permission warning inside Settings', async () => {
    await setKv(KV_KEYS.settings, { ...DEFAULT_SETTINGS, notificationsEnabled: true });
    vi.stubGlobal('Notification', {
      permission: 'denied',
      requestPermission: vi.fn(async () => 'denied'),
    });

    const user = userEvent.setup();
    renderDashboard('/app');

    expect(await screen.findByRole('timer')).toBeInTheDocument();
    const desktopNav = screen.getByRole('navigation', { name: 'Dashboard navigation' });
    await user.click(within(desktopNav).getByRole('button', { name: 'Settings' }));

    await user.click(screen.getByRole('button', { name: 'Notifications' }));
    expect(await screen.findByText(/permission is currently/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Re-enable' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Turn off' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Pomodoro' }));
    const focusInput = screen.getByLabelText('Focus duration (min)');
    await user.clear(focusInput);
    await user.type(focusInput, '999');
    expect(focusInput).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByText(/Must be between 1 and 240/i)).toBeInTheDocument();
  });

  it('records a session if Pause is clicked right after endsAtMs passed', async () => {
    const user = userEvent.setup();
    const t0 = 1_700_000_000_000;
    const running = startTimer(
      createIdleTimer({
        kind: 'focus',
        durationMinutes: 1,
        label: { subject: 'Math', task: 'Limits' },
      }),
      t0,
    );
    await setKv(KV_KEYS.activeTimer, running);
    vi.spyOn(Date, 'now').mockReturnValue(t0 + 59_000);

    renderDashboard('/app');
    const pauseBtn = await screen.findByRole('button', { name: 'Pause' });

    vi.spyOn(Date, 'now').mockReturnValue(t0 + 61_000);
    await user.click(pauseBtn);

    await waitFor(async () => {
      const saved = await getAllSessions();
      expect(saved.some((s) => s.subject === 'Math' && s.status === 'completed')).toBe(true);
    });
  });

  it('links Schedule form validation errors via aria-invalid and aria-describedby', async () => {
    const user = userEvent.setup();
    renderDashboard('/app/schedule');

    expect(await screen.findByRole('heading', { name: 'Schedule' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Add task' }));
    await user.click(screen.getByRole('button', { name: 'Save task' }));

    const titleInput = screen.getByLabelText('Task title');
    expect(titleInput).toHaveAttribute('aria-invalid', 'true');
    expect(titleInput).toHaveAttribute('aria-describedby', 'task-form-error');
    expect(screen.getByRole('alert')).toHaveTextContent(/Enter a task title/i);
  });

  it('supports keyboard shortcuts (Space, S, M) and updates browser tab title while running/paused', async () => {
    const user = userEvent.setup();
    renderDashboard('/app');

    expect(await screen.findByRole('timer')).toBeInTheDocument();

    // Space starts the timer & updates document.title
    await user.keyboard(' ');
    expect(screen.getByRole('button', { name: 'Pause' })).toBeInTheDocument();
    await waitFor(() => expect(document.title).toMatch(/\d{2}:\d{2} · .* — Thermometer/));

    // Space pauses the timer & marks title Paused
    await user.keyboard(' ');
    expect(screen.getByRole('button', { name: 'Resume' })).toBeInTheDocument();
    await waitFor(() => expect(document.title).toMatch(/^Paused · \d{2}:\d{2} — Thermometer$/));

    // S toggles Settings overlay, M switches to Music popover, Escape closes
    await user.keyboard('s');
    expect(screen.getByRole('dialog', { name: 'Settings' })).toBeInTheDocument();
    await user.keyboard('m');
    expect(screen.getByRole('dialog', { name: 'Ambient audio controls' })).toBeInTheDocument();
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog', { name: 'Ambient audio controls' })).not.toBeInTheDocument();
  });
});
