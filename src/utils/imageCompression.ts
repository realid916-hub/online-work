const PROFILE_TARGET_SIZE = 200;
const PROFILE_MAX_DATA_URL_LENGTH = 65000;

const JOB_MAX_WIDTH = 1080;
const JOB_MAX_HEIGHT = 2400;
const JOB_MAX_DATA_URL_LENGTH = 155000;

function loadImageFromFile(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Could not read image file. Please select a valid JPG, PNG, or WebP photo.'));
    };
    img.src = objectUrl;
  });
}

function renderCroppedSquareJpeg(
  img: HTMLImageElement,
  size: number,
  quality: number
): string {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Browser canvas is unavailable for image compression.');
  }

  // White background prevents transparent PNGs from turning black in JPEG
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, size, size);

  const srcW = img.naturalWidth || img.width;
  const srcH = img.naturalHeight || img.height;
  const side = Math.min(srcW, srcH);
  const sx = Math.max(0, (srcW - side) / 2);
  const sy = Math.max(0, (srcH - side) / 2);

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, sx, sy, side, side, 0, 0, size, size);
  return canvas.toDataURL('image/jpeg', quality);
}

function renderScaledCanvas(
  img: HTMLImageElement,
  maxWidth: number,
  maxHeight: number
): HTMLCanvasElement {
  const srcW = img.naturalWidth || img.width;
  const srcH = img.naturalHeight || img.height;
  const scale = Math.min(1, maxWidth / srcW, maxHeight / srcH);
  const outW = Math.max(1, Math.round(srcW * scale));
  const outH = Math.max(1, Math.round(srcH * scale));

  const canvas = document.createElement('canvas');
  canvas.width = outW;
  canvas.height = outH;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Browser canvas is unavailable for image compression.');
  }

  // White background keeps transparent PNGs crisp and readable
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, outW, outH);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, 0, 0, outW, outH);
  return canvas;
}

function encodeCanvas(
  canvas: HTMLCanvasElement,
  mimeType: 'image/webp' | 'image/jpeg',
  quality: number
): string | null {
  try {
    const dataUrl = canvas.toDataURL(mimeType, quality);
    // Some browsers silently fall back to PNG if WebP isn't supported
    if (mimeType === 'image/webp' && !dataUrl.startsWith('data:image/webp')) {
      return null;
    }
    return dataUrl;
  } catch {
    return null;
  }
}

/**
 * Center-crops and compresses any image File to a square JPEG data URL
 * (default 200x200px, or custom e.g. 250x250px) strictly under 65,000 characters
 * so it can be stored safely in Firestore without requiring Firebase Storage.
 */
export async function compressProfilePhoto(
  file: File,
  targetSize: number = PROFILE_TARGET_SIZE
): Promise<string> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Please choose a valid image file (JPG, PNG, or WebP).');
  }

  const img = await loadImageFromFile(file);
  const qualitySteps = [0.88, 0.78, 0.68, 0.56, 0.46, 0.36, 0.26];

  for (const q of qualitySteps) {
    const dataUrl = renderCroppedSquareJpeg(img, targetSize, q);
    if (dataUrl.length < PROFILE_MAX_DATA_URL_LENGTH) {
      return dataUrl;
    }
  }

  // Final graceful fallback if targetSize > 200 produces a very detailed image
  if (targetSize > PROFILE_TARGET_SIZE) {
    for (const q of qualitySteps) {
      const dataUrl = renderCroppedSquareJpeg(img, PROFILE_TARGET_SIZE, q);
      if (dataUrl.length < PROFILE_MAX_DATA_URL_LENGTH) {
        return dataUrl;
      }
    }
  }

  throw new Error(
    'This image could not be compressed small enough. Please choose a simpler or smaller photo.'
  );
}

/**
 * Compresses job photos and tall vertical job circulars while keeping Bangla/English
 * text razor-sharp: preserves width up to 1080px and height up to 2400px using
 * WebP (with JPEG fallback), gently stepping down quality so each photo stays
 * strictly under 155,000 characters (safe within Firestore's 1MB document limit).
 */
export async function compressJobPhoto(file: File): Promise<string> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Please select valid image files only (JPG, PNG, or WebP).');
  }

  const img = await loadImageFromFile(file);
  const sizeSteps: Array<[number, number]> = [
    [JOB_MAX_WIDTH, JOB_MAX_HEIGHT],
    [960, 2150],
    [840, 1900],
    [720, 1650],
    [600, 1400],
  ];
  const qualitySteps = [0.86, 0.8, 0.74, 0.68, 0.62, 0.55, 0.48, 0.4, 0.32];
  const mimeCandidates: Array<'image/webp' | 'image/jpeg'> = ['image/webp', 'image/jpeg'];

  // Prefer WebP first across all gentle quality/size steps for sharper text per byte
  for (const mime of mimeCandidates) {
    for (const [maxW, maxH] of sizeSteps) {
      const canvas = renderScaledCanvas(img, maxW, maxH);
      for (const q of qualitySteps) {
        const dataUrl = encodeCanvas(canvas, mime, q);
        if (dataUrl && dataUrl.length < JOB_MAX_DATA_URL_LENGTH) {
          return dataUrl;
        }
      }
    }
  }

  throw new Error(
    `Photo "${file.name}" is too large to compress under 155 KB. Please choose a clearer or smaller image.`
  );
}
