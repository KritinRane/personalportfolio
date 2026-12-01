"use client";

import Image from "next/image";
import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { profile } from "@/lib/data";
import { validContributionData, type ContributionData, type ContributionDay } from "@/lib/contributions";

// Temporary display total requested by the portfolio owner; replace with live data later.
const DISPLAY_TOTAL = 567;
const CACHE_KEY = "kritin-ghchart-data-v1";
const dateLabel = (date: string) => new Date(`${date}T12:00:00Z`).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
const dayLabel = (day: ContributionDay) => `${day.count.toLocaleString("en-US")} ${day.count === 1 ? "contribution" : "contributions"} on ${dateLabel(day.date)}`;

export default function ContributionCalendar() {
  const [data, setData] = useState<ContributionData | null>(null);
  const [active, setActive] = useState<string | null>(null);
  const buttons = useRef(new Map<string, HTMLButtonElement>());

  useEffect(() => {
    const controller = new AbortController();
    let alive = true;
    try {
      const stored = JSON.parse(localStorage.getItem(CACHE_KEY) || "null");
      if (stored && validContributionData(stored.data)) {
        setData(stored.data);
        if (Date.now() - stored.at < 3600000) return;
      }
    } catch {}
    void fetch("/api/contributions", { signal: controller.signal })
      .then(response => { if (!response.ok) throw new Error("Chart unavailable"); return response.json(); })
      .then(result => {
        if (!validContributionData(result)) throw new Error("Invalid calendar");
        if (!alive) return;
        setData(result);
        try { localStorage.setItem(CACHE_KEY, JSON.stringify({ at: Date.now(), data: result })); } catch {}
      })
      .catch(() => { /* Keep the SVG chart visible when daily data is unavailable. */ });
    return () => { alive = false; controller.abort(); };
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
  const focusDate = active || days.at(-1)?.date;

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
      </> : <>
        <div className="contribution-scroll"><Image className="contribution-chart themed-fallback" src="https://ghchart.rshah.org/KritinRane" width={663} height={104} alt="KritinRane’s GitHub contributions" unoptimized /></div>
      </>}
      <div className="activity-summary"><p><strong>{DISPLAY_TOTAL.toLocaleString("en-US")}</strong> contributions this year</p>{data && <div className="activity-legend" aria-label="Less to more activity"><span>less</span>{[0, 1, 2, 3, 4].map(level => <i key={level} className={`activity-day level-${level}`}/>)}<span>more</span></div>}</div>
    </section>
  );
}
