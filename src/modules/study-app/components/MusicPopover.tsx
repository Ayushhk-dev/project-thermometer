import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Heart,
  ListMusic,
  Pause,
  Play,
  Plus,
  Repeat,
  Repeat1,
  Search,
  Shuffle,
  SkipBack,
  SkipForward,
  Trash2,
  Upload,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { Slider } from '@astryxdesign/core/Slider';
import { useStudyStore } from '../hooks/useStudyStore';
import {
  AMBIENT_CHANNELS,
  getAmbientChannelMeta,
  type AmbientCategory,
} from '../audio/noiseEngine';
import {
  deleteAudioBlob,
  getAudioBlob,
  isSupportedAudioFile,
  loadMusicLibraryState,
  putAudioBlob,
  saveMusicLibraryState,
  stripAudioExtension,
  type ICustomAudioTrack,
  type IMusicLibraryState,
} from '../storage/musicLibrary';
import type { NoiseChannelId } from '../types/domain';
import { cn } from '@/shared/utils/cn';
import { SoundMixerSection } from './SoundMixerSection';

type FilterTab =
  | 'All'
  | 'Favourites'
  | 'Recent'
  | 'Custom'
  | 'Playlists'
  | AmbientCategory;

const FILTER_TABS: readonly FilterTab[] = [
  'All',
  'Lo-fi',
  'Classical',
  'Nature',
  'Spaces',
  'Ambient',
  'Frequency',
  'Atmosphere',
  'Noise',
  'Music',
  'Custom',
  'Favourites',
  'Recent',
  'Playlists',
];

type RepeatMode = 'off' | 'playlist' | 'track';

function formatSeconds(sec: number | null | undefined): string {
  if (!sec || !Number.isFinite(sec) || sec <= 0) return 'Loop';
  const mins = Math.floor(sec / 60);
  const rem = Math.floor(sec % 60);
  return `${mins}:${String(rem).padStart(2, '0')}`;
}

export function MusicPopover({ centered = false }: { centered?: boolean } = {}) {
  const {
    activeOverlay,
    closeOverlays,
    audio,
    audioSupported,
    selectNoiseChannel,
    setAudioVolume,
    toggleAudioMute,
    showToast,
  } = useStudyStore();

  const panelRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const customAudioRef = useRef<HTMLAudioElement | null>(null);
  const customObjectUrlRef = useRef<string | null>(null);

  const [activeTab, setActiveTab] = useState<FilterTab>('All');
  const [panelMode, setPanelMode] = useState<'library' | 'mixer'>('library');
  const [searchQuery, setSearchQuery] = useState('');
  const [library, setLibrary] = useState<IMusicLibraryState>({
    customTracks: [],
    playlists: [],
    favouriteIds: [],
    recentIds: [],
  });
  const [activeCustomId, setActiveCustomId] = useState<string | null>(null);
  const [customPlaying, setCustomPlaying] = useState(false);
  const [customProgress, setCustomProgress] = useState(0);
  const [customDuration, setCustomDuration] = useState(0);
  const [shuffle, setShuffle] = useState(false);
  const [repeatMode, setRepeatMode] = useState<RepeatMode>('playlist');
  const [newPlaylistName, setNewPlaylistName] = useState('');
  const [selectedPlaylistId, setSelectedPlaylistId] = useState<string | null>(null);

  const open = activeOverlay === 'music';

  useEffect(() => {
    void loadMusicLibraryState().then(setLibrary);
  }, []);

  useEffect(() => {
    if (!open) return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        closeOverlays();
      }
    };

    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as HTMLElement | null;
      if (!target) return;
      if (panelRef.current?.contains(target)) return;
      if (target.closest('[data-overlay-trigger="music"]')) return;
      closeOverlays();
    };

    window.addEventListener('keydown', onKeyDown);
    document.addEventListener('pointerdown', onPointerDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('pointerdown', onPointerDown);
    };
  }, [closeOverlays, open]);

  // Keep custom audio volume & mute synced with store controls.
  useEffect(() => {
    const el = customAudioRef.current;
    if (!el) return;
    el.volume = audio.muted ? 0 : Math.min(1, Math.max(0, audio.volume));
  }, [audio.muted, audio.volume]);

  useEffect(() => {
    return () => {
      if (customObjectUrlRef.current) {
        URL.revokeObjectURL(customObjectUrlRef.current);
        customObjectUrlRef.current = null;
      }
    };
  }, []);

  const persistLibrary = (updater: (prev: IMusicLibraryState) => IMusicLibraryState) => {
    setLibrary((prev) => {
      const next = updater(prev);
      void saveMusicLibraryState(next);
      return next;
    });
  };

  const recordRecent = (trackId: string) => {
    persistLibrary((prev) => ({
      ...prev,
      recentIds: [trackId, ...prev.recentIds.filter((id) => id !== trackId)].slice(0, 30),
    }));
  };

  const stopCustomAudio = () => {
    if (customAudioRef.current) {
      customAudioRef.current.pause();
    }
    setActiveCustomId(null);
    setCustomPlaying(false);
    setCustomProgress(0);
    setCustomDuration(0);
  };

  const playBuiltInTrack = (channelId: NoiseChannelId) => {
    stopCustomAudio();
    selectNoiseChannel(channelId);
    recordRecent(channelId);
  };

  const playCustomTrack = async (track: ICustomAudioTrack) => {
    if (activeCustomId === track.id && customAudioRef.current) {
      if (customPlaying) {
        customAudioRef.current.pause();
        setCustomPlaying(false);
      } else {
        await customAudioRef.current.play().catch(() => {});
        setCustomPlaying(true);
      }
      return;
    }

    const blob = await getAudioBlob(track.id);
    if (!blob) {
      showToast('Audio file not found on this device. Re-import it to play.', 'warning');
      return;
    }

    selectNoiseChannel(null);
    if (customObjectUrlRef.current) {
      URL.revokeObjectURL(customObjectUrlRef.current);
    }
    const url = URL.createObjectURL(blob);
    customObjectUrlRef.current = url;

    if (!customAudioRef.current) {
      customAudioRef.current = new Audio();
    }
    const el = customAudioRef.current;
    el.src = url;
    el.volume = audio.muted ? 0 : Math.min(1, Math.max(0, audio.volume));
    el.loop = repeatMode === 'track';
    el.ontimeupdate = () => setCustomProgress(el.currentTime);
    el.onloadedmetadata = () => setCustomDuration(el.duration || 0);
    el.onended = () => {
      if (repeatMode === 'track') {
        el.currentTime = 0;
        void el.play().catch(() => {});
      } else if (repeatMode === 'playlist') {
        stepTrack(1);
      } else {
        setCustomPlaying(false);
      }
    };
    await el.play().catch(() => {
      showToast('Playback was blocked by the browser.', 'warning');
    });
    setActiveCustomId(track.id);
    setCustomPlaying(true);
    recordRecent(track.id);
  };

  const toggleFavourite = (trackId: string) => {
    persistLibrary((prev) => {
      const exists = prev.favouriteIds.includes(trackId);
      return {
        ...prev,
        favouriteIds: exists
          ? prev.favouriteIds.filter((id) => id !== trackId)
          : [trackId, ...prev.favouriteIds],
      };
    });
  };

  const handleImportFiles = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files ?? []);
    event.target.value = '';
    if (files.length === 0) return;

    let added = 0;
    let skipped = 0;
    const newTracks: ICustomAudioTrack[] = [];

    for (const file of files) {
      if (!isSupportedAudioFile(file)) {
        skipped += 1;
        continue;
      }
      const id = `custom_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
      try {
        await putAudioBlob(id, file);
        newTracks.push({
          id,
          title: stripAudioExtension(file.name),
          fileName: file.name,
          mimeType: file.type || 'audio/mpeg',
          sizeBytes: file.size,
          durationSec: null,
          addedAtMs: Date.now(),
        });
        added += 1;
      } catch {
        skipped += 1;
      }
    }

    if (newTracks.length > 0) {
      persistLibrary((prev) => ({
        ...prev,
        customTracks: [...newTracks, ...prev.customTracks],
      }));
      setActiveTab('Custom');
      showToast(
        skipped > 0
          ? `Imported ${added} track(s); skipped ${skipped} unsupported file(s).`
          : `Imported ${added} local track(s).`,
        'success',
      );
    } else if (skipped > 0) {
      showToast('Unsupported audio format. Use MP3, WAV, OGG, FLAC, or M4A.', 'warning');
    }
  };

  const removeCustomTrack = async (trackId: string) => {
    if (activeCustomId === trackId) stopCustomAudio();
    await deleteAudioBlob(trackId);
    persistLibrary((prev) => ({
      ...prev,
      customTracks: prev.customTracks.filter((t) => t.id !== trackId),
      favouriteIds: prev.favouriteIds.filter((id) => id !== trackId),
      recentIds: prev.recentIds.filter((id) => id !== trackId),
      playlists: prev.playlists.map((p) => ({
        ...p,
        trackIds: p.trackIds.filter((id) => id !== trackId),
        updatedAtMs: Date.now(),
      })),
    }));
  };

  const createPlaylist = () => {
    const name = newPlaylistName.trim();
    if (!name) return;
    const id = `pl_${Date.now().toString(36)}`;
    persistLibrary((prev) => ({
      ...prev,
      playlists: [
        { id, name, trackIds: [], createdAtMs: Date.now(), updatedAtMs: Date.now() },
        ...prev.playlists,
      ],
    }));
    setNewPlaylistName('');
    setSelectedPlaylistId(id);
  };

  const toggleTrackInPlaylist = (playlistId: string, trackId: string) => {
    persistLibrary((prev) => ({
      ...prev,
      playlists: prev.playlists.map((p) => {
        if (p.id !== playlistId) return p;
        const exists = p.trackIds.includes(trackId);
        return {
          ...p,
          trackIds: exists ? p.trackIds.filter((id) => id !== trackId) : [...p.trackIds, trackId],
          updatedAtMs: Date.now(),
        };
      }),
    }));
  };

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const visibleBuiltIn = useMemo(() => {
    if (activeTab === 'Custom' || activeTab === 'Playlists') return [];
    let list = [...AMBIENT_CHANNELS];
    if (activeTab === 'Favourites') {
      list = list.filter((c) => library.favouriteIds.includes(c.id));
    } else if (activeTab === 'Recent') {
      list = library.recentIds
        .map((id) => AMBIENT_CHANNELS.find((c) => c.id === id))
        .filter((c): c is (typeof AMBIENT_CHANNELS)[number] => Boolean(c));
    } else if (activeTab !== 'All') {
      list = list.filter((c) => c.category === activeTab);
    }
    if (normalizedQuery) {
      list = list.filter(
        (c) =>
          c.title.toLowerCase().includes(normalizedQuery) ||
          c.subtitle.toLowerCase().includes(normalizedQuery) ||
          c.category.toLowerCase().includes(normalizedQuery),
      );
    }
    return list;
  }, [activeTab, library.favouriteIds, library.recentIds, normalizedQuery]);

  const visibleCustom = useMemo(() => {
    if (activeTab !== 'Custom' && activeTab !== 'All' && activeTab !== 'Favourites' && activeTab !== 'Recent') {
      return [];
    }
    let list = [...library.customTracks];
    if (activeTab === 'Favourites') {
      list = list.filter((t) => library.favouriteIds.includes(t.id));
    } else if (activeTab === 'Recent') {
      list = library.recentIds
        .map((id) => library.customTracks.find((t) => t.id === id))
        .filter((t): t is ICustomAudioTrack => Boolean(t));
    }
    if (normalizedQuery) {
      list = list.filter((t) => t.title.toLowerCase().includes(normalizedQuery));
    }
    return list;
  }, [activeTab, library.customTracks, library.favouriteIds, library.recentIds, normalizedQuery]);

  const stepTrack = (direction: -1 | 1) => {
    const queue = AMBIENT_CHANNELS.map((c) => c.id);
    if (queue.length === 0) return;
    if (shuffle) {
      const pick = queue[Math.floor(Math.random() * queue.length)]!;
      playBuiltInTrack(pick);
      return;
    }
    const idx = audio.channel ? queue.indexOf(audio.channel) : -1;
    const nextIdx = (idx + direction + queue.length) % queue.length;
    playBuiltInTrack(queue[nextIdx]!);
  };

  const cycleRepeat = () => {
    setRepeatMode((prev) => (prev === 'off' ? 'playlist' : prev === 'playlist' ? 'track' : 'off'));
  };

  if (!open) return null;

  const activeMeta = getAmbientChannelMeta(audio.channel);
  const activeCustom = library.customTracks.find((t) => t.id === activeCustomId) ?? null;
  const activeLabel = activeCustom
    ? activeCustom.title
    : activeMeta
      ? activeMeta.title
      : 'Nothing playing';
  const activeSubtitle = activeCustom
    ? 'Imported local audio'
    : activeMeta
      ? `${activeMeta.category} · ${AMBIENT_CHANNELS.length} offline tracks`
      : `${AMBIENT_CHANNELS.length} built-in offline tracks`;
  const isAnythingPlaying = Boolean(audio.channel) || customPlaying;

  return (
    <div
      ref={panelRef}
      id="music-popover"
      role="dialog"
      aria-label="Ambient audio controls"
      aria-modal="false"
      style={{
        borderRadius: 'var(--surface-radius)',
        backdropFilter: 'blur(var(--surface-blur))',
      }}
      className={cn(
        'dashboard-overlay-enter fixed right-4 left-4 z-40 mx-auto flex max-h-[min(580px,calc(100svh-112px))] w-auto max-w-[380px] flex-col overflow-hidden border border-[var(--border-strong)] bg-[var(--surface-panel)] shadow-[var(--shadow-panel)]',
        centered
          ? 'bottom-[72px] lg:w-[376px]'
          : 'bottom-20 lg:right-auto lg:bottom-[76px] lg:left-6 lg:mx-0 lg:w-[376px] xl:left-8',
      )}
    >
      {/* Hidden file input for local audio import */}
      <input
        ref={fileInputRef}
        type="file"
        multiple
        accept=".mp3,.wav,.ogg,.flac,.m4a,.aac,audio/*"
        onChange={handleImportFiles}
        className="hidden"
      />

      {/* Header */}
      <div className="flex shrink-0 items-center justify-between gap-2 border-b border-[var(--border-subtle)] px-4 pt-3.5 pb-2.5">
        <div className="min-w-0">
          <h2 className="truncate text-sm font-medium text-[var(--ink-primary)]">{activeLabel}</h2>
          <p className="truncate text-[11px] text-[var(--ink-muted)]">
            {audioSupported ? activeSubtitle : 'Web Audio unavailable'}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            title="Import local audio"
            aria-label="Import local audio"
            className="inline-flex h-8 items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-well)]/70 px-2 text-[11px] font-medium text-[var(--ink-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--ink-primary)]"
          >
            <Upload className="h-3.5 w-3.5" aria-hidden="true" />
            Import
          </button>
          <button
            type="button"
            onClick={closeOverlays}
            aria-label="Close ambient audio popover"
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[var(--ink-muted)] hover:bg-[var(--accent-teal-soft)] hover:text-[var(--ink-primary)]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      {!audioSupported ? (
        <p className="p-4 text-xs text-[var(--ink-secondary)]">
          Web Audio API is not supported in this browser.
        </p>
      ) : (
        <>
          {/* Mode switcher: Library (40 tracks + imports) vs Multi-layer Mixer */}
          <div className="flex shrink-0 gap-1 border-b border-[var(--border-subtle)] bg-[var(--bg-well)]/35 px-3.5 py-1.5">
            {(['library', 'mixer'] as const).map((mode) => (
              <button
                key={mode}
                type="button"
                aria-pressed={panelMode === mode}
                onClick={() => setPanelMode(mode)}
                className={cn(
                  'h-7 flex-1 rounded-md text-xs font-medium transition-colors',
                  panelMode === mode
                    ? 'bg-[var(--accent-teal-active)] text-[var(--ink-primary)]'
                    : 'text-[var(--ink-muted)] hover:text-[var(--ink-secondary)]',
                )}
              >
                {mode === 'library' ? 'Library (40)' : 'Sound Mixer'}
              </button>
            ))}
          </div>

          {panelMode === 'mixer' ? (
            <SoundMixerSection showToast={showToast} />
          ) : (
            <>
          {/* Search input */}
          <div className="shrink-0 border-b border-[var(--border-subtle)] px-3.5 py-2">
            <label className="relative flex items-center">
              <Search className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-[var(--ink-muted)]" aria-hidden="true" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search 40 tracks & custom audio..."
                className="h-8 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-well)]/80 pr-3 pl-8 text-xs text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:border-[var(--accent-teal)] focus:outline-none"
              />
            </label>
          </div>

          {/* Category filter pills */}
          <div
            role="group"
            aria-label="Filter sound categories"
            className="flex shrink-0 gap-1 overflow-x-auto border-b border-[var(--border-subtle)] px-3.5 py-2"
          >
            {FILTER_TABS.map((cat) => {
              const selected = activeTab === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => setActiveTab(cat)}
                  className={cn(
                    'h-7 shrink-0 rounded-md px-2.5 text-[11px] font-medium transition-colors',
                    selected
                      ? 'bg-[var(--accent-teal-active)] text-[var(--ink-primary)]'
                      : 'text-[var(--ink-muted)] hover:bg-[var(--accent-teal-soft)] hover:text-[var(--ink-secondary)]',
                  )}
                >
                  {cat}
                </button>
              );
            })}
          </div>

          {/* Scrollable track or playlist list */}
          <div
            role="group"
            aria-label="Ambient sound selection"
            className="min-h-0 flex-1 space-y-1.5 overflow-y-auto px-3.5 py-2.5"
          >
            {activeTab === 'Playlists' ? (
              <div className="space-y-2.5">
                <div className="flex gap-1.5">
                  <input
                    type="text"
                    value={newPlaylistName}
                    onChange={(e) => setNewPlaylistName(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') createPlaylist();
                    }}
                    placeholder="New playlist name..."
                    className="h-8 flex-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-well)] px-2.5 text-xs text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)]"
                  />
                  <button
                    type="button"
                    onClick={createPlaylist}
                    className="inline-flex h-8 items-center gap-1 rounded-lg border border-[var(--border-teal)] bg-[var(--accent-teal-soft)] px-2.5 text-xs font-medium text-[var(--ink-primary)]"
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    Add
                  </button>
                </div>

                {library.playlists.length === 0 ? (
                  <p className="py-6 text-center text-xs text-[var(--ink-muted)]">
                    No playlists yet. Create one above to organize your study soundscapes.
                  </p>
                ) : (
                  library.playlists.map((pl) => (
                    <div
                      key={pl.id}
                      className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-well)]/70 p-2.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            setSelectedPlaylistId(selectedPlaylistId === pl.id ? null : pl.id)
                          }
                          className="flex min-w-0 items-center gap-2 text-left"
                        >
                          <ListMusic className="h-3.5 w-3.5 shrink-0 text-[var(--accent-teal)]" aria-hidden="true" />
                          <span className="truncate text-xs font-medium text-[var(--ink-primary)]">
                            {pl.name}
                          </span>
                          <span className="text-[10px] text-[var(--ink-muted)]">
                            ({pl.trackIds.length})
                          </span>
                        </button>
                        <button
                          type="button"
                          aria-label={`Delete playlist ${pl.name}`}
                          onClick={() =>
                            persistLibrary((prev) => ({
                              ...prev,
                              playlists: prev.playlists.filter((item) => item.id !== pl.id),
                            }))
                          }
                          className="rounded p-1 text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                      {selectedPlaylistId === pl.id ? (
                        <div className="mt-2 space-y-1 border-t border-[var(--border-subtle)] pt-2">
                          {AMBIENT_CHANNELS.slice(0, 12).map((ch) => {
                            const inList = pl.trackIds.includes(ch.id);
                            return (
                              <button
                                key={ch.id}
                                type="button"
                                onClick={() => toggleTrackInPlaylist(pl.id, ch.id)}
                                className="flex w-full items-center justify-between rounded px-1.5 py-1 text-[11px] text-[var(--ink-secondary)] hover:bg-[var(--accent-teal-soft)]"
                              >
                                <span className="truncate">{ch.title}</span>
                                <span className={inList ? 'text-[var(--accent-teal)]' : 'text-[var(--ink-muted)]'}>
                                  {inList ? 'Added' : '+ Add'}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      ) : null}
                    </div>
                  ))
                )}
              </div>
            ) : (
              <>
                {visibleCustom.map((track) => {
                  const active = activeCustomId === track.id && customPlaying;
                  const fav = library.favouriteIds.includes(track.id);
                  return (
                    <div
                      key={track.id}
                      className={cn(
                        'flex w-full min-h-11 items-center justify-between gap-2 rounded-xl border px-3 py-2 transition-colors',
                        active
                          ? 'border-[var(--border-teal)] bg-[var(--accent-teal-soft)]'
                          : 'border-[var(--border-subtle)] bg-[var(--bg-well)]/70 hover:border-[var(--border-strong)]',
                      )}
                    >
                      <button
                        type="button"
                        onClick={() => void playCustomTrack(track)}
                        className="min-w-0 flex-1 text-left"
                      >
                        <p className="truncate text-xs font-medium text-[var(--ink-primary)]">
                          {track.title}
                        </p>
                        <p className="truncate text-[10px] text-[var(--ink-muted)]">
                          {track.missingLocalFile ? 'Re-import file on this device' : 'Local import'}
                        </p>
                      </button>
                      <button
                        type="button"
                        aria-label={`Favourite ${track.title}`}
                        onClick={() => toggleFavourite(track.id)}
                        className={cn(
                          'inline-flex h-7 w-7 items-center justify-center rounded-md',
                          fav ? 'text-[var(--accent-teal)]' : 'text-[var(--ink-muted)] hover:text-[var(--ink-primary)]',
                        )}
                      >
                        <Heart className="h-3.5 w-3.5" fill={fav ? 'currentColor' : 'none'} aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        aria-label={`Remove ${track.title}`}
                        onClick={() => void removeCustomTrack(track.id)}
                        className="inline-flex h-7 w-7 items-center justify-center rounded-md text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  );
                })}

                {visibleBuiltIn.map((ch) => {
                  const active = audio.channel === ch.id;
                  const fav = library.favouriteIds.includes(ch.id);
                  return (
                    <div
                      key={ch.id}
                      className={cn(
                        'flex w-full min-h-11 items-center justify-between gap-2 rounded-xl border px-3 py-2 transition-colors',
                        active
                          ? 'border-[var(--border-teal)] bg-[var(--accent-teal-soft)]'
                          : 'border-[var(--border-subtle)] bg-[var(--bg-well)]/70 hover:border-[var(--border-strong)]',
                      )}
                    >
                      <button
                        type="button"
                        aria-pressed={active}
                        onClick={() => playBuiltInTrack(ch.id)}
                        className="min-w-0 flex-1 text-left"
                      >
                        <p className="truncate text-xs font-medium text-[var(--ink-primary)]">
                          {ch.title}
                        </p>
                        <p className="truncate text-[11px] text-[var(--ink-muted)]">
                          {ch.subtitle}
                        </p>
                      </button>
                      <button
                        type="button"
                        aria-label={fav ? `Remove ${ch.title} from favourites` : `Add ${ch.title} to favourites`}
                        onClick={() => toggleFavourite(ch.id)}
                        className={cn(
                          'inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md',
                          fav ? 'text-[var(--accent-teal)]' : 'text-[var(--ink-muted)] hover:text-[var(--ink-primary)]',
                        )}
                      >
                        <Heart className="h-3.5 w-3.5" fill={fav ? 'currentColor' : 'none'} aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        aria-label={active ? `Pause ${ch.title}` : `Play ${ch.title}`}
                        onClick={() => playBuiltInTrack(ch.id)}
                        className={cn(
                          'inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border',
                          active
                            ? 'border-[var(--border-teal)] bg-[var(--ink-primary)] text-[var(--ink-control-dark)]'
                            : 'border-[var(--border-subtle)] text-[var(--ink-secondary)]',
                        )}
                      >
                        {active ? (
                          <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                        ) : (
                          <Play className="h-3.5 w-3.5" aria-hidden="true" />
                        )}
                      </button>
                    </div>
                  );
                })}

                {visibleBuiltIn.length === 0 && visibleCustom.length === 0 ? (
                  <p className="py-6 text-center text-xs text-[var(--ink-muted)]">
                    No matching tracks found.
                  </p>
                ) : null}
              </>
            )}
          </div>

          {/* Seek bar for custom imported audio */}
          {activeCustom && customDuration > 0 ? (
            <div className="shrink-0 border-t border-[var(--border-subtle)] px-3.5 pt-2">
              <input
                type="range"
                aria-label="Seek audio position"
                min={0}
                max={customDuration}
                step={0.5}
                value={customProgress}
                onChange={(e) => {
                  const next = Number(e.target.value);
                  setCustomProgress(next);
                  if (customAudioRef.current) customAudioRef.current.currentTime = next;
                }}
                className="w-full accent-[var(--accent-teal)]"
              />
              <div className="flex justify-between font-mono text-[10px] text-[var(--ink-muted)]">
                <span>{formatSeconds(customProgress)}</span>
                <span>{formatSeconds(customDuration)}</span>
              </div>
            </div>
          ) : null}

          {/* Transport controls row */}
          <div className="flex shrink-0 items-center justify-between gap-2 border-t border-[var(--border-subtle)] bg-[var(--bg-well)]/45 px-3.5 py-2">
            <button
              type="button"
              onClick={() => setShuffle((s) => !s)}
              aria-pressed={shuffle}
              aria-label="Toggle shuffle"
              className={cn(
                'inline-flex h-8 w-8 items-center justify-center rounded-lg',
                shuffle
                  ? 'bg-[var(--accent-teal-active)] text-[var(--accent-teal)]'
                  : 'text-[var(--ink-muted)] hover:text-[var(--ink-primary)]',
              )}
            >
              <Shuffle className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => stepTrack(-1)}
                aria-label="Previous track"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[var(--ink-secondary)] hover:bg-[var(--accent-teal-soft)] hover:text-[var(--ink-primary)]"
              >
                <SkipBack className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => {
                  if (activeCustom) {
                    void playCustomTrack(activeCustom);
                  } else if (audio.channel) {
                    selectNoiseChannel(null);
                  } else {
                    playBuiltInTrack(AMBIENT_CHANNELS[0]!.id);
                  }
                }}
                aria-label={isAnythingPlaying ? 'Pause playback' : 'Start playback'}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-teal)] bg-[var(--ink-primary)] text-[var(--ink-control-dark)]"
              >
                {isAnythingPlaying ? (
                  <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <Play className="h-3.5 w-3.5" aria-hidden="true" />
                )}
              </button>
              <button
                type="button"
                onClick={() => stepTrack(1)}
                aria-label="Next track"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[var(--ink-secondary)] hover:bg-[var(--accent-teal-soft)] hover:text-[var(--ink-primary)]"
              >
                <SkipForward className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
            <button
              type="button"
              onClick={cycleRepeat}
              aria-label={`Repeat mode: ${repeatMode}`}
              className={cn(
                'inline-flex h-8 w-8 items-center justify-center rounded-lg',
                repeatMode !== 'off'
                  ? 'bg-[var(--accent-teal-active)] text-[var(--accent-teal)]'
                  : 'text-[var(--ink-muted)] hover:text-[var(--ink-primary)]',
              )}
            >
              {repeatMode === 'track' ? (
                <Repeat1 className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <Repeat className="h-3.5 w-3.5" aria-hidden="true" />
              )}
            </button>
          </div>

          {/* Sticky volume & mute control footer */}
          <div className="flex shrink-0 items-center gap-2.5 border-t border-[var(--border-subtle)] bg-[var(--bg-well)]/55 px-3.5 py-2.5">
            <button
              type="button"
              onClick={toggleAudioMute}
              aria-pressed={audio.muted}
              aria-label={audio.muted ? 'Unmute ambient audio' : 'Mute ambient audio'}
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-well)]/70 text-[var(--ink-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--ink-primary)]"
            >
              {audio.muted ? (
                <VolumeX className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Volume2 className="h-4 w-4 text-[var(--accent-teal)]" aria-hidden="true" />
              )}
            </button>

            <div className="min-w-0 flex-1">
              <Slider
                label="Volume"
                isLabelHidden
                min={0}
                max={100}
                step={1}
                value={Math.round(audio.volume * 100)}
                valueDisplay="text"
                formatValue={(v: number) => (audio.muted ? 'Muted' : `${v}%`)}
                width="100%"
                onChange={(v: number) => setAudioVolume(v / 100)}
              />
            </div>

            {isAnythingPlaying ? (
              <button
                type="button"
                onClick={() => {
                  stopCustomAudio();
                  selectNoiseChannel(null);
                }}
                className="h-8 shrink-0 rounded-lg border border-[var(--border-subtle)] px-2.5 text-[11px] font-medium text-[var(--ink-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--ink-primary)]"
              >
                Stop
              </button>
            ) : null}
          </div>
            </>
          )}
        </>
      )}
    </div>
  );
}
