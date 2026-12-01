import { lazy, Suspense } from 'react';
import { Link, useParams } from 'react-router-dom';
import { EmptyState, PageHeader } from '@/design-system';
import { games } from '@/content/games';
import { LoadingState } from '@/components/molecules/LoadingState';
import { activityGames } from '@/content/activityGames';
const ToneGame = lazy(() =>
  import('./ToneGame').then((module) => ({ default: module.ToneGame })),
);
const ActivityGame = lazy(() =>
  import('./ActivityGame').then((module) => ({ default: module.ActivityGame })),
);

export default function GamePage() {
  const { gameId } = useParams();
  const game = games.find((item) => item.id === gameId);
  const activity = activityGames.find((item) => item.id === gameId);
  return (
    <>
      <PageHeader
        title={activity?.title ?? game?.title ?? 'Chơi trò chơi'}
        description={
          activity?.description ??
          game?.description ??
          'Mỗi lần lắng nghe là một lần khám phá.'
        }
      />
      <Suspense fallback={<LoadingState label="Đang mở trò chơi…" />}>
        {activity ? (
          <ActivityGame key={activity.id} game={activity} />
        ) : game ? (
          <ToneGame key={game.id} game={game} />
        ) : (
          <EmptyState
            headingLevel={2}
            icon="games"
            title="Chưa tìm thấy trò chơi này"
            description="Trò chơi có thể chưa được bổ sung hoặc đường dẫn chưa đúng. Em hãy chọn một trò chơi trong danh sách."
            action={
              <Link className="button" to="/games">
                Về danh sách trò chơi
              </Link>
            }
          />
        )}
      </Suspense>
    </>
  );
}
