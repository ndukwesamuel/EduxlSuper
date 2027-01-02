// ─── SubjectTools.tsx ─────────────────────────────────────────────
// The subject screen's upload chooser, exam date and sharing controls.
import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Modal, Pressable, TextInput, Alert, Share } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { setTargetDate, shareSubject, unshareSubject } from '../../config/client';

const message = (err: any) => err?.response?.data?.message || 'Check your connection and try again.';

export function UploadSheet({ visible, onClose, subjectId, subjectName }: {
  visible: boolean; onClose: () => void; subjectId: string; subjectName: string;
}) {
  const navigation = useNavigation<any>();
  const go = (screen: string) => {
    onClose();
    navigation.navigate(screen, { subjectId, subjectName });
  };
  const choices = [
    { screen: 'SubjectMaterials', title: 'Document or link', desc: 'PDF, photo of a page, or web link' },
    { screen: 'LectureVideoLibrary', title: 'Video', desc: 'A lecture or online course video file' },
    { screen: 'DrillAddQuestions', title: 'Questions', desc: 'Type or paste your own' },
  ];
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={s.overlay} onPress={onClose}>
        <Pressable style={s.sheet} onPress={() => {}}>
          <Text style={s.sheetTitle}>What are you adding?</Text>
          {choices.map((c) => (
            <TouchableOpacity key={c.screen} style={s.row} onPress={() => go(c.screen)}>
              <Text style={s.rowTitle}>{c.title}</Text>
              <Text style={s.rowDesc}>{c.desc}</Text>
            </TouchableOpacity>
          ))}
        </Pressable>
      </Pressable>
    </Modal>
  );
}

export function SubjectPlanCard({ subject, subjectId, subjectName, onChange }: {
  subject: any; subjectId: string; subjectName: string; onChange: () => void;
}) {
  const navigation = useNavigation<any>();
  const [editing, setEditing] = useState(false);
  const [date, setDate] = useState('');
  const saved = subject?.targetDate ? new Date(subject.targetDate) : null;

  const save = async (value: string | null) => {
    try {
      await setTargetDate(subjectId, value);
      setEditing(false);
      onChange();
    } catch (err) {
      Alert.alert('Could not save the date', message(err));
    }
  };

  const share = async () => {
    try {
      const { code } = await shareSubject(subjectId);
      onChange();
      await Share.share({
        message: `Study "${subjectName}" with me on EduXL. Open DrillPad, choose "Join with a code" and enter ${code}.`,
      }).catch(() => {});
      // Web and desktop may have no share sheet, so always show the code too.
      Alert.alert('Share code', `${code}\n\nAnyone with this code can copy your questions. Your files and videos are not shared.`, [
        { text: 'Stop sharing', style: 'destructive', onPress: () => { unshareSubject(subjectId).then(onChange).catch(() => {}); } },
        { text: 'Done' },
      ]);
    } catch (err) {
      Alert.alert('Could not share', message(err));
    }
  };

  return (
    <View style={s.card}>
      <TouchableOpacity style={s.row} onPress={() => navigation.navigate('StudyPicker', { subjectId, subjectName })}>
        <Text style={s.rowTitle}>Choose what to study</Text>
        <Text style={s.rowDesc}>New questions or a mock exam from chosen sections</Text>
      </TouchableOpacity>
      <TouchableOpacity style={s.row} onPress={() => { setDate(saved ? saved.toISOString().slice(0, 10) : ''); setEditing(!editing); }}>
        <Text style={s.rowTitle}>{saved ? `Exam or interview: ${saved.toDateString()}` : 'When is your exam or interview?'}</Text>
        <Text style={s.rowDesc}>Sets your daily target</Text>
      </TouchableOpacity>
      {editing && (
        <View style={s.dateRow}>
          <TextInput style={s.input} value={date} onChangeText={setDate} placeholder="YYYY-MM-DD" placeholderTextColor="#94A3B8" maxLength={10} />
          <TouchableOpacity style={s.save} onPress={() => save(date.trim() || null)}>
            <Text style={s.saveText}>Save</Text>
          </TouchableOpacity>
        </View>
      )}
      <TouchableOpacity style={s.row} onPress={() => navigation.navigate('DrillSession', { subjectId, subjectName, mode: 'practice', adaptive: true })}>
        <Text style={s.rowTitle}>Practise my weak topics</Text>
        <Text style={s.rowDesc}>Questions chosen from how you have been doing</Text>
      </TouchableOpacity>
      <TouchableOpacity style={s.row} onPress={() => navigation.navigate('Scenario', { subjectId })}>
        <Text style={s.rowTitle}>Apply it to a work task</Text>
        <Text style={s.rowDesc}>Write an answer and get it marked</Text>
      </TouchableOpacity>
      <TouchableOpacity style={[s.row, { borderBottomWidth: 0 }]} onPress={share}>
        <Text style={s.rowTitle}>Share this subject</Text>
        <Text style={s.rowDesc}>With colleagues or other applicants</Text>
      </TouchableOpacity>
    </View>
  );
}

const s = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: 'rgba(15,23,42,0.5)', justifyContent: 'flex-end' },
  sheet: { backgroundColor: '#fff', borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 20, paddingBottom: 32 },
  sheetTitle: { fontSize: 16, fontWeight: '800', color: '#0F172A', marginBottom: 8 },
  card: { marginHorizontal: 20, marginBottom: 16, backgroundColor: '#fff', borderRadius: 18, borderWidth: 1, borderColor: '#E2E8F0', paddingHorizontal: 16 },
  row: { paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#F1F5F9' },
  rowTitle: { fontSize: 14, fontWeight: '700', color: '#0F172A' },
  rowDesc: { fontSize: 12, color: '#64748B', marginTop: 2 },
  dateRow: { flexDirection: 'row', gap: 8, paddingVertical: 8 },
  input: { flex: 1, borderWidth: 1, borderColor: '#CBD5E1', borderRadius: 10, paddingHorizontal: 12, paddingVertical: 8, color: '#0F172A' },
  save: { backgroundColor: '#1D4ED8', borderRadius: 10, paddingHorizontal: 16, justifyContent: 'center' },
  saveText: { color: '#fff', fontWeight: '700' },
});
