const maxOriginalBytes = 500_000;
const maxImageSide = 3000;

/** Local storage only fits about 5 MB in total, so bigger images are compressed. */
export async function convertImageFileToDataUrl(file: File): Promise<string> {
  const bitmap = await createImageBitmap(file);
  if (file.size <= maxOriginalBytes) return readAsDataUrl(file);

  const scale = Math.min(
    1,
    maxImageSide / Math.max(bitmap.width, bitmap.height),
  );
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/webp", 0.8);
}

function readAsDataUrl(file: File) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}
