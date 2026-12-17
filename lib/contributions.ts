export const CONTRIBUTION_YEAR = 2026;

export type ContributionDay = { date: string; count: number; level: number };
export type ContributionData = { days: ContributionDay[]; total: number };

const DAY_MS = 86400000;

function validDate(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T12:00:00Z`);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function attributes(tag: string) {
  const result: Record<string, string> = {};
  for (const match of tag.matchAll(/([\w:-]+)\s*=\s*(["'])([\s\S]*?)\2/g)) result[match[1].toLowerCase()] = match[3];
  return result;
}

function plainText(html: string) {
  return html.replace(/<[^>]*>/g, " ").replace(/&nbsp;|&#160;|&#x0*a0;/gi, " ").replace(/\s+/g, " ").trim();
}

function parseCount(value: string) {
  if (!/^(?:\d+|\d{1,3}(?:,\d{3})+)$/.test(value)) throw new Error("Invalid contribution count");
  const count = Number(value.replaceAll(",", ""));
  if (!Number.isSafeInteger(count) || count < 0) throw new Error("Invalid contribution count");
  return count;
}

/** Extract numeric calendar data from GitHub. No upstream markup or styling is rendered. */
export function parseGitHubContributions(html: string): ContributionData {
  const heading = [...html.matchAll(/<h2\b([^>]*)>([\s\S]*?)<\/h2>/gi)]
    .find(match => attributes(match[1]).id === "js-contribution-activity-description");
  const summary = heading && plainText(heading[2]).match(/^([\d,]+) contributions? in (\d{4})$/i);
  if (!summary || Number(summary[2]) !== CONTRIBUTION_YEAR) throw new Error("Missing GitHub contribution total");
  const total = parseCount(summary[1]);

  const graph = [...html.matchAll(/<div\b[^>]*>/gi)].map(match => attributes(match[0]))
    .find(value => value["data-graph-url"] && value["data-from"] && value["data-to"]);
  const from = graph?.["data-from"].slice(0, 10);
  const to = graph?.["data-to"].slice(0, 10);
  if (!validDate(from) || !validDate(to)) throw new Error("Missing GitHub calendar range");

  const counts = new Map<string, number>();
  for (const match of html.matchAll(/<tool-tip\b([^>]*)>([\s\S]*?)<\/tool-tip>/gi)) {
    const id = attributes(match[1]).for;
    if (!id?.startsWith("contribution-day-component-")) continue;
    const label = plainText(match[2]).match(/^(No|[\d,]+) contributions? on\b/i);
    if (!label || counts.has(id)) throw new Error("Invalid GitHub daily contribution tooltip");
    counts.set(id, label[1].toLowerCase() === "no" ? 0 : parseCount(label[1]));
  }

  const days: ContributionDay[] = [];
  const ids = new Set<string>();
  for (const match of html.matchAll(/<td\b[^>]*>/gi)) {
    const cell = attributes(match[0]);
    if (!cell["data-date"]) continue;
    if (!validDate(cell["data-date"]) || !cell.id || ids.has(cell.id) || !counts.has(cell.id) || !/^[0-4]$/.test(cell["data-level"])) {
      throw new Error("Invalid GitHub contribution day");
    }
    ids.add(cell.id);
    days.push({ date: cell["data-date"], count: counts.get(cell.id)!, level: Number(cell["data-level"]) });
  }
  days.sort((a, b) => a.date.localeCompare(b.date));
  const result = { days, total };
  if (!validContributionData(result) || days[0].date !== from || days.at(-1)?.date !== to) {
    throw new Error("Incomplete or inconsistent GitHub contribution calendar");
  }
  return result;
}

export function validContributionData(value: unknown): value is ContributionData {
  if (!value || typeof value !== "object") return false;
  const data = value as ContributionData;
  return Number.isSafeInteger(data.total) && data.total >= 0 &&
    Array.isArray(data.days) && data.days.length === 365 &&
    data.days[0]?.date === `${CONTRIBUTION_YEAR}-01-01` && data.days.at(-1)?.date === `${CONTRIBUTION_YEAR}-12-31` &&
    data.days.every((day, index) => day && validDate(day.date) && Number.isSafeInteger(day.count) && day.count >= 0 && day.count <= 1000000 &&
      Number.isInteger(day.level) && day.level >= 0 && day.level <= 4 && (day.count === 0) === (day.level === 0) &&
      (index === 0 || Date.parse(day.date) - Date.parse(data.days[index - 1].date) === DAY_MS)) &&
    data.total === data.days.reduce((sum, day) => sum + day.count, 0);
}
