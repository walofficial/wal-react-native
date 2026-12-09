import { BlurView } from 'expo-blur';
import React from 'react';
import { Platform, ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

interface StatusBarBlurBackgroundProps {
  style?: ViewStyle;
  intensity?: number;
  tint?: 'light' | 'dark' | 'default';
}

const StatusBarBlurBackgroundImpl = ({
  style,
  intensity = 25,
  tint = 'light',
  ...props
}: StatusBarBlurBackgroundProps): React.ReactElement | null => {
  const insets = useSafeAreaInsets();

  if (Platform.OS !== 'ios') return null;

  return (
    <BlurView
      style={[
        {
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          height: insets.top,
        },
        style,
      ]}
      intensity={intensity}
      tint={tint}
      {...props}
    />
  );
};

export const StatusBarBlurBackground = React.memo(StatusBarBlurBackgroundImpl);
