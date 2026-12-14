# PSR–ARISE V2 / OBSIDIAN

A seven-chapter cinematic portfolio for P. Sumanth Rayalu. A loading screen and Gothic doors reveal the original footage as a full-bleed background. Scrolling moves through the footage in either direction, holds the final portrait behind the introduction, and brings a second chapter up over the scene.

## Run locally

Use Node.js 22.12 or later and npm. The checked-in WebPs are ready to use.

```sh
npm install
npm run dev
npm run build
npm run preview
```

Vite prints the local URL. Serve the contents of `dist/` from the web root for a production deployment. OBSIDIAN uses React, strict TypeScript, GSAP with ScrollTrigger, Lenis, Canvas 2D, CSS custom properties, and locally served Space Grotesk, Inter, and IBM Plex Mono fonts.

## Inspect and regenerate the footage

The original clip in this workspace is `asset-source/home-avatar.mp4`. The scripts also accept `assets-source/home-avatar.mp4` and prefer it when both files exist. The source stays outside `public/`, and the scripts read it without writing to it.

Install FFmpeg and FFprobe on PATH, set `FFMPEG_PATH` and `FFPROBE_PATH`, or unpack a build into `.tools/<release>/bin/`. This workspace used FFmpeg and FFprobe 9.1 from Gyan’s Windows Essentials build.

```sh
npm run assets:inspect
npm run assets:extract
npm run assets:validate
```

`assets:inspect` measures frame presentation timestamps and writes a contact sheet and JSON report to `artifacts/video/`. `assets:extract` retains the first and last frames, the nearest source frames to the edited milestones, and a variable-density selection based on shot timing and downscaled luminance difference in the center of frame. The encoder preserves the display aspect ratio and outputs desktop WebPs at up to 1920 px wide and mobile WebPs at up to 1280 px. Generated posters are exact copies of the corresponding sequence endpoints. `assets:validate` checks timestamps, dimensions, poster equality, counts, and sizes.

For replacement footage, review the contact sheet and update milestone seconds and sampling windows in [cinematic-edit.mjs](scripts/cinematic-edit.mjs). Adjust the width and quality settings in [extract-frames.mjs](scripts/extract-frames.mjs) after inspecting the new portrait on desktop and mobile. Regenerate and validate both sets, then recalibrate the progress knots in [timeline.ts](src/engine/timeline.ts) if the new edit calls for it.

The manifest records the measured source characteristics, frame indices and timestamps, paths for both variants, dimensions, compressed sizes, milestones, and extraction configuration. Runtime validation lives in [manifest.ts](src/engine/manifest.ts). The renderer maps normalized progress to a weighted source timeline, then binary-searches for the nearest retained timestamp. Adaptive frames can have uneven spacing while the shot retains its original pacing within each timeline segment.

## Scroll timeline

| Progress | Footage or presentation |
| --- | --- |
| 0–17% | Rear pose, initial approach, and start of arm lowering through 2.25 s |
| 17–35% | Arm lowering and continued approach to the orbit at 4.42 s |
| 35–50% | Right-side orbit through profile at 5.50 s to frontal recognition at 7.75 s |
| 50–65% | Portrait approach through 12.05 s |
| 65–70% | Introduction comes in and the scene settles on the final frame at 12.958333 s |
| 70–85% | Stationary portrait and introduction reading stage |
| 85–95% | Introduction fades and moves up over the held portrait |
| 95–100% | Chapter two rises and covers the viewport |

The scroll distance is 445 small viewport heights on desktop and 405 on mobile. The native sticky stage and ScrollTrigger follow the page scroll. Lenis smooths desktop wheel input and leaves touch scrolling native. The keyboard skip control appears on focus, jumps to the reading stage, and focuses the heading. Chapter two arrives as the visitor scrolls. Reduced motion, unavailable Canvas 2D, and failed critical assets use the final poster and a static reading layout.

## Personalize and extend

- Edit names, role, copy, and chapter text in [content.ts](src/config/content.ts). The identity remains selectable HTML.
- Edit the OBSIDIAN palette and fonts in [tokens.css](src/styles/tokens.css). The palette uses obsidian black and graphite as the background, burgundy and crimson for accents, and silver for text. A new theme can provide its own tokens, asset root, and awakening component.
- Replace the door scene through [Awakening.tsx](src/components/Awakening.tsx) and its corresponding choreography in [scene.ts](src/engine/scene.ts). The opening frame stays behind it during the reveal.
- Edit exhibition content in [portfolio.ts](src/config/portfolio.ts). The Identity cover rises inside the sticky rail, and the biography and remaining chapters follow in document flow. See [PROGRESS.md](PROGRESS.md) for the exhibition architecture and current verification.

## Runtime performance

The opening loads the manifest, opening poster, and the first encoded frame with a bounded timeout. The final poster is fetched at low priority and becomes the fallback when the introduction is reached. The directional frame queue allows up to four desktop or three mobile requests at once. Its decoded LRU cache is bounded by approximately 128 MiB on desktop or 56 MiB on mobile, excluding short-lived in-flight decodes and the canvas backing store. The browser manages its encoded HTTP cache independently.

The canvas and fallback poster cover the viewport. Their crop keeps the subject horizontally centered and preserves headroom on wide screens. On narrow displays, introduction text stacks below the face. The canvas repaints when the frame or size changes and caps its backing dimensions and DPR. Slow or missing frames keep the closest available image visible, with the poster available if Canvas 2D fails. Work pauses in hidden tabs and frame bitmaps are released when they leave the cache.

## Test and compare

```sh
npm run lint
npm run test
npm run assets:validate
npm run build
npx playwright install chromium
npm run test:e2e
```

Set `PSR_BROWSER_CHANNEL=chrome` to use an installed Chrome. The main suite starts a production preview on port 4173 and saves visual checkpoints under `artifacts/fullscreen/`. Vitest covers manifest validation, adaptive lookup, timing, cache behavior, and prefetch priorities.

For a development-only comparison, generate the full 24 fps desktop sequence and start Vite:

```sh
npm run assets:compare
npm run dev
```

Open the same local URL with `?sequence=full` and `?sequence=adaptive`. Both variations use identical scroll mapping. Run the comparison test through PowerShell with `$env:PSR_COMPARE='1'; npm run test:e2e` and clear the variable afterward. Full-rate assets, visual checkpoints, and comparison results are kept under `artifacts/`, outside the production build.

## Known limitations

The doors are a provisional CSS treatment. The asset includes a baked-in mark in the lower right, retained from the original footage. Departure preserves the final portrait and uses a chapter overlap. The quieter parts of an adaptive sequence have fewer possible stopped positions than the full-rate sequence. The exhibition uses the supplied biography, projects and academic history.
