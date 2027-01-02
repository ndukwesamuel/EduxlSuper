

import React, { useState, useCallback } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity, StyleSheet,
  RefreshControl, Alert, Modal, TextInput, ActivityIndicator,
  Pressable,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import Svg, { Path, Circle, Rect } from 'react-native-svg';
import { AppStackParamList } from '../../navigation/types';
import { Colors, FontSize, Radius, Spacing } from '../../theme';
import { getSubjects, createSubject, importSharedSubject, DrillSubject } from '../../../config/client';
import { cached } from '../../services/offline';
import TodayCard from '../../components/TodayCard';
import CCButton from '../../components/CCButton';
import CCLoader from '../../components/CCLoader';

type Nav = NativeStackNavigationProp<AppStackParamList>;

// ── Course accent colours (cycles through list) ───────────────────
const ACCENTS = [
  { bg: '#FEF3C7', text: '#D97706' }, // amber
  { bg: '#EDE9FE', text: '#7C3AED' }, // purple
  { bg: '#DBEAFE', text: '#2563EB' }, // blue
  { bg: '#D1FAE5', text: '#059669' }, // green
  { bg: '#FCE7F3', text: '#DB2777' }, // pink
  { bg: '#FEE2E2', text: '#DC2626' }, // red
];

const COURSE_EMOJIS = ['📐', '📱', '✍️', '🧬', '📓', '🔬', '📊', '🧪', '🌍', '📖'];

function accentFor(index: number) {
  return ACCENTS[index % ACCENTS.length];
}
function emojiFor(index: number) {
  return COURSE_EMOJIS[index % COURSE_EMOJIS.length];
}

// ── SVG Icons ─────────────────────────────────────────────────────
function SearchIcon() {
  return (
    <Svg width={16} height={16} viewBox="0 0 24 24" fill="none"
      stroke="#CBD5E1" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <Circle cx={11} cy={11} r={8} />
      <Path d="m21 21-4.3-4.3" />
    </Svg>
  );
}

function PlusIcon({ color = '#fff', size = 20 }: { color?: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none"
      stroke={color} strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round">
      <Path d="M12 5v14M5 12h14" />
    </Svg>
  );
}

function ChevronRightIcon() {
  return (
    <Svg width={16} height={16} viewBox="0 0 24 24" fill="none"
      stroke="#CBD5E1" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <Path d="m9 18 6-6-6-6" />
    </Svg>
  );
}

function BookIcon({ color }: { color: string }) {
  return (
    <Svg width={22} height={22} viewBox="0 0 24 24" fill="none"
      stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <Path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z" />
      <Path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z" />
    </Svg>
  );
}

// ── Main Screen ───────────────────────────────────────────────────
export default function LearnScreen() {
  const navigation = useNavigation<Nav>();

  const [courses, setCourses]           = useState<DrillSubject[]>([]);
  const [loading, setLoading]           = useState(true);
  const [refreshing, setRefreshing]     = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [search, setSearch]             = useState('');
  const [newName, setNewName]           = useState('');
  const [newDesc, setNewDesc]           = useState('');
  const [creating, setCreating]         = useState(false);

  const load = async () => {
    try {
      const data = await cached('subjects', getSubjects);
      setCourses(data);
    } catch {
      Alert.alert('Error', 'Could not load subjects. Check your connection.');
    }
  };

  useFocusEffect(
    useCallback(() => {
      setLoading(true);
      load().finally(() => setLoading(false));
    }, [])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  const handleCreate = async () => {
    if (!newName.trim()) return Alert.alert('Required', 'Enter a subject name');
    setCreating(true);
    try {
      const course = await createSubject(newName.trim(), newDesc.trim() || undefined);
      setCourses((prev) => [course, ...prev]);
      setModalVisible(false);
      setNewName('');
      setNewDesc('');
    } catch {
      Alert.alert('Error', 'Could not create subject');
    } finally {
      setCreating(false);
    }
  };

  const [joinOpen, setJoinOpen] = useState(false);
  const [code, setCode]         = useState('');

  const handleJoin = async () => {
    if (!code.trim()) return;
    try {
      const copy = await importSharedSubject(code);
      setJoinOpen(false);
      setCode('');
      await load();
      navigation.navigate('DrillSubject', { subjectId: copy.subjectId, subjectName: copy.name });
    } catch (err: any) {
      Alert.alert('Could not join', err?.response?.data?.message || 'Check your connection and try again.');
    }
  };

  const filtered = courses.filter((c) =>
    c.name.toLowerCase().includes(search.toLowerCase())
  );

  // aggregate stats
  const totalQuestions = courses.reduce((s, c) => s + c.totalQuestions, 0);
  const totalWeak      = courses.reduce((s, c) => s + c.weakCount, 0);

  if (loading) {
    return (
      <SafeAreaView style={styles.safe}>
        <CCLoader />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.brand} />
        }
        keyboardShouldPersistTaps="handled"
      >
        {/* ── Header ── */}
        <View style={styles.header}>
          <View>
            <Text style={styles.title}>My Subjects</Text>
            <Text style={styles.subtitle}>
              What are you preparing for?
            </Text>
          </View>
          <TouchableOpacity style={styles.addBtn} onPress={() => setModalVisible(true)}>
            <PlusIcon />
          </TouchableOpacity>
        </View>

        <TodayCard />

        <View style={{ flexDirection: 'row', gap: 8, marginBottom: 12 }}>
          {([['SkillsProfile', 'My skills'], ['Pathways', 'Learning paths'], ['Groups', 'Study groups']] as const).map(([screen, label]) => (
            <TouchableOpacity
              key={screen}
              onPress={() => navigation.navigate(screen)}
              style={{ flex: 1, backgroundColor: '#fff', borderWidth: 1, borderColor: '#E2E8F0', borderRadius: 12, paddingVertical: 12, alignItems: 'center' }}
            >
              <Text style={{ fontSize: 12, fontWeight: '700', color: '#0F172A' }}>{label}</Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* ── Join a shared subject ── */}
        <TouchableOpacity onPress={() => setJoinOpen(!joinOpen)} style={{ marginBottom: 12 }}>
          <Text style={{ color: Colors.brand, fontWeight: '700' }}>Join with a code</Text>
        </TouchableOpacity>
        {joinOpen && (
          <View style={{ flexDirection: 'row', gap: 8, marginBottom: 12 }}>
            <TextInput
              style={[styles.input, { flex: 1 }]}
              placeholder="Enter the code"
              placeholderTextColor={Colors.textMuted}
              autoCapitalize="characters"
              value={code}
              onChangeText={setCode}
            />
            <CCButton label="Add" onPress={handleJoin} />
          </View>
        )}

        {/* ── Search ── */}
        <View style={styles.searchBar}>
          <SearchIcon />
          <TextInput
            style={styles.searchInput}
            placeholder="Search subjects..."
            placeholderTextColor="#CBD5E1"
            value={search}
            onChangeText={setSearch}
          />
        </View>

        {/* ── Stats strip ── */}
        {courses.length > 0 && (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.statsStrip}
          >
            <View style={styles.statChip}>
              <Text style={styles.statChipIcon}>📚</Text>
              <View>
                <Text style={styles.statChipVal}>{courses.length}</Text>
                <Text style={styles.statChipLabel}>subjects</Text>
              </View>
            </View>
            <View style={styles.statChip}>
              <Text style={styles.statChipIcon}>✅</Text>
              <View>
                <Text style={styles.statChipVal}>{totalQuestions}</Text>
                <Text style={styles.statChipLabel}>questions</Text>
              </View>
            </View>
            {totalWeak > 0 && (
              <View style={[styles.statChip, { borderColor: '#FDE68A' }]}>
                <Text style={styles.statChipIcon}>⚠️</Text>
                <View>
                  <Text style={[styles.statChipVal, { color: '#D97706' }]}>{totalWeak}</Text>
                  <Text style={styles.statChipLabel}>weak questions</Text>
                </View>
              </View>
            )}
          </ScrollView>
        )}

        {/* ── Empty state ── */}
        {courses.length === 0 && (
          <View style={styles.empty}>
            <Text style={styles.emptyIcon}>📖</Text>
            <Text style={styles.emptyTitle}>What are you preparing for?</Text>
            <Text style={styles.emptyDesc}>
              A professional exam, a job test or an interview. Add a subject, upload your books or videos, and start practising.
            </Text>
            <CCButton label="Create your first subject" onPress={() => setModalVisible(true)} />
          </View>
        )}

        {/* ── AI Quiz Feature ── */}
        <View style={styles.aiQuizCard}>
          <Text style={styles.aiQuizTitle}>✨ AI Quiz Generator</Text>
          <Text style={styles.aiQuizDesc}>Upload a PDF or paste a link to instantly generate up to 50 practice questions.</Text>
          <TouchableOpacity style={styles.aiQuizBtn} onPress={() => navigation.navigate('AiQuizSetup')}>
            <Text style={styles.aiQuizBtnText}>Generate Quiz</Text>
          </TouchableOpacity>
        </View>

        {/* ── Course list ── */}
        {filtered.length > 0 && (
          <>
            <Text style={styles.sectionLabel}>YOUR SUBJECTS</Text>
            {filtered.map((course, index) => {
              const accent   = accentFor(index);
              const emoji    = emojiFor(index);
              const progress = course.bestScore !== null
                ? Math.round((course.bestScore / 10) * 100)
                : 0;

              return (
                <TouchableOpacity
                  key={course._id}
                  style={[
                    styles.courseCard,
                    course.weakCount > 0 && styles.courseCardWeak,
                  ]}
                  activeOpacity={0.75}
                  onPress={() => navigation.navigate('DrillSubject', {
                    subjectId: course._id,
                    subjectName: course.name,
                  })}
                >
                  {/* Icon */}
                  <View style={[styles.courseIcon, { backgroundColor: accent.bg }]}>
                    <Text style={{ fontSize: 22 }}>{emoji}</Text>
                  </View>

                  {/* Body */}
                  <View style={styles.courseBody}>
                    <Text style={styles.courseName} numberOfLines={1}>{course.name}</Text>

                    <View style={styles.courseMeta}>
                      <Text style={styles.courseMetaText}>
                        {course.totalQuestions} question{course.totalQuestions !== 1 ? 's' : ''}
                      </Text>
                      {course.weakCount > 0 && (
                        <>
                          <Text style={styles.courseMetaDot}>·</Text>
                          <View style={styles.weakPill}>
                            <Text style={styles.weakPillText}>⚠️ {course.weakCount} weak</Text>
                          </View>
                        </>
                      )}
                      {course.totalQuestions === 0 && (
                        <View style={styles.notStartedPill}>
                          <Text style={styles.notStartedText}>not started</Text>
                        </View>
                      )}
                    </View>

                    {/* Progress bar */}
                    <View style={styles.progressRow}>
                      <View style={styles.progressTrack}>
                        <View style={[
                          styles.progressFill,
                          { width: `${progress}%` as any, backgroundColor: accent.text },
                        ]} />
                      </View>
                      <Text style={styles.progressPct}>{progress}%</Text>
                    </View>
                  </View>

                  {/* Score + arrow */}
                  <View style={styles.courseRight}>
                    {course.lastScore !== null && (
                      <View style={styles.scoreBadge}>
                        <Text style={[styles.scoreVal, { color: accent.text }]}>
                          {course.lastScore}/10
                        </Text>
                        <Text style={styles.scoreSub}>last</Text>
                      </View>
                    )}
                    <ChevronRightIcon />
                  </View>
                </TouchableOpacity>
              );
            })}
          </>
        )}

        {/* No search results */}
        {courses.length > 0 && filtered.length === 0 && (
          <View style={styles.noResults}>
            <Text style={styles.noResultsText}>No subjects match "{search}"</Text>
          </View>
        )}

        <View style={{ height: 80 }} />
      </ScrollView>

      {/* ── FAB — only once there's a list to add alongside; the empty state
           above already has its own "Create your first subject" CTA, so a
           second floating "+" there would just be a redundant tap target. */}
      {courses.length > 0 && (
        <TouchableOpacity style={styles.fab} onPress={() => setModalVisible(true)}>
          <PlusIcon size={24} />
        </TouchableOpacity>
      )}

      {/* ── Create course modal ── */}
      <Modal
        visible={modalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setModalVisible(false)}
      >
        <Pressable style={styles.overlay} onPress={() => setModalVisible(false)}>
          <Pressable style={styles.sheet} onPress={() => {}}>
            <View style={styles.sheetHandle} />

            <View style={styles.sheetHeader}>
              <BookIcon color={Colors.brand} />
              <Text style={styles.sheetTitle}>New Subject</Text>
            </View>
            <Text style={styles.sheetSub}>
              Name what you are preparing for — e.g. "ICAN Taxation" or "Graduate trainee test"
            </Text>

            <Text style={styles.inputLabel}>Subject name</Text>
            <TextInput
              style={styles.input}
              placeholder="e.g. ACCA Financial Management"
              placeholderTextColor={Colors.textMuted}
              value={newName}
              onChangeText={setNewName}
              autoFocus
            />

            <Text style={[styles.inputLabel, { marginTop: 12 }]}>Description (optional)</Text>
            <TextInput
              style={styles.input}
              placeholder="What is this subject about?"
              placeholderTextColor={Colors.textMuted}
              value={newDesc}
              onChangeText={setNewDesc}
            />

            <View style={styles.sheetBtns}>
              <TouchableOpacity
                style={styles.cancelBtn}
                onPress={() => { setModalVisible(false); setNewName(''); setNewDesc(''); }}
              >
                <Text style={styles.cancelText}>Cancel</Text>
              </TouchableOpacity>
              <CCButton
                label="Create course"
                onPress={handleCreate}
                loading={creating}
                style={{ flex: 2 }}
              />
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </SafeAreaView>
  );
}

// ── Styles ────────────────────────────────────────────────────────
const styles = StyleSheet.create({
  safe:   { flex: 1, backgroundColor: '#F8FAFC' },
  loader: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  scroll: { paddingBottom: 120 },

  // Header
  header:   { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', padding: 20, paddingBottom: 8 },
  title:    { fontSize: 30, fontWeight: '800', color: '#0F172A', letterSpacing: -0.8 },
  subtitle: { fontSize: 13, color: '#94A3B8', fontWeight: '500', marginTop: 4 },
  addBtn:   { width: 44, height: 44, borderRadius: 22, backgroundColor: Colors.brand, alignItems: 'center', justifyContent: 'center' },

  // Search
  searchBar:   { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: '#fff', borderWidth: 1, borderColor: '#E2E8F0', borderRadius: 14, padding: 11, marginHorizontal: 20, marginBottom: 4 },
  searchInput: { flex: 1, fontSize: 14, color: '#0F172A', padding: 0 },

  // Stats strip
  statsStrip: { paddingHorizontal: 20, paddingVertical: 16, gap: 10 },
  statChip:   { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: '#fff', borderWidth: 1, borderColor: '#E2E8F0', borderRadius: 12, paddingHorizontal: 14, paddingVertical: 10 },
  statChipIcon:  { fontSize: 16 },
  statChipVal:   { fontSize: 15, fontWeight: '800', color: '#0F172A' },
  statChipLabel: { fontSize: 11, color: '#94A3B8', fontWeight: '500' },

  // Section label
  sectionLabel: { fontSize: 11, fontWeight: '700', color: '#94A3B8', letterSpacing: 1.2, paddingHorizontal: 20, paddingBottom: 10, paddingTop: 4 },

  // Course card
  courseCard: {
    flexDirection: 'row', alignItems: 'center', gap: 14,
    backgroundColor: '#fff', borderWidth: 1, borderColor: '#E2E8F0',
    borderRadius: 20, padding: 16, marginHorizontal: 20, marginBottom: 10,
  },
  courseCardWeak: { borderColor: '#FDE68A' },
  courseIcon: { width: 52, height: 52, borderRadius: 16, alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  courseBody: { flex: 1, minWidth: 0 },
  courseName: { fontSize: 16, fontWeight: '700', color: '#0F172A', marginBottom: 3 },
  courseMeta: { flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap', marginBottom: 8 },
  courseMetaText: { fontSize: 12, color: '#94A3B8', fontWeight: '500' },
  courseMetaDot:  { fontSize: 12, color: '#CBD5E1' },

  weakPill:      { backgroundColor: '#FEF3C7', borderRadius: 999, paddingHorizontal: 8, paddingVertical: 2 },
  weakPillText:  { fontSize: 11, fontWeight: '700', color: '#D97706' },
  notStartedPill:{ backgroundColor: '#F1F5F9', borderRadius: 999, paddingHorizontal: 8, paddingVertical: 2 },
  notStartedText:{ fontSize: 11, fontWeight: '600', color: '#94A3B8' },

  progressRow:  { flexDirection: 'row', alignItems: 'center', gap: 8 },
  progressTrack:{ flex: 1, height: 4, backgroundColor: '#F1F5F9', borderRadius: 2, overflow: 'hidden' },
  progressFill: { height: 4, borderRadius: 2 },
  progressPct:  { fontSize: 11, fontWeight: '700', color: '#64748B', width: 30, textAlign: 'right' },

  courseRight: { alignItems: 'flex-end', gap: 6, flexShrink: 0 },
  scoreBadge:  { alignItems: 'flex-end' },
  scoreVal:    { fontSize: 20, fontWeight: '800', lineHeight: 22 },
  scoreSub:    { fontSize: 10, color: '#94A3B8', fontWeight: '500' },

  // No results
  noResults:     { alignItems: 'center', paddingVertical: 32 },
  noResultsText: { fontSize: 14, color: '#94A3B8' },

  // Empty state
  empty:       { margin: 20, backgroundColor: '#fff', borderWidth: 1.5, borderColor: '#E2E8F0', borderStyle: 'dashed', borderRadius: 20, padding: 40, alignItems: 'center' },
  emptyIcon:   { fontSize: 42, marginBottom: 12 },
  emptyTitle:  { fontSize: 18, fontWeight: '700', color: '#0F172A', marginBottom: 6 },
  emptyDesc:   { fontSize: 13, color: '#94A3B8', lineHeight: 20, textAlign: 'center', marginBottom: 24 },

  // FAB
  fab: {
    position: 'absolute', bottom: 100, right: 22,
    width: 56, height: 56, borderRadius: 28,
    backgroundColor: Colors.brand,
    alignItems: 'center', justifyContent: 'center',
    shadowColor: Colors.brand, shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3, shadowRadius: 16, elevation: 8,
  },

  // Modal
  overlay:    { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'flex-end' },
  sheet:      { backgroundColor: '#fff', borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: 24, paddingBottom: 40 },
  sheetHandle:{ width: 36, height: 4, backgroundColor: '#E2E8F0', borderRadius: 2, alignSelf: 'center', marginBottom: 20 },
  sheetHeader:{ flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 6 },
  sheetTitle: { fontSize: 22, fontWeight: '800', color: '#0F172A' },
  sheetSub:   { fontSize: 13, color: '#94A3B8', lineHeight: 20, marginBottom: 20 },
  inputLabel: { fontSize: 12, fontWeight: '700', color: '#64748B', marginBottom: 6, letterSpacing: 0.3 },
  input:      { backgroundColor: '#F8FAFC', borderRadius: 12, borderWidth: 1, borderColor: '#E2E8F0', padding: 14, fontSize: 15, color: '#0F172A' },
  sheetBtns:  { flexDirection: 'row', gap: 12, marginTop: 24 },
  cancelBtn:  { flex: 1, padding: 15, borderRadius: 12, borderWidth: 1, borderColor: '#E2E8F0', alignItems: 'center' },
  cancelText: { fontSize: 14, fontWeight: '600', color: '#64748B' },

  // AI Quiz Card
  aiQuizCard: { backgroundColor: '#EEF2FF', marginHorizontal: 20, padding: 20, borderRadius: 20, marginBottom: 20, borderWidth: 1, borderColor: '#C7D2FE' },
  aiQuizTitle: { fontSize: 16, fontWeight: '800', color: '#3730A3', marginBottom: 6 },
  aiQuizDesc: { fontSize: 13, color: '#4338CA', lineHeight: 20, marginBottom: 16 },
  aiQuizBtn: { backgroundColor: '#4F46E5', alignSelf: 'flex-start', paddingHorizontal: 20, paddingVertical: 10, borderRadius: 999 },
  aiQuizBtnText: { color: '#fff', fontSize: 13, fontWeight: '700' },
});