"use client";

import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { displayInk, type GuestEntry } from "@/lib/guestbook";
import { clampNote, notePlacement, type NotePlacement } from "@/lib/note-layout";

function Sketch({ entry }: { entry: GuestEntry }) {
  return <svg viewBox="0 0 600 240" role="img" aria-label={`Drawing by ${entry.name}`}>{entry.strokes.map((stroke, index) => <polyline key={index} points={stroke.points.map(point => `${point.x},${point.y}`).join(" ")} fill="none" stroke={displayInk(stroke.color)} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"/>)}</svg>;
}

export default function NoteBoard({ entries }: { entries: GuestEntry[] }) {
  const board = useRef<HTMLDivElement>(null);
  const detailDialog = useRef<HTMLDialogElement>(null);
  const drag = useRef<{ id: string; pointer: number; x: number; y: number; originX: number; originY: number; moved: boolean } | null>(null);
  const front = useRef(1000);
  const [size, setSize] = useState({ width: 900, height: 500 });
  const [positions, setPositions] = useState<Record<string, NotePlacement>>({});
  const [selected, setSelected] = useState<GuestEntry | null>(null);
  const [dragging, setDragging] = useState<string | null>(null);

  useEffect(() => {
    const element = board.current;
    if (!element) return;
    const observer = new ResizeObserver(() => {
      setSize({ width: element.clientWidth, height: element.clientHeight });
      setPositions(previous => Object.fromEntries(Object.entries(previous).map(([id, p]) => [id, { ...p, ...clampNote(p.x, p.y, element.clientWidth, element.clientHeight) }])));
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  function placement(id: string) { return positions[id] || notePlacement(id, size.width, size.height); }
  function lift(id: string) {
    setPositions(previous => ({ ...previous, [id]: { ...(previous[id] || notePlacement(id, size.width, size.height)), z: ++front.current } }));
  }
  function start(event: PointerEvent<HTMLElement>, id: string) {
    if (event.button !== 0) return;
    const p = placement(id);
    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = { id, pointer: event.pointerId, x: event.clientX, y: event.clientY, originX: p.x, originY: p.y, moved: false };
    lift(id);
  }
  function move(event: PointerEvent<HTMLElement>) {
    const current = drag.current;
    if (!current || current.pointer !== event.pointerId) return;
    const dx = event.clientX - current.x;
    const dy = event.clientY - current.y;
    if (!current.moved && Math.hypot(dx, dy) < 5) return;
    current.moved = true;
    setDragging(current.id);
    const p = clampNote(current.originX + dx, current.originY + dy, size.width, size.height);
    setPositions(previous => ({ ...previous, [current.id]: { ...(previous[current.id] || notePlacement(current.id, size.width, size.height)), ...p } }));
  }
  function show(entry: GuestEntry) { setSelected(entry); detailDialog.current?.showModal(); }
  function stop(event: PointerEvent<HTMLElement>, entry: GuestEntry) {
    const current = drag.current;
    if (!current || current.pointer !== event.pointerId) return;
    drag.current = null; setDragging(null);
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
    if (!current.moved) show(entry);
  }
  function keyboard(event: KeyboardEvent<HTMLElement>, entry: GuestEntry) {
    if (event.key === "Enter" || event.key === " ") { event.preventDefault(); show(entry); return; }
    const offset: Record<string, [number, number]> = { ArrowLeft: [-15, 0], ArrowRight: [15, 0], ArrowUp: [0, -15], ArrowDown: [0, 15] };
    const delta = offset[event.key];
    if (!delta) return;
    event.preventDefault();
    const p = placement(entry.id);
    const next = clampNote(p.x + delta[0], p.y + delta[1], size.width, size.height);
    setPositions(previous => ({ ...previous, [entry.id]: { ...p, ...next, z: ++front.current } }));
  }

  return <>
    <div ref={board} className="journal-grid note-pile" aria-label="Guestbook notes. Drag a card to move it; click to read it. Keyboard: arrow keys move a focused note; Enter opens it.">
      {entries.map((entry, index) => {
        const p = placement(entry.id);
        return <article
          key={entry.id}
          className={`note-card pile-card ${dragging === entry.id ? "is-dragging" : ""}`}
          role="button"
          tabIndex={0}
          aria-label={`Note from ${entry.name}. Click or press Enter to read; use arrow keys to move.`}
          style={{ left: p.x, top: p.y, rotate: `${p.rotation}deg`, zIndex: p.z || entries.length - index, "--ink": displayInk(entry.color) } as React.CSSProperties}
          onPointerDown={event => start(event, entry.id)}
          onPointerMove={move}
          onPointerUp={event => stop(event, entry)}
          onPointerCancel={() => { drag.current = null; setDragging(null); }}
          onFocus={() => lift(entry.id)}
          onKeyDown={event => keyboard(event, entry)}
        >
          <div className="note-top"><span><i/>{entry.name}</span></div>
          <p className="pile-message">{entry.message}</p>
          {entry.strokes.length > 0 && <div className="pile-sketch"><Sketch entry={entry}/></div>}
        </article>;
      })}
    </div>
    <dialog ref={detailDialog} className="note-dialog note-detail-dialog" aria-labelledby="note-detail-title" onClick={event => { if (event.target === event.currentTarget) detailDialog.current?.close(); }}>
      {selected && <><div className="dialog-top"><button type="button" aria-label="Close note" onClick={() => detailDialog.current?.close()}>×</button></div><h2 id="note-detail-title">{selected.name}</h2><time dateTime={selected.createdAt}>{new Date(selected.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}</time><p className="note-detail-message">{selected.message}</p>{selected.strokes.length > 0 && <div className="note-detail-sketch"><Sketch entry={selected}/></div>}</>}
    </dialog>
  </>;
}
