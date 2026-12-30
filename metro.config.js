// Learn more https://docs.expo.io/guides/customizing-metro
const path = require('path');
const { getDefaultConfig } = require('expo/metro-config');

/** @type {import('expo/metro-config').MetroConfig} */
const config = getDefaultConfig(__dirname);

// ── Desktop (web/Electron) build ──────────────────────────────────
// These native-only packages have no web implementation. On web we swap
// them for small stand-ins in src/platform/web. iOS/Android are untouched.
const WEB_SHIMS = {
  '@react-native-firebase/messaging': 'src/platform/web/firebaseMessaging.ts',
  '@notifee/react-native': 'src/platform/web/notifee.ts',
  'expo-document-picker': 'src/platform/web/documentPicker.ts',
};

const defaultResolveRequest = config.resolver.resolveRequest;
config.resolver.resolveRequest = (context, moduleName, platform) => {
  if (platform === 'web' && WEB_SHIMS[moduleName]) {
    return { type: 'sourceFile', filePath: path.resolve(__dirname, WEB_SHIMS[moduleName]) };
  }
  return defaultResolveRequest
    ? defaultResolveRequest(context, moduleName, platform)
    : context.resolveRequest(context, moduleName, platform);
};

// Keep Metro out of the Electron shell's own deps and build output.
config.resolver.blockList = [
  /\/desktop\/(node_modules|web|release)\/.*/,
];

module.exports = config;
