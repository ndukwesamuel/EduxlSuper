// What the learner can show: mastered and practised topics, and work tasks.
import React, { useCallback, useState } from 'react';
import { View, Text, TouchableOpacity, ActivityIndicator, Share } from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import ScreenShell, { ui } from '../../components/ScreenShell';
import { errorText, getProfile, ProfileRow } from '../../services/learning';

export default function SkillsProfileScreen() {
  const navigation = useNavigation<any>();
  const [rows, setRows] = useState<ProfileRow[] | null>(null);
  const [error, setError] = useState('');

  useFocusEffect(useCallback(() => {
    setError('');
    getProfile().then(setRows).catch((err) => setError(errorText(err)));
  }, []));

  const share = () => {
    const lines = (rows ?? [])
      .filter((r) => r.mastered.length)
      .map((r) => `${r.name}: ${r.mastered.join(', ')}`);
    Share.share({ message: `Topics I have mastered on EduXL\n${lines.join('\n')}` }).catch(() => {});
  };

  return (
    <ScreenShell title="My skills">
      <Text style={ui.meta}>Mastered means at least 80% correct in exam mode. Practising alone does not count.</Text>
      {!!error && <Text style={ui.body}>{error}</Text>}
      {!rows && !error && <ActivityIndicator color="#1D4ED8" />}
      {rows?.length === 0 && <Text style={[ui.body, { marginTop: 16 }]}>Practise a subject and it will show here.</Text>}
      {rows?.map((r) => (
        <TouchableOpacity key={r.subjectId} style={[ui.card, { marginTop: 10 }]} onPress={() => navigation.navigate('DrillSubject', { subjectId: r.subjectId, subjectName: r.name })}>
          <Text style={ui.name}>{r.name}</Text>
          <Text style={[ui.meta, { color: '#059669' }]}>Mastered: {r.mastered.length ? r.mastered.join(', ') : 'none yet'}</Text>
          {r.practised.length > 0 && <Text style={ui.meta}>Practised: {r.practised.join(', ')}</Text>}
          {r.notStarted > 0 && <Text style={ui.meta}>{r.notStarted} topic{r.notStarted === 1 ? '' : 's'} not started</Text>}
          {r.tasks.map((t, i) => <View key={i}><Text style={ui.meta}>Work task: {t.title} — {t.scorePct}%</Text></View>)}
        </TouchableOpacity>
      ))}
      {rows?.some((r) => r.mastered.length) && (
        <TouchableOpacity style={ui.button} onPress={share}><Text style={ui.buttonText}>Share my skills</Text></TouchableOpacity>
      )}
    </ScreenShell>
  );
}
