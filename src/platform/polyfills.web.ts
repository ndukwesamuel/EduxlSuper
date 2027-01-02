// ─── Web/desktop runtime patches ──────────────────────────────────
// Imported first thing in App.tsx. polyfills.ts (the native twin) is empty,
// so none of this runs on iOS/Android.
import { toastError } from "../utils/toastError";
import { Alert } from 'react-native';
import { showAlert } from './web/alerts';
import { getPickedFile } from './web/documentPicker';

// 1. Alert.alert → in-app dialog (rendered by DesktopAlertHost).
Alert.alert = showAlert;

// 2. FormData: screens append files in the React Native shape
//    { uri, name, type }. Browsers would send that as "[object Object]",
//    so swap it for the real File the picker handed out.
const originalAppend = FormData.prototype.append;

function dataUrlToBlob(dataUrl: string, fallbackType?: string): Blob {
  const [header, base64] = dataUrl.split(',');
  const mime = header.match(/data:([^;]+)/)?.[1] ?? fallbackType ?? 'application/octet-stream';
  const bytes = atob(base64);
  const buffer = new Uint8Array(bytes.length);
  for (let i = 0; i < bytes.length; i++) buffer[i] = bytes.charCodeAt(i);
  return new Blob([buffer], { type: mime });
}

FormData.prototype.append = function (this: FormData, name: string, value: any, filename?: string) {
  if (value && typeof value === 'object' && !(value instanceof Blob) && typeof value.uri === 'string') {
    const name_ = value.name ?? filename ?? 'upload';
    const file = getPickedFile(value.uri);
    if (file) return originalAppend.call(this, name, file, name_);
    if (value.uri.startsWith('data:')) {
      return originalAppend.call(this, name, dataUrlToBlob(value.uri, value.type), name_);
    }
    toastError(`[desktop] FormData: no file found for uri ${value.uri}`);
  }
  return filename === undefined
    ? originalAppend.call(this, name, value)
    : originalAppend.call(this, name, value, filename);
} as typeof FormData.prototype.append;
