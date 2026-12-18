# HalftoneReveal

Vendored from [React Bits by David Haz](https://github.com/DavidHDev/react-bits/tree/main/src/ts-default/Animations/HalftoneReveal), retrieved December 19, 2026. See LICENSE.md for the upstream MIT + Commons Clause terms. No additional runtime dependencies.

The original reveal mask, animation, and existing pattern modes are retained. Local integration changes:

- Update settings after React commits rather than writing refs during render.
- Limit device pixel ratio to 1.5.
- Keep the canvas hidden until the image renders, exposing the accessible wrapper's static image on initialization failure or WebGL context loss.
- End touch reveal on pointer release without preventing vertical scrolling.
- Add an ASCII pattern mode using a one-time monospace glyph atlas (`.:-=+*#%@`). The shader samples portrait luminance per 5 × 7.5 CSS pixel cell, selects progressively denser characters, and blends directly into the original photograph with the existing feathered reveal mask. It uses the same canvas, animation loop, and idle/visibility suspension; the atlas texture is released on cleanup.

The Identity wrapper uses a static portrait for reduced motion. Upstream handles resize, idle/visibility suspension, and resource cleanup.
