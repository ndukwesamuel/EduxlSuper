// ─── TodayCard.tsx ────────────────────────────────────────────────
// What to study today: reviews due, and the daily target for each dated subject.
// Shows nothing when there is nothing to do.
import React, { useCallback, useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ViewStyle } from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { getToday, TodayPlan } from '../../config/client';
import { cached, flushQueue } from '../services/offline';
import { getNextSteps, NextStep } from '../services/learning';

export default function TodayCard({ style }: { style?: ViewStyle }) {
  const navigation = useNavigation<any>();
  const [plan, setPlan] = useState<TodayPlan | null>(null);
  const [steps, setSteps] = useState<NextStep[]>([]);

  useFocusEffect(useCallback(() => {
    flushQueue()
      .then(() => cached('today', getToday))
      .then(setPlan)
      .then(() => cached('next', getNextSteps))
      .then((list) => setSteps(list ?? []))
      .catch(() => {}); // the screen works without it
  }, []));

  if (!plan || (!plan.totalDue && !plan.goals.length && !steps.length)) return null;

  const openStep = (step: NextStep) => {
    const base = { subjectId: step.subjectId, subjectName: step.name };
    const topic = step.topic;
    if (step.action === 'apply') return navigation.navigate('Scenario', base);
    if (step.action === 'practise' && topic) {
      return navigation.navigate('DrillSession', {
        ...base, mode: 'practice', sections: topic.materialId ? [`${topic.materialId}:${topic.index}`] : undefined,
        adaptive: !topic.materialId,
      });
    }
    // Nothing to answer yet, or time to prove it: the picker does both.
    return navigation.navigate(topic?.materialId ? 'StudyPicker' : 'DrillSubject', base);
  };

  return (
    <View style={[s.card, style]}>
      <Text style={s.title}>Today</Text>
      {plan.totalDue > 0 && (
        <TouchableOpacity style={s.button} onPress={() => navigation.navigate('PracticeSession', { mode: 'review' })}>
          <Text style={s.buttonText}>Review {plan.totalDue} question{plan.totalDue === 1 ? '' : 's'}</Text>
        </TouchableOpacity>
      )}
      {steps.map((step) => (
        <TouchableOpacity key={`next-${step.subjectId}`} style={s.goal} onPress={() => openStep(step)}>
          <Text style={s.goalName} numberOfLines={2}>{step.reason} ›</Text>
          <Text style={s.goalMeta}>{step.name}</Text>
        </TouchableOpacity>
      ))}
      {plan.goals.map((g) => (
        <TouchableOpacity
          key={g.subjectId}
          style={s.goal}
          onPress={() => navigation.navigate('DrillSubject', { subjectId: g.subjectId, subjectName: g.name })}
        >
          <Text style={s.goalName} numberOfLines={1}>{g.name}</Text>
          <Text style={s.goalMeta}>
            {g.daysLeft === 0 ? 'Today is the day' : `${g.daysLeft} day${g.daysLeft === 1 ? '' : 's'} left`}
            {g.total === 0 ? ' · add questions' : g.dailyTarget ? ` · ${g.dailyTarget} new a day` : ' · all questions seen'}
          </Text>
        </TouchableOpacity>
      ))}
    </View>
  );
}

const s = StyleSheet.create({
  card: { backgroundColor: '#FFFBEB', borderColor: '#FDE68A', borderWidth: 1, borderRadius: 16, padding: 14, marginBottom: 16 },
  title: { fontSize: 13, fontWeight: '800', color: '#92400E', marginBottom: 8 },
  button: { backgroundColor: '#1D4ED8', borderRadius: 999, paddingVertical: 12, alignItems: 'center', marginBottom: 4 },
  buttonText: { color: '#fff', fontWeight: '700', fontSize: 14 },
  goal: { paddingVertical: 8 },
  goalName: { fontSize: 14, fontWeight: '700', color: '#0F172A' },
  goalMeta: { fontSize: 12, color: '#64748B', marginTop: 2 },
});
