import { Platform } from 'react-native';

/**
 * Design canvas — phone app only.
 * Android reference: 360 × 800 dp
 * iOS reference: 375–393 pt wide (we target 390)
 */
export const PHONE = {
  width: 360,
  height: 800,
  iosWidth: 390,
  iosHeight: 844,
  maxWidth: 393,
  minWidth: 360,
} as const;

/** Horizontal page padding for a 360-wide phone */
export const PAGE_PAD = 16;

/** Space reserved for floating Nemo dock */
export const TAB_DOCK = 88;

export function phoneFrameSize(windowWidth: number, windowHeight: number) {
  // Prefer Android 360×800; scale down only if the host window is smaller
  const targetW = Platform.OS === 'ios' ? PHONE.iosWidth : PHONE.width;
  const targetH = Platform.OS === 'ios' ? PHONE.iosHeight : PHONE.height;

  const maxW = Math.min(targetW, windowWidth - 24);
  const maxH = Math.min(targetH, windowHeight - 24);
  // Keep portrait phone ratio ~9:20
  const ratio = targetH / targetW;
  let width = maxW;
  let height = width * ratio;
  if (height > maxH) {
    height = maxH;
    width = height / ratio;
  }
  return {
    width: Math.round(Math.min(Math.max(width, Math.min(PHONE.minWidth, windowWidth)), PHONE.maxWidth)),
    height: Math.round(height),
  };
}
