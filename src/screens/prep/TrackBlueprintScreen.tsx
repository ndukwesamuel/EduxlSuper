// ─── TrackBlueprintScreen.tsx (MVP Screen 1) ──────────────────────
// "Show Me the Exact Bar" — pick Office/Graduate Trainee OR
// Hands-on/Vocational/Health, see hurdles, benchmarks & eliminators.

import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { AppStackParamList } from '../../navigation/types';
import {
  getPrepReadiness,
  getPrepTracks,
  updatePrepSettings,
  type ReadinessPayload,
  type TrackId,
  type TrackSummary,
} from '../../services/prepClient';
import { rememberActiveTrack } from '../../hooks/useActiveTrack';

type Nav = NativeStackNavigationProp<AppStackParamList>;

export default function TrackBlueprintScreen({ embedded = false }: { embedded?: boolean }) {
  const edges = embedded ? (['left', 'right'] as const) : undefined;
  const navigation = useNavigation<Nav>();
  const [tracks, setTracks] = useState<TrackSummary[]>([]);
  const [selectedId, setSelectedId] = useState<TrackId>('graduate-trainee');
  const [readiness, setReadiness] = useState<ReadinessPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const loadAll = async (preferredTrack?: TrackId) => {
    try {
      setError('');
      const [trackList, r] = await Promise.all([
        getPrepTracks(),
        getPrepReadiness(preferredTrack).catch(() => null),
      ]);
      setTracks(trackList);
      if (r) {
        setReadiness(r);
        if (!preferredTrack) {
          setSelectedId(r.settings.activeTrackId);
          rememberActiveTrack(r.settings.activeTrackId);
        }
      }
    } catch {
      setError('Could not load track blueprints. Pull down to retry.');
    }
  };

  // The tab stays mounted, so refresh after a drill or diagnostic.
  useFocusEffect(
    useCallback(() => {
      loadAll().finally(() => setLoading(false));
    }, []),
  );

  const handleSelectTrack = async (id: TrackId) => {
    setSelectedId(id);
    rememberActiveTrack(id);
    try {
      await updatePrepSettings({ activeTrackId: id });
      const r = await getPrepReadiness(id);
      setReadiness(r);
    } catch {
      // Keep local selection even if offline
    }
  };

  const active = tracks.find((t) => t.id === selectedId) ?? tracks[0];

  if (loading) {
    return (
      <SafeAreaView style={styles.safe} edges={edges}>
        <View style={styles.center}>
          <ActivityIndicator size="large" color="#1D4ED8" />
          <Text style={styles.loadingText}>Loading your track blueprint…</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe} edges={edges}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={async () => {
              setRefreshing(true);
              await loadAll(selectedId);
              setRefreshing(false);
            }}
          />
        }
      >
        <Text style={styles.kicker}>PREP-TO-STANDARD · V1</Text>
        <Text style={styles.title}>Pick Your Target Standard</Text>
        <Text style={styles.sub}>
          Know the exact bar in 60 seconds: diagnostic baseline → weak-spot micro-drills → workplace & voice sims → readiness proof.
        </Text>

        {error ? (
          <View style={styles.errorBox}>
            <Text style={styles.errorText}>{error}</Text>
          </View>
        ) : null}

        {/* Track selector cards (both Option A & Option B) */}
        <View style={styles.trackRow}>
          {tracks.map((t) => {
            const isSel = t.id === active?.id;
            return (
              <TouchableOpacity
                key={t.id}
                style={[
                  styles.trackCard,
                  isSel && { borderColor: t.accentColor, backgroundColor: t.accentColor + '0C' },
                ]}
                onPress={() => handleSelectTrack(t.id)}
                activeOpacity={0.85}
              >
                <View style={styles.trackCardTop}>
                  <Text style={styles.trackEmoji}>{t.emoji}</Text>
                  <View
                    style={[
                      styles.pill,
                      { backgroundColor: isSel ? t.accentColor : '#E2E8F0' },
                    ]}
                  >
                    <Text style={[styles.pillText, { color: isSel ? '#fff' : '#475569' }]}>
                      {isSel ? 'ACTIVE' : 'SELECT'}
                    </Text>
                  </View>
                </View>
                <Text style={styles.trackName}>{t.name}</Text>
                <Text style={styles.trackSub} numberOfLines={2}>{t.subtitle}</Text>
                <Text style={[styles.trackMeta, { color: t.accentColor }]}>
                  ≥{t.targetAccuracyPct}% · ≤{t.targetPaceSec}s/Q
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {active && (
          <>
            {/* Benchmark strip */}
            <View style={[styles.heroCard, { backgroundColor: active.accentColor }]}>
              <Text style={styles.heroLabel}>TARGET BAR · {active.name.toUpperCase()}</Text>
              <View style={styles.benchRow}>
                <View style={styles.benchBox}>
                  <Text style={styles.benchVal}>≥{active.targetAccuracyPct}%</Text>
                  <Text style={styles.benchLbl}>Accuracy</Text>
                </View>
                <View style={styles.benchBox}>
                  <Text style={styles.benchVal}>≤{active.targetPaceSec}s</Text>
                  <Text style={styles.benchLbl}>Avg / Q</Text>
                </View>
                <View style={styles.benchBox}>
                  <Text style={styles.benchVal}>{active.dailyDrillMinutes}m</Text>
                  <Text style={styles.benchLbl}>Daily Drill</Text>
                </View>
              </View>
              {readiness?.overall.currentAccuracyPct !== null && readiness?.overall.currentAccuracyPct !== undefined ? (
                <View style={styles.currentStrip}>
                  <Text style={styles.currentStripText}>
                    Estimated Readiness: {readiness.overall.currentAccuracyPct}% accuracy
                    {readiness.overall.avgPaceSec ? ` · ${readiness.overall.avgPaceSec}s/Q` : ''}
                    {readiness.overall.liftPct !== null && readiness.overall.liftPct !== 0
                      ? ` (${readiness.overall.liftPct > 0 ? '+' : ''}${readiness.overall.liftPct}% vs baseline)`
                      : ''}
                  </Text>
                </View>
              ) : (
                <View style={styles.currentStrip}>
                  <Text style={styles.currentStripText}>
                    No baseline yet — run the {active.diagnosticMinutes}-min timed diagnostic to see your exact gaps.
                  </Text>
                </View>
              )}
            </View>

            {/* Primary loop action buttons */}
            <View style={styles.actionGrid}>
              <TouchableOpacity
                style={[styles.primaryBtn, { backgroundColor: active.accentColor }]}
                onPress={() => navigation.navigate('DiagnosticRunner', { trackId: active.id })}
              >
                <Text style={styles.primaryBtnText}>
                  {readiness?.hasDiagnostic ? '↻ Retake Timed Diagnostic' : '⏱ Start Timed Diagnostic'}
                </Text>
                <Text style={styles.primaryBtnSub}>
                  {active.diagnosticQuestionCount} Qs · auto-saves every click
                </Text>
              </TouchableOpacity>

              <View style={styles.secondaryRow}>
                <TouchableOpacity
                  style={styles.secondaryCard}
                  onPress={() => navigation.navigate('MicroDrillPlayer', { trackId: active.id })}
                >
                  <Text style={styles.secEmoji}>🎯</Text>
                  <Text style={styles.secTitle}>Daily Drill</Text>
                  <Text style={styles.secSub}>Weak spot + Twin Q</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.secondaryCard}
                  onPress={() => navigation.navigate('WorkplaceStudio', { trackId: active.id })}
                >
                  <Text style={styles.secEmoji}>📝</Text>
                  <Text style={styles.secTitle}>Task Studio</Text>
                  <Text style={styles.secSub}>Memo + Data table</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.secondaryCard}
                  onPress={() => navigation.navigate('VoiceInterview', { trackId: active.id })}
                >
                  <Text style={styles.secEmoji}>🎙️</Text>
                  <Text style={styles.secTitle}>Voice Sim</Text>
                  <Text style={styles.secSub}>5-min feedback</Text>
                </TouchableOpacity>
              </View>
            </View>

            <TouchableOpacity
              style={[styles.sectionCard, { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }]}
              onPress={() => navigation.navigate('PrepProgress')}
            >
              <Text style={[styles.sectionTitle, { marginBottom: 0 }]}>Readiness & reminders</Text>
              <Text style={{ fontSize: 13, fontWeight: '700', color: active.accentColor }}>Open →</Text>
            </TouchableOpacity>

            {/* What you must pass */}
            <View style={styles.sectionCard}>
              <Text style={styles.sectionTitle}>Hurdles in This Track</Text>
              {active.hurdles.map((h, i) => (
                <View key={i} style={styles.listRow}>
                  <Text style={[styles.listNum, { color: active.accentColor }]}>{i + 1}</Text>
                  <Text style={styles.listText}>{h}</Text>
                </View>
              ))}
            </View>

            {/* What eliminates most candidates */}
            <View style={styles.warnCard}>
              <Text style={styles.warnTitle}>⚠️ What Eliminates Most Candidates</Text>
              {active.eliminators.map((e, i) => (
                <View key={i} style={styles.listRow}>
                  <Text style={styles.warnDot}>•</Text>
                  <Text style={styles.warnText}>{e}</Text>
                </View>
              ))}
            </View>

            {/* XR Roadmap note (transparent, Phase 2) */}
            <View style={styles.noteCard}>
              <Text style={styles.noteTitle}>{active.phaseNote}</Text>
              <Text style={styles.noteText}>{active.xrRoadmapNote}</Text>
              <Text style={styles.disclaimerText}>
                All scores are estimated practice readiness calibrated to public competency standards — never a hiring guarantee or employer affiliation.
              </Text>
            </View>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#F8FAFC' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12 },
  loadingText: { fontSize: 13, color: '#64748B' },
  scroll: { padding: 20, paddingBottom: 48 },

  kicker: { fontSize: 11, fontWeight: '800', color: '#1D4ED8', letterSpacing: 1, marginBottom: 4 },
  title: { fontSize: 26, fontWeight: '800', color: '#0F172A', letterSpacing: -0.5, marginBottom: 6 },
  sub: { fontSize: 13, color: '#475569', lineHeight: 20, marginBottom: 18 },

  errorBox: { backgroundColor: '#FEF2F2', borderRadius: 12, padding: 12, marginBottom: 12 },
  errorText: { fontSize: 12, color: '#DC2626' },

  trackRow: { flexDirection: 'row', gap: 10, marginBottom: 16 },
  trackCard: {
    flex: 1,
    backgroundColor: '#fff',
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    borderRadius: 16,
    padding: 12,
  },
  trackCardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  trackEmoji: { fontSize: 22 },
  pill: { paddingHorizontal: 7, paddingVertical: 2, borderRadius: 999 },
  pillText: { fontSize: 9, fontWeight: '800', letterSpacing: 0.5 },
  trackName: { fontSize: 13, fontWeight: '800', color: '#0F172A', marginBottom: 4 },
  trackSub: { fontSize: 11, color: '#64748B', lineHeight: 15, marginBottom: 8 },
  trackMeta: { fontSize: 11, fontWeight: '700' },

  heroCard: { borderRadius: 18, padding: 18, marginBottom: 14 },
  heroLabel: { fontSize: 10, fontWeight: '800', color: 'rgba(255,255,255,0.8)', letterSpacing: 0.8, marginBottom: 12 },
  benchRow: { flexDirection: 'row', gap: 10 },
  benchBox: {
    flex: 1,
    backgroundColor: 'rgba(255,255,255,0.16)',
    borderRadius: 12,
    paddingVertical: 10,
    alignItems: 'center',
  },
  benchVal: { fontSize: 20, fontWeight: '800', color: '#fff' },
  benchLbl: { fontSize: 11, color: 'rgba(255,255,255,0.85)', marginTop: 2 },
  currentStrip: {
    marginTop: 12,
    backgroundColor: 'rgba(15,23,42,0.2)',
    borderRadius: 10,
    padding: 10,
  },
  currentStripText: { fontSize: 12, color: '#fff', fontWeight: '600' },

  actionGrid: { gap: 10, marginBottom: 16 },
  primaryBtn: { borderRadius: 14, paddingVertical: 15, paddingHorizontal: 18, alignItems: 'center' },
  primaryBtnText: { fontSize: 15, fontWeight: '800', color: '#fff' },
  primaryBtnSub: { fontSize: 11, color: 'rgba(255,255,255,0.85)', marginTop: 2 },

  secondaryRow: { flexDirection: 'row', gap: 8 },
  secondaryCard: {
    flex: 1,
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 14,
    padding: 12,
    alignItems: 'center',
  },
  secEmoji: { fontSize: 20, marginBottom: 4 },
  secTitle: { fontSize: 12, fontWeight: '800', color: '#0F172A' },
  secSub: { fontSize: 10, color: '#64748B', marginTop: 2, textAlign: 'center' },

  sectionCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 16,
    marginBottom: 12,
  },
  sectionTitle: { fontSize: 14, fontWeight: '800', color: '#0F172A', marginBottom: 10 },
  listRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 8, marginBottom: 7 },
  listNum: { fontSize: 12, fontWeight: '800', width: 18 },
  listText: { flex: 1, fontSize: 12.5, color: '#334155', lineHeight: 18 },

  warnCard: {
    backgroundColor: '#FFFBEB',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#FDE68A',
    padding: 16,
    marginBottom: 12,
  },
  warnTitle: { fontSize: 13.5, fontWeight: '800', color: '#92400E', marginBottom: 8 },
  warnDot: { fontSize: 14, color: '#D97706', fontWeight: '800' },
  warnText: { flex: 1, fontSize: 12.5, color: '#78350F', lineHeight: 18 },

  noteCard: {
    backgroundColor: '#F1F5F9',
    borderRadius: 14,
    padding: 14,
    gap: 4,
  },
  noteTitle: { fontSize: 12, fontWeight: '800', color: '#334155' },
  noteText: { fontSize: 11.5, color: '#475569' },
  disclaimerText: { fontSize: 11, color: '#64748B', marginTop: 4, lineHeight: 16 },
});
