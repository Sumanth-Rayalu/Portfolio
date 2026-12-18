# HalftoneReveal

Vendored from [React Bits by David Haz](https://github.com/DavidHDev/react-bits/tree/main/src/ts-default/Animations/HalftoneReveal), retrieved December 19, 2026. See LICENSE.md for the upstream MIT + Commons Clause terms. No additional runtime dependencies.

The original shaders and animation are retained. Local integration changes:

- Update settings after React commits rather than writing refs during render.
- Limit device pixel ratio to 1.5.
- Keep the canvas hidden until the image renders, exposing the accessible wrapper's static image on initialization failure or WebGL context loss.
- End touch reveal on pointer release without preventing vertical scrolling.

The Identity wrapper uses a static portrait for reduced motion. Upstream handles resize, idle/visibility suspension, and resource cleanup.
