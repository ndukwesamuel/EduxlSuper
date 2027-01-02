import { toastError } from "./src/utils/toastError";
import { registerRootComponent } from "expo";
import * as messagingPkg from "@react-native-firebase/messaging";
import notifee, { EventType } from "@notifee/react-native";
import App from "./App";
import { displayIncomingNotification } from "./src/utils/notifee";

// Helper function to safely retrieve messaging instance in v26+
const getFcm = () => {
  const messagingModule = (messagingPkg as any).default || messagingPkg;
  if (typeof messagingModule === "function") {
    return messagingModule();
  }
  return messagingPkg.getMessaging();
};

// Register Notifee background event listener
notifee.onBackgroundEvent(async ({ type, detail }) => {
  const { notification, pressAction } = detail;
  if (type === EventType.PRESS) {
  }
});

// Register Firebase background message handler
try {
  getFcm().setBackgroundMessageHandler(async (remoteMessage: any) => {
    await displayIncomingNotification(remoteMessage);
  });
} catch (e) {
  toastError("Failed to set background message handler", e);
}

registerRootComponent(App);
