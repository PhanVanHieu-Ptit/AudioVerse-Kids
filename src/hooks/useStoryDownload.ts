import { contentPackages } from '@/lib/offline/packages';
import { useContentPackage } from './useContentPackage';

export function useStoryDownload(storyId: string) {
  const pack = contentPackages.find((item) => item.id === `story-${storyId}`)!;
  const state = useContentPackage(pack);
  return { ...state, bytes: pack.bytes };
}
