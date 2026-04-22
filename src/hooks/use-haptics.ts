/**
 * use-haptics — A web stub for haptic feedback.
 * On mobile devices, haptics is a native capability. On the web we use
 * the Vibration API as a best-effort fallback.
 */

export type HapticStyle = 'light' | 'medium' | 'heavy' | 'success' | 'warning' | 'error';

const HAPTIC_PATTERNS: Record<HapticStyle, number | number[]> = {
  light: 10,
  medium: 30,
  heavy: 60,
  success: [20, 40, 20],
  warning: [30, 30, 60],
  error: [60, 30, 60, 30, 60],
};

export function useHaptics() {
  const trigger = (style: HapticStyle = 'light') => {
    if (typeof window !== 'undefined' && 'vibrate' in navigator) {
      const pattern = HAPTIC_PATTERNS[style];
      navigator.vibrate(pattern);
    }
  };

  return { trigger };
}
