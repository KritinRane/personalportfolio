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

The contribution calendar uses the public SVG from
`https://ghchart.rshah.org/KritinRane` as its data source. `/api/contributions`
extracts the embedded `data-date` and `data-score` attributes; remote SVG markup
is never inserted into the document. The frontend renders a neutral calendar,
a temporary owner-supplied total of 567 contributions this year, and per-day hover, keyboard-focus,
and tap details. Arrow keys move between dates; Home/End jump to the range ends.
Responses and browser snapshots are cached for an hour. On upstream failure,
the last cached dataset stays visible; if none exists, a themed static chart
is shown without an error notice. Replace `DISPLAY_TOTAL` in
`components/ContributionCalendar.tsx` with the live total when ready. Run `node scripts/test-contributions.cjs` to check
the SVG parser and totals.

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
