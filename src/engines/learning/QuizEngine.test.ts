import { describe, expect, it } from 'vitest';
import { lessons } from '@/content/learning';
import {
  advanceLesson,
  answerQuiz,
  createLessonProgress,
  evaluateAnswer,
  lessonLength,
  restoreLessonProgress,
} from './QuizEngine';

const lesson = lessons[0]!;
const question = lesson.questions[0]!;

describe('QuizEngine', () => {
  it('explains a wrong answer, allows unlimited retries and ignores unknown options', () => {
    const wrong = question.options.find(
      (option) => option.id !== question.correctOptionId,
    )!;
    expect(evaluateAnswer(question, wrong.id)).toMatchObject({
      correct: false,
      explanation: question.explanation,
    });
    const first = answerQuiz(question, undefined, wrong.id)!;
    const second = answerQuiz(question, first, wrong.id)!;
    expect(second).toMatchObject({ attempts: 2, solved: false });
    expect(answerQuiz(question, second, 'unknown')).toBe(second);
    const solved = answerQuiz(question, second, question.correctOptionId)!;
    expect(solved).toMatchObject({ attempts: 3, solved: true });
    expect(answerQuiz(question, solved, wrong.id)).toBe(solved);
  });

  it('requires explicit next actions, preserves level and completes only after all questions', () => {
    let progress = createLessonProgress(lesson);
    for (let index = 0; index <= lesson.sections.length; index++)
      progress = advanceLesson(lesson, progress);
    expect(advanceLesson(lesson, progress)).toBe(progress);
    for (const question of lesson.questions) {
      progress = {
        ...progress,
        answers: {
          ...progress.answers,
          [question.id]: answerQuiz(
            question,
            undefined,
            question.correctOptionId,
          )!,
        },
      };
      progress = advanceLesson(lesson, progress);
    }
    expect(progress).toMatchObject({
      completed: true,
      position: lessonLength(lesson),
    });
    expect(restoreLessonProgress(lesson, progress)).toEqual(progress);
    expect(createLessonProgress(lesson).answers).toEqual({});
    expect(lesson.level).toBe(1);
  });

  it('restores wrong-answer feedback, rejects invalid, stale and forged completion snapshots', () => {
    const fresh = createLessonProgress(lesson);
    const saved = {
      ...fresh,
      position: 1 + lesson.sections.length,
      answers: {
        [question.id]: answerQuiz(
          question,
          undefined,
          question.options.find(
            (option) => option.id !== question.correctOptionId,
          )!.id,
        )!,
      },
    };
    expect(restoreLessonProgress(lesson, saved)).toEqual(saved);
    for (const corrupt of [
      null,
      { ...saved, lessonRevision: 999 },
      { ...saved, position: 0.5 },
      { ...saved, position: 999 },
      { ...saved, completed: true },
      { ...saved, position: lessonLength(lesson), completed: true },
      {
        ...saved,
        answers: {
          [question.id]: { ...saved.answers[question.id], solved: true },
        },
      },
      { ...saved, answers: { unknown: saved.answers[question.id] } },
    ]) {
      expect(restoreLessonProgress(lesson, corrupt)).toEqual(fresh);
    }
  });
});
