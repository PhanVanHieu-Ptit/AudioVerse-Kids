import type { Lesson, LessonSpeech } from '../../types/lesson.ts';

export const lessonCompletionSpeech: LessonSpeech = {
  text: 'Em đã hoàn thành bài học. Em có thể học lại hoặc tự chọn một chủ đề, cấp độ khác.',
};

/** Enumerate everything a child can request, including choice labels and the final result. */
export function lessonSpeechCues(lesson: Lesson): LessonSpeech[] {
  return [
    lesson.introduction,
    ...lesson.sections.flatMap((section) => [
      section.content,
      section.activity,
    ]),
    ...lesson.questions.flatMap((question) => [
      question.prompt,
      ...question.options.flatMap((option) => [
        { text: option.label },
        option.feedback,
      ]),
      question.explanation,
    ]),
    lessonCompletionSpeech,
  ];
}
