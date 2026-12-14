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
