// One exam paper: sit a mock, or practise a topic.
import React, { useCallback, useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { RouteProp, useFocusEffect, useNavigation, useRoute } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { AppStackParamList } from '../../navigation/types';
import CCLoader from '../../components/CCLoader';
import { Exam, getExam } from '../../../config/client';

export default function ExamPaperScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<AppStackParamList>>();
  const { examId, paper: paperKey, paperName } = useRoute<RouteProp<AppStackParamList, 'ExamPaper'>>().params;
  const [exam, setExam] = useState<Exam | null>(null);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try {
      setExam(await getExam(examId));
      setError('');
    } catch {
      setError('Could not load this paper. Tap to try again.');
    }
  }, [examId]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const paper = exam?.stages.find((p) => p.type === paperKey);
  const countOf = (topic: string) =>
    exam?.topicCounts?.find((c) => c.paper === paperKey && c.topic === topic)?.count ?? 0;
  const start = (topic?: string) => navigation.navigate('ExamTest', { examId, paper: paperKey, paperName, topic });

  if (!paper && !error) {
    return <SafeAreaView style={s.safe}><CCLoader message="Loading paper…" /></SafeAreaView>;
  }

  return (
    <SafeAreaView style={s.safe}>
      <ScrollView contentContainerStyle={s.scroll}>
        <View style={s.top}>
          <TouchableOpacity onPress={() => navigation.goBack()}><Text style={s.link}>← Back</Text></TouchableOpacity>
          <TouchableOpacity onPress={() => navigation.navigate('ExamHistory', { companyId: examId, stageType: paperKey })}>
            <Text style={s.link}>My progress</Text>
          </TouchableOpacity>
        </View>
        <Text style={s.title}>{paperName}</Text>
        {error !== '' && <TouchableOpacity onPress={load}><Text style={s.error}>{error}</Text></TouchableOpacity>}

        {paper && (
          <>
            <View style={s.mock}>
              <Text style={s.mockTitle}>Timed mock</Text>
              <Text style={s.mockText}>
                {paper.mock.questions} multiple-choice questions in {paper.mock.minutes} minutes, spread across the topics like the syllabus. Answers are shown at the end.
              </Text>
              <TouchableOpacity style={s.mockBtn} onPress={() => start()} activeOpacity={0.85}>
                <Text style={s.mockBtnText}>Start mock</Text>
              </TouchableOpacity>
            </View>

            <Text style={s.sec}>PRACTISE BY TOPIC</Text>
            {paper.topics.map((t) => {
              const count = countOf(t.name);
              return (
                <TouchableOpacity
                  key={t.name} style={s.topic} disabled={!count} activeOpacity={0.8} onPress={() => start(t.name)}
                >
                  <View style={{ flex: 1 }}>
                    <Text style={[s.topicName, !count && s.muted]}>{t.name}</Text>
                    <Text style={s.topicMeta}>
                      {t.weight}% of the syllabus · {count ? `${count} question${count === 1 ? '' : 's'}` : 'no questions yet'}
                    </Text>
                  </View>
                  {count > 0 && <Text style={s.link}>→</Text>}
                </TouchableOpacity>
              );
            })}
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#F8FAFC' },
  scroll: { padding: 20, paddingBottom: 48 },
  top: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 16 },
  link: { fontSize: 14, fontWeight: '600', color: '#1D4ED8' },
  title: { fontSize: 26, fontWeight: '800', color: '#0F172A', marginBottom: 16 },
  error: { fontSize: 13, color: '#DC2626' },
  mock: { backgroundColor: '#1D4ED8', borderRadius: 20, padding: 20, marginBottom: 24 },
  mockTitle: { fontSize: 18, fontWeight: '800', color: '#fff', marginBottom: 6 },
  mockText: { fontSize: 13, color: '#DBEAFE', lineHeight: 20, marginBottom: 16 },
  mockBtn: { backgroundColor: '#fff', borderRadius: 999, paddingVertical: 13, alignItems: 'center' },
  mockBtnText: { fontSize: 14, fontWeight: '700', color: '#1D4ED8' },
  sec: { fontSize: 11, fontWeight: '700', color: '#64748B', letterSpacing: 1, marginBottom: 10 },
  topic: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: '#fff', borderWidth: 1, borderColor: '#E2E8F0', borderRadius: 14, padding: 14, marginBottom: 8 },
  topicName: { fontSize: 14, fontWeight: '600', color: '#0F172A', marginBottom: 2 },
  muted: { color: '#64748B' },
  topicMeta: { fontSize: 12, color: '#64748B' },
});
