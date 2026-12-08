export const MAX_LISTING_PHOTOS = 4;
export const MAX_IMAGE_FILE_BYTES = 5 * 1024 * 1024;
export const MAX_LISTING_PHOTO_STORAGE_BYTES = 3 * 1024 * 1024;
export const MAX_IMAGE_DIMENSION = 1280;

export function scaleImageDimensions(
  width: number,
  height: number,
  maximum = MAX_IMAGE_DIMENSION,
): { width: number; height: number } {
  if (width <= 0 || height <= 0 || maximum <= 0) {
    throw new Error("Image dimensions must be positive.");
  }
  const scale = Math.min(1, maximum / Math.max(width, height));
  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
  };
}

export function photoDataUrlBytes(photo: string): number {
  const separator = photo.indexOf(",");
  const payload = separator >= 0 ? photo.slice(separator + 1) : photo;
  if (!photo.slice(0, separator).includes(";base64")) return photo.length * 2;
  const padding = payload.endsWith("==") ? 2 : payload.endsWith("=") ? 1 : 0;
  return Math.max(0, Math.ceil(payload.length * 3 / 4) - padding);
}

export function photosFitStorageBudget(
  groups: string[][],
  budget = MAX_LISTING_PHOTO_STORAGE_BYTES,
): boolean {
  return groups.flat().reduce((total, photo) => total + photoDataUrlBytes(photo), 0) <= budget;
}

export async function processImageFile(file: File): Promise<string> {
  const bitmap = await createImageBitmap(file);
  try {
    const dimensions = scaleImageDimensions(bitmap.width, bitmap.height);
    const canvas = document.createElement("canvas");
    canvas.width = dimensions.width;
    canvas.height = dimensions.height;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Your browser could not process this photo.");
    context.drawImage(bitmap, 0, 0, dimensions.width, dimensions.height);
    return canvas.toDataURL("image/jpeg", 0.8);
  } finally {
    bitmap.close();
  }
}
