export const favoriteTopics = [
  'friendship',
  'nature',
  'animals',
  'exploration',
  'science',
  'life-skills',
  'imagination',
  'math',
  'language',
  'music',
  'society',
] as const;
export type FavoriteTopic = (typeof favoriteTopics)[number];
export type ContentLevel = 1 | 2 | 3;
export type ControlMode = 'standard' | 'keyboard' | 'sequential';

/** Device preferences only. No identity, age, or inferred ability. */
export interface Preferences {
  contentLevel: ContentLevel | null;
  favoriteTopics: FavoriteTopic[];
  readingRate: number;
  volume: number;
  backgroundMusic: boolean;
  controlMode: ControlMode;
  theme: 'light' | 'dark';
  largeText: boolean;
  highContrast: boolean;
  reducedMotion: boolean;
  voiceGuidance: boolean;
  guidanceRate: 0.8 | 1 | 1.2;
  guidanceVolume: number;
  guidanceTts: boolean;
}

export type PreferenceKey = keyof Preferences;
