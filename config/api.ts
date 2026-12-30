// Single source of truth for the backend host. Every other API/base URL
// in the app (config/client.ts, useUpdateChecker.ts, etc.) derives from this.
// Set EXPO_PUBLIC_API_URL to point a build at a local or staging server.
export const ROOT_URL = process.env.EXPO_PUBLIC_API_URL || "https://prod-main-eduxl2-2-98ef18-00rrcm9q11h.compute.instacloud-edge.com";

export const API_CONFIG = {
  BASE_URL: `${ROOT_URL}/api/users/`,
  TIMEOUT: 30000,
  ENV: "UAT",
};
