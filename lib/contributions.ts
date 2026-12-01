export type ContributionDay = { date: string; count: number; level: number };
export type ContributionData = { days: ContributionDay[]; total: number };

const levels = ["#eeeeee", "#c6e48b", "#7bc96f", "#239a3b", "#196127"];

/** Read only date/count/color attributes; never insert remote SVG markup into the page. */
export function parseContributionSVG(svg: string): ContributionData {
  if (!svg.includes("<svg")) throw new Error("Expected a contribution SVG");
  const days = new Map<string, { count: number; level: number }>();
  for (const rect of svg.matchAll(/<rect\b[^>]*>/gi)) {
    const attributes: Record<string, string> = {};
    for (const attribute of rect[0].matchAll(/([\w:-]+)\s*=\s*(["'])(.*?)\2/g)) attributes[attribute[1]] = attribute[3];
    const date = attributes["data-date"];
    const score = attributes["data-score"] ?? attributes["data-count"];
    if (!date || score === undefined) continue;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !/^\d+$/.test(score)) throw new Error("Invalid contribution day");
    const parsed = new Date(`${date}T12:00:00Z`);
    if (!Number.isFinite(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== date) throw new Error("Invalid contribution date");
    const count = Number(score);
    if (!Number.isSafeInteger(count) || count > 1000000 || days.has(date)) throw new Error("Invalid contribution count");
    const fill = (attributes.fill || attributes.style?.match(/(?:^|;)\s*fill\s*:\s*(#[\da-f]+)/i)?.[1] || "").toLowerCase();
    days.set(date, { count, level: levels.indexOf(fill) });
  }
  if (days.size < 300 || days.size > 380) throw new Error("Incomplete contribution calendar");
  const max = Math.max(...Array.from(days.values(), day => day.count), 1);
  const result = Array.from(days, ([date, day]) => ({ date, count: day.count, level: day.count === 0 ? 0 : day.level > 0 ? day.level : Math.max(1, Math.ceil(Math.sqrt(day.count / max) * 4)) })).sort((a, b) => a.date.localeCompare(b.date));
  for (let index = 1; index < result.length; index++) {
    if (Date.parse(result[index].date) - Date.parse(result[index - 1].date) !== 86400000) throw new Error("Contribution calendar has missing days");
  }
  return { days: result, total: result.reduce((sum, day) => sum + day.count, 0) };
}

export function validContributionData(value: unknown): value is ContributionData {
  if (!value || typeof value !== "object") return false;
  const data = value as ContributionData;
  return Array.isArray(data.days) && data.days.length >= 300 && data.days.length <= 380 &&
    data.days.every(day => day && /^\d{4}-\d{2}-\d{2}$/.test(day.date) && Number.isInteger(day.count) && day.count >= 0 && Number.isInteger(day.level) && day.level >= 0 && day.level <= 4) &&
    data.total === data.days.reduce((sum, day) => sum + day.count, 0);
}
