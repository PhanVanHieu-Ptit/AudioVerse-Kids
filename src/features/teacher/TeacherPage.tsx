import { PageHeader } from '@/design-system';
import { sections } from '@/content/sections';
import { TeacherContentSelector } from './TeacherContentSelector';
import { TeacherSafetyGuidance } from './TeacherSafetyGuidance';

export default function TeacherPage() {
  return (
    <>
      <PageHeader
        title={sections.teacher.title}
        description={sections.teacher.description}
      />
      <TeacherContentSelector />
      <TeacherSafetyGuidance />
    </>
  );
}
