// ─── offline.ts ───────────────────────────────────────────────────
// Lets DrillPad work without a connection: keeps a copy of each subject's
// questions, grades sessions on the device, and sends them when back online.

import AsyncStorage from '@react-native-async-storage/async-storage';
import { store } from '../store/store';
import {
  DrillQuestion, DrillSessionResult, FlashcardRating,
  getQuestionSet, rateFlashcard, submitDrillSession,
} from '../../config/client';

type Mode = 'practice' | 'exam' | 'weak';
type Answer = { questionId: string; selectedOption: string };
type Queued =
  | { kind: 'session'; subjectId: string; mode: Mode; answers: Answer[]; duration: number }
  | { kind: 'rating'; questionId: string; rating: FlashcardRating };

export type OfflineResult = DrillSessionResult & { offline?: boolean };

const CACHE_LIMIT = 500; // per subject

/** True when the request never reached the server. */
export const isOffline = (err: any) => !err?.response;

const key = (name: string) => `drill:${(store.getState() as any).auth.user?._id ?? 'anon'}:${name}`;

async function read<T>(name: string): Promise<T | null> {
  const raw = await AsyncStorage.getItem(key(name));
  return raw ? (JSON.parse(raw) as T) : null;
}
const write = (name: string, value: unknown) =>
  AsyncStorage.setItem(key(name), JSON.stringify(value)).catch(() => {}); // a full disk must not break studying

/** Fetch and remember; fall back to the remembered copy when offline. */
export async function cached<T>(name: string, fetcher: () => Promise<T>): Promise<T> {
  try {
    const data = await fetcher();
    await write(name, data);
    return data;
  } catch (err) {
    const saved = isOffline(err) ? await read<T>(name) : null;
    if (saved === null) throw err;
    return saved;
  }
}

export async function saveForOffline(subjectId: string) {
  const all = await getQuestionSet(subjectId, { pool: 'all', limit: CACHE_LIMIT, shuffle: false });
  await write(`q:${subjectId}`, all);
}

const shuffled = <T,>(list: T[]) => [...list].sort(() => Math.random() - 0.5);

export async function loadQuestions(
  subjectId: string,
  opts: { pool?: 'all' | 'weak'; limit?: number; balanced?: boolean; sections?: string[] } = {}
): Promise<DrillQuestion[]> {
  const { pool = 'all', limit = 10, balanced, sections } = opts;
  try {
    return await getQuestionSet(subjectId, {
      pool, limit, shuffle: true, balanced, sections: sections?.join(',') || undefined,
    });
  } catch (err) {
    const saved = isOffline(err) ? await read<DrillQuestion[]>(`q:${subjectId}`) : null;
    if (!saved) throw err;
    return shuffled(saved)
      .filter((q) => pool !== 'weak' || q.isWeak)
      .filter((q) => !sections?.length || sections.includes(`${q.materialId}:${q.sectionIndex}`))
      .slice(0, limit);
  }
}

/** Saved questions that are due for review, from one subject (a set is submitted to one). */
export async function dueFromCache(subjectIds: string[]) {
  for (const subjectId of subjectIds) {
    const due = ((await read<DrillQuestion[]>(`q:${subjectId}`)) ?? []).filter(
      (q) => q.nextReviewAt && new Date(q.nextReviewAt).getTime() <= Date.now()
    );
    if (due.length) return { subjectId, questions: due.slice(0, 5), totalDue: due.length };
  }
  return null;
}

async function enqueue(item: Queued) {
  await write('queue', [...((await read<Queued[]>('queue')) ?? []), item]);
}

let flushing: Promise<void> | null = null;

/** Send anything recorded while offline. Safe to call often. */
export function flushQueue() {
  flushing ??= (async () => {
    let queue = (await read<Queued[]>('queue')) ?? [];
    while (queue.length) {
      const item = queue[0];
      try {
        if (item.kind === 'session') await submitDrillSession(item.subjectId, item.mode, item.answers, item.duration);
        else await rateFlashcard(item.questionId, item.rating);
      } catch (err) {
        if (isOffline(err)) break; // otherwise the server refused it: drop it
      }
      // Re-read so anything queued while we were sending is kept.
      queue = ((await read<Queued[]>('queue')) ?? []).slice(1);
      await write('queue', queue);
    }
  })().finally(() => { flushing = null; });
  return flushing;
}

export async function submitSession(
  subjectId: string, mode: Mode, answers: Answer[], duration: number, questions: any[]
): Promise<OfflineResult> {
  try {
    return await submitDrillSession(subjectId, mode, answers, duration);
  } catch (err) {
    if (!isOffline(err)) throw err;
    await enqueue({ kind: 'session', subjectId, mode, answers, duration });

    const saved = (await read<DrillQuestion[]>(`q:${subjectId}`)) ?? [];
    const byId = new Map<string, any>([...saved, ...questions.filter((q) => q.correctOption)].map((q) => [q._id, q]));
    const graded = answers.map((a) => ({ ...a, q: byId.get(a.questionId) }));
    const known = graded.filter((g) => g.q);
    const correct = known.filter((g) => g.q.correctOption === g.selectedOption).length;
    return {
      offline: true,
      sessionId: '',
      score: known.length ? Math.round((correct / known.length) * 100) / 10 : 0,
      correctCount: correct,
      totalQuestions: known.length,
      durationSeconds: duration,
      wrongQuestions: known
        .filter((g) => g.q.correctOption !== g.selectedOption)
        .map((g) => ({
          questionId: g.questionId,
          question: g.q.question,
          correctOption: g.q.correctOption,
          selectedOption: g.selectedOption,
          explanation: g.q.explanation,
        })),
    };
  }
}

export async function rateCard(questionId: string, rating: FlashcardRating) {
  try {
    await rateFlashcard(questionId, rating);
  } catch (err) {
    if (isOffline(err)) await enqueue({ kind: 'rating', questionId, rating });
  }
}
