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

## Identity Waterfall

The pre-change checkpoint is `identity-waterfall-baseline-87f546e`. The Identity heading, biography, personal information, name, role, PSR lettering, attribution and replay control share one content-sized surface. The surface is #0b0b0d with a 14 px corner radius and a subtle border. It spans 85.5% of the desktop viewport and 83% on narrow screens. Its right gutter is 11% on desktop and 12% on narrow screens. At 1440 × 900 the surface starts at x=50 and y=297. At 390 × 844 it starts at x=20 and y=237. Content flows below the fold inside the same rectangle.

The supplied WebGL2 renderer lives in `src/components/effects/LaserFlow/`. A lint annotation is the only renderer file change. Its stylesheet and shaders match the supplied files. The entire surface is passed to `surfaceRef`, so the shader receives its actual bounds and corner radius. The effect viewport keeps space for the descending beam and spill. The canvas renders at up to 1× on desktop and 0.85× for coarse-pointer devices, subject to the renderer’s internal size cap.

The exact preset is Waterfall with #fc0e54, beam position 0.60, intensity 1.8, width 1.5, flare 1.5, spread 1.5, spill 1, fog 0.2, dust 2, streaks 1.05, dots 1.05, pulse 1.25, speed 1.45 and seed 7. The reveal radius is 390 px and its opacity is 0.75. Mouse interaction and the shader intro are enabled, and the theme is dark. The optional reveal image is unset because there is no approved texture.

The existing GSAP handoff maps the shared section’s top to the original rise curve. The section then continues in document flow and expands with its content. Chapter visibility and cinematic readiness gate the first renderer mount. Its own WebGL lifecycle suspends work when the canvas is offscreen or the tab is hidden. Reverse scrolling reuses the instance. The Arsenal handoff fades the effect, and reduced motion or WebGL2 failure leaves the static surface readable.

The visual reference uses a shorter surface with a larger right gutter and a reveal image. This implementation uses the portfolio’s full editorial content and leaves the optional reveal image unset. The right spill dissipates within the effect viewport. Capture files and local measurements are in [artifacts/identity](artifacts/identity/).

The local Chrome capture used an RTX 4050 through ANGLE. Median animation frame intervals were about 7 ms, with p95 of 7.2 ms at 1440 × 900 and 7.1 ms at an emulated 390 × 844. The measured boxes were 1231 × 1179 px and 324 × 1708 px respectively. The backing canvases were 1440 × 900 and 332 × 717. The visual checks included the original pointer lens responding to mouse movement and canvas removal when reduced motion was enabled.

Verified ESLint, strict TypeScript, production build, nine unit tests, asset validation and the full-rate versus adaptive cinematic comparison. The 25 Chrome production cases passed across the suite and two targeted loader reruns. The desktop loader assertion now checks the recorded phase order so a slow screenshot cannot miss the brief closed-door state. The tablet retry passed after a Playwright trace stream error. Responsive coverage included all five requested viewport sizes. WebGL2 fallback and reverse entry are covered by the dedicated Identity tests.

## Identity impact and Arsenal Stream refinement

The Identity surface begins 130vh below its chapter top, configurable through `--identity-surface-offset`. The first viewport shows the extended beam alone; the panel begins to enter in the second viewport and remains in normal flow until its complete content is revealed before Arsenal. The viewport-anchored beam origin and measured `surfaceRef` keep the impact aligned to the panel's upper edge. Its beam center moves slightly right to 0.60; all other approved LaserFlow parameters remain unchanged.

Arsenal's visible domain bar has been removed. The eight Stream coins remain the visible selectors, with the existing domain dialog and a visually hidden, keyboard-accessible set of eight controls. Domain names are shown only while a coin is hovered or its hidden control has keyboard focus.

Verification and matched-state before/after captures are recorded under `artifacts/refinement/`. A second-viewport Identity capture shows the panel's entry after the beam-only first viewport. The responsive regression uses the existing 1920 × 1080, 1440 × 900, 1366 × 768, 768 × 1024 and 390 × 844 viewport matrix.

## Identity LaserFlow lifecycle correction

The renderer's vertical-beam and fog arrival masks used `smoothstep` with descending edge values. GLSL leaves `smoothstep` undefined when its lower edge is not less than its upper edge, allowing driver-dependent output in the beam path. The sustained `uTime` clock also advanced only by rendered-frame deltas, so offscreen suspension froze the flow phase instead of preserving elapsed time. Intro activation and completion existed only inside the WebGL effect instance, so a renderer remount could replay it before a page refresh.

Both shader masks now use equivalent, defined ascending-edge fades. Application memory records the intro's activation timestamp and completion state; the intro clock derives progress from that timestamp, clamps at completion, and reports completion once. A renderer remount therefore resumes the same intro, while a refresh naturally resets the in-memory state. The independent sustained clock uses the monotonic animation timeline, so it catches up after offscreen rendering is resumed. Identity relies on its existing IntersectionObserver and tab-visibility checks to suspend GPU draws, without pausing the sustained clock. Disposal cancels the sole draw loop and releases WebGL resources without an untracked shader-link polling loop.

The five-minute Chromium regression samples live shader uniforms and rendered pixels at the vertical beam, impact/spread, and waterfall, captures the sustained path, checks offscreen return and reverse scrolling without replay, and verifies a full refresh starts the introduction again. Captures are written under `artifacts/refinement/`.

The five-minute Chrome run passed. Each minute it confirmed increasing `uTime`, a settled intro bloom, and nonzero red output across the beam, impact/spread and waterfall. At 60 seconds it forced a renderer remount and confirmed both intro completion and sustained time were retained; at 120 seconds it suspended offscreen drawing, returned to Identity and confirmed elapsed time continuity. A full reload then restarted the introduction. The visually reviewed full-section captures at startup and five minutes show the complete beam impact and right-edge cascade.

The remaining 32 production Chrome browser regressions also passed, including all five responsive viewports, reverse entry, reduced motion, WebGL2 fallback and Arsenal interactions. Production build/TypeScript checking, ESLint and all nine unit tests passed.

## Aether cinematic intro

The marble-palace source is integrated as 312 scroll-controlled frames in each responsive WebP variant. Desktop uses 1920 x 1080 at quality 86, and mobile uses 1280 x 720 at quality 81. The Aether frames, posters and manifest total 61.2 MB. The browser uses the existing bounded frame cache and preloads the destination frame before changing themes. Obsidian footage and door geometry remain intact.

The saved theme sets the initial background, loader palette, door materials and Arrival sequence. A circular veil uses the destination background color before revealing the new theme. One theme switch within Arrival can replay the doors per page load. Later switches use the matching frame at the same normalized progress. Switching in the exhibition preserves scroll and component state.

Verified all manifest paths, TypeScript, the production build, nine unit tests, four theme-specific Chrome checks and 17 existing loader and Obsidian browser checks. Lint passed for the intro changes. Repository-wide lint still reports existing issues in StarBorder, GlobalGlowCursor and Connection. Review captures are under artifacts/cinematic-themes/.
