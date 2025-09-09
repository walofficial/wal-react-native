import LocationFeed from '@/components/LocationFeed';
import useAuth from '@/hooks/useAuth';

function FactCheckScreen() {
  const { user } = useAuth();

  return (
    <LocationFeed
      isFactCheckFeed={true}
      isNewsFeed={false}
      feedId={user.preferred_fact_check_feed_id!}
    />
  );
}

export default FactCheckScreen;
