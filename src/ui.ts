import { faceOptions } from './face'

const paths: Record<string, string> = {
  pen: '<path d="m14 5 5 5M4 20l4.5-1 11-11a2.8 2.8 0 0 0-4-4l-11 11L4 20Z"/>',
  eraser: '<path d="m7 10 7 7m-4 3h10M4 13l9-9a2 2 0 0 1 3 0l4 4a2 2 0 0 1 0 3l-9 9H8l-4-4a2 2 0 0 1 0-3Z"/>',
  fill: '<path d="m3 12 8-8 8 8-7 7a2 2 0 0 1-2 0l-7-7Zm0 0h16M8 3l6 6m6 7c-3 3-2 5 0 5s3-2 0-5Z"/>',
  picker: '<path d="m14 6 4-4 4 4-4 4m-6-6 8 8M4 20l1-5 9-9 4 4-9 9-5 1Z"/>',
  line: '<path d="M5 19 19 5"/><circle cx="5" cy="19" r="1"/><circle cx="19" cy="5" r="1"/>',
  rectangle: '<rect x="4" y="5" width="16" height="14" rx="1"/>',
  pan: '<path d="M12 2v20M2 12h20M9 5l3-3 3 3M9 19l3 3 3-3M5 9l-3 3 3 3m14-6 3 3-3 3"/>',
  undo: '<path d="m9 5-5 5 5 5m-5-5h10a5 5 0 0 1 0 10"/>',
  redo: '<path d="m15 5 5 5-5 5m5-5H10a5 5 0 0 0 0 10"/>',
  grid: '<rect x="4" y="4" width="16" height="16" rx="2"/><path d="M4 12h16M12 4v16"/>',
  mirror: '<path d="M12 3v3m0 3v6m0 3v3M8 6 3 17h5zm8 0 5 11h-5z"/>',
  download: '<path d="M12 3v12m-4-4 4 4 4-4M4 16v4h16v-4"/>',
  file: '<path d="M6 3h8l4 4v14H6zM14 3v5h4M9 12h6m-6 4h6"/>',
  play: '<path fill="currentColor" d="m8 5 11 7-11 7z"/>',
  pause: '<path d="M9 5v14m6-14v14"/>',
  plus: '<path d="M12 5v14m-7-7h14"/>',
  minus: '<path d="M5 12h14"/>',
  copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 4H6a2 2 0 0 0-2 2v10"/>',
  trash: '<path d="M3 6h18M9 6V3h6v3M6 6l1 14h10l1-14M10 10v6m4-6v6"/>',
}
export function icon(name: string) {
  return `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name]}</svg>`
}

export const drawingTools = [
  ['pen', 'ペン', 'Pen'], ['eraser', '消しゴム', 'Eraser'], ['fill', '塗りつぶし', 'Fill'],
  ['picker', 'スポイト', 'Eyedropper'], ['line', '直線', 'Line'], ['rectangle', '四角形', 'Rectangle'],
  ['pan', '移動', 'Pan'],
] as const
export type Tool = typeof drawingTools[number][0]

const title = (ja: string, en: string) => `<h2>${ja} <small>${en}</small></h2>`
const action = (id: string, symbol: string, ja: string, en: string, showLabel = false) =>
  `<button id="${id}" type="button" title="${ja} · ${en}" aria-label="${ja} · ${en}">${icon(symbol)}${showLabel ? `<span>${ja}</span>` : ''}</button>`

export const markup = `
  <header class="masthead">
    <div class="mast-inner">
      <div class="brand"><img class="brand-mark" src="${import.meta.env.BASE_URL}star-senbei.webp" alt="星煎餅"><div><h1>ドット絵工房</h1><p>Dot-e Koubou</p></div></div>
      <div class="header-actions">
        <span class="save-state" id="save-state" role="status"></span>
        <details class="files"><summary>${icon('file')}<span>プロジェクト</span></summary>
          <div class="menu"><button id="save-project">JSON 保存 <small>Save project</small></button><button id="load-project">JSON 読み込み <small>Open project</small></button></div>
        </details>
        <details class="files export"><summary>${icon('download')}<span>書き出し</span></summary>
          <div class="menu">
            <label for="export-scale">倍率 <small>Scale</small></label>
            <select id="export-scale" aria-label="倍率 · Scale"><option value="4">×4</option><option value="8" selected>×8</option><option value="16">×16</option></select>
            <button id="export-png">このフレーム <small>PNG</small></button>
            <button id="export-sheet">全フレーム <small>Sprite sheet PNG</small></button>
            <button id="export-gif">GIFで保存 <small>Animated GIF</small></button>
          </div>
        </details>
        <input id="project-file" type="file" accept=".json,application/json" hidden>
      </div>
    </div>
  </header>
  <main>
    <div class="workspace">
      <section class="editor panel" aria-labelledby="editor-title">
        <div class="editor-head">
          <h2 id="editor-title">キャンバス <small>Canvas</small></h2>
          <div class="editor-actions">
            <select id="size" aria-label="キャンバスサイズ · Canvas size">
              ${[16, 32, 48, 64].map(size => `<option value="${size}">${size} × ${size}</option>`).join('')}
            </select>
            <div class="history">${action('undo', 'undo', '元に戻す', 'Undo')}${action('redo', 'redo', 'やり直す', 'Redo')}</div>
          </div>
        </div>
        <div id="viewport" class="viewport">
          <div id="board" class="board checker">
            <canvas id="canvas" tabindex="0" aria-label="ドット絵キャンバス · Pixel art canvas" aria-describedby="canvas-keyboard-help"></canvas>
            <div id="pixel-grid" aria-hidden="true"></div>
            <canvas id="number-guide" aria-hidden="true" hidden></canvas>
            <div id="keyboard-cursor" aria-hidden="true"></div>
          </div>
        </div>
        <p id="canvas-keyboard-help" hidden>矢印キーでマスを移動し、スペースキーか Enter キーで選んだ道具を使えます。</p>
        <div class="editor-foot">
          <div class="zoom">
            ${action('zoom-out', 'minus', '縮小', 'Zoom out')}
            <input id="zoom" type="range" min="50" max="400" step="25" value="100" aria-label="倍率 · Zoom">
            ${action('zoom-in', 'plus', '拡大', 'Zoom in')}
            <output id="zoom-value" for="zoom">100%</output>
          </div>
          <div class="view-options">
            ${action('grid', 'grid', 'グリッド', 'Grid')}
            <label class="mirror">${icon('mirror')}
              <select id="mirror" aria-label="ミラー · Mirror">
                <option value="none">ミラーなし</option><option value="horizontal">左右</option><option value="vertical">上下</option><option value="quad">四方向</option>
              </select>
            </label>
          </div>
        </div>
        <section id="number-palette" class="number-palette" aria-label="ぬりえの番号と色" hidden>
          <label><input id="show-guide" type="checkbox" checked> 番号ガイドを表示</label>
          <div id="number-colors" class="number-colors"></div>
        </section>
      </section>
      <aside class="left panel">
        <section>
          ${title('道具', 'Tools')}
          <div class="tools">${drawingTools.map(([id, ja, en]) =>
            `<button data-tool="${id}" title="${ja} · ${en}" aria-label="${ja} · ${en}" aria-pressed="false">${icon(id)}<span>${ja}</span></button>`).join('')}
          </div>
        </section>
        <section class="palette-panel">
          ${title('色見本', 'Palette')}
          <select id="palette-choice" aria-label="パレットを選ぶ">
            <option value="classic">定番パレット</option>
            <option value="misaki">Misaki palette</option>
          </select>
          <div id="palette" class="palette"></div>
          <label class="custom"><input id="color" type="color" value="#ff788e" aria-label="カスタムカラー · Custom color"><span>カスタムカラー <small>Custom</small></span></label>
          <button id="random-palette" type="button">ランダムパレット</button>
          <div id="custom-palette" class="palette custom-palette" role="group" aria-label="カスタムパレット · Custom palette" hidden></div>
          <h3>最近の色 <small>Recent</small></h3>
          <div class="recent" id="recent"></div>
        </section>
      </aside>
      <aside class="right">
        <section class="panel frames-panel">
          ${title('アニメーション', 'Animation')}
          <div class="preview checker"><canvas id="preview" aria-label="アニメーションプレビュー · Animation preview"></canvas></div>
          <div class="playback">
            ${action('play', 'play', '再生', 'Play')}
            <label for="fps">FPS</label>
            <input id="fps" type="range" min="2" max="12" step="1" aria-label="再生速度 · Frames per second">
            <output id="fps-value" for="fps"></output>
          </div>
          <div id="frames" class="frames" aria-label="フレーム · Frames"></div>
          <div class="frame-actions">
            ${action('add-frame', 'plus', '追加', 'Add frame', true)}
            ${action('duplicate-frame', 'copy', '複製', 'Duplicate frame', true)}
            ${action('delete-frame', 'trash', '削除', 'Delete frame', true)}
          </div>
        </section>
        <section class="panel templates-panel">
          ${title('テンプレート', 'Templates')}
          <div id="templates" class="templates"></div>
        </section>
        <section class="panel assist-panel">
          <h2>はじめてのお手伝い</h2>
          <details>
            <summary>写真→ドット絵変換</summary>
            <div class="assist-fields">
              <label><input id="photo-dither" type="checkbox"> ディザリング</label>
              <label for="photo-file">写真を選んで変換</label>
              <input id="photo-file" type="file" accept="image/*">
            </div>
          </details>
          <details>
            <summary>顔メーカー</summary>
            <div class="assist-fields">
              <canvas id="face-preview" class="checker" aria-label="顔のプレビュー"></canvas>
              <div class="face-fields">
                ${Object.entries(faceOptions).map(([key, [label, ...options]]) =>
                  `<label>${label}<select data-face-part="${key}">${options.map((value, i) =>
                    `<option value="${i}">${value}</option>`).join('')}</select></label>`).join('')}
              </div>
              <div class="assist-actions"><button id="random-face" type="button">ランダム</button>
                <button id="apply-face" type="button">32 × 32で描く</button></div>
            </div>
          </details>
          <details>
            <summary>数字ぬりえモード</summary>
            <div class="assist-fields">
              <label>ぬりえの絵<select id="number-template"></select></label>
              <button id="start-numbers" type="button">ぬりえを始める</button>
            </div>
          </details>
        </section>
      </aside>
    </div>
    <section class="gallery panel">
      ${title('ギャラリー', 'Gallery')}
      <img class="workshop-hero" src="${import.meta.env.BASE_URL}workshop-hero.webp" width="1200" height="630" loading="lazy" alt="色とりどりの道具と、描きかけのおばけのドット絵が並ぶ工房">
      <div id="gallery" class="gallery-strip"></div>
    </section>
    <p id="notice" class="notice" role="status" hidden></p>
  </main>
`
