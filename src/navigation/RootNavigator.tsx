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

// ── Prep-to-Standard MVP v1 ──────────────────────────────────────
// Other screens stay on disk but are not registered or bundled.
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

      {/* ── Prep-to-Standard MVP v1 (7 core screens; non-MVP hidden from nav, code intact) ── */}
      <AppStack.Screen name="MainTabs" component={BottomTabNavigator} />
      <AppStack.Screen name="DiagnosticRunner"   component={DiagnosticRunnerScreen}   options={{ gestureEnabled: false }} />
      <AppStack.Screen name="ReadinessScorecard" component={ReadinessScorecardScreen} options={{ gestureEnabled: false }} />
      <AppStack.Screen name="MicroDrillPlayer"   component={MicroDrillPlayerScreen} />
      <AppStack.Screen name="WorkplaceStudio"    component={WorkplaceStudioScreen} />
      <AppStack.Screen name="VoiceInterview"     component={VoiceInterviewScreen} />
      <AppStack.Screen name="PrepProgress"       component={PrepProgressSettingsScreen} />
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