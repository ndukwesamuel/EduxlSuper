// ─── VoiceInterviewScreen.tsx (MVP Screen 6) ─────────────────────
// 5-Minute Voice Mock Interview (Low-Bandwidth Audio):
//   • Real audio capture via expo-audio (reuses backend Deepgram STT)
//   • Transcript fallback box when mic/STT is unavailable or on web
//   • Structured tightening feedback + rewritten tight structure + Flag

import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import {
  RecordingPresets,
  requestRecordingPermissionsAsync,
  setAudioModeAsync,
  useAudioRecorder,
} from 'expo-audio';
import type { AppStackParamList } from '../../navigation/types';
import {
  getPrepTrackBlueprint,
  submitPrepVoiceInterview,
  type PracticalResult,
  type TrackBlueprint,
  type TrackId,
} from '../../services/prepClient';
import { useActiveTrack } from '../../hooks/useActiveTrack';
import FlagAnswerButton from '../../components/prep/FlagAnswerButton';

type Route = RouteProp<AppStackParamList, 'VoiceInterview'>;

export default function VoiceInterviewScreen() {
  const navigation = useNavigation<any>();
  const route = useRoute<Route>();
  const activeTrack = useActiveTrack(route.params?.trackId);
  const trackId: TrackId = activeTrack ?? 'graduate-trainee';

  const recorder = useAudioRecorder(RecordingPresets.LOW_QUALITY);

  const [bp, setBp] = useState<TrackBlueprint | null>(null);
  const [promptIdx, setPromptIdx] = useState(0);
  const [recording, setRecording] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [audioUri, setAudioUri] = useState<string | null>(null);
  const [transcriptInput, setTranscriptInput] = useState('');
  const [result, setResult] = useState<PracticalResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (!activeTrack) return;
    getPrepTrackBlueprint(trackId)
      .then(setBp)
      .catch(() => setError('Could not load voice interview prompts.'))
      .finally(() => setLoading(false));
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [activeTrack]);

  const vp = bp?.voicePrompts[promptIdx];

  const startRecording = async () => {
    setError('');
    setResult(null);
    setAudioUri(null);
    try {
      const perm = await requestRecordingPermissionsAsync();
      if (!perm.granted) {
        setError('Microphone permission denied. You can still type your spoken response below.');
        return;
      }
      if (Platform.OS !== 'web') {
        await setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true });
      }
      await recorder.prepareToRecordAsync();
      recorder.record();
      setElapsedSec(0);
      setRecording(true);
      timerRef.current = setInterval(() => {
        setElapsedSec((s) => s + 1);
      }, 1000);
    } catch {
      setError('Could not start microphone recording on this device — type your answer below instead.');
    }
  };

  const stopRecording = async () => {
    if (timerRef.current) clearInterval(timerRef.current);
    setRecording(false);
    try {
      await recorder.stop();
      if (recorder.uri) {
        setAudioUri(recorder.uri);
      }
    } catch {
      setError('Recording stopped early — please try again or type your answer below.');
    }
  };

  const handleAnalyze = async () => {
    if (!vp) return;
    if (!audioUri && transcriptInput.trim().length < 15) {
      setError('Record your voice answer or type/paste your spoken response first.');
      return;
    }

    setError('');
    setSubmitting(true);
    try {
      const fd = new FormData();
      fd.append('trackId', trackId);
      fd.append('promptId', vp.id);
      fd.append('durationSec', String(elapsedSec || 0));
      if (transcriptInput.trim()) {
        fd.append('transcript', transcriptInput.trim());
      }
      if (audioUri && Platform.OS !== 'web') {
        fd.append('audio', {
          uri: audioUri,
          name: `interview-${Date.now()}.m4a`,
          type: 'audio/m4a',
        } as any);
      } else if (audioUri && Platform.OS === 'web') {
        const blobRes = await fetch(audioUri);
        const blob = await blobRes.blob();
        fd.append('audio', blob, `interview-${Date.now()}.webm`);
      }
      const res = await submitPrepVoiceInterview(fd);
      setResult(res);
    } catch (e: any) {
      setError(
        e?.response?.data?.message ??
          'Could not transcribe audio — type your spoken answer in the box below to get structured feedback.',
      );
    } finally {
      setSubmitting(false);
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
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Text style={styles.backText}>← Back</Text>
        </TouchableOpacity>
        <Text style={styles.kicker}>LOW-BANDWIDTH AUDIO SIM · 5 MIN</Text>
        <Text style={styles.title}>Voice Mock Interview</Text>

        {/* Prompt switcher */}
        {bp && bp.voicePrompts.length > 1 && (
          <View style={styles.promptTabs}>
            {bp.voicePrompts.map((item, i) => (
              <TouchableOpacity
                key={item.id}
                style={[styles.pTab, i === promptIdx && styles.pTabActive]}
                onPress={() => {
                  setPromptIdx(i);
                  setResult(null);
                  setAudioUri(null);
                  setElapsedSec(0);
                  setTranscriptInput('');
                }}
              >
                <Text style={[styles.pTabText, i === promptIdx && { color: '#fff' }]}>
                  Prompt {i + 1}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        )}

        {vp && (
          <>
            <View style={styles.card}>
              <Text style={styles.pillar}>{vp.pillar.toUpperCase()} · TARGET ~{vp.idealDurationSec}s</Text>
              <Text style={styles.promptText}>&ldquo;{vp.prompt}&rdquo;</Text>

              <View style={styles.steps}>
                {vp.frameworkSteps.map((s, i) => (
                  <View key={i} style={styles.stepRow}>
                    <Text style={styles.stepLabel}>{s.label}</Text>
                    <Text style={styles.stepTip}>{s.tip}</Text>
                  </View>
                ))}
              </View>
            </View>

            {/* Recorder panel */}
            <View style={styles.recCard}>
              <Text style={styles.timer}>
                {String(Math.floor(elapsedSec / 60)).padStart(2, '0')}:
                {String(elapsedSec % 60).padStart(2, '0')}
              </Text>
              <Text style={styles.recState}>
                {recording
                  ? '● Recording low-bandwidth audio…'
                  : audioUri
                    ? '✓ Audio clip captured — ready to analyze'
                    : 'Tap record and answer in 35–60 seconds'}
              </Text>

              {!recording ? (
                <TouchableOpacity style={styles.recBtn} onPress={startRecording}>
                  <Text style={styles.recBtnText}>{audioUri ? '↻ Re-record Answer' : '🎙️ Start Recording'}</Text>
                </TouchableOpacity>
              ) : (
                <TouchableOpacity style={[styles.recBtn, { backgroundColor: '#0F172A' }]} onPress={stopRecording}>
                  <Text style={styles.recBtnText}>■ Stop Recording</Text>
                </TouchableOpacity>
              )}
            </View>

            {/* Optional / fallback transcript */}
            <View style={styles.card}>
              <Text style={styles.inputLabel}>Optional transcript / draft (works even without mic)</Text>
              <TextInput
                style={styles.textArea}
                placeholder="Type or paste what you said if your connection drops or mic is muted…"
                placeholderTextColor="#94A3B8"
                value={transcriptInput}
                onChangeText={setTranscriptInput}
                multiline
              />
              {error ? <Text style={styles.errorText}>{error}</Text> : null}
              <TouchableOpacity
                style={[styles.primaryBtn, submitting && { opacity: 0.6 }]}
                onPress={handleAnalyze}
                disabled={submitting}
              >
                <Text style={styles.primaryBtnText}>
                  {submitting ? 'Transcribing & coaching…' : 'Analyze & Tighten My Answer'}
                </Text>
              </TouchableOpacity>
            </View>

            {result && (
              <View style={styles.resultCard}>
                <View style={styles.resultTop}>
                  <Text style={styles.resultKicker}>INTERVIEW FEEDBACK</Text>
                  <Text style={[styles.scoreBadge, { color: result.scorePct >= 75 ? '#059669' : '#D97706' }]}>
                    {result.scorePct}%
                  </Text>
                </View>

                <Text style={styles.fixText}>{result.summaryFeedback}</Text>

                {result.transcript ? (
                  <View style={styles.subBox}>
                    <Text style={styles.subBoxLabel}>
                      TRANSCRIPT (~{result.durationSec}s · ideal {result.idealDurationSec}s)
                    </Text>
                    <Text style={styles.subBoxText}>{result.transcript}</Text>
                  </View>
                ) : null}

                {result.rubric.map((r) => (
                  <View key={r.key} style={styles.rubricRow}>
                    <Text>{r.passed ? '✅' : '⚠️'}</Text>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.rubricTitle}>{r.label}</Text>
                      <Text style={styles.rubricNote}>{r.note}</Text>
                    </View>
                  </View>
                ))}

                {result.tightenedExample ? (
                  <View style={[styles.subBox, { backgroundColor: '#ECFDF5', marginTop: 8 }]}>
                    <Text style={[styles.subBoxLabel, { color: '#065F46' }]}>
                      TIGHTENED {result.idealDurationSec}s STRUCTURE
                    </Text>
                    <Text style={[styles.subBoxText, { color: '#064E3B' }]}>
                      {result.tightenedExample}
                    </Text>
                  </View>
                ) : null}

                <FlagAnswerButton
                  trackId={trackId}
                  targetType="interview_feedback"
                  targetId={result.attemptId}
                  snapshot={{ summaryFeedback: result.summaryFeedback, durationSec: result.durationSec }}
                />
              </View>
            )}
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
  kicker: { fontSize: 10, fontWeight: '800', color: '#7C3AED', letterSpacing: 1, marginBottom: 4 },
  title: { fontSize: 24, fontWeight: '800', color: '#0F172A', marginBottom: 14 },

  promptTabs: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 12 },
  pTab: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 999, borderWidth: 1, borderColor: '#CBD5E1', backgroundColor: '#fff' },
  pTabActive: { backgroundColor: '#7C3AED', borderColor: '#7C3AED' },
  pTabText: { fontSize: 12, fontWeight: '700', color: '#475569' },

  card: { backgroundColor: '#fff', borderRadius: 16, borderWidth: 1, borderColor: '#E2E8F0', padding: 16, marginBottom: 14 },
  pillar: { fontSize: 10, fontWeight: '800', color: '#7C3AED', letterSpacing: 0.7, marginBottom: 6 },
  promptText: { fontSize: 15, fontWeight: '700', color: '#0F172A', lineHeight: 22, marginBottom: 12 },
  steps: { gap: 6 },
  stepRow: { backgroundColor: '#F5F3FF', borderRadius: 10, padding: 9 },
  stepLabel: { fontSize: 11.5, fontWeight: '800', color: '#5B21B6' },
  stepTip: { fontSize: 11.5, color: '#4C1D95', marginTop: 1 },

  recCard: { backgroundColor: '#0F172A', borderRadius: 18, padding: 20, alignItems: 'center', marginBottom: 14 },
  timer: { fontSize: 36, fontWeight: '800', color: '#fff', letterSpacing: 1 },
  recState: { fontSize: 12, color: '#CBD5E1', marginTop: 4, marginBottom: 14, textAlign: 'center' },
  recBtn: { backgroundColor: '#DC2626', borderRadius: 999, paddingHorizontal: 22, paddingVertical: 12 },
  recBtnText: { fontSize: 13.5, fontWeight: '800', color: '#fff' },

  inputLabel: { fontSize: 12, fontWeight: '700', color: '#334155', marginBottom: 6 },
  textArea: {
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 12,
    padding: 12,
    minHeight: 88,
    fontSize: 13,
    color: '#0F172A',
    textAlignVertical: 'top',
    backgroundColor: '#F8FAFC',
    marginBottom: 10,
  },
  errorText: { fontSize: 12, color: '#DC2626', marginBottom: 8 },
  primaryBtn: { backgroundColor: '#7C3AED', borderRadius: 12, paddingVertical: 14, alignItems: 'center' },
  primaryBtnText: { fontSize: 14, fontWeight: '800', color: '#fff' },

  resultCard: { backgroundColor: '#fff', borderRadius: 16, borderWidth: 1.5, borderColor: '#C4B5FD', padding: 16 },
  resultTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 },
  resultKicker: { fontSize: 10, fontWeight: '800', color: '#6D28D9', letterSpacing: 0.8 },
  scoreBadge: { fontSize: 22, fontWeight: '800' },
  fixText: { fontSize: 13.5, fontWeight: '700', color: '#0F172A', lineHeight: 19, marginBottom: 10 },
  subBox: { backgroundColor: '#F1F5F9', borderRadius: 10, padding: 10, marginBottom: 10 },
  subBoxLabel: { fontSize: 10, fontWeight: '800', color: '#475569', letterSpacing: 0.6, marginBottom: 3 },
  subBoxText: { fontSize: 12, color: '#334155', lineHeight: 17 },
  rubricRow: { flexDirection: 'row', gap: 8, alignItems: 'flex-start', marginBottom: 6 },
  rubricTitle: { fontSize: 12.5, fontWeight: '800', color: '#0F172A' },
  rubricNote: { fontSize: 12, color: '#475569', lineHeight: 16 },
});
