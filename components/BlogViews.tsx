"use client";

import { useEffect, useRef, useState } from "react";

export default function BlogViews({ slug, record = false }: { slug: string; record?: boolean }) {
  const [views, setViews] = useState<number | null>(null);
  const session = useRef<string | null>(null);
  useEffect(() => {
    let alive = true;
    const controller = new AbortController();
    async function load() {
      try {
        if (record && !session.current) {
          try {
            session.current = sessionStorage.getItem("blog-view-session-v1") || crypto.randomUUID();
            sessionStorage.setItem("blog-view-session-v1", session.current);
          } catch { session.current = crypto.randomUUID(); }
        }
        const response = await fetch(`/api/blog/${encodeURIComponent(slug)}/views`, {
          method: record ? "POST" : "GET",
          headers: record ? { "x-view-session": session.current! } : undefined,
          signal: controller.signal,
          cache: "no-store",
        });
        if (!response.ok) return;
        const data = await response.json();
        if (alive && Number.isSafeInteger(data.views) && data.views >= 0) setViews(data.views);
      } catch { /* Keep the article readable when the counter is unavailable. */ }
    }
    void load();
    return () => { alive = false; controller.abort(); };
  }, [slug, record]);
  return <span title="Article views, counted once per browser session">{views === null ? "— views" : `${views.toLocaleString("en-US")} ${views === 1 ? "view" : "views"}`}</span>;
}
