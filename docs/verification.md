# OBSIDIAN delivery and verification

This report records the original opening delivery. The fullscreen redesign captures are in `artifacts/fullscreen/`.

The local project includes the foundation and asset pipeline, canvas and scroll engine, loading and awakening scenes, HTML identity reveal and reading hold, chapter overlap, responsive and accessible fallbacks, performance instrumentation, tests, and documentation. These cover checkpoints CP01–CP12.

## Footage and payload

The unchanged H.264 input contains 312 frames at constant 24 fps. The file is 5,531,028 bytes and the video stream runs 13.000 seconds at 1920 × 1080. The complete source measurements, colour metadata, and hand-reviewed timeline landmarks are in the [asset inspection report](asset-inspection.md).

| Sequence | Frames | Encoded size | Mean frame | Largest frame |
| --- | ---: | ---: | ---: | ---: |
| Desktop, 1920 × 1080 | 260 | 13,429,268 B | 51,651 B | 72,370 B |
| Mobile, 1280 × 720 | 260 | 6,363,160 B | 24,474 B | 36,556 B |
| Full-rate desktop comparison | 312 | 16,421,762 B | 52,634 B | 72,674 B |

Critical endpoint image files total 195,676 bytes for desktop or 96,950 bytes for mobile, counting the opening poster and first frame separately and including the low-priority final poster. Network measurements below also include the frames queued ahead of the first scroll.

## Browser and asset checks

- TypeScript strict checks, Vite production build, ESLint, and asset validation passed.
- Nine Vitest tests passed. They check manifest parsing, timestamp interpolation and lookup, the introduction and overlap timing, decoded-memory accounting, and the directional priority order.
- The Chrome production suite passed seven tests. It exercised the loading and awakening sequence, both directions of scrolling, the stationary final portrait, chapter overlap and reversal, responsive layouts, keyboard skip, reduced motion, failed assets and unavailable Canvas 2D.
- The Chrome comparison test used identical scroll positions and rendered the same source timestamp at all six sampled checkpoints, including arm lowering, orbit, frontal reveal, portrait approach, reading hold, and reverse scroll. Across 701 additional timeline positions, 575 selected the same frame and the largest difference was one source frame, or 41.667 ms. The adaptive desktop sequence was 18.2% smaller at the same quality setting. Its maximum interval between retained source frames was 83.334 ms.
- A manual walkthrough in installed Chrome verified the awakening, scroll, skip, chapter handoff, and return to the identity on reverse scroll. Mobile checks used Chrome emulation, including portrait, rotation, and a compact viewport.

Playable development instructions and the final scroll-to-time mapping are in the [README](../README.md#scroll-timeline). Production output is in `dist/`. The original MP4, full-rate comparison frames, and test artifacts live outside that build.

## Measured performance

These observations come from a local production preview in headless Chrome 159 on Windows with an Intel Core i7-13650HX, a 1440 × 900 viewport, and a 4.5-second scripted forward scroll.

| Metric | Observation |
| --- | ---: |
| Startup image transfers | 14 requests, 841,738 B including eager frame prefetch |
| Last startup image response | 230 ms after navigation |
| Opening interactive state, including the doors | 2.52 s after navigation |
| Canvas updates during the scroll pass | 242 |
| Canvas draw submission time | 0.1 ms p95, 0.8 ms maximum |
| Browser animation callback interval | 6.9 ms median, 7.1 ms p95, one interval above 24 ms |
| Long tasks observed during the scroll pass | 0 |
| Peak decoded desktop frame cache | 126.6 MiB |
| Completed image resource entries through the pass | 243 |

Canvas timing measures the JavaScript draw submission and excludes compositor time. These measurements characterize the local browser and machine.

## Visual records

- [Visual checkpoint contact sheet](../artifacts/visual-checkpoints.png) and [individual captures](../artifacts/screenshots/).
- [Adaptive and full-rate side-by-side comparison](../artifacts/comparison-checkpoints.png) and [raw comparison results](../artifacts/sequence-comparison.json).
- [Source footage contact sheet](../artifacts/video/contact-sheet.webp) and [raw continuous-scroll measurements](../artifacts/continuous-scroll-metrics.json).

## Implementation decisions and extension points

The CSS doors are provisional artwork. The desktop composition puts text on either side of the face, and portrait layouts use a centered crop and readable text under the image. Short, wide viewports letterbox when crop would cut too far into the portrait. The intro uses the user’s supplied copy. Departure keeps the final frame and uses the chapter overlap. The source contains a visible mark in the lower-right corner that remains where the viewport includes it.

Future work can replace the doors with dedicated artwork, add new footage for a genuine pullback, and add the complete next chapter or themes through the existing section, token, and asset boundaries.
