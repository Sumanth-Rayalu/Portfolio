# PSR-ARISE-V2

An interactive portfolio for **Pula Sumanth Rayalu**, an AI and software developer. The experience combines a Gothic, cinematic and futuristic visual language with scroll-driven storytelling, WebGL scenes and editorial project content.

- GitHub: [Sumanth-Rayalu](https://github.com/Sumanth-Rayalu)
- LinkedIn: [Pula Sumanth Rayalu](https://www.linkedin.com/in/pula-sumanth-rayalu/)

## Current experience

The site currently has five sections:

1. **The Arrival** - a PSR particle-loading sequence, cinematic frame animation, and CSS door-opening transition. Obsidian and Aether have separate responsive image sequences.
2. **The Identity** - profile and biography content, a theme-aware portrait with a halftone reveal, and the measured WebGL LaserFlow effect. The laser introduction runs once per page load; its energy flow continues while the effect is active.
3. **The Arsenal** - eight interactive optical-glass coins in a continuous stream. Hovering reveals a domain name; selecting a coin opens its technology list. Keyboard-accessible controls are available without a visible domain bar.
4. **The Creations** - a scroll-driven 3D project spine with interactive glass project tiles, project details, technology lists, and available repository or live-demo links.
5. **The Connection** - links to GitHub and LinkedIn.

The global theme toggle supports **Obsidian** (dark) and **Aether** (light). First-time visitors start in Obsidian; a manually selected theme is saved in `localStorage`. A global glow cursor and an ambient particle field complement the chapter scenes. Responsive layouts, reduced-motion handling, keyboard interactions, and static or CSS fallbacks are included where implemented.

The portfolio data is in [`src/config/portfolio.ts`](src/config/portfolio.ts). Project descriptions reflect their stated status: for example, AIVCS is marked developed and deployed while its AI-assisted capabilities remain experimental, and IGRIS is marked in development. The Creations scene currently has a captured AIVCS image; other tiles use generated project-name artwork.

## Technology

- React 19 and TypeScript
- Vite
- Three.js and React Three Fiber for the glass and project scenes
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
