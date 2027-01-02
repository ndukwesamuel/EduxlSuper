// Back link, title and scrolling body shared by the learning screens.
import React from 'react';
import { Text, ScrollView, TouchableOpacity, StyleSheet, KeyboardAvoidingView, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';

export default function ScreenShell({ title, children }: { title: string; children: React.ReactNode }) {
  const navigation = useNavigation();
  return (
    <SafeAreaView style={ui.safe}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={ui.scroll} keyboardShouldPersistTaps="handled">
          <TouchableOpacity onPress={() => navigation.goBack()} style={{ paddingVertical: 8 }}>
            <Text style={ui.link}>← Back</Text>
          </TouchableOpacity>
          <Text style={ui.title}>{title}</Text>
          {children}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

export const ui = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#F8FAFC' },
  scroll: { padding: 20, paddingBottom: 60 },
  title: { fontSize: 22, fontWeight: '800', color: '#0F172A', marginBottom: 12 },
  heading: { fontSize: 13, fontWeight: '800', color: '#475569', marginTop: 16, marginBottom: 8 },
  card: { backgroundColor: '#fff', borderWidth: 1, borderColor: '#E2E8F0', borderRadius: 14, padding: 14, marginBottom: 10 },
  name: { fontSize: 15, fontWeight: '700', color: '#0F172A' },
  body: { fontSize: 14, color: '#0F172A', lineHeight: 21 },
  meta: { fontSize: 12, color: '#64748B', marginTop: 3, lineHeight: 18 },
  link: { fontSize: 14, fontWeight: '700', color: '#1D4ED8' },
  input: { backgroundColor: '#fff', borderWidth: 1, borderColor: '#CBD5E1', borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10, color: '#0F172A', marginBottom: 8 },
  button: { backgroundColor: '#1D4ED8', borderRadius: 999, paddingVertical: 13, alignItems: 'center', marginBottom: 10 },
  buttonText: { color: '#fff', fontWeight: '700', fontSize: 14 },
});
