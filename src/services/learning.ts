// ─── learning.ts ──────────────────────────────────────────────────
// API calls for mastery, mistake help, work tasks, paths, profile and groups.
import api, { DrillQuestion } from '../../config/client';

const AI = { timeout: 90_000 };
const data = (r: any) => r.data.data;
const get = <T,>(url: string): Promise<T> => api.get(`/drillpad${url}`, AI).then(data);
const post = <T,>(url: string, body?: object): Promise<T> => api.post(`/drillpad${url}`, body, AI).then(data);

export const errorText = (err: any) => err?.response?.data?.message || 'Check your connection and try again.';

export type TopicStatus = 'not_started' | 'practised' | 'mastered';
export const STATUS_LABEL: Record<TopicStatus, string> = { not_started: 'Not started', practised: 'Practised', mastered: 'Mastered' };
export const STATUS_COLOR: Record<TopicStatus, string> = { not_started: '#D97706', practised: '#1D4ED8', mastered: '#059669' };

export interface Topic {
  id: string; materialId?: string; index?: number; title: string; filename?: string;
  startPage?: number; endPage?: number; questionCount: number; accuracy: number | null; status: TopicStatus;
}
export interface NextStep { subjectId: string; name: string; action: 'practise' | 'start' | 'mock' | 'apply'; reason: string; topic: Topic | null }
export interface Scenario {
  _id: string; title: string; brief: string; criteria: string[]; scorePct?: number; feedback?: string;
  results?: { criterion: string; met: boolean; comment: string }[];
}
export interface Pathway {
  _id: string; goal: string;
  steps: { title: string; description: string; subjectId: string | null; topics: number; mastered: number }[];
}
export interface ProfileRow {
  subjectId: string; name: string; mastered: string[]; practised: string[]; notStarted: number;
  tasks: { title: string; scorePct: number }[];
}
export interface GroupDetail {
  _id: string; name: string; code: string;
  board: { name: string; you: boolean; correct: number }[];
  subjects: { code: string; name: string; mine: boolean }[];
  posts: { _id: string; name: string; text: string; mine: boolean }[];
}

export const getTopics = (id: string) => get<Topic[]>(`/subjects/${id}/topics`);
export const getAdaptiveSet = (id: string, limit: number) => get<DrillQuestion[]>(`/subjects/${id}/adaptive?limit=${limit}`);
export const getNextSteps = () => get<NextStep[]>('/next');
export const getProfile = () => get<ProfileRow[]>('/profile');
export const explainMistake = (id: string, selectedOption: string) =>
  post<{ misconception: string; steps: string[] }>(`/questions/${id}/explain`, { selectedOption });
export const similarQuestion = (id: string) => post<DrillQuestion>(`/questions/${id}/similar`);
export const getSummary = (materialId: string, index: number) =>
  post<{ title: string; overview: string; keyPoints: string[] }>(`/materials/${materialId}/sections/${index}/summary`);
export const createScenario = (subjectId: string) => post<Scenario>(`/subjects/${subjectId}/scenarios`);
export const submitScenario = (id: string, answer: string) => post<Scenario>(`/scenarios/${id}/submit`, { answer });
export const getPathways = () => get<Pathway[]>('/pathways');
export const createPathway = (goal: string) => post<Pathway[]>('/pathways', { goal });
export const startStep = (pathId: string, index: number) =>
  post<{ subjectId: string; name: string }>(`/pathways/${pathId}/steps/${index}/start`);
export const deletePathway = (id: string) => api.delete(`/drillpad/pathways/${id}`).then(data);
export const getGroups = () => get<{ _id: string; name: string; members: number }[]>('/groups');
export const createGroup = (name: string) => post<{ _id: string }>('/groups', { name });
export const joinGroup = (code: string) => post<{ _id: string }>('/groups/join', { code });
export const getGroup = (id: string) => get<GroupDetail>(`/groups/${id}`);
export const postToGroup = (id: string, text: string) => post<GroupDetail>(`/groups/${id}/posts`, { text });
export const reportPost = (id: string, postId: string, block: boolean) =>
  post<GroupDetail>(`/groups/${id}/posts/${postId}/report`, { block });
export const shareToGroup = (id: string, subjectId: string) => post<GroupDetail>(`/groups/${id}/subjects`, { subjectId });
export const leaveGroup = (id: string) => post(`/groups/${id}/leave`);
