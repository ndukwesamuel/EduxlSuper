// ─── WorkplaceStudioScreen.tsx (MVP Screen 5) ────────────────────
// Practical Workplace Task Studio:
//   1. Mini Workplace Memo / Escalation Task (60–150 words)
//   2. Quick Business / Field Data Anomaly Task (table + 3-bullet plan)
// Graded against visible transparent checklist rubrics + Flag button.

import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import type { AppStackParamList } from '../../navigation/types';
import {
  getPrepTrackBlueprint,
  submitPrepDataTask,
  submitPrepMemo,
  type PracticalResult,
  type TrackBlueprint,
  type TrackId,
} from '../../services/prepClient';
import { useActiveTrack } from '../../hooks/useActiveTrack';
import FlagAnswerButton from '../../components/prep/FlagAnswerButton';

type Route = RouteProp<AppStackParamList, 'WorkplaceStudio'>;

export default function WorkplaceStudioScreen() {
  const navigation = useNavigation<any>();
  const route = useRoute<Route>();
  const activeTrack = useActiveTrack(route.params?.trackId);
  const trackId: TrackId = activeTrack ?? 'graduate-trainee';

  const [bp, setBp] = useState<TrackBlueprint | null>(null);
  const [tab, setTab] = useState<'memo' | 'data'>('memo');
  const [memoIdx, setMemoIdx] = useState(0);
  const [dataIdx, setDataIdx] = useState(0);
  const [memoText, setMemoText] = useState('');
  const [anomaliesText, setAnomaliesText] = useState('');
  const [recsText, setRecsText] = useState('');
  const [memoResult, setMemoResult] = useState<PracticalResult | null>(null);
  const [dataResult, setDataResult] = useState<PracticalResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [grading, setGrading] = useState(false);
  const [error, setError] = useState('');

  const pickMemo = (i: number) => {
    setMemoIdx(i);
    setMemoText('');
    setMemoResult(null);
    setError('');
  };
  const pickData = (i: number) => {
    setDataIdx(i);
    setAnomaliesText('');
    setRecsText('');
    setDataResult(null);
    setError('');
  };

  useEffect(() => {
    if (!activeTrack) return;
    setLoading(true);
    pickMemo(0);
    pickData(0);
    getPrepTrackBlueprint(trackId)
      .then(setBp)
      .catch(() => setError('Could not load workplace tasks.'))
      .finally(() => setLoading(false));
  }, [activeTrack]);

  if (loading) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.center}>
          <ActivityIndicator size="large" color="#1D4ED8" />
        </View>
      </SafeAreaView>
    );
  }

  const memoTask = bp?.memoTasks[memoIdx];
  const dataTask = bp?.dataTasks[dataIdx];
  const wordCount = memoText.trim() ? memoText.trim().split(/\s+/).length : 0;

  const handleGradeMemo = async () => {
    if (!memoTask) return;
    setError('');
    setGrading(true);
    try {
      const res = await submitPrepMemo(trackId, memoTask.id, memoText);
      setMemoResult(res);
    } catch (e: any) {
      setError(e?.response?.data?.message ?? 'Write a brief response before grading.');
    } finally {
      setGrading(false);
    }
  };

  const handleGradeData = async () => {
    if (!dataTask) return;
    setError('');
    setGrading(true);
    try {
      const res = await submitPrepDataTask(trackId, dataTask.id, anomaliesText, recsText);
      setDataResult(res);
    } catch (e: any) {
      setError(e?.response?.data?.message ?? 'Enter both anomalies and recommendations.');
    } finally {
      setGrading(false);
    }
  };

  const renderRubricResult = (res: PracticalResult, targetId: string) => (
    <View style={styles.resultCard}>
      <View style={styles.resultTop}>
        <Text style={styles.resultKicker}>RUBRIC-GRADED RESULT</Text>
        <Text style={[styles.scoreBadge, { color: res.scorePct >= 75 ? '#059669' : '#D97706' }]}>
          {res.scorePct}%
        </Text>
      </View>
      <Text style={styles.summaryText}>{res.summaryFeedback}</Text>

      {res.rubric.map((item) => (
        <View key={item.key} style={styles.rubricRow}>
          <Text style={{ fontSize: 14 }}>{item.passed ? '✅' : '⚠️'}</Text>
          <View style={{ flex: 1 }}>
            <Text style={styles.rubricTitle}>
              {item.label} ({item.score}/{item.maxPoints})
            </Text>
            <Text style={styles.rubricNote}>{item.note}</Text>
          </View>
        </View>
      ))}

      {res.modelOutline && (
        <View style={styles.modelBox}>
          <Text style={styles.modelLabel}>MODEL OUTLINE</Text>
          <Text style={styles.modelText}>{res.modelOutline}</Text>
        </View>
      )}

      <FlagAnswerButton
        trackId={trackId}
        targetType="rubric_feedback"
        targetId={targetId}
        snapshot={{ scorePct: res.scorePct, summaryFeedback: res.summaryFeedback }}
      />
    </View>
  );

  const renderPicker = (tasks: { id: string; title: string }[], current: number, onPick: (i: number) => void) => (
    <View style={styles.picker}>
      {tasks.map((t, i) => (
        <TouchableOpacity
          key={t.id}
          style={[styles.pick, i === current && styles.pickActive]}
          onPress={() => i !== current && onPick(i)}
          disabled={grading}
          accessibilityLabel={`Scenario ${i + 1}: ${t.title}`}
        >
          <Text style={[styles.pickText, i === current && { color: '#1D4ED8' }]}>Scenario {i + 1}</Text>
        </TouchableOpacity>
      ))}
    </View>
  );

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Text style={styles.backText}>← Back</Text>
        </TouchableOpacity>
        <Text style={styles.kicker}>PRACTICAL STUDIO · {bp?.name.toUpperCase()}</Text>
        <Text style={styles.title}>Workplace Task Studio</Text>

        <View style={styles.tabs}>
          <TouchableOpacity
            style={[styles.tab, tab === 'memo' && styles.tabActive]}
            onPress={() => { setTab('memo'); setError(''); }}
          >
            <Text style={[styles.tabText, tab === 'memo' && styles.tabTextActive]}>✉️ Escalation Memo</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.tab, tab === 'data' && styles.tabActive]}
            onPress={() => { setTab('data'); setError(''); }}
          >
            <Text style={[styles.tabText, tab === 'data' && styles.tabTextActive]}>📊 Data Anomaly</Text>
          </TouchableOpacity>
        </View>

        {error ? <Text style={styles.errorText}>{error}</Text> : null}

        {tab === 'memo' && bp && memoTask && (
          <>
            {renderPicker(bp.memoTasks, memoIdx, pickMemo)}
            <View style={styles.card}>
              <Text style={styles.cardTitle}>{memoTask.title}</Text>
              <Text style={styles.contextText}>{memoTask.context}</Text>
              <View style={styles.promptBox}>
                <Text style={styles.promptText}>{memoTask.prompt}</Text>
              </View>

              <Text style={styles.rubricPreviewLabel}>VISIBLE GRADING RUBRIC (100 pts)</Text>
              {memoTask.rubric.map((r) => (
                <Text key={r.key} style={styles.rubricPreviewItem}>
                  • <Text style={{ fontWeight: '700' }}>{r.label}</Text> ({r.maxPoints}pt): {r.description}
                </Text>
              ))}
            </View>

            <View style={styles.card}>
              <View style={styles.labelRow}>
                <Text style={styles.inputLabel}>Your Memo</Text>
                <Text style={[styles.wordBadge, wordCount >= memoTask.minWords && wordCount <= memoTask.maxWords && { color: '#059669' }]}>
                  {wordCount} / {memoTask.minWords}–{memoTask.maxWords} words
                </Text>
              </View>
              <TextInput
                style={styles.textArea}
                placeholder="Write a crisp, action-first escalation memo here…"
                placeholderTextColor="#94A3B8"
                value={memoText}
                onChangeText={setMemoText}
                multiline
              />
              <TouchableOpacity
                style={[styles.primaryBtn, grading && { opacity: 0.6 }]}
                disabled={grading}
                onPress={handleGradeMemo}
              >
                <Text style={styles.primaryBtnText}>{grading ? 'Grading against rubric…' : 'Grade Against Checklist'}</Text>
              </TouchableOpacity>
            </View>

            {memoResult && renderRubricResult(memoResult, memoResult.attemptId)}
          </>
        )}

        {tab === 'data' && bp && dataTask && (
          <>
            {renderPicker(bp.dataTasks, dataIdx, pickData)}
            <View style={styles.card}>
              <Text style={styles.cardTitle}>{dataTask.title}</Text>
              <Text style={styles.contextText}>{dataTask.context}</Text>

              <ScrollView horizontal showsHorizontalScrollIndicator style={{ marginVertical: 10 }}>
                <View style={styles.table}>
                  <View style={styles.tRowHead}>
                    {dataTask.columns.map((c) => (
                      <Text key={c} style={styles.tHeadCell}>{c}</Text>
                    ))}
                  </View>
                  {dataTask.rows.map((row, ri) => (
                    <View key={ri} style={[styles.tRow, ri % 2 === 1 && { backgroundColor: '#F8FAFC' }]}>
                      {row.map((cell, ci) => (
                        <Text key={ci} style={[styles.tCell, ci === 0 && { fontWeight: '800' }]}>
                          {String(cell)}
                        </Text>
                      ))}
                    </View>
                  ))}
                </View>
              </ScrollView>

              <View style={styles.promptBox}>
                <Text style={styles.promptText}>{dataTask.prompt}</Text>
              </View>
            </View>

            <View style={styles.card}>
              <Text style={styles.inputLabel}>2 Key Anomalies You Spotted</Text>
              <TextInput
                style={[styles.textArea, { minHeight: 90, marginBottom: 12 }]}
                placeholder="1) Name the unit/site + exact numbers…&#10;2) Name the second anomaly…"
                placeholderTextColor="#94A3B8"
                value={anomaliesText}
                onChangeText={setAnomaliesText}
                multiline
              />
              <Text style={styles.inputLabel}>3-Bullet Executive Recommendation</Text>
              <TextInput
                style={[styles.textArea, { minHeight: 100 }]}
                placeholder="• Action 1 + owner&#10;• Action 2 + owner&#10;• Action 3 + timeline"
                placeholderTextColor="#94A3B8"
                value={recsText}
                onChangeText={setRecsText}
                multiline
              />
              <TouchableOpacity
                style={[styles.primaryBtn, grading && { opacity: 0.6 }]}
                disabled={grading}
                onPress={handleGradeData}
              >
                <Text style={styles.primaryBtnText}>{grading ? 'Grading analysis…' : 'Grade Data Analysis'}</Text>
              </TouchableOpacity>
            </View>

            {dataResult && renderRubricResult(dataResult, dataResult.attemptId)}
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
  backText: { fontSize: 13, fontWeight: '700', color: '#1D4ED8', marginBottom: 12 },
  kicker: { fontSize: 10, fontWeight: '800', color: '#64748B', letterSpacing: 1, marginBottom: 4 },
  title: { fontSize: 24, fontWeight: '800', color: '#0F172A', marginBottom: 14 },

  tabs: { flexDirection: 'row', gap: 8, marginBottom: 14 },
  tab: { flex: 1, paddingVertical: 11, borderRadius: 12, borderWidth: 1, borderColor: '#E2E8F0', backgroundColor: '#fff', alignItems: 'center' },
  tabActive: { backgroundColor: '#0F172A', borderColor: '#0F172A' },
  tabText: { fontSize: 12.5, fontWeight: '700', color: '#475569' },
  tabTextActive: { color: '#fff' },

  picker: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 12 },
  pick: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 999, borderWidth: 1, borderColor: '#CBD5E1', backgroundColor: '#fff' },
  pickActive: { borderColor: '#1D4ED8', backgroundColor: '#EFF6FF' },
  pickText: { fontSize: 12, fontWeight: '700', color: '#475569' },

  errorText: { fontSize: 12.5, color: '#DC2626', marginBottom: 10 },
  card: { backgroundColor: '#fff', borderRadius: 16, borderWidth: 1, borderColor: '#E2E8F0', padding: 16, marginBottom: 14 },
  cardTitle: { fontSize: 16, fontWeight: '800', color: '#0F172A', marginBottom: 6 },
  contextText: { fontSize: 13, color: '#334155', lineHeight: 19, marginBottom: 10 },
  promptBox: { backgroundColor: '#EFF6FF', borderRadius: 10, padding: 12, marginBottom: 10 },
  promptText: { fontSize: 12.5, fontWeight: '600', color: '#1E3A8A', lineHeight: 18 },

  rubricPreviewLabel: { fontSize: 10, fontWeight: '800', color: '#64748B', letterSpacing: 0.7, marginBottom: 6 },
  rubricPreviewItem: { fontSize: 12, color: '#475569', lineHeight: 17, marginBottom: 3 },

  labelRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 },
  inputLabel: { fontSize: 12.5, fontWeight: '800', color: '#0F172A', marginBottom: 6 },
  wordBadge: { fontSize: 11, fontWeight: '700', color: '#64748B' },
  textArea: {
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 12,
    padding: 12,
    minHeight: 135,
    fontSize: 13.5,
    color: '#0F172A',
    textAlignVertical: 'top',
    marginBottom: 12,
    backgroundColor: '#F8FAFC',
  },

  primaryBtn: { backgroundColor: '#1D4ED8', borderRadius: 12, paddingVertical: 14, alignItems: 'center' },
  primaryBtnText: { fontSize: 14, fontWeight: '800', color: '#fff' },

  table: { borderWidth: 1, borderColor: '#E2E8F0', borderRadius: 10, overflow: 'hidden' },
  tRowHead: { flexDirection: 'row', backgroundColor: '#0F172A' },
  tHeadCell: { width: 92, padding: 8, fontSize: 11, fontWeight: '800', color: '#fff' },
  tRow: { flexDirection: 'row', borderTopWidth: 1, borderTopColor: '#E2E8F0', backgroundColor: '#fff' },
  tCell: { width: 92, padding: 8, fontSize: 11.5, color: '#334155' },

  resultCard: { backgroundColor: '#fff', borderRadius: 16, borderWidth: 1.5, borderColor: '#93C5FD', padding: 16, marginBottom: 16 },
  resultTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 },
  resultKicker: { fontSize: 10, fontWeight: '800', color: '#1D4ED8', letterSpacing: 0.8 },
  scoreBadge: { fontSize: 22, fontWeight: '800' },
  summaryText: { fontSize: 13.5, fontWeight: '600', color: '#0F172A', lineHeight: 19, marginBottom: 12 },
  rubricRow: { flexDirection: 'row', gap: 8, alignItems: 'flex-start', marginBottom: 8 },
  rubricTitle: { fontSize: 12.5, fontWeight: '800', color: '#0F172A' },
  rubricNote: { fontSize: 12, color: '#475569', lineHeight: 17 },
  modelBox: { backgroundColor: '#ECFDF5', borderRadius: 10, padding: 12, marginTop: 8 },
  modelLabel: { fontSize: 10, fontWeight: '800', color: '#065F46', letterSpacing: 0.7, marginBottom: 3 },
  modelText: { fontSize: 12, color: '#064E3B', lineHeight: 17 },
});
