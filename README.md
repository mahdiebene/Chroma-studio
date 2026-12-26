# Chroma Studio

An art studio portfolio with moving prints, a 24-second interactive reel and a personalized wallpaper generator. The HTML, CSS, JavaScript, fonts and artwork are in `dist/`.

Tap or swipe the large print to change scenes. The three scene buttons also support the left and right arrow keys. Pause stops the background motion, and the page starts still for visitors who prefer reduced motion. In Playground, dragging the paper horizontally rotates the print.

## Deploy with Vercel

Import this repository and keep the project root at the repository root. The included `vercel.json` serves `dist/` directly. No build step, dependencies or environment variables are needed.

## Customize

- Replace both occurrences of `hello@chroma.example` in `dist/index.html` with the studio email.
- The two SVG words inside the main heading supply the outlines for the reel opening. Keep the letter paths inside their translated groups when adjusting the lettering.
- Edit project descriptions in `dist/app.js` and the generative shapes in `dist/art.js`.
- See `PROMPTS.md` for the artwork prompts. Inter, Instrument Serif and Anton are bundled with their respective licenses in dist.
- Update the Open Graph image URL in `dist/index.html` if the production domain changes.
- The silent studio reel is drawn live. Edit the scene timing and drawing routines in `dist/film.js` and the playback controls in `dist/player.js`.
- Visitors’ custom text stays in the browser. The wallpaper export uses a separate full-size canvas and saves a 1080 × 1920 PNG.
