// ─── RootNavigator.tsx ───────────────────────────────────────────
import React, { useEffect } from 'react';
import { BackHandler } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useSelector } from 'react-redux';
import { RootState } from '../store/store';
import { navigationRef } from './navigationRef';
import DesktopShell, { DesktopAuthFrame } from './DesktopShell';

import type {
  RootStackParamList,
  AppStackParamList,
  AuthStackParamList,
} from './types';

// ── Auth ──────────────────────────────────────────────────────────
import LoginScreen          from '../screens/auth/LoginScreen';
import ForgotPasswordScreen from '../screens/auth/ForgotPasswordScreen';
import ResetPasswordScreen  from '../screens/auth/ResetPasswordScreen';

// ── Core tabs ─────────────────────────────────────────────────────
import BottomTabNavigator from './BottomTabNavigator';

// ── DrillPad (the learner's own subjects) ────────────────────────
import ScenarioScreen from "../screens/drillpad/ScenarioScreen";
import PathwaysScreen from "../screens/drillpad/PathwaysScreen";
import SkillsProfileScreen from "../screens/drillpad/SkillsProfileScreen";
import GroupsScreen from "../screens/drillpad/GroupsScreen";
import StudyPickerScreen from "../screens/drillpad/StudyPickerScreen";
import DrillSubjectScreen      from '../screens/drillpad/DrillSubjectScreen';
import DrillAddQuestionsScreen from '../screens/drillpad/DrillAddQuestionsScreen';
import DrillSessionScreen      from '../screens/drillpad/DrillSessionScreen';
import DrillResultsScreen      from '../screens/drillpad/DrillResultsScreen';
import FlashcardScreen         from '../screens/drillpad/FlashcardScreen';
import AILessonScreen          from '../screens/drillpad/AILessonScreen';
import PodcastPlayerScreen     from '../screens/drillpad/Podcastplayerscreen';
import WhiteboardLibraryScreen    from '../screens/drillpad/WhiteboardLibraryScreen';
import WhiteboardCreateScreen     from '../screens/drillpad/WhiteboardCreateScreen';
import WhiteboardPlayerScreen     from '../screens/drillpad/WhiteboardPlayerScreen';
import LectureVideoLibraryScreen  from '../screens/drillpad/LectureVideoLibraryScreen';
import LectureVideoPlayerScreen   from '../screens/drillpad/LectureVideoPlayerScreen';
import PracticeSessionScreen      from '../screens/drillpad/PracticeSessionScreen';
import WhiteboardGeneratingScreen from '../screens/drillpad/WhiteboardGeneratingScreen';
import SubjectMaterialsScreen from '../screens/drillpad/SubjectMaterialsScreen';
import AiQuizSetupScreen   from '../screens/drillpad/AiQuizSetupScreen';
import AiQuizSessionScreen from '../screens/drillpad/AiQuizSessionScreen';
import AiQuizResultsScreen from '../screens/drillpad/AiQuizResultsScreen';
import SubjectChatScreen from '../screens/drillpad/SubjectChatScreen';

// ── Banking exams, Company Tracks, To-Do ─────────────────────────
import BankReadyStackNavigator from './BankReadyStackNavigator';
import CompanyTrackHomeScreen from '../screens/companytrack/CompanyTrackHomeScreen';
import CompanyTestResultsScreen from '../screens/companytrack/CompanyTestResultsScreen';
import CompanyHistoryScreen from '../screens/companytrack/CompanyHistoryScreen';
import CompanyAptitudeTestStageScreen from '../screens/companytrack/CompanyAptitudeTestStageScreen';
import TodoListScreen from '../screens/todo/TodoListScreen';
import TaskDetailScreen from '../screens/todo/TaskDetailScreen';

// ── Prep-to-Standard ─────────────────────────────────────────────
import DiagnosticRunnerScreen     from '../screens/prep/DiagnosticRunnerScreen';
import ReadinessScorecardScreen   from '../screens/prep/ReadinessScorecardScreen';
import MicroDrillPlayerScreen     from '../screens/prep/MicroDrillPlayerScreen';
import WorkplaceStudioScreen      from '../screens/prep/WorkplaceStudioScreen';
import VoiceInterviewScreen       from '../screens/prep/VoiceInterviewScreen';
import PrepProgressSettingsScreen from '../screens/prep/PrepProgressSettingsScreen';

// ── Help ──────────────────────────────────────────────────────────
import HelpScreen from '../screens/profile/HelpScreen';

// ─────────────────────────────────────────────────────────────────
const RootStack = createNativeStackNavigator<RootStackParamList>();
const AuthStack = createNativeStackNavigator<AuthStackParamList>();
const AppStack  = createNativeStackNavigator<AppStackParamList>();

// ── Auth Navigator ────────────────────────────────────────────────
function AuthNavigator() {
  return (
    <AuthStack.Navigator screenOptions={{ headerShown: false }}>
      <AuthStack.Screen name="Login"          component={LoginScreen} />
      <AuthStack.Screen name="ForgotPassword" component={ForgotPasswordScreen} />
      <AuthStack.Screen name="ResetPassword"  component={ResetPasswordScreen} />
    </AuthStack.Navigator>
  );
}

// ── App Navigator ─────────────────────────────────────────────────
function AppNavigator() {
  return (
    <AppStack.Navigator screenOptions={{ headerShown: false }}>

            <AppStack.Screen name="MainTabs" component={BottomTabNavigator} />

      {/* ── Prep-to-Standard (opened from the Prep tab, Home and Progress) ── */}
      <AppStack.Screen name="DiagnosticRunner"   component={DiagnosticRunnerScreen}   options={{ gestureEnabled: false }} />
      <AppStack.Screen name="ReadinessScorecard" component={ReadinessScorecardScreen} options={{ gestureEnabled: false }} />
      <AppStack.Screen name="MicroDrillPlayer"   component={MicroDrillPlayerScreen} />
      <AppStack.Screen name="WorkplaceStudio"    component={WorkplaceStudioScreen} />
      <AppStack.Screen name="VoiceInterview"     component={VoiceInterviewScreen} />
      <AppStack.Screen name="PrepProgress"       component={PrepProgressSettingsScreen} />

      {/* ── DrillPad ── */}
      <AppStack.Screen name="SubjectChat" component={SubjectChatScreen} />
      <AppStack.Screen name="StudyPicker"       component={StudyPickerScreen} />
      <AppStack.Screen name="Scenario"          component={ScenarioScreen} />
      <AppStack.Screen name="Pathways"          component={PathwaysScreen} />
      <AppStack.Screen name="SkillsProfile"     component={SkillsProfileScreen} />
      <AppStack.Screen name="Groups"            component={GroupsScreen} />
      <AppStack.Screen name="DrillSubject"      component={DrillSubjectScreen} />
      <AppStack.Screen name="DrillAddQuestions" component={DrillAddQuestionsScreen} />
      <AppStack.Screen name="DrillSession"      component={DrillSessionScreen}  options={{ gestureEnabled: false }} />
      <AppStack.Screen name="DrillResults"      component={DrillResultsScreen}  options={{ gestureEnabled: false }} />
      <AppStack.Screen name="Flashcard"         component={FlashcardScreen}     options={{ gestureEnabled: false }} />
      <AppStack.Screen name="AILesson"          component={AILessonScreen}      options={{ gestureEnabled: false }} />
      <AppStack.Screen name="PodcastPlayer"     component={PodcastPlayerScreen} options={{ gestureEnabled: false }} />
      <AppStack.Screen name="SubjectMaterials" component={SubjectMaterialsScreen} />
      <AppStack.Screen name="WhiteboardLibrary"    component={WhiteboardLibraryScreen} />
      <AppStack.Screen name="WhiteboardCreate"     component={WhiteboardCreateScreen} />
      <AppStack.Screen name="WhiteboardGenerating" component={WhiteboardGeneratingScreen} options={{ gestureEnabled: false }} />
      <AppStack.Screen name="WhiteboardPlayer"     component={WhiteboardPlayerScreen} />
      <AppStack.Screen name="LectureVideoLibrary" component={LectureVideoLibraryScreen} />
      <AppStack.Screen name="LectureVideoPlayer"  component={LectureVideoPlayerScreen} />
      <AppStack.Screen name="PracticeSession"    component={PracticeSessionScreen} />
      <AppStack.Screen name="AiQuizSetup"   component={AiQuizSetupScreen} />
      <AppStack.Screen name="AiQuizSession" component={AiQuizSessionScreen} options={{ gestureEnabled: false }} />
      <AppStack.Screen name="AiQuizResults" component={AiQuizResultsScreen} options={{ gestureEnabled: false }} />

      {/* ── Banking exams, Company Tracks, To-Do ── */}
      <AppStack.Screen name="BankReady" component={BankReadyStackNavigator} />
      <AppStack.Screen name="CompanyTrackHome" component={CompanyTrackHomeScreen} />
      <AppStack.Screen name="AptitudeTestStage" component={CompanyAptitudeTestStageScreen} />
      <AppStack.Screen name="CompanyTestResults" component={CompanyTestResultsScreen} />
      <AppStack.Screen name="CompanyHistory" component={CompanyHistoryScreen} />
      <AppStack.Screen name="TodoList"   component={TodoListScreen} />
      <AppStack.Screen name="TaskDetail" component={TaskDetailScreen} />

      <AppStack.Screen name="Help" component={HelpScreen} />

    </AppStack.Navigator>
  );
}

// ── Desktop wrappers (no-ops on phones, see DesktopShell.tsx) ─────
function AppNavigatorInShell() {
  return <DesktopShell><AppNavigator /></DesktopShell>;
}

function AuthNavigatorInFrame() {
  return <DesktopAuthFrame><AuthNavigator /></DesktopAuthFrame>;
}

// ── Root Navigator ────────────────────────────────────────────────
export default function RootNavigator() {
  const user = useSelector((s: RootState) => s.auth.user);

  // The AppStack is flat (MainTabs sits alongside the pushed screens rather
  // than nesting them under their own tab), so once those pushed screens run
  // out of back history, the hardware back button falls through to closing
  // the app instead of surfacing the tab bar. Only step in at that exact
  // terminal point — every normal in-flow "go back one screen" press still
  // falls through untouched via the early `canGoBack()` return.
  useEffect(() => {
    if (!user) return;
    const onBackPress = () => {
      if (navigationRef.canGoBack()) {
        return false;
      }
      if (navigationRef.getCurrentRoute()?.name === 'Home') {
        return false;
      }
      navigationRef.navigate('MainTabs', { screen: 'Home' });
      return true;
    };
    const sub = BackHandler.addEventListener('hardwareBackPress', onBackPress);
    return () => sub.remove();
  }, [user]);

  return (
    <NavigationContainer ref={navigationRef}>
      <RootStack.Navigator screenOptions={{ headerShown: false, animation: 'fade' }}>
        {user ? (
          <RootStack.Screen name="App"  component={AppNavigatorInShell}  />
        ) : (
          <RootStack.Screen name="Auth" component={AuthNavigatorInFrame} />
        )}
      </RootStack.Navigator>
    </NavigationContainer>
  );
}