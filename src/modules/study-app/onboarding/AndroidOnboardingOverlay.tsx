import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  BarChart3,
  CalendarDays,
  Menu,
  Shield,
  Timer,
  Users,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  detectAndroidFirstRun,
  markAndroidOnboardingCompleted,
  setTutorialPreviewActive,
} from './androidOnboarding';
import { buttonClasses } from '@/shared/ui';

type OnboardingStage = 'welcome' | 'promise' | 'choice' | 'tour' | 'goodbye';

interface ITourStep {
  id: 'timer' | 'analytics' | 'schedule' | 'sidebar' | 'blocker-preview' | 'together-preview';
  route: string;
  title: string;
  body: string;
  detail: string;
  positionClass: string;
  icon: typeof Timer;
}

/**
 * Interactive walkthrough steps for fresh Android installs ONLY.
 * - Never shows or mentions Workspace.
 * - Never requests permissions or triggers Blocker's first-visit permission intro.
 * - Never creates fake sessions, tasks, reminders, or rooms.
 */
const TOUR_STEPS: readonly ITourStep[] = [
  {
    id: 'timer',
    route: '/app',
    title: 'Focus timer',
    body: 'This is your main focus dial. Tap Start to begin a session, Pause whenever you step away, and switch to Break from the bottom dock.',
    detail: 'Open Settings (gear icon) anytime to customize your focus, short break, and long break durations.',
    positionClass: 'mt-auto mb-20',
    icon: Timer,
  },
  {
    id: 'analytics',
    route: '/app/analytics',
    title: 'Analytics & Focus Timeline',
    body: 'Track completed sessions, streaks, and your daily Focus Timeline once you start logging real sessions.',
    detail: 'Everything shown here comes strictly from your local history — zero invented numbers.',
    positionClass: 'mt-auto mb-20',
    icon: BarChart3,
  },
  {
    id: 'schedule',
    route: '/app/schedule',
    title: 'Schedule',
    body: 'Plan tasks across the week and send any scheduled item straight into your focus timer with one tap.',
    detail: 'No tasks are added during this walkthrough — create yours whenever you are ready.',
    positionClass: 'mt-auto mb-20',
    icon: CalendarDays,
  },
  {
    id: 'sidebar',
    route: '/app',
    title: 'Menu sidebar',
    body: 'Tap the top-left menu icon to move between Home, Distraction Blocker, and Focus Together.',
    detail: 'Quick Capture (tasks, notes, reminders) also lives right inside this menu on Android.',
    positionClass: 'mt-16 mb-auto',
    icon: Menu,
  },
  {
    id: 'blocker-preview',
    route: '/app/blocker',
    title: 'Distraction Blocker (preview)',
    body: 'Distraction Blocker pauses apps you choose while a focus session is running. No permissions are requested during this preview.',
    detail: 'You will review setup only the first time you open Distraction Blocker on your own.',
    positionClass: 'mt-auto mb-20',
    icon: Shield,
  },
  {
    id: 'together-preview',
    route: '/app/together',
    title: 'Study Together (preview)',
    body: 'Study side-by-side with friends in private invite-only rooms using a shared countdown and optional chat or video.',
    detail: 'No room is created or joined during this tutorial.',
    positionClass: 'mt-auto mb-20',
    icon: Users,
  },
];

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function playTone(
  ctxRef: React.MutableRefObject<AudioContext | null>,
  muted: boolean,
  freq: number,
  durationSec: number,
  volume = 0.025,
) {
  if (muted || typeof window === 'undefined') return;
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    if (!ctxRef.current) ctxRef.current = new AudioCtx();
    const ctx = ctxRef.current;
    if (ctx.state === 'suspended') {
      void ctx.resume();
    }
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(volume, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + durationSec);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + durationSec);
  } catch {
    // Audio playback is strictly optional.
  }
}

function useTypewriter(text: string, active: boolean, muted: boolean, ctxRef: React.MutableRefObject<AudioContext | null>) {
  const [displayed, setDisplayed] = useState(prefersReducedMotion() ? text : '');

  useEffect(() => {
    if (!active) return;
    if (prefersReducedMotion()) {
      setDisplayed(text);
      return;
    }
    setDisplayed('');
    let idx = 0;
    const timer = window.setInterval(() => {
      idx += 1;
      setDisplayed(text.slice(0, idx));
      if (idx % 2 === 1 && text[idx - 1] && text[idx - 1] !== ' ') {
        playTone(ctxRef, muted, 520 + (idx % 5) * 28, 0.025, 0.012);
      }
      if (idx >= text.length) {
        window.clearInterval(timer);
      }
    }, 32);
    return () => window.clearInterval(timer);
  }, [active, ctxRef, muted, text]);

  return displayed;
}

export interface IAndroidOnboardingOverlayProps {
  hasExistingUserData: boolean;
}

export function AndroidOnboardingOverlay({
  hasExistingUserData,
}: IAndroidOnboardingOverlayProps) {
  const navigate = useNavigate();
  const [open, setOpen] = useState<boolean>(() => detectAndroidFirstRun(hasExistingUserData));
  const [stage, setStage] = useState<OnboardingStage>('welcome');
  const [tourIdx, setTourIdx] = useState(0);
  const [muted, setMuted] = useState(false);
  const audioCtxRef = useRef<AudioContext | null>(null);

  const welcomeText = 'Hey! Do You Want To Continue to Project Thermometer?';
  const goodbyeText = 'I have walked with you for this long. It’s time for me to retire and let you grow up.';

  const typedWelcome = useTypewriter(welcomeText, open && stage === 'welcome', muted, audioCtxRef);
  const typedGoodbye = useTypewriter(goodbyeText, open && stage === 'goodbye', muted, audioCtxRef);

  useEffect(() => {
    setTutorialPreviewActive(open && stage === 'tour');
    return () => setTutorialPreviewActive(false);
  }, [open, stage]);

  const finish = () => {
    setTutorialPreviewActive(false);
    markAndroidOnboardingCompleted();
    playTone(audioCtxRef, muted, 660, 0.14, 0.03);
    setOpen(false);
    navigate('/app', { replace: true });
  };

  if (!open) return null;

  const currentStep = TOUR_STEPS[tourIdx] ?? TOUR_STEPS[0]!;
  const StepIcon = currentStep.icon;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Project Thermometer Android introduction"
      className={
        stage === 'tour'
          ? 'pointer-events-none fixed inset-0 z-[80] flex flex-col justify-between p-4'
          : 'fixed inset-0 z-[80] flex flex-col items-center justify-center bg-[var(--bg-void)]/96 p-6 text-center backdrop-blur-md'
      }
    >
      {/* Mute & Skip utility bar */}
      <div
        className={
          stage === 'tour'
            ? 'pointer-events-auto flex items-center justify-between gap-2'
            : 'fixed top-5 right-5 left-5 flex items-center justify-between gap-2'
        }
      >
        <button
          type="button"
          onClick={() => setMuted((prev) => !prev)}
          aria-label={muted ? 'Unmute tutorial sounds' : 'Mute tutorial sounds'}
          className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--ink-secondary)]"
        >
          {muted ? (
            <VolumeX className="h-4 w-4" aria-hidden="true" />
          ) : (
            <Volume2 className="h-4 w-4" aria-hidden="true" />
          )}
        </button>

        {stage !== 'goodbye' ? (
          <button
            type="button"
            onClick={finish}
            className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-1.5 text-xs font-medium text-[var(--ink-secondary)]"
          >
            Skip
          </button>
        ) : null}
      </div>

      {/* Screen 1 — Welcome */}
      {stage === 'welcome' ? (
        <div className="max-w-sm space-y-8">
          <h1 className="min-h-[4.5rem] text-2xl leading-snug font-medium tracking-[-0.02em] text-[var(--ink-primary)]">
            {typedWelcome}
          </h1>
          <button
            type="button"
            onClick={() => {
              playTone(audioCtxRef, muted, 540, 0.08, 0.025);
              setStage('promise');
            }}
            className={buttonClasses({ variant: 'primary', size: 'lg', className: 'w-full' })}
          >
            Proceed
          </button>
        </div>
      ) : null}

      {/* Screen 2 — Purpose and promise */}
      {stage === 'promise' ? (
        <div className="max-w-sm space-y-5">
          <h2 className="text-2xl leading-snug font-medium tracking-[-0.02em] text-[var(--ink-primary)]">
            Our aim is to maximize your productivity.
          </h2>
          <p className="text-base leading-relaxed text-[var(--ink-secondary)]">
            To ensure that, we have made Project Thermometer 100% free for all users.
          </p>
          <p className="text-xs text-[var(--ink-muted)] opacity-70">No sign-up required.</p>
          <div className="pt-4">
            <button
              type="button"
              onClick={() => {
                playTone(audioCtxRef, muted, 580, 0.08, 0.025);
                setStage('choice');
              }}
              className={buttonClasses({ variant: 'primary', size: 'lg', className: 'w-full' })}
            >
              Proceed
            </button>
          </div>
        </div>
      ) : null}

      {/* Screen 3 — Tutorial choice */}
      {stage === 'choice' ? (
        <div className="max-w-sm space-y-6">
          <div className="space-y-2">
            <h2 className="text-2xl font-medium tracking-[-0.02em] text-[var(--ink-primary)]">
              Want a quick walkthrough?
            </h2>
            <p className="text-sm text-[var(--ink-secondary)]">
              A short guided tour through the timer, analytics, schedule, and menu.
            </p>
          </div>
          <div className="flex flex-col gap-2.5">
            <button
              type="button"
              onClick={() => {
                playTone(audioCtxRef, muted, 620, 0.09, 0.025);
                setTourIdx(0);
                setStage('tour');
                navigate(TOUR_STEPS[0]!.route);
              }}
              className={buttonClasses({ variant: 'primary', size: 'lg', className: 'w-full' })}
            >
              Begin tutorial
            </button>
            <button
              type="button"
              onClick={finish}
              className={buttonClasses({ variant: 'secondary', size: 'lg', className: 'w-full' })}
            >
              Skip tutorial
            </button>
          </div>
        </div>
      ) : null}

      {/* Screen 4 — Interactive spotlight callout over real app screens */}
      {stage === 'tour' ? (
        <>
          <div
            aria-hidden="true"
            className="pointer-events-none fixed inset-0 bg-black/50"
          />
          <div
            className={`pointer-events-auto relative mx-auto w-full max-w-sm rounded-2xl border border-[var(--border-teal)] bg-[var(--surface-panel)] p-5 shadow-[var(--shadow-panel)] ${currentStep.positionClass}`}
          >
            <div className="flex items-start gap-3">
              <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[var(--border-teal)] bg-[var(--accent-teal-soft)] text-[var(--accent-teal)]">
                <StepIcon className="h-4 w-4" aria-hidden="true" />
              </span>
              <div className="min-w-0 space-y-1.5">
                <p className="font-mono text-[10px] text-[var(--ink-muted)]">
                  Step {tourIdx + 1} of {TOUR_STEPS.length}
                </p>
                <h3 className="text-sm font-semibold text-[var(--ink-primary)]">
                  {currentStep.title}
                </h3>
                <p className="text-xs leading-relaxed text-[var(--ink-secondary)]">
                  {currentStep.body}
                </p>
                <p className="text-[11px] leading-relaxed text-[var(--ink-muted)]">
                  {currentStep.detail}
                </p>
              </div>
            </div>

            <div className="mt-4 flex items-center justify-between gap-2">
              <button
                type="button"
                disabled={tourIdx === 0}
                onClick={() => {
                  const prev = Math.max(0, tourIdx - 1);
                  setTourIdx(prev);
                  navigate(TOUR_STEPS[prev]!.route);
                }}
                className={buttonClasses({ variant: 'secondary', size: 'sm' })}
              >
                Back
              </button>
              <button
                type="button"
                onClick={() => {
                  playTone(audioCtxRef, muted, 600 + tourIdx * 25, 0.07, 0.02);
                  if (tourIdx + 1 < TOUR_STEPS.length) {
                    const next = tourIdx + 1;
                    setTourIdx(next);
                    navigate(TOUR_STEPS[next]!.route);
                  } else {
                    navigate('/app');
                    setStage('goodbye');
                  }
                }}
                className={buttonClasses({ variant: 'primary', size: 'sm' })}
              >
                {tourIdx + 1 < TOUR_STEPS.length ? 'Next' : 'Finish tour'}
              </button>
            </div>
          </div>
        </>
      ) : null}

      {/* Screen 5 — Goodbye and finish */}
      {stage === 'goodbye' ? (
        <div className="max-w-sm space-y-8">
          <h2 className="min-h-[4.5rem] text-2xl leading-snug font-medium tracking-[-0.02em] text-[var(--ink-primary)]">
            {typedGoodbye}
          </h2>
          <button
            type="button"
            onClick={finish}
            className={buttonClasses({ variant: 'primary', size: 'lg', className: 'w-full' })}
          >
            Continue
          </button>
        </div>
      ) : null}
    </div>
  );
}
