import { useState, type FormEvent } from 'react';
import { AccessibleButton, FormField } from '@/design-system';
import { reviewLabels } from '@/content/learning';
import { reviewChecks, type Lesson, type ReviewCheck } from '@/types/lesson';
import { createReviewReport } from '@/lib/learning/reviewLesson';

export function LessonReviewForm({ lesson }: { lesson: Lesson }) {
  const [reviewer, setReviewer] = useState('');
  const [notes, setNotes] = useState('');
  const [checks, setChecks] = useState<Record<ReviewCheck, boolean>>({
    accuracy: false,
    clarity: false,
    accessibility: false,
    audio: false,
    safety: false,
  });
  const [decision, setDecision] = useState<'approved' | 'changes-requested'>(
    'approved',
  );
  const [report, setReport] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const ready =
    reviewer.trim() &&
    (decision === 'approved'
      ? reviewChecks.every((check) => checks[check])
      : notes.trim());
  function invalidate() {
    setReport('');
    setError('');
  }
  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!ready || busy) return;
    setBusy(true);
    setError('');
    setReport('');
    try {
      const result = await createReviewReport(lesson, {
        status: decision,
        reviewer: reviewer.trim(),
        notes: notes.trim(),
        checks,
      });
      setReport(JSON.stringify(result, null, 2));
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : 'Chưa tạo được phiếu. Hãy thử lại trên kết nối HTTPS hoặc localhost.',
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <section
      className="lesson-panel teacher-review"
      aria-label="Phiếu rà soát nội dung"
    >
      <h2>Phiếu rà soát · Phiên bản {lesson.revision}</h2>
      <p>
        Người phụ trách tự đánh dấu sau khi kiểm tra thực tế từng mục. Nếu chưa
        nghe đủ lời đọc hoặc chưa kiểm tra với trình đọc màn hình, hãy để mục
        tương ứng chưa chọn.
      </p>
      <form className="teacher-review" onSubmit={(event) => void submit(event)}>
        <FormField
          label="Người phụ trách rà soát"
          hint="Dùng mã người phụ trách; không cần tên thật và không điền thông tin của trẻ. Phiếu chỉ được tạo trên thiết bị."
        >
          {(control) => (
            <input
              {...control}
              required
              type="text"
              value={reviewer}
              disabled={busy}
              onChange={(event) => {
                invalidate();
                setReviewer(event.target.value);
              }}
            />
          )}
        </FormField>
        <fieldset disabled={busy}>
          <legend>Các mục đã kiểm tra</legend>
          {reviewChecks.map((check) => (
            <label className="teacher-check" key={check}>
              <input
                type="checkbox"
                checked={checks[check]}
                onChange={(event) => {
                  invalidate();
                  setChecks((current) => ({
                    ...current,
                    [check]: event.target.checked,
                  }));
                }}
              />
              <span>{reviewLabels[check]}</span>
            </label>
          ))}
        </fieldset>
        <fieldset disabled={busy}>
          <legend>Kết luận rà soát</legend>
          <label className="teacher-check">
            <input
              type="radio"
              name={`decision-${lesson.id}`}
              checked={decision === 'approved'}
              onChange={() => {
                invalidate();
                setDecision('approved');
              }}
            />
            <span>Đề nghị phê duyệt phiên bản này</span>
          </label>
          <label className="teacher-check">
            <input
              type="radio"
              name={`decision-${lesson.id}`}
              checked={decision === 'changes-requested'}
              onChange={() => {
                invalidate();
                setDecision('changes-requested');
              }}
            />
            <span>Yêu cầu chỉnh sửa</span>
          </label>
        </fieldset>
        <FormField
          label="Ghi chú rà soát"
          hint="Ghi rõ vấn đề cần sửa; có thể ghi thiết bị, trình đọc màn hình và giọng đã thử. Không ghi tên, địa chỉ, thông tin sức khỏe hoặc lời kể riêng của trẻ."
        >
          {(control) => (
            <textarea
              {...control}
              disabled={busy}
              rows={4}
              value={notes}
              required={decision === 'changes-requested'}
              onChange={(event) => {
                invalidate();
                setNotes(event.target.value);
              }}
            />
          )}
        </FormField>
        <AccessibleButton type="submit" disabled={!ready} loading={busy}>
          Tạo phiếu rà soát
        </AccessibleButton>
      </form>
      <p role="alert">{error}</p>
      <p role="status">
        {report
          ? 'Đã tạo phiếu cho đúng nội dung và phiên bản này. Bài học chưa được tự động phát hành.'
          : 'Đánh dấu các mục đã kiểm tra và ghi người phụ trách để tạo phiếu.'}
      </p>
      {report && (
        <>
          <FormField label="Nội dung phiếu JSON">
            {(control) => (
              <textarea
                {...control}
                className="review-export"
                readOnly
                value={report}
              />
            )}
          </FormField>
          <a
            className="button"
            download={`${lesson.id}.review.json`}
            href={`data:application/json;charset=utf-8,${encodeURIComponent(report)}`}
          >
            Tải phiếu rà soát
          </a>
          <p>
            Chuyển phiếu cho người quản lý nội dung để kiểm tra và đưa vào bản
            bàn giao. Thay đổi nội dung bài học sẽ làm phiếu này hết hiệu lực.
          </p>
        </>
      )}
    </section>
  );
}
