import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import {
  DEFAULT_SETTINGS,
  type IAppSettings,
  type IAudioState,
  type IBackupPayload,
  type IFocusSessionRecord,
  type IImportSummary,
  type ImportMode,
  type IScheduleTask,
  type ISessionLabel,
  type ITimerState,
  type NoiseChannelId,
  type OverlayId,
  type SettingsTabId,
  type ThemeId,
  type TimerKind,
} from '../types/domain';
import {
  KV_KEYS,
  clearAllData,
  deleteKv,
  deleteSession,
  deleteTask,
  loadInitialStoreState,
  putSession,
  putTask,
  replaceAllData,
  setKv,
  type PersistenceBackend,
} from '../storage/db';
import { planBackupImport } from '../storage/backup';
import {
  buildSessionRecord,
  createIdleTimer,
  formatCountdown,
  generateId,
  getRemainingMs,
  markInterrupted,
  pauseTimer,
  reconcileTimerAt,
  resetTimer,
  resumeTimer,
  startTimer,
  updateIdleDuration,
  updateTimerLabel,
} from '../engine/timer';
import { calculateStreak, type IStreakSummary } from '../engine/streaks';
import { buildNativeNotificationPayloads } from '../engine/blocker';
import { ambientNoiseEngine } from '../audio/noiseEngine';
import {
  desktopBridge,
  isDesktopApp,
  registerDesktopEventListener,
} from '@/shared/platform/desktop';
import {
  isAndroidNative,
  syncAndroidScheduledNotifications,
} from '@/shared/platform/android';
import { useFullscreen } from '../hooks/useFullscreen';
import {
  fireBrowserNotification,
  getNotificationPermission,
  useReminders,
  type IActiveReminder,
  type NotificationPermissionState,
} from '../hooks/useReminders';

export interface IToastMessage {
  id: number;
  text: string;
  tone: 'neutral' | 'success' | 'warning';
}

export interface IStudyStoreValue {
  ready: boolean;
  backend: PersistenceBackend;
  nowMs: number;
  focusTimer: ITimerState;
  breakTimer: ITimerState;
  sessions: IFocusSessionRecord[];
  tasks: IScheduleTask[];
  settings: IAppSettings;
  streak: IStreakSummary;
  audio: IAudioState;
  audioSupported: boolean;
  focusMode: boolean;
  fullscreenSupported: boolean;
  isFullscreen: boolean;
  // Overlays (non-blocking panels kept outside destination routes)
  activeOverlay: OverlayId;
  settingsTab: SettingsTabId;
  openSettings: (tab?: SettingsTabId) => void;
  toggleSettings: (tab?: SettingsTabId) => void;
  toggleMusic: () => void;
  closeOverlays: () => void;
  setSettingsTab: (tab: SettingsTabId) => void;
  playChimePreview: () => void;
  recoveredSessionBanner: string | null;
  activeReminder: IActiveReminder | null;
  notificationPermission: NotificationPermissionState;
  toast: IToastMessage | null;
  dismissRecoveredBanner: () => void;
  dismissReminder: () => void;
  dismissToast: () => void;
  refreshNotificationPermission: () => void;
  showToast: (text: string, tone?: IToastMessage['tone']) => void;
  // Focus timer controls
  startFocus: () => void;
  pauseFocus: () => void;
  resumeFocus: () => void;
  resetFocus: (saveAsInterrupted?: boolean) => void;
  endFocusEarly: () => void;
  setFocusLabel: (label: ISessionLabel, linkedTaskId?: string | null) => void;
  loadTaskIntoFocus: (task: IScheduleTask) => void;
  // Break timer controls
  startBreak: (kind?: Extract<TimerKind, 'short-break' | 'long-break'>) => void;
  pauseBreak: () => void;
  resumeBreak: () => void;
  resetBreak: (kind?: Extract<TimerKind, 'short-break' | 'long-break'>) => void;
  setBreakKind: (kind: Extract<TimerKind, 'short-break' | 'long-break'>) => void;
  prepareBreakFromFocus: () => void;
  // Focus Mode
  enterFocusMode: () => Promise<void>;
  exitFocusMode: () => Promise<void>;
  toggleFocusMode: () => Promise<void>;
  // Audio
  selectNoiseChannel: (channel: NoiseChannelId | null) => void;
  setAudioVolume: (volume: number) => void;
  toggleAudioMute: () => void;
  // Data CRUD
  updateSettings: (patch: Partial<IAppSettings>) => void;
  setTheme: (themeId: ThemeId) => void;
  addTask: (task: Omit<IScheduleTask, 'id' | 'createdAtMs' | 'updatedAtMs'>) => IScheduleTask;
  updateTask: (id: string, patch: Partial<Omit<IScheduleTask, 'id' | 'createdAtMs'>>) => void;
  removeTask: (id: string) => void;
  toggleTaskComplete: (id: string) => void;
  removeSession: (id: string) => void;
  updateSessionLabel: (id: string, subject: string, task: string) => void;
  importBackup: (
    payload: IBackupPayload,
    mode: ImportMode,
    overwriteSettings?: boolean,
  ) => Promise<IImportSummary>;
  applySyncedData: (data: {
    tasks: IScheduleTask[];
    sessions: IFocusSessionRecord[];
    settings: IAppSettings;
  }) => Promise<void>;
  clearEverything: () => Promise<void>;
}

const StudyStoreContext = createContext<IStudyStoreValue | null>(null);

function sortSessionsDesc(list: IFocusSessionRecord[]): IFocusSessionRecord[] {
  return [...list].sort((a, b) => b.startedAtMs - a.startedAtMs);
}

function sortTasksAsc(list: IScheduleTask[]): IScheduleTask[] {
  return [...list].sort((a, b) => `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`));
}

export function StudyStoreProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [backend, setBackend] = useState<PersistenceBackend>('indexeddb');
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [settings, setSettings] = useState<IAppSettings>(DEFAULT_SETTINGS);
  const [sessions, setSessions] = useState<IFocusSessionRecord[]>([]);
  const [tasks, setTasks] = useState<IScheduleTask[]>([]);
  const [focusTimer, setFocusTimer] = useState<ITimerState>(() =>
    createIdleTimer({ kind: 'focus', durationMinutes: DEFAULT_SETTINGS.focusDurationMinutes }),
  );
  const [breakTimer, setBreakTimer] = useState<ITimerState>(() =>
    createIdleTimer({
      kind: 'short-break',
      durationMinutes: DEFAULT_SETTINGS.shortBreakDurationMinutes,
    }),
  );
  const [audio, setAudio] = useState<IAudioState>({
    channel: null,
    volume: 0.55,
    muted: false,
  });
  const [focusMode, setFocusMode] = useState(false);
  const [activeOverlay, setActiveOverlay] = useState<OverlayId>('none');
  const [settingsTab, setSettingsTab] = useState<SettingsTabId>('general');
  const [recoveredSessionBanner, setRecoveredSessionBanner] = useState<string | null>(null);
  const [toast, setToast] = useState<IToastMessage | null>(null);

  // Refs mirror state so actions compute next values & execute IO outside React state updaters.
  const settingsRef = useRef<IAppSettings>(settings);
  const sessionsRef = useRef<IFocusSessionRecord[]>(sessions);
  const tasksRef = useRef<IScheduleTask[]>(tasks);
  const focusTimerRef = useRef<ITimerState>(focusTimer);
  const breakTimerRef = useRef<ITimerState>(breakTimer);
  const audioRef = useRef<IAudioState>(audio);
  const activeOverlayRef = useRef<OverlayId>(activeOverlay);

  const recordedIdsRef = useRef<Set<string>>(new Set());
  const inFlightIdsRef = useRef<Set<string>>(new Set());
  const lastDisplaySecRef = useRef<{ focus: number; brk: number }>({ focus: -1, brk: -1 });
  const toastTimerRef = useRef<number | null>(null);
  const toastIdRef = useRef(0);
  const wasFullscreenRef = useRef(false);

  const fullscreen = useFullscreen();
  const { isSupported: fullscreenSupported, isFullscreen, enter: enterFs, exit: exitFs } = fullscreen;

  const showToast = useCallback((text: string, tone: IToastMessage['tone'] = 'neutral') => {
    toastIdRef.current += 1;
    setToast({ id: toastIdRef.current, text, tone });
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
    }, 3400);
  }, []);

  const dismissToast = useCallback(() => {
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
      toastTimerRef.current = null;
    }
    setToast(null);
  }, []);

  const runPersist = useCallback(
    (promise: Promise<unknown>, contextLabel: string) => {
      void promise.catch(() => {
        showToast(`Could not save ${contextLabel} to local storage.`, 'warning');
      });
    },
    [showToast],
  );

  const commitFocus = useCallback(
    (next: ITimerState, persist = true) => {
      focusTimerRef.current = next;
      setFocusTimer(next);
      if (persist) {
        runPersist(setKv(KV_KEYS.activeTimer, next), 'focus timer state');
      }
    },
    [runPersist],
  );

  const commitBreak = useCallback(
    (next: ITimerState, persist = true) => {
      breakTimerRef.current = next;
      setBreakTimer(next);
      if (persist) {
        runPersist(setKv(KV_KEYS.activeBreakTimer, next), 'break timer state');
      }
    },
    [runPersist],
  );

  const commitSettings = useCallback(
    (next: IAppSettings, persist = true) => {
      settingsRef.current = next;
      setSettings(next);
      if (persist) {
        runPersist(setKv(KV_KEYS.settings, next), 'settings');
      }
    },
    [runPersist],
  );

  const commitSessions = useCallback((next: IFocusSessionRecord[]) => {
    sessionsRef.current = next;
    setSessions(next);
  }, []);

  const commitTasks = useCallback((next: IScheduleTask[]) => {
    tasksRef.current = next;
    setTasks(next);
  }, []);

  const commitAudio = useCallback((next: IAudioState) => {
    audioRef.current = next;
    setAudio(next);
  }, []);

  const commitOverlay = useCallback((next: OverlayId) => {
    activeOverlayRef.current = next;
    setActiveOverlay(next);
  }, []);

  const openSettings = useCallback(
    (tab?: SettingsTabId) => {
      if (tab) setSettingsTab(tab);
      commitOverlay('settings');
    },
    [commitOverlay],
  );

  const toggleSettings = useCallback(
    (tab?: SettingsTabId) => {
      if (activeOverlayRef.current === 'settings') {
        if (tab && tab !== settingsTab) {
          setSettingsTab(tab);
          return;
        }
        commitOverlay('none');
      } else {
        if (tab) setSettingsTab(tab);
        commitOverlay('settings');
      }
    },
    [commitOverlay, settingsTab],
  );

  const toggleMusic = useCallback(() => {
    commitOverlay(activeOverlayRef.current === 'music' ? 'none' : 'music');
  }, [commitOverlay]);

  const closeOverlays = useCallback(() => {
    commitOverlay('none');
  }, [commitOverlay]);

  const playChimePreview = useCallback(() => {
    ambientNoiseEngine.playChime(settingsRef.current.chimeVolume);
  }, []);

  const recordSessionOnce = useCallback(
    async (record: IFocusSessionRecord | null): Promise<boolean> => {
      if (!record) return false;
      if (recordedIdsRef.current.has(record.id) || inFlightIdsRef.current.has(record.id)) {
        return false;
      }

      inFlightIdsRef.current.add(record.id);
      const prevSessions = sessionsRef.current;
      if (!prevSessions.some((s) => s.id === record.id)) {
        commitSessions(sortSessionsDesc([record, ...prevSessions]));
      }

      try {
        await putSession(record);
        recordedIdsRef.current.add(record.id);
        await setKv(KV_KEYS.recordedSessionIds, Array.from(recordedIdsRef.current).slice(-500));
        return true;
      } catch {
        commitSessions(prevSessions.filter((s) => s.id !== record.id));
        showToast('Could not save session record to local storage.', 'warning');
        return false;
      } finally {
        inFlightIdsRef.current.delete(record.id);
      }
    },
    [commitSessions, showToast],
  );

  const syncTrayState = useCallback((isRunning: boolean, s: IAppSettings = settingsRef.current) => {
    if (!isDesktopApp()) return;
    void desktopBridge.setTrayPreferences({
      minimizeToTrayOnFocus: s.minimizeToTrayOnFocus,
      focusActive: isRunning,
    });
  }, []);

  const handleTimerCompleted = useCallback(
    (completed: ITimerState, now: number, isBreak: boolean) => {
      const rec = buildSessionRecord(completed, 'completed', now);
      void recordSessionOnce(rec);
      const curSettings = settingsRef.current;

      if (curSettings.soundEnabled) {
        ambientNoiseEngine.playChime(curSettings.chimeVolume);
      }

      if (isBreak) {
        if (curSettings.notificationsEnabled) {
          fireBrowserNotification('Break finished', 'Return to your focus session when ready.');
        }
        showToast('Break finished.', 'neutral');
        if (curSettings.autoStartFocus && focusTimerRef.current.status !== 'running') {
          const base =
            focusTimerRef.current.status === 'completed' || focusTimerRef.current.status === 'idle'
              ? createIdleTimer({
                  kind: 'focus',
                  durationMinutes: curSettings.focusDurationMinutes,
                  label: focusTimerRef.current.label,
                  linkedTaskId: focusTimerRef.current.linkedTaskId,
                })
              : focusTimerRef.current;
          const nextFocus =
            base.status === 'paused' || base.status === 'interrupted'
              ? resumeTimer(base, now)
              : startTimer(base, now);
          commitFocus(nextFocus, true);
          syncTrayState(true);
        }
      } else {
        syncTrayState(false);
        if (curSettings.notificationsEnabled) {
          fireBrowserNotification(
            'Focus session completed',
            completed.label.subject
              ? `${completed.label.subject}${completed.label.task ? ` · ${completed.label.task}` : ''}`
              : 'Take a calm break when you are ready.',
          );
        }
        showToast('Focus session completed and saved locally.', 'success');
        if (curSettings.autoStartBreak && breakTimerRef.current.status !== 'running') {
          const completedFocusCount =
            sessionsRef.current.filter((s) => s.kind === 'focus' && s.status === 'completed')
              .length + 1;
          const useLong =
            curSettings.longBreakInterval > 0 &&
            completedFocusCount % curSettings.longBreakInterval === 0;
          const targetKind: Extract<TimerKind, 'short-break' | 'long-break'> = useLong
            ? 'long-break'
            : 'short-break';
          const mins = useLong
            ? curSettings.longBreakDurationMinutes
            : curSettings.shortBreakDurationMinutes;
          const nextBreak = startTimer(createIdleTimer({ kind: targetKind, durationMinutes: mins }), now);
          commitBreak(nextBreak, true);
        }
      }
    },
    [commitBreak, commitFocus, recordSessionOnce, showToast, syncTrayState],
  );

  // Hydrate state from IndexedDB and migrate legacy savedFocusTimer into single activeTimer key.
  useEffect(() => {
    let active = true;
    void loadInitialStoreState().then(async (loaded) => {
      if (!active) return;

      const now = Date.now();
      recordedIdsRef.current = new Set(loaded.recordedSessionIds);
      setBackend(loaded.backend);
      commitSettings(loaded.settings, false);
      commitSessions(loaded.sessions);
      commitTasks(loaded.tasks);

      const storedFocus = loaded.activeTimer ?? loaded.savedFocusTimer;
      if (loaded.savedFocusTimer !== null) {
        runPersist(deleteKv(KV_KEYS.savedFocusTimer), 'timer key migration');
      }

      if (storedFocus && storedFocus.kind === 'focus') {
        const reconciled = reconcileTimerAt(storedFocus, now);
        if (storedFocus.status === 'running' && reconciled.status === 'completed') {
          const rec = buildSessionRecord(reconciled, 'completed', now);
          await recordSessionOnce(rec);
          setRecoveredSessionBanner(
            'Your previous focus session finished while you were away and was recorded.',
          );
        } else if (storedFocus.status === 'running') {
          setRecoveredSessionBanner(
            'Recovered your running focus session accurately from saved timestamps.',
          );
        } else if (storedFocus.status === 'paused' || storedFocus.status === 'interrupted') {
          setRecoveredSessionBanner(
            'Recovered your unfinished focus session. Resume or reset when ready.',
          );
        }
        commitFocus(reconciled, true);
      } else {
        commitFocus(
          createIdleTimer({
            kind: 'focus',
            durationMinutes: loaded.settings.focusDurationMinutes,
          }),
          false,
        );
      }

      if (loaded.activeBreakTimer) {
        const reconciledBreak = reconcileTimerAt(loaded.activeBreakTimer, now);
        if (loaded.activeBreakTimer.status === 'running' && reconciledBreak.status === 'completed') {
          const rec = buildSessionRecord(reconciledBreak, 'completed', now);
          await recordSessionOnce(rec);
        }
        commitBreak(reconciledBreak, true);
      } else {
        commitBreak(
          createIdleTimer({
            kind: 'short-break',
            durationMinutes: loaded.settings.shortBreakDurationMinutes,
          }),
          false,
        );
      }

      setNowMs(now);
      setReady(true);
    });

    return () => {
      active = false;
    };
  }, [commitBreak, commitFocus, commitSessions, commitSettings, commitTasks, recordSessionOnce, runPersist]);

  // Apply selected theme, font style, density, and motion preference scoped to /app.
  // Uses data-tm-theme so Astryx <Theme> owning data-theme="dark" never collides.
  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute('data-tm-theme', settings.themeId);
    root.setAttribute('data-font', settings.fontStyle);
    root.setAttribute('data-density', settings.density);
    root.setAttribute('data-motion', settings.animationsEnabled ? 'full' : 'reduced');
    return () => {
      root.removeAttribute('data-tm-theme');
      root.removeAttribute('data-font');
      root.removeAttribute('data-density');
      root.removeAttribute('data-motion');
    };
  }, [settings.animationsEnabled, settings.density, settings.fontStyle, settings.themeId]);

  // Listen to native tray stop-focus events on Windows desktop.
  useEffect(() => {
    if (!ready || !isDesktopApp()) return;
    let disposed = false;
    let unlisten: (() => void) | null = null;

    void registerDesktopEventListener('thermometer://tray-stop-focus', () => {
      if (focusTimerRef.current.status === 'running') {
        const now = Date.now();
        const next = pauseTimer(focusTimerRef.current, now);
        setNowMs(now);
        commitFocus(next, true);
        syncTrayState(false);
        showToast('Focus session paused from system tray.', 'neutral');
      }
    }).then((fn) => {
      if (!fn) return;
      if (disposed) fn();
      else unlisten = fn;
    });

    return () => {
      disposed = true;
      unlisten?.();
    };
  }, [commitFocus, ready, showToast, syncTrayState]);

  // Synchronize tray preference on startup and when Focus state changes.
  useEffect(() => {
    if (!ready || !isDesktopApp()) return;
    syncTrayState(focusTimer.status === 'running');
  }, [focusTimer.status, ready, settings.minimizeToTrayOnFocus, syncTrayState]);

  // Sync future uncompleted tasks to native Windows scheduled notifications whenever hydrated.
  useEffect(() => {
    if (!ready) return;
    if (isDesktopApp()) {
      const payloads = buildNativeNotificationPayloads(tasks, Date.now());
      void desktopBridge.syncAllNotifications(payloads);
    }
    if (isAndroidNative()) {
      const payloads = buildNativeNotificationPayloads(tasks, Date.now());
      void syncAndroidScheduledNotifications(payloads);
    }
  }, [ready, tasks]);

  // Live countdown in browser tab title while Focus or Break timer is running/paused.
  useEffect(() => {
    const defaultTitle = 'Thermometer — Plan the work. Hold the focus. Make time count.';
    const activeTimer =
      focusTimer.status === 'running' || focusTimer.status === 'paused'
        ? focusTimer
        : breakTimer.status === 'running' || breakTimer.status === 'paused'
          ? breakTimer
          : null;

    if (!activeTimer) {
      document.title = defaultTitle;
      return;
    }

    const countdown = formatCountdown(getRemainingMs(activeTimer, nowMs));
    const kindLabel =
      activeTimer.kind === 'focus'
        ? activeTimer.label.subject.trim() || 'Focus'
        : activeTimer.kind === 'long-break'
          ? 'Long break'
          : 'Break';
    document.title =
      activeTimer.status === 'paused'
        ? `Paused · ${countdown} — Thermometer`
        : `${countdown} · ${kindLabel} — Thermometer`;

    return () => {
      document.title = defaultTitle;
    };
  }, [breakTimer, focusTimer, nowMs]);

  // Cleanup audio & timers when unmounting dashboard shell.
  useEffect(() => {
    return () => {
      ambientNoiseEngine.dispose();
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  // Reconcile timers from true wall-clock timestamps while running and on tab return.
  const anyRunning = focusTimer.status === 'running' || breakTimer.status === 'running';

  const reconcileLiveTimers = useCallback(
    (forceClockUpdate = false) => {
      const now = Date.now();
      let completedAny = false;

      const prevFocus = focusTimerRef.current;
      if (prevFocus.status === 'running') {
        const nextFocus = reconcileTimerAt(prevFocus, now);
        if (nextFocus.status === 'completed') {
          completedAny = true;
          commitFocus(nextFocus, true);
          handleTimerCompleted(nextFocus, now, false);
        }
      }

      const prevBreak = breakTimerRef.current;
      if (prevBreak.status === 'running') {
        const nextBreak = reconcileTimerAt(prevBreak, now);
        if (nextBreak.status === 'completed') {
          completedAny = true;
          commitBreak(nextBreak, true);
          handleTimerCompleted(nextBreak, now, true);
        }
      }

      // Only trigger React re-renders once per displayed whole second (or on completion / return).
      const focusSec =
        focusTimerRef.current.status === 'running'
          ? Math.ceil(getRemainingMs(focusTimerRef.current, now) / 1000)
          : -1;
      const breakSec =
        breakTimerRef.current.status === 'running'
          ? Math.ceil(getRemainingMs(breakTimerRef.current, now) / 1000)
          : -1;

      if (
        forceClockUpdate ||
        completedAny ||
        focusSec !== lastDisplaySecRef.current.focus ||
        breakSec !== lastDisplaySecRef.current.brk
      ) {
        lastDisplaySecRef.current = { focus: focusSec, brk: breakSec };
        setNowMs(now);
      }
    },
    [commitBreak, commitFocus, handleTimerCompleted],
  );

  useEffect(() => {
    if (!anyRunning) {
      lastDisplaySecRef.current = { focus: -1, brk: -1 };
      const syncIdleClock = () => setNowMs(Date.now());
      const idleId = window.setInterval(syncIdleClock, 60_000);
      const onVisibilityIdle = () => {
        if (document.visibilityState === 'visible') syncIdleClock();
      };
      document.addEventListener('visibilitychange', onVisibilityIdle);
      window.addEventListener('focus', syncIdleClock);
      return () => {
        window.clearInterval(idleId);
        document.removeEventListener('visibilitychange', onVisibilityIdle);
        window.removeEventListener('focus', syncIdleClock);
      };
    }
    const intervalId = window.setInterval(() => reconcileLiveTimers(false), 250);
    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        reconcileLiveTimers(true);
      }
    };
    const onFocus = () => reconcileLiveTimers(true);
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('focus', onFocus);
    return () => {
      window.clearInterval(intervalId);
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('focus', onFocus);
    };
  }, [anyRunning, reconcileLiveTimers]);

  // Synchronize Focus Mode when browser exits native fullscreen via Escape (fullscreenchange).
  useEffect(() => {
    if (wasFullscreenRef.current && !isFullscreen) {
      setFocusMode(false);
    }
    wasFullscreenRef.current = isFullscreen;
  }, [isFullscreen]);

  // Escape key exits Focus Mode only when no overlay is open (overlays consume Escape first).
  useEffect(() => {
    if (!focusMode) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && activeOverlayRef.current === 'none') {
        setFocusMode(false);
        void exitFs();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [exitFs, focusMode]);

  // Focus timer actions (all pure state updates + IO outside updaters)
  const startFocus = useCallback(() => {
    const now = Date.now();
    const prev = focusTimerRef.current;
    const base =
      prev.status === 'completed'
        ? createIdleTimer({
            kind: 'focus',
            durationMinutes: settingsRef.current.focusDurationMinutes,
            label: prev.label,
            linkedTaskId: prev.linkedTaskId,
          })
        : prev;
    const next = startTimer(base, now);
    setRecoveredSessionBanner(null);
    setNowMs(now);
    commitFocus(next, true);
    syncTrayState(true);
    if (settingsRef.current.soundEnabled && settingsRef.current.clockSoundsEnabled) {
      ambientNoiseEngine.playClockStart(settingsRef.current.chimeVolume);
    }
  }, [commitFocus, syncTrayState]);

  const pauseFocus = useCallback(() => {
    const now = Date.now();
    const prev = focusTimerRef.current;
    if (prev.status !== 'running') return;
    const next = pauseTimer(prev, now);
    setNowMs(now);
    commitFocus(next, true);
    syncTrayState(false);
    if (next.status === 'completed') {
      handleTimerCompleted(next, now, false);
    } else if (settingsRef.current.soundEnabled && settingsRef.current.clockSoundsEnabled) {
      ambientNoiseEngine.playClockStop(settingsRef.current.chimeVolume);
    }
  }, [commitFocus, handleTimerCompleted, syncTrayState]);

  const resumeFocus = useCallback(() => {
    const now = Date.now();
    const prev = focusTimerRef.current;
    const next = resumeTimer(prev, now);
    setRecoveredSessionBanner(null);
    setNowMs(now);
    commitFocus(next, true);
    syncTrayState(next.status === 'running');
    if (prev.status !== 'completed' && next.status === 'completed') {
      handleTimerCompleted(next, now, false);
    } else if (settingsRef.current.soundEnabled && settingsRef.current.clockSoundsEnabled) {
      ambientNoiseEngine.playClockStart(settingsRef.current.chimeVolume);
    }
  }, [commitFocus, handleTimerCompleted, syncTrayState]);

  const resetFocus = useCallback(
    (saveAsInterrupted = false) => {
      const now = Date.now();
      const prev = focusTimerRef.current;
      setRecoveredSessionBanner(null);
      setNowMs(now);

      if (
        prev.status !== 'idle' &&
        settingsRef.current.soundEnabled &&
        settingsRef.current.clockSoundsEnabled
      ) {
        ambientNoiseEngine.playClockStop(settingsRef.current.chimeVolume);
      }

      if (
        saveAsInterrupted &&
        (prev.status === 'running' || prev.status === 'paused' || prev.status === 'interrupted')
      ) {
        const rec = buildSessionRecord(prev, 'interrupted', now);
        if (rec) {
          void recordSessionOnce(rec).then((saved) => {
            if (saved) {
              showToast('Partial session saved as interrupted.', 'neutral');
            }
          });
        }
      }

      const next = resetTimer(prev, settingsRef.current.focusDurationMinutes);
      commitFocus(next, true);
      syncTrayState(false);
    },
    [commitFocus, recordSessionOnce, showToast, syncTrayState],
  );

  const endFocusEarly = useCallback(() => {
    const now = Date.now();
    const next = markInterrupted(focusTimerRef.current, now);
    setNowMs(now);
    commitFocus(next, true);
    syncTrayState(false);
  }, [commitFocus, syncTrayState]);

  const setFocusLabel = useCallback(
    (label: ISessionLabel, linkedTaskId?: string | null) => {
      const next = updateTimerLabel(focusTimerRef.current, label, linkedTaskId);
      commitFocus(next, true);
    },
    [commitFocus],
  );

  const loadTaskIntoFocus = useCallback(
    (task: IScheduleTask) => {
      const now = Date.now();
      const prev = focusTimerRef.current;
      const next =
        prev.status === 'idle' || prev.status === 'completed'
          ? createIdleTimer({
              kind: 'focus',
              durationMinutes: task.durationMinutes || settingsRef.current.focusDurationMinutes,
              label: { subject: task.subject, task: task.title },
              linkedTaskId: task.id,
            })
          : updateTimerLabel(prev, { subject: task.subject, task: task.title }, task.id);
      setNowMs(now);
      commitFocus(next, true);
      showToast(`Loaded "${task.title}" into Focus.`, 'success');
    },
    [commitFocus, showToast],
  );

  // Break timer actions (never destroy Focus timer state; respects pauseFocusOnBreak preference)
  const prepareBreakFromFocus = useCallback(() => {
    if (!settingsRef.current.pauseFocusOnBreak) return;
    const prev = focusTimerRef.current;
    if (prev.status !== 'running') return;
    pauseFocus();
  }, [pauseFocus]);

  const setBreakKind = useCallback(
    (kind: Extract<TimerKind, 'short-break' | 'long-break'>) => {
      const mins =
        kind === 'short-break'
          ? settingsRef.current.shortBreakDurationMinutes
          : settingsRef.current.longBreakDurationMinutes;
      const next = createIdleTimer({ kind, durationMinutes: mins });
      commitBreak(next, true);
    },
    [commitBreak],
  );

  const startBreak = useCallback(
    (kind?: Extract<TimerKind, 'short-break' | 'long-break'>) => {
      const now = Date.now();
      const prev = breakTimerRef.current;
      const targetKind: Extract<TimerKind, 'short-break' | 'long-break'> =
        kind ?? (prev.kind === 'long-break' ? 'long-break' : 'short-break');
      const mins =
        targetKind === 'short-break'
          ? settingsRef.current.shortBreakDurationMinutes
          : settingsRef.current.longBreakDurationMinutes;
      const base =
        prev.status === 'completed' || (kind !== undefined && prev.kind !== kind)
          ? createIdleTimer({ kind: targetKind, durationMinutes: mins })
          : prev;
      const next = startTimer(base, now);
      setNowMs(now);
      commitBreak(next, true);
      if (settingsRef.current.soundEnabled && settingsRef.current.clockSoundsEnabled) {
        ambientNoiseEngine.playClockStart(settingsRef.current.chimeVolume);
      }
    },
    [commitBreak],
  );

  const pauseBreak = useCallback(() => {
    const now = Date.now();
    const prev = breakTimerRef.current;
    if (prev.status !== 'running') return;
    const next = pauseTimer(prev, now);
    setNowMs(now);
    commitBreak(next, true);
    if (next.status === 'completed') {
      handleTimerCompleted(next, now, true);
    } else if (settingsRef.current.soundEnabled && settingsRef.current.clockSoundsEnabled) {
      ambientNoiseEngine.playClockStop(settingsRef.current.chimeVolume);
    }
  }, [commitBreak, handleTimerCompleted]);

  const resumeBreak = useCallback(() => {
    const now = Date.now();
    const prev = breakTimerRef.current;
    const next = resumeTimer(prev, now);
    setNowMs(now);
    commitBreak(next, true);
    if (prev.status !== 'completed' && next.status === 'completed') {
      handleTimerCompleted(next, now, true);
    } else if (settingsRef.current.soundEnabled && settingsRef.current.clockSoundsEnabled) {
      ambientNoiseEngine.playClockStart(settingsRef.current.chimeVolume);
    }
  }, [commitBreak, handleTimerCompleted]);

  const resetBreak = useCallback(
    (kind?: Extract<TimerKind, 'short-break' | 'long-break'>) => {
      const prev = breakTimerRef.current;
      const targetKind: Extract<TimerKind, 'short-break' | 'long-break'> =
        kind ?? (prev.kind === 'long-break' ? 'long-break' : 'short-break');
      const mins =
        targetKind === 'short-break'
          ? settingsRef.current.shortBreakDurationMinutes
          : settingsRef.current.longBreakDurationMinutes;
      const next = createIdleTimer({ kind: targetKind, durationMinutes: mins });
      commitBreak(next, true);
    },
    [commitBreak],
  );

  // Focus Mode (independent of Settings/Music overlays and routes)
  const enterFocusMode = useCallback(async () => {
    commitOverlay('none');
    setFocusMode(true);
    if (settingsRef.current.focusModeFullscreen) {
      await enterFs();
    }
  }, [commitOverlay, enterFs]);

  const exitFocusMode = useCallback(async () => {
    setFocusMode(false);
    await exitFs();
  }, [exitFs]);

  const toggleFocusMode = useCallback(async () => {
    if (focusMode) {
      await exitFocusMode();
    } else {
      await enterFocusMode();
    }
  }, [enterFocusMode, exitFocusMode, focusMode]);

  // Ambient audio controls (pure state + engine kept in exact sync)
  const selectNoiseChannel = useCallback(
    (channel: NoiseChannelId | null) => {
      const prev = audioRef.current;
      if (channel === null || prev.channel === channel) {
        ambientNoiseEngine.stop();
        commitAudio({ ...prev, channel: null });
        return;
      }
      // Explicitly unmute on channel selection so UI and gain match 1:1.
      const ok = ambientNoiseEngine.start(channel, prev.volume, false);
      if (!ok) {
        showToast('Web Audio is not available in this browser.', 'warning');
        commitAudio({ ...prev, channel: null });
        return;
      }
      commitAudio({ ...prev, channel, muted: false });
    },
    [commitAudio, showToast],
  );

  const setAudioVolume = useCallback(
    (volume: number) => {
      const clamped = Math.min(1, Math.max(0, volume));
      const prev = audioRef.current;
      ambientNoiseEngine.setGain(clamped, prev.muted);
      commitAudio({ ...prev, volume: clamped });
    },
    [commitAudio],
  );

  const toggleAudioMute = useCallback(() => {
    const prev = audioRef.current;
    const nextMuted = !prev.muted;
    ambientNoiseEngine.setGain(prev.volume, nextMuted);
    commitAudio({ ...prev, muted: nextMuted });
  }, [commitAudio]);

  // Settings & theme
  const updateSettings = useCallback(
    (patch: Partial<IAppSettings>) => {
      const next = { ...settingsRef.current, ...patch };
      commitSettings(next, true);

      if (patch.focusDurationMinutes !== undefined && focusTimerRef.current.status === 'idle') {
        const updated = updateIdleDuration(focusTimerRef.current, next.focusDurationMinutes);
        commitFocus(updated, true);
      }

      if (
        (patch.shortBreakDurationMinutes !== undefined ||
          patch.longBreakDurationMinutes !== undefined) &&
        breakTimerRef.current.status === 'idle'
      ) {
        const mins =
          breakTimerRef.current.kind === 'long-break'
            ? next.longBreakDurationMinutes
            : next.shortBreakDurationMinutes;
        const updated = updateIdleDuration(breakTimerRef.current, mins);
        commitBreak(updated, true);
      }
    },
    [commitBreak, commitFocus, commitSettings],
  );

  const setTheme = useCallback(
    (themeId: ThemeId) => {
      updateSettings({ themeId });
    },
    [updateSettings],
  );

  // Schedule CRUD
  const addTask = useCallback(
    (input: Omit<IScheduleTask, 'id' | 'createdAtMs' | 'updatedAtMs'>): IScheduleTask => {
      const now = Date.now();
      const task: IScheduleTask = {
        ...input,
        id: generateId('tsk'),
        createdAtMs: now,
        updatedAtMs: now,
      };
      commitTasks(sortTasksAsc([...tasksRef.current, task]));
      runPersist(putTask(task), 'scheduled task');
      return task;
    },
    [commitTasks, runPersist],
  );

  const updateTask = useCallback(
    (id: string, patch: Partial<Omit<IScheduleTask, 'id' | 'createdAtMs'>>) => {
      const now = Date.now();
      let updated: IScheduleTask | null = null;
      const nextList = tasksRef.current.map((t) => {
        if (t.id !== id) return t;
        updated = { ...t, ...patch, updatedAtMs: now };
        return updated;
      });
      if (!updated) return;
      commitTasks(sortTasksAsc(nextList));
      runPersist(putTask(updated), 'task changes');
    },
    [commitTasks, runPersist],
  );

  const removeTask = useCallback(
    (id: string) => {
      const prev = tasksRef.current;
      commitTasks(prev.filter((t) => t.id !== id));
      void deleteTask(id).catch(() => {
        commitTasks(prev);
        showToast('Could not delete task from local storage.', 'warning');
      });
    },
    [commitTasks, showToast],
  );

  const toggleTaskComplete = useCallback(
    (id: string) => {
      const now = Date.now();
      let updated: IScheduleTask | null = null;
      const nextList = tasksRef.current.map((t) => {
        if (t.id !== id) return t;
        updated = { ...t, completed: !t.completed, updatedAtMs: now };
        return updated;
      });
      if (!updated) return;
      commitTasks(nextList);
      runPersist(putTask(updated), 'task status');
    },
    [commitTasks, runPersist],
  );

  const removeSession = useCallback(
    (id: string) => {
      const prev = sessionsRef.current;
      commitSessions(prev.filter((s) => s.id !== id));
      void deleteSession(id).catch(() => {
        commitSessions(prev);
        showToast('Could not delete session from local storage.', 'warning');
      });
    },
    [commitSessions, showToast],
  );

  const updateSessionLabel = useCallback(
    (id: string, subject: string, task: string) => {
      const prev = sessionsRef.current;
      let updated: IFocusSessionRecord | null = null;
      const nextList = prev.map((s) => {
        if (s.id !== id) return s;
        updated = { ...s, subject: subject.trim(), task: task.trim() };
        return updated;
      });
      if (!updated) return;
      commitSessions(nextList);
      runPersist(putSession(updated), 'session label');
    },
    [commitSessions, runPersist],
  );

  const applySyncedData = useCallback(
    async (data: {
      tasks: IScheduleTask[];
      sessions: IFocusSessionRecord[];
      settings: IAppSettings;
    }) => {
      const nextRecordedIds = Array.from(new Set(data.sessions.map((s) => s.id))).slice(-500);
      await replaceAllData({
        sessions: data.sessions,
        tasks: data.tasks,
        settings: data.settings,
        recordedSessionIds: nextRecordedIds,
      });
      recordedIdsRef.current = new Set(nextRecordedIds);
      commitSessions(data.sessions);
      commitTasks(data.tasks);
      commitSettings(data.settings, false);
    },
    [commitSessions, commitSettings, commitTasks],
  );

  // Backup import & clear (atomic transaction, latest refs, idle timer sync, permission safety)
  const importBackup = useCallback(
    async (
      payload: IBackupPayload,
      mode: ImportMode,
      overwriteSettings = false,
    ): Promise<IImportSummary> => {
      const planned = planBackupImport({
        existingSessions: sessionsRef.current,
        existingTasks: tasksRef.current,
        existingSettings: settingsRef.current,
        incoming: payload,
        mode,
        overwriteSettings,
      });

      const canNotify = getNotificationPermission() === 'granted';
      const safeSettings: IAppSettings = canNotify
        ? planned.settings
        : { ...planned.settings, notificationsEnabled: false };

      const nextRecordedIds = Array.from(new Set(planned.sessions.map((s) => s.id))).slice(-500);

      await replaceAllData({
        sessions: planned.sessions,
        tasks: planned.tasks,
        settings: safeSettings,
        recordedSessionIds: nextRecordedIds,
      });

      recordedIdsRef.current = new Set(nextRecordedIds);
      commitSessions(planned.sessions);
      commitTasks(planned.tasks);
      commitSettings(safeSettings, false);

      if (mode === 'replace') {
        setRecoveredSessionBanner(null);
        commitFocus(
          createIdleTimer({
            kind: 'focus',
            durationMinutes: safeSettings.focusDurationMinutes,
          }),
          true,
        );
        commitBreak(
          createIdleTimer({
            kind: 'short-break',
            durationMinutes: safeSettings.shortBreakDurationMinutes,
          }),
          true,
        );
      } else {
        if (focusTimerRef.current.status === 'idle') {
          commitFocus(
            updateIdleDuration(focusTimerRef.current, safeSettings.focusDurationMinutes),
            true,
          );
        }
        if (breakTimerRef.current.status === 'idle') {
          const mins =
            breakTimerRef.current.kind === 'long-break'
              ? safeSettings.longBreakDurationMinutes
              : safeSettings.shortBreakDurationMinutes;
          commitBreak(updateIdleDuration(breakTimerRef.current, mins), true);
        }
      }

      showToast(
        mode === 'merge' ? 'Backup merged locally.' : 'Backup replaced local data.',
        'success',
      );
      return planned.summary;
    },
    [commitBreak, commitFocus, commitSessions, commitSettings, commitTasks, showToast],
  );

  const clearEverything = useCallback(async () => {
    await clearAllData();
    ambientNoiseEngine.stop();
    recordedIdsRef.current.clear();
    inFlightIdsRef.current.clear();
    commitSessions([]);
    commitTasks([]);
    commitSettings(DEFAULT_SETTINGS, false);
    commitFocus(
      createIdleTimer({ kind: 'focus', durationMinutes: DEFAULT_SETTINGS.focusDurationMinutes }),
      false,
    );
    commitBreak(
      createIdleTimer({
        kind: 'short-break',
        durationMinutes: DEFAULT_SETTINGS.shortBreakDurationMinutes,
      }),
      false,
    );
    commitAudio({ channel: null, volume: 0.55, muted: false });
    setRecoveredSessionBanner(null);
    showToast('All local Thermometer data cleared.', 'neutral');
  }, [commitAudio, commitBreak, commitFocus, commitSessions, commitSettings, commitTasks, showToast]);

  const streak = useMemo(
    () => calculateStreak(sessions, settings.dailyGoalMinutes, nowMs),
    [sessions, settings.dailyGoalMinutes, nowMs],
  );

  const reminders = useReminders({
    tasks,
    notificationsEnabled: settings.notificationsEnabled,
    ready,
  });

  const dismissRecoveredBanner = useCallback(() => setRecoveredSessionBanner(null), []);

  const value = useMemo<IStudyStoreValue>(
    () => ({
      ready,
      backend,
      nowMs,
      focusTimer,
      breakTimer,
      sessions,
      tasks,
      settings,
      streak,
      audio,
      audioSupported: ambientNoiseEngine.isSupported(),
      focusMode,
      fullscreenSupported,
      isFullscreen,
      activeOverlay,
      settingsTab,
      openSettings,
      toggleSettings,
      toggleMusic,
      closeOverlays,
      setSettingsTab,
      playChimePreview,
      recoveredSessionBanner,
      activeReminder: reminders.activeReminder,
      notificationPermission: reminders.permission,
      toast,
      dismissRecoveredBanner,
      dismissReminder: reminders.dismissReminder,
      dismissToast,
      refreshNotificationPermission: reminders.refreshPermission,
      showToast,
      startFocus,
      pauseFocus,
      resumeFocus,
      resetFocus,
      endFocusEarly,
      setFocusLabel,
      loadTaskIntoFocus,
      startBreak,
      pauseBreak,
      resumeBreak,
      resetBreak,
      setBreakKind,
      prepareBreakFromFocus,
      enterFocusMode,
      exitFocusMode,
      toggleFocusMode,
      selectNoiseChannel,
      setAudioVolume,
      toggleAudioMute,
      updateSettings,
      setTheme,
      addTask,
      updateTask,
      removeTask,
      toggleTaskComplete,
      removeSession,
      updateSessionLabel,
      importBackup,
      applySyncedData,
      clearEverything,
    }),
    [
      activeOverlay,
      addTask,
      applySyncedData,
      audio,
      backend,
      breakTimer,
      clearEverything,
      closeOverlays,
      dismissRecoveredBanner,
      dismissToast,
      endFocusEarly,
      enterFocusMode,
      exitFocusMode,
      focusMode,
      focusTimer,
      fullscreenSupported,
      importBackup,
      isFullscreen,
      loadTaskIntoFocus,
      nowMs,
      openSettings,
      pauseBreak,
      pauseFocus,
      playChimePreview,
      prepareBreakFromFocus,
      ready,
      recoveredSessionBanner,
      reminders.activeReminder,
      reminders.dismissReminder,
      reminders.permission,
      reminders.refreshPermission,
      removeSession,
      removeTask,
      updateSessionLabel,
      resetBreak,
      resetFocus,
      resumeBreak,
      resumeFocus,
      selectNoiseChannel,
      sessions,
      setAudioVolume,
      setBreakKind,
      setFocusLabel,
      setTheme,
      settings,
      settingsTab,
      showToast,
      startBreak,
      startFocus,
      streak,
      tasks,
      toast,
      toggleAudioMute,
      toggleFocusMode,
      toggleMusic,
      toggleSettings,
      toggleTaskComplete,
      updateSettings,
      updateTask,
    ],
  );

  return <StudyStoreContext.Provider value={value}>{children}</StudyStoreContext.Provider>;
}

export function useStudyStore(): IStudyStoreValue {
  const ctx = useContext(StudyStoreContext);
  if (!ctx) {
    throw new Error('useStudyStore must be used inside StudyStoreProvider.');
  }
  return ctx;
}
