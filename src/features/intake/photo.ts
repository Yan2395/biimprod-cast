/** Embedded portraits are compressed in the browser before local storage or export. */
export const MAX_PHOTO_LENGTH = 350000;
export const MAX_PHOTO_FILE_SIZE = 10 * 1024 * 1024;
export function isPhotoValue(value: string): boolean {
  if (!value) return true;
  if (value.length > MAX_PHOTO_LENGTH) return false;
  if (/^data:image\/jpeg;base64,[A-Za-z0-9+/]+=*$/.test(value)) return true;
  try { return new URL(value).protocol === 'https:'; } catch { return false; }
}

export async function preparePhoto(file: File, maxLength = MAX_PHOTO_LENGTH): Promise<string> {
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) throw new Error('format');
  if (file.size > MAX_PHOTO_FILE_SIZE) throw new Error('size');
  const objectUrl = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = objectUrl;
    await image.decode();
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('2d');
    if (!context || !image.naturalWidth || !image.naturalHeight) throw new Error('decode');
    for (const maxSide of [1280, 960, 720, 560]) {
      const ratio = Math.min(1, maxSide / Math.max(image.naturalWidth, image.naturalHeight));
      canvas.width = Math.max(1, Math.round(image.naturalWidth * ratio));
      canvas.height = Math.max(1, Math.round(image.naturalHeight * ratio));
      context.fillStyle = '#ffffff';
      context.fillRect(0, 0, canvas.width, canvas.height);
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
      for (const quality of [0.92, 0.85, 0.75, 0.65]) {
        const value = canvas.toDataURL('image/jpeg', quality);
        if (value.length <= maxLength) return value;
      }
    }
    throw new Error('size');
  } finally { URL.revokeObjectURL(objectUrl); }
}
