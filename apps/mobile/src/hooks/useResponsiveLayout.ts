import { Platform, useWindowDimensions } from 'react-native';

export const DESKTOP_WEB_BREAKPOINT = 960;

export function useResponsiveLayout() {
  const { width, height } = useWindowDimensions();
  const isDesktopWeb = Platform.OS === 'web' && width >= DESKTOP_WEB_BREAKPOINT;
  return { width, height, isDesktopWeb };
}
