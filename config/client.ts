

// ─── CareerClarity API Client ─────────────────────────────────────
import { toastError } from '../src/utils/toastError';
import axios from "axios";
import type {
  ModuleCategory,
  Difficulty,
  TestMode,
  Question,
  TestResultSummary,
  WrongAnswerDetail,
  ProgressUpdate,
  OptionKey,
} from "../src/store/testSlice" //"../store/testSlice";
import type { UserProfile } from "../src/store/profileSlice";
import { ROOT_URL } from "./api";

export const BASE_URL = `${ROOT_URL}/api/v1`;




const api = axios.create({
  baseURL: BASE_URL,
  timeout: 15_000,
  headers: { "Content-Type": "application/json" },
});

// ── Token injection ───────────────────────────────────────────────
let _getToken: (() => string | null) | null = null;
export const setTokenGetter = (fn: () => string | null) => {
  _getToken = fn;
};

api.interceptors.request.use((config) => {
  const token = _getToken?.();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// ── Logger ────────────────────────────────────────────────────────
api.interceptors.request.use(
  (config) => {
    return config;
  },
  (error) => { toastError("Request failed", error); return Promise.reject(error); },
);

api.interceptors.response.use(
  (response) => {
    return response;
  },
  // (error) => {
  //   const method = error.config?.method?.toUpperCase() ?? "?";
  //   const url    = (error.config?.baseURL ?? "") + (error.config?.url ?? "");
  //   if (error.response) {
  //   } else {
  //   }
  //   return Promise.reject(error);
  // },

  (error) => {
    toastError("Request failed", error);

    // Auto-logout on 401
    if (error.response?.status === 401) {
      // const { store } = require("./src/store/store");
      // const { clearUser } = require("./src/store/authSlice");

      const { store } = require("../src/store/store");
      const { clearUser } = require("../src/store/authSlice");
      store.dispatch(clearUser());
    }

    return Promise.reject(error);
  },
);

// ── Unwrapper ─────────────────────────────────────────────────────
function unwrap<T>(r: { data: { success: boolean; data: T } }): T {
  return r.data.data;
}

// ── Auth  →  /api/v1/auth/* ───────────────────────────────────────
export interface AuthResponse {
  token: string;
  user: { _id: string; name: string; email: string };
}

export const loginUser = (email: string, password: string): Promise<AuthResponse> =>
  api.post<{ success: boolean; data: AuthResponse }>("/auth/login", { email, password }).then(unwrap);

export const registerUser = (name: string, email: string, password: string): Promise<AuthResponse> =>
  api.post<{ success: boolean; data: AuthResponse }>("/auth/register", { name, email, password }).then(unwrap);

// ── To-Do List  →  /api/v1/todo/* ─────────────────────────────────
export interface ApiTodoItem {
  _id: string;
  userId?: string;
  title: string;
  description?: string;
  category?: string;
  dueDate: string;
  dueTimeString?: string;
  completed: boolean;
  isStarred?: boolean;
  isNotified?: boolean;
  notifiedAt20m?: boolean;
  notifiedAt5m?: boolean;
  priority?: "high" | "medium" | "low";
  createdAt?: string;
}

export const fetchTodosApi = (): Promise<ApiTodoItem[]> =>
  api.get<{ success: boolean; data: ApiTodoItem[] }>("/todo").then(unwrap);

export const createTodoApi = (todo: Partial<ApiTodoItem>): Promise<ApiTodoItem> =>
  api.post<{ success: boolean; data: ApiTodoItem }>("/todo", todo).then(unwrap);

export const updateTodoApi = (id: string, updates: Partial<ApiTodoItem>): Promise<ApiTodoItem> =>
  api.patch<{ success: boolean; data: ApiTodoItem }>(`/todo/${id}`, updates).then(unwrap);

export const deleteTodoApi = (id: string): Promise<{ success: boolean }> =>
  api.delete<{ success: boolean }>(`/todo/${id}`).then(r => r.data);

// ── Questions  →  /api/v1/bankready/questions ─────────────────────
export interface QuestionsResponse {
  questions: Question[];
  total: number;
}

export const fetchQuestions = (
  module: ModuleCategory = "numerical",
  limit = 10,
  difficulty?: Difficulty | "mixed",
  tag?: string,
  mode?: TestMode,
): Promise<QuestionsResponse> => {
  const params: Record<string, string | number> = { type: module, limit };
  if (difficulty && difficulty !== "mixed") params.difficulty = difficulty;
  if (tag) params.tag = tag;
  if (mode) params.mode = mode;
  return api
    .get<{ success: boolean; data: QuestionsResponse }>("/bankready/questions", { params })
    .then(unwrap);
};

// ── Submit test  →  /api/v1/bankready/submit ──────────────────────
export interface SubmitTestResponse {
  result: TestResultSummary;
  wrongAnswerDetails: WrongAnswerDetail[];
  progress?: ProgressUpdate;
}

export const submitTest = (
  answers: { questionId: string; selectedOption: OptionKey }[],
  timeTaken: number,
  module: ModuleCategory = "numerical",
  mode: TestMode = "exam",
): Promise<SubmitTestResponse> =>
  api
    .post<{ success: boolean; data: SubmitTestResponse }>("/bankready/submit", {
      answers, timeTaken, module, mode,
    })
    .then(unwrap);

// ── History  →  /api/v1/bankready/history ────────────────────────
export interface HistoryAttempt {
  attemptNumber: number;
  _id: string;
  module: ModuleCategory;
  score: number;
  totalQuestions: number;
  accuracy: number;
  timeTaken: number;
  weakAreas: string[];
  createdAt: string;
}
export interface HistoryResponse {
  userId: string;
  module: string;
  totalAttempts: number;
  trend: {
    firstAttemptAccuracy: number;
    latestAttemptAccuracy: number;
    change: number;
    improving: boolean;
  } | null;
  history: HistoryAttempt[];
}

export const fetchHistory = (module: ModuleCategory | null = null): Promise<HistoryResponse> =>
  api
    .get<{ success: boolean; data: HistoryResponse }>("/bankready/history", {
      params: module ? { module } : {},
    })
    .then(unwrap);

// ── Progress  →  /api/v1/progress ────────────────────────────────
export interface Badge {
  id: string;
  name: string;
  icon: string;
  desc: string;
}
export interface UserProgress {
  userId: string;
  xp: number;
  streak: number;
  streakFreezeAvailable: boolean;
  badges: Badge[];
  lastPracticeDate: string;
  allBadges: Badge[];
}

export const fetchProgress = async (): Promise<UserProgress | null> => {
  try {
    return await api
      .get<{ success: boolean; data: UserProgress }>("/progress")
      .then(unwrap);
  } catch (e: any) {
    if (e?.response?.status === 404) return null;
    throw e;
  }
};

export const applyStreakFreeze = (): Promise<{ message: string; streak: number }> =>
  api.post("/progress/freeze").then((r) => r.data);










// ── DrillPad Types ────────────────────────────────────────────────
export interface DrillSubject {
  _id: string;
  name: string;
  description?: string;
  totalQuestions: number;
  lastScore: number | null;
  bestScore: number | null;
  weakCount: number;
  updatedAt: string;
  targetDate?: string;
  shareCode?: string;
}

export interface DrillOption {
  label: string;
  text: string;
}

export interface DrillQuestion {
  _id: string;
  materialId?: string;
  sectionIndex?: number;
  sourcePage?: number;
  videoId?: string;
  nextReviewAt?: string | null;
  question: string;
  options: DrillOption[];
  correctOption: string;
  explanation?: string;
  isWeak: boolean;
  isStarred: boolean;
  isTooEasy: boolean;
}

export interface DrillSessionResult {
  sessionId: string;
  score: number;
  correctCount: number;
  totalQuestions: number;
  durationSeconds: number;
  wrongQuestions: {
    questionId: string;
    question: string;
    correctOption: string;
    selectedOption: string;
    explanation?: string;
    // Where in a lecture video this question came from (null for subject-wide questions).
    source?: { videoId: string; chapterTitle?: string; start?: number; end?: number } | null;
  }[];
  progress?: {
    xpEarned: number;
    streak: number;
    newBadges: string[];
    streakBonus: boolean;
  };
}

export interface DrillSessionHistory {
  _id: string;
  score: number;
  mode: string;
  totalQuestions: number;
  correctCount: number;
  completedAt: string;
}

export interface DrillStats {
  avgScore: number;
  bestScore: number;
  totalSessions: number;
  scores: { score: number; date: string; mode: string }[];
}

// ── DrillPad Subject APIs ─────────────────────────────────────────
export const createSubject = (name: string, description?: string): Promise<DrillSubject> =>
  api.post<{ success: boolean; data: DrillSubject }>('/drillpad/subjects', { name, description }).then(unwrap);

export const getSubjects = (): Promise<DrillSubject[]> =>
  api.get<{ success: boolean; data: DrillSubject[] }>('/drillpad/subjects').then(unwrap);

export const getSubject = (subjectId: string): Promise<any> =>
  api.get<{ success: boolean; data: any }>(`/drillpad/subjects/${subjectId}`).then(unwrap);

export const updateSubject = (subjectId: string, name: string, description?: string): Promise<DrillSubject> =>
  api.put<{ success: boolean; data: DrillSubject }>(`/drillpad/subjects/${subjectId}`, { name, description }).then(unwrap);

export const deleteSubject = (subjectId: string): Promise<void> =>
  api.delete(`/drillpad/subjects/${subjectId}`).then(() => undefined);

// ── DrillPad Question APIs ────────────────────────────────────────
export const addBulkQuestions = (
  subjectId: string,
  questions: { question: string; options: DrillOption[]; correctOption: string; explanation?: string }[]
): Promise<{ added: number; total: number }> =>
  api.post<{ success: boolean; data: any }>(`/drillpad/subjects/${subjectId}/questions/bulk`, { questions }).then(unwrap);

export const addSingleQuestion = (
  subjectId: string,
  question: string,
  options: DrillOption[],
  correctOption: string,
  explanation?: string
): Promise<DrillQuestion> =>
  api.post<{ success: boolean; data: DrillQuestion }>(`/drillpad/subjects/${subjectId}/questions`, {
    question, options, correctOption, explanation,
  }).then(unwrap);

export const getDrillQuestions = (
  subjectId: string,
  pool: 'all' | 'weak' | 'starred' = 'all',
  limit = 10,
  shuffle = true
): Promise<DrillQuestion[]> =>
  api.get<{ success: boolean; data: DrillQuestion[] }>(`/drillpad/subjects/${subjectId}/questions`, {
    params: { pool, limit, shuffle },
  }).then(unwrap);

export const flagQuestion = (
  questionId: string,
  flag: 'isStarred' | 'isTooEasy' | 'isWeak',
  value: boolean
): Promise<DrillQuestion> =>
  api.patch<{ success: boolean; data: DrillQuestion }>(`/drillpad/questions/${questionId}/flag`, { flag, value }).then(unwrap);

export const deleteDrillQuestion = (questionId: string): Promise<void> =>
  api.delete(`/drillpad/questions/${questionId}`).then(() => undefined);

// ── DrillPad Session APIs ─────────────────────────────────────────
export const submitDrillSession = (
  subjectId: string,
  mode: 'practice' | 'exam' | 'weak',
  answers: { questionId: string; selectedOption: string }[],
  durationSeconds: number
): Promise<DrillSessionResult> =>
  api.post<{ success: boolean; data: DrillSessionResult }>(`/drillpad/subjects/${subjectId}/sessions`, {
    mode, answers, durationSeconds,
  }).then(unwrap);

export const getDrillHistory = (subjectId: string): Promise<DrillSessionHistory[]> =>
  api.get<{ success: boolean; data: DrillSessionHistory[] }>(`/drillpad/subjects/${subjectId}/sessions`).then(unwrap);

export const getDrillStats = (subjectId: string): Promise<DrillStats> =>
  api.get<{ success: boolean; data: DrillStats }>(`/drillpad/subjects/${subjectId}/stats`).then(unwrap);


// Client.podcast.patch · TS
// ─── ADD THESE TO config/client.ts ────────────────────────────────

// ── Podcast / AI Lesson types ──────────────────────────────────────
export interface SubjectPodcast {
  _id: string;
  name: string;
  podcastScript?: string;
  podcastAudioUrl?: string;
  podcastAudioPublicId?: string;
  podcastDurationSeconds?: number;
  podcastGeneratedAt?: string;
}

// ── Get existing podcast for a subject ─────────────────────────────
export const getSubjectPodcast = (subjectId: string): Promise<SubjectPodcast> =>
  api.get<{ success: boolean; data: SubjectPodcast }>(`/drillpad/subjects/${subjectId}/podcast`).then(unwrap);

// ── Generate/regenerate podcast — multipart form-data ──────────────
// formData must contain: file (PDF/image), topic (optional)
export const generateSubjectPodcast = (subjectId: string, formData: FormData): Promise<SubjectPodcast> =>
  api.post<{ success: boolean; data: SubjectPodcast }>(`/drillpad/subjects/${subjectId}/podcast`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
    timeout: 60_000, // podcast generation takes 20-40s
  }).then(unwrap);




// ─── ADD/REPLACE THESE IN config/client.ts ─────────────────────────

export interface PodcastScriptTurn {
  speaker: string;
  text: string;
}

export interface Podcast {
  _id: string;
  subjectId: string | { _id: string; name: string };
  // Set only for a podcast generated from one lecture video's transcript
  // (see createVideoPodcast) — unset for the existing subject-wide ones.
  videoId?: string;
  userId: string;
  title: string;
  // Generation now runs in the background — 'processing' right after the
  // POST call, 'ready' once audioUrl is actually populated, or 'failed'
  // (see `error`). Poll getPodcast(_id) or wait for the push notification.
  status: 'processing' | 'ready' | 'failed';
  error?: string;
  script: PodcastScriptTurn[] | string;
  audioUrl: string;
  audioPublicId: string;
  durationSeconds: number;
  createdAt: string;
  updatedAt: string;
}

// ── List all podcasts for a subject ──────────────────────────────
export const getSubjectPodcasts = (subjectId: string): Promise<Podcast[]> =>
  api.get<{ success: boolean; data: Podcast[] }>(`/drillpad/subjects/${subjectId}/podcast`).then(unwrap);

// ── Start generating a new podcast — multipart form-data: file, title (optional) ──
// Returns almost immediately with status: 'processing' — the real work
// (script + ~14 TTS calls + stitching + upload) happens in the background
// and can take over a minute. Poll getPodcast(podcast._id) until it's
// 'ready'/'failed', or wait for the push notification sent either way.
export const createSubjectPodcast = (subjectId: string, formData: FormData): Promise<Podcast> =>
  api.post<{ success: boolean; data: Podcast }>(`/drillpad/subjects/${subjectId}/podcast`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
    timeout: 30_000, // just starting the job now, not waiting for it to finish
  }).then(unwrap);

// ── Get a single podcast ───────────────────────────────────────────
export const getPodcast = (podcastId: string): Promise<Podcast> =>
  api.get<{ success: boolean; data: Podcast }>(`/drillpad/podcast/${podcastId}`).then(unwrap);

// ── Rename a podcast ───────────────────────────────────────────────
export const renamePodcast = (podcastId: string, title: string): Promise<Podcast> =>
  api.put<{ success: boolean; data: Podcast }>(`/drillpad/podcast/${podcastId}`, { title }).then(unwrap);

// ── Delete a podcast ───────────────────────────────────────────────
export const deletePodcast = (podcastId: string): Promise<{ deleted: boolean }> =>
  api.delete<{ success: boolean; data: { deleted: boolean } }>(`/drillpad/podcast/${podcastId}`).then(unwrap);



// ─── ADD THESE TO config/client.ts ────────────────────────────────
// Endpoint confirmed: GET /api/v1/drillpad/subjects/:subjectId/whiteboard-video
// (matches BASE_URL already defined at the top of client.ts, e.g.
//  http://localhost:7070/api/v1/drillpad/subjects/6a1a7b340b4ec6f198c5c362/whiteboard-video)

// ── Whiteboard Video Types ──────────────────────────────────────
export interface WhiteboardScene {
  scene: number;
  narration: string;
  animation_instruction: string;
  layout_type: 'TITLE' | 'FLOW_CHART' | 'BULLET_LIST' | 'COMPARISON' | string;
  layout_data: Record<string, any>;
  estimated_duration: number;
  actual_duration: number;
  audio_url: string;
}

export interface WhiteboardVideo {
  _id: string;
  subjectId: string;
  userId: string;
  topic: string;
  style: string;
  video_url: string;
  video_public_id: string;
  total_scenes: number;
  total_duration_seconds: number;
  scenes: WhiteboardScene[];
  createdAt: string;
  updatedAt: string;
}

// // ── Get whiteboard videos for a subject ───────────────────────────
// export const getWhiteboardVideos = (subjectId: string): Promise<WhiteboardVideo[]> =>
//   api
//     .get<{ success: boolean; data: WhiteboardVideo[] }>(`/drillpad/subjects/${subjectId}/whiteboard-video`)
//     .then(unwrap);

// ─────────────────────────────────────────────────────────────────
// NOT INCLUDED (paths unconfirmed — add once you share the routes):
//   - fetching a single whiteboard video by id (for the player screen)
//   - generating a new whiteboard video (for WhiteboardCreate screen)
//   - deleting a whiteboard video
// These would likely follow the same pattern as the podcast endpoints
// above (e.g. POST .../whiteboard-video, GET .../whiteboard-video/:id),
// but I don't want to guess at a backend route that might not exist.
// ─────────────────────────────────────────────────────────────────


// ─── ADD THESE TO config/client.ts ────────────────────────────────
// Endpoint confirmed: GET /api/v1/drillpad/subjects/:subjectId/whiteboard-video
// (matches BASE_URL already defined at the top of client.ts, e.g.
//  http://localhost:7070/api/v1/drillpad/subjects/6a1a7b340b4ec6f198c5c362/whiteboard-video)

// ── Whiteboard Video Types ──────────────────────────────────────
export interface WhiteboardScene {
  scene: number;
  narration: string;
  animation_instruction: string;
  layout_type: 'TITLE' | 'FLOW_CHART' | 'BULLET_LIST' | 'COMPARISON' | string;
  layout_data: Record<string, any>;
  estimated_duration: number;
  actual_duration: number;
  audio_url: string;
}

export interface WhiteboardVideo {
  _id: string;
  subjectId: string;
  userId: string;
  topic: string;
  style: string;
  // Generation now runs in the background — 'processing' right after the
  // POST call, 'ready' once video_url is actually populated, or 'failed'
  // (see `error`) if the render broke. Poll getWhiteboardVideoById or wait
  // for the push notification sent when it finishes either way.
  status: 'processing' | 'ready' | 'failed';
  error?: string;
  video_url: string;
  video_public_id: string;
  total_scenes: number;
  total_duration_seconds: number;
  scenes: WhiteboardScene[];
  createdAt: string;
  updatedAt: string;
}

// ── Get whiteboard videos for a subject ───────────────────────────
export const getWhiteboardVideos = (subjectId: string): Promise<WhiteboardVideo[]> =>
  api
    .get<{ success: boolean; data: WhiteboardVideo[] }>(`/drillpad/subjects/${subjectId}/whiteboard-video`)
    .then(unwrap);

// ── Get a single whiteboard video by id — for polling generation status ──
export const getWhiteboardVideoById = (videoId: string): Promise<WhiteboardVideo> =>
  api
    .get<{ success: boolean; data: WhiteboardVideo }>(`/drillpad/whiteboard-video/${videoId}`)
    .then(unwrap);

// ── Start generating a new whiteboard video — multipart/form-data ─────
// Returns almost immediately with status: 'processing' — the actual
// render (can take minutes) happens on the server in the background.
// Poll getWhiteboardVideoById(video._id) until status is 'ready'/'failed'.
// formData fields: file (PDF/image, only needed in "file" mode), topic (text), style (text)
export const generateWhiteboardVideo = (subjectId: string, formData: FormData): Promise<WhiteboardVideo> =>
  api
    .post<{ success: boolean; data: WhiteboardVideo }>(`/drillpad/subjects/${subjectId}/whiteboard-video`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
      timeout: 30_000, // just starting the job now, not waiting for it to finish
    })
    .then(unwrap);

// ─────────────────────────────────────────────────────────────────
// STILL NOT INCLUDED (no confirmed route for these yet):
//   - fetching a single whiteboard video by id
//   - deleting a whiteboard video
// Not strictly needed right now — the create→generate→play flow below
// passes the freshly created/fetched video object through navigation
// params instead of refetching it by id.
// ─────────────────────────────────────────────────────────────────


// ─── ADD THESE TO config/client.ts ────────────────────────────────
// Place after the whiteboard video section at the bottom

// ── Profile Types ─────────────────────────────────────────────────
export type UserPersona = 'undergraduate' | 'graduate';

export interface ProfileStatus {
  hasProfile: boolean;
  onboardingCompleted: boolean;
  persona: UserPersona | null;
  onboardingStep: number;
}

// ── Get profile status (used on login to check persona) ───────────
export const getProfileStatus = (): Promise<ProfileStatus> =>
  api
    .get<{ success: boolean; data: ProfileStatus }>('/user/me')
    .then(unwrap);


export const getProfile = (): Promise<UserProfile> =>
  api
    .get<{ success: boolean; data: UserProfile }>('/user')
    .then(unwrap);

// ── Update profile (sets persona on modal submit) ──────────────────
export const updateProfile = (data: {
  persona?: UserPersona;
  institution?: string;
  levelOfStudy?: string;
  semesterEndDate?: string;
  onboardingCompleted?: boolean;
}) =>
  api
    .put<{ success: boolean; data: any }>('/user', data)
    .then(unwrap);


export const deleteAccount = (): Promise<{ message: string }> =>
  api.delete('/user').then((r) => r.data);

export const forgotPassword = (email: string) =>
  api.post('/auth/forgot-password', { email }).then(r => r.data);

export const resetPassword = (email: string, otp: string, newPassword: string) =>
  api.post('/auth/reset-password', { email, otp, newPassword }).then(r => r.data);



// ─── ADD THESE TO config/client.ts ────────────────────────────────
// Place after the whiteboard video section, before export default api

// ── Material Types ────────────────────────────────────────────────
export interface SubjectMaterial {
  _id: string;
  subjectId: string;
  userId: string;
  filename: string;
  mimeType: string;
  sourceType: 'file' | 'link';
  sourceUrl?: string;      // link uploads only
  fileSize?: number;       // file uploads only
  fileUrl?: string;        // file uploads only
  filePublicId?: string;   // file uploads only
  status: 'ready' | 'processing' | 'failed';
  createdAt: string;
  updatedAt: string;
}

// ── Get all materials for a subject ──────────────────────────────
export const getSubjectMaterials = (subjectId: string): Promise<SubjectMaterial[]> =>
  api
    .get<{ success: boolean; data: SubjectMaterial[] }>(`/drillpad/subjects/${subjectId}/materials`)
    .then(unwrap);

// ── Upload a material — multipart/form-data: file ─────────────────
export const uploadSubjectMaterial = (subjectId: string, formData: FormData): Promise<SubjectMaterial> =>
  api
    .post<{ success: boolean; data: SubjectMaterial }>(`/drillpad/subjects/${subjectId}/materials`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
      timeout: 60_000, // extraction can take 15-30s
    })
    .then(unwrap);

// ── Delete a material ─────────────────────────────────────────────
export const deleteMaterial = (materialId: string): Promise<{ deleted: boolean }> =>
  api
    .delete<{ success: boolean; data: { deleted: boolean } }>(`/drillpad/materials/${materialId}`)
    .then(unwrap);

// ── Chat Types ────────────────────────────────────────────────────
export interface ChatMessage {
  role: 'user' | 'model';
  content: string;
}

export interface ChatResponse {
  reply: string;
}

// ── Send a chat message (grounded in subject materials) ───────────
export const sendSubjectChat = (
  subjectId: string,
  subjectName: string,
  message: string,
  messages: ChatMessage[] = []
): Promise<ChatResponse> =>
  api
    .post<{ success: boolean; data: ChatResponse }>(`/drillpad/subjects/${subjectId}/chat`, {
      message,
      subjectName,
      messages,
    })
    .then(unwrap);



// ─── ADD THESE TO config/client.ts ────────────────────────────────
// Place after the whiteboard/material sections, before export default api

// ── Company Track Types ────────────────────────────────────────────
export type StageType =
  | "cv_gate"
  | "aptitude_test"
  | "psychometric"
  | "assessment_center"
  | "essay_practice"
  | "interview"
  | "onboarding";

// ── Exams share the company track APIs: a paper is a stage, a topic a category
export const MOCK_CATEGORY = "Mock exam";

export interface ExamPaper {
  type: string;
  name: string;
  order: number;
  status: "live" | "coming_soon";
  topics: { name: string; weight: number }[];
  mock: { questions: number; minutes: number; passMark: number };
}

export interface Exam {
  companyId: string;
  name: string;
  emoji: string;
  stages: ExamPaper[];
  topicCounts?: { paper: string; topic: string; count: number }[];
}

export type CompanyModuleCategory = "numerical" | "verbal" | "logical" | "abstract" | "behavioral";
export type CompanyOptionKey = "A" | "B" | "C" | "D";

export interface StageConfig {
  type: StageType;
  name: string;
  order: number;
  status: "live" | "coming_soon";
  fallbackMessage?: string;
}

export interface CompanyTrack {
  _id: string;
  companyId: string;
  name: string;
  emoji: string;
  brandColor: string;
  stages: StageConfig[];
  isActive: boolean;
}

export interface CompanyQuestion {
  _id: string;
  questionText: string;
  options: Record<CompanyOptionKey, string>;
  category: CompanyModuleCategory;
  tags: string[];
  difficulty: "easy" | "medium" | "hard";
  correctAnswer?: CompanyOptionKey;
  explanation?: string;
}

export interface CompanyQuestionsResponse {
  questions: CompanyQuestion[];
  total: number;
}

export interface CompanyWrongAnswerDetail {
  questionId: string;
  questionText: string;
  yourAnswer?: CompanyOptionKey; // unset = left blank in a mock exam
  correctAnswer: CompanyOptionKey;
  explanation: string;
  tags: string[];
}

export interface CompanyTestResultSummary {
  _id: string;
  companyId: string;
  stageType: StageType;
  category: CompanyModuleCategory;
  score: number;
  totalQuestions: number;
  accuracy: number;
  timeTaken: number;
  weakAreas: string[];
  passMark?: number; // mock exams only
  createdAt: string;
}

export interface SubmitCompanyTestResponse {
  result: CompanyTestResultSummary;
  wrongAnswerDetails: CompanyWrongAnswerDetail[];
  progress?: ProgressUpdate;
}

export interface CompanyHistoryAttempt {
  attemptNumber: number;
  _id: string;
  companyId: string;
  stageType: StageType;
  category: CompanyModuleCategory;
  score: number;
  totalQuestions: number;
  accuracy: number;
  timeTaken: number;
  weakAreas: string[];
  createdAt: string;
}

export interface CompanyHistoryResponse {
  userId: string;
  companyId: string;
  totalAttempts: number;
  trend: {
    firstAttemptAccuracy: number;
    latestAttemptAccuracy: number;
    change: number;
    improving: boolean;
  } | null;
  history: CompanyHistoryAttempt[];
}

// ── Get all company tracks ─────────────────────────────────────────
export const getCompanyTracks = (): Promise<CompanyTrack[]> =>
  api
    .get<{ success: boolean; data: CompanyTrack[] }>("companytrack/tracks")
    .then(unwrap);

// ── Exams ──────────────────────────────────────────────────────────
export const getExams = (): Promise<Exam[]> =>
  api
    .get<{ success: boolean; data: Exam[] }>("companytrack/tracks", { params: { kind: "exam" } })
    .then(unwrap);

export const getExam = (examId: string): Promise<Exam> =>
  api.get<{ success: boolean; data: Exam }>(`companytrack/tracks/${examId}`).then(unwrap);

export const getMockExam = (examId: string, paper: string): Promise<CompanyQuestionsResponse & { minutes: number }> =>
  api
    .get<{ success: boolean; data: CompanyQuestionsResponse & { minutes: number } }>("/companytrack/mock", {
      params: { companyId: examId, stageType: paper },
    })
    .then(unwrap);

export const getTopicQuestions = (examId: string, paper: string, topic: string): Promise<CompanyQuestionsResponse> =>
  api
    .get<{ success: boolean; data: CompanyQuestionsResponse }>("/companytrack/questions", {
      params: { companyId: examId, stageType: paper, category: topic, limit: 10, mode: "practice" },
    })
    .then(unwrap);

// Blank answers are sent too, so the server counts them as wrong.
export const submitExam = (
  examId: string,
  paper: string,
  category: string,
  answers: { questionId: string; selectedOption?: CompanyOptionKey }[],
  timeTaken: number,
): Promise<SubmitCompanyTestResponse> =>
  api
    .post<{ success: boolean; data: SubmitCompanyTestResponse }>("/companytrack/submit", {
      companyId: examId, stageType: paper, category, answers, timeTaken,
    })
    .then(unwrap);

// ── Get a single company track ─────────────────────────────────────
export const getCompanyTrack = (companyId: string): Promise<CompanyTrack> =>
  api
    .get<{ success: boolean; data: CompanyTrack }>(`companytrack/tracks/${companyId}`)
    .then(unwrap);

// ── Get questions for a company/stage ──────────────────────────────
export const getCompanyQuestions = (
  companyId: string,
  stageType: StageType,
  category: CompanyModuleCategory = "numerical",
  limit = 10,
  difficulty?: "easy" | "medium" | "hard",
  mode?: "practice" | "exam",
): Promise<CompanyQuestionsResponse> => {
  const params: Record<string, string | number> = { companyId, stageType, category, limit };
  if (difficulty) params.difficulty = difficulty;
  if (mode) params.mode = mode;
  return api
    .get<{ success: boolean; data: CompanyQuestionsResponse }>("/companytrack/questions", { params })
    .then(unwrap);
};

// ── Submit a company test ──────────────────────────────────────────
export const submitCompanyTest = (
  companyId: string,
  stageType: StageType,
  category: CompanyModuleCategory,
  answers: { questionId: string; selectedOption: CompanyOptionKey }[],
  timeTaken: number,
  mode: "practice" | "exam" = "exam",
): Promise<SubmitCompanyTestResponse> =>
  api
    .post<{ success: boolean; data: SubmitCompanyTestResponse }>("/companytrack/submit", {
      companyId, stageType, category, answers, timeTaken, mode,
    })
    .then(unwrap);

export const getCompanyHistory = (companyId?: string, stageType?: StageType): Promise<CompanyHistoryResponse> => {
  const params: Record<string, string> = {};
  if (companyId) params.companyId = companyId;
  if (stageType) params.stageType = stageType;
  return api
    .get<{ success: boolean; data: CompanyHistoryResponse }>("/companytrack/history", { params })
    .then(unwrap);
};

// ── Notification Token APIs ─────────────────────────────────────────
export const registerNotificationToken = (token: string): Promise<any> =>
  api.post<{ success: boolean; data: any }>("/notification/token", { token }).then(unwrap);

export const removeNotificationToken = (): Promise<any> =>
  api.delete<{ success: boolean; data: any }>("/notification/token").then(unwrap);

// ── Course Quiz APIs ────────────────────────────────────────────────
export const generateCourseQuiz = (subjectId: string, count: number = 50): Promise<any> =>
  api
    .post<{ success: boolean; data: any }>(
      `/drillpad/subjects/${subjectId}/generate-quiz`,
      { count },
      { timeout: 120_000 }, // server batches the generation, takes 15-40s+
    )
    .then(unwrap);

export const getCourseQuestions = (subjectId: string, limit: number = 50, shuffle: boolean = true): Promise<any> =>
  api.get<{ success: boolean; data: any }>(`/drillpad/subjects/${subjectId}/questions?limit=${limit}&shuffle=${shuffle}`).then(unwrap);

// ── Lecture Videos  →  /api/v1/drillpad/.../lecture-videos  ─────────
// A recorded lecture video the student uploads. The server transcribes it
// once in the background (Deepgram), then derives chapters from that
// transcript — also once. Every other feature (chat, future podcast/short-
// clip generation) reads that same stored transcript; nothing here
// re-transcribes.

export interface TranscriptSegment {
  start: number; // seconds
  end: number;   // seconds
  text: string;
}

export interface VideoChapter {
  title: string;
  start: number; // seconds
  end: number;   // seconds
}

export interface LectureVideo {
  _id: string;
  subjectId: string;
  userId: string;
  title: string;
  // 'uploading' right after the POST call, 'transcribing' while Deepgram
  // works, 'ready' once transcript+chapters are populated, or 'failed'
  // (see `error`). Poll getLectureVideo(_id) until it's ready/failed, or
  // wait for the push notification sent either way.
  status: 'uploading' | 'transcribing' | 'ready' | 'failed';
  error?: string;
  videoUrl?: string;
  videoPublicId?: string;
  durationSeconds: number;
  transcript: TranscriptSegment[];
  chapters: VideoChapter[];
  // AI-generated — 2-4 sentence summary + bullet key points, so a student
  // can get the gist before committing to watching. Empty until generation
  // finishes alongside chapters (both populate at the same time as status
  // moves to 'ready').
  summary?: string;
  keyPoints?: string[];
  // "20 minute mode" — short animated explainer, built on request.
  explainer?: {
    status: 'idle' | 'processing' | 'ready' | 'failed';
    videoUrl?: string;
    durationSeconds?: number;
    error?: string;
  };
  createdAt: string;
  updatedAt: string;
}

// Starts a 20-minute explainer render. Returns right away with
// explainer.status 'processing'; poll getLectureVideo until it's 'ready'.
export const createVideoExplainer = (videoId: string): Promise<LectureVideo> =>
  api
    .post<{ success: boolean; data: LectureVideo }>(`/drillpad/lecture-videos/${videoId}/explainer`, {}, {
      timeout: 30_000,
    })
    .then(unwrap);

// ── List lecture videos for a subject ──────────────────────────────
export const getLectureVideos = (subjectId: string): Promise<LectureVideo[]> =>
  api
    .get<{ success: boolean; data: LectureVideo[] }>(`/drillpad/subjects/${subjectId}/lecture-videos`)
    .then(unwrap);

// ── Get a single lecture video — for polling upload/transcription status ──
export const getLectureVideo = (videoId: string): Promise<LectureVideo> =>
  api
    .get<{ success: boolean; data: LectureVideo }>(`/drillpad/lecture-videos/${videoId}`)
    .then(unwrap);

// ── Upload a lecture video — multipart/form-data: file, title ──────
// Returns almost immediately with status: 'uploading' — the actual upload
// + transcription + chapter detection happens on the server in the
// background (a full lecture can take several minutes). Poll
// getLectureVideo(video._id) until status is 'ready'/'failed', or wait for
// the push notification sent either way.
export const uploadLectureVideo = (subjectId: string, formData: FormData): Promise<LectureVideo> =>
  api
    .post<{ success: boolean; data: LectureVideo }>(`/drillpad/subjects/${subjectId}/lecture-videos`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
      timeout: 60_000, // just starting the job now, not waiting for it to finish — but video files are large, give the upload itself more room than the usual 15s default
    })
    .then(unwrap);

export const renameLectureVideo = (videoId: string, title: string): Promise<LectureVideo> =>
  api
    .put<{ success: boolean; data: LectureVideo }>(`/drillpad/lecture-videos/${videoId}`, { title })
    .then(unwrap);

export const deleteLectureVideo = (videoId: string): Promise<{ deleted: boolean }> =>
  api
    .delete<{ success: boolean; data: { deleted: boolean } }>(`/drillpad/lecture-videos/${videoId}`)
    .then(unwrap);

// ── Chat scoped to ONE video ────────────────────────────────────────
// Pass timestampSeconds when the student asks while paused at a specific
// point in the video — the answer is grounded in the transcript around
// that moment instead of the whole video. Omit it for a general question.
export const sendVideoChat = (
  videoId: string,
  message: string,
  messages: ChatMessage[] = [],
  timestampSeconds?: number
): Promise<ChatResponse> =>
  api
    .post<{ success: boolean; data: ChatResponse }>(`/drillpad/lecture-videos/${videoId}/chat`, {
      message,
      messages,
      ...(timestampSeconds !== undefined ? { timestampSeconds } : {}),
    })
    .then(unwrap);

// ── "Listen instead" — a conversational podcast generated from ONE
// video's transcript. Reuses the same Podcast type/player as subject-wide
// AI Lessons (PodcastPlayer screen works unchanged — it just plays
// whatever podcast._id it's given).
export const getVideoPodcasts = (videoId: string): Promise<Podcast[]> =>
  api
    .get<{ success: boolean; data: Podcast[] }>(`/drillpad/lecture-videos/${videoId}/podcast`)
    .then(unwrap);

// Returns almost immediately with status: 'processing' — poll
// getVideoPodcasts(videoId) until it's ready/failed, or wait for the push
// notification sent either way, same as every other background job here.
export const createVideoPodcast = (videoId: string): Promise<Podcast> =>
  api
    .post<{ success: boolean; data: Podcast }>(`/drillpad/lecture-videos/${videoId}/podcast`, {}, {
      timeout: 30_000, // just starting the job now, not waiting for it to finish
    })
    .then(unwrap);

// ── Lecture video practice (chapter sets) and spaced review ──────────
export interface PracticeQuestion {
  _id: string;
  question: string;
  options: { label: string; text: string }[];
}

export const getVideoPracticeSet = (videoId: string, chapterTitle?: string): Promise<{ questions: PracticeQuestion[]; poolSize: number; needsMore: boolean }> =>
  api
    .get<{ success: boolean; data: any }>(`/drillpad/lecture-videos/${videoId}/practice`, {
      params: chapterTitle ? { chapterTitle } : undefined,
    })
    .then(unwrap);

export const generateVideoPractice = (videoId: string, chapterIndex: number): Promise<{ generated: number }> =>
  api
    .post<{ success: boolean; data: { generated: number } }>(`/drillpad/lecture-videos/${videoId}/practice/generate`, { chapterIndex }, {
      timeout: 90_000, // one AI call that writes ~10 questions
    })
    .then(unwrap);

export interface ReviewQuestion extends PracticeQuestion {
  subjectId: string;
  chapterTitle?: string;
  videoId?: string;
}

export const getDueReview = (subjectId?: string): Promise<{ questions: ReviewQuestion[]; totalDue: number }> =>
  api
    .get<{ success: boolean; data: any }>('/drillpad/review/due', {
      params: subjectId ? { subjectId } : undefined,
    })
    .then(unwrap);

// ── Study: coverage, sources, plan, sharing ─────────────────────────
export interface StudySection {
  materialId: string;
  filename: string;
  index: number;
  title: string;
  startPage?: number;
  endPage?: number;
  questionCount: number;
}

export interface QuestionSource {
  type: 'material' | 'video';
  filename?: string;
  page?: number;
  title?: string;
  text?: string;
  videoId?: string;
  start?: number;
}

export interface TodayPlan {
  totalDue: number;
  goals: { subjectId: string; name: string; daysLeft: number; total: number; unseen: number; dailyTarget: number }[];
}

export type FlashcardRating = 'missed' | 'hard' | 'easy';

export const getSections = (subjectId: string): Promise<StudySection[]> =>
  api.get<any>(`/drillpad/subjects/${subjectId}/sections`, { timeout: 120_000 }).then((r) => r.data.data); // first call may re-read old PDFs

export const generateFromSections = (subjectId: string, count: number, sections: { materialId: string; index: number }[]): Promise<any> =>
  api.post<any>(`/drillpad/subjects/${subjectId}/generate-quiz`, { count, sections }, { timeout: 120_000 }).then((r) => r.data.data);

export const getQuestionSet = (
  subjectId: string,
  params: { pool: string; limit: number; shuffle: boolean; balanced?: boolean; sections?: string }
): Promise<DrillQuestion[]> => api.get<any>(`/drillpad/subjects/${subjectId}/questions`, { params }).then((r) => r.data.data);

export const getQuestionSource = (questionId: string): Promise<QuestionSource> =>
  api.get<any>(`/drillpad/questions/${questionId}/source`).then((r) => r.data.data);

export const rateFlashcard = (questionId: string, rating: FlashcardRating): Promise<unknown> =>
  api.post<any>(`/drillpad/questions/${questionId}/review`, { rating }).then((r) => r.data.data);

export const getToday = (): Promise<TodayPlan> => api.get<any>('/drillpad/today').then((r) => r.data.data);

export const setTargetDate = (subjectId: string, targetDate: string | null): Promise<DrillSubject> =>
  api.put<any>(`/drillpad/subjects/${subjectId}/target-date`, { targetDate }).then((r) => r.data.data);

export const shareSubject = (subjectId: string): Promise<{ code: string }> =>
  api.post<any>(`/drillpad/subjects/${subjectId}/share`).then((r) => r.data.data);

export const unshareSubject = (subjectId: string): Promise<unknown> =>
  api.delete<any>(`/drillpad/subjects/${subjectId}/share`).then((r) => r.data.data);

export const importSharedSubject = (code: string): Promise<{ subjectId: string; name: string; added: number }> =>
  api.post<any>(`/drillpad/shared/${encodeURIComponent(code.trim())}/import`).then((r) => r.data.data);

// ── Direct video upload ─────────────────────────────────────────────
export interface UploadTicket {
  uploadUrl: string;
  fields: Record<string, string | number>;
}

export const getVideoUploadTicket = (subjectId: string): Promise<UploadTicket> =>
  api.post<any>(`/drillpad/subjects/${subjectId}/lecture-videos/upload-ticket`).then((r) => r.data.data);

export const completeVideoUpload = (subjectId: string, publicId: string, title: string): Promise<LectureVideo> =>
  api.post<any>(`/drillpad/subjects/${subjectId}/lecture-videos/complete`, { publicId, title }, { timeout: 60_000 }).then((r) => r.data.data);

export default api;