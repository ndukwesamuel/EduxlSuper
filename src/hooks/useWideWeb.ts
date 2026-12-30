import { Platform, useWindowDimensions } from 'react-native';

/** True on desktop-sized web windows (sidebar layout). Phones, native or PWA, use the tab bar. */
export function useWideWeb(): boolean {
  const { width } = useWindowDimensions();
  return Platform.OS === 'web' && width >= 900;
}
