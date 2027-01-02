

import { DrillSessionResult } from  "../../config/client"  //'../api/client';

export type RootStackParamList = {
  Auth: undefined;
  App:  undefined;
};

export type AuthStackParamList = {
  Login: undefined;
  ForgotPassword: undefined;
ResetPassword:  { email: string };
SubjectMaterials: { subjectId: string; subjectName: string };
};

export type AppTabParamList = {
  Home:          undefined;
  DrillPad:      undefined;
  Prep:          { section?: 'skills' | 'employers' } | undefined;
  Progress:      undefined;
  Profile:       undefined;
};

export type BankReadyStackParamList = {
  BankReady: undefined;
  Test: {
    module:      'numerical' | 'verbal' | 'logical' | 'abstract';
    mode:        'exam' | 'practice' | 'speed';
    difficulty?: 'easy' | 'medium' | 'hard' | 'mixed';
    tag?:        string;
  };
  Results: undefined;
  History: { module?: 'numerical' | 'verbal' | 'logical' | 'abstract' };
};

export type AppStackParamList = {
  // ── Core ──────────────────────────────────────────────────────────
  MainTabs: undefined;
  CompanyTrackHome:undefined;  // ← add this line

  // CompanyTrackHome: { companyId: string };
AptitudeTestStage: { companyId: string; stageType: string; stageName: string };
CompanyTestResults: {
  result: any;
  wrongAnswerDetails: any[];
  progress?: any;
  companyId: string;
  stageName: string;
};
CompanyHistory: { companyId: string };

  SubjectChat: { subjectId: string; subjectName: string; documentCount?: number; fileCount?: number; linkCount?: number };
  // ── BankReady ─────────────────────────────────────────────────────
  // Test/Results/History live inside BankReadyStackNavigator now, not
  // here — BankReady is a single flat entry into that nested stack.
  BankReady: undefined;

  // ── DrillPad ──────────────────────────────────────────────────────
  DrillSubject:      { subjectId: string; subjectName: string };
  DrillAddQuestions: { subjectId: string; subjectName: string };
  DrillSession:      { subjectId: string; subjectName: string; mode: 'practice' | 'exam' | 'weak'; count?: number; balanced?: boolean; adaptive?: boolean; sections?: string[] };
  StudyPicker:       { subjectId: string; subjectName: string };
  Scenario:          { subjectId: string };
  Pathways:          undefined;
  SkillsProfile:     undefined;
  Groups:            undefined;
  DrillResults:      { result: DrillSessionResult; subjectId: string; subjectName: string; mode: 'practice' | 'exam' | 'weak' };
  Flashcard:         { subjectId: string; subjectName: string };
  AILesson:          { subjectId: string; subjectName: string };
  PodcastPlayer:     { podcastId: string; subjectName: string };

  SubjectMaterials: { subjectId: string; subjectName: string };

  // ── Whiteboards & lecture videos ──────────────────────────────────
  WhiteboardLibrary: { subjectId: string; subjectName: string };
  WhiteboardCreate:  { subjectId: string; subjectName: string };
  WhiteboardGenerating: {
    subjectId:   string;
    subjectName: string;
    topic:       string;
    style:       'notebook' | 'card' | 'sketch' | 'chalk' | 'minimal';
    mode:        'topic' | 'file';
  };
  WhiteboardPlayer: {
    videoId:     string;
    subjectId?:  string;
    subjectName?:string;
    topic?:      string;
    style?:      string;
  };

  LectureVideoLibrary: { subjectId: string; subjectName: string };
  LectureVideoPlayer:  { videoId: string; subjectName?: string; startSeconds?: number };
  PracticeSession: {
    mode: 'chapter' | 'review';
    videoId?: string;
    chapterTitle?: string;
    chapterIndex?: number;
    subjectId?: string;
    subjectName?: string;
  };

  // ── AI File/Link Quiz ─────────────────────────────────────────────
  AiQuizSetup: { subjectId?: string; subjectName?: string } | undefined;
  AiQuizSession: { questions: any[]; subjectId?: string; subjectName?: string };
  AiQuizResults: { score: number; results: any[]; total: number; subjectId?: string; subjectName?: string };

  // ── To-Do List & Task Details ────────────────────────────────────
  TodoList: { category?: string } | undefined;
  TaskDetail: { taskId?: string; title?: string; category?: string } | undefined;

  // ── Prep-to-Standard MVP v1 (7 core screens) ──────────────────────
  DiagnosticRunner: { trackId: 'graduate-trainee' | 'vocational-health' };
  ReadinessScorecard: { result: any; trackId: 'graduate-trainee' | 'vocational-health' };
  MicroDrillPlayer: { trackId?: 'graduate-trainee' | 'vocational-health' } | undefined;
  WorkplaceStudio:  { trackId?: 'graduate-trainee' | 'vocational-health' } | undefined;
  VoiceInterview:   { trackId?: 'graduate-trainee' | 'vocational-health' } | undefined;
  PrepProgress:     undefined;

  Help: undefined;
};
