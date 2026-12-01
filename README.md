# ドット絵工房 · Dot-e Koubou

スマートフォンやマウスで使える、ブラウザー内のドット絵エディター。

## Run locally

```sh
npm ci
npm run dev
npm run build
```

Vite writes the static build to `docs/` with relative asset paths. Serve that directory over HTTP, use `npm run preview`, or select `/docs` as the source folder when configuring GitHub Pages. Once the assets load, the editor uses no external services or runtime network calls.

## 使い方 · Quick start

- The first session opens a 32×32 sample. Select a template to replace the current frame, or choose a different canvas size and confirm to start with a blank frame. Undo can restore the project after a size change.
- Tap or drag with the pen and eraser. Tap a region to flood-fill it, or tap a painted pixel to sample its color. Drag to draw a line or an outlined rectangle. Each completed stroke counts as one history step. Undo and redo support up to 64 edits, with Ctrl/Cmd+Z, Ctrl/Cmd+Shift+Z, and Ctrl/Cmd+Y shortcuts.
- 左右 mirrors left/right, 上下 mirrors top/bottom, and 四方向 mirrors both. Use the slider or plus/minus to zoom, then use 移動 to pan. The grid and checkerboard are editor guides.
- Add, duplicate, or delete frames in アニメーション. Select a numbered frame to edit it. Playback loops in the preview at 2–12 fps while the editor stays on the selected frame.
- The project autosaves in localStorage for the current browser and site. Use プロジェクト for JSON backups and to reopen them in another browser. History is available during the current session.

## 書き出し · Export

Open 書き出し and choose ×4, ×8, or ×16. このフレーム downloads the selected frame as a PNG. 全フレーム downloads a horizontal sprite sheet in frame order. GIFで保存 downloads all frames in a looping GIF at the current FPS. All exports preserve transparency and scale whole pixels. GIF export preserves up to 255 opaque colors per frame exactly and approximates colors when a frame exceeds that limit.

## v1.1

- Added animated GIF export with a self-contained GIF89a encoder.
- Added Frog, Mushroom House, and Game Controller for a total of eight starter templates.
- ランダムパレット fills eight custom swatches with an HSL-based color scheme for the current session. The 32 curated swatches remain available.
- Added the workshop hero and relative Open Graph image. The original is in `asset-originals/`, and the web copy is in `public/`.
