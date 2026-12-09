import React, { Suspense } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import LocationFeed from '@/components/LocationFeed';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import ScrollableFeedProvider from '@/components/ScrollableFeedProvider';
import { useDefaultCountry } from '@/hooks/useDefaultCountry';
import FullScreenLoader from '@/components/FullScreenLoader';
import { useRouter } from 'expo-router';
import Button from '@/components/Button';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export default function NewsFeedScreen() {
  const { newsFeedId, isLoading } = useDefaultCountry();
  const router = useRouter();
  const insets = useSafeAreaInsets();

  if (isLoading || !newsFeedId) {
    return <FullScreenLoader />;
  }

  const handleCreatePost = () => {
    router.navigate({
      pathname: '/(tabs)/(news)/create-post',
      params: {
        feedId: newsFeedId,
      },
    });
  };

  return (
    <Suspense fallback={<ActivityIndicator />}>
      <GestureHandlerRootView style={styles.container}>
        <ScrollableFeedProvider>
          <LocationFeed feedId={newsFeedId} hideBottomActions />
        </ScrollableFeedProvider>
        <View style={[styles.fabContainer, { bottom: 20 + insets.bottom }]}>
          <Button
            onPress={handleCreatePost}
            icon="add"
            size="large"
            glassy
            iconSize={32}
            style={styles.fab}
          />
        </View>
      </GestureHandlerRootView>
    </Suspense>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  fabContainer: {
    position: 'absolute',
    right: 20,
    zIndex: 20,
  },
  fab: {
    width: 64,
    height: 64,
    borderRadius: 32,
  },
});
