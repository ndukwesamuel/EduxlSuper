// ─── Alert.alert queue for web/desktop ────────────────────────────
// react-native-web ships Alert.alert as an empty function, so every confirm
// ("Delete this video?") would silently do nothing. polyfills.web.ts points
// Alert.alert here and DesktopAlertHost renders the queue as a dialog.
import type { AlertButton, AlertOptions } from 'react-native';

export type AlertRequest = {
  id: number;
  title: string;
  message?: string;
  buttons: AlertButton[];
  options?: AlertOptions;
};

type Listener = (queue: AlertRequest[]) => void;

let nextId = 1;
let queue: AlertRequest[] = [];
const listeners = new Set<Listener>();

const emit = () => listeners.forEach((l) => l(queue));

export function showAlert(title: string, message?: string, buttons?: AlertButton[], options?: AlertOptions) {
  queue = [
    ...queue,
    {
      id: nextId++,
      title,
      message,
      buttons: buttons && buttons.length > 0 ? buttons : [{ text: 'OK' }],
      options,
    },
  ];
  emit();
}

/** Close the front alert, then run the pressed button's handler (if any). */
export function resolveAlert(id: number, button?: AlertButton) {
  const req = queue.find((a) => a.id === id);
  queue = queue.filter((a) => a.id !== id);
  emit();
  if (button) button.onPress?.();
  else req?.options?.onDismiss?.();
}

export function subscribeAlerts(listener: Listener) {
  listeners.add(listener);
  listener(queue);
  return () => {
    listeners.delete(listener);
  };
}
