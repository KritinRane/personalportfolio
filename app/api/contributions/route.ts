import { parseContributionSVG } from "@/lib/contributions";

export async function GET() {
  try {
    const response = await fetch("https://ghchart.rshah.org/KritinRane", {
      next: { revalidate: 3600 },
      signal: AbortSignal.timeout(10000),
      headers: { Accept: "image/svg+xml" },
    });
    if (!response.ok) throw new Error("Contribution service unavailable");
    const svg = await response.text();
    if (svg.length > 500000) throw new Error("Contribution chart is too large");
    return Response.json(parseContributionSVG(svg), {
      headers: { "Cache-Control": "public, max-age=3600, stale-while-revalidate=86400" },
    });
  } catch {
    return Response.json({ error: "GitHub activity is temporarily unavailable." }, {
      status: 502, headers: { "Cache-Control": "no-store" },
    });
  }
}
