export const ACCEPTED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];

export type UploadedPhoto = { file: string; name: string; width: number; height: number };

export async function readSize(file: File) {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    return { width: img.naturalWidth, height: img.naturalHeight };
  } catch {
    throw new Error("This file couldn't be read as an image.");
  } finally {
    URL.revokeObjectURL(url);
  }
}

export function sendFile(
  slug: string,
  file: File,
  size: { width: number; height: number },
  setId: string | null,
  onProgress: (fraction: number) => void,
) {
  return new Promise<UploadedPhoto>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", `/api/admin/galleries/${slug}/photos`);
    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) onProgress(event.loaded / event.total);
    };
    xhr.onload = () => {
      let data: { photo?: UploadedPhoto; error?: string } = {};
      try {
        data = JSON.parse(xhr.responseText);
      } catch {}
      if (xhr.status >= 200 && xhr.status < 300 && data.photo) return resolve(data.photo);
      reject(new Error(data.error ?? "Upload failed."));
    };
    xhr.onerror = () => reject(new Error("Network error. Try again."));
    const body = new FormData();
    body.append("file", file);
    body.append("width", String(size.width));
    body.append("height", String(size.height));
    if (setId) body.append("setId", setId);
    xhr.send(body);
  });
}
