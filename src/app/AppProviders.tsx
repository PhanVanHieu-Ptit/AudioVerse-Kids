import { useEffect, type PropsWithChildren } from 'react';
import { ErrorBoundary } from '@/components/organisms/ErrorBoundary';
import { usePreferences } from '@/hooks/usePreferences';
import { audioManager } from '@/engines/audio/AudioManager';
import { useShallow } from 'zustand/react/shallow';

export function AppProviders({ children }: PropsWithChildren) {
  const { preferences, initialize } = usePreferences(
    useShallow((state) => ({
      preferences: state.preferences,
      initialize: state.initialize,
    })),
  );

  useEffect(() => audioManager.attach(), []);

  useEffect(() => {
    audioManager.setVolume(preferences.volume, 'narration');
    audioManager.setVolume(preferences.volume, 'effects');
    audioManager.setVolume(preferences.volume, 'music');
    audioManager.setPlaybackRate(preferences.readingRate);
    audioManager.setBackgroundMusicEnabled(preferences.backgroundMusic);
  }, [
    preferences.volume,
    preferences.readingRate,
    preferences.backgroundMusic,
  ]);
  useEffect(() => {
    void initialize();
  }, [initialize]);
  useEffect(() => {
    document.documentElement.dataset.theme = preferences.theme;
    document.documentElement.dataset.largeText = String(preferences.largeText);
    document.documentElement.dataset.highContrast = String(
      preferences.highContrast,
    );
    document.documentElement.dataset.reducedMotion = String(
      preferences.reducedMotion,
    );
    document.documentElement.dataset.controlMode = preferences.controlMode;
  }, [
    preferences.theme,
    preferences.largeText,
    preferences.highContrast,
    preferences.reducedMotion,
    preferences.controlMode,
  ]);

  return <ErrorBoundary>{children}</ErrorBoundary>;
}
