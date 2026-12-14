# PSR — ARISE V2

## Complete portfolio checkpoint

The pre-implementation snapshot is `ae51f71`. Chapter 01 still uses its original poster, frame sequences, renderer, scroll mapping, reading hold and rising handoff. The approved AI-generated footage credit is on the Identity cover.

| Chapter | Composition and reading order |
| --- | --- |
| The Arrival | Fullscreen cinematic canvas with selectable introduction typography and keyboard skip. |
| The Identity | The original chapter panel introduces a two-page editorial spread. The arched PSR monogram reserves the portrait position. Personal details and the biography continue directly below the rail. |
| The Arsenal | A numbered technical index groups the supplied technologies across five disciplines. |
| The Creations | AIVCS anchors the exhibition with a real screenshot of the public web hub. IGRIS and NOL Labs share a contrasting pair of editorial spreads. Seven native disclosure rows hold the rest of the archive. |
| The Journey | Oversized start and end years sit on a vertical axis beside the degree and academic subjects. |
| The Milestones | Four text entries cover event participation, publication, deployment and project development. |
| The Connection | A centered invitation, GitHub and LinkedIn links, and the closing wordmark. |

## Composition and motion

`src/config/portfolio.ts` holds the exhibition content. The opening copy remains in `src/config/content.ts`. The six chapter modules in `src/sections/` use the shared layers and heading in `src/components/Chapter.tsx`. `NextChapter.tsx` supplies the Identity cover within the existing cinematic rail. `src/styles/exhibition.css` owns the editorial styling.

The shared chapter accepts React nodes through its `background` and `effects` props. Both sit behind readable content. The decorative transition layer is separate. The Arrival retains its dedicated poster, canvas, HTML identity and gate layers. Future visual components can mount within individual sections and clean up when unmounted.

`src/engine/section-transitions.ts` owns the five additional scroll-controlled handoffs. Identity opens a silver rule into graphite, Arsenal moves horizontally into Creations, Creations recedes into Journey, Journey extends its axis into Milestones, and Milestones fades into Connection. Material scrolls in normal document flow after the opening rail. Motion distances decrease on narrow screens, and reduced motion disables the handoffs. Archive reflow refreshes the trigger positions.

## Assets and attribution

- The local AIVCS image at `public/exhibition/aivcs-hub.jpg` was captured from the public sign-in screen. [AIVCS web hub](https://aivcs.vercel.app)
- GitHub returned HTTP 200 for the supplied profile and the four linked repositories. The AIVCS homepage returned HTTP 200 and rendered in Chrome. [GitHub profile](https://github.com/Sumanth-Rayalu)
- The LinkedIn URL is reproduced from the supplied brief. LinkedIn returned HTTP 999 to the automated external request. [LinkedIn profile](https://www.linkedin.com/in/pula-sumanth-rayalu/)
- No approved separate portrait, event imagery, certificates, résumé or verified contact email was supplied in V2. The exhibition uses the supplied text and monogram.
- The source video SHA-256 is `b95b786f28c23625ad721924b0faa1afeaaa9e3d69876e70bf33ca1167dc15dc`. Both 260-frame variants and all four original posters passed asset validation.

## Verification and screenshot records

- ESLint, strict TypeScript checking, the Vite production build and all nine engine unit tests passed.
- The Chrome production suite exercised the existing opening, responsive layouts, keyboard skip and replay, native touch, missing assets and reduced motion. The exhibition checks cover all seven chapters, archive keyboard operation, external link destinations, reverse scrolling, overflow and browser errors.
- The viewport matrix is 1920 × 1080, 1440 × 900, 1366 × 768, 768 × 1024 and 390 × 844. Desktop and mobile results use Chrome with emulated viewport sizes.
- The full-rate comparison passed in Chrome. Across 701 timeline samples, the largest difference between the adaptive and full sequences was one source frame.
- Chapter screenshots and full-page captures live under [desktop captures](artifacts/portfolio/1440x900/) and [mobile captures](artifacts/portfolio/390x844/). The reading-layout full-page captures use reduced motion and expand the seven archive entries. The cinematic full-page captures include the opening's sticky scroll distance. Project and milestone copy follows the supplied brief.

## Cinematic PSR loader

The pre-loader checkpoint is tagged `loader-baseline-4b5d924`. The loader uses the local Space Grotesk wordmark typeface at weight 650. An offscreen alpha mask samples the actual glyphs, including the counters. Seeded particles follow depth-weighted curved paths into P, S and R in that order. A metallic fill and a brief reflection complete the signature. The centered progress track is two CSS pixels high and spans 65% of the wordmark ink width.

The canvas starts with 4,200 particles on desktop, 2,160 on tablet and 1,440 on mobile. Sustained slow frames can halve the active count. The renderer caps device pixel ratio, repositions the same sample on resize, pauses in hidden tabs and releases its bitmap after the fade. Reduced motion uses the sequential letter reveal and a short door dissolve into the static portrait.

The displayed percentage combines the formation timeline with an asset-dependent ceiling. Manifest parsing and poster decoding raise that ceiling. Completion requires the fonts and validated opening imagery, including a renderable first frame in cinematic mode. The percentage advances monotonically and fast repeat visits use shorter formation timing. On failed preparation, the loader offers Retry and Continue to portfolio. Keyboard Skip intro also releases the scroll lock immediately.

`src/engine/introduction.ts` owns the state sequence from LOADING and PSR_FORMATION to DOORS_CLOSED, DOORS_OPENING, HOME_AVATAR and PORTFOLIO. To connect future Awakening footage, insert the AWAKENING state after the loader fades and before entering DOORS_CLOSED. Gate choreography keeps the existing panel rotation, direction, easing and duration. The existing stage selectors and cinematic rail remain in service.

Desktop and mobile captures and recordings are under [artifacts/loader](artifacts/loader/). Browser performance timings describe the local headless Chrome run and emulated viewports.

The Chrome viewport matrix covered 1920 × 1080, 1440 × 900, 1366 × 768, 768 × 1024 and 390 × 844. In the desktop and mobile capture runs, loading state to fully visible closed doors took about 6.3 and 6.1 seconds respectively. The avatar became ready at about 8.2 and 8.0 seconds. The frame-interval 95th percentile was about 7.2 ms on desktop and 7.1 ms on mobile. The 1920 × 1080 run took about 9.2 seconds to reach the avatar under concurrent test load. These measurements are from one machine and include a mobile viewport emulation.

Playwright's FFmpeg helper is used for WebM recording. Install it with `npx playwright install ffmpeg` when running the video capture tests with an existing Chrome installation. Retry reloads the page. If the original assets or required fonts remain unavailable, Continue to portfolio opens the static layout.

ESLint, strict TypeScript, the production build, nine unit tests and validation of both 260-frame sequences passed. All 22 production browser cases passed across the suite and a targeted rerun of the opening test after correcting its hidden-text assertion. The separate adaptive versus full-rate comparison passed with a 90-second budget for two complete introductions and both frame sweeps.
