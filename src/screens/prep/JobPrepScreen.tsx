// One place for job preparation: skill practice, and practice by employer.
import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { RouteProp, useRoute } from '@react-navigation/native';
import { AppTabParamList } from '../../navigation/types';
import TrackBlueprintScreen from './TrackBlueprintScreen';
import GraduateScreen from '../home/GraduateScreen';
import { Colors } from '../../theme';

const SECTIONS = [
  { key: 'skills', label: 'Skills' },
  { key: 'employers', label: 'Employers' },
] as const;

export default function JobPrepScreen() {
  const params = useRoute<RouteProp<AppTabParamList, 'Prep'>>().params;
  const [section, setSection] = useState(params?.section ?? 'skills');

  // A link from elsewhere (e.g. Home) opens the section it asks for.
  useEffect(() => { if (params?.section) setSection(params.section); }, [params]);

  return (
    <View style={styles.page}>
      <SafeAreaView edges={['top']}>
        <View style={styles.bar}>
          {SECTIONS.map((s) => (
            <TouchableOpacity
              key={s.key}
              style={[styles.option, section === s.key && styles.optionActive]}
              onPress={() => setSection(s.key)}
              accessibilityRole="tab"
              accessibilityState={{ selected: section === s.key }}
            >
              <Text style={[styles.label, section === s.key && styles.labelActive]}>{s.label}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </SafeAreaView>
      {section === 'skills' ? <TrackBlueprintScreen embedded /> : <GraduateScreen embedded />}
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: '#F8FAFC' },
  bar: { flexDirection: 'row', margin: 12, marginBottom: 0, padding: 4, borderRadius: 12, backgroundColor: '#E2E8F0' },
  option: { flex: 1, paddingVertical: 9, borderRadius: 9, alignItems: 'center' },
  optionActive: { backgroundColor: Colors.surface },
  label: { fontSize: 14, fontWeight: '600', color: Colors.textSecondary },
  labelActive: { color: Colors.brand },
});
