import React, { memo, useMemo } from 'react';
import {
  View,
  Text,
  Pressable,
  StyleSheet,
  useWindowDimensions,
  Platform,
} from 'react-native';
import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import Animated, {
  Extrapolation,
  interpolate,
  useAnimatedStyle,
  type SharedValue,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '@/lib/theme';
import { useColorScheme } from '@/lib/useColorScheme';
import { Avatar, AvatarImage } from '@/components/ui/avatar';
import { formatRelativeTime } from '@/lib/utils/date';
import { convertToCDNUrl, getVideoSrc } from '@/lib/utils';
import SimplifiedVideoPlayback from '@/components/SimplifiedVideoPlayback';
import ShareButton from '@/components/FeedItem/ShareButton';
import LikeButton from '@/components/FeedItem/LikeButton';
import MenuView from '@/components/FeedItem/MenuView';
import { isWeb } from '@/lib/platform';
import type { FeedPost, LocationFeedPost } from '@/lib/api/generated';
import { useAccessibilityInfo } from '@/hooks/useAccessibilityInfo';

interface FullScreenFeedItemProps {
  item: LocationFeedPost;
  index: number;
  scrollY: SharedValue<number>;
  itemHeight: number;
  isVisible: boolean;
  /** Whether the feed has a header component */
  hasHeader?: boolean;
  /** Height of the header component */
  headerHeight?: number;
}

const DEFAULT_HEADER_HEIGHT = 100;

const FullScreenFeedItem = memo(
  ({
    item,
    index,
    scrollY,
    itemHeight,
    isVisible,
    hasHeader = false,
    headerHeight = DEFAULT_HEADER_HEIGHT,
  }: FullScreenFeedItemProps) => {
    const { width } = useWindowDimensions();
    const insets = useSafeAreaInsets();
    const router = useRouter();
    const theme = useTheme();
    const { isDarkColorScheme } = useColorScheme();
    const { reduceTransparencyEnabled } = useAccessibilityInfo();

    const applyOpacity = reduceTransparencyEnabled || Platform.OS === 'android';

    // Animated styles for smooth transitions between items
    const animatedContainerStyle = useAnimatedStyle(() => {
      return {
        opacity: applyOpacity
          ? interpolate(
              scrollY.get() / itemHeight,
              [index - 0.5, index, index + 0.5],
              [0, 1, 0],
              Extrapolation.CLAMP,
            )
          : 1,
        transform: [
          {
            scale: interpolate(
              scrollY.get() / itemHeight,
              [index - 0.5, index, index + 0.5],
              [0.92, 1, 0.92],
              Extrapolation.CLAMP,
            ),
          },
        ],
      };
    });

    const formattedTime = formatRelativeTime(item.last_modified_date);
    const posterAvatar = item.assignee_user?.photos[0]?.image_url[0] || '';
    const posterName = item.assignee_user?.username || '';
    const posterId = item.assignee_user?.id || '';

    // Get the main image or video thumbnail
    const mainImage = item.image_gallery_with_dims?.[0]?.url;
    const videoUrl = getVideoSrc(item);
    const thumbnail = item.verified_media_playback?.thumbnail || '';

    const handleProfilePress = () => {
      router.navigate({
        pathname: `/profile`,
        params: { userId: posterId },
      });
    };

    const handlePostPress = () => {
      router.navigate({
        pathname: '/verification/[verificationId]',
        params: { verificationId: item.id },
      });
    };

    // Content padding calculations for Locket-style cropped card
    const cardPadding = 16;
    const cardBorderRadius = 32;
    // Account for header height on first item when header exists
    const extraTopPadding = hasHeader ? headerHeight + 8 : 0;
    // Calculate media height based on the item height
    // Account for: top safe area, header, bottom actions, and bottom safe area (for home indicator)
    const actionsHeight = 80; // Space for bottom actions (like, share buttons)
    const verticalPadding = 24; // Top and bottom padding for the card
    const mediaHeight =
      itemHeight -
      insets.top -
      actionsHeight -
      extraTopPadding -
      verticalPadding -
      Math.max(insets.bottom, 16) -
      100; // Ensure minimum padding even without home indicator

    return (
      <Animated.View
        style={[
          styles.container,
          { width, height: itemHeight },
          animatedContainerStyle,
        ]}
      >
        <View
          style={[
            styles.cardContainer,
            { paddingTop: insets.top + 8 + extraTopPadding },
          ]}
        >
          {/* Media Content - Locket-style cropped card */}
          <Pressable
            onPress={handlePostPress}
            style={[
              styles.mediaCard,
              {
                marginHorizontal: cardPadding,
                borderRadius: cardBorderRadius,
                height: mediaHeight,
              },
            ]}
          >
            {/* Background Media */}
            {videoUrl && !item.is_live ? (
              <SimplifiedVideoPlayback
                src={videoUrl}
                shouldPlay={isVisible}
                isLive={item.is_live}
                loop={true}
                thumbnail={convertToCDNUrl(thumbnail || mainImage || '')}
              />
            ) : mainImage ? (
              <Image
                source={{ uri: convertToCDNUrl(mainImage) }}
                style={[styles.mediaImage, { borderRadius: cardBorderRadius }]}
                contentFit="cover"
                transition={300}
              />
            ) : (
              // Fallback for text-only posts
              <View
                style={[
                  styles.textOnlyCard,
                  {
                    borderRadius: cardBorderRadius,
                    backgroundColor: isDarkColorScheme
                      ? 'linear-gradient(135deg, #1a1a2e 0%, #16213e 100%)'
                      : '#f8f9fa',
                  },
                ]}
              >
                <LinearGradient
                  colors={
                    isDarkColorScheme
                      ? ['#1a1a2e', '#16213e', '#0f3460']
                      : ['#667eea', '#764ba2']
                  }
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={[
                    StyleSheet.absoluteFill,
                    { borderRadius: cardBorderRadius },
                  ]}
                />
                <Text style={styles.textOnlyContent} numberOfLines={8}>
                  {item.text_content || item.title}
                </Text>
              </View>
            )}

            {/* Gradient Overlay for text visibility */}
            {(mainImage || videoUrl) && (
              <>
                <LinearGradient
                  colors={['rgba(0,0,0,0.6)', 'transparent']}
                  style={[
                    styles.topGradient,
                    {
                      borderTopLeftRadius: cardBorderRadius,
                      borderTopRightRadius: cardBorderRadius,
                    },
                  ]}
                />
                <LinearGradient
                  colors={['transparent', 'rgba(0,0,0,0.7)']}
                  style={[
                    styles.bottomGradient,
                    {
                      borderBottomLeftRadius: cardBorderRadius,
                      borderBottomRightRadius: cardBorderRadius,
                    },
                  ]}
                />
              </>
            )}

            {/* Header with User Info - Positioned at top of card */}
            <View style={[styles.headerOverlay, { paddingTop: 16 }]}>
              <Pressable onPress={handleProfilePress} style={styles.userInfo}>
                <Avatar alt="Avatar" style={styles.avatar}>
                  <AvatarImage
                    source={{ uri: convertToCDNUrl(posterAvatar) }}
                    style={styles.avatarImage}
                  />
                </Avatar>
                <View style={styles.userTextContainer}>
                  <Text style={styles.userName} numberOfLines={1}>
                    {posterName}
                  </Text>
                  <Text style={styles.timeText}>{formattedTime}</Text>
                </View>
              </Pressable>

              {!isWeb && (
                <View style={styles.menuContainer}>
                  <MenuView
                    verificationId={item.id}
                    posterId={posterId}
                    isPublic={item.is_public}
                    feedId={item.feed_id}
                  />
                </View>
              )}
            </View>

            {/* Title/Caption at bottom of card */}
            {(item.title || item.text_content) && (mainImage || videoUrl) && (
              <View style={styles.captionOverlay}>
                {item.title && (
                  <Text style={styles.title} numberOfLines={2}>
                    {item.title}
                  </Text>
                )}
                {item.text_content && !item.title && (
                  <Text style={styles.caption} numberOfLines={3}>
                    {item.text_content}
                  </Text>
                )}
              </View>
            )}

            {/* Live Badge */}
            {item.is_live && (
              <View style={styles.liveBadge}>
                <View style={styles.liveDot} />
                <Text style={styles.liveText}>LIVE</Text>
              </View>
            )}
          </Pressable>
        </View>
      </Animated.View>
    );
  },
);

FullScreenFeedItem.displayName = 'FullScreenFeedItem';

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: 'black',
  },
  cardContainer: {
    flex: 1,
  },
  mediaCard: {
    overflow: 'hidden',
    position: 'relative',
    boxShadow: '0px 8px 32px rgba(0, 0, 0, 0.4)',
  },
  mediaWrapper: {
    flex: 1,
    overflow: 'hidden',
  },
  mediaImage: {
    flex: 1,
    width: '100%',
    height: '100%',
  },
  textOnlyCard: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32,
  },
  textOnlyContent: {
    fontSize: 24,
    fontWeight: '600',
    color: '#fff',
    textAlign: 'center',
    lineHeight: 34,
    textShadowColor: 'rgba(0, 0, 0, 0.3)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 4,
  },
  topGradient: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 120,
    zIndex: 1,
  },
  bottomGradient: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 180,
    zIndex: 1,
  },
  headerOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    zIndex: 10,
  },
  userInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 2,
    borderColor: 'rgba(255, 255, 255, 0.3)',
  },
  avatarImage: {
    width: '100%',
    height: '100%',
    borderRadius: 22,
  },
  userTextContainer: {
    marginLeft: 12,
    flex: 1,
  },
  userName: {
    fontSize: 16,
    fontWeight: '700',
    color: '#fff',
    textShadowColor: 'rgba(0, 0, 0, 0.5)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 3,
  },
  timeText: {
    fontSize: 13,
    color: 'rgba(255, 255, 255, 0.8)',
    marginTop: 2,
    textShadowColor: 'rgba(0, 0, 0, 0.5)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
  menuContainer: {
    marginLeft: 8,
  },
  captionOverlay: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    padding: 20,
    zIndex: 10,
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
    color: '#fff',
    lineHeight: 26,
    textShadowColor: 'rgba(0, 0, 0, 0.6)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 4,
  },
  caption: {
    fontSize: 16,
    fontWeight: '500',
    color: 'rgba(255, 255, 255, 0.95)',
    lineHeight: 22,
    textShadowColor: 'rgba(0, 0, 0, 0.5)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 3,
  },
  liveBadge: {
    position: 'absolute',
    top: 16,
    right: 16,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FF3B30',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 6,
    zIndex: 20,
  },
  liveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#fff',
    marginRight: 6,
  },
  liveText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#fff',
    letterSpacing: 0.5,
  },
  actionsContainer: {
    paddingHorizontal: 32,
    paddingTop: 12,
    paddingBottom: 12,
  },
  actionsRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 40,
  },
});

export default FullScreenFeedItem;
