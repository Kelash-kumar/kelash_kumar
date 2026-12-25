# Kelash Kumar portfolio

A 3D project gallery built with Next.js, TypeScript and Three.js.

    npm install
    npm run dev        # http://localhost:3000
    npm run build && npm start

Checks: `npm run typecheck` and `npm run lint`.

## Where to change things

| What | File |
|---|---|
| Text, projects, numbers, contact | `content/portfolio.json` |
| Project colours, dot words, button labels, proof lines | `lib/site.ts` |
| Screenshots and panel pictures | `scripts/prepare-screens.mjs` (covers private data), then `lib/site.ts` |
| The drawn NSE panel | `lib/art.ts` |
| 3D room and dots | `lib/gallery.ts` |
| Playable demos | `components/demos/` |
| Styles | `app/globals.css` |

Set `NEXT_PUBLIC_SITE_URL` to the final address before building (see `.env.example`). Vercel sets it automatically.
