export type NotePlacement = { x: number; y: number; rotation: number; z?: number };
export const NOTE_WIDTH = 230;
export const NOTE_HEIGHT = 178;

function seed(text: string) {
  let value = 2166136261;
  for (const char of text) value = Math.imul(value ^ char.charCodeAt(0), 16777619);
  return value >>> 0;
}

export function notePlacement(id: string, width: number, height: number): NotePlacement {
  const hash = seed(id);
  const cardWidth = Math.min(NOTE_WIDTH, Math.max(1, width - 36));
  const pileWidth = Math.min(width - 36, 580);
  const pileHeight = Math.min(height - 36, 420);
  return {
    x: 18 + Math.max(0, pileWidth - cardWidth) * ((hash % 1009) / 1008),
    y: 18 + Math.max(0, pileHeight - NOTE_HEIGHT) * (((hash >>> 10) % 1013) / 1012),
    rotation: ((hash >>> 20) % 81) / 10 - 4,
  };
}

export function clampNote(x: number, y: number, width: number, height: number): { x: number; y: number } {
  const cardWidth = Math.min(NOTE_WIDTH, Math.max(1, width - 36));
  return {
    x: Math.max(12, Math.min(Math.max(12, width - cardWidth - 12), x)),
    y: Math.max(12, Math.min(Math.max(12, height - NOTE_HEIGHT - 12), y)),
  };
}
