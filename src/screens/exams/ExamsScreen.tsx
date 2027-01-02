// Professional exams and their papers.
import React, { useCallback, useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { AppStackParamList } from '../../navigation/types';
import CCLoader from '../../components/CCLoader';
import { Exam, getExams } from '../../../config/client';

export default function ExamsScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<AppStackParamList>>();
  const [exams, setExams] = useState<Exam[] | null>(null);
  const [error, setError] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      setExams(await getExams());
      setError('');
    } catch {
      setError('Could not load the exams. Tap to try again.');
    }
  }, []);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const refresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  if (!exams && !error) {
    return <SafeAreaView style={s.safe}><CCLoader message="Loading exams…" /></SafeAreaView>;
  }

  return (
    <SafeAreaView style={s.safe}>
      <ScrollView
        contentContainerStyle={s.scroll}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor="#1D4ED8" />}
      >
        <TouchableOpacity onPress={() => navigation.goBack()}><Text style={s.back}>← Back</Text></TouchableOpacity>
        <Text style={s.title}>Professional exams</Text>
        <Text style={s.sub}>Choose a paper to practise. This is independent practice material, not made or approved by the exam bodies.</Text>

        {error !== '' && <TouchableOpacity onPress={load}><Text style={s.error}>{error}</Text></TouchableOpacity>}
        {exams?.length === 0 && <Text style={s.sub}>No exams are available yet. Check back soon.</Text>}

        {exams?.map((exam) => (
          <View key={exam.companyId} style={s.exam}>
            <Text style={s.examName}>{exam.emoji} {exam.name}</Text>
            {exam.companyId === 'ican' && (
              <Text style={s.examNote}>
                Foundation level, multiple-choice part. Skills and Professional papers are fully written, so they are not covered here.
              </Text>
            )}
            {exam.stages.map((paper) => {
              const live = paper.status === 'live';
              return (
                <TouchableOpacity
                  key={paper.type}
                  style={[s.card, !live && s.cardOff]}
                  disabled={!live}
                  activeOpacity={0.8}
                  onPress={() => navigation.navigate('ExamPaper', {
                    examId: exam.companyId, paper: paper.type, paperName: paper.name,
                  })}
                >
                  <View style={{ flex: 1 }}>
                    <Text style={[s.cardName, !live && s.muted]}>{paper.name}</Text>
                    <Text style={s.cardMeta}>{live ? `${paper.topics.length} topics and a timed mock` : 'Questions coming soon'}</Text>
                  </View>
                  {live && <Text style={s.cta}>Open →</Text>}
                </TouchableOpacity>
              );
            })}
          </View>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#F8FAFC' },
  scroll: { padding: 20, paddingBottom: 48 },
  back: { fontSize: 14, fontWeight: '600', color: '#1D4ED8', marginBottom: 16 },
  title: { fontSize: 26, fontWeight: '800', color: '#0F172A', marginBottom: 6 },
  sub: { fontSize: 13, color: '#475569', lineHeight: 20 },
  error: { fontSize: 13, color: '#DC2626', marginTop: 16 },
  exam: { marginTop: 24 },
  examName: { fontSize: 18, fontWeight: '800', color: '#0F172A', marginBottom: 4 },
  examNote: { fontSize: 12, color: '#64748B', lineHeight: 18, marginBottom: 12 },
  card: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: '#fff', borderWidth: 1, borderColor: '#C7D2FE', borderRadius: 16, padding: 16, marginBottom: 10 },
  cardOff: { borderColor: '#E2E8F0', backgroundColor: '#F8FAFC' },
  cardName: { fontSize: 15, fontWeight: '700', color: '#0F172A', marginBottom: 2 },
  muted: { color: '#64748B' },
  cardMeta: { fontSize: 12, color: '#64748B' },
  cta: { fontSize: 13, fontWeight: '700', color: '#1D4ED8' },
});
