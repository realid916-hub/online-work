const TARGET_SIZE = 200;
const MAX_DATA_URL_LENGTH = 65000;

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

  ctx.drawImage(img, sx, sy, side, side, 0, 0, size, size);
  return canvas.toDataURL('image/jpeg', quality);
}

/**
 * Center-crops and compresses any image File to a 200x200px JPEG data URL
 * strictly under 65,000 characters so it can be stored safely in Firestore
 * without requiring Firebase Storage.
 */
export async function compressProfilePhoto(file: File): Promise<string> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Please choose a valid image file (JPG, PNG, or WebP).');
  }

  const img = await loadImageFromFile(file);
  const qualitySteps = [0.85, 0.72, 0.6, 0.48, 0.36, 0.25];

  for (const q of qualitySteps) {
    const dataUrl = renderCroppedSquareJpeg(img, TARGET_SIZE, q);
    if (dataUrl.length < MAX_DATA_URL_LENGTH) {
      return dataUrl;
    }
  }

  throw new Error(
    'This image could not be compressed small enough. Please choose a simpler or smaller photo.'
  );
}
