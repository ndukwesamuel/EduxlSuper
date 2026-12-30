// ─── DiagnosticRunnerScreen.tsx (MVP Screen 2) ────────────────────
// Strict timed diagnostic with per-question pace tracking +
// offline/flaky-network auto-save & resume via AsyncStorage.

import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { AppStackParamList } from '../../navigation/types';
import {
  startPrepDiagnostic,
  submitPrepDiagnostic,
  type DiagnosticStartPayload,
  type TrackId,
} from '../../services/prepClient';
import FlagAnswerButton from '../../components/prep/FlagAnswerButton';

type Nav = NativeStackNavigationProp<AppStackParamList>;
type Route = RouteProp<AppStackParamList, 'DiagnosticRunner'>;

const draftKey = (trackId: TrackId) => `eduxl_prep_diag_draft_v1_${trackId}`;

interface DraftState {
  payload: DiagnosticStartPayload;
  index: number;
  answers: Record<string, string>;
  timePerQ: Record<string, number>;
  secondsLeft: number;
  savedAt: string;
}

const OPTION_KEYS = ['A', 'B', 'C', 'D'] as const;

export default function DiagnosticRunnerScreen() {
  const navigation = useNavigation<Nav>();
  const route = useRoute<Route>();
  const trackId: TrackId = route.params?.trackId ?? 'graduate-trainee';

  const [payload, setPayload] = useState<DiagnosticStartPayload | null>(null);
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [timePerQ, setTimePerQ] = useState<Record<string, number>>({});
  const [secondsLeft, setSecondsLeft] = useState(900);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [resumedBanner, setResumedBanner] = useState(false);
  const [error, setError] = useState('');

  const qEnteredAt = useRef<number>(Date.now());
  const submittedRef = useRef(false);

  const persistDraft = async (next: Partial<DraftState>, basePayload?: DiagnosticStartPayload | null) => {
    const p = basePayload ?? payload;
    if (!p) return;
    const draft: DraftState = {
      payload: p,
      index: next.index ?? index,
      answers: next.answers ?? answers,
      timePerQ: next.timePerQ ?? timePerQ,
      secondsLeft: next.secondsLeft ?? secondsLeft,
      savedAt: new Date().toISOString(),
    };
    await AsyncStorage.setItem(draftKey(trackId), JSON.stringify(draft)).catch(() => {});
  };

  const loadFresh = async () => {
    setLoading(true);
    setError('');
    setResumedBanner(false);
    try {
      const fresh = await startPrepDiagnostic(trackId);
      setPayload(fresh);
      setIndex(0);
      setAnswers({});
      setTimePerQ({});
      setSecondsLeft(fresh.totalTimeBudgetSec);
      qEnteredAt.current = Date.now();
      await persistDraft(
        { index: 0, answers: {}, timePerQ: {}, secondsLeft: fresh.totalTimeBudgetSec },
        fresh,
      );
    } catch {
      setError('Could not load diagnostic questions. Check your connection and retry.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    (async () => {
      try {
        const raw = await AsyncStorage.getItem(draftKey(trackId));
        if (raw) {
          const draft: DraftState = JSON.parse(raw);
          if (draft?.payload?.questions?.length && draft.secondsLeft > 15) {
            setPayload(draft.payload);
            setIndex(Math.min(draft.index, draft.payload.questions.length - 1));
            setAnswers(draft.answers ?? {});
            setTimePerQ(draft.timePerQ ?? {});
            setSecondsLeft(draft.secondsLeft);
            setResumedBanner(true);
            qEnteredAt.current = Date.now();
            setLoading(false);
            return;
          }
        }
      } catch {
        // Ignore broken draft
      }
      await loadFresh();
    })();
  }, [trackId]);

  const flushCurrentQuestionTime = (currentId: string, base: Record<string, number>) => {
    const spent = Math.max(1, Math.round((Date.now() - qEnteredAt.current) / 1000));
    qEnteredAt.current = Date.now();
    return { ...base, [currentId]: (base[currentId] ?? 0) + spent };
  };

  const handleSubmit = async (auto = false) => {
    if (!payload || submittedRef.current) return;
    submittedRef.current = true;
    setSubmitting(true);
    try {
      const curQ = payload.questions[index];
      const finalTimes = curQ ? flushCurrentQuestionTime(curQ.id, timePerQ) : timePerQ;
      const items = payload.questions.map((q) => ({
        questionId: q.id,
        selectedOption: answers[q.id] ?? '',
        timeSpentSec: finalTimes[q.id] ?? 1,
      }));
      const result = await submitPrepDiagnostic(trackId, items);
      await AsyncStorage.removeItem(draftKey(trackId)).catch(() => {});
      navigation.replace('ReadinessScorecard', { result, trackId });
    } catch {
      submittedRef.current = false;
      setSubmitting(false);
      setError(
        auto
          ? 'Time is up, but submission failed (offline?). Your answers are safely saved — tap Submit when online.'
          : 'Could not submit right now. Your answers are saved locally — please retry.',
      );
    }
  };

  // Hard countdown timer
  useEffect(() => {
    if (loading || submitting || !payload) return;
    const t = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          clearInterval(t);
          handleSubmit(true);
          return 0;
        }
        const next = prev - 1;
        if (next % 10 === 0) {
          persistDraft({ secondsLeft: next });
        }
        return next;
      });
    }, 1000);
    return () => clearInterval(t);
  }, [loading, submitting, payload, index, answers, timePerQ]);

  const handleSelectOption = (opt: string) => {
    if (!payload) return;
    const q = payload.questions[index];
    const nextAnswers = { ...answers, [q.id]: opt };
    const nextTimes = flushCurrentQuestionTime(q.id, timePerQ);
    setAnswers(nextAnswers);
    setTimePerQ(nextTimes);
    persistDraft({ answers: nextAnswers, timePerQ: nextTimes });
  };

  const handleJump = (targetIdx: number) => {
    if (!payload) return;
    const curQ = payload.questions[index];
    const nextTimes = curQ ? flushCurrentQuestionTime(curQ.id, timePerQ) : timePerQ;
    setTimePerQ(nextTimes);
    setIndex(targetIdx);
    persistDraft({ index: targetIdx, timePerQ: nextTimes });
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.center}>
          <ActivityIndicator size="large" color="#1D4ED8" />
          <Text style={styles.muted}>Preparing timed diagnostic…</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (!payload) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.center}>
          <Text style={styles.errorText}>{error || 'Failed to load diagnostic.'}</Text>
          <TouchableOpacity style={styles.btnPrimary} onPress={loadFresh}>
            <Text style={styles.btnPrimaryText}>Retry</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  const q = payload.questions[index];
  const answeredCount = Object.keys(answers).length;
  const mins = Math.floor(secondsLeft / 60);
  const secs = String(secondsLeft % 60).padStart(2, '0');
  const urgent = secondsLeft < 120;

  return (
    <SafeAreaView style={styles.safe}>
      {/* HUD */}
      <View style={styles.hud}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Text style={styles.backText}>← Save & Exit</Text>
        </TouchableOpacity>
        <View style={[styles.timerPill, urgent && styles.timerPillUrgent]}>
          <Text style={[styles.timerText, urgent && { color: '#DC2626' }]}>
            ⏱ {mins}:{secs}
          </Text>
        </View>
      </View>

      <View style={styles.progressTrack}>
        <View
          style={[
            styles.progressFill,
            { width: `${((index + 1) / payload.questions.length) * 100}%` as any },
          ]}
        />
      </View>

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {resumedBanner && (
          <View style={styles.resumeBanner}>
            <Text style={styles.resumeText}>
              ↻ Resumed saved attempt ({answeredCount}/{payload.questions.length} answered). Every click auto-saves locally.
            </Text>
            <TouchableOpacity onPress={loadFresh}>
              <Text style={styles.restartLink}>Start fresh</Text>
            </TouchableOpacity>
          </View>
        )}

        {error ? (
          <View style={styles.errorBox}>
            <Text style={styles.errorText}>{error}</Text>
          </View>
        ) : null}

        <View style={styles.metaRow}>
          <Text style={styles.metaPill}>
            Q {index + 1} / {payload.questions.length}
          </Text>
          <Text style={styles.metaSkill}>{q.subSkillLabel}</Text>
          <Text style={styles.metaPace}>Target ≤{q.targetSec}s</Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.questionText}>{q.questionText}</Text>

          <View style={styles.optionsList}>
            {OPTION_KEYS.map((key) => {
              const selected = answers[q.id] === key;
              return (
                <TouchableOpacity
                  key={key}
                  style={[styles.option, selected && styles.optionSelected]}
                  onPress={() => handleSelectOption(key)}
                  activeOpacity={0.8}
                >
                  <View style={[styles.optKey, selected && styles.optKeySelected]}>
                    <Text style={[styles.optKeyText, selected && { color: '#fff' }]}>{key}</Text>
                  </View>
                  <Text style={[styles.optLabel, selected && { color: '#0F172A', fontWeight: '600' }]}>
                    {q.options[key]}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <FlagAnswerButton
            trackId={trackId}
            targetType="question"
            targetId={q.id}
            snapshot={{ questionText: q.questionText, subSkill: q.subSkill }}
            compact
          />
        </View>

        {/* Quick dot nav */}
        <View style={styles.dotRow}>
          {payload.questions.map((item, i) => {
            const done = !!answers[item.id];
            const isCur = i === index;
            return (
              <TouchableOpacity
                key={item.id}
                style={[styles.dot, done && styles.dotDone, isCur && styles.dotCurrent]}
                onPress={() => handleJump(i)}
              >
                <Text style={[styles.dotText, done && { color: '#fff' }]}>{i + 1}</Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </ScrollView>

      <View style={styles.footer}>
        <TouchableOpacity
          style={[styles.btnSecondary, index === 0 && { opacity: 0.4 }]}
          disabled={index === 0}
          onPress={() => handleJump(index - 1)}
        >
          <Text style={styles.btnSecondaryText}>← Prev</Text>
        </TouchableOpacity>

        {index < payload.questions.length - 1 ? (
          <TouchableOpacity style={styles.btnPrimary} onPress={() => handleJump(index + 1)}>
            <Text style={styles.btnPrimaryText}>Next →</Text>
          </TouchableOpacity>
        ) : (
          <TouchableOpacity
            style={[styles.btnPrimary, { backgroundColor: '#059669' }, submitting && { opacity: 0.6 }]}
            onPress={() => handleSubmit(false)}
            disabled={submitting}
          >
            <Text style={styles.btnPrimaryText}>
              {submitting ? 'Scoring…' : `Submit (${answeredCount}/${payload.questions.length})`}
            </Text>
          </TouchableOpacity>
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#F8FAFC' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24, gap: 12 },
  muted: { fontSize: 13, color: '#64748B' },

  hud: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 18,
    paddingVertical: 12,
  },
  backText: { fontSize: 13, fontWeight: '700', color: '#1D4ED8' },
  timerPill: { backgroundColor: '#EFF6FF', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999 },
  timerPillUrgent: { backgroundColor: '#FEF2F2' },
  timerText: { fontSize: 13, fontWeight: '800', color: '#1D4ED8' },

  progressTrack: { height: 4, backgroundColor: '#E2E8F0' },
  progressFill: { height: 4, backgroundColor: '#1D4ED8' },

  scroll: { padding: 18, paddingBottom: 32 },
  resumeBanner: {
    backgroundColor: '#ECFDF5',
    borderWidth: 1,
    borderColor: '#A7F3D0',
    borderRadius: 12,
    padding: 10,
    marginBottom: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  resumeText: { flex: 1, fontSize: 11.5, color: '#065F46', fontWeight: '600' },
  restartLink: { fontSize: 11.5, fontWeight: '800', color: '#047857' },

  errorBox: { backgroundColor: '#FEF2F2', borderRadius: 12, padding: 12, marginBottom: 12 },
  errorText: { fontSize: 12.5, color: '#DC2626', textAlign: 'center' },

  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 12, flexWrap: 'wrap' },
  metaPill: { backgroundColor: '#0F172A', color: '#fff', fontSize: 11, fontWeight: '800', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 },
  metaSkill: { fontSize: 12, fontWeight: '700', color: '#334155' },
  metaPace: { marginLeft: 'auto', fontSize: 11, fontWeight: '700', color: '#64748B' },

  card: {
    backgroundColor: '#fff',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 18,
    marginBottom: 16,
  },
  questionText: { fontSize: 15.5, fontWeight: '700', color: '#0F172A', lineHeight: 23, marginBottom: 16 },
  optionsList: { gap: 10 },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    backgroundColor: '#F8FAFC',
  },
  optionSelected: { borderColor: '#1D4ED8', backgroundColor: '#EFF6FF' },
  optKey: { width: 28, height: 28, borderRadius: 8, backgroundColor: '#E2E8F0', alignItems: 'center', justifyContent: 'center' },
  optKeySelected: { backgroundColor: '#1D4ED8' },
  optKeyText: { fontSize: 12, fontWeight: '800', color: '#334155' },
  optLabel: { flex: 1, fontSize: 13.5, color: '#334155', lineHeight: 19 },

  dotRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, justifyContent: 'center' },
  dot: {
    width: 30,
    height: 30,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  dotDone: { backgroundColor: '#1D4ED8', borderColor: '#1D4ED8' },
  dotCurrent: { borderWidth: 2, borderColor: '#0F172A' },
  dotText: { fontSize: 11, fontWeight: '700', color: '#475569' },

  footer: {
    flexDirection: 'row',
    gap: 10,
    padding: 16,
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
    backgroundColor: '#fff',
  },
  btnSecondary: {
    paddingVertical: 14,
    paddingHorizontal: 18,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    backgroundColor: '#fff',
  },
  btnSecondaryText: { fontSize: 14, fontWeight: '700', color: '#334155' },
  btnPrimary: {
    flex: 1,
    backgroundColor: '#1D4ED8',
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
  },
  btnPrimaryText: { fontSize: 14, fontWeight: '800', color: '#fff' },
});
