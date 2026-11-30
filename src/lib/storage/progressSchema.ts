import { isActivityProgress, type ActivityProgress } from '@/types/activity';
import { object, UnsupportedDataVersion } from './settingsSchema';

/** Versionless records are v0. Nested snapshots retain their own content versions. */
export function migrateProgress(value: unknown): ActivityProgress | undefined {
  const envelope = object(value);
  if ('schemaVersion' in envelope && envelope.schemaVersion !== 1)
    throw new UnsupportedDataVersion();
  const data = 'schemaVersion' in envelope ? envelope.progress : value;
  if (!isActivityProgress(data)) return undefined;
  const result: ActivityProgress = {
    kind: data.kind,
    id: data.id,
    position: data.position,
    completed: data.completed,
    updatedAt: data.updatedAt,
  };
  // Pick only persisted gameplay fields. Engine restores validate against current content.
  const game = object(data.game);
  if (
    data.kind === 'game' &&
    game.version === 1 &&
    [1, 2, 3].includes(game.selectedLevel as number)
  ) {
    const levels: NonNullable<ActivityProgress['game']>['levels'] = {};
    for (const level of [1, 2, 3] as const) {
      const session = object(object(game.levels)[level]);
      if (
        !['playing', 'feedback', 'completed'].includes(
          session.phase as string,
        ) ||
        ![
          session.round,
          session.firstTry,
          session.mistakes,
          session.roundMistakes,
        ].every((n) => Number.isSafeInteger(n) && (n as number) >= 0) ||
        ![null, 'correct', 'incorrect'].includes(session.feedback as null) ||
        !Array.isArray(session.input) ||
        !Array.isArray(session.matched) ||
        ![...session.input, ...session.matched].every(
          (n) => typeof n === 'string' && n.length <= 100,
        )
      )
        continue;
      levels[level] = {
        round: session.round as number,
        phase: session.phase as 'playing' | 'feedback' | 'completed',
        firstTry: session.firstTry as number,
        mistakes: session.mistakes as number,
        roundMistakes: session.roundMistakes as number,
        feedback: session.feedback as 'correct' | 'incorrect' | null,
        input: [...session.input] as string[],
        matched: [...session.matched] as string[],
      };
    }
    result.game = {
      version: 1,
      selectedLevel: game.selectedLevel as 1 | 2 | 3,
      levels,
    };
  }
  const lesson = object(data.lesson);
  if (
    data.kind === 'lesson' &&
    lesson.version === 1 &&
    Number.isSafeInteger(lesson.lessonRevision) &&
    Number.isSafeInteger(lesson.position) &&
    (lesson.position as number) >= 0 &&
    typeof lesson.completed === 'boolean'
  ) {
    const answers: NonNullable<ActivityProgress['lesson']>['answers'] = {};
    for (const [id, raw] of Object.entries(object(lesson.answers))) {
      const answer = object(raw);
      if (
        !/^[a-z0-9-]+$/.test(id) ||
        typeof answer.selectedOptionId !== 'string' ||
        !/^[a-z0-9-]+$/.test(answer.selectedOptionId) ||
        !Number.isSafeInteger(answer.attempts) ||
        (answer.attempts as number) < 1 ||
        typeof answer.solved !== 'boolean'
      )
        continue;
      answers[id] = {
        selectedOptionId: answer.selectedOptionId,
        attempts: answer.attempts as number,
        solved: answer.solved,
      };
    }
    result.lesson = {
      version: 1,
      lessonRevision: lesson.lessonRevision as number,
      position: lesson.position as number,
      completed: lesson.completed,
      answers,
    };
  }
  return result;
}
