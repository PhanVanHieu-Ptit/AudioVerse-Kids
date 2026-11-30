import { favoriteTopics, type Preferences } from '@/types/preferences';

export const SETTINGS_VERSION = 2;
export const defaultPreferences: Preferences = {
  contentLevel: null,
  favoriteTopics: [],
  readingRate: 1,
  volume: 0.3,
  backgroundMusic: false,
  controlMode: 'standard',
  theme: 'light',
  largeText: false,
  highContrast: false,
  reducedMotion: false,
  voiceGuidance: false,
  guidanceRate: 1,
  guidanceVolume: 0.7,
  guidanceTts: true,
};

export class UnsupportedDataVersion extends Error {
  constructor() {
    super('Data was written by a newer application version');
  }
}

export function object(value: unknown): Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

function number(value: unknown, min: number, max: number, fallback: number) {
  return typeof value === 'number' &&
    Number.isFinite(value) &&
    value >= min &&
    value <= max
    ? value
    : fallback;
}

/** Allowlist every field on both read and write; discard unknown/private fields. */
export function parsePreferences(value: unknown): Preferences {
  const data = object(value);
  return {
    contentLevel:
      data.contentLevel === 1 ||
      data.contentLevel === 2 ||
      data.contentLevel === 3
        ? data.contentLevel
        : null,
    favoriteTopics: favoriteTopics.filter(
      (topic) =>
        Array.isArray(data.favoriteTopics) &&
        data.favoriteTopics.includes(topic),
    ),
    readingRate: number(data.readingRate, 0.5, 2, 1),
    volume: number(data.volume, 0, 1, defaultPreferences.volume),
    backgroundMusic: data.backgroundMusic === true,
    controlMode:
      data.controlMode === 'keyboard' || data.controlMode === 'sequential'
        ? data.controlMode
        : 'standard',
    theme: data.theme === 'dark' ? 'dark' : 'light',
    largeText: data.largeText === true,
    highContrast: data.highContrast === true,
    reducedMotion: data.reducedMotion === true,
    voiceGuidance: data.voiceGuidance === true,
    guidanceRate:
      data.guidanceRate === 0.8 || data.guidanceRate === 1.2
        ? data.guidanceRate
        : 1,
    guidanceVolume: number(
      data.guidanceVolume,
      0,
      1,
      defaultPreferences.guidanceVolume,
    ),
    guidanceTts: data.guidanceTts !== false,
  };
}

export interface SettingsRecord {
  schemaVersion: 2;
  settings: Preferences;
}

/** v1 = legacy display settings; v2 adds explicit personalization choices. */
export function migrateSettings(value: unknown): Preferences {
  const data = object(value);
  if ('schemaVersion' in data) {
    if (data.schemaVersion !== 1 && data.schemaVersion !== SETTINGS_VERSION)
      throw new UnsupportedDataVersion();
    return parsePreferences(data.settings);
  }
  return parsePreferences(value);
}

export function settingsRecord(value: unknown): SettingsRecord {
  return { schemaVersion: SETTINGS_VERSION, settings: parsePreferences(value) };
}
