// ─── Web/desktop stand-in for expo-document-picker ────────────────
// Expo's own web picker reads every file into a base64 data: URL, which
// freezes the app on a 500MB lecture video. This version hands back a cheap
// blob: URL instead and remembers the real File behind it, so the FormData
// patch in ../polyfills.web.ts can upload the original file untouched.

export type DocumentPickerAsset = {
  uri: string;
  name: string;
  mimeType?: string;
  size?: number;
  lastModified?: number;
  file?: File;
};

export type DocumentPickerResult =
  | { canceled: false; assets: DocumentPickerAsset[]; output?: FileList }
  | { canceled: true; assets: null; output?: undefined };

export type DocumentPickerOptions = {
  type?: string | string[];
  multiple?: boolean;
  copyToCacheDirectory?: boolean;
  base64?: boolean;
};

const pickedFiles = new Map<string, File>();

/** The File behind a uri returned by getDocumentAsync, if any. */
export function getPickedFile(uri: string): File | undefined {
  return pickedFiles.get(uri);
}

export async function getDocumentAsync({
  type = '*/*',
  multiple = false,
}: DocumentPickerOptions = {}): Promise<DocumentPickerResult> {
  const input = document.createElement('input');
  input.type = 'file';
  input.style.display = 'none';
  input.accept = Array.isArray(type) ? type.join(',') : type;
  input.multiple = multiple;
  document.body.appendChild(input);

  return new Promise((resolve) => {
    const finish = (result: DocumentPickerResult) => {
      input.remove();
      resolve(result);
    };

    input.addEventListener('change', () => {
      const files = input.files ? Array.from(input.files) : [];
      if (files.length === 0) return finish({ canceled: true, assets: null });

      const assets = files.map((file) => {
        const uri = URL.createObjectURL(file);
        pickedFiles.set(uri, file);
        return {
          uri,
          name: file.name,
          mimeType: file.type || undefined,
          size: file.size,
          lastModified: file.lastModified,
          file,
        };
      });
      finish({ canceled: false, assets, output: input.files ?? undefined });
    });
    input.addEventListener('cancel', () => finish({ canceled: true, assets: null }));

    input.click();
  });
}
