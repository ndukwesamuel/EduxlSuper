// ─── MistakeHelp.tsx ──────────────────────────────────────────────
// After a wrong answer: why it was wrong, then another question like it.
import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Alert } from 'react-native';
import { DrillQuestion } from '../../config/client';
import { errorText, explainMistake, similarQuestion } from '../services/learning';
import { submitSession } from '../services/offline';

export default function MistakeHelp({ questionId, selected }: { questionId?: string; selected: string }) {
  const [help, setHelp] = useState<{ misconception: string; steps: string[] } | null>(null);
  const [next, setNext] = useState<DrillQuestion | null>(null);
  const [picked, setPicked] = useState('');
  const [busy, setBusy] = useState('');
  if (!questionId) return null;

  const run = async (label: string, work: () => Promise<void>) => {
    setBusy(label);
    try {
      await work();
    } catch (err) {
      Alert.alert('Could not get help', errorText(err));
    } finally {
      setBusy('');
    }
  };

  const answer = (label: string) => {
    if (picked || !next) return;
    setPicked(label);
    submitSession(String((next as any).subjectId), 'practice', [{ questionId: next._id, selectedOption: label }], 0, [next]).catch(() => {});
  };

  return (
    <View style={s.box}>
      <View style={s.actions}>
        <TouchableOpacity disabled={!!busy || !!help} onPress={() => run('why', async () => setHelp(await explainMistake(questionId, selected)))}>
          <Text style={[s.link, !!help && s.used]}>{busy === 'why' ? 'Thinking…' : 'Why was I wrong?'}</Text>
        </TouchableOpacity>
        <TouchableOpacity disabled={!!busy} onPress={() => run('next', async () => { setNext(await similarQuestion(questionId)); setPicked(''); })}>
          <Text style={s.link}>{busy === 'next' ? 'Writing…' : 'Try a similar one'}</Text>
        </TouchableOpacity>
      </View>

      {help && (
        <View style={s.panel}>
          <Text style={s.body}>{help.misconception}</Text>
          {help.steps.map((step, i) => <Text key={i} style={s.body}>{i + 1}. {step}</Text>)}
        </View>
      )}

      {next && (
        <View style={s.panel}>
          <Text style={[s.body, { fontWeight: '700' }]}>{next.question}</Text>
          {next.options.map((o) => (
            <TouchableOpacity
              key={o.label}
              onPress={() => answer(o.label)}
              style={[s.option, !!picked && o.label === next.correctOption && s.right, picked === o.label && o.label !== next.correctOption && s.wrong]}
            >
              <Text style={s.body}>{o.label}. {o.text}</Text>
            </TouchableOpacity>
          ))}
          {!!picked && <Text style={s.body}>{picked === next.correctOption ? 'Correct. ' : 'Not quite. '}{next.explanation}</Text>}
        </View>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  box: { marginTop: 4 },
  actions: { flexDirection: 'row', gap: 20, paddingVertical: 8 },
  link: { color: '#1D4ED8', fontWeight: '700', fontSize: 13 },
  used: { color: '#94A3B8' },
  panel: { backgroundColor: '#F1F5F9', borderRadius: 12, padding: 12, marginBottom: 8, gap: 6 },
  body: { fontSize: 13, color: '#0F172A', lineHeight: 20 },
  option: { backgroundColor: '#fff', borderRadius: 10, borderWidth: 1, borderColor: '#E2E8F0', padding: 10 },
  right: { borderColor: '#059669', backgroundColor: '#F0FDF4' },
  wrong: { borderColor: '#DC2626', backgroundColor: '#FEF2F2' },
});
