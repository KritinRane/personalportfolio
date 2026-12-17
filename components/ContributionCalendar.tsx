"use client";

import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { profile } from "@/lib/data";
import { CONTRIBUTION_YEAR, validContributionData, type ContributionData, type ContributionDay } from "@/lib/contributions";

const CACHE_KEY = `kritin-github-contributions-v3-${CONTRIBUTION_YEAR}`;
const REFRESH_MS = 5 * 60 * 1000;
const dateLabel = (date: string) => new Date(`${date}T12:00:00Z`).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
const dayLabel = (day: ContributionDay) => `${day.count.toLocaleString("en-US")} ${day.count === 1 ? "contribution" : "contributions"} on ${dateLabel(day.date)}`;

export default function ContributionCalendar() {
  const [data, setData] = useState<ContributionData | null>(null);
  const [active, setActive] = useState<string | null>(null);
  const [unavailable, setUnavailable] = useState(false);
  const buttons = useRef(new Map<string, HTMLButtonElement>());

  useEffect(() => {
    let alive = true;
    let controller: AbortController | null = null;
    let timer: ReturnType<typeof setTimeout>;
    let requestTimeout: ReturnType<typeof setTimeout>;
    let refreshedAt = 0;
    let fetching = false;
    async function refresh() {
      clearTimeout(timer);
      if (!alive || document.hidden || fetching) return;
      const remaining = refreshedAt + REFRESH_MS - Date.now();
      if (remaining > 0) { timer = setTimeout(refresh, remaining); return; }
      fetching = true;
      controller = new AbortController();
      requestTimeout = setTimeout(() => controller?.abort(), 15000);
      let retryIn = REFRESH_MS;
      try {
        const response = await fetch("/api/contributions", { signal: controller.signal });
        if (!response.ok) throw new Error("Contributions unavailable");
        const result = await response.json();
        if (!validContributionData(result)) throw new Error("Invalid calendar");
        if (!alive) return;
        setData(result);
        setUnavailable(false);
        refreshedAt = Date.now();
        try { localStorage.setItem(CACHE_KEY, JSON.stringify({ at: refreshedAt, data: result })); } catch {}
      } catch {
        if (alive) {
          setUnavailable(true);
          try {
            const stored = JSON.parse(localStorage.getItem(CACHE_KEY) || "null");
            if (stored && Number.isFinite(stored.at) && stored.at > 0 && stored.at <= Date.now() &&
                Date.now() - stored.at <= 86400000 && validContributionData(stored.data)) {
              setData(current => current || stored.data);
            }
          } catch {}
        }
        retryIn = 60000;
      } finally {
        clearTimeout(requestTimeout);
        fetching = false;
        if (alive && !document.hidden) timer = setTimeout(refresh, retryIn);
      }
    }
    const onVisibility = () => { if (document.hidden) clearTimeout(timer); else void refresh(); };
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("focus", refresh);
    void refresh();
    return () => {
      alive = false;
      clearTimeout(timer);
      clearTimeout(requestTimeout);
      controller?.abort();
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("focus", refresh);
    };
  }, []);

  const days = data?.days || [];
  const firstWeekday = days.length ? new Date(`${days[0].date}T12:00:00Z`).getUTCDay() : 0;
  const cells: (ContributionDay | null)[] = [...Array<null>(firstWeekday).fill(null), ...days];
  const weeks = Array.from({ length: Math.ceil(cells.length / 7) }, (_, i) => cells.slice(i * 7, i * 7 + 7));
  let previousMonth = "";
  const months = weeks.map((week, i) => {
    const date = week.find(Boolean)?.date;
    if (!date || date.slice(0, 7) === previousMonth) return "";
    previousMonth = date.slice(0, 7);
    return i > weeks.length - 3 ? "" : new Date(`${date}T12:00:00Z`).toLocaleDateString("en-US", { month: "short", timeZone: "UTC" });
  });
  const selected = days.find(day => day.date === active);
  const focusDate = selected?.date || days.at(-1)?.date;

  function navigate(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    const offsets: Record<string, number> = { ArrowLeft: -7, ArrowRight: 7, ArrowUp: -1, ArrowDown: 1 };
    let next = index;
    if (event.key in offsets) next += offsets[event.key];
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = days.length - 1;
    else return;
    event.preventDefault();
    const target = days[Math.max(0, Math.min(days.length - 1, next))];
    if (target) buttons.current.get(target.date)?.focus();
  }

  return (
    <section className="contribution-section" aria-labelledby="contribution-heading">
      <div className="contribution-heading"><h2 id="contribution-heading">contributions</h2><a href={profile.links.github} target="_blank" rel="noreferrer">github ↗</a></div>
      {data ? <>
        <div className="contribution-scroll">
          <div className="activity-calendar" style={{ "--weeks": weeks.length } as React.CSSProperties}>
            <div className="activity-months" aria-hidden="true">{months.map((month, i) => <span key={i}>{month}</span>)}</div>
            <div className="activity-weeks" aria-label="Daily GitHub contributions. Use arrow keys to explore dates.">
              {weeks.map((week, column) => <div className="activity-week" key={column}>{week.map((day, row) => day ? <button
                type="button"
                key={day.date}
                className={`activity-day level-${day.level} ${active === day.date ? "is-active" : ""}`}
                aria-label={dayLabel(day)}
                tabIndex={day.date === focusDate ? 0 : -1}
                ref={element => { if (element) buttons.current.set(day.date, element); else buttons.current.delete(day.date); }}
                onMouseEnter={() => setActive(day.date)}
                onMouseLeave={() => setActive(current => current === day.date ? null : current)}
                onFocus={() => setActive(day.date)}
                onBlur={() => setActive(null)}
                onClick={() => setActive(day.date)}
                onKeyDown={event => navigate(event, column * 7 + row - firstWeekday)}
              ><span className={`activity-tooltip ${column < 8 ? "at-start" : column > weeks.length - 9 ? "at-end" : ""}`} aria-hidden="true">{dayLabel(day)}</span></button> : <span className="activity-day outside-range" key={`empty-${row}`}/>)}</div>)}
            </div>
          </div>
        </div>
        <output className="activity-selection" aria-live="polite">{selected ? dayLabel(selected) : "\u00a0"}</output>
      </> : <div className="activity-loading" role="status">{unavailable ? <a href={profile.links.github} target="_blank" rel="noreferrer">view contributions on GitHub ↗</a> : "Loading contributions…"}</div>}
      <div className="activity-summary"><p><strong>{data ? data.total.toLocaleString("en-US") : "—"}</strong> {data?.total === 1 ? "contribution" : "contributions"} in {CONTRIBUTION_YEAR}</p>{data && <div className="activity-legend" aria-label="Less to more activity"><span>less</span>{[0, 1, 2, 3, 4].map(level => <i key={level} className={`activity-day level-${level}`}/>)}<span>more</span></div>}</div>
    </section>
  );
}
