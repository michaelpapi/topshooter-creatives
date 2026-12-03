# Topshooter Creatives

The site for Aduluso Chimdiebube Nwaobasi (Topshooter Creatives), built as a night film set. Scrolling dollies the camera from one set-up to the next.

## Run it

```bash
npm install
npm run dev      # http://localhost:4321
npm run build    # static site in dist/
```

Deploy `dist/` to Netlify, Vercel or any static host. Set the real domain in `astro.config.mjs` (`site`) and `src/data/site.ts` (`SITE_URL`).

## Adding his work

All the words and work live in `src/data/site.ts`. Empty slots show a "cut arriving" card that links to his Instagram until you fill them in.

| What | Where it goes | What to set in `site.ts` |
|---|---|---|
| Music videos | `public/video/<name>.mp4` and a poster in `public/img/posters/<name>.webp` | an entry in `musicVideos` (wide) or `visualizers` (vertical, `vertical: true`) with `video`, `poster`, `seconds` |
| Commercials and AI | same | `commercialWork` (wide) or `fashionFilms` (vertical) |
| Photos | `public/img/photos/<name>.webp` (about 1080 to 2400px on the long side) | add to `photos` with `alt` and a `kind`: Portrait, Editorial, Fashion or Event. Order in the list is the order on the page. Add `print: true` to hang one on the photo-set backdrop (keep it to about ten) |
| Photo loops | `public/video/<name>.mp4` and a poster | an entry in `motion` with its width and height |
| AI Prompt Engineer sites | `builtSites` in `src/data/site.ts` | name, url, one-line description |
| A&R projects and artists | `arProjects`, `arArtists` in `src/data/site.ts` | add the project role/year and any new artist names |
| Portrait | `public/img/aduluso.webp` | `profile.portrait = '/img/aduluso.webp'` |

How video behaves: nothing downloads until someone presses play. Wide films play in their card; vertical ones open full screen. The photo loops only start when scrolled into view, stay silent, and pause when they leave. A cut with no `title` shows just its role and running time, so name each one in `site.ts` when you know it.

Keep each MP4 under GitHub's 100 MB file limit (H.264, 1080p or less, with `-movflags +faststart`). For a long film you would rather not store in the repo, set `youtube: 'VIDEO_ID'` instead of `video`: the page loads the player only when someone presses play.

His role, wherever it is written, comes from `profile.roles` and `profile.photoRole` in `site.ts`.

## How it's put together

- `src/scripts/set.ts`: the 3D set (Three.js). There are seven set-ups along the x axis, a camera key for each page section, the colour-grade shader, and the intro slate.
- `src/scripts/track.ts`: maps the scroll position to the dolly position.
- `src/scripts/ui.ts`: the viewfinder overlay, the shot list, the grade control and the call-sheet form (which opens WhatsApp or email; there's no backend).
- `src/components/Page.astro`: the page. `/ai-prompt/`, `/music-videos/` and the other section pages render the same page, start at that section, and have their own share image (`public/og/`).
- To check the intro frame by frame, add `?intro=0.15` to the address.

## Credits

The 3D models are CC BY 4.0. Their credits are on `/credits/`, generated from `modelCredits` in `site.ts`. Keep that page linked.
