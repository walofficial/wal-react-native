import React, { memo, useCallback, useRef, useState } from 'react';
import {
  FlatList,
  Platform,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';
import { BlurView } from 'expo-blur';
import * as Haptics from 'expo-haptics';
import Animated, {
  Extrapolation,
  interpolate,
  useAnimatedProps,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useSharedValue,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useColorScheme } from '@/lib/useColorScheme';
import { useAccessibilityInfo } from '@/hooks/useAccessibilityInfo';
import FullScreenFeedItem from './FullScreenFeedItem';
import type { LocationFeedPost } from '@/lib/api/generated';

const AnimatedBlurView = Animated.createAnimatedComponent(BlurView);

interface FullScreenPostsFeedProps {
  data: LocationFeedPost[];
  onEndReached?: () => void;
  onRefresh?: () => void;
  isRefetching?: boolean;
  ListEmptyComponent?: React.ComponentType<any> | React.ReactElement | null;
  /** Header component (like Instagram stories) that floats at the top */
  ListHeaderComponent?: React.ComponentType<any> | React.ReactElement | null;
  /** Height of the header component for layout calculations */
  headerHeight?: number;
}

import type { SharedValue } from 'react-native-reanimated';

interface PaginationIndicatorProps {
  index: number;
  scrollY: SharedValue<number>;
  itemHeight: number;
  totalItems: number;
}

const PaginationIndicator = memo(
  ({ index, scrollY, itemHeight, totalItems }: PaginationIndicatorProps) => {
    const animatedStyle = useAnimatedStyle(() => {
      const currentIndex = scrollY.get() / itemHeight;
      const distance = Math.abs(currentIndex - index);

      return {
        opacity: interpolate(
          distance,
          [0, 1, 2],
          [1, 0.4, 0.2],
          Extrapolation.CLAMP,
        ),
        transform: [
          {
            scale: interpolate(distance, [0, 1], [1, 0.7], Extrapolation.CLAMP),
          },
        ],
      };
    });

    return <Animated.View style={[styles.paginationDot, animatedStyle]} />;
  },
);

PaginationIndicator.displayName = 'PaginationIndicator';

const DEFAULT_HEADER_HEIGHT = 100;

const FullScreenPostsFeed = ({
  data,
  onEndReached,
  onRefresh,
  isRefetching,
  ListEmptyComponent,
  ListHeaderComponent,
  headerHeight = DEFAULT_HEADER_HEIGHT,
}: FullScreenPostsFeedProps) => {
  const { width, height } = useWindowDimensions();
  const { isDarkColorScheme } = useColorScheme();
  const { reduceTransparencyEnabled } = useAccessibilityInfo();
  const insets = useSafeAreaInsets();

  const itemHeight = height;
  const applyBlur = Platform.OS === 'ios' && !reduceTransparencyEnabled;

  const listRef = useRef<FlatList<LocationFeedPost>>(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const scrollY = useSharedValue(0);

  // Calculate header visibility based on scroll position
  const headerAnimatedStyle = useAnimatedStyle(() => {
    const progress = scrollY.get() / (itemHeight * 0.3);
    return {
      opacity: interpolate(progress, [0, 1], [1, 0], Extrapolation.CLAMP),
      transform: [
        {
          translateY: interpolate(
            progress,
            [0, 1],
            [0, -20],
            Extrapolation.CLAMP,
          ),
        },
      ],
    };
  });

  const handleViewableItemsChanged = useCallback(
    ({
      viewableItems,
    }: {
      viewableItems: Array<{ item: LocationFeedPost; index: number | null }>;
    }) => {
      if (viewableItems.length > 0 && viewableItems[0]?.index !== null) {
        const newIndex = viewableItems[0].index;
        if (newIndex !== currentIndex) {
          if (Platform.OS === 'ios') {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
          }
          setCurrentIndex(newIndex);
        }
      }
    },
    [currentIndex],
  );

  const viewabilityConfig = useRef({
    itemVisiblePercentThreshold: 50,
  }).current;

  const scrollHandler = useAnimatedScrollHandler({
    onScroll: (event) => {
      scrollY.set(event.contentOffset.y);
    },
  });

  // Animated blur effect during scroll transitions
  const animatedBlurProps = useAnimatedProps(() => {
    if (data.length <= 1) {
      return { intensity: 0 };
    }

    const inputRange: number[] = [];
    const outputRange: number[] = [];

    for (let i = 0; i < data.length; i++) {
      inputRange.push(i);
      outputRange.push(0);

      if (i < data.length - 1) {
        inputRange.push(i + 0.5);
        outputRange.push(35);
      }
    }

    return {
      intensity: interpolate(
        scrollY.get() / itemHeight,
        inputRange,
        outputRange,
      ),
    };
  });

  const renderItem = useCallback(
    ({ item, index }: { item: LocationFeedPost; index: number }) => (
      <FullScreenFeedItem
        item={item}
        index={index}
        scrollY={scrollY}
        itemHeight={itemHeight}
        isVisible={currentIndex === index}
        hasHeader={!!ListHeaderComponent}
        headerHeight={headerHeight}
      />
    ),
    [scrollY, itemHeight, currentIndex, ListHeaderComponent, headerHeight],
  );

  const keyExtractor = useCallback((item: LocationFeedPost) => item.id, []);

  const getItemLayout = useCallback(
    (_: any, index: number) => ({
      length: itemHeight,
      offset: itemHeight * index,
      index,
    }),
    [itemHeight],
  );

  return (
    <View style={styles.container}>
      <Animated.FlatList
        ref={listRef}
        data={data}
        renderItem={renderItem}
        keyExtractor={keyExtractor}
        getItemLayout={getItemLayout}
        snapToInterval={itemHeight}
        decelerationRate="fast"
        pagingEnabled
        showsVerticalScrollIndicator={false}
        onViewableItemsChanged={handleViewableItemsChanged}
        viewabilityConfig={viewabilityConfig}
        onScroll={scrollHandler}
        scrollEventThrottle={16}
        onEndReached={onEndReached}
        onEndReachedThreshold={0.5}
        ListEmptyComponent={ListEmptyComponent}
        keyboardShouldPersistTaps="handled"
        removeClippedSubviews={Platform.OS === 'android'}
        initialNumToRender={2}
        maxToRenderPerBatch={2}
        windowSize={3}
      />

      {/* Animated Blur Overlay for smooth transitions */}
      {applyBlur && (
        <AnimatedBlurView
          pointerEvents="none"
          style={StyleSheet.absoluteFill}
          animatedProps={animatedBlurProps}
          tint={
            isDarkColorScheme
              ? 'systemUltraThinMaterialDark'
              : 'systemUltraThinMaterialLight'
          }
        />
      )}

      {/* Floating Header - Instagram-style stories bar */}
      {ListHeaderComponent && (
        <Animated.View
          style={[
            styles.headerContainer,
            { paddingTop: insets.top },
            headerAnimatedStyle,
          ]}
          pointerEvents="box-none"
        >
          {React.isValidElement(ListHeaderComponent)
            ? ListHeaderComponent
            : React.createElement(ListHeaderComponent as React.ComponentType)}
        </Animated.View>
      )}

      {/* Pagination Indicators */}
      {data.length > 1 && data.length <= 10 && (
        <View style={styles.paginationContainer}>
          {data.map((_, index) => (
            <PaginationIndicator
              key={index}
              index={index}
              scrollY={scrollY}
              itemHeight={itemHeight}
              totalItems={data.length}
            />
          ))}
        </View>
      )}

      {/* Progress indicator for many items */}
      {data.length > 10 && (
        <View style={styles.progressContainer}>
          <Animated.View
            style={[
              styles.progressIndicator,
              {
                transform: [
                  {
                    translateY: interpolate(
                      currentIndex,
                      [0, data.length - 1],
                      [0, 100],
                      Extrapolation.CLAMP,
                    ),
                  },
                ],
              },
            ]}
          />
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: 'red',
  },
  headerContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 100,
  },
  paginationContainer: {
    position: 'absolute',
    right: 16,
    top: '50%',
    transform: [{ translateY: -50 }],
    alignItems: 'center',
    gap: 8,
  },
  paginationDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#fff',
  },
  progressContainer: {
    position: 'absolute',
    right: 16,
    top: '40%',
    height: 100,
    width: 3,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderRadius: 2,
  },
  progressIndicator: {
    width: 3,
    height: 20,
    backgroundColor: '#fff',
    borderRadius: 2,
  },
});

export default FullScreenPostsFeed;
