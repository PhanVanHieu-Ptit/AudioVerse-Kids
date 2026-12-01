import { useStore } from 'zustand';
import {
  preferencesStore,
  type PreferencesState,
} from '@/stores/preferencesStore';

const identity = (state: PreferencesState) => state;

export function usePreferences(): PreferencesState;
export function usePreferences<T>(selector: (state: PreferencesState) => T): T;
export function usePreferences<T>(selector?: (state: PreferencesState) => T) {
  const select: (state: PreferencesState) => T | PreferencesState =
    selector ?? identity;
  return useStore(preferencesStore, select);
}
