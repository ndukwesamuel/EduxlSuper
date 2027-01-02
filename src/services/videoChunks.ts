// ─── videoChunks.ts ───────────────────────────────────────────────
// Cloudinary's chunked upload protocol, shared by both platforms.

import type { UploadTicket } from '../../config/client';

export type PickedVideo = { uri: string; name: string; size?: number; mimeType?: string };

const CHUNK = 6 * 1024 * 1024; // Cloudinary needs at least 5MB per chunk
const TRIES = 4;

export async function sendChunks(
  ticket: UploadTicket,
  size: number,
  readChunk: (start: number, end: number) => Promise<any>,
  onProgress: (fraction: number) => void
): Promise<string> {
  const uploadId = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
  let publicId = '';

  for (let start = 0; start < size; start += CHUNK) {
    const end = Math.min(start + CHUNK, size);
    const part = await readChunk(start, end);

    for (let attempt = 1; ; attempt++) {
      const form = new FormData();
      Object.entries(ticket.fields).forEach(([k, v]) => form.append(k, String(v)));
      form.append('file', part);
      let res: Response | null = null;
      try {
        res = await fetch(ticket.uploadUrl, {
          method: 'POST',
          headers: { 'X-Unique-Upload-Id': uploadId, 'Content-Range': `bytes ${start}-${end - 1}/${size}` },
          body: form,
        });
      } catch {
        // connection dropped — retried below
      }
      if (res?.ok) {
        publicId = (await res.json()).public_id ?? publicId;
        break;
      }
      const refused = res && res.status >= 400 && res.status < 500;
      if (refused || attempt >= TRIES) {
        const body: any = await res?.json().catch(() => null);
        throw new Error(body?.error?.message ?? 'The upload was interrupted. Check your connection and try again.');
      }
      await new Promise((r) => setTimeout(r, attempt * 2000));
    }
    onProgress(end / size);
  }
  if (!publicId) throw new Error('The upload did not finish. Please try again.');
  return publicId;
}
