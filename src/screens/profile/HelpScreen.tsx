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
    a: "For job-test practice, open Prep, pick your track and take the 12-question diagnostic. After that, do one short drill a day. For your own school or exam subjects, open DrillPad.",
  },
  {
    q: "What is DrillPad?",
    a: "DrillPad is for your own subjects. Create a subject, add your notes, a PDF or questions, and EduXL turns them into quizzes, flashcards and lessons. Prep is separate: it has ready-made practice for job tests.",
  },
  {
    q: "How is my readiness calculated?",
    a: "We look at two things for each skill: accuracy (how many you get right) and pace (seconds per question). A skill shows READY when you reach the target for both. Recent sessions count more than older ones.",
  },
  {
    q: "What is a Twin Question?",
    a: "When you miss a question in a drill, you get a second one on the same rule or skill. If you get it right, you have learned the rule and not just the answer.",
  },
  {
    q: "What is in Studio and the voice interview?",
    a: "Studio has written workplace tasks: a short memo and a data table with problems to spot. The voice interview lets you record a spoken answer. Both show the marking checklist before you start. If your microphone or network fails, you can type your answer instead.",
  },
  {
    q: "Where are Banking Exams, Company Tracks and my to-do list?",
    a: "Banking Exams and Company Tracks are on the Tracks tab and on Home. Your to-do list opens from My Tasks on Home. Practice in Prep and Banking Exams also counts towards your XP and streak in Progress.",
  },
  {
    q: "What if an answer or a score looks wrong?",
    a: "Tap \"Flag this answer\" and tell us what is wrong. A person reviews every flag.",
  },
  {
    q: "What if my network drops?",
    a: "The diagnostic saves every answer on your phone, so you can close the app and continue later. You need a connection to load a new drill and to submit your answers.",
  },
  {
    q: "How do I get daily reminders?",
    a: "Open Prep, tap Readiness & reminders, turn on reminders, add your phone number and choose a time. You can turn them off at any time.",
  },
  {
    q: "Is EduXL linked to any employer or test company?",
    a: "No. All questions are original practice material. Your readiness score is an estimate to guide your practice. It does not guarantee a job or a test result.",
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
