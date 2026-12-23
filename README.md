# The city right now

A playful, hand-painted live map of Zurich, Basel and Bern: weather, trams and trains, people, open cafés, movies and concerts, as they are at this moment.

## Stack

- **App:** React, TypeScript, Vite
- **Map:** MapLibre GL, deck.gl, react-map-gl, OpenFreeMap tiles
- **Look:** custom WebGL watercolor shaders, Fredoka and Inter
- **Sound:** Web Audio API, YouTube player
- **Server:** Node.js functions on Vercel, optional Redis cache
- **Linting:** Oxlint

All data sources are credited in the app under "Data sources".

## Run

```sh
npm install
npm run dev
```

Videos for concerts and movie trailers need a `YOUTUBE_API_KEY` in `.env`.
