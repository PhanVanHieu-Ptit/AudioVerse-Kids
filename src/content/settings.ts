export const displayOptions = [
  {
    key: 'largeText',
    title: 'Chữ lớn hơn',
    description: 'Tăng kích thước chữ trên toàn bộ ứng dụng.',
  },
  {
    key: 'highContrast',
    title: 'Tương phản cao',
    description: 'Tăng độ rõ giữa chữ, nút và màu nền.',
  },
  {
    key: 'reducedMotion',
    title: 'Giảm chuyển động',
    description: 'Hạn chế hiệu ứng chuyển động khi tương tác.',
  },
] as const satisfies ReadonlyArray<{
  key: 'largeText' | 'highContrast' | 'reducedMotion';
  title: string;
  description: string;
}>;
import type { FavoriteTopic } from '@/types/preferences';

export const topicOptions: { id: FavoriteTopic; label: string }[] = [
  { id: 'friendship', label: 'Tình bạn' },
  { id: 'nature', label: 'Thiên nhiên' },
  { id: 'animals', label: 'Động vật' },
  { id: 'exploration', label: 'Khám phá' },
  { id: 'science', label: 'Khoa học' },
  { id: 'life-skills', label: 'Kỹ năng sống' },
  { id: 'imagination', label: 'Tưởng tượng' },
  { id: 'math', label: 'Toán học' },
  { id: 'language', label: 'Ngôn ngữ' },
  { id: 'music', label: 'Âm nhạc' },
  { id: 'society', label: 'Xã hội' },
];
