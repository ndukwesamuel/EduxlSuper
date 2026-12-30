// ─── Web/desktop stand-in for @notifee/react-native ───────────────
// Shows notifications through the browser Notification API, which Electron
// turns into real OS notifications (macOS Notification Center, Windows
// Action Center). Timestamp triggers (to-do reminders) run as timers, so
// they only fire while the desktop app is open.

type Listener = (event: { type: number; detail: { notification?: any; pressAction?: any } }) => void;

export const EventType = {
  UNKNOWN: -1,
  DISMISSED: 0,
  PRESS: 1,
  ACTION_PRESS: 2,
  DELIVERED: 3,
} as const;

export const AndroidImportance = { DEFAULT: 3, HIGH: 4, LOW: 2, MIN: 1, NONE: 0 } as const;
export const TriggerType = { TIMESTAMP: 0, INTERVAL: 1 } as const;

const timers = new Map<string, ReturnType<typeof setTimeout>>();
const foregroundListeners = new Set<Listener>();

const canNotify = () => typeof window !== 'undefined' && 'Notification' in window;

async function ensurePermission(): Promise<boolean> {
  if (!canNotify()) return false;
  if (Notification.permission === 'granted') return true;
  if (Notification.permission === 'denied') return false;
  return (await Notification.requestPermission()) === 'granted';
}

async function displayNotification(notification: any): Promise<string> {
  const id = notification?.id ?? String(Date.now());
  if (!(await ensurePermission())) return id;

  const shown = new Notification(notification?.title ?? 'EduXL', {
    body: notification?.body ?? '',
    tag: id,
    data: notification?.data,
  });
  const payload = { ...notification, id };
  foregroundListeners.forEach((l) => l({ type: EventType.DELIVERED, detail: { notification: payload } }));
  shown.onclick = () => {
    window.focus();
    foregroundListeners.forEach((l) =>
      l({ type: EventType.PRESS, detail: { notification: payload, pressAction: { id: 'default' } } }),
    );
  };
  shown.onclose = () => {
    foregroundListeners.forEach((l) => l({ type: EventType.DISMISSED, detail: { notification: payload } }));
  };
  return id;
}

async function createTriggerNotification(notification: any, trigger: { timestamp?: number }): Promise<string> {
  const id = notification?.id ?? String(Date.now());
  const delay = (trigger?.timestamp ?? Date.now()) - Date.now();
  if (delay < 0) return id;

  clearTimeout(timers.get(id));
  timers.set(
    id,
    setTimeout(() => {
      timers.delete(id);
      displayNotification({ ...notification, id });
    }, delay),
  );
  return id;
}

async function cancelNotification(id: string) {
  clearTimeout(timers.get(id));
  timers.delete(id);
}

const notifee = {
  createChannel: async (channel: { id: string }) => channel.id,
  displayNotification,
  createTriggerNotification,
  cancelNotification,
  cancelTriggerNotification: cancelNotification,
  cancelAllNotifications: async () => {
    timers.forEach(clearTimeout);
    timers.clear();
  },
  requestPermission: async () => ({ authorizationStatus: (await ensurePermission()) ? 1 : 0 }),
  onForegroundEvent: (listener: Listener) => {
    foregroundListeners.add(listener);
    return () => {
      foregroundListeners.delete(listener);
    };
  },
  onBackgroundEvent: (_listener: Listener) => {},
};

export default notifee;
