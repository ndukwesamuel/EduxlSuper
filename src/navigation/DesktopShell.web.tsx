// ─── DesktopShell (web/desktop) ───────────────────────────────────
// Phone-sized browsers (the installable PWA) keep the bottom tab bar and get
// the full width. Desktop replaces the bottom tab bar with a permanent left sidebar that
// stays visible on every screen, including pushed ones (a lecture video,
// a quiz). Screens render in a centered column so phone-designed layouts
// don't stretch edge to edge on a wide monitor.
import React, { useEffect } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useNavigation, useNavigationState } from '@react-navigation/native';
import { useSelector } from 'react-redux';
import Svg, { Circle, Path } from 'react-native-svg';
import type { RootState } from '../store/store';
import { navigationRef } from './navigationRef';
import { GraduateIcon, HomeIcon, LearnIcon, ProfileIcon, ProgressIcon, TargetIcon } from './BottomTabNavigator';
import { Colors, FontSize, FontWeight, Radius, Spacing } from '../theme';
import { useWideWeb } from '../hooks/useWideWeb';
import InstallBanner from '../platform/InstallBanner';

const SIDEBAR_WIDTH = 240;
const CONTENT_MAX_WIDTH = 1000;

type Section = 'Home' | 'DrillPad' | 'Prep' | 'CompanyTracks' | 'BankReady' | 'TodoList' | 'Progress' | 'Profile' | 'Help';
type IconProps = { color: string; size?: number };

function TodoIcon({ color, size = 24 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none"
      stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <Path d="M9 11l3 3L22 4" />
      <Path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" />
    </Svg>
  );
}

function BankIcon({ color, size = 24 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none"
      stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <Path d="M3 10l9-6 9 6" />
      <Path d="M5 10v8M10 10v8M14 10v8M19 10v8M3 21h18" />
    </Svg>
  );
}

function HelpIcon({ color, size = 24 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none"
      stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <Circle cx="12" cy="12" r="10" />
      <Path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3" />
      <Path d="M12 17h.01" />
    </Svg>
  );
}

const MAIN_ITEMS: { key: Section; label: string; Icon: React.ComponentType<IconProps> }[] = [
  { key: 'Home',          label: 'Home',           Icon: HomeIcon },
  { key: 'DrillPad',      label: 'DrillPad',       Icon: LearnIcon },
  { key: 'Prep',          label: 'Prep',           Icon: TargetIcon },
  { key: 'CompanyTracks', label: 'Company Tracks', Icon: GraduateIcon },
  { key: 'BankReady',     label: 'Banking Exams',  Icon: BankIcon },
  { key: 'TodoList',      label: 'To-Do',          Icon: TodoIcon },
  { key: 'Progress',      label: 'Progress',       Icon: ProgressIcon },
];

const FOOTER_ITEMS: typeof MAIN_ITEMS = [
  { key: 'Profile', label: 'Profile', Icon: ProfileIcon },
  { key: 'Help',    label: 'Help',    Icon: HelpIcon },
];

const TAB_SECTIONS: Section[] = ['Home', 'DrillPad', 'Prep', 'CompanyTracks', 'Progress', 'Profile'];

// Pushed screens light up the sidebar item they belong to.
const DRILLPAD_SCREENS = /^(Drill|Flashcard|AILesson|Podcast|Subject|Whiteboard|LectureVideo|PracticeSession|AiQuiz)/;
const PREP_SCREENS = /^(MicroDrillPlayer|DiagnosticRunner|ReadinessScorecard|WorkplaceStudio|VoiceInterview|PrepProgress)/;
const COMPANY_SCREENS = /^(Company|AptitudeTestStage)/;

function activeRouteNames(state: any): string[] {
  const names: string[] = [];
  let node = state;
  while (node?.routes) {
    const route = node.routes[node.index ?? 0];
    names.push(route.name);
    node = route.state;
  }
  return names;
}

function sectionFor(names: string[]): Section | null {
  const tabsAt = names.indexOf('MainTabs');
  if (tabsAt >= 0) return (names[tabsAt + 1] as Section) ?? 'Home';
  // Before any navigation the nested state isn't built yet: we're on Home.
  if (names.length <= 1) return 'Home';
  // BankReady is its own nested stack, so match it before its inner screens.
  if (names.includes('BankReady')) return 'BankReady';
  const screen = names[names.length - 1];
  if (screen === 'Help') return 'Help';
  if (screen === 'TodoList' || screen === 'TaskDetail') return 'TodoList';
  if (PREP_SCREENS.test(screen)) return 'Prep';
  if (DRILLPAD_SCREENS.test(screen)) return 'DrillPad';
  if (COMPANY_SCREENS.test(screen)) return 'CompanyTracks';
  return null;
}

function NavItem({ label, Icon, active, onPress }: {
  label: string; Icon: React.ComponentType<IconProps>; active: boolean; onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="link"
      style={({ hovered }: any) => [styles.item, active ? styles.itemActive : hovered && styles.itemHover]}
    >
      <Icon color={active ? Colors.brand : Colors.textSecondary} size={20} />
      <Text style={[styles.itemLabel, active && styles.itemLabelActive]}>{label}</Text>
    </Pressable>
  );
}

function useBackShortcuts() {
  useEffect(() => {
    const goBack = () => {
      if (navigationRef.isReady() && navigationRef.canGoBack()) navigationRef.goBack();
    };
    const onKey = (e: KeyboardEvent) => {
      const inField = (e.target as HTMLElement)?.closest?.('input, textarea, [contenteditable="true"]');
      if ((e.metaKey && e.key === '[') || (e.altKey && e.key === 'ArrowLeft' && !inField)) {
        e.preventDefault();
        goBack();
      }
    };
    const onMouse = (e: MouseEvent) => {
      if (e.button === 3) goBack(); // mouse "back" side button
    };
    window.addEventListener('keydown', onKey);
    window.addEventListener('mouseup', onMouse);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('mouseup', onMouse);
    };
  }, []);
}

export default function DesktopShell({ children }: { children: React.ReactNode }) {
  const navigation = useNavigation<any>();
  const active = useNavigationState((state) => sectionFor(activeRouteNames(state)));
  const user = useSelector((s: RootState) => s.auth.user);
  const wide = useWideWeb();
  useBackShortcuts();

  const go = (key: Section) => {
    if (TAB_SECTIONS.includes(key)) {
      navigation.navigate('App', { screen: 'MainTabs', params: { screen: key } });
    } else {
      navigation.navigate('App', { screen: key });
    }
  };

  return (
    <View style={styles.root}>
      {wide && <View style={styles.sidebar}>
        <View style={styles.brandRow}>
          <View style={styles.logo}>
            <Text style={styles.logoText}>E</Text>
          </View>
          <Text style={styles.brandName}>EduXL</Text>
        </View>

        <View style={styles.nav}>
          {MAIN_ITEMS.map((it) => (
            <NavItem key={it.key} label={it.label} Icon={it.Icon} active={active === it.key} onPress={() => go(it.key)} />
          ))}
        </View>

        <View style={styles.footer}>
          {FOOTER_ITEMS.map((it) => (
            <NavItem key={it.key} label={it.label} Icon={it.Icon} active={active === it.key} onPress={() => go(it.key)} />
          ))}
          {!!user && (
            <View style={styles.userRow}>
              <View style={styles.avatar}>
                <Text style={styles.avatarText}>{user.name?.charAt(0).toUpperCase()}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.userName} numberOfLines={1}>{user.name}</Text>
                <Text style={styles.userEmail} numberOfLines={1}>{user.email}</Text>
              </View>
            </View>
          )}
        </View>
      </View>}

      <View style={styles.contentOuter}>
        <View style={[styles.content, !wide && styles.contentPhone]}>
          {!wide && <InstallBanner />}
          <View style={{ flex: 1 }}>{children}</View>
        </View>
      </View>
    </View>
  );
}

/** Login / forgot-password: a centered card instead of a full-width phone screen. */
export function DesktopAuthFrame({ children }: { children: React.ReactNode }) {
  const wide = useWideWeb();
  return (
    <View style={[styles.authRoot, !wide && { padding: 0 }]}>
      <View style={[styles.authCard, !wide && styles.authCardPhone]}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, flexDirection: 'row', backgroundColor: Colors.surface2 },

  sidebar: {
    width: SIDEBAR_WIDTH,
    backgroundColor: Colors.surface,
    borderRightWidth: 1,
    borderRightColor: Colors.border,
    paddingHorizontal: Spacing.md,
    paddingTop: Spacing['2xl'],
    paddingBottom: Spacing.lg,
  },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, paddingHorizontal: Spacing.sm, marginBottom: Spacing['2xl'] },
  logo: { width: 32, height: 32, borderRadius: Radius.md, backgroundColor: Colors.brand, alignItems: 'center', justifyContent: 'center' },
  logoText: { color: Colors.textInverse, fontWeight: FontWeight.extrabold, fontSize: FontSize.bodyLarge },
  brandName: { fontSize: FontSize.heading2, fontWeight: FontWeight.extrabold, color: Colors.textPrimary },

  nav: { gap: 2 },
  footer: { marginTop: 'auto', gap: 2 },

  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    paddingVertical: Spacing.sm + 2,
    paddingHorizontal: Spacing.md,
    borderRadius: Radius.md,
  },
  itemHover: { backgroundColor: Colors.surface2 },
  itemActive: { backgroundColor: Colors.numericalBg },
  itemLabel: { fontSize: FontSize.body, fontWeight: FontWeight.medium, color: Colors.textSecondary },
  itemLabelActive: { color: Colors.brand, fontWeight: FontWeight.semibold },

  userRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    marginTop: Spacing.md,
    paddingTop: Spacing.md,
    paddingHorizontal: Spacing.sm,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  avatar: { width: 32, height: 32, borderRadius: Radius.full, backgroundColor: Colors.brandDark, alignItems: 'center', justifyContent: 'center' },
  avatarText: { color: Colors.textInverse, fontWeight: FontWeight.bold, fontSize: FontSize.bodySmall },
  userName: { fontSize: FontSize.bodySmall, fontWeight: FontWeight.semibold, color: Colors.textPrimary },
  userEmail: { fontSize: FontSize.micro, color: Colors.textMuted },

  contentOuter: { flex: 1, alignItems: 'center' },
  content: {
    flex: 1,
    width: '100%',
    maxWidth: CONTENT_MAX_WIDTH,
    backgroundColor: Colors.background,
    borderLeftWidth: 1,
    borderRightWidth: 1,
    borderColor: Colors.border,
    overflow: 'hidden',
  },

  contentPhone: { maxWidth: undefined, borderLeftWidth: 0, borderRightWidth: 0 },

  authRoot: { flex: 1, backgroundColor: '#0B1222', alignItems: 'center', justifyContent: 'center', padding: Spacing['2xl'] },
  authCard: {
    flex: 1,
    width: '100%',
    maxWidth: 480,
    maxHeight: 900,
    borderRadius: Radius['2xl'],
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  authCardPhone: { maxWidth: undefined, maxHeight: undefined, borderRadius: 0, borderWidth: 0 },
});
