import { useCallback, useEffect, useMemo, useState } from 'react';

export interface IFullscreenState {
  isSupported: boolean;
  isFullscreen: boolean;
  enter: () => Promise<boolean>;
  exit: () => Promise<void>;
}

export function useFullscreen(): IFullscreenState {
  const isSupported =
    typeof document !== 'undefined' &&
    typeof document.documentElement.requestFullscreen === 'function';

  const [isFullscreen, setIsFullscreen] = useState<boolean>(() =>
    typeof document !== 'undefined' ? Boolean(document.fullscreenElement) : false,
  );

  useEffect(() => {
    const sync = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', sync);
    return () => document.removeEventListener('fullscreenchange', sync);
  }, []);

  const enter = useCallback(async () => {
    if (!isSupported) return false;
    try {
      await document.documentElement.requestFullscreen();
      setIsFullscreen(true);
      return true;
    } catch {
      return false;
    }
  }, [isSupported]);

  const exit = useCallback(async () => {
    if (typeof document === 'undefined' || !document.fullscreenElement) return;
    try {
      await document.exitFullscreen();
    } catch {
      // Ignore if document is no longer fullscreen
    }
  }, []);

  return useMemo(
    () => ({ isSupported, isFullscreen, enter, exit }),
    [enter, exit, isFullscreen, isSupported],
  );
}
