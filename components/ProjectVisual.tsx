import type { Project } from "@/lib/data";

const visualIds: Record<string, number> = {
  "Production RAG System": 0,
  Hitch: 1,
  Snooze: 2,
  DuckFitnessPal: 3,
  "Algorithmic Trading Backtester": 4,
};

export default function ProjectVisual({ project }: { project: Project }) {
  const visualId = visualIds[project.name] ?? 4;
  return (
    <div className={`project-visual project-visual-${visualId}`} aria-hidden="true">
      {visualId === 0 ? <>
        <span className="visual-caption">retrieval augmented generation</span>
        <div className="retrieval-flow"><span>query</span><i>→</i><span>context</span><i>→</i><span>answer</span></div>
        <span className="visual-name">RAG<span className="visual-dot">.</span></span>
      </> : visualId === 1 ? <>
        <span className="visual-caption">student travel companions</span>
        <svg className="travel-route" viewBox="0 0 340 130"><path d="M25 100C80 110 66 20 140 30S220 130 310 25" stroke="currentColor" strokeWidth="1" strokeDasharray="3 5" fill="none"/><circle cx="25" cy="100" r="5" fill="currentColor"/><circle cx="310" cy="25" r="6" stroke="currentColor" fill="none"/><circle cx="310" cy="25" r="2" fill="currentColor"/></svg>
        <span className="visual-name">hitch ↗</span>
      </> : visualId === 2 ? <>
        <span className="visual-caption">sleep & circadian rhythms</span>
        <div className="sleep-moon">☾</div>
        <svg className="sleep-wave" viewBox="0 0 350 70"><path d="M0 35C35 35 35 6 70 6S105 64 140 64S175 6 210 6S245 64 280 64S315 35 350 35" fill="none" stroke="currentColor" strokeWidth="1"/></svg>
        <span className="visual-name">snooze.</span>
      </> : visualId === 3 ? <>
        <span className="visual-caption">nutrition at stevens</span>
        <div className="product-detail-number">13,000<span>+ dining items</span></div>
        <span className="visual-name">DuckFitnessPal</span>
      </> : <>
        <span className="visual-caption">strategy backtesting</span>
        <div className="backtest-flow"><span>strategy</span><span>simulation</span><span>trade analysis</span></div>
        <span className="visual-name visual-name-small">Backtester</span>
      </>}
      <span className="visual-stack">{project.tags.slice(0, 3).join(" / ")}</span>
    </div>
  );
}
