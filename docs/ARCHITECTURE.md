# Architecture

The application is a static Vite build. No application server or account is required.

- `src/scene/` builds the Three.js tree, ornaments, ribbons, background, photo cards, and typography. A Canvas fallback keeps a simplified scene available without WebGL.
- `src/lib/artwork.ts` draws the bundled sample landscapes.
- `src/lib/model.ts` defines palettes, settings, and validation. `src/lib/customization.ts` defines side designs, photo assignment, and greeting templates.
- `src/scene/custom-scene.ts` creates tree variants, toppers, and side ornaments. `src/ui/custom-panels.ts` renders the customization controls.
- `src/lib/storage.ts` stores settings in localStorage and resized photos in IndexedDB.
- `src/lib/video.ts` renders a deterministic timeline with Mediabunny and WebCodecs. MediaRecorder is the real-time fallback when the requested codec is supported.
- `src/main.ts` connects the studio controls to the scene. `src/ui/` contains icons and translations.

Video frames are rendered to a separate canvas. Export pauses the live preview until encoding finishes or is cancelled. Video codec availability and performance depend on the browser and hardware.
