// Shared ref to the app's NavigationContainer, so code outside a screen
// (e.g. the desktop sidebar's back shortcut) can navigate.
import { createNavigationContainerRef } from '@react-navigation/native';

export const navigationRef = createNavigationContainerRef<any>();
