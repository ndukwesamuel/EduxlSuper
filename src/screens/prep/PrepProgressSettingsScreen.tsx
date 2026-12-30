// ─── PrepProgressSettingsScreen.tsx (MVP Screen 7) ───────────────
// Live Baseline → Current → Target readiness curve, shareable progress
// card (copy link/summary), and WhatsApp/SMS daily nudge opt-in.

import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  Share,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import * as Clipboard from 'expo-clipboard';
import {
  getPrepReadiness,
  updatePrepSettings,
  type ReadinessPayload,
  type TrackId,
} from '../../services/prepClient';
import { rememberActiveTrack } from '../../hooks/useActiveTrack';
import { ROOT_URL } from '../../../config/api';

const STATUS_STYLE = {
  ready: { bg: '#ECFDF5', color: '#059669', label: 'READY' },
  developing: { bg: '#FFFBEB', color: '#D97706', label: 'DEVELOPING' },
  weak: { bg: '#FEF2F2', color: '#DC2626', label: 'WEAK' },
};

export default function PrepProgressSettingsScreen() {
  const navigation = useNavigation<any>();
  const [data, setData] = useState<ReadinessPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [whatsappOptIn, setWhatsappOptIn] = useState(false);
  const [whatsappPhone, setWhatsappPhone] = useState('');
  const [smsFallback, setSmsFallback] = useState(false);
  const [nudgeTimeWAT, setNudgeTimeWAT] = useState('07:30');
  const [saveMsg, setSaveMsg] = useState('');
  const [saving, setSaving] = useState(false);

  const load = async (trackId?: TrackId) => {
    try {
      const r = await getPrepReadiness(trackId);
      setData(r);
      setWhatsappOptIn(r.settings.whatsappOptIn);
      setWhatsappPhone(r.settings.whatsappPhone);
      setSmsFallback(r.settings.smsFallback);
      setNudgeTimeWAT(r.settings.nudgeTimeWAT || '07:30');
    } catch {
      // ignore offline
    }
  };

  useFocusEffect(
    useCallback(() => {
      load().finally(() => setLoading(false));
    }, []),
  );

  const handleSave = async () => {
    setSaving(true);
    setSaveMsg('');
    try {
      await updatePrepSettings({ whatsappOptIn, whatsappPhone, smsFallback, nudgeTimeWAT });
      setSaveMsg('✓ Nudge settings saved.');
      setTimeout(() => setSaveMsg(''), 3000);
    } catch (e: any) {
      setSaveMsg(e?.response?.data?.message ?? 'Could not save settings right now.');
    } finally {
      setSaving(false);
    }
  };

  const shareUrl = data ? `${ROOT_URL}/api/v1/prep/share/${data.settings.shareToken}` : '';

  const handleShare = async () => {
    if (!data) return;
    const summary = `EduXL Estimated Practice Readiness (${data.track.name}): ${
      data.overall.currentAccuracyPct ?? 0
    }% accuracy vs ${data.overall.targetAccuracyPct}% target${
      data.overall.avgPaceSec ? ` · ${data.overall.avgPaceSec}s/Q` : ''
    }.\nSnapshot: ${shareUrl}`;
    try {
      await Share.share({ message: summary });
    } catch {
      await Clipboard.setStringAsync(summary).catch(() => {});
      setSaveMsg('✓ Progress snapshot copied to clipboard.');
    }
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.center}>
          <ActivityIndicator size="large" color="#1D4ED8" />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={async () => {
              setRefreshing(true);
              await load();
              setRefreshing(false);
            }}
          />
        }
      >
        <TouchableOpacity onPress={() => navigation.goBack()} hitSlop={12}>
          <Text style={{ fontSize: 13, fontWeight: '700', color: '#1D4ED8', marginBottom: 12 }}>← Back</Text>
        </TouchableOpacity>
        <Text style={styles.kicker}>HABIT & PROOF LOOP</Text>
        <Text style={styles.title}>Readiness & Nudge Settings</Text>

        {data && (
          <>
            {/* Track quick-switch */}
            <View style={styles.switchRow}>
              {(['graduate-trainee', 'vocational-health'] as TrackId[]).map((tid) => {
                const active = data.track.id === tid;
                return (
                  <TouchableOpacity
                    key={tid}
                    style={[styles.trackPill, active && styles.trackPillActive]}
                    onPress={async () => {
                      rememberActiveTrack(tid);
                      await updatePrepSettings({ activeTrackId: tid }).catch(() => {});
                      await load(tid);
                    }}
                  >
                    <Text style={[styles.trackPillText, active && { color: '#fff' }]}>
                      {tid === 'graduate-trainee' ? '💼 Office / GT' : '🩺 Health / Trades'}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* Overall Baseline -> Current -> Target */}
            <View style={styles.heroCard}>
              <Text style={styles.heroLabel}>BASELINE → CURRENT → TARGET</Text>
              <View style={styles.curveRow}>
                <View style={styles.curveCol}>
                  <Text style={styles.curveVal}>
                    {data.overall.baselineAccuracyPct !== null ? `${data.overall.baselineAccuracyPct}%` : '—'}
                  </Text>
                  <Text style={styles.curveLbl}>Baseline</Text>
                </View>
                <Text style={styles.arrow}>→</Text>
                <View style={styles.curveCol}>
                  <Text style={[styles.curveVal, { color: '#60A5FA' }]}>
                    {data.overall.currentAccuracyPct !== null ? `${data.overall.currentAccuracyPct}%` : '—'}
                  </Text>
                  <Text style={styles.curveLbl}>Current</Text>
                </View>
                <Text style={styles.arrow}>→</Text>
                <View style={styles.curveCol}>
                  <Text style={[styles.curveVal, { color: '#34D399' }]}>
                    {data.overall.targetAccuracyPct}%
                  </Text>
                  <Text style={styles.curveLbl}>Target</Text>
                </View>
              </View>
              <Text style={styles.paceSummary}>
                Pace: {data.overall.avgPaceSec !== null ? `${data.overall.avgPaceSec}s/Q` : '—'} (target ≤{data.overall.targetPaceSec}s/Q)
                {data.overall.liftPct !== null ? ` · Lift: ${data.overall.liftPct >= 0 ? '+' : ''}${data.overall.liftPct}%` : ''}
              </Text>
              <Text style={styles.practicalSummary}>
                Applied sims done: {data.practicalCounts.memo} memo · {data.practicalCounts.data} data · {data.practicalCounts.voice} voice
              </Text>
            </View>

            {/* Per-competency curve bars */}
            <View style={styles.card}>
              <Text style={styles.cardTitle}>Competency Mastery</Text>
              {data.competencies.map((c) => {
                const st = STATUS_STYLE[c.status];
                return (
                  <View key={c.key} style={styles.compRow}>
                    <View style={styles.compHeader}>
                      <Text style={styles.compName}>{c.label}</Text>
                      <View style={[styles.statusBadge, { backgroundColor: st.bg }]}>
                        <Text style={[styles.statusText, { color: st.color }]}>{st.label}</Text>
                      </View>
                    </View>
                    <View style={styles.barTrack}>
                      {c.baselineAccuracyPct !== null && (
                        <View style={[styles.baselineMark, { left: `${Math.min(98, c.baselineAccuracyPct)}%` as any }]} />
                      )}
                      <View
                        style={[
                          styles.barFill,
                          {
                            width: `${Math.min(100, c.currentAccuracyPct ?? 0)}%` as any,
                            backgroundColor: st.color,
                          },
                        ]}
                      />
                      <View style={[styles.targetMark, { left: `${Math.min(98, c.targetAccuracyPct)}%` as any }]} />
                    </View>
                    <Text style={styles.compMeta}>
                      Base {c.baselineAccuracyPct ?? '—'}% · Now {c.currentAccuracyPct ?? '—'}% · Target {c.targetAccuracyPct}%
                      {c.currentPaceSec !== null ? ` · ${c.currentPaceSec}s/Q` : ''}
                    </Text>
                  </View>
                );
              })}

              {!data.hasDiagnostic && (
                <TouchableOpacity
                  style={styles.ctaInline}
                  onPress={() => navigation.navigate('DiagnosticRunner', { trackId: data.track.id })}
                >
                  <Text style={styles.ctaInlineText}>Take your diagnostic to set a baseline →</Text>
                </TouchableOpacity>
              )}
            </View>

            {/* Shareable progress card */}
            <View style={styles.card}>
              <Text style={styles.cardTitle}>Shareable Progress Card</Text>
              <Text style={styles.cardSub}>
                Share a read-only readiness snapshot with mentors, study groups, or family (never shows your email or phone).
              </Text>
              <TouchableOpacity style={styles.shareBtn} onPress={handleShare}>
                <Text style={styles.shareBtnText}>📤 Share / Copy Progress Snapshot</Text>
              </TouchableOpacity>
            </View>

            {/* WhatsApp / SMS daily nudge settings */}
            <View style={styles.card}>
              <Text style={styles.cardTitle}>Daily WhatsApp / SMS Nudge</Text>
              <Text style={styles.cardSub}>
                Example: &quot;Today&apos;s 12-min drill: 6 ratio &amp; table traps. Goal: beat {data.overall.targetPaceSec}s avg.&quot;
              </Text>

              <View style={styles.toggleRow}>
                <Text style={styles.toggleLabel}>Enable daily WhatsApp nudge</Text>
                <Switch value={whatsappOptIn} onValueChange={setWhatsappOptIn} />
              </View>

              <Text style={styles.inputLabel}>WhatsApp number (+234…)</Text>
              <TextInput
                style={styles.input}
                placeholder="+2348012345678"
                placeholderTextColor="#94A3B8"
                keyboardType="phone-pad"
                value={whatsappPhone}
                onChangeText={setWhatsappPhone}
              />

              <Text style={styles.inputLabel}>Preferred time (WAT, HH:MM)</Text>
              <TextInput
                style={styles.input}
                placeholder="07:30"
                placeholderTextColor="#94A3B8"
                value={nudgeTimeWAT}
                onChangeText={setNudgeTimeWAT}
              />

              <View style={styles.toggleRow}>
                <Text style={styles.toggleLabel}>SMS fallback if WhatsApp unavailable</Text>
                <Switch value={smsFallback} onValueChange={setSmsFallback} />
              </View>

              <TouchableOpacity
                style={[styles.primaryBtn, saving && { opacity: 0.6 }]}
                disabled={saving}
                onPress={handleSave}
              >
                <Text style={styles.primaryBtnText}>{saving ? 'Saving…' : 'Save Nudge Preferences'}</Text>
              </TouchableOpacity>
              {saveMsg ? <Text style={styles.saveMsg}>{saveMsg}</Text> : null}
            </View>

            <Text style={styles.disclaimer}>{data.disclaimer}</Text>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#F8FAFC' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  scroll: { padding: 20, paddingBottom: 48 },

  kicker: { fontSize: 10, fontWeight: '800', color: '#1D4ED8', letterSpacing: 1, marginBottom: 4 },
  title: { fontSize: 24, fontWeight: '800', color: '#0F172A', marginBottom: 14 },

  switchRow: { flexDirection: 'row', gap: 8, marginBottom: 14 },
  trackPill: { flex: 1, paddingVertical: 10, borderRadius: 999, borderWidth: 1, borderColor: '#CBD5E1', backgroundColor: '#fff', alignItems: 'center' },
  trackPillActive: { backgroundColor: '#0F172A', borderColor: '#0F172A' },
  trackPillText: { fontSize: 12, fontWeight: '700', color: '#334155' },

  heroCard: { backgroundColor: '#0F172A', borderRadius: 18, padding: 18, marginBottom: 14 },
  heroLabel: { fontSize: 10, fontWeight: '800', color: '#93C5FD', letterSpacing: 0.9, marginBottom: 12 },
  curveRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 },
  curveCol: { alignItems: 'center', flex: 1 },
  curveVal: { fontSize: 26, fontWeight: '800', color: '#fff' },
  curveLbl: { fontSize: 11, color: '#94A3B8', marginTop: 2 },
  arrow: { fontSize: 18, color: '#64748B', fontWeight: '800' },
  paceSummary: { fontSize: 12, color: '#E2E8F0', fontWeight: '600', textAlign: 'center' },
  practicalSummary: { fontSize: 11, color: '#94A3B8', textAlign: 'center', marginTop: 4 },

  card: { backgroundColor: '#fff', borderRadius: 16, borderWidth: 1, borderColor: '#E2E8F0', padding: 16, marginBottom: 14 },
  cardTitle: { fontSize: 15, fontWeight: '800', color: '#0F172A', marginBottom: 6 },
  cardSub: { fontSize: 12, color: '#64748B', lineHeight: 17, marginBottom: 12 },

  compRow: { marginBottom: 12 },
  compHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 5 },
  compName: { fontSize: 12.5, fontWeight: '700', color: '#1E293B' },
  statusBadge: { paddingHorizontal: 7, paddingVertical: 2, borderRadius: 999 },
  statusText: { fontSize: 9.5, fontWeight: '800' },
  barTrack: { height: 9, backgroundColor: '#E2E8F0', borderRadius: 999, position: 'relative', overflow: 'hidden', marginBottom: 4 },
  barFill: { height: 9, borderRadius: 999 },
  baselineMark: { position: 'absolute', top: 0, bottom: 0, width: 2, backgroundColor: '#64748B', zIndex: 2 },
  targetMark: { position: 'absolute', top: 0, bottom: 0, width: 2, backgroundColor: '#0F172A', zIndex: 3 },
  compMeta: { fontSize: 11, color: '#64748B' },

  ctaInline: { backgroundColor: '#EFF6FF', borderRadius: 10, padding: 10, alignItems: 'center', marginTop: 4 },
  ctaInlineText: { fontSize: 12.5, fontWeight: '700', color: '#1D4ED8' },

  shareBtn: { backgroundColor: '#059669', borderRadius: 12, paddingVertical: 13, alignItems: 'center' },
  shareBtnText: { fontSize: 13.5, fontWeight: '800', color: '#fff' },

  toggleRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginVertical: 8 },
  toggleLabel: { flex: 1, fontSize: 13, fontWeight: '600', color: '#1E293B', paddingRight: 10 },
  inputLabel: { fontSize: 11.5, fontWeight: '700', color: '#475569', marginTop: 8, marginBottom: 4 },
  input: {
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 13.5,
    color: '#0F172A',
    backgroundColor: '#F8FAFC',
  },
  primaryBtn: { backgroundColor: '#1D4ED8', borderRadius: 12, paddingVertical: 13, alignItems: 'center', marginTop: 12 },
  primaryBtnText: { fontSize: 13.5, fontWeight: '800', color: '#fff' },
  saveMsg: { fontSize: 12, fontWeight: '700', color: '#059669', textAlign: 'center', marginTop: 8 },
  disclaimer: { fontSize: 11, color: '#64748B', textAlign: 'center', marginTop: 4 },
});
