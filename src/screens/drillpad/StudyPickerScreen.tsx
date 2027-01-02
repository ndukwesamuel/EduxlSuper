// ─── StudyPickerScreen.tsx ────────────────────────────────────────
// Choose which parts of the material to study: make new questions from them,
// or sit a timed mock exam on them.
import React, { useCallback, useState } from 'react';
import { View, Text, FlatList, TouchableOpacity, StyleSheet, ActivityIndicator, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, useNavigation, useRoute } from '@react-navigation/native';
import { generateFromSections, getSections, StudySection } from '../../../config/client';
import { errorText, getSummary, getTopics, STATUS_COLOR, STATUS_LABEL, Topic } from '../../services/learning';

const idOf = (s: StudySection) => `${s.materialId}:${s.index}`;
const QUIZ_SIZES = [10, 20, 50];
const MOCK_SIZES = [20, 50, 100];

export default function StudyPickerScreen() {
  const navigation = useNavigation<any>();
  const { subjectId, subjectName } = useRoute<any>().params;
  const [sections, setSections] = useState<StudySection[]>([]);
  const [topics, setTopics] = useState<Record<string, Topic>>({});
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [kind, setKind] = useState<'quiz' | 'mock'>('quiz');
  const [size, setSize] = useState(20);

  useFocusEffect(useCallback(() => {
    getSections(subjectId)
      .then(setSections)
      .catch((err) => Alert.alert('Could not load your material', err?.response?.data?.message || 'Check your connection.'))
      .then(() => getTopics(subjectId))
      .then((list) => setTopics(Object.fromEntries((list ?? []).map((t) => [t.id, t]))))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [subjectId]));

  const summary = async (s: StudySection) => {
    try {
      const out = await getSummary(s.materialId, s.index);
      Alert.alert(out.title, `${out.overview}\n\n${out.keyPoints.map((k) => `• ${k}`).join('\n')}`);
    } catch (err) {
      Alert.alert('Could not summarise', errorText(err));
    }
  };

  const toggle = (id: string) =>
    setPicked((old) => {
      const next = new Set(old);
      if (!next.delete(id)) next.add(id);
      return next;
    });

  const start = async () => {
    if (kind === 'mock') {
      return navigation.navigate('DrillSession', {
        subjectId, subjectName, mode: 'exam', count: size, balanced: true, sections: [...picked],
      });
    }
    setBusy(true);
    try {
      const chosen = sections.filter((s) => picked.has(idOf(s))).map((s) => ({ materialId: s.materialId, index: s.index }));
      const data = await generateFromSections(subjectId, size, chosen);
      navigation.navigate('AiQuizSession', { questions: data.questions, subjectId, subjectName });
    } catch (err: any) {
      Alert.alert('Could not make questions', err?.response?.data?.message || err?.message || 'Please try again.');
    } finally {
      setBusy(false);
    }
  };

  const untouched = sections.filter((s) => !s.questionCount).length;

  return (
    <SafeAreaView style={st.safe}>
      <TouchableOpacity onPress={() => navigation.goBack()} style={st.back}>
        <Text style={st.backText}>← {subjectName}</Text>
      </TouchableOpacity>
      <Text style={st.title}>Choose what to study</Text>
      <Text style={st.sub}>
        {loading ? 'Reading your material…'
          : !sections.length ? 'Upload a PDF, image or link first.'
          : `${untouched} of ${sections.length} sections have no questions yet. Pick none to use them all.`}
      </Text>

      {loading ? <ActivityIndicator style={{ marginTop: 40 }} color="#1D4ED8" /> : (
        <FlatList
          data={sections}
          keyExtractor={idOf}
          contentContainerStyle={st.list}
          renderItem={({ item }) => {
            const on = picked.has(idOf(item));
            return (
              <TouchableOpacity style={[st.row, on && st.rowOn]} onPress={() => toggle(idOf(item))}>
                <Text style={st.check}>{on ? '☑' : '☐'}</Text>
                <View style={{ flex: 1 }}>
                  <Text style={st.rowTitle} numberOfLines={2}>{item.title}</Text>
                  <Text style={st.rowMeta} numberOfLines={1}>
                    {item.filename}{item.startPage ? ` · pages ${item.startPage}–${item.endPage}` : ''}
                  </Text>
                  <TouchableOpacity onPress={() => summary(item)} style={{ paddingTop: 6 }}>
                    <Text style={st.summary}>Summary</Text>
                  </TouchableOpacity>
                </View>
                <View style={{ alignItems: 'flex-end' }}>
                  <Text style={[st.badge, !item.questionCount && st.badgeNew]}>
                    {item.questionCount ? `${item.questionCount} Qs` : 'Not covered'}
                  </Text>
                  {topics[idOf(item)] && (
                    <Text style={[st.badge, { color: STATUS_COLOR[topics[idOf(item)].status] }]}>
                      {STATUS_LABEL[topics[idOf(item)].status]}
                    </Text>
                  )}
                </View>
              </TouchableOpacity>
            );
          }}
        />
      )}

      {sections.length > 0 && (
        <View style={st.footer}>
          <View style={st.chips}>
            {(['quiz', 'mock'] as const).map((k) => (
              <TouchableOpacity key={k} style={[st.chip, kind === k && st.chipOn]} onPress={() => { setKind(k); setSize(20); }}>
                <Text style={[st.chipText, kind === k && st.chipTextOn]}>{k === 'quiz' ? 'New questions' : 'Mock exam'}</Text>
              </TouchableOpacity>
            ))}
          </View>
          <View style={st.chips}>
            {(kind === 'quiz' ? QUIZ_SIZES : MOCK_SIZES).map((n) => (
              <TouchableOpacity key={n} style={[st.chip, size === n && st.chipOn]} onPress={() => setSize(n)}>
                <Text style={[st.chipText, size === n && st.chipTextOn]}>{n}</Text>
              </TouchableOpacity>
            ))}
          </View>
          <TouchableOpacity style={[st.go, busy && { opacity: 0.6 }]} onPress={start} disabled={busy}>
            {busy ? <ActivityIndicator color="#fff" /> : (
              <Text style={st.goText}>{kind === 'quiz' ? `Make ${size} questions` : `Start mock exam (${size} min)`}</Text>
            )}
          </TouchableOpacity>
        </View>
      )}
    </SafeAreaView>
  );
}

const st = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#F8FAFC' },
  back: { paddingHorizontal: 20, paddingVertical: 12 },
  backText: { fontSize: 14, fontWeight: '600', color: '#1D4ED8' },
  title: { fontSize: 22, fontWeight: '800', color: '#0F172A', paddingHorizontal: 20 },
  sub: { fontSize: 13, color: '#64748B', paddingHorizontal: 20, marginTop: 4, marginBottom: 12 },
  list: { paddingHorizontal: 20, paddingBottom: 20 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: '#fff', borderWidth: 1, borderColor: '#E2E8F0', borderRadius: 14, padding: 14, marginBottom: 8 },
  rowOn: { borderColor: '#1D4ED8', backgroundColor: '#EEF2FF' },
  check: { fontSize: 20, color: '#1D4ED8' },
  rowTitle: { fontSize: 14, fontWeight: '700', color: '#0F172A' },
  rowMeta: { fontSize: 11, color: '#64748B', marginTop: 2 },
  badge: { fontSize: 11, fontWeight: '700', color: '#059669' },
  badgeNew: { color: '#D97706' },
  summary: { fontSize: 12, fontWeight: '700', color: '#1D4ED8' },
  footer: { padding: 20, borderTopWidth: 1, borderTopColor: '#E2E8F0', gap: 10 },
  chips: { flexDirection: 'row', gap: 8 },
  chip: { flex: 1, paddingVertical: 8, borderRadius: 999, borderWidth: 1, borderColor: '#CBD5E1', alignItems: 'center' },
  chipOn: { backgroundColor: '#0F172A', borderColor: '#0F172A' },
  chipText: { fontSize: 13, fontWeight: '700', color: '#475569' },
  chipTextOn: { color: '#fff' },
  go: { backgroundColor: '#1D4ED8', borderRadius: 999, paddingVertical: 14, alignItems: 'center' },
  goText: { color: '#fff', fontWeight: '700', fontSize: 15 },
});
