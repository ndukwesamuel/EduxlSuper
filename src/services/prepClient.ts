// ─── prepClient.ts ───────────────────────────────────────────────
// Typed API client for the Prep-to-Standard v1 MVP loop (/api/v1/prep/*).

import api from '../../config/client';

export type TrackId = 'graduate-trainee' | 'vocational-health';
export type MasteryStatus = 'weak' | 'developing' | 'ready';

export interface TrackCompetency {
  key: string;
  label: string;
  shortLabel: string;
  description: string;
  targetAccuracyPct: number;
  targetPaceSec: number;
  source: 'bankready' | 'original';
}

export interface RubricCriterion {
  key: string;
  label: string;
  description: string;
  maxPoints: number;
}

export interface RubricScore {
  key: string;
  label: string;
  description: string;
  score: number;
  maxPoints: number;
  passed: boolean;
  note: string;
}

export interface MemoTaskSpec {
  id: string;
  trackId: TrackId;
  title: string;
  context: string;
  prompt: string;
  minWords: number;
  maxWords: number;
  rubric: RubricCriterion[];
  modelOutline: string;
}

export interface DataTaskSpec {
  id: string;
  trackId: TrackId;
  title: string;
  context: string;
  columns: string[];
  rows: (string | number)[][];
  prompt: string;
  expectedAnomalyHints: string[];
  rubric: RubricCriterion[];
  modelOutline: string;
}

export interface VoicePromptSpec {
  id: string;
  trackId: TrackId;
  pillar: string;
  prompt: string;
  idealDurationSec: number;
  maxDurationSec: number;
  frameworkSteps: { label: string; targetSec: number; tip: string }[];
  rubric: RubricCriterion[];
  tightStructureExample: string;
}

export interface TrackSummary {
  id: TrackId;
  name: string;
  subtitle: string;
  emoji: string;
  accentColor: string;
  phaseNote: string;
  xrRoadmapNote: string;
  targetAccuracyPct: number;
  targetPaceSec: number;
  diagnosticMinutes: number;
  diagnosticQuestionCount: number;
  dailyDrillMinutes: number;
  dailyDrillCount: number;
  hurdles: string[];
  eliminators: string[];
  competencies: TrackCompetency[];
  memoTaskCount: number;
  dataTaskCount: number;
  voicePromptCount: number;
}

export interface TrackBlueprint extends TrackSummary {
  memoTasks: MemoTaskSpec[];
  dataTasks: DataTaskSpec[];
  voicePrompts: VoicePromptSpec[];
  disclaimer: string;
}

export interface PrepQuestion {
  id: string;
  trackId: TrackId;
  subSkill: string;
  subSkillLabel: string;
  difficulty: 'easy' | 'medium' | 'hard';
  targetSec: number;
  questionText: string;
  options: { A: string; B: string; C: string; D: string };
  ruleTag: string;
  correctAnswer?: 'A' | 'B' | 'C' | 'D';
  explanation?: string;
  shortcut?: string;
}

export interface DiagnosticStartPayload {
  trackId: TrackId;
  trackName: string;
  targetAccuracyPct: number;
  targetPaceSec: number;
  totalTimeBudgetSec: number;
  questions: PrepQuestion[];
  disclaimer: string;
}

export interface PrepAttemptResult {
  attemptId: string;
  trackId: TrackId;
  kind: 'diagnostic' | 'drill';
  isBaseline: boolean;
  totalQuestions: number;
  correctCount: number;
  accuracyPct: number;
  totalTimeSec: number;
  avgPaceSec: number;
  targetAccuracyPct: number;
  targetPaceSec: number;
  subSkillBreakdown: {
    subSkill: string;
    label: string;
    correct: number;
    total: number;
    accuracyPct: number;
    avgPaceSec: number;
    targetAccuracyPct: number;
    targetPaceSec: number;
  }[];
  topGaps: string[];
  diagnosticSummary: string;
  review: {
    questionId: string;
    subSkill: string;
    subSkillLabel: string;
    questionText: string;
    options: { A: string; B: string; C: string; D: string };
    selectedOption: string;
    correctOption: string;
    isCorrect: boolean;
    timeSpentSec: number;
    explanation: string;
    shortcut: string;
    ruleTag: string;
  }[];
}

export interface DailyDrillPayload {
  trackId: TrackId;
  focusSubSkill: string;
  focusLabel: string;
  goalMinutes: number;
  targetAccuracyPct: number;
  targetPaceSec: number;
  reason: string;
  questions: PrepQuestion[];
}

export interface TwinQuestionPayload {
  id: string;
  questionText: string;
  options: { A: string; B: string; C: string; D: string };
  correctAnswer: 'A' | 'B' | 'C' | 'D';
  explanation: string;
  shortcut: string;
  aiGenerated: boolean;
}

export interface PracticalResult {
  attemptId: string;
  scorePct: number;
  rubric: RubricScore[];
  summaryFeedback: string;
  modelOutline?: string;
  expectedAnomalyHints?: string[];
  wordCount?: number;
  durationSec?: number;
  idealDurationSec?: number;
  transcript?: string;
  tightenedExample?: string;
}

export interface ReadinessPayload {
  track: {
    id: TrackId;
    name: string;
    emoji: string;
    accentColor: string;
    targetAccuracyPct: number;
    targetPaceSec: number;
  };
  overall: {
    baselineAccuracyPct: number | null;
    currentAccuracyPct: number | null;
    targetAccuracyPct: number;
    avgPaceSec: number | null;
    targetPaceSec: number;
    liftPct: number | null;
  };
  hasDiagnostic: boolean;
  totalAttempts: number;
  practicalCounts: { memo: number; data: number; voice: number };
  competencies: {
    key: string;
    label: string;
    shortLabel: string;
    baselineAccuracyPct: number | null;
    baselinePaceSec: number | null;
    currentAccuracyPct: number | null;
    currentPaceSec: number | null;
    targetAccuracyPct: number;
    targetPaceSec: number;
    status: MasteryStatus;
    attempts: number;
    history: { date: string; accuracyPct: number; avgPaceSec: number; kind: string }[];
  }[];
  topGaps: {
    key: string;
    label: string;
    currentAccuracyPct: number | null;
    targetAccuracyPct: number;
    currentPaceSec: number | null;
    targetPaceSec: number;
  }[];
  recentPracticals: {
    id: string;
    taskType: 'memo' | 'data' | 'voice';
    scorePct: number;
    summaryFeedback: string;
    createdAt: string;
  }[];
  settings: {
    activeTrackId: TrackId;
    whatsappOptIn: boolean;
    whatsappPhone: string;
    smsFallback: boolean;
    nudgeTimeWAT: string;
    shareToken: string;
  };
  disclaimer: string;
}

function unwrap<T>(r: { data: { success: boolean; data: T } }): T {
  return r.data.data;
}

export const getPrepTracks = (): Promise<TrackSummary[]> =>
  api.get<{ success: boolean; data: TrackSummary[] }>('/prep/tracks').then(unwrap);

export const getPrepTrackBlueprint = (trackId: TrackId): Promise<TrackBlueprint> =>
  api.get<{ success: boolean; data: TrackBlueprint }>(`/prep/tracks/${trackId}`).then(unwrap);

export const startPrepDiagnostic = (trackId: TrackId): Promise<DiagnosticStartPayload> =>
  api.post<{ success: boolean; data: DiagnosticStartPayload }>('/prep/diagnostic/start', { trackId }).then(unwrap);

export const submitPrepDiagnostic = (
  trackId: TrackId,
  answers: { questionId: string; selectedOption: string; timeSpentSec: number }[],
): Promise<PrepAttemptResult> =>
  api
    .post<{ success: boolean; data: PrepAttemptResult }>('/prep/diagnostic/submit', { trackId, answers })
    .then(unwrap);

export const getPrepDailyDrill = (trackId: TrackId): Promise<DailyDrillPayload> =>
  api.get<{ success: boolean; data: DailyDrillPayload }>('/prep/drill', { params: { trackId } }).then(unwrap);

export const submitPrepDrill = (
  trackId: TrackId,
  answers: { questionId: string; selectedOption: string; timeSpentSec: number }[],
): Promise<PrepAttemptResult> =>
  api.post<{ success: boolean; data: PrepAttemptResult }>('/prep/drill/submit', { trackId, answers }).then(unwrap);

export const generatePrepTwin = (
  trackId: TrackId,
  questionId: string,
): Promise<TwinQuestionPayload> =>
  api
    .post<{ success: boolean; data: TwinQuestionPayload }>('/prep/twin', { trackId, questionId }, { timeout: 30_000 })
    .then(unwrap);

export const submitPrepMemo = (
  trackId: TrackId,
  taskId: string,
  responseText: string,
): Promise<PracticalResult> =>
  api
    .post<{ success: boolean; data: PracticalResult }>(
      '/prep/practical/memo',
      { trackId, taskId, responseText },
      { timeout: 30_000 },
    )
    .then(unwrap);

export const submitPrepDataTask = (
  trackId: TrackId,
  taskId: string,
  anomaliesText: string,
  recommendationsText: string,
): Promise<PracticalResult> =>
  api
    .post<{ success: boolean; data: PracticalResult }>(
      '/prep/practical/data',
      { trackId, taskId, anomaliesText, recommendationsText },
      { timeout: 30_000 },
    )
    .then(unwrap);

export const submitPrepVoiceInterview = (
  formData: FormData,
): Promise<PracticalResult> =>
  api
    .post<{ success: boolean; data: PracticalResult }>('/prep/practical/voice', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
      timeout: 60_000,
    })
    .then(unwrap);

export const getPrepReadiness = (trackId?: TrackId): Promise<ReadinessPayload> =>
  api
    .get<{ success: boolean; data: ReadinessPayload }>('/prep/readiness', {
      params: trackId ? { trackId } : undefined,
    })
    .then(unwrap);

export const updatePrepSettings = (payload: {
  activeTrackId?: TrackId;
  whatsappOptIn?: boolean;
  whatsappPhone?: string;
  smsFallback?: boolean;
  nudgeTimeWAT?: string;
}) => api.put('/prep/settings', payload).then(unwrap);

export const flagPrepAnswer = (payload: {
  trackId?: string;
  targetType: 'question' | 'twin' | 'rubric_feedback' | 'interview_feedback';
  targetId: string;
  reason: 'wrong_answer' | 'bad_shortcut' | 'math_error' | 'unfair_rubric' | 'unclear' | 'other';
  note?: string;
  snapshot?: Record<string, any>;
}) => api.post('/prep/flags', payload).then(unwrap);
