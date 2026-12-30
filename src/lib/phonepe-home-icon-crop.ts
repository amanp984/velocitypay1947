export type PhonePeHomeIconCropOffset = { x: number; y: number };

export type PhonePeHomeIconCropGeometry = {
  scale: number;
  sourceX: number;
  sourceY: number;
  sourceSize: number;
  offsetX: number;
  offsetY: number;
  maxOffsetX: number;
  maxOffsetY: number;
};

export function getPhonePeHomeIconCropGeometry(
  imageWidth: number,
  imageHeight: number,
  zoom: number,
  offset: PhonePeHomeIconCropOffset,
  cropSize: number,
): PhonePeHomeIconCropGeometry | null {
  if (
    !Number.isFinite(imageWidth) || imageWidth <= 0
    || !Number.isFinite(imageHeight) || imageHeight <= 0
    || !Number.isFinite(zoom)
    || !Number.isFinite(cropSize) || cropSize <= 0
  ) return null;

  const safeZoom = Math.min(3, Math.max(1, zoom));
  const scale = Math.max(cropSize / imageWidth, cropSize / imageHeight) * safeZoom;
  const sourceSize = cropSize / scale;
  const maxOffsetX = Math.max(0, (imageWidth * scale - cropSize) / 2);
  const maxOffsetY = Math.max(0, (imageHeight * scale - cropSize) / 2);
  const requestedX = Number.isFinite(offset.x) ? offset.x : 0;
  const requestedY = Number.isFinite(offset.y) ? offset.y : 0;
  const offsetX = Math.min(maxOffsetX, Math.max(-maxOffsetX, requestedX));
  const offsetY = Math.min(maxOffsetY, Math.max(-maxOffsetY, requestedY));
  const maxSourceX = Math.max(0, imageWidth - sourceSize);
  const maxSourceY = Math.max(0, imageHeight - sourceSize);
  const sourceX = Math.min(maxSourceX, Math.max(0, imageWidth / 2 - offsetX / scale - sourceSize / 2));
  const sourceY = Math.min(maxSourceY, Math.max(0, imageHeight / 2 - offsetY / scale - sourceSize / 2));

  return { scale, sourceX, sourceY, sourceSize, offsetX, offsetY, maxOffsetX, maxOffsetY };
}