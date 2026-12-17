# Kritin Rane — Portfolio

A personal portfolio built with Next.js and Tailwind CSS. The site uses a night-pond palette: blue-black water, cream text, and restrained
orange and gold details. Original ASCII koi swim above submerged stones, sparse
reeds, surface reflections, and soft wakes. Project previews sit alongside
project details; the guestbook has a dotted background for messages and sketches.
It includes an original procedural fish simulation, project and blog pages,
and a public guestbook for messages and optional drawings.

## Stack

- [Next.js](https://nextjs.org/) (App Router)
- [Tailwind CSS v4](https://tailwindcss.com/)
- [Framer Motion](https://www.framer.com/motion/)

## Development

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Content

Profile content (name, experience, skills, links) lives in `lib/data.ts`.

## GitHub contributions

`/api/contributions` reads the public calendar at
`https://github.com/users/KritinRane/contributions?from=2026-01-01&to=2026-12-31`. It extracts only dates,
daily contribution counts, numeric intensity levels, and GitHub's 2026
total. The parser checks that every day in GitHub's range is present and that
the daily counts add up to its published total. No remote chart, markup, or
styling is embedded; the existing themed grid renders those numbers itself.
Hover, keyboard focus, and taps show each day's real count. Arrow keys move
between dates; Home/End jump to the range ends.

Server data revalidates every five minutes, with a brief CDN stale-response window.
Visible pages fetch on load, refresh automatically, and recheck on focus.
If GitHub is temporarily unavailable, existing valid data stays visible; the
browser can also restore a validated snapshot saved within the last 24 hours.
A first-time visitor sees a link to GitHub and no invented total.
Only contributions visible on the public GitHub profile are available, including
anonymized private contributions when the owner has enabled them there.
Run `node scripts/test-contributions.cjs` to check parsing, totals, validation,
and API error handling.

## Blog

The Blog tab lives at `/blog`; the former `/about` URL redirects there.
Add finished posts to `blogPosts` in `lib/blog.ts` to publish them on the index
and at `/blog/<slug>`. Each post has a unique lowercase hyphenated `slug`, a
`title`, `description`, ISO `date` (`YYYY-MM-DD`), `tags`, and `sections`.
Each section contains an optional `heading` and a `paragraphs` array of strings.
Posts sort newest first and reading times are calculated automatically. The
initial collection is empty so no placeholder articles appear as published work.

## Interactive ASCII scene

`components/AsciiOcean.tsx` generates original fish geometry and renders it as
a field of pearl and copper text characters on Canvas. Fish make long swimming passes, glance toward slow pointer
movement, and accelerate past sudden movement or clicks without orbiting.
Touch triggers a ripple. The bounded steering model lives in `lib/fish-motion.ts`.
The scene includes pause/play controls, respects reduced motion, caps pixel
density and frame rate, and suspends rendering in hidden tabs.

## Guestbook

On Vercel, guestbook messages and drawings are saved as private Vercel Blob
objects, accessed only through the guestbook API. The connected store injects
`BLOB_READ_WRITE_TOKEN` into Production and Preview. Entries are separate objects,
so concurrent visitors cannot overwrite each other's notes. Posting limits use
private, expiring-by-cleanup reservation objects; these never appear as notes.
Run `node scripts/test-guestbook-cloud.cjs` to test the cloud adapter.

Local development keeps using `.data/guestbook` (Git-ignored). Set
`GUESTBOOK_DATA_DIR` to explicitly use a writable persistent directory for Docker
or self-hosting. In that mode, all replicas need the same shared filesystem.
The image runs as UID 1001, so mounted storage must be writable by that user.
The existing k3d manifest is a stateless learning lab; attach shared storage before
using it to collect real notes. A Vercel deployment without a connected Blob
store rejects guestbook operations rather than silently writing ephemeral data.

The API validates names, messages, ink colors and drawing coordinates, limits
request size, rejects cross-origin writes, and allows one note per minute per
visitor IP. Configure your reverse proxy to overwrite `X-Forwarded-For`; without
it, visitors share the local rate limit. If the proxy changes the internal request
origin, set `GUESTBOOK_ORIGIN` to your public origin (for example,
`https://your-domain.com`). Notes are public, so avoid collecting private details.
Remove a note from the connected Blob store under `guestbook/entries/`, or
remove its local JSON file when using filesystem storage. GET returns the
latest 200 notes; older entries stay on disk.

After building, run the API integration checks with:

```bash
node scripts/test-guestbook.mjs
node scripts/test-ascii.cjs
```

## k3d learning lab

This project can also be used to practice running a small web app on a local
k3d cluster. The container uses Next.js standalone output, and Kubernetes runs
two replicas behind a ClusterIP Service.

### 1. Create a local cluster

```bash
k3d cluster create portfolio-lab
kubectl config use-context k3d-portfolio-lab
kubectl get nodes
```

### 2. Build and import the app image

k3d nodes need the image loaded into their container runtime. Importing the
local image avoids setting up a registry for this first exercise.

```bash
docker build -t portfolio:local .
k3d image import portfolio:local -c portfolio-lab
```

### 3. Deploy and inspect it

```bash
kubectl apply -f k8s/portfolio.yaml
kubectl get deployments,pods,services
kubectl rollout status deployment/portfolio
kubectl port-forward service/portfolio 3000:3000
```

Open [http://localhost:3000](http://localhost:3000). Keep the port-forward
command running while you use the site.

### 4. Practice common operations

In another terminal, try:

```bash
kubectl get pods -o wide
kubectl describe deployment portfolio
kubectl logs deployment/portfolio
kubectl scale deployment/portfolio --replicas=3
kubectl get pods
kubectl scale deployment/portfolio --replicas=2
```

To remove the app while keeping the cluster:

```bash
kubectl delete -f k8s/portfolio.yaml
```

The image is tagged `portfolio:local` for this local learning workflow. After
changing the app, rebuild it, re-import it into k3d, and restart the Deployment
to practice rolling out a new version.

## Typography experiment

The current experiment uses Cormorant Garamond for headings and Inter for body
text, loaded from Google Fonts in the browser. CSS fallbacks keep the site usable
when fonts cannot load. The guestbook uses a transparent square grid over the shared dark background.
The source before this experiment is saved at
`/private/tmp/portfolio-before-font-experiment-20261129-223709/source.tar.gz`.
This archive excludes guestbook data, environment files, dependencies and Git.

Guestbook notes appear as compact, overlapping cards. Drag a card or use the
arrow keys while focused to move it, and click or press Enter to read the full
message and drawing. The layout uses stable positions and keeps cards inside
the board when resized. Card positions are browser-session state; messages and
drawings remain server-persisted. Run `node scripts/test-note-layout.cjs` to
check responsive placement and drag bounds.

## Cheffing

The `/cheffing` tab is a gallery for real food photos. Place images in
`public/food/` and add entries to `dishes` in `lib/food.ts` with a unique ID,
dish name, image path, and alt text. A date (`YYYY-MM-DD`) and short note are
optional. Photos open at full size when clicked. The gallery currently includes 10 distinct dishes from the supplied photos;
the duplicate chicken, rice and potatoes image is included once.

## Vercel deployment

This checkout is linked to `pokernow698-4308s-projects/personalportfolio`.
The private `personalportfolio-guestbook` Blob store is connected to Production
and Preview. Run the build and guestbook tests, then deploy with `vercel --prod`.
Do not upload `.env.local` or `.data`; `.vercelignore` excludes both.

## Listening picks

The top of `/blog`, below the page title, has a small song and podcast section.
Update the selected titles, creators, Spotify links, and cover paths in
`lib/listening.ts`. Covers live in `public/listening/` and come from Spotify's
public metadata for the selected song and podcast. Each entry links directly to
Spotify and uses the site's typography and colors. The layout stacks on small
screens. Picks are selected manually; there is no account connection, API token,
polling, embedded player, or automatic playback.

### Blog posts and views

Posts live in `lib/blog.ts`; each linked title opens `/blog/[slug]`. View counts
appear on the list and article. Only opening an article records a view, once
per browser-tab session (sessionStorage), so refreshes and request retries
do not inflate the count. Counts are session-based, not unique-person analytics.

Production stores immutable, private receipts under `blog/views/` in the existing
Vercel Blob store using `BLOB_READ_WRITE_TOKEN`. Each receipt uses a hashed random
session ID, with no IP address or user-agent stored. Separate receipt files avoid
lost updates from simultaneous readers. List requests only read totals. Errors
show an em dash instead of inventing a count. For local development, receipts
use `.data/blog-views`, or `BLOG_VIEWS_DATA_DIR` for isolated tests.

Run `node scripts/test-blog-views.cjs` to check content, session deduplication,
concurrent writes, request validation, failure handling, and Blob pagination.
