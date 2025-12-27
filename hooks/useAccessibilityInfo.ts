import { useEffect, useState } from 'react';
import { AccessibilityInfo } from 'react-native';

export function useAccessibilityInfo() {
  const [reduceTransparencyEnabled, setReduceTransparencyEnabled] =
    useState(false);
  const [reduceMotionEnabled, setReduceMotionEnabled] = useState(false);

  useEffect(() => {
    const checkAccessibility = async () => {
      const [transparency, motion] = await Promise.all([
        AccessibilityInfo.isReduceTransparencyEnabled(),
        AccessibilityInfo.isReduceMotionEnabled(),
      ]);
      setReduceTransparencyEnabled(transparency);
      setReduceMotionEnabled(motion);
    };

    checkAccessibility();

    const transparencySubscription = AccessibilityInfo.addEventListener(
      'reduceTransparencyChanged',
      setReduceTransparencyEnabled
    );
    const motionSubscription = AccessibilityInfo.addEventListener(
      'reduceMotionChanged',
      setReduceMotionEnabled
    );

    return () => {
      transparencySubscription.remove();
      motionSubscription.remove();
    };
  }, []);

  return {
    reduceTransparencyEnabled,
    reduceMotionEnabled,
  };
}

