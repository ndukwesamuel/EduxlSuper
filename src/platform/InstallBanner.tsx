// ─── InstallBanner (web only) ─────────────────────────────────────
// Slim "add to home screen" bar for phone browsers. Rendered only from
// DesktopShell.web.tsx, so it never ships in the iOS/Android apps.
import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Colors, FontSize, FontWeight, Radius, Spacing } from '../theme';

const DISMISS_KEY = 'eduxl_install_dismissed_at';
const DISMISS_MS = 14 * 24 * 60 * 60 * 1000;

const isInstalled = () =>
  window.matchMedia('(display-mode: standalone)').matches || (navigator as any).standalone === true;
const isIos = () => /iphone|ipad|ipod/i.test(navigator.userAgent);

function recentlyDismissed() {
  try {
    return Date.now() - Number(localStorage.getItem(DISMISS_KEY) ?? 0) < DISMISS_MS;
  } catch {
    return false;
  }
}

export default function InstallBanner() {
  const [canPrompt, setCanPrompt] = useState(() => Boolean((window as any).__eduxlInstallPrompt));
  const [hidden, setHidden] = useState(() => isInstalled() || recentlyDismissed());

  useEffect(() => {
    const ready = () => setCanPrompt(true);
    const installed = () => setHidden(true);
    window.addEventListener('eduxl-install-ready', ready);
    window.addEventListener('appinstalled', installed);
    return () => {
      window.removeEventListener('eduxl-install-ready', ready);
      window.removeEventListener('appinstalled', installed);
    };
  }, []);

  // iOS has no install prompt, so we can only show the steps.
  if (hidden || (!canPrompt && !isIos())) return null;

  const dismiss = () => {
    try { localStorage.setItem(DISMISS_KEY, String(Date.now())); } catch { /* private mode */ }
    setHidden(true);
  };
  const install = async () => {
    const prompt = (window as any).__eduxlInstallPrompt;
    if (!prompt) return;
    (window as any).__eduxlInstallPrompt = null; // a prompt can only be used once
    prompt.prompt();
    await prompt.userChoice;
    dismiss();
  };

  return (
    <View style={styles.bar}>
      <Text style={styles.text}>
        {canPrompt
          ? 'Add EduXL to your home screen. It opens faster and uses less data.'
          : 'To install: tap Share, then "Add to Home Screen".'}
      </Text>
      {canPrompt && (
        <TouchableOpacity style={styles.button} onPress={install} accessibilityRole="button">
          <Text style={styles.buttonText}>Install</Text>
        </TouchableOpacity>
      )}
      <TouchableOpacity onPress={dismiss} hitSlop={12} accessibilityRole="button" accessibilityLabel="Dismiss">
        <Text style={styles.close}>✕</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row', alignItems: 'center', gap: Spacing.md,
    paddingHorizontal: Spacing.lg, paddingVertical: Spacing.sm,
    backgroundColor: Colors.brandDark,
  },
  text: { flex: 1, color: Colors.textInverse, fontSize: FontSize.bodySmall },
  button: { backgroundColor: Colors.textInverse, borderRadius: Radius.md, paddingHorizontal: Spacing.md, paddingVertical: Spacing.sm },
  buttonText: { color: Colors.brandDark, fontWeight: FontWeight.bold, fontSize: FontSize.bodySmall },
  close: { color: Colors.textInverse, fontSize: FontSize.body, paddingHorizontal: Spacing.xs },
});
