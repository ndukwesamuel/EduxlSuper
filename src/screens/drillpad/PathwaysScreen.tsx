// A goal broken into ordered steps. Starting a step makes a subject for it.
import React, { useCallback, useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, ActivityIndicator, Alert } from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import ScreenShell, { ui } from '../../components/ScreenShell';
import { createPathway, deletePathway, errorText, getPathways, Pathway, startStep } from '../../services/learning';

export default function PathwaysScreen() {
  const navigation = useNavigation<any>();
  const [paths, setPaths] = useState<Pathway[]>([]);
  const [goal, setGoal] = useState('');
  const [busy, setBusy] = useState('');

  const load = () => getPathways().then(setPaths).catch((err) => Alert.alert('Could not load paths', errorText(err)));
  useFocusEffect(useCallback(() => { load(); }, []));

  const run = async (key: string, work: () => Promise<void>) => {
    setBusy(key);
    try {
      await work();
    } catch (err) {
      Alert.alert('That did not work', errorText(err));
    } finally {
      setBusy('');
    }
  };

  const open = (path: Pathway, i: number) =>
    run(`${path._id}:${i}`, async () => {
      const subject = await startStep(path._id, i);
      navigation.navigate('DrillSubject', { subjectId: subject.subjectId, subjectName: subject.name });
    });

  return (
    <ScreenShell title="Learning paths">
      <TextInput style={ui.input} value={goal} onChangeText={setGoal} placeholder="I want to… e.g. move into data analysis" placeholderTextColor="#94A3B8" />
      <TouchableOpacity
        style={ui.button}
        disabled={!!busy}
        onPress={() => run('new', async () => { setPaths(await createPathway(goal)); setGoal(''); })}
      >
        {busy === 'new' ? <ActivityIndicator color="#fff" /> : <Text style={ui.buttonText}>Plan my path</Text>}
      </TouchableOpacity>
      <Text style={ui.meta}>Paths and their starter questions are written by AI. Add your own books and videos to each step.</Text>

      {paths.map((path) => (
        <View key={path._id}>
          <Text style={ui.heading}>{path.goal.toUpperCase()}</Text>
          {path.steps.map((step, i) => (
            <TouchableOpacity key={i} style={ui.card} disabled={!!busy} onPress={() => open(path, i)}>
              <Text style={ui.name}>{i + 1}. {step.title}</Text>
              <Text style={ui.meta}>{step.description}</Text>
              <Text style={[ui.link, { marginTop: 6 }]}>
                {busy === `${path._id}:${i}` ? 'Setting up…' : step.subjectId ? `${step.mastered} of ${step.topics} topics mastered` : 'Start'}
              </Text>
            </TouchableOpacity>
          ))}
          <TouchableOpacity onPress={() => Alert.alert('Remove this path?', 'Subjects you started are kept.', [
            { text: 'Cancel', style: 'cancel' },
            { text: 'Remove', style: 'destructive', onPress: () => { deletePathway(path._id).then(load); } },
          ])}>
            <Text style={ui.meta}>Remove this path</Text>
          </TouchableOpacity>
        </View>
      ))}
    </ScreenShell>
  );
}
