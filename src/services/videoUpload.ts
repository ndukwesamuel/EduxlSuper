// ─── videoUpload.ts (iOS / Android) ───────────────────────────────
// Sends a video straight to Cloudinary in chunks, so a long lecture on a slow
// connection only has to resend the chunk that failed. Web: videoUpload.web.ts.

import * as FileSystem from 'expo-file-system';
import { completeVideoUpload, getVideoUploadTicket, LectureVideo } from '../../config/client';
import { sendChunks, PickedVideo } from './videoChunks';

export async function uploadVideo(
  subjectId: string, file: PickedVideo, title: string, onProgress: (fraction: number) => void
): Promise<LectureVideo> {
  let size = file.size;
  if (!size) {
    const info = await FileSystem.getInfoAsync(file.uri);
    size = info.exists ? info.size : 0;
  }
  if (!size) throw new Error('Could not read that file.');

  const ticket = await getVideoUploadTicket(subjectId);
  const tmp = `${FileSystem.cacheDirectory}video-chunk`;
  try {
    const publicId = await sendChunks(ticket, size, async (start, end) => {
      const data = await FileSystem.readAsStringAsync(file.uri, {
        encoding: FileSystem.EncodingType.Base64, position: start, length: end - start,
      });
      await FileSystem.writeAsStringAsync(tmp, data, { encoding: FileSystem.EncodingType.Base64 });
      return { uri: tmp, name: file.name, type: file.mimeType || 'video/mp4' } as any;
    }, onProgress);
    return await completeVideoUpload(subjectId, publicId, title);
  } finally {
    await FileSystem.deleteAsync(tmp, { idempotent: true }).catch(() => {});
  }
}
