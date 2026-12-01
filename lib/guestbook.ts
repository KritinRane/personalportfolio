export const inkColors = ["#d8e2e9", "#a9b58c", "#c49a6b", "#b09ab9", "#94b0b9"] as const;
const legacyColors = ["#41483c", "#738465", "#b57858", "#8e7892", "#778e9b"];
const lightColors = ["#343d45", "#4b7461", "#a66b37", "#7b5f84", "#466a85"];
const nightColors = ["#c8c6b7", "#a9b58c", "#c49a6b", "#b09ab9", "#94b0b9"];
const acceptedColors: readonly string[] = [...inkColors, ...legacyColors, ...lightColors, ...nightColors];
export function displayInk(color: string) {
  for (const palette of [legacyColors, lightColors, nightColors]) {
    const index = palette.indexOf(color);
    if (index >= 0) return inkColors[index];
  }
  return color;
}
export type Point = { x: number; y: number };
export type Stroke = { color: string; points: Point[] };
export type GuestEntry = { id: string; name: string; message: string; color: string; strokes: Stroke[]; createdAt: string };

export function validateEntry(value: unknown): Pick<GuestEntry, "name" | "message" | "color" | "strokes"> | null {
  if (!value || typeof value !== "object") return null;
  const data = value as Record<string, unknown>;
  if (typeof data.name !== "string" || !data.name.trim() || data.name.length > 60 || typeof data.message !== "string" || !data.message.trim() || data.message.length > 600 || !acceptedColors.includes(data.color as string) || !Array.isArray(data.strokes) || data.strokes.length > 100) return null;
  let points = 0;
  for (const stroke of data.strokes) {
    if (!stroke || !acceptedColors.includes(stroke.color) || !Array.isArray(stroke.points) || stroke.points.length < 1) return null;
    points += stroke.points.length;
    if (points > 12000) return null;
    for (const p of stroke.points) if (!p || typeof p.x !== "number" || typeof p.y !== "number" || !Number.isFinite(p.x) || !Number.isFinite(p.y) || p.x < 0 || p.x > 600 || p.y < 0 || p.y > 240) return null;
  }
  return { name: data.name.trim(), message: data.message.trim(), color: data.color as string, strokes: data.strokes };
}
