import data from './lessons.json';
import type {
  Lesson,
  LessonLevel,
  LessonTopic,
  ReviewCheck,
} from '@/types/lesson';

/** Drafts are available only in the explicitly labelled teacher preview. */
// learning:validate checks schema, review hashes and recordings before build.
// External/editor input still goes through validateLesson.
export const lessons = data as Lesson[];
export const publishedLessons = lessons.filter(
  (lesson) => lesson.review.status === 'approved',
);
export const lessonTopics: { id: LessonTopic; label: string }[] = [
  { id: 'nature', label: 'Động vật và thiên nhiên' },
  { id: 'math', label: 'Toán học cơ bản' },
  { id: 'language', label: 'Ngôn ngữ và từ vựng' },
  { id: 'science', label: 'Khoa học thường thức' },
  { id: 'music', label: 'Âm nhạc' },
  { id: 'daily-living', label: 'Kỹ năng sinh hoạt' },
  { id: 'society', label: 'Kiến thức xã hội' },
];
export const lessonLevels: { id: LessonLevel; label: string }[] = [
  { id: 1, label: 'Cấp 1 · Làm quen' },
  { id: 2, label: 'Cấp 2 · Luyện tập' },
  { id: 3, label: 'Cấp 3 · Vận dụng' },
];
export const reviewLabels: Record<ReviewCheck, string> = {
  accuracy: 'Kiến thức, đáp án và giải thích chính xác',
  clarity: 'Nội dung ngắn, rõ, phù hợp phạm vi và cấp độ đã ghi',
  accessibility:
    'Hoàn thành được bằng bàn phím và trình đọc màn hình, không phụ thuộc thị giác',
  audio:
    'Đã nghe toàn bộ lời đọc, ví dụ âm thanh và phản hồi; âm lượng dễ chịu',
  safety: 'Hoạt động an toàn, ngôn từ tôn trọng và phù hợp trẻ em',
};
export const reviewStatusLabels = {
  draft: 'Bản nháp',
  pending: 'Chờ rà soát',
  'changes-requested': 'Cần chỉnh sửa',
  approved: 'Đã duyệt',
};
