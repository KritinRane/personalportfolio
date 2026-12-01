"use client";
import { useEffect, useRef, useState, type FormEvent, type PointerEvent } from "react";
import { displayInk, inkColors, type GuestEntry, type Stroke, type Point } from "@/lib/guestbook";
import NoteBoard from "@/components/NoteBoard";

function Drawing({ strokes }: { strokes: Stroke[] }) {
  return <>{strokes.map((stroke, i) => <polyline key={i} points={stroke.points.map(p => `${p.x},${p.y}`).join(" ")} fill="none" stroke={displayInk(stroke.color)} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/>)}</>;
}

export default function Guestbook() {
  const [entries, setEntries] = useState<GuestEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [name, setName] = useState("");
  const [message, setMessage] = useState("");
  const [color, setColor] = useState<string>(inkColors[0]);
  const [strokes, setStrokes] = useState<Stroke[]>([]);
  const [saving, setSaving] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const drawing = useRef(false);
  const activeStroke = useRef<Stroke | null>(null);
  const lastPoint = useRef<Point | null>(null);

  async function loadEntries() {
    setLoading(true); setLoadError("");
    try {
      const response = await fetch("/api/guestbook", { cache: "no-store" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error);
      setEntries(data.entries);
    } catch { setLoadError("Couldn’t load notes. Please try again."); }
    finally { setLoading(false); }
  }
  useEffect(() => { void loadEntries(); }, []);

  function point(event: PointerEvent<SVGSVGElement>): Point {
    const bounds = event.currentTarget.getBoundingClientRect();
    return { x: Math.round(Math.max(0, Math.min(600, (event.clientX - bounds.left) / bounds.width * 600)) * 10) / 10, y: Math.round(Math.max(0, Math.min(240, (event.clientY - bounds.top) / bounds.height * 240)) * 10) / 10 };
  }
  function start(event: PointerEvent<SVGSVGElement>) {
    if (event.button !== 0 || saving || strokes.length >= 100) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    const p = point(event);
    const stroke = { color, points: [p, { x: p.x + (p.x < 600 ? .1 : -.1), y: p.y }] };
    activeStroke.current = stroke; lastPoint.current = p; drawing.current = true;
    setStrokes(previous => [...previous, stroke]);
  }
  function move(event: PointerEvent<SVGSVGElement>) {
    if (!drawing.current || !activeStroke.current) return;
    const p = point(event);
    if (lastPoint.current && Math.hypot(p.x - lastPoint.current.x, p.y - lastPoint.current.y) < 1.8) return;
    if (activeStroke.current.points.length >= 1000) return;
    lastPoint.current = p;
    const stroke = { ...activeStroke.current, points: [...activeStroke.current.points, p] };
    activeStroke.current = stroke;
    setStrokes(previous => [...previous.slice(0, -1), stroke]);
  }
  function stop() { drawing.current = false; activeStroke.current = null; }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError(""); setSaving(true);
    const website = new FormData(event.currentTarget).get("website");
    try {
      const response = await fetch("/api/guestbook", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name, message, color, strokes, website }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Your note couldn’t be saved.");
      setEntries(previous => [data.entry, ...previous]);
      setName(""); setMessage(""); setStrokes([]); setNotice("Your note was posted.");
      dialog.current?.close();
    } catch (err) { setError(err instanceof Error ? err.message : "Your note couldn’t be saved. Please try again."); }
    finally { setSaving(false); }
  }

  return <>
    <div className="guestbook-heading"><div className="page-heading"><h1>Guestbook</h1></div><button className="primary-button" onClick={() => { setError(""); dialog.current?.showModal(); }}>Leave a note <span>＋</span></button></div>
    <div className="journal-bar"><span><i/>{loading ? "Loading notes…" : `${entries.length} ${entries.length === 1 ? "note" : "notes"}`}</span></div>
    <p className="success-notice" role="status">{notice}</p>
    {loadError ? <div className="journal-empty"><p>{loadError}</p><button className="text-link" onClick={loadEntries}>Try again ↗</button></div> : !loading && entries.length === 0 ? <div className="journal-empty"><p>No notes yet.</p><button className="text-link" onClick={() => dialog.current?.showModal()}>Leave the first note</button></div> : <NoteBoard entries={entries}/> }

    <dialog ref={dialog} aria-labelledby="note-title" className={`note-dialog ${expanded ? "expanded" : ""}`} onCancel={event => { if (saving) event.preventDefault(); }} onClick={event => { if (event.target === event.currentTarget && !saving) dialog.current?.close(); }}>
      <form onSubmit={submit}>
        <div className="dialog-top"><button type="button" aria-label="Close note" disabled={saving} onClick={() => dialog.current?.close()}>×</button></div>
        <h2 id="note-title">Leave a note</h2>
        <label htmlFor="visitor-name">Your name</label><input id="visitor-name" required maxLength={60} value={name} onChange={event => setName(event.target.value)} placeholder="Name" disabled={saving}/>
        <label htmlFor="visitor-message">Your note <span>{message.length}/600</span></label><textarea id="visitor-message" required maxLength={600} rows={3} value={message} onChange={event => setMessage(event.target.value)} placeholder="Your message" disabled={saving}/>
        <div className="honeypot" aria-hidden="true"><label htmlFor="website">Website</label><input name="website" id="website" tabIndex={-1} autoComplete="off"/></div>
        <fieldset className="ink-picker" disabled={saving}><legend>Pick your ink</legend>{inkColors.map((ink, i) => <button type="button" key={ink} aria-label={["White", "Sage", "Amber", "Plum", "Slate"][i]} aria-pressed={color === ink} className={color === ink ? "selected" : ""} style={{ background: ink }} onClick={() => setColor(ink)}/>)}</fieldset>
        <div className="drawing-toolbar"><span>Draw something <small>(optional)</small></span><div><button type="button" disabled={!strokes.length || saving} onClick={() => setStrokes(previous => previous.slice(0, -1))}>Undo</button><button type="button" disabled={!strokes.length || saving} onClick={() => setStrokes([])}>Clear</button><button type="button" aria-pressed={expanded} onClick={() => setExpanded(!expanded)}>{expanded ? "Smaller" : "Expand"} ↗</button></div></div>
        <div className="drawing-area">{!strokes.length && <span>Draw here</span>}<svg viewBox="0 0 600 240" preserveAspectRatio="none" onPointerDown={start} onPointerMove={move} onPointerUp={stop} onPointerCancel={stop} onLostPointerCapture={stop} aria-label="Optional drawing area. Draw with a mouse, touch, or pen."><Drawing strokes={strokes}/></svg></div>
        <p className="form-error" role="alert">{error}</p><div className="dialog-bottom"><span>Your note will be public.</span><button type="submit" className="primary-button" disabled={saving}>{saving ? "Saving your note…" : "Post note"}<span>↗</span></button></div>
      </form>
    </dialog>
  </>;
}
