import React, { useEffect } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useShareIntentContext } from 'expo-share-intent';
import { useSession } from '@/components/AuthLayer';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useDefaultCountry } from '@/hooks/useDefaultCountry';
import { useToast } from '@/components/ToastUsage';

export default function ShareIntent() {
  const insets = useSafeAreaInsets();
  const { session, isLoading } = useSession();
  const { newsFeedId } = useDefaultCountry();
  const { shareIntent } = useShareIntentContext();
  const sharedContent = shareIntent?.text;
  const sharedFiles = shareIntent?.files;
  const router = useRouter();
  const { error } = useToast();

  useEffect(() => {
    if (shareIntent && !session) {
      error({ title: 'გთხოვთ შეხვიდეთ სისტემაში გასაგრძელებლად' });
    } else if (shareIntent && session && newsFeedId) {
      const hasContent =
        sharedContent || (sharedFiles && sharedFiles.length > 0);
      if (hasContent) {
        const imageFiles =
          sharedFiles?.filter(
            (file) =>
              file.mimeType?.startsWith('image/') ||
              file.fileName?.match(/\.(jpg|jpeg|png|gif|webp)$/i),
          ) || [];

        const convertedImages = imageFiles.map((file) => ({
          uri: file.path,
          width: file.width || 0,
          height: file.height || 0,
          fileSize: file.size,
          type: 'image' as const,
          fileName: file.fileName || `shared_image.jpg`,
          mimeType: file.mimeType || 'image/jpeg',
          exif: null,
          assetId: null,
          base64: null,
          duration: null,
        }));

        const encodedImages =
          convertedImages.length > 0
            ? encodeURIComponent(JSON.stringify(convertedImages))
            : '';

        const params: any = {
          feedId: newsFeedId,
          disableRoomCreation: 'true',
        };

        if (sharedContent) {
          params.sharedContent = sharedContent;
        }

        if (encodedImages) {
          params.sharedImages = encodedImages;
        }

        router.dismissAll();

        router.navigate({
          pathname: `/(tabs)/(news)/create-post`,
          params,
        });
      }
    }
  }, [shareIntent, session, sharedContent, sharedFiles, newsFeedId]);

  if (isLoading) {
    return (
      <View style={[styles.container, { paddingTop: insets.top }]}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  return null;
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
