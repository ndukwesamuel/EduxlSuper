// ─── DesktopAlertHost (web/desktop) ───────────────────────────────
// Renders Alert.alert calls as an in-app dialog. Esc picks the cancel
// button (or dismisses), Enter picks the main action.
import React, { useEffect, useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import type { AlertButton } from 'react-native';
import { AlertRequest, resolveAlert, subscribeAlerts } from './web/alerts';
import { Colors, FontSize, FontWeight, Radius, Shadows, Spacing } from '../theme';

function primaryButton(buttons: AlertButton[]) {
  return [...buttons].reverse().find((b) => b.style !== 'cancel') ?? buttons[buttons.length - 1];
}

export default function DesktopAlertHost() {
  const [queue, setQueue] = useState<AlertRequest[]>([]);
  useEffect(() => subscribeAlerts(setQueue), []);

  const current = queue[0];

  useEffect(() => {
    if (!current) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        const cancel = current.buttons.find((b) => b.style === 'cancel');
        if (cancel || current.options?.cancelable !== false) resolveAlert(current.id, cancel);
      } else if (e.key === 'Enter') {
        e.preventDefault();
        resolveAlert(current.id, primaryButton(current.buttons));
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [current]);

  if (!current) return null;
  const main = primaryButton(current.buttons);

  return (
    <Modal transparent visible animationType="fade">
      <Pressable
        style={styles.backdrop}
        onPress={() => {
          if (current.options?.cancelable) resolveAlert(current.id);
        }}
      >
        <Pressable style={styles.card} onPress={() => {}}>
          <Text style={styles.title}>{current.title}</Text>
          {!!current.message && <Text style={styles.message}>{current.message}</Text>}
          <View style={styles.buttons}>
            {current.buttons.map((b, i) => {
              const isMain = b === main;
              const destructive = b.style === 'destructive';
              return (
                <Pressable
                  key={`${b.text}-${i}`}
                  onPress={() => resolveAlert(current.id, b)}
                  style={({ hovered }: any) => [
                    styles.btn,
                    isMain ? (destructive ? styles.btnDanger : styles.btnMain) : styles.btnGhost,
                    hovered && { opacity: 0.85 },
                  ]}
                >
                  <Text
                    style={[
                      styles.btnText,
                      isMain ? styles.btnTextMain : destructive ? styles.btnTextDanger : styles.btnTextGhost,
                    ]}
                  >
                    {b.text ?? 'OK'}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: Colors.overlay,
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing['2xl'],
  },
  card: {
    width: '100%',
    maxWidth: 420,
    backgroundColor: Colors.surface,
    borderRadius: Radius.xl,
    padding: Spacing['2xl'],
    ...Shadows.lg,
  },
  title: {
    fontSize: FontSize.heading3,
    fontWeight: FontWeight.bold,
    color: Colors.textPrimary,
  },
  message: {
    marginTop: Spacing.sm,
    fontSize: FontSize.body,
    lineHeight: 22,
    color: Colors.textSecondary,
  },
  buttons: {
    marginTop: Spacing['2xl'],
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'flex-end',
    gap: Spacing.sm,
  },
  btn: {
    paddingVertical: Spacing.sm + 2,
    paddingHorizontal: Spacing.lg,
    borderRadius: Radius.md,
  },
  btnMain: { backgroundColor: Colors.brand },
  btnDanger: { backgroundColor: Colors.danger },
  btnGhost: { backgroundColor: Colors.surface2 },
  btnText: { fontSize: FontSize.bodySmall, fontWeight: FontWeight.semibold },
  btnTextMain: { color: Colors.textInverse },
  btnTextGhost: { color: Colors.textPrimary },
  btnTextDanger: { color: Colors.danger },
});
