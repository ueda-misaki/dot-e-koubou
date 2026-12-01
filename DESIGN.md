# ドット絵工房 — Dot-e Koubou (Pixel Art Studio)

A friendly pixel-art editor that runs in the browser and exports real PNGs.
GitHub Pages, mobile-first, usable with a finger.

## Core
- Canvas sizes: 16×16, 32×32, 48×48, 64×64 (switching asks before discarding,
  or scales the artwork — pick ask-first, simpler and safer).
- Tools: pen, eraser, fill (flood fill), eyedropper, line, rectangle,
  move/pan for large canvases. Undo/redo (at least 30 steps).
- Colour: curated 32-colour palette (nice game-ish palette) + custom colour
  picker + recently-used colours. Transparent background support (checkerboard).
- Zoom (pinch not required; +/- buttons + slider), grid toggle, 
  onion-less simple: mirror modes (none / horizontal / vertical / quad) —
  mirror drawing is the delightful feature, make it solid.
- Animation-lite: 4 frames, play preview (2–12 fps), each frame editable,
  duplicate/delete frame. Export: single PNG (current frame, scaled ×4/×8/×16
  selectable, transparency preserved) and animated GIF? — GIF encoding without
  a library is heavy; instead export a sprite-sheet PNG of all frames.
  (If a tiny well-known gif encoder can be vendored offline, GIF is a bonus,
  not required. No CDN at runtime.)
- Save/load projects in localStorage (auto-save current project), plus
  export/import project as JSON file.
- Starter templates: heart, star, cat face, senbei (round cracker), rocket —
  small hand-coded pixel maps that load into the canvas.
- Gallery strip: 3 built-in example artworks rendered from pixel maps.
- Japanese UI + small English subtitles, cute workshop aesthetic, dark UI
  so colours pop.

## Tech (common)
- Vite + vanilla TypeScript, build to `docs/`, relative paths only,
  boot-error overlay, no runtime network calls (no CDN), 390px responsive,
  README (usage + export notes).
- Codex: do NOT commit or push. `npm run build` until clean.
- Optional: ONE imagegen hero image (pixel-art workshop illustration);
  on failure report exact error and continue.

## Acceptance
- [ ] Build passes; draw/erase/fill/eyedropper/line/rect all work by touch+mouse
- [ ] Undo/redo, mirror modes, zoom, grid toggle work
- [ ] 4-frame editing + preview plays; PNG and sprite-sheet export download
- [ ] Templates load correctly; auto-save restores after reload
