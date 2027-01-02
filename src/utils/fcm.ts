import { toastError } from "./toastError";
import { PermissionsAndroid, Platform } from "react-native";
import * as messagingPkg from "@react-native-firebase/messaging";
import { registerNotificationToken } from "../../config/client";
import { store } from "../store/store";

export const getFcm = () => {
  const messagingModule = (messagingPkg as any).default || messagingPkg;
  if (typeof messagingModule === "function") {
    return messagingModule();
  }
  return messagingPkg.getMessaging();
};

export const requestUserPermissionAndGetToken = async () => {
  try {
    let hasPermission = false;

    if (Platform.OS === 'android') {
      if (Platform.Version >= 33) {
        const status = await PermissionsAndroid.request(
          PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS
        );
        hasPermission = status === PermissionsAndroid.RESULTS.GRANTED;
      } else {
        hasPermission = true;
      }
    } else if (Platform.OS === 'ios') {
      await getFcm().registerDeviceForRemoteMessages();
      const authStatus = await getFcm().requestPermission();
      hasPermission =
        authStatus === messagingPkg.AuthorizationStatus.AUTHORIZED ||
        authStatus === messagingPkg.AuthorizationStatus.PROVISIONAL;
    }

    if (hasPermission) {
      const fetchedToken = await getFcm().getToken();

      // If user is logged in, register token with backend
      const authToken = store.getState().auth?.token;
      if (authToken && fetchedToken) {
        registerNotificationToken(fetchedToken)
          .then(() => {})
          .catch((e) => toastError("Backend token registration error", e));
      }

      return fetchedToken;
    } else {
      toastError("Notification permission was not granted.");
      return null;
    }
  } catch (error: any) {
    toastError('Error requesting FCM permission/token', error);
    return null;
  }
};

export const registerFcmTokenToBackend = async (customToken?: string) => {
  try {
    const token = customToken || (await getFcm().getToken());

    if (token) {
      const res = await registerNotificationToken(token);
      return res;
    }
  } catch (error: any) {
    toastError("Failed to register token to backend", error);
  }
};
