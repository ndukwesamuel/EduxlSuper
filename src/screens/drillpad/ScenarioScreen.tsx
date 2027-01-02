// A workplace task written from a subject; the answer is scored against criteria.
import React, { useEffect, useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, ActivityIndicator, Alert } from 'react-native';
import { useRoute } from '@react-navigation/native';
import ScreenShell, { ui } from '../../components/ScreenShell';
import { createScenario, errorText, Scenario, submitScenario } from '../../services/learning';

export default function ScenarioScreen() {
  const { subjectId } = useRoute<any>().params;
  const [task, setTask] = useState<Scenario | null>(null);
  const [answer, setAnswer] = useState('');
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState('');

  const load = () => {
    setBusy(true);
    setError('');
    createScenario(subjectId)
      .then((t) => { setTask(t); setAnswer(''); })
      .catch((err) => setError(errorText(err)))
      .finally(() => setBusy(false));
  };
  useEffect(load, []);

  const submit = async () => {
    setBusy(true);
    try {
      setTask(await submitScenario(task!._id, answer));
    } catch (err) {
      Alert.alert('Could not mark your answer', errorText(err));
    } finally {
      setBusy(false);
    }
  };

  const marked = task?.scorePct !== undefined && !!task.results?.length;

  return (
    <ScreenShell title="Apply it">
      {!!error && <Text style={ui.body}>{error}</Text>}
      {task && (
        <>
          <View style={ui.card}>
            <Text style={ui.name}>{task.title}</Text>
            <Text style={[ui.body, { marginTop: 8 }]}>{task.brief}</Text>
          </View>
          <Text style={ui.heading}>A GOOD ANSWER</Text>
          {task.criteria.map((c, i) => {
            const result = marked ? task.results![i] : null;
            return (
              <View key={c} style={ui.card}>
                <Text style={ui.body}>{result ? (result.met ? '✓ ' : '✗ ') : '• '}{c}</Text>
                {!!result?.comment && <Text style={ui.meta}>{result.comment}</Text>}
              </View>
            );
          })}
          {marked ? (
            <View style={ui.card}>
              <Text style={ui.name}>Score {task.scorePct}%</Text>
              <Text style={ui.meta}>{task.feedback}</Text>
            </View>
          ) : (
            <TextInput
              style={[ui.input, { minHeight: 160, textAlignVertical: 'top' }]}
              multiline
              value={answer}
              onChangeText={setAnswer}
              placeholder="Write your answer (at least 30 words)"
              placeholderTextColor="#94A3B8"
            />
          )}
        </>
      )}
      {busy ? <ActivityIndicator color="#1D4ED8" style={{ margin: 16 }} /> : (
        <>
          {task && !marked && (
            <TouchableOpacity style={ui.button} onPress={submit}><Text style={ui.buttonText}>Mark my answer</Text></TouchableOpacity>
          )}
          <TouchableOpacity style={ui.button} onPress={load}><Text style={ui.buttonText}>{task ? 'Another task' : 'Try again'}</Text></TouchableOpacity>
        </>
      )}
    </ScreenShell>
  );
}
