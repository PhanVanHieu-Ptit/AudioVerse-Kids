import { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { useStore } from 'zustand';
import { AccessibleButton, LoadingState } from '@/design-system';
import { activityStore } from '@/stores/activityStore';
import { progressStore } from '@/stores/progressStore';
import { voiceGuidance } from '@/engines/audio/VoiceGuidance';
import { stopAudio } from '@/engines/audio/audioFocus';
import {
  answerQuiz,
  advanceLesson,
  createLessonProgress,
  evaluateAnswer,
  lessonLength,
} from '@/engines/learning/QuizEngine';
import { ProgressNotice } from '@/features/games/ProgressNotice';
import { isPublished } from '@/lib/learning/validateLesson';
import type { Lesson, LessonProgress } from '@/types/lesson';
import { LessonSpeechButton } from './LessonSpeechButton';
import { LessonExamplePlayer } from './LessonExamplePlayer';
import { lessonCompletionSpeech } from '@/lib/learning/speechCues';
import './learning.css';

export function LearningPlayer({
  lesson,
  preview = false,
}: {
  lesson: Lesson;
  preview?: boolean;
}) {
  const status = useStore(activityStore, (state) => state.status);
  useEffect(() => {
    if (!preview) void progressStore.initialize();
  }, [preview]);
  if (!preview && !isPublished(lesson))
    return <p role="alert">Bài học chưa được duyệt để sử dụng.</p>;
  if (!preview && status === 'loading')
    return <LoadingState label="Đang mở tiến độ học…" />;
  return (
    <LessonSession
      key={`${lesson.id}:${lesson.revision}:${preview}`}
      lesson={lesson}
      preview={preview}
    />
  );
}

function LessonSession({
  lesson,
  preview,
}: {
  lesson: Lesson;
  preview: boolean;
}) {
  const { pathname } = useLocation();
  const [progress, setProgress] = useState(() =>
    preview ? createLessonProgress(lesson) : progressStore.get(lesson),
  );
  const [started, setStarted] = useState(false);
  const [playing, setPlaying] = useState(false);
  const latest = useRef(progress);
  const heading = useRef<HTMLHeadingElement>(null);
  const position = progress.position;
  const section = lesson.sections[position - 1];
  const question = lesson.questions[position - lesson.sections.length - 1];
  const answer = question ? progress.answers[question.id] : undefined;
  const result =
    question && answer
      ? evaluateAnswer(question, answer.selectedOptionId)
      : null;
  const title = progress.completed
    ? 'Em đã hoàn thành bài học!'
    : position === 0
      ? 'Giới thiệu bài học'
      : (section?.title ??
        `Câu hỏi ${position - lesson.sections.length} trên ${lesson.questions.length}`);
  const prefix = `lesson:${lesson.id}:${lesson.revision}:${position}`;

  useEffect(() => {
    if (started) heading.current?.focus();
  }, [position, started, playing]);
  useEffect(
    () => () => {
      voiceGuidance.stop();
      stopAudio();
      if (!preview && activityStore.getState().activePath === pathname)
        activityStore.getState().deactivate();
    },
    [pathname, preview],
  );

  function silence() {
    voiceGuidance.stop();
    stopAudio();
  }
  function commit(next: LessonProgress) {
    latest.current = next;
    setProgress(next);
    if (!preview) void progressStore.save(lesson, next);
  }
  function start(replay = false) {
    silence();
    if (replay) commit(createLessonProgress(lesson));
    else commit(latest.current);
    setStarted(true);
    setPlaying(true);
    if (!preview) activityStore.getState().activate(pathname);
  }

  return (
    <section
      className="lesson-panel"
      aria-label={
        preview ? `Xem trước: ${lesson.title}` : `Bài học: ${lesson.title}`
      }
    >
      {preview ? (
        <p className="lesson-review-note">
          Bản xem trước cho người phụ trách · Chưa bàn giao cho trẻ · Không lưu
          tiến độ.
        </p>
      ) : (
        <ProgressNotice />
      )}
      <p>
        Không giới hạn thời gian. Dùng Tab để di chuyển, Enter hoặc Space để
        chọn. Em có thể nghe và học lại.
      </p>
      {!playing && !progress.completed ? (
        <>
          <h2 ref={heading} tabIndex={-1}>
            Sẵn sàng học theo nhịp của em
          </h2>
          <p>{lesson.summary}</p>
          <ul>
            {lesson.objectives.map((objective) => (
              <li key={objective}>{objective}</li>
            ))}
          </ul>
          <p>
            Đã đi qua {position} trên {lessonLength(lesson)} phần. Lời đọc đã
            được chuẩn bị sẵn; em có thể nghe lại và chỉnh tốc độ, âm lượng
            trong cài đặt.
          </p>
          <AccessibleButton onClick={() => start()}>
            {position || Object.keys(progress.answers).length
              ? 'Tiếp tục bài học'
              : 'Bắt đầu bài học'}
          </AccessibleButton>
        </>
      ) : (
        <>
          <h2 ref={heading} tabIndex={-1}>
            {title}
          </h2>
          <progress
            aria-label="Tiến độ bài học"
            value={position}
            max={lessonLength(lesson)}
          />
          <p>
            Đã đi qua {position} trên {lessonLength(lesson)} phần.
          </p>
          {progress.completed ? (
            <>
              <p>
                Em đã khám phá hết nội dung và trả lời các câu hỏi. Em có thể
                học lại bất cứ lúc nào; cấp độ tiếp theo do em tự chọn.
              </p>
              <LessonSpeechButton
                id={`${prefix}:complete`}
                label="Nghe kết quả"
                speech={lessonCompletionSpeech}
              />
              <AccessibleButton onClick={() => start(true)}>
                Học lại từ đầu
              </AccessibleButton>
            </>
          ) : (
            <>
              {position === 0 && (
                <>
                  <p>{lesson.introduction.text}</p>
                  <LessonSpeechButton
                    id={`${prefix}:intro`}
                    speech={lesson.introduction}
                    label="Nghe giới thiệu"
                  />
                </>
              )}
              {section && (
                <>
                  <p>{section.content.text}</p>
                  <LessonSpeechButton
                    id={`${prefix}:content`}
                    speech={section.content}
                    label="Nghe nội dung"
                  />
                  {section.example && (
                    <LessonExamplePlayer
                      key={section.id}
                      example={section.example}
                    />
                  )}
                  <h3>Cùng thử nhé</h3>
                  <p>{section.activity.text}</p>
                  <LessonSpeechButton
                    id={`${prefix}:activity`}
                    speech={section.activity}
                    label="Nghe hoạt động"
                  />
                </>
              )}
              {question && (
                <>
                  <fieldset className="lesson-question">
                    <legend>{question.prompt.text}</legend>
                    <LessonSpeechButton
                      id={`${prefix}:question`}
                      speech={question.prompt}
                      label="Nghe câu hỏi"
                    />
                    <p>
                      Chọn một câu trả lời. Nếu chưa đúng, em có thể thử lại sau
                      khi nghe giải thích.
                    </p>
                    <div className="lesson-options">
                      {question.options.map((option) => (
                        <div className="lesson-option" key={option.id}>
                          <AccessibleButton
                            variant="secondary"
                            aria-pressed={
                              answer?.selectedOptionId === option.id
                            }
                            aria-disabled={answer?.solved || undefined}
                            onClick={() => {
                              const current = latest.current;
                              const next = answerQuiz(
                                question,
                                current.answers[question.id],
                                option.id,
                              );
                              if (
                                !next ||
                                next === current.answers[question.id]
                              )
                                return;
                              silence();
                              commit({
                                ...current,
                                answers: {
                                  ...current.answers,
                                  [question.id]: next,
                                },
                              });
                            }}
                          >
                            {option.label}
                          </AccessibleButton>
                          <LessonSpeechButton
                            id={`${prefix}:option:${option.id}`}
                            speech={{ text: option.label }}
                            label={`Nghe lựa chọn: ${option.label}`}
                          />
                        </div>
                      ))}
                    </div>
                  </fieldset>
                  <div
                    className="lesson-feedback"
                    role="status"
                    aria-label="Phản hồi bài học"
                    aria-atomic="true"
                  >
                    {result && (
                      <>
                        <p>{result.feedback.text}</p>
                        <p>{result.explanation.text}</p>
                      </>
                    )}
                  </div>
                  {result && (
                    <div className="lesson-actions">
                      <LessonSpeechButton
                        id={`${prefix}:feedback:${answer?.selectedOptionId}`}
                        speech={result.feedback}
                        label="Nghe phản hồi"
                      />
                      <LessonSpeechButton
                        id={`${prefix}:explanation`}
                        speech={result.explanation}
                        label="Nghe giải thích"
                      />
                    </div>
                  )}
                </>
              )}
              <div className="lesson-actions">
                {position > 0 && (
                  <AccessibleButton
                    variant="secondary"
                    onClick={() => {
                      silence();
                      commit({
                        ...latest.current,
                        position: Math.max(0, latest.current.position - 1),
                      });
                    }}
                  >
                    Phần trước
                  </AccessibleButton>
                )}
                <AccessibleButton
                  disabled={!!question && !answer?.solved}
                  onClick={() => {
                    silence();
                    const next = advanceLesson(lesson, latest.current);
                    commit(next);
                    if (next.completed && !preview)
                      activityStore.getState().deactivate();
                  }}
                >
                  {position === lessonLength(lesson) - 1
                    ? 'Hoàn thành bài học'
                    : 'Phần tiếp theo'}
                </AccessibleButton>
                <AccessibleButton
                  variant="secondary"
                  onClick={() => {
                    silence();
                    setPlaying(false);
                    if (!preview) activityStore.getState().deactivate();
                  }}
                >
                  Tạm dừng bài học
                </AccessibleButton>
              </div>
            </>
          )}
        </>
      )}
    </section>
  );
}
