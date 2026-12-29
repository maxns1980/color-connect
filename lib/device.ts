import { GridSizeOption } from '../types';

export type DeviceType = 'desktop' | 'mobile';

export interface DeviceSignals {
  userAgent?: string;
  userAgentDataMobile?: boolean | null;
  maxTouchPoints?: number;
  hasCoarsePointer?: boolean;
  hasHover?: boolean;
  screenWidth?: number;
  screenHeight?: number;
}

const MOBILE_PHONE_UA_REGEX =
  /android.*mobile|iphone|ipod|blackberry|bb10|iemobile|opera mini|opera mobi|windows phone|webos|palm|symbian|fennec|kindle|silk|mobile/i;

export const MOBILE_VIEWPORT_BREAKPOINT_PX = 768;
export const MOBILE_LANDSCAPE_MAX_SHORT_SIDE_PX = 600;

export function detectDeviceType(signals: DeviceSignals): DeviceType {
  if (signals.userAgentDataMobile === true) {
    return 'mobile';
  }

  const ua = signals.userAgent ?? '';
  if (ua && MOBILE_PHONE_UA_REGEX.test(ua)) {
    return 'mobile';
  }

  const width = signals.screenWidth;
  const height = signals.screenHeight;
  const hasValidWidth = typeof width === 'number' && Number.isFinite(width) && width > 0;
  const hasValidHeight = typeof height === 'number' && Number.isFinite(height) && height > 0;

  if (hasValidWidth && width < MOBILE_VIEWPORT_BREAKPOINT_PX) {
    return 'mobile';
  }

  if (hasValidWidth && hasValidHeight) {
    const shortSide = Math.min(width, height);
    const isTouchOnly = signals.hasCoarsePointer === true && signals.hasHover === false;
    if (shortSide < MOBILE_LANDSCAPE_MAX_SHORT_SIDE_PX && isTouchOnly) {
      return 'mobile';
    }
  }

  return 'desktop';
}

export function getDefaultGridSizeForDevice(device: DeviceType): GridSizeOption {
  return device === 'mobile' ? 'smartphone' : 'xlarge';
}

export function readBrowserDeviceSignals(): DeviceSignals {
  if (typeof window === 'undefined') {
    return {};
  }

  const nav = window.navigator as Navigator & {
    userAgentData?: { mobile?: boolean };
  };

  const matchMedia = typeof window.matchMedia === 'function' ? window.matchMedia.bind(window) : null;

  return {
    userAgent: nav.userAgent,
    userAgentDataMobile:
      typeof nav.userAgentData?.mobile === 'boolean' ? nav.userAgentData.mobile : null,
    maxTouchPoints: typeof nav.maxTouchPoints === 'number' ? nav.maxTouchPoints : 0,
    hasCoarsePointer: matchMedia ? matchMedia('(pointer: coarse)').matches : undefined,
    hasHover: matchMedia ? matchMedia('(hover: hover)').matches : undefined,
    screenWidth: window.innerWidth,
    screenHeight: window.innerHeight,
  };
}

export function detectDefaultGridSize(): GridSizeOption {
  return getDefaultGridSizeForDevice(detectDeviceType(readBrowserDeviceSignals()));
}

export function computeGameAreaScale(params: {
  viewportWidth: number;
  viewportHeight: number;
  targetWidth: number;
  targetHeight: number;
  horizontalPadding?: number;
  verticalChromeHeight?: number;
}): number {
  const {
    viewportWidth,
    viewportHeight,
    targetWidth,
    targetHeight,
    horizontalPadding = 16,
    verticalChromeHeight = 220,
  } = params;

  if (targetWidth <= 0 || targetHeight <= 0) {
    return 1;
  }

  const availableWidth = Math.max(1, viewportWidth - horizontalPadding);
  const availableHeight = Math.max(1, viewportHeight - verticalChromeHeight);
  const widthScale = availableWidth / targetWidth;
  const heightScale = availableHeight / targetHeight;

  return Math.max(0.35, Math.min(1, widthScale, heightScale));
}
