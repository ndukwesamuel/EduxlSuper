// ─── HelpScreen.tsx ────────────────────────────────────────────────
import React from "react";
import { View, Text, TouchableOpacity, StyleSheet, ScrollView } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { AppStackParamList } from "../../navigation/types";
import { Colors, FontSize, Radius, Spacing } from "../../theme";
import CCCard from "../../components/CCCard";

type Nav = NativeStackNavigationProp<AppStackParamList>;

const FAQS: { q: string; a: string }[] = [
  {
    q: "Where do I start?",
    a: "For company and banking tests, open Job Prep and pick one. For your own school or exam subjects, open DrillPad.",
  },
  {
    q: "What is DrillPad?",
    a: "DrillPad is for your own subjects. Create a subject, add your notes, a PDF or questions, and EduXL turns them into quizzes, flashcards and lessons. Job Prep is separate: it has ready-made practice tests by company.",
  },
  {
    q: "Where are Banking Exams, Company Tracks and my to-do list?",
    a: "Company tests and banking practice are in Job Prep. Your to-do list opens from My Tasks on Home.",
  },
  {
    q: "Is EduXL linked to any employer or test company?",
    a: "No. All questions are original practice material. Your scores are there to guide your practice. They do not guarantee a job or a test result.",
  },
];

export default function HelpScreen() {
  const navigation = useNavigation<Nav>();

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} hitSlop={12}>
          <Text style={styles.backText}>← Back</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Help & FAQ</Text>
        <View style={{ width: 44 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {FAQS.map((item) => (
          <CCCard key={item.q} style={styles.faqCard}>
            <Text style={styles.question}>{item.q}</Text>
            <Text style={styles.answer}>{item.a}</Text>
          </CCCard>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.lg,
    backgroundColor: Colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  backText: { fontSize: FontSize.body, color: Colors.brand, fontWeight: "600" },
  headerTitle: { fontSize: FontSize.heading3, fontWeight: "700", color: Colors.textPrimary },

  scroll: { padding: Spacing.lg, gap: Spacing.md, paddingBottom: Spacing["5xl"] },
  faqCard: { gap: Spacing.xs, marginBottom: Spacing.sm },
  question: { fontSize: FontSize.body, fontWeight: "700", color: Colors.textPrimary },
  answer: { fontSize: FontSize.bodySmall, color: Colors.textSecondary, lineHeight: 20 },
});
