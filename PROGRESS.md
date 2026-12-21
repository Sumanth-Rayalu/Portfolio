# PSR-ARISE-V2 Development Status

## Completed

- **Arrival:** PSR particle loader, scroll-controlled cinematic image sequences, opening doors, keyboard skip, and responsive/reduced-motion handling.
- **Appearance:** Production is permanently Obsidian dark. The theme toggle, switching, persistence and Aether runtime assets were removed. The full dual-theme version is recoverable from the local-only `local/full-theme-backup` branch.
- **Identity:** Responsive profile and biography surface, the original black-suit ASCII portrait, portrait reveal effect, and global cursor exclusion around the portrait.
- **LaserFlow:** The surface starts 100vh below the Identity chapter top, and its measured bounds drive the beam impact location. The 35%-slower descent starts when the laser region enters view, runs once per page lifecycle, and remains complete after the introduction. Sustained movement has an independent clock and continues after scrolling pauses; GPU drawing can suspend while offscreen.
- **Arsenal:** Eight glass coins flow continuously when visible. Hover, selection, domain details, return-to-stream behavior, and visually hidden keyboard controls are implemented; there is no visible domain navigation bar.
- **Creations:** Scroll progress moves a 3D project spine through the project entries. Glass tiles support selection and detail views, keyboard operation, and available repository/live links.
- **Connection:** GitHub and LinkedIn links.
- **Shared effects:** A crimson global glow cursor and a visibility-aware ambient particle field.
- **Assets:** Obsidian desktop/mobile cinematic frames, posters, local fonts, the dark portrait, and the AIVCS project image are included. `npm run assets:validate` checks both 260-frame variants and their posters.

- **IGRIS interface:** Original React Bits OGL renderer, electric crimson rim, GPU particle stirring, opaque circular interior, persistent canvas, reversible circular fullscreen transition, Escape/outside closing and scroll restoration. AI, voice and text interfaces remain future work.

## Partially completed

- The Creations section contains ten project records, but only AIVCS has a supplied project screenshot. Other tiles use generated project-name artwork.
- Project maturity varies and is stated in the portfolio data: AIVCS is marked developed and deployed, with AI-assisted capabilities experimental; IGRIS is in development; NOL Labs is described as experimental. Not every other entry has a live link, repository, or separately verified completion status.
- The site has five sections in the current `App`: Arrival, Identity, Arsenal, Creations, and Connection. Older progress notes described Journey and Milestones, but those sections are not present in the current application.

## Pending

- No implementation is currently present for Journey or Milestones.
- Additional project-specific imagery and verified project links/statuses can be added as they become available.
- Re-run the remaining or failed Playwright cases before treating the full browser suite as green.

## Known issues

- Repository lint now passes. StarBorder settings synchronize in an effect to satisfy the existing ref rule; its appearance and animation settings are preserved.
- The production build succeeds but Vite warns that the main JavaScript chunk exceeds 500 kB minified. Code-splitting could reduce the initial download.
- The original source video is not included; it is not required at runtime because the generated frame sequences and posters are included. Recreating those assets requires a local source video and FFmpeg/FFprobe.
- The current Playwright run was stopped at the user's request after 39 of 43 cases had run: 33 passed, six failed, and four were not run. Failures included timeout/assertion errors in the Arsenal keyboard, theme replay, GlowCursor, Identity viewport/laser sampling, and cold-start performance cases.

## LaserFlow root cause and lifecycle

The vertical-beam and fog arrival masks used GLSL `smoothstep` with descending edge values. GLSL does not define the result when the lower edge is greater than the upper edge, producing driver-dependent beam output. Separately, the sustained clock advanced only while frames were rendered, and effect-instance-local intro state could be lost on a renderer remount.

The shader masks now use defined ascending-edge fades. Application-level in-memory timestamps preserve intro progress for the page lifecycle, while an independent monotonic clock drives sustained energy flow. Offscreen or hidden-tab rendering can suspend without changing the saved intro state; a full page refresh naturally resets it. The five-minute browser regression for this lifecycle passed in the previous checkpoint.

## Current validation

- `npm run build`: passed TypeScript checking and production build; Vite reported the chunk-size warning above.
- `npm test`: 9 tests passed.
- `npm run assets:validate`: passed for both 260-frame variants and all four posters.
- `npm ls --depth=0`: all declared top-level dependencies are installed.
- `npm run lint`: passed.
- Dark production/IGRIS browser regression: passed, including saved Aether preference, light OS preference, persistent canvas, centering, close methods and scroll restoration. Theme-switch tests were replaced because production no longer has a theme switch.
- Current targeted browser run: 5/5 passed (dark production/IGRIS and all four Identity portrait regressions). The complete older suite was not rerun; its historical results above remain documented.
