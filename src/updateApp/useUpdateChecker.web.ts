// src/updateApp/useUpdateChecker.web.ts
// The backend's /updateapp version tracks the phone store releases and the
// update modal links to the App Store / Play Store, so it doesn't apply to
// the desktop build. Desktop updates ship as a new installer for now.
import Constants from "expo-constants";

export function useUpdateChecker() {
  return {
    visible: false,
    force: false,
    message: undefined as string | undefined,
    latestVersion: undefined as string | undefined,
    currentVersion: Constants.expoConfig?.version,
    dismiss: () => {},
  };
}
