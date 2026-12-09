import { keepPreviousData, useQuery } from '@tanstack/react-query';

import useLocationSession from './useLocationSession';
import { getLocationFeedsOptions } from '@/lib/api/generated/@tanstack/react-query.gen';

export default function useLocationsInfo(
  categoryId: string,
  enabled: boolean = true,
) {
  const { location, errorMsg, isGettingLocation } = useLocationSession();
  const {
    data: locations,
    isFetching: locationsIsFetching,
    error: locationsError,
    isRefetching: locationsIsRefetching,
    refetch: locationsRefetch,
  } = useQuery({
    ...getLocationFeedsOptions({
      query: {
        category_id: categoryId,
      },
      headers: {
        'x-user-location-latitude': location?.coords?.latitude || 0,
        'x-user-location-longitude': location?.coords?.longitude || 0,
      },
    }),
    enabled: !!categoryId && enabled && (!!location || !!errorMsg),
    placeholderData: keepPreviousData,
    staleTime: 1000 * 60 * 5,
  });

  console.log('[LOGIN-DEBUG][useLocationsInfo] state:', {
    categoryId,
    enabledProp: enabled,
    hasLocation: !!location,
    hasErrorMsg: !!errorMsg,
    isGettingLocation,
    queryEnabled: !!categoryId && enabled && (!!location || !!errorMsg),
    locationsIsFetching,
    hasLocationsData: !!locations,
    locationsError: locationsError ? String(locationsError) : null,
  });

  return {
    data: locations || {
      nearest_feeds: [],
      feeds_at_location: [],
    },
    defaultFeedId:
      locations?.feeds_at_location?.[0]?.id ||
      locations?.nearest_feeds?.[0]?.feed?.id ||
      '',
    location,
    errorMsg,
    isFetching: locationsIsFetching || isGettingLocation,
    error: locationsError,
    isRefetching: locationsIsRefetching,
    refetch: locationsRefetch,
  };
}
