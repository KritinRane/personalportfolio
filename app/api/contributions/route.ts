import { CONTRIBUTION_YEAR, parseGitHubContributions } from "@/lib/contributions";

export const runtime = "nodejs";

export async function GET() {
  try {
    const response = await fetch(`https://github.com/users/KritinRane/contributions?from=${CONTRIBUTION_YEAR}-01-01&to=${CONTRIBUTION_YEAR}-12-31`, {
      next: { revalidate: 300 },
      signal: AbortSignal.timeout(10000),
      headers: { Accept: "text/html", "Accept-Language": "en-US", "User-Agent": "KritinRanePortfolio (https://kritinrane.dev)" },
    });
    if (!response.ok) throw new Error("Contribution service unavailable");
    const html = await response.text();
    if (html.length > 1000000) throw new Error("Contribution response is too large");
    return Response.json(parseGitHubContributions(html), {
      headers: { "Cache-Control": "public, max-age=0, s-maxage=300, stale-while-revalidate=60" },
    });
  } catch {
    return Response.json({ error: "GitHub activity is temporarily unavailable." }, {
      status: 502, headers: { "Cache-Control": "no-store" },
    });
  }
}
