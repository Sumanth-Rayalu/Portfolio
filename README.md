# PSR-ARISE-V2

An interactive portfolio for **Pula Sumanth Rayalu**, an AI and software developer. The experience combines a Gothic, cinematic and futuristic visual language with scroll-driven storytelling, WebGL scenes and editorial project content.

- GitHub: [Sumanth-Rayalu](https://github.com/Sumanth-Rayalu)
- LinkedIn: [Pula Sumanth Rayalu](https://www.linkedin.com/in/pula-sumanth-rayalu/)

## Current experience

The site currently has five sections:

1. **The Arrival** - a PSR particle-loading sequence, cinematic frame animation, and CSS door-opening transition. The dark cinematic has separate desktop and mobile image sequences.
2. **The Identity** - profile and biography content, a black-suit portrait with an interactive ASCII reveal, and the measured WebGL LaserFlow effect. The laser introduction runs once per page load; its energy flow continues while the effect is active.
3. **The Arsenal** - eight interactive optical-glass coins in a continuous stream. Hovering reveals a domain name; selecting a coin opens its technology list. Keyboard-accessible controls are available without a visible domain bar.
4. **The Creations** - a scroll-driven 3D project spine with interactive glass project tiles, project details, technology lists, and available repository or live-demo links.
5. **The Connection** - links to GitHub and LinkedIn.

Production uses the permanent Obsidian dark appearance, independent of system preferences or saved theme choices. A global crimson glow cursor and ambient particles complement the scenes. IGRIS uses the original React Bits OGL orb with GPU particle interaction, a solid black interior, and a reversible fullscreen circular transition. Its canvas stays mounted during transitions and scroll position is restored on close. Responsive layouts, reduced-motion handling, keyboard interactions, and static or CSS fallbacks are included where implemented.

The complete dual-theme version is preserved only on the local `local/full-theme-backup` branch. Production contains no Aether cinematic or portrait assets. That backup branch must not be pushed.

The portfolio data is in [`src/config/portfolio.ts`](src/config/portfolio.ts). Project descriptions reflect their stated status: for example, AIVCS is marked developed and deployed while its AI-assisted capabilities remain experimental, and IGRIS is marked in development. The Creations scene currently has a captured AIVCS image; other tiles use generated project-name artwork.

## Technology

- React 19 and TypeScript
- Vite
- Three.js and React Three Fiber for the glass and project scenes
- OGL and the original React Bits CrystalizedBall component for IGRIS
- WebGL2 shaders for LaserFlow and the portrait halftone reveal
- GSAP, ScrollTrigger, and Lenis for cinematic and scroll behavior
- Canvas 2D for the PSR loading effect and generated project artwork
- Locally bundled Space Grotesk, Inter, and IBM Plex Mono fonts
- Vitest and Playwright for automated tests

## Requirements

- Node.js 22.12 or later
- npm

Install dependencies and start the development server:

```sh
npm ci
npm run dev
```

Vite prints the local development URL. To create and preview a production build:

```sh
npm run build
npm run preview
```

The production output is written to `dist/`; deploy its contents from the web root.

## Checks

```sh
npm run lint
npm test
npm run assets:validate
npm run build
npx playwright install chromium
npm run test:e2e
```

The Playwright configuration runs against a production preview. The asset validator checks both 260-frame cinematic variants, their dimensions and timing, and the four posters. Regenerating cinematic frames is optional and requires the source video plus FFmpeg/FFprobe; the generated runtime assets are already included.

## Development status

The five sections described above are implemented. The current application does not include the Journey or Milestones sections described in earlier project notes. Several project entries also describe work that is still in development or experimental; see [`PROGRESS.md`](PROGRESS.md) for the verified status and known issues.

The production TypeScript check/build, unit tests, asset validation, and browser suite should be run before release. Current audit results and any outstanding warnings are recorded in [`PROGRESS.md`](PROGRESS.md).
