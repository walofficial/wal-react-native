import React from 'react';
import { Link, Redirect, Stack, usePathname, useRouter } from 'expo-router';
import ProfileHeader from '@/components/ProfileHeader';
import { TaskTitle } from '@/components/CustomTitle';
import { ScrollReanimatedValueProvider } from '@/components/context/ScrollReanimatedValue';
import {
  View,
  Text,
  Platform,
  ActivityIndicator,
  StyleSheet,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import ChatTopbar from '@/components/Chat/chat-topbar';
import { isIOS, isWeb } from '@/lib/platform';
import SimpleGoBackHeader from '@/components/SimpleGoBackHeader';
import SimpleGoBackHeaderPost from '@/components/SimpleGoBackHeaderPost';
import { ProfilePageUsername } from '@/components/ProfilePageUsername';
import { t } from '@/lib/i18n';
import useGoLive from '@/hooks/useGoLive';
import useFeeds from '@/hooks/useFeeds';
import useLocationsInfo from '@/hooks/useLocationsInfo';
import { useTheme } from '@/lib/theme';
import useTranslation from '@/hooks/useTranslation';
import { useUserFeedIds } from '@/hooks/useUserFeedIds';
import { FontSizes } from '@/lib/theme';

export default function Layout({ segment }: { segment: string }) {
  const insets = useSafeAreaInsets();
  const { t } = useTranslation();
  const { categoryId } = useUserFeedIds();
  const {
    data: data,
    isFetching,
    location,
    errorMsg,
  } = useLocationsInfo(categoryId);
  const { headerHeight } = useFeeds();
  const theme = useTheme();
  const pathname = usePathname();

  if (pathname === '(home)' && isFetching && pathname === '/') {
    return (
      <View
        style={[
          styles.container,
          {
            paddingTop: headerHeight + insets.top,
            paddingBottom: insets.bottom,
            backgroundColor: theme.colors.background,
          },
        ]}
      >
        {isFetching ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color={theme.colors.text} />
            <Text style={[styles.loadingText, { color: theme.colors.text }]}>
              {t('common.checking_location')}...
            </Text>
          </View>
        ) : errorMsg ? (
          <View style={styles.statusContainer}>
            <Text style={[styles.errorText, { color: theme.colors.text }]}>
              {t('common.location_check_failed_gps_description')}
            </Text>
          </View>
        ) : !data?.feeds_at_location?.length && !data?.nearest_feeds?.length ? (
          <View style={styles.statusContainer}>
            <Text style={[styles.emptyText, { color: theme.colors.text }]}>
              {t('common.no_locations_found_description')}
            </Text>
          </View>
        ) : null}
      </View>
    );
  }
  if (pathname === '(home)' && !isFetching) {
    if (!data?.feeds_at_location[0].id) {
      return null;
    }
    console.log('data?.feeds_at_location[0].id', data?.feeds_at_location[0].id);
    return (
      <Redirect href={`/(tabs)/(home)/${data?.feeds_at_location[0].id}`} />
    );
  }
  return (
    <View style={{ paddingTop: insets.top, flex: 1 }}>
      <ScrollReanimatedValueProvider>
        <Stack
          screenOptions={{
            headerBackVisible: true,
            headerBackTitle: isWeb ? 'უკან' : undefined,
          }}
        >
          <Stack.Screen
            name="index"
            options={{
              title: '',
              headerTransparent: !isWeb,
              header: () => (
                <ProfileHeader
                  isAnimated
                  customTitleComponent={<TaskTitle />}
                  showSearch={true}
                  showTabs={true}
                />
              ),
            }}
          />
          <Stack.Screen
            name="create-post"
            options={{
              presentation: isIOS ? 'modal' : 'card',
              animation: isIOS ? 'slide_from_bottom' : 'fade_from_bottom',
              animationDuration: 200,
              header: () => null,
              headerShown: false,
            }}
          />
          <Stack.Screen
            name="create-post-shareintent"
            options={{
              header: () => null,
              headerShown: false,
            }}
          />
          <Stack.Screen
            name="profile-picture"
            options={{
              headerTransparent: true,
              header: () => <SimpleGoBackHeader title="ფოტო" />,
            }}
          />

          <Stack.Screen
            name="chatrooms/index"
            options={{
              header: () => <SimpleGoBackHeader title="ჩათი" />,
            }}
          />

          <Stack.Screen
            name="chatrooms/[roomId]/index"
            options={{
              headerTransparent: true,
              header: () => <ChatTopbar />,
            }}
          />
          <Stack.Screen
            name="[feedId]/index"
            options={{
              headerTransparent: !isWeb,
              animation: 'fade',
              header: () => (
                <ProfileHeader
                  customTitleComponent={<TaskTitle />}
                  showLocationTabs={true}
                  showTabs={true}
                />
              ),
            }}
          />

          <Stack.Screen
            name="profile"
            options={{
              headerTransparent: true,
              header: () => <ProfilePageUsername />,
            }}
          />

          <Stack.Screen
            name="verification/[verificationId]"
            options={({ route }) => {
              const params = route.params as { verificationId?: string };
              const verificationId = params?.verificationId;
              return {
                title: '',
                headerTransparent: true,
                header: () => {
                  return (
                    <SimpleGoBackHeaderPost
                      verificationId={verificationId || ''}
                    />
                  );
                },
              };
            }}
          />

          <Stack.Screen
            name="fact-checks"
            options={{
              headerTransparent: true,
              header: () => (
                <SimpleGoBackHeader title={t('common.how_it_works')} />
              ),
            }}
          />
        </Stack>
      </ScrollReanimatedValueProvider>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 24,
  },
  loadingContainer: {
    alignItems: 'center',
    gap: 20,
  },
  statusContainer: {
    alignItems: 'center',
    maxWidth: 280,
  },
  loadingText: {
    fontSize: FontSizes.medium,
    textAlign: 'center',
    fontWeight: '500',
  },
  errorText: {
    fontSize: FontSizes.medium,
    textAlign: 'center',
    lineHeight: 22,
    fontWeight: '400',
  },
  emptyText: {
    fontSize: FontSizes.medium,
    textAlign: 'center',
    fontWeight: '400',
  },
});
