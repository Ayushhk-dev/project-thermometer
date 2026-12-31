import { useState } from 'react';
import { Switch } from '@astryxdesign/core/Switch';
import {
  computeBreakAnalyticsSummary,
  loadSmartBreakState,
  saveSmartBreakState,
  type ISmartBreakSettings,
  type ISmartBreakState,
} from '../engine/smartBreak';

function NumericPref({
  id,
  label,
  value,
  min,
  max,
  onChange,
}: {
  id: string;
  label: string;
  value: number;
  min: number;
  max: number;
  onChange: (next: number) => void;
}) {
  return (
    <label htmlFor={id} className="flex flex-col gap-1">
      <span className="text-[11px] text-[var(--ink-muted)]">{label}</span>
      <input
        id={id}
        type="number"
        min={min}
        max={max}
        value={value}
        onChange={(e) => {
          const parsed = Number(e.target.value);
          if (Number.isFinite(parsed) && parsed >= min && parsed <= max) {
            onChange(Math.round(parsed));
          }
        }}
        className="h-9 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-well)] px-2.5 font-mono text-xs text-[var(--ink-primary)] tabular-nums"
      />
    </label>
  );
}

export function SmartBreakSettingsSection() {
  const [state, setState] = useState<ISmartBreakState>(() => loadSmartBreakState());

  const update = (patch: Partial<ISmartBreakSettings>) => {
    setState((prev) => {
      const next: ISmartBreakState = {
        ...prev,
        settings: { ...prev.settings, ...patch },
      };
      saveSmartBreakState(next);
      return next;
    });
  };

  const summary = computeBreakAnalyticsSummary(state.stats);

  return (
    <div className="space-y-5">
      <div className="space-y-3">
        <Switch
          label="Enable Smart Break reminders"
          description="Suggests breaks based on accumulated active focus time (never while paused or stopped)."
          value={state.settings.enabled}
          onChange={(enabled: boolean) => update({ enabled })}
        />

        <div className="grid grid-cols-2 gap-3 pt-2 sm:grid-cols-3">
          <NumericPref
            id="sb-focus-interval"
            label="Focus interval (min)"
            value={state.settings.focusIntervalMinutes}
            min={5}
            max={180}
            onChange={(focusIntervalMinutes) => update({ focusIntervalMinutes })}
          />
          <NumericPref
            id="sb-micro"
            label="Microbreak (min)"
            value={state.settings.microbreakMinutes}
            min={1}
            max={15}
            onChange={(microbreakMinutes) => update({ microbreakMinutes })}
          />
          <NumericPref
            id="sb-long"
            label="Long break (min)"
            value={state.settings.longBreakMinutes}
            min={5}
            max={60}
            onChange={(longBreakMinutes) => update({ longBreakMinutes })}
          />
          <NumericPref
            id="sb-freq"
            label="Long break every"
            value={state.settings.longBreakFrequency}
            min={1}
            max={10}
            onChange={(longBreakFrequency) => update({ longBreakFrequency })}
          />
          <NumericPref
            id="sb-snooze"
            label="Snooze (min)"
            value={state.settings.snoozeMinutes}
            min={1}
            max={30}
            onChange={(snoozeMinutes) => update({ snoozeMinutes })}
          />
        </div>
      </div>

      <div className="space-y-3 border-t border-[var(--border-subtle)] pt-4">
        <Switch
          label="Show guided break activities"
          description="Displays optional suggestions like eye rest, hydration, or a short walk on the Break screen."
          value={state.settings.showGuidedActivities}
          onChange={(showGuidedActivities: boolean) => update({ showGuidedActivities })}
        />
        <Switch
          label="Switch ambient preset on break"
          description="Automatically activates your chosen Break preset from the Focus Sound Mixer when a break starts."
          value={state.settings.autoSwitchBreakAudio}
          onChange={(autoSwitchBreakAudio: boolean) => update({ autoSwitchBreakAudio })}
        />
        <Switch
          label="Lower volume during breaks"
          description="Gently softens playback volume during breaks and restores it when focus resumes."
          value={state.settings.autoLowerVolumeOnBreak}
          onChange={(autoLowerVolumeOnBreak: boolean) => update({ autoLowerVolumeOnBreak })}
        />
      </div>

      <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-well)]/60 p-3.5">
        <p className="text-[11px] font-medium text-[var(--ink-secondary)]">Recorded break totals</p>
        <p className="mt-1 font-mono text-xs text-[var(--ink-muted)] tabular-nums">
          {summary.completedMicrobreaks} micro · {summary.completedLongBreaks} long ·{' '}
          {summary.skippedBreaks} skipped · {summary.snoozedReminders} snoozed
        </p>
      </div>
    </div>
  );
}
