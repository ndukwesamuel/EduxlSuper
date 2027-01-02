// Answers one set of exam questions. With a topic it is practice: each answer is
// explained straight away. Without one it is a mock: timed, graded at the end.
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { AppStackParamList } from '../../navigation/types';
import CCLoader from '../../components/CCLoader';
import {
  CompanyOptionKey, CompanyQuestion, getMockExam, getTopicQuestions, MOCK_CATEGORY, submitExam,
} from '../../../config/client';

const KEYS: CompanyOptionKey[] = ['A', 'B', 'C', 'D'];

export default function ExamTestScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<AppStackParamList>>();
  const { examId, paper, paperName, topic } = useRoute<RouteProp<AppStackParamList, 'ExamTest'>>().params;
  const isMock = !topic;

  const [questions, setQuestions] = useState<CompanyQuestion[]>([]);
  const [answers, setAnswers] = useState<Record<string, CompanyOptionKey>>({});
  const [checked, setChecked] = useState<Record<string, boolean>>({}); // practice only
  const [idx, setIdx] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState<number | null>(null);
  const [status, setStatus] = useState<'loading' | 'ready' | 'sending'>('loading');
  const [error, setError] = useState('');
  const startedAt = useRef(0);
  const endsAt = useRef(0);

  const load = useCallback(async () => {
    setStatus('loading');
    setError('');
    try {
      if (topic) {
        setQuestions((await getTopicQuestions(examId, paper, topic)).questions);
      } else {
        const mock = await getMockExam(examId, paper);
        setQuestions(mock.questions);
        endsAt.current = Date.now() + mock.minutes * 60000;
        setSecondsLeft(mock.minutes * 60);
      }
      startedAt.current = Date.now();
    } catch {
      setError('Could not load the questions.');
    }
    setStatus('ready');
  }, [examId, paper, topic]);

  useEffect(() => { load(); }, [load]);

  const submit = async () => {
    setStatus('sending');
    setError('');
    const end = isMock ? Math.min(Date.now(), endsAt.current) : Date.now();
    try {
      const res = await submitExam(
        examId, paper, topic ?? MOCK_CATEGORY,
        questions.map((item) => ({ questionId: item._id, selectedOption: answers[item._id] })),
        Math.round((end - startedAt.current) / 1000),
      );
      navigation.replace('ExamResults', { ...res, companyId: examId, stageName: paperName, examTopic: topic });
    } catch {
      setError('Could not send your answers. Check your connection and try again.');
      setStatus('ready');
    }
  };

  // Counts from the end time, so it stays right after the app was in the background.
  const timing = isMock && questions.length > 0;
  useEffect(() => {
    if (!timing) return;
    const timer = setInterval(() => {
      const left = Math.max(0, Math.ceil((endsAt.current - Date.now()) / 1000));
      setSecondsLeft(left);
      if (left === 0) clearInterval(timer);
    }, 500);
    return () => clearInterval(timer);
  }, [timing]);

  const timeUp = secondsLeft === 0;
  useEffect(() => {
    if (timeUp && status === 'ready') submit();
    // Runs once when time is up; after a failed send the learner retries by hand.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [timeUp]);

  if (status !== 'ready') {
    return (
      <SafeAreaView style={s.safe}>
        <CCLoader message={status === 'loading' ? 'Loading questions…' : 'Grading your answers…'} />
      </SafeAreaView>
    );
  }

  const q = questions[idx];
  if (!q) {
    return (
      <SafeAreaView style={s.safe}>
        <View style={s.center}>
          <Text style={s.error}>{error || 'No questions available.'}</Text>
          <TouchableOpacity onPress={load}><Text style={s.link}>Try again</Text></TouchableOpacity>
          <TouchableOpacity onPress={() => navigation.goBack()}><Text style={s.link}>← Back</Text></TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  const picked = answers[q._id];
  const shown = !isMock && checked[q._id];
  const isLast = idx === questions.length - 1;
  const blank = questions.filter((item) => !answers[item._id]).length;

  const optionStyle = (key: CompanyOptionKey) => {
    if (shown && key === q.correctAnswer) return s.right;
    if (shown && key === picked) return s.wrong;
    return key === picked ? s.picked : null;
  };

  const next = !isMock && !shown
    ? { label: 'Check answer', run: () => setChecked((c) => ({ ...c, [q._id]: true })), off: !picked }
    : isLast || timeUp
      ? { label: 'Submit', run: submit, off: false }
      : { label: 'Next', run: () => setIdx(idx + 1), off: false };

  return (
    <SafeAreaView style={s.safe}>
      <View style={s.hud}>
        <TouchableOpacity onPress={() => navigation.goBack()}><Text style={s.link}>Exit</Text></TouchableOpacity>
        <Text style={s.hudText}>Question {idx + 1} of {questions.length}</Text>
        <Text style={[s.timer, secondsLeft !== null && secondsLeft < 300 && s.timerLow]}>
          {secondsLeft === null ? 'Practice' : `${Math.floor(secondsLeft / 60)}:${String(secondsLeft % 60).padStart(2, '0')}`}
        </Text>
      </View>

      <ScrollView key={q._id} contentContainerStyle={s.scroll}>
        <Text style={s.question}>{q.questionText}</Text>
        {KEYS.map((key) => (
          <TouchableOpacity
            key={key}
            style={[s.option, optionStyle(key)]}
            disabled={shown || timeUp}
            activeOpacity={0.8}
            onPress={() => setAnswers((a) => ({ ...a, [q._id]: key }))}
          >
            <Text style={s.optionText}>{key}. {q.options[key]}</Text>
          </TouchableOpacity>
        ))}
        {shown && (
          <View style={s.explain}>
            <Text style={s.explainTitle}>{picked === q.correctAnswer ? 'Correct' : `The answer is ${q.correctAnswer}`}</Text>
            <Text style={s.explainText}>{q.explanation}</Text>
          </View>
        )}
      </ScrollView>

      <View style={s.footer}>
        {error !== '' && <Text style={s.error}>{error}</Text>}
        {isMock && isLast && blank > 0 && <Text style={s.blank}>{blank} left blank. Blank answers are marked wrong.</Text>}
        <View style={s.row}>
          {isMock && idx > 0 && (
            <TouchableOpacity style={[s.btn, s.btnLight]} onPress={() => setIdx(idx - 1)}>
              <Text style={[s.btnText, s.btnLightText]}>Previous</Text>
            </TouchableOpacity>
          )}
          <TouchableOpacity style={[s.btn, next.off && s.btnOff]} disabled={next.off} onPress={next.run} activeOpacity={0.85}>
            <Text style={s.btnText}>{next.label}</Text>
          </TouchableOpacity>
        </View>
      </View>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#F8FAFC' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 16, padding: 20 },
  link: { fontSize: 14, fontWeight: '600', color: '#1D4ED8' },
  error: { fontSize: 13, color: '#DC2626', textAlign: 'center' },
  hud: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, paddingVertical: 14, backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: '#E2E8F0' },
  hudText: { fontSize: 13, fontWeight: '600', color: '#475569' },
  timer: { fontSize: 14, fontWeight: '700', color: '#0F172A', fontVariant: ['tabular-nums'] },
  timerLow: { color: '#DC2626' },
  scroll: { padding: 20, paddingBottom: 32 },
  question: { fontSize: 16, fontWeight: '600', color: '#0F172A', lineHeight: 24, marginBottom: 16 },
  option: { borderWidth: 1.5, borderColor: '#E2E8F0', backgroundColor: '#fff', borderRadius: 14, padding: 14, marginBottom: 10 },
  picked: { borderColor: '#1D4ED8', backgroundColor: '#EFF6FF' },
  right: { borderColor: '#059669', backgroundColor: '#D1FAE5' },
  wrong: { borderColor: '#DC2626', backgroundColor: '#FEF2F2' },
  optionText: { fontSize: 14, color: '#0F172A', lineHeight: 20 },
  explain: { backgroundColor: '#FFFBEB', borderWidth: 1, borderColor: '#FDE68A', borderRadius: 14, padding: 14, marginTop: 8 },
  explainTitle: { fontSize: 13, fontWeight: '700', color: '#92400E', marginBottom: 6 },
  explainText: { fontSize: 13, color: '#78350F', lineHeight: 19 },
  footer: { padding: 20, gap: 10, borderTopWidth: 1, borderTopColor: '#E2E8F0' },
  blank: { fontSize: 12, color: '#64748B', textAlign: 'center' },
  row: { flexDirection: 'row', gap: 10 },
  btn: { flex: 1, backgroundColor: '#1D4ED8', borderRadius: 999, paddingVertical: 15, alignItems: 'center' },
  btnOff: { backgroundColor: '#94A3B8' },
  btnText: { fontSize: 15, fontWeight: '700', color: '#fff' },
  btnLight: { backgroundColor: '#E2E8F0' },
  btnLightText: { color: '#0F172A' },
});
