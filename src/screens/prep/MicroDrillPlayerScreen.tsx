// ─── MicroDrillPlayerScreen.tsx (MVP Screen 4) ───────────────────
// Daily 12–15 min weak-spot drill. On every missed question:
//   1. Shows the fastest shortcut (<40s exam craft)
//   2. Serves one fresh Twin Question testing the exact same rule!

import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { AppStackParamList } from '../../navigation/types';
import {
  generatePrepTwin,
  getPrepDailyDrill,
  submitPrepDrill,
  type DailyDrillPayload,
  type TrackId,
  type TwinQuestionPayload,
} from '../../services/prepClient';
import { useActiveTrack } from '../../hooks/useActiveTrack';
import FlagAnswerButton from '../../components/prep/FlagAnswerButton';

type Nav = NativeStackNavigationProp<AppStackParamList>;
type Route = RouteProp<AppStackParamList, 'MicroDrillPlayer'>;
const KEYS = ['A', 'B', 'C', 'D'] as const;

export default function MicroDrillPlayerScreen() {
  const navigation = useNavigation<Nav>();
  const route = useRoute<Route>();
  const activeTrack = useActiveTrack(route.params?.trackId);
  const trackId: TrackId = activeTrack ?? 'graduate-trainee';
  // The same screen is a tab and a pushed screen; the tab stays mounted afterwards.
  const isTab = (route.name as string) === 'Drill';

  const [drill, setDrill] = useState<DailyDrillPayload | null>(null);
  const [idx, setIdx] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const [answers, setAnswers] = useState<{ questionId: string; selectedOption: string; timeSpentSec: number }[]>([]);
  const [twin, setTwin] = useState<TwinQuestionPayload | null>(null);
  const [twinLoading, setTwinLoading] = useState(false);
  const [twinPicked, setTwinPicked] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const qStart = useRef<number>(Date.now());

  const loadDrill = () => {
    setLoading(true);
    setError('');
    setDrill(null);
    setIdx(0);
    setPicked(null);
    setAnswers([]);
    setTwin(null);
    setTwinPicked(null);
    setSubmitting(false);
    getPrepDailyDrill(trackId)
      .then((d) => {
        setDrill(d);
        qStart.current = Date.now();
      })
      .catch(() => setError('Could not load today’s weak-spot drill.'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    if (activeTrack) loadDrill();
  }, [activeTrack]);

  if (loading) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.center}>
          <ActivityIndicator size="large" color="#1D4ED8" />
          <Text style={styles.muted}>Building today’s weak-spot drill…</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (!drill || !drill.questions.length) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.center}>
          <Text style={styles.errorText}>{error || 'No drill items available.'}</Text>
          <TouchableOpacity onPress={loadDrill} style={{ marginBottom: 12 }}>
            <Text style={styles.backText}>Try again</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={() => navigation.goBack()}>
            <Text style={styles.backText}>← Go Back</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  const q = drill.questions[idx];
  const isCorrect = picked !== null && picked === q.correctAnswer;
  const isMissed = picked !== null && picked !== q.correctAnswer;
  const twinCorrect = twin && twinPicked === twin.correctAnswer;

  const handlePick = async (opt: string) => {
    if (picked) return;
    const spent = Math.max(1, Math.round((Date.now() - qStart.current) / 1000));
    setPicked(opt);
    setAnswers((prev) => [...prev, { questionId: q.id, selectedOption: opt, timeSpentSec: spent }]);

    // Auto-fetch fresh Twin Question when missed
    if (opt !== q.correctAnswer) {
      setTwinLoading(true);
      try {
        const freshTwin = await generatePrepTwin(trackId, q.id);
        setTwin(freshTwin);
      } catch {
        // Ignore; user still gets shortcut + explanation
      } finally {
        setTwinLoading(false);
      }
    }
  };

  const handleNext = async () => {
    if (idx < drill.questions.length - 1) {
      setIdx((i) => i + 1);
      setPicked(null);
      setTwin(null);
      setTwinPicked(null);
      qStart.current = Date.now();
      return;
    }

    setSubmitting(true);
    try {
      const result = await submitPrepDrill(trackId, answers);
      if (isTab) {
        navigation.navigate('ReadinessScorecard', { result, trackId });
        loadDrill();
      } else {
        navigation.replace('ReadinessScorecard', { result, trackId });
      }
    } catch {
      setSubmitting(false);
      setError('Could not save drill result. Please retry.');
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.hud}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Text style={styles.backText}>← Exit Drill</Text>
        </TouchableOpacity>
        <Text style={styles.hudBadge}>
          {idx + 1} / {drill.questions.length} · ~{drill.goalMinutes}m
        </Text>
      </View>

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <View style={styles.focusBanner}>
          <Text style={styles.focusLabel}>TODAY’S AUTO-SELECTED FOCUS</Text>
          <Text style={styles.focusTitle}>{drill.focusLabel}</Text>
          <Text style={styles.focusSub}>{drill.reason}</Text>
        </View>

        {error ? <Text style={styles.errorText}>{error}</Text> : null}

        <View style={styles.card}>
          <Text style={styles.skillTag}>{q.subSkillLabel} · target ≤{q.targetSec}s</Text>
          <Text style={styles.qText}>{q.questionText}</Text>

          <View style={styles.optList}>
            {KEYS.map((k) => {
              const isSel = picked === k;
              const isRight = picked !== null && q.correctAnswer === k;
              const isWrong = isSel && !isRight;
              return (
                <TouchableOpacity
                  key={k}
                  style={[
                    styles.opt,
                    isRight && styles.optRight,
                    isWrong && styles.optWrong,
                  ]}
                  onPress={() => handlePick(k)}
                  disabled={picked !== null}
                >
                  <Text style={[styles.optKey, isRight && { color: '#059669' }, isWrong && { color: '#DC2626' }]}>
                    {k}
                  </Text>
                  <Text style={styles.optLabel}>{q.options[k]}</Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {picked && (
            <View style={[styles.feedbackBox, { backgroundColor: isCorrect ? '#ECFDF5' : '#FEF3C7' }]}>
              <Text style={[styles.feedbackTitle, { color: isCorrect ? '#059669' : '#92400E' }]}>
                {isCorrect ? '✓ Spot on!' : '✗ Missed — here is the <40s shortcut'}
              </Text>
              <Text style={styles.shortcutText}>{q.shortcut}</Text>
              <Text style={styles.explainText}>{q.explanation}</Text>
              <FlagAnswerButton
                trackId={trackId}
                targetType="question"
                targetId={q.id}
                snapshot={{ questionText: q.questionText, shortcut: q.shortcut }}
                compact
              />
            </View>
          )}
        </View>

        {/* Twin Question Coach on every missed item */}
        {isMissed && (
          <View style={styles.twinCard}>
            <Text style={styles.twinKicker}>
              🔁 TWIN QUESTION COACH — PROVE YOU GOT THE RULE
            </Text>
            {twinLoading ? (
              <View style={{ paddingVertical: 14, alignItems: 'center', gap: 6 }}>
                <ActivityIndicator color="#7C3AED" />
                <Text style={styles.muted}>Generating a fresh twin with new context…</Text>
              </View>
            ) : twin ? (
              <>
                <Text style={styles.twinQ}>{twin.questionText}</Text>
                <View style={styles.optList}>
                  {KEYS.map((k) => {
                    const isSel = twinPicked === k;
                    const isRight = twinPicked !== null && twin.correctAnswer === k;
                    const isWrong = isSel && !isRight;
                    return (
                      <TouchableOpacity
                        key={k}
                        style={[
                          styles.opt,
                          isRight && styles.optRight,
                          isWrong && styles.optWrong,
                        ]}
                        onPress={() => setTwinPicked(k)}
                        disabled={twinPicked !== null}
                      >
                        <Text style={styles.optKey}>{k}</Text>
                        <Text style={styles.optLabel}>{twin.options[k]}</Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
                {twinPicked && (
                  <View style={styles.twinFeedback}>
                    <Text style={{ fontSize: 12.5, fontWeight: '800', color: twinCorrect ? '#059669' : '#DC2626', marginBottom: 4 }}>
                      {twinCorrect ? '✓ Rule mastered!' : `✗ Correct was ${twin.correctAnswer}`}
                    </Text>
                    <Text style={styles.explainText}>{twin.explanation}</Text>
                    <FlagAnswerButton
                      trackId={trackId}
                      targetType="twin"
                      targetId={twin.id}
                      snapshot={{ questionText: twin.questionText, shortcut: twin.shortcut }}
                      compact
                    />
                  </View>
                )}
              </>
            ) : null}
          </View>
        )}
      </ScrollView>

      <View style={styles.footer}>
        <TouchableOpacity
          style={[styles.primaryBtn, (!picked || submitting) && { opacity: 0.45 }]}
          disabled={!picked || submitting}
          onPress={handleNext}
        >
          <Text style={styles.primaryBtnText}>
            {submitting
              ? 'Updating readiness…'
              : idx < drill.questions.length - 1
                ? 'Next Rep →'
                : 'Finish Drill & Update Readiness'}
          </Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#F8FAFC' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24, gap: 10 },
  muted: { fontSize: 12.5, color: '#64748B' },
  errorText: { fontSize: 12.5, color: '#DC2626', marginBottom: 8 },

  hud: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 18, paddingVertical: 12 },
  backText: { fontSize: 13, fontWeight: '700', color: '#1D4ED8' },
  hudBadge: { fontSize: 12, fontWeight: '800', color: '#0F172A', backgroundColor: '#E2E8F0', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 },

  scroll: { padding: 18, paddingBottom: 32 },
  focusBanner: { backgroundColor: '#EFF6FF', borderRadius: 14, padding: 14, marginBottom: 14, borderWidth: 1, borderColor: '#BFDBFE' },
  focusLabel: { fontSize: 10, fontWeight: '800', color: '#1D4ED8', letterSpacing: 0.8 },
  focusTitle: { fontSize: 16, fontWeight: '800', color: '#0F172A', marginTop: 2 },
  focusSub: { fontSize: 12, color: '#334155', marginTop: 2, lineHeight: 17 },

  card: { backgroundColor: '#fff', borderRadius: 18, borderWidth: 1, borderColor: '#E2E8F0', padding: 18, marginBottom: 14 },
  skillTag: { fontSize: 11, fontWeight: '700', color: '#64748B', marginBottom: 8 },
  qText: { fontSize: 15, fontWeight: '700', color: '#0F172A', lineHeight: 22, marginBottom: 14 },

  optList: { gap: 9 },
  opt: { flexDirection: 'row', gap: 10, alignItems: 'center', borderWidth: 1.5, borderColor: '#E2E8F0', borderRadius: 12, padding: 12, backgroundColor: '#F8FAFC' },
  optRight: { borderColor: '#059669', backgroundColor: '#ECFDF5' },
  optWrong: { borderColor: '#DC2626', backgroundColor: '#FEF2F2' },
  optKey: { fontSize: 13, fontWeight: '800', color: '#334155', width: 20 },
  optLabel: { flex: 1, fontSize: 13, color: '#1E293B', lineHeight: 18 },

  feedbackBox: { marginTop: 14, borderRadius: 12, padding: 12 },
  feedbackTitle: { fontSize: 12.5, fontWeight: '800', marginBottom: 4 },
  shortcutText: { fontSize: 12.5, fontWeight: '600', color: '#0F172A', lineHeight: 18, marginBottom: 4 },
  explainText: { fontSize: 12, color: '#475569', lineHeight: 17 },

  twinCard: { backgroundColor: '#F5F3FF', borderRadius: 18, borderWidth: 1.5, borderColor: '#C4B5FD', padding: 16 },
  twinKicker: { fontSize: 10.5, fontWeight: '800', color: '#6D28D9', letterSpacing: 0.6, marginBottom: 8 },
  twinQ: { fontSize: 14, fontWeight: '700', color: '#0F172A', lineHeight: 20, marginBottom: 12 },
  twinFeedback: { marginTop: 10, backgroundColor: '#fff', borderRadius: 10, padding: 10 },

  footer: { padding: 16, borderTopWidth: 1, borderTopColor: '#E2E8F0', backgroundColor: '#fff' },
  primaryBtn: { backgroundColor: '#1D4ED8', borderRadius: 12, paddingVertical: 14, alignItems: 'center' },
  primaryBtnText: { fontSize: 14, fontWeight: '800', color: '#fff' },
});
