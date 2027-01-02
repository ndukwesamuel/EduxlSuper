// ─── videoUpload.web.ts (web / desktop) ───────────────────────────
import { completeVideoUpload, getVideoUploadTicket, LectureVideo } from '../../config/client';
import { getPickedFile } from '../platform/web/documentPicker';
import { sendChunks, PickedVideo } from './videoChunks';

export async function uploadVideo(
  subjectId: string, file: PickedVideo, title: string, onProgress: (fraction: number) => void
): Promise<LectureVideo> {
  const blob = getPickedFile(file.uri);
  if (!blob) throw new Error('Could not read that file.');
  const ticket = await getVideoUploadTicket(subjectId);
  const publicId = await sendChunks(ticket, blob.size, async (start, end) => blob.slice(start, end, blob.type), onProgress);
  return completeVideoUpload(subjectId, publicId, title);
}
