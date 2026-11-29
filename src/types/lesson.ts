export type LessonTopic =
  | 'nature'
  | 'math'
  | 'language'
  | 'science'
  | 'music'
  | 'daily-living'
  | 'society';
export type LessonLevel = 1 | 2 | 3;

export interface LessonSpeech {
  text: string;
  /** Optional local recording with a transcript identical to text. */
  audioSrc?: string;
}

export interface LessonExample {
  soundId: string;
  description: string;
  kind: 'recording' | 'synthesized';
}

export interface LessonQuestion {
  id: string;
  prompt: LessonSpeech;
  options: { id: string; label: string; feedback: LessonSpeech }[];
  correctOptionId: string;
  explanation: LessonSpeech;
}

export const reviewChecks = [
  'accuracy',
  'clarity',
  'accessibility',
  'audio',
  'safety',
] as const;
export type ReviewCheck = (typeof reviewChecks)[number];

export interface Lesson {
  schemaVersion: 1;
  id: string;
  revision: number;
  title: string;
  summary: string;
  topic: LessonTopic;
  level: LessonLevel;
  objectives: string[];
  introduction: LessonSpeech;
  sections: {
    id: string;
    title: string;
    content: LessonSpeech;
    activity: LessonSpeech;
    example?: LessonExample;
  }[];
  questions: LessonQuestion[];
  review: {
    status: 'draft' | 'pending' | 'changes-requested' | 'approved';
    revision: number;
    reviewer: string;
    reviewedAt: string;
    notes: string;
    /** SHA-256 of lessonContent(), including the exact narration files; verified on build. */
    contentHash: string;
    checks: Record<ReviewCheck, boolean>;
  };
}

export interface QuizAnswer {
  selectedOptionId: string;
  attempts: number;
  solved: boolean;
}

/** No age, visual condition, name, microphone input or inferred ability. */
export interface LessonProgress {
  version: 1;
  lessonRevision: number;
  position: number;
  answers: Record<string, QuizAnswer>;
  completed: boolean;
}
