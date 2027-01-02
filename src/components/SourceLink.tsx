// ─── SourceLink.tsx ───────────────────────────────────────────────
// "See the source": the page a question was written from, or the video moment.
import React, { useState } from 'react';
import { Text, TouchableOpacity, Modal, View, ScrollView, StyleSheet, Alert } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { getQuestionSource, QuestionSource } from '../../config/client';

type Props = { question: { _id?: string; questionId?: string; materialId?: string; videoId?: string } };

export default function SourceLink({ question }: Props) {
  const navigation = useNavigation<any>();
  const [source, setSource] = useState<QuestionSource | null>(null);
  const [loading, setLoading] = useState(false);
  const id = question._id ?? question.questionId;
  if (!id) return null;

  const open = async () => {
    setLoading(true);
    try {
      const found = await getQuestionSource(id);
      if (found.type === 'video') {
        navigation.navigate('LectureVideoPlayer', { videoId: found.videoId, startSeconds: found.start });
      } else {
        setSource(found);
      }
    } catch (err: any) {
      Alert.alert('No source to show', err?.response?.data?.message || 'Connect to the internet and try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <TouchableOpacity onPress={open} disabled={loading} style={s.link}>
        <Text style={s.linkText}>{loading ? 'Opening…' : 'See the source'}</Text>
      </TouchableOpacity>
      <Modal visible={!!source} transparent animationType="slide" onRequestClose={() => setSource(null)}>
        <View style={s.overlay}>
          <View style={s.sheet}>
            <Text style={s.title} numberOfLines={2}>{source?.filename}</Text>
            <Text style={s.meta}>{source?.page ? `Page ${source.page}` : source?.title}</Text>
            <ScrollView style={s.body}><Text style={s.text} selectable>{source?.text}</Text></ScrollView>
            <TouchableOpacity onPress={() => setSource(null)} style={s.close}>
              <Text style={s.closeText}>Close</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </>
  );
}

const s = StyleSheet.create({
  link: { paddingVertical: 8 },
  linkText: { color: '#1D4ED8', fontWeight: '700', fontSize: 13 },
  overlay: { flex: 1, backgroundColor: 'rgba(15,23,42,0.5)', justifyContent: 'flex-end' },
  sheet: { backgroundColor: '#fff', borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 20, maxHeight: '80%' },
  title: { fontSize: 16, fontWeight: '800', color: '#0F172A' },
  meta: { fontSize: 12, color: '#64748B', marginTop: 2, marginBottom: 12 },
  body: { flexGrow: 0 },
  text: { fontSize: 14, color: '#0F172A', lineHeight: 22 },
  close: { marginTop: 12, paddingVertical: 12, alignItems: 'center' },
  closeText: { fontSize: 14, fontWeight: '700', color: '#475569' },
});
