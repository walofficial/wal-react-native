import { useState, useEffect, useRef, useCallback } from 'react';
import * as Location from 'expo-location';
import { isWeb } from '@/lib/platform';
import { t } from '@/lib/i18n';
import { useToast } from '@/lib/context/ToastContext';
import { useSegments } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { isDev } from '@/lib/api/config';

export const LOCATION_DEBUG_KEY = 'LOCATION_DEBUG_ENABLED';

export default function useLocation() {
  const [location, setLocation] = useState<Location.LocationObject | null>(
    null,
  );
  const segments = useSegments();
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isGettingLocation, setIsGettingLocation] = useState(true);
  const { error: errorToast, info: infoToast } = useToast();
  const locationDebugEnabled = useRef(false);
  // Use the location permission hook instead of directly requesting permissions
  const [permissionResponse, requestPermission] =
    Location.useForegroundPermissions();

  // Load debug setting on mount
  useEffect(() => {
    if (isDev) {
      AsyncStorage.getItem(LOCATION_DEBUG_KEY).then((value) => {
        locationDebugEnabled.current = value === 'true';
      });
    }
  }, []);

  const showLocationDebugToast = useCallback(
    (coords: Location.LocationObjectCoords, isInitial: boolean) => {
      if (!isDev || !locationDebugEnabled.current) return;

      const accuracy = coords.accuracy?.toFixed(1) ?? 'N/A';
      const altitude = coords.altitude?.toFixed(1) ?? 'N/A';
      const speed = coords.speed?.toFixed(2) ?? 'N/A';
      const heading = coords.heading?.toFixed(0) ?? 'N/A';
      infoToast({
        title: isInitial ? '📍 Initial Location' : '📍 Location Updated',
        description: `Lat: ${coords.latitude.toFixed(
          6,
        )}, Lng: ${coords.longitude.toFixed(
          6,
        )}\nAcc: ${accuracy}m | Alt: ${altitude}m | Spd: ${speed}m/s | Hdg: ${heading}°`,
      });
    },
    [infoToast],
  );

  useEffect(() => {
    let locationSubscription: Location.LocationSubscription | null = null;

    console.log(
      '[LOGIN-DEBUG][useLocation] effect run. segments=',
      JSON.stringify(segments),
      'permissionResponse=',
      permissionResponse
        ? { status: permissionResponse.status, granted: permissionResponse.granted }
        : null,
    );

    (async () => {
      // @ts-ignore
      if (!segments.includes('(home)') && !segments.includes('record')) {
        console.log(
          '[LOGIN-DEBUG][useLocation] EARLY RETURN — segments does not include "(home)" or "record". isGettingLocation stays TRUE. segments=',
          JSON.stringify(segments),
        );
        return;
      }
      console.log(
        '[LOGIN-DEBUG][useLocation] passed segments guard, proceeding to permissions/GPS',
      );
      try {
        // Check if we already have permissions, if not request them
        if (!permissionResponse || !permissionResponse.granted) {
          console.log(
            '[LOGIN-DEBUG][useLocation] requesting foreground permission...',
          );
          const { status } = await requestPermission();
          console.log(
            '[LOGIN-DEBUG][useLocation] permission request result status=',
            status,
          );
          if (status !== 'granted') {
            console.log(
              '[LOGIN-DEBUG][useLocation] permission NOT granted -> setErrorMsg + isGettingLocation=false',
            );
            setErrorMsg(t('common.location_permission_needed'));
            setIsGettingLocation(false);
            return;
          }
        }

        console.log(
          '[LOGIN-DEBUG][useLocation] calling getCurrentPositionAsync...',
        );
        // Get the current position first for immediate feedback
        const currentPosition = await Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.Balanced,
        });
        console.log(
          '[LOGIN-DEBUG][useLocation] got position lat=',
          currentPosition.coords.latitude,
          'lng=',
          currentPosition.coords.longitude,
        );

        // Format latitude and longitude to 10 decimal places
        const formattedCurrentPosition = {
          ...currentPosition,
          coords: {
            ...currentPosition.coords,
            latitude: Number(currentPosition.coords.latitude.toFixed(6)),
            longitude: Number(currentPosition.coords.longitude.toFixed(6)),
          },
        };

        setLocation(formattedCurrentPosition);
        setIsGettingLocation(false);
        console.log(
          '[LOGIN-DEBUG][useLocation] location set, isGettingLocation=false',
        );
        showLocationDebugToast(currentPosition.coords, true);

        // Then start watching for position updates
        locationSubscription = await Location.watchPositionAsync(
          {
            accuracy: Location.Accuracy.High,
            timeInterval: 2000,
            distanceInterval: 5,
          },
          (newLocation) => {
            // Format latitude and longitude to 10 decimal places
            const formattedNewLocation = {
              ...newLocation,
              coords: {
                ...newLocation.coords,
                latitude: Number(newLocation.coords.latitude.toFixed(6)),
                longitude: Number(newLocation.coords.longitude.toFixed(6)),
              },
            };
            setLocation(formattedNewLocation);
            setIsGettingLocation(false);
            showLocationDebugToast(newLocation.coords, false);
          },
        );
      } catch (error) {
        console.log(
          '[LOGIN-DEBUG][useLocation] ERROR getting location:',
          error,
        );
        setIsGettingLocation(false);
        errorToast({
          title: t('common.location_check_failed_gps'),
        });
      }
    })();

    return () => {
      if (locationSubscription) {
        if (!isWeb) {
          locationSubscription.remove();
        }
      }
    };
  }, [permissionResponse, requestPermission, segments, showLocationDebugToast]);

  useEffect(() => {
    if (errorMsg) {
      errorToast({
        title: errorMsg,
      });
    }
  }, [errorMsg]);

  return { location, errorMsg, isGettingLocation };
}
