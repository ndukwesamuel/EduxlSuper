// ─── FlagAnswerButton.tsx ────────────────────────────────────────
// One-tap "Flag This Answer" guardrail for every question, twin check,
// and rubric feedback card (MVP Section 4).

import React, { useState } from 'react';
import {
  Modal,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { flagPrepAnswer } from '../../services/prepClient';

const REASONS = [
  { key: 'wrong_answer', label: 'Wrong answer key' },
  { key: 'math_error', label: 'Math / calculation error' },
  { key: 'bad_shortcut', label: 'Shortcut is unclear / wrong' },
  { key: 'unfair_rubric', label: 'Unfair rubric grading' },
  { key: 'unclear', label: 'Confusing wording' },
  { key: 'other', label: 'Other issue' },
] as const;

type ReasonKey = (typeof REASONS)[number]['key'];

interface Props {
  trackId?: string;
  targetType: 'question' | 'twin' | 'rubric_feedback' | 'interview_feedback';
  targetId: string;
  snapshot?: Record<string, any>;
  compact?: boolean;
}

export default function FlagAnswerButton({
  trackId,
  targetType,
  targetId,
  snapshot,
  compact = false,
}: Props) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState<ReasonKey>('wrong_answer');
  const [note, setNote] = useState('');
  const [sending, setSending] = useState(false);
  const [done, setDone] = useState(false);
  const [failed, setFailed] = useState(false);

  const handleSubmit = async () => {
    setSending(true);
    setFailed(false);
    try {
      await flagPrepAnswer({ trackId, targetType, targetId, reason, note, snapshot });
      setDone(true);
      setTimeout(() => {
        setOpen(false);
        setNote('');
      }, 900);
    } catch {
      setFailed(true);
    } finally {
      setSending(false);
    }
  };

  return (
    <>
      <TouchableOpacity
        style={[styles.trigger, compact && styles.triggerCompact]}
        onPress={() => {
          setDone(false);
          setOpen(true);
        }}
        activeOpacity={0.75}
      >
        <Text style={styles.triggerText}>🚩 Flag this {targetType.includes('rubric') || targetType.includes('interview') ? 'feedback' : 'answer'}</Text>
      </TouchableOpacity>

      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <View style={styles.overlay}>
          <View style={styles.sheet}>
            <Text style={styles.title}>Flag for Human Review</Text>
            <Text style={styles.sub}>
              Early-cohort audits review flagged items every week so math, shortcuts, and rubrics stay accurate.
            </Text>

            {done ? (
              <View style={styles.doneBox}>
                <Text style={styles.doneText}>✓ Flagged — thank you for helping improve accuracy.</Text>
              </View>
            ) : (
              <>
                <View style={styles.reasonGrid}>
                  {REASONS.map((r) => {
                    const active = reason === r.key;
                    return (
                      <TouchableOpacity
                        key={r.key}
                        style={[styles.reasonChip, active && styles.reasonChipActive]}
                        onPress={() => setReason(r.key)}
                      >
                        <Text style={[styles.reasonText, active && styles.reasonTextActive]}>{r.label}</Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>

                <TextInput
                  style={styles.input}
                  placeholder="Optional note (e.g. 'Expected 15 mL, not 10 mL')"
                  placeholderTextColor="#94A3B8"
                  value={note}
                  onChangeText={setNote}
                  multiline
                />

                {failed && (
                  <Text style={{ fontSize: 12, color: '#DC2626', marginBottom: 8 }}>
                    Could not send. Check your connection and try again.
                  </Text>
                )}

                <View style={styles.actions}>
                  <TouchableOpacity style={styles.cancelBtn} onPress={() => setOpen(false)}>
                    <Text style={styles.cancelText}>Cancel</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.submitBtn, sending && { opacity: 0.6 }]}
                    onPress={handleSubmit}
                    disabled={sending}
                  >
                    <Text style={styles.submitText}>{sending ? 'Sending…' : 'Submit Flag'}</Text>
                  </TouchableOpacity>
                </View>
              </>
            )}
          </View>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  trigger: {
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    backgroundColor: '#F8FAFC',
    marginTop: 8,
  },
  triggerCompact: { marginTop: 4, paddingVertical: 4, paddingHorizontal: 8 },
  triggerText: { fontSize: 11, fontWeight: '600', color: '#64748B' },

  overlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.5)',
    justifyContent: 'center',
    padding: 20,
  },
  sheet: {
    backgroundColor: '#fff',
    borderRadius: 18,
    padding: 20,
    maxWidth: 460,
    width: '100%',
    alignSelf: 'center',
  },
  title: { fontSize: 17, fontWeight: '800', color: '#0F172A', marginBottom: 4 },
  sub: { fontSize: 12, color: '#64748B', lineHeight: 18, marginBottom: 14 },

  reasonGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 12 },
  reasonChip: {
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    backgroundColor: '#F8FAFC',
  },
  reasonChipActive: { backgroundColor: '#FEF2F2', borderColor: '#DC2626' },
  reasonText: { fontSize: 12, fontWeight: '600', color: '#475569' },
  reasonTextActive: { color: '#DC2626' },

  input: {
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 12,
    padding: 12,
    minHeight: 72,
    fontSize: 13,
    color: '#0F172A',
    textAlignVertical: 'top',
    marginBottom: 14,
  },
  actions: { flexDirection: 'row', justifyContent: 'flex-end', gap: 10 },
  cancelBtn: { paddingVertical: 10, paddingHorizontal: 14 },
  cancelText: { fontSize: 13, fontWeight: '600', color: '#64748B' },
  submitBtn: {
    backgroundColor: '#DC2626',
    borderRadius: 10,
    paddingVertical: 10,
    paddingHorizontal: 16,
  },
  submitText: { fontSize: 13, fontWeight: '700', color: '#fff' },
  doneBox: {
    backgroundColor: '#ECFDF5',
    borderRadius: 12,
    padding: 14,
    alignItems: 'center',
  },
  doneText: { fontSize: 13, fontWeight: '700', color: '#059669' },
});
