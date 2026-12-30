// ─── ReadinessScorecardScreen.tsx (MVP Screen 3) ──────────────────
// Dual scoring: Accuracy (%) + Pace (avg sec/Q) vs. track benchmarks,
// plain-language diagnostic breakdown, top 3 gaps, and Flag button.

import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { AppStackParamList } from '../../navigation/types';
import FlagAnswerButton from '../../components/prep/FlagAnswerButton';

type Nav = NativeStackNavigationProp<AppStackParamList>;
type Route = RouteProp<AppStackParamList, 'ReadinessScorecard'>;

export default function ReadinessScorecardScreen() {
  const navigation = useNavigation<Nav>();
  const route = useRoute<Route>();
  const { result, trackId } = route.params;
  const [showReview, setShowReview] = useState(false);

  const meetsAcc = result.accuracyPct >= result.targetAccuracyPct;
  const meetsPace = result.avgPaceSec <= result.targetPaceSec;

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <TouchableOpacity onPress={() => navigation.navigate('MainTabs' as any, { screen: 'Prep' } as any)}>
          <Text style={styles.backText}>← Track Blueprint</Text>
        </TouchableOpacity>

        <Text style={styles.kicker}>
          {result.isBaseline ? 'BASELINE DIAGNOSTIC' : 'ESTIMATED READINESS SCORECARD'}
        </Text>
        <Text style={styles.title}>Where You Stand Right Now</Text>

        {/* Dual Score Cards */}
        <View style={styles.dualRow}>
          <View style={[styles.kpiCard, { borderColor: meetsAcc ? '#10B981' : '#F59E0B' }]}>
            <Text style={styles.kpiLabel}>ACCURACY</Text>
            <Text style={[styles.kpiVal, { color: meetsAcc ? '#059669' : '#D97706' }]}>
              {result.accuracyPct}%
            </Text>
            <Text style={styles.kpiTarget}>
              Target ≥{result.targetAccuracyPct}% {meetsAcc ? '✓' : '— gap'}
            </Text>
          </View>

          <View style={[styles.kpiCard, { borderColor: meetsPace ? '#10B981' : '#DC2626' }]}>
            <Text style={styles.kpiLabel}>PACE</Text>
            <Text style={[styles.kpiVal, { color: meetsPace ? '#059669' : '#DC2626' }]}>
              {result.avgPaceSec}s/Q
            </Text>
            <Text style={styles.kpiTarget}>
              Target ≤{result.targetPaceSec}s {meetsPace ? '✓' : '— too slow'}
            </Text>
          </View>
        </View>

        {/* Blunt diagnostic summary */}
        <View style={styles.bluntCard}>
          <Text style={styles.bluntLabel}>PLAIN-LANGUAGE DIAGNOSIS</Text>
          <Text style={styles.bluntText}>{result.diagnosticSummary}</Text>
        </View>

        {/* Top 3 gaps */}
        {result.topGaps.length > 0 && (
          <View style={styles.sectionCard}>
            <Text style={styles.sectionTitle}>Top Gaps Costing Points</Text>
            <View style={styles.gapRow}>
              {result.topGaps.map((g: string, i: number) => (
                <View key={i} style={styles.gapChip}>
                  <Text style={styles.gapText}>#{i + 1} {g}</Text>
                </View>
              ))}
            </View>
          </View>
        )}

        {/* Sub-skill accuracy + pace bars */}
        <View style={styles.sectionCard}>
          <Text style={styles.sectionTitle}>Breakdown vs Benchmark</Text>
          {result.subSkillBreakdown.map((s: any) => {
            const ok = s.accuracyPct >= s.targetAccuracyPct;
            return (
              <View key={s.subSkill} style={styles.barItem}>
                <View style={styles.barHeader}>
                  <Text style={styles.barLabel}>{s.label}</Text>
                  <Text style={styles.barStats}>
                    {s.accuracyPct}% · {s.avgPaceSec}s/Q
                  </Text>
                </View>
                <View style={styles.barTrack}>
                  <View
                    style={[
                      styles.barFill,
                      {
                        width: `${Math.min(100, s.accuracyPct)}%` as any,
                        backgroundColor: ok ? '#059669' : s.accuracyPct >= 50 ? '#D97706' : '#DC2626',
                      },
                    ]}
                  />
                  <View style={[styles.targetMarker, { left: `${s.targetAccuracyPct}%` as any }]} />
                </View>
              </View>
            );
          })}
        </View>

        {/* Primary next actions */}
        <TouchableOpacity
          style={styles.primaryBtn}
          onPress={() => navigation.replace('MicroDrillPlayer', { trackId })}
        >
          <Text style={styles.primaryBtnText}>🎯 Start Weak-Spot Micro-Drill (+ Twin Q)</Text>
        </TouchableOpacity>

        <View style={styles.secBtnRow}>
          <TouchableOpacity
            style={styles.secBtn}
            onPress={() => navigation.navigate('WorkplaceStudio', { trackId })}
          >
            <Text style={styles.secBtnText}>📝 Workplace Studio</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.secBtn}
            onPress={() => navigation.navigate('VoiceInterview', { trackId })}
          >
            <Text style={styles.secBtnText}>🎙️ Voice Sim</Text>
          </TouchableOpacity>
        </View>

        {/* Toggle question review */}
        <TouchableOpacity
          style={styles.reviewToggle}
          onPress={() => setShowReview((v) => !v)}
        >
          <Text style={styles.reviewToggleText}>
            {showReview ? '▲ Hide Answer & Shortcut Review' : `▼ Review All ${result.review.length} Questions & Shortcuts`}
          </Text>
        </TouchableOpacity>

        {showReview &&
          result.review.map((r: any, i: number) => (
            <View
              key={r.questionId + i}
              style={[styles.reviewCard, { borderLeftColor: r.isCorrect ? '#059669' : '#DC2626' }]}
            >
              <View style={styles.reviewTop}>
                <Text style={styles.reviewBadge}>
                  {r.isCorrect ? '✓ Correct' : '✗ Missed'} · {r.timeSpentSec}s
                </Text>
                <Text style={styles.reviewSkill}>{r.subSkillLabel}</Text>
              </View>
              <Text style={styles.reviewQ}>{i + 1}. {r.questionText}</Text>
              <Text style={styles.reviewAns}>
                Your pick: <Text style={{ fontWeight: '800' }}>{r.selectedOption || 'Blank'}</Text> · Correct: <Text style={{ fontWeight: '800', color: '#059669' }}>{r.correctOption}</Text>
              </Text>
              <View style={styles.shortcutBox}>
                <Text style={styles.shortcutLabel}>⚡ FASTEST SHORTCUT (&lt;40s)</Text>
                <Text style={styles.shortcutText}>{r.shortcut}</Text>
              </View>
              <Text style={styles.explainText}>{r.explanation}</Text>
              <FlagAnswerButton
                trackId={trackId}
                targetType="question"
                targetId={r.questionId}
                snapshot={{ questionText: r.questionText, shortcut: r.shortcut }}
                compact
              />
            </View>
          ))}

        <Text style={styles.disclaimer}>
          Estimated practice readiness only — not a hiring guarantee or employer affiliation.
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#F8FAFC' },
  scroll: { padding: 20, paddingBottom: 48 },
  backText: { fontSize: 13, fontWeight: '700', color: '#1D4ED8', marginBottom: 14 },

  kicker: { fontSize: 10, fontWeight: '800', color: '#64748B', letterSpacing: 1, marginBottom: 4 },
  title: { fontSize: 24, fontWeight: '800', color: '#0F172A', marginBottom: 14 },

  dualRow: { flexDirection: 'row', gap: 10, marginBottom: 14 },
  kpiCard: {
    flex: 1,
    backgroundColor: '#fff',
    borderWidth: 2,
    borderRadius: 16,
    padding: 16,
    alignItems: 'center',
  },
  kpiLabel: { fontSize: 10, fontWeight: '800', color: '#64748B', letterSpacing: 0.8 },
  kpiVal: { fontSize: 28, fontWeight: '800', marginVertical: 4 },
  kpiTarget: { fontSize: 11, fontWeight: '600', color: '#475569' },

  bluntCard: { backgroundColor: '#0F172A', borderRadius: 16, padding: 16, marginBottom: 14 },
  bluntLabel: { fontSize: 10, fontWeight: '800', color: '#93C5FD', letterSpacing: 0.8, marginBottom: 6 },
  bluntText: { fontSize: 13.5, color: '#fff', lineHeight: 20, fontWeight: '500' },

  sectionCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 16,
    marginBottom: 14,
  },
  sectionTitle: { fontSize: 14, fontWeight: '800', color: '#0F172A', marginBottom: 10 },
  gapRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  gapChip: { backgroundColor: '#FEF2F2', borderRadius: 999, paddingHorizontal: 10, paddingVertical: 6 },
  gapText: { fontSize: 12, fontWeight: '700', color: '#DC2626' },

  barItem: { marginBottom: 12 },
  barHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 5 },
  barLabel: { fontSize: 12.5, fontWeight: '700', color: '#334155' },
  barStats: { fontSize: 12, fontWeight: '600', color: '#64748B' },
  barTrack: { height: 10, backgroundColor: '#E2E8F0', borderRadius: 999, position: 'relative', overflow: 'hidden' },
  barFill: { height: 10, borderRadius: 999 },
  targetMarker: { position: 'absolute', top: 0, bottom: 0, width: 2, backgroundColor: '#0F172A' },

  primaryBtn: { backgroundColor: '#1D4ED8', borderRadius: 14, paddingVertical: 15, alignItems: 'center', marginBottom: 10 },
  primaryBtnText: { fontSize: 14, fontWeight: '800', color: '#fff' },
  secBtnRow: { flexDirection: 'row', gap: 10, marginBottom: 14 },
  secBtn: {
    flex: 1,
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
  },
  secBtnText: { fontSize: 12.5, fontWeight: '700', color: '#334155' },

  reviewToggle: {
    backgroundColor: '#EFF6FF',
    borderRadius: 12,
    padding: 13,
    alignItems: 'center',
    marginBottom: 12,
  },
  reviewToggleText: { fontSize: 13, fontWeight: '700', color: '#1D4ED8' },

  reviewCard: {
    backgroundColor: '#fff',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderLeftWidth: 4,
    padding: 14,
    marginBottom: 10,
  },
  reviewTop: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 },
  reviewBadge: { fontSize: 11, fontWeight: '800', color: '#334155' },
  reviewSkill: { fontSize: 11, fontWeight: '600', color: '#64748B' },
  reviewQ: { fontSize: 13.5, fontWeight: '700', color: '#0F172A', lineHeight: 19, marginBottom: 6 },
  reviewAns: { fontSize: 12, color: '#475569', marginBottom: 8 },
  shortcutBox: { backgroundColor: '#FEF3C7', borderRadius: 10, padding: 10, marginBottom: 8 },
  shortcutLabel: { fontSize: 10, fontWeight: '800', color: '#92400E', marginBottom: 3 },
  shortcutText: { fontSize: 12, color: '#78350F', lineHeight: 17 },
  explainText: { fontSize: 12, color: '#475569', lineHeight: 17 },

  disclaimer: { fontSize: 11, color: '#64748B', textAlign: 'center', marginTop: 12 },
});
