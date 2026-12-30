// ─── Web/desktop stand-in for @react-native-firebase/messaging ─────
// FCM push is phone-only. On desktop every call is a harmless no-op, so
// App.tsx / index.ts / utils/fcm.ts run unchanged. fcm.ts never asks for
// a token here because its permission check only covers ios/android.

const noopUnsubscribe = () => {};

const messagingInstance = {
  getToken: async () => null,
  requestPermission: async () => AuthorizationStatus.DENIED,
  registerDeviceForRemoteMessages: async () => {},
  onMessage: (_listener: (msg: any) => void) => noopUnsubscribe,
  onNotificationOpenedApp: (_listener: (msg: any) => void) => noopUnsubscribe,
  getInitialNotification: async () => null,
  setBackgroundMessageHandler: (_handler: (msg: any) => Promise<void>) => {},
};

export const AuthorizationStatus = {
  NOT_DETERMINED: -1,
  DENIED: 0,
  AUTHORIZED: 1,
  PROVISIONAL: 2,
} as const;

export const getMessaging = () => messagingInstance;

export default function messaging() {
  return messagingInstance;
}
