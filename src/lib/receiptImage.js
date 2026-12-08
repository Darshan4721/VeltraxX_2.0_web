export const MAX_RECEIPT_BYTES = 2 * 1024 * 1024; // 2 MB server & client upload limit
export const MAX_RAW_SELECT_BYTES = 15 * 1024 * 1024; // 15 MB pre-compression safety ceiling
export const ALLOWED_RECEIPT_TYPES = ['image/png', 'image/jpeg', 'image/jpg', 'image/webp'];

/**
 * Inspects file magic bytes to safely validate image containers even when browser file.type is empty.
 */
export function detectImageMimeFromBytes(uint8) {
  if (!uint8 || uint8.length < 12) return '';
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    uint8[0] === 0x89 && uint8[1] === 0x50 && uint8[2] === 0x4e && uint8[3] === 0x47 &&
    uint8[4] === 0x0d && uint8[5] === 0x0a && uint8[6] === 0x1a && uint8[7] === 0x0a
  ) {
    return 'image/png';
  }
  // JPEG: FF D8 FF
  if (uint8[0] === 0xff && uint8[1] === 0xd8 && uint8[2] === 0xff) {
    return 'image/jpeg';
  }
  // WEBP: RIFF....WEBP
  if (
    uint8[0] === 0x52 && uint8[1] === 0x49 && uint8[2] === 0x46 && uint8[3] === 0x46 &&
    uint8[8] === 0x57 && uint8[9] === 0x45 && uint8[10] === 0x42 && uint8[11] === 0x50
  ) {
    return 'image/webp';
  }
  return '';
}

export async function computeBufferSha256(arrayBuffer) {
  if (typeof crypto !== 'undefined' && crypto.subtle?.digest) {
    const hashBuf = await crypto.subtle.digest('SHA-256', arrayBuffer);
    return Array.from(new Uint8Array(hashBuf))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  return '';
}

function blobToDataUrl(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Failed to encode payment screenshot preview.'));
    reader.readAsDataURL(blob);
  });
}

function loadDecodedImageFromBlob(blob) {
  return new Promise((resolve, reject) => {
    const objUrl = URL.createObjectURL(blob);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(objUrl);
      if (!img.naturalWidth || !img.naturalHeight) {
        reject(new Error('Image has empty dimensions and cannot be read.'));
        return;
      }
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(objUrl);
      reject(new Error('Unable to decode image. Please select a valid JPG, PNG, or WebP payment screenshot.'));
    };
    img.src = objUrl;
  });
}

function canvasToBlob(canvas, mime, quality) {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error('Failed to compress receipt image.'));
          return;
        }
        resolve(blob);
      },
      mime,
      quality
    );
  });
}

/**
 * Validates, decodes, optionally resizes oversized legible receipts under 2 MB,
 * and binds preview + SHA-256 hash to the exact bytes that will be submitted.
 */
export async function prepareReceiptImageFile(file) {
  if (!file) {
    throw new Error('No payment screenshot selected.');
  }
  if (file.size > MAX_RAW_SELECT_BYTES) {
    throw new Error('Payment screenshot must be under 15 MB (target upload limit is 2 MB).');
  }

  const rawType = String(file.type || '').toLowerCase();
  if (rawType && !ALLOWED_RECEIPT_TYPES.includes(rawType)) {
    throw new Error('Please upload a JPG, PNG, or WebP image.');
  }

  const rawBuffer = await file.arrayBuffer();
  const detectedMime = detectImageMimeFromBytes(new Uint8Array(rawBuffer));
  if (!detectedMime) {
    throw new Error('Unreadable or unsupported image content. Please upload a real JPG, PNG, or WebP screenshot.');
  }

  const img = await loadDecodedImageFromBlob(file);

  if (file.size <= MAX_RECEIPT_BYTES) {
    const sha256 = await computeBufferSha256(rawBuffer);
    const dataUrl = await blobToDataUrl(file);
    return {
      file,
      dataUrl,
      sha256,
      width: img.naturalWidth,
      height: img.naturalHeight,
      wasResized: false
    };
  }

  // Resize while preserving legible text/UTR numbers
  const attempts = [
    { maxDim: 2000, quality: 0.90 },
    { maxDim: 1600, quality: 0.86 },
    { maxDim: 1280, quality: 0.80 }
  ];

  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Payment screenshot exceeds 2 MB limit.');
  }

  let bestBlob = null;
  for (const step of attempts) {
    const scale = Math.min(1, step.maxDim / Math.max(img.naturalWidth, img.naturalHeight));
    const targetW = Math.max(1, Math.round(img.naturalWidth * scale));
    const targetH = Math.max(1, Math.round(img.naturalHeight * scale));
    canvas.width = targetW;
    canvas.height = targetH;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, targetW, targetH);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, 0, 0, targetW, targetH);

    const candidate = await canvasToBlob(canvas, 'image/jpeg', step.quality);
    bestBlob = candidate;
    if (candidate.size <= MAX_RECEIPT_BYTES) {
      const baseName = (file.name || 'payment-receipt').replace(/\.[^.]+$/, '');
      const compressedFile = new File([candidate], `${baseName}.jpg`, { type: 'image/jpeg' });
      const compressedBuf = await compressedFile.arrayBuffer();
      const sha256 = await computeBufferSha256(compressedBuf);
      const dataUrl = await blobToDataUrl(compressedFile);
      return {
        file: compressedFile,
        dataUrl,
        sha256,
        width: targetW,
        height: targetH,
        wasResized: true
      };
    }
  }

  if (bestBlob && bestBlob.size > MAX_RECEIPT_BYTES) {
    throw new Error('Payment screenshot must be under 2 MB.');
  }
  throw new Error('Payment screenshot must be under 2 MB.');
}
