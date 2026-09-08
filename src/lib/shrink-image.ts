/**
 * Phone photos are 2–5MB and a Server Action body is capped at 1MB by
 * default — Vercel will not carry much more than 4MB whatever the config
 * says — so the picture has to be made smaller before it is sent rather than
 * rejected after. Nothing here needs the original: it is displayed at 56px in
 * the reel and a few hundred wide on the board.
 *
 * Re-encoding as JPEG also normalises the HEIC an iPhone hands over.
 */
const MAX_EDGE = 1600;
const TARGET_BYTES = 900_000;
const ATTEMPTS: { edge: number; quality: number }[] = [
  { edge: MAX_EDGE, quality: 0.82 },
  { edge: 1200, quality: 0.7 },
  { edge: 900, quality: 0.6 },
];

async function encode(bitmap: ImageBitmap, edge: number, quality: number): Promise<File | null> {
  const scale = Math.min(1, edge / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));

  const context = canvas.getContext("2d");
  if (!context) return null;
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);

  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, "image/jpeg", quality),
  );
  return blob ? new File([blob], "photo.jpg", { type: "image/jpeg" }) : null;
}

/**
 * A JPEG small enough to send. Falls back to the original file if the browser
 * cannot decode it — the server still checks type and size, so the worst case
 * is a clear error rather than a broken upload.
 */
export async function shrinkImage(file: File): Promise<File> {
  if (!file.type.startsWith("image/")) return file;

  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    return file;
  }

  try {
    let best: File | null = null;
    for (const { edge, quality } of ATTEMPTS) {
      const candidate = await encode(bitmap, edge, quality);
      if (!candidate) break;
      best = candidate;
      if (candidate.size <= TARGET_BYTES) break;
    }
    // Only take the re-encode if it actually helped; a small PNG screenshot
    // can come out bigger as a JPEG.
    return best && best.size < file.size ? best : file;
  } finally {
    bitmap.close();
  }
}
