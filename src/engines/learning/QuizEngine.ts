import type {
  Lesson,
  LessonProgress,
  LessonQuestion,
  QuizAnswer,
} from '../../types/lesson.ts';

export function evaluateAnswer(question: LessonQuestion, optionId: string) {
  const option = question.options.find((item) => item.id === optionId);
  if (!option) return null;
  return {
    correct: option.id === question.correctOptionId,
    feedback: option.feedback,
    explanation: question.explanation,
  };
}

export function answerQuiz(
  question: LessonQuestion,
  previous: QuizAnswer | undefined,
  optionId: string,
): QuizAnswer | undefined {
  const result = evaluateAnswer(question, optionId);
  if (!result || previous?.solved) return previous;
  return {
    selectedOptionId: optionId,
    attempts: (previous?.attempts ?? 0) + 1,
    solved: result.correct,
  };
}

export function lessonLength(lesson: Lesson) {
  return 1 + lesson.sections.length + lesson.questions.length;
}

export function createLessonProgress(lesson: Lesson): LessonProgress {
  return {
    version: 1,
    lessonRevision: lesson.revision,
    position: 0,
    answers: {},
    completed: false,
  };
}

/** Stale or corrupt snapshots restart safely; no completion is trusted blindly. */
export function restoreLessonProgress(
  lesson: Lesson,
  value: unknown,
): LessonProgress {
  const fresh = createLessonProgress(lesson);
  if (!value || typeof value !== 'object') return fresh;
  const record = value as Partial<LessonProgress>;
  if (
    record.version !== 1 ||
    record.lessonRevision !== lesson.revision ||
    !Number.isSafeInteger(record.position) ||
    (record.position ?? -1) < 0 ||
    (record.position ?? Infinity) > lessonLength(lesson) ||
    typeof record.completed !== 'boolean' ||
    !record.answers ||
    typeof record.answers !== 'object' ||
    Array.isArray(record.answers)
  )
    return fresh;
  const answers: Record<string, QuizAnswer> = {};
  for (const [id, answer] of Object.entries(record.answers)) {
    const question = lesson.questions.find((item) => item.id === id);
    if (
      !question ||
      !answer ||
      typeof answer !== 'object' ||
      !Number.isSafeInteger(answer.attempts) ||
      answer.attempts < 1 ||
      typeof answer.solved !== 'boolean' ||
      typeof answer.selectedOptionId !== 'string'
    )
      return fresh;
    const result = evaluateAnswer(question, answer.selectedOptionId);
    if (!result || result.correct !== answer.solved) return fresh;
    answers[id] = { ...answer };
  }
  const position = record.position!;
  const quizStart = 1 + lesson.sections.length;
  for (let index = quizStart; index < position; index++) {
    if (!answers[lesson.questions[index - quizStart]!.id]?.solved) return fresh;
  }
  const completed =
    position === lessonLength(lesson) &&
    lesson.questions.every((question) => answers[question.id]?.solved);
  if (record.completed !== completed) return fresh;
  return { ...fresh, position, answers, completed };
}

export function advanceLesson(
  lesson: Lesson,
  progress: LessonProgress,
): LessonProgress {
  if (progress.completed) return progress;
  const question =
    lesson.questions[progress.position - lesson.sections.length - 1];
  if (question && !progress.answers[question.id]?.solved) return progress;
  const position = Math.min(lessonLength(lesson), progress.position + 1);
  return {
    ...progress,
    position,
    completed: position === lessonLength(lesson),
  };
}
