export type PickedImage = { uri: string; width: number; height: number };

/** Ortadan kare kırpma alanı; görsel zaten kareyse `undefined`. */
export function squareCrop(width: number, height: number) {
  if (width === height || width <= 0 || height <= 0) return undefined;
  const side = Math.min(width, height);
  return {
    originX: Math.floor((width - side) / 2),
    originY: Math.floor((height - side) / 2),
    width: side,
    height: side,
  };
}
