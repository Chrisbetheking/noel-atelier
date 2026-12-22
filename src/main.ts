import './style.css';
import { makeArtwork, sampleNames } from './lib/artwork';
import { applyPalette, defaultSettings, palettes, type Aspect, type CameraMotion, type Locale, type PhotoRecord, type SceneSettings } from './lib/model';
import { aspectSize } from './lib/math';
import { deletePhoto, loadSettings, preparePhoto, readPhotos, saveSettings, writePhoto } from './lib/storage';
import { downloadBlob, exportVideo, type ExportOptions } from './lib/video';
import { exportMotionImage, type ImageExport } from './lib/motion-export';
import { TreeScene } from './scene/tree';
import { icon, mark } from './ui/icons';
import { translator, type MessageKey } from './ui/i18n';
import { treePanel, decorPanel, copyPanel } from './ui/custom-panels';
import { customLabel } from './ui/custom-labels';
import { copyPresets, facePhotos, type Face, type TreeType, type Topper, type Layout, type Ornament, type Tone } from './lib/customization';

type Tab = 'style' | 'tree' | 'decor' | 'photos' | 'copy';
type View = 'fit' | Aspect;
type Modal = 'guide' | 'export' | 'photo' | 'reset' | 'delete';
const app = document.querySelector<HTMLDivElement>('#app')!;
let settings: SceneSettings = loadSettings();
let t = translator(settings.locale);
let tab: Tab = 'style';
let editFace: Face = 'front';
let view: View = 'fit';
let clean = false;
let playing = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
let time = 4.2;
let dirty = true;
let exporting = false;
let exportController: AbortController | null = null;
let exportKind: 'video' | ImageExport = 'video';
let modal: Modal | null = null;
let result: Blob | null = null;
let resultName = '';
let activePhoto = '';
let pendingDelete = '';
let toastTimer = 0;
const options: ExportOptions = { aspect: 'portrait', resolution: 1080, fps: 30, duration: 8, format: 'mp4' };

const scene = new TreeScene();
const photos: PhotoRecord[] = sampleNames.map((name, index) => ({
  id: `sample-${index}`, name: name.zh, url: makeArtwork(index).toDataURL('image/webp', .86), sample: true,
}));
const objectUrls = new Map<string, string>();
const escapeHtml = (value: string) => value.replace(/[&<>"']/g, char => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
}[char]!));
const photoName = (photo: PhotoRecord) => photo.sample
  ? sampleNames[Number(photo.id.split('-')[1])]?.[settings.locale] ?? photo.name : photo.name;
const selectedPhotos = () => settings.photoIds.map(id => photos.find(photo => photo.id === id)).filter((p): p is PhotoRecord => !!p);

function persist(): void {
  saveSettings(settings);
  dirty = true;
}
function toast(message: string): void {
  const element = document.querySelector<HTMLElement>('#toast');
  if (!element) return;
  element.textContent = message;
  element.classList.add('visible');
  clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => element.classList.remove('visible'), 3600);
}
async function syncPhotos(): Promise<void> {
  await scene.setPhotos(selectedPhotos(), settings.faces);
  dirty = true;
}
function tButton(key: MessageKey, action: string, symbol: Parameters<typeof icon>[0], className = 'icon-button'): string {
  return `<button class="${className}" type="button" data-action="${action}" title="${t(key)}" aria-label="${t(key)}">${icon(symbol)}</button>`;
}

function shell(): void {
  t = translator(settings.locale);
  document.documentElement.lang = settings.locale === 'zh' ? 'zh-CN' : 'en';
  app.innerHTML = `
    <header class="masthead">
      <div class="brand" aria-label="Noël Atelier">
        <span class="brand-mark">${mark()}</span>
        <span class="brand-name">Noël <em>Atelier</em></span>
        <span class="brand-divider"></span>
        <span class="brand-sub">${t('studio')}</span>
      </div>
      <nav class="navigation" aria-label="${t('workspace')}">
        <span class="nav-active">${t('workspace')}</span>
        <button class="nav-link" data-action="guide" type="button">${icon('help', 16)}${t('guide')}</button>
      </nav>
      <div class="header-actions">
        ${tButton('guide', 'guide', 'help', 'icon-button mobile-guide')}
        <button class="language-button" data-action="language" type="button" aria-label="${t('language')}">${icon('globe', 17)}<span>${settings.locale === 'zh' ? 'EN' : '中文'}</span></button>
        <button class="primary-button" data-action="export" type="button">${icon('download', 18)}<span>${t('export')}</span></button>
      </div>
    </header>
    <main class="studio-layout">
      <section class="viewer" id="viewer" aria-label="${t('preview')}">
        <div class="viewer-head">
          <div class="viewer-heading"><span class="live-indicator"></span><strong>${t('preview')}</strong><span class="render-badge">3D</span></div>
          <div class="viewer-actions">
            <select id="view-aspect" aria-label="${t('aspect')}">
              ${(['fit', 'landscape', 'portrait', 'square'] as View[]).map(value => `<option value="${value}" ${view === value ? 'selected' : ''}>${t(value)}</option>`).join('')}
            </select>
            ${tButton('resetCamera', 'camera', 'rotate')}
            ${tButton('expand', 'clean', 'expand')}
          </div>
        </div>
        <div class="viewport" id="viewport">
          <canvas id="scene-canvas" aria-label="${t('preview')}"></canvas>
          <button class="clean-exit" data-action="clean" type="button">${icon('shrink', 16)}${t('shrink')}</button>
        </div>
        <div class="transport">
          <div class="transport-controls">
            ${tButton('replay', 'replay', 'replay')}
            <button class="play-button" data-action="play" type="button" aria-label="${t(playing ? 'pause' : 'play')}" title="${t(playing ? 'pause' : 'play')}">${icon(playing ? 'pause' : 'play', 17)}</button>
          </div>
          <input class="timeline" id="timeline" type="range" min="0" max="12" step=".01" value="${time}" aria-label="${t('timeline')}" />
          <span class="time-label" id="time-label"></span>
          <span class="interaction-hint">${icon('rotate', 15)}${t('dragHint')}</span>
        </div>
      </section>
      <aside class="inspector">
        <div class="inspector-heading"><h1>${t('settings')}</h1>${tButton('reset', 'reset', 'replay')}</div>
        <div class="tabs" role="tablist">
          ${(['style', 'tree', 'decor', 'photos', 'copy'] as Tab[]).map((key, i) => `<button role="tab" aria-selected="${tab === key}" class="tab ${tab === key ? 'active' : ''}" data-tab="${key}" type="button">${icon((['palette', 'tree', 'star', 'image', 'text'] as const)[i], 16)}${key === 'tree' || key === 'decor' ? customLabel(settings.locale, key) : t(key)}</button>`).join('')}
        </div>
        <div class="panel-content" id="panel-content" role="tabpanel"></div>
      </aside>
    </main>
    <input id="file-input" type="file" accept="image/jpeg,image/png,image/webp,image/avif" multiple hidden />
    <dialog id="dialog" class="dialog" aria-labelledby="dialog-title"></dialog>
    <div id="toast" class="toast" role="status" aria-live="polite"></div>`;
  renderPanel();
  bindCanvas();
  const dialog = document.querySelector<HTMLDialogElement>('#dialog')!;
  dialog.addEventListener('cancel', event => {
    if (exportController) { event.preventDefault(); exportController.abort(); }
    else modal = null;
  });
  dialog.addEventListener('click', event => {
    if (event.target === dialog && !exportController) closeModal();
  });
  if (!scene.accelerated) toast(t('noWebgl'));
}

function paletteTile(id: string, light: string, ribbon: string, atmosphere: string, label: string): string {
  const active = settings.paletteId === id;
  const dots = Array.from({ length: 21 }, (_, i) => {
    const row = Math.floor(i / 6), col = i % 6;
    const x = 34 + (col - 2.5) * (2 + row * 2.4);
    return `<circle cx="${x}" cy="${10 + row * 6}" r=".9" fill="${light}" opacity=".9"/>`;
  }).join('');
  return `<button type="button" class="palette-tile ${active ? 'selected' : ''}" data-palette="${id}" aria-pressed="${active}">
    <span class="palette-visual" style="--tile-bg:${atmosphere};--tile-light:${light};--tile-ribbon:${ribbon}">
      <svg viewBox="0 0 68 36" aria-hidden="true">${dots}<path d="M34 5 32.5 8 34 9.5 35.5 8Z" fill="${light}"/><path d="M30 18q10 2 5 5t-12 4" fill="none" stroke="${ribbon}" stroke-width="1.2"/></svg>
      ${active ? `<span class="tile-check">${icon('check', 11)}</span>` : ''}
    </span><span class="palette-name">${escapeHtml(label)}</span>
  </button>`;
}
function section(title: string, body: string, extra = ''): string {
  return `<section class="setting-section"><div class="section-heading"><h2>${title}</h2>${extra}</div>${body}</section>`;
}
function slider(key: 'density' | 'ribbonWidth' | 'speed'): string {
  return `<label class="slider-row"><span>${t(key)}</span><output id="value-${key}">${settings[key]}</output>
    <input type="range" min="0" max="100" value="${settings[key]}" data-setting="${key}" /></label>`;
}
function renderPanel(): void {
  const panel = document.querySelector<HTMLElement>('#panel-content');
  if (!panel) return;
  const focused = document.activeElement instanceof HTMLButtonElement && panel.contains(document.activeElement)
    ? [...document.activeElement.attributes].filter(attribute => attribute.name.startsWith('data-')).map(attribute => [attribute.name, attribute.value])
    : [];
  document.querySelectorAll<HTMLButtonElement>('[data-tab]').forEach(button => {
    const active = button.dataset.tab === tab;
    button.classList.toggle('active', active); button.setAttribute('aria-selected', String(active));
  });
  if (tab === 'style') {
    const tiles = palettes.map(p => paletteTile(p.id, p.light, p.ribbon, p.atmosphere, p.name[settings.locale])).join('');
    const colors = (['light', 'ribbon', 'atmosphere'] as const).map(key => `
      <label class="color-field"><span class="color-swatch" style="--swatch:${settings[key]}">
        <input type="color" value="${settings[key]}" data-color="${key}" aria-label="${t(key)}" /></span>
        <span>${t(key)}</span><small id="hex-${key}">${settings[key].toUpperCase()}</small>
      </label>`).join('');
    panel.innerHTML =
      section(t('palettes'), `<div class="palette-grid">${tiles}</div>`) +
      section(t('custom'), `<div class="color-grid">${colors}</div>`) +
      section(t('decoration'), `<div class="segmented">
        ${(['mixed', 'photos', 'ornaments'] as const).map(mode => `<button type="button" data-mode="${mode}" class="${settings.mode === mode ? 'selected' : ''}" aria-pressed="${settings.mode === mode}">${t(mode === 'photos' ? 'photoMode' : mode)}</button>`).join('')}
      </div>`) +
      section(t('motion'), `<div class="sliders">${slider('density')}${slider('ribbonWidth')}${slider('speed')}</div>
        <div class="field-label camera-setting">${t('cameraMotion')}<div class="segmented">
          ${(['drift', 'turntable', 'still'] as CameraMotion[]).map(value => `<button type="button" data-camera-motion="${value}" class="${settings.cameraMotion === value ? 'selected' : ''}" aria-pressed="${settings.cameraMotion === value}">${t(value)}</button>`).join('')}
        </div></div>`);
  } else if (tab === 'tree') {
    panel.innerHTML = treePanel(settings);
  } else if (tab === 'decor') {
    panel.innerHTML = decorPanel(settings, editFace, selectedPhotos().map(photo => ({ ...photo, name: photoName(photo) })));
  } else if (tab === 'photos') {
    panel.innerHTML = `
      <button class="dropzone" data-action="upload" type="button">
        <span class="upload-icon">${icon('upload', 20)}</span><strong>${t('addPhotos')}</strong><span>${t('dropHint')}</span><small>${t('photoLimits')}</small>
      </button>
      ${section(t('library'), `<div class="photo-grid">${photos.map(photo => {
        const selected = settings.photoIds.includes(photo.id);
        return `<div class="photo-item ${selected ? 'selected' : ''}">
          <button class="photo-select" type="button" data-photo="${photo.id}" aria-label="${t('selectPhoto')}: ${escapeHtml(photoName(photo))}" aria-pressed="${selected}">
            <img src="${escapeHtml(photo.url)}" alt="" /><span class="photo-check">${selected ? icon('check', 13) : ''}</span>
            <span class="photo-caption">${escapeHtml(photoName(photo))}</span>
          </button>
          ${photo.sample ? '' : `<button type="button" class="photo-delete" data-delete="${photo.id}" aria-label="${t('remove')}">${icon('trash', 14)}</button>`}
        </div>`;
      }).join('')}</div>`, `<span class="count-label">${settings.photoIds.length}/12</span>`)}
      <p class="privacy-note">${icon('check', 15)}${t('privacy')}</p>`;
  } else {
    panel.innerHTML = `<p class="panel-hint">${t('copyHint')}</p>` + copyPanel(settings);
  }
  if (focused.length) {
    const replacement = [...panel.querySelectorAll<HTMLButtonElement>('button')].find(button =>
      focused.every(([name, value]) => button.getAttribute(name) === value));
    replacement?.focus({ preventScroll: true });
  }
}

function showModal(kind: Modal, contents: string): void {
  modal = kind;
  const dialog = document.querySelector<HTMLDialogElement>('#dialog')!;
  dialog.innerHTML = contents;
  if (!dialog.open) dialog.showModal();
}
function closeModal(): void {
  if (exportController) return;
  const dialog = document.querySelector<HTMLDialogElement>('#dialog');
  dialog?.close(); modal = null;
}
function modalHead(title: string): string {
  return `<div class="modal-head"><h2 id="dialog-title">${title}</h2>${tButton('close', 'close', 'close')}</div>`;
}
function guide(): void {
  showModal('guide', `${modalHead(t('guideTitle'))}<div class="modal-body guide-body">
    <p class="modal-intro">${t('guideIntro')}</p>
    <ol>${(['guideOne', 'guideTwo', 'guideThree', 'guideFour'] as const).map((key, i) =>
      `<li><span>0${i + 1}</span><p>${t(key)}</p></li>`).join('')}</ol>
    <p class="privacy-note">${t('privacy')}</p><p class="license-note">${t('aboutLicense')}</p>
  </div>`);
}
function exportModal(): void {
  result = null;
  const option = (key: keyof ExportOptions, value: string | number, label: string) =>
    `<button type="button" data-option="${key}" data-value="${value}" class="${String(options[key]) === String(value) ? 'selected' : ''}" aria-pressed="${String(options[key]) === String(value)}">${label}</button>`;
  const [w, h] = aspectSize(options.aspect, options.resolution);
  showModal('export', `${modalHead(t('export'))}<div class="modal-body export-body">
    <p class="modal-intro">${t('exportHint')}</p>
    <div class="export-fields">
      <div class="field-label">${t('outputType')}<div class="segmented">
        ${(['video', 'webp', 'live'] as const).map((kind, i) => `<button type="button" data-kind="${kind}" class="${exportKind === kind ? 'selected' : ''}" aria-pressed="${exportKind === kind}">${t((['videoOutput', 'webpOutput', 'liveOutput'] as const)[i])}</button>`).join('')}
      </div></div>
      <div class="field-label">${t('aspect')}<div class="segmented">
        ${(['landscape', 'portrait', 'square'] as const).map(v => option('aspect', v, t(v))).join('')}</div></div>
      <div class="field-label">${t('resolution')}<div class="segmented">${([720, 1080] as const).map(v => option('resolution', v, `${v}p`)).join('')}</div></div>
      ${exportKind === 'video' ? `<div class="field-label">${t('frameRate')}<div class="segmented">${([24, 30] as const).map(v => option('fps', v, `${v} fps`)).join('')}</div></div>
      <div class="field-label">${t('duration')}<div class="segmented">${([8, 12, 16] as const).map(v => option('duration', v, `${v} ${t('seconds')}`)).join('')}</div></div>
      <div class="field-label">${t('format')}<div class="segmented">${(['mp4', 'webm'] as const).map(v => option('format', v, v.toUpperCase())).join('')}</div></div>` : ''}
    </div>
    <p class="export-note">${w} × ${h} · ${t(exportKind === 'video' ? 'exportNote' : exportKind === 'webp' ? 'webpNote' : 'liveNote')}</p>
    <div class="modal-footer"><button type="button" class="secondary-button" data-action="close">${t('cancel')}</button>
      <button type="button" class="primary-button" data-action="start-export">${icon('film', 17)}${t('startExport')}</button></div>
  </div>`);
}
async function startExport(): Promise<void> {
  if (exportController) return;
  const controller = new AbortController();
  exportController = controller; exporting = true;
  showModal('export', `${modalHead(t('exporting'))}<div class="modal-body">
    <p class="modal-intro">${t('exportHint')}</p>
    <div class="export-progress"><span id="export-progress-bar"></span></div><p class="progress-number" id="export-progress-number">0%</p>
    <div class="modal-footer"><button class="secondary-button" type="button" data-action="cancel-export">${t('cancel')}</button></div>
  </div>`);
  const snapshot = structuredClone(settings);
  try {
    const updateProgress = (fraction: number) => {
      const percent = Math.round(fraction * 100);
      const bar = document.querySelector<HTMLElement>('#export-progress-bar');
      const number = document.querySelector<HTMLElement>('#export-progress-number');
      if (bar) bar.style.width = `${percent}%`;
      if (number) number.textContent = `${percent}%`;
    };
    result = exportKind === 'video'
      ? await exportVideo(scene, snapshot, { ...options }, controller.signal, updateProgress)
      : await exportMotionImage(scene, snapshot, { ...options }, exportKind, controller.signal, updateProgress);
    const extension = exportKind === 'video' ? options.format : exportKind === 'webp' ? 'webp' : 'zip';
    resultName = `noel-atelier-${options.aspect}-${options.resolution}.${extension}`;
    showModal('export', `${modalHead(t('exportDone'))}<div class="modal-body">
      <p class="modal-intro">${extension.toUpperCase()} · ${Math.round(result.size / 1024 / 1024 * 10) / 10} MB</p>
      <div class="modal-footer"><button type="button" class="primary-button" data-action="download">${icon('download')}${t('downloadAgain')}</button></div>
    </div>`);
  } catch (error) {
    if (controller.signal.aborted) { exportController = null; closeModal(); toast(t('exportCancelled')); }
    else {
      const message = error instanceof Error && error.message === 'unsupported' ? t(exportKind === 'live' ? 'liveUnsupported' : 'unsupported') : t('exportFailed');
      showModal('export', `${modalHead(t('exportFailed'))}<div class="modal-body"><p class="modal-intro">${message}</p>
        <div class="modal-footer"><button class="secondary-button" data-action="export">${t('format')}</button></div></div>`);
    }
  } finally {
    exportController = null; exporting = false; dirty = true;
  }
}
function photoModal(id: string): void {
  const photo = photos.find(p => p.id === id);
  if (!photo) return;
  activePhoto = id;
  const list = selectedPhotos();
  const index = list.findIndex(p => p.id === id);
  showModal('photo', `${modalHead(t('photoTitle'))}<div class="modal-body photo-modal">
    <img src="${escapeHtml(photo.url)}" alt="${escapeHtml(photoName(photo))}" />
    <p>${escapeHtml(photoName(photo))}</p>
    <div class="photo-navigation">${tButton('previous', 'previous', 'replay', 'secondary-button')}
      <span>${index + 1} / ${list.length}</span>
      ${tButton('next', 'next', 'replay', 'secondary-button next-button')}</div>
  </div>`);
}
function confirmModal(kind: 'reset' | 'delete', id = ''): void {
  pendingDelete = id;
  showModal(kind, `${modalHead(t(kind === 'reset' ? 'reset' : 'remove'))}<div class="modal-body">
    <p class="modal-intro">${t(kind === 'reset' ? 'resetConfirm' : 'deleteConfirm')}</p>
    <div class="modal-footer"><button class="secondary-button" data-action="close">${t('cancel')}</button>
      <button class="primary-button" data-action="${kind === 'reset' ? 'confirm-reset' : 'confirm-delete'}">${t(kind === 'reset' ? 'reset' : 'remove')}</button></div>
  </div>`);
}

async function addFiles(files: FileList | File[]): Promise<void> {
  let added = 0, failed = false, storageFailed = false;
  const initialSelection = [...settings.photoIds];
  const replaceSamples = initialSelection.every(id => id.startsWith('sample-'));
  for (const file of Array.from(files)) {
    if (photos.filter(p => !p.sample).length >= 30) { failed = true; break; }
    try {
      const stored = await preparePhoto(file);
      const url = URL.createObjectURL(stored.blob);
      objectUrls.set(stored.id, url);
      photos.push({ id: stored.id, name: stored.name, url, sample: false });
      if (!added && replaceSamples) settings.photoIds = [];
      if (settings.photoIds.length < 12) settings.photoIds.push(stored.id);
      added++;
      try { await writePhoto(stored); } catch { storageFailed = true; }
    } catch { failed = true; }
  }
  if (added && settings.mode === 'ornaments') settings.mode = 'mixed';
  persist(); await syncPhotos(); renderPanel();
  if (storageFailed) toast(t('storageError'));
  else if (failed) toast(t('photoError'));
  else if (added) toast(t('photoAdded'));
}
async function removePhoto(id: string): Promise<void> {
  const photo = photos.find(p => p.id === id);
  if (!photo || photo.sample) return;
  photos.splice(photos.indexOf(photo), 1);
  settings.photoIds = settings.photoIds.filter(value => value !== id);
  const url = objectUrls.get(id);
  if (url) URL.revokeObjectURL(url);
  objectUrls.delete(id);
  try { await deletePhoto(id); } catch { /* The in-memory item has still been removed. */ }
  persist(); await syncPhotos(); renderPanel(); toast(t('photoDeleted'));
}

function updateTransport(): void {
  const timeline = document.querySelector<HTMLInputElement>('#timeline');
  if (!timeline) return;
  timeline.value = String(time);
  timeline.style.setProperty('--progress', `${time / 12 * 100}%`);
  const label = document.querySelector<HTMLElement>('#time-label')!;
  label.textContent = `00:${String(Math.floor(time)).padStart(2, '0')} / 00:12`;
  const button = document.querySelector<HTMLButtonElement>('[data-action="play"]')!;
  const key = playing ? 'pause' : 'play';
  if (button.getAttribute('aria-label') !== t(key)) {
    button.innerHTML = icon(key, 17); button.setAttribute('aria-label', t(key)); button.title = t(key);
  }
}

let observer: ResizeObserver | null = null;
function sizeCanvas(): void {
  const viewport = document.querySelector<HTMLElement>('#viewport');
  const canvas = document.querySelector<HTMLCanvasElement>('#scene-canvas');
  if (!viewport || !canvas) return;
  let width = viewport.clientWidth, height = viewport.clientHeight;
  const ratio = view === 'landscape' ? 16 / 9 : view === 'portrait' ? 9 / 16 : view === 'square' ? 1 : 0;
  if (ratio) {
    if (width / height > ratio) width = height * ratio;
    else height = width / ratio;
  }
  const dpr = Math.min(devicePixelRatio || 1, 1.5);
  canvas.style.width = `${width}px`; canvas.style.height = `${height}px`;
  const w = Math.max(1, Math.round(width * dpr)), h = Math.max(1, Math.round(height * dpr));
  if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; dirty = true; }
}
function bindCanvas(): void {
  observer?.disconnect();
  const viewport = document.querySelector<HTMLElement>('#viewport')!;
  const canvas = document.querySelector<HTMLCanvasElement>('#scene-canvas')!;
  observer = new ResizeObserver(sizeCanvas); observer.observe(viewport);
  sizeCanvas(); updateTransport();
  let pointer = -1, x = 0, y = 0, distance = 0;
  canvas.addEventListener('pointerdown', event => {
    if (event.button !== 0) return;
    pointer = event.pointerId; x = event.clientX; y = event.clientY; distance = 0;
    canvas.setPointerCapture(pointer); canvas.classList.add('dragging');
  });
  canvas.addEventListener('pointermove', event => {
    if (pointer !== event.pointerId) return;
    const dx = event.clientX - x, dy = event.clientY - y;
    distance += Math.abs(dx) + Math.abs(dy);
    if (distance > 3) { scene.orbit(dx, dy); dirty = true; }
    x = event.clientX; y = event.clientY;
  });
  const end = (event: PointerEvent) => {
    if (pointer !== event.pointerId) return;
    pointer = -1; canvas.classList.remove('dragging');
    if (distance < 5 && settings.mode !== 'ornaments') {
      const rect = canvas.getBoundingClientRect();
      const id = scene.pickPhoto((event.clientX - rect.left) / rect.width, (event.clientY - rect.top) / rect.height);
      if (id) photoModal(id);
    }
  };
  canvas.addEventListener('pointerup', end);
  canvas.addEventListener('pointercancel', () => { pointer = -1; canvas.classList.remove('dragging'); });
  canvas.addEventListener('wheel', event => {
    event.preventDefault(); scene.magnify(event.deltaY); dirty = true;
  }, { passive: false });
}
function toggleClean(): void {
  clean = !clean;
  document.querySelector('#viewer')?.classList.toggle('clean', clean);
  requestAnimationFrame(sizeCanvas);
}
function movePhoto(direction: number): void {
  if (modal !== 'photo') return;
  const list = selectedPhotos();
  if (!list.length) return;
  const index = list.findIndex(p => p.id === activePhoto);
  photoModal(list[(index + direction + list.length) % list.length].id);
}
function togglePhoto(id: string): void {
  if (settings.photoIds.includes(id)) settings.photoIds = settings.photoIds.filter(p => p !== id);
  else if (settings.photoIds.length < 12) {
    settings.photoIds.push(id);
    if (settings.mode === 'ornaments') settings.mode = 'mixed';
  } else { toast(t('maxPhotos')); return; }
  persist(); void syncPhotos(); renderPanel();
}

app.addEventListener('click', event => {
  const button = (event.target as Element).closest<HTMLElement>('button');
  if (!button) return;
  const { action, tab: nextTab, palette, mode, photo, delete: deleteId, option, value } = button.dataset;
  if (nextTab) {
    if (tab === 'decor' || nextTab === 'decor') scene.resetCamera();
    tab = nextTab as Tab;
    if (tab === 'decor') time = Math.max(time, 7);
    dirty = true; renderPanel(); return;
  }
  if (button.dataset.treeType) {
    settings.treeType = button.dataset.treeType as TreeType; persist(); renderPanel(); return;
  }
  if (button.dataset.topper) {
    settings.topper = button.dataset.topper as Topper; persist(); renderPanel(); return;
  }
  if (button.dataset.face) {
    editFace = button.dataset.face as Face; scene.resetCamera(); time = Math.max(time, 7);
    dirty = true; renderPanel(); return;
  }
  const design = settings.faces[editFace];
  if (button.dataset.layout) {
    design.layout = button.dataset.layout as Layout;
    scene.setFacePhotos(settings.faces); persist(); renderPanel(); return;
  }
  if (button.dataset.ornament) {
    const kind = button.dataset.ornament as Ornament;
    design.ornaments = design.ornaments.includes(kind) ? design.ornaments.filter(item => item !== kind) : [...design.ornaments, kind];
    if (design.ornaments.length && settings.mode === 'photos') settings.mode = 'mixed';
    persist(); renderPanel(); return;
  }
  if (button.dataset.tone) {
    design.tone = button.dataset.tone as Tone; persist(); renderPanel(); return;
  }
  if (button.dataset.photoAssignment) {
    design.photoIds = button.dataset.photoAssignment === 'auto' ? null : facePhotos(editFace, design, settings.photoIds);
    scene.setFacePhotos(settings.faces); persist(); renderPanel(); return;
  }
  if (button.dataset.facePhoto) {
    const id = button.dataset.facePhoto;
    const ids = facePhotos(editFace, design, settings.photoIds);
    if (!ids.includes(id) && ids.length >= 7) { toast(customLabel(settings.locale, 'maxSidePhotos')); return; }
    design.photoIds = ids.includes(id) ? ids.filter(item => item !== id) : [...ids, id];
    if (design.photoIds.length && settings.mode === 'ornaments') settings.mode = 'mixed';
    scene.setFacePhotos(settings.faces); persist(); renderPanel(); return;
  }
  if (button.dataset.copyPreset) {
    const preset = copyPresets.find(item => item.id === button.dataset.copyPreset);
    if (preset) {
      const copy = settings.copy[settings.locale];
      [copy.title, copy.subtitle, copy.edition] = preset[settings.locale];
      copy.preset = preset.id; persist(); renderPanel();
    }
    return;
  }
  if (button.dataset.suggestion) {
    const field = button.dataset.field;
    if (field === 'recipient' || field === 'signature' || field === 'title' || field === 'subtitle' || field === 'edition') {
      settings.copy[settings.locale][field] = button.dataset.suggestion;
      if (field === 'title' || field === 'subtitle' || field === 'edition') settings.copy[settings.locale].preset = 'custom';
      persist(); renderPanel();
    }
    return;
  }
  if (palette) {
    settings = applyPalette(settings, palette); persist(); renderPanel(); return;
  }
  if (mode) {
    settings.mode = mode as SceneSettings['mode']; persist(); renderPanel(); return;
  }
  if (photo) { togglePhoto(photo); return; }
  if (deleteId) { confirmModal('delete', deleteId); return; }
  if (button.dataset.cameraMotion) {
    settings.cameraMotion = button.dataset.cameraMotion as CameraMotion; persist(); renderPanel(); return;
  }
  if (button.dataset.kind) {
    exportKind = button.dataset.kind as 'video' | ImageExport; exportModal(); return;
  }
  if (option && value) {
    if (option === 'aspect') options.aspect = value as Aspect;
    if (option === 'resolution') options.resolution = Number(value) as 720 | 1080;
    if (option === 'fps') options.fps = Number(value) as 24 | 30;
    if (option === 'duration') options.duration = Number(value) as 8 | 12 | 16;
    if (option === 'format') options.format = value as ExportOptions['format'];
    exportModal(); return;
  }
  switch (action) {
    case 'language':
      settings.locale = settings.locale === 'zh' ? 'en' : 'zh';
      persist(); shell(); break;
    case 'guide': guide(); break;
    case 'export': exportModal(); break;
    case 'close': closeModal(); break;
    case 'start-export': void startExport(); break;
    case 'cancel-export': exportController?.abort(); break;
    case 'download': if (result) downloadBlob(result, resultName); break;
    case 'reset': confirmModal('reset'); break;
    case 'confirm-reset': {
      const locale: Locale = settings.locale;
      settings = { ...defaultSettings(), locale };
      persist(); scene.resetCamera(); time = 4.2; void syncPhotos();
      closeModal(); renderPanel(); toast(t('resetDone')); break;
    }
    case 'confirm-delete': {
      const id = pendingDelete; closeModal(); void removePhoto(id); break;
    }
    case 'open-photos': tab = 'photos'; scene.resetCamera(); dirty = true; renderPanel(); break;
    case 'all-sides':
      for (const face of ['front', 'right', 'back', 'left'] as const) settings.faces[face] = structuredClone(design);
      scene.setFacePhotos(settings.faces); persist(); renderPanel(); break;
    case 'upload': document.querySelector<HTMLInputElement>('#file-input')?.click(); break;
    case 'camera': scene.resetCamera(); dirty = true; break;
    case 'clean': toggleClean(); break;
    case 'play': playing = !playing; updateTransport(); dirty = true; break;
    case 'replay': time = 0; playing = true; updateTransport(); dirty = true; break;
    case 'previous': movePhoto(-1); break;
    case 'next': movePhoto(1); break;
  }
});
app.addEventListener('input', event => {
  const input = event.target as HTMLInputElement | HTMLTextAreaElement;
  const { color, setting, copy } = input.dataset;
  if (color && (color === 'light' || color === 'ribbon' || color === 'atmosphere')) {
    settings[color] = input.value; settings.paletteId = 'custom';
    input.parentElement?.style.setProperty('--swatch', input.value);
    const hex = document.querySelector<HTMLElement>(`#hex-${color}`);
    if (hex) hex.textContent = input.value.toUpperCase();
    document.querySelectorAll('.palette-tile').forEach(tile => {
      tile.classList.remove('selected'); tile.setAttribute('aria-pressed', 'false');
      tile.querySelector('.tile-check')?.remove();
    });
    persist();
  }
  if (setting === 'density' || setting === 'speed' || setting === 'ribbonWidth') {
    settings[setting] = Number(input.value);
    const output = document.querySelector<HTMLOutputElement>(`#value-${setting}`);
    if (output) output.value = input.value;
    persist();
  }
  if (copy === 'title' || copy === 'subtitle' || copy === 'edition' || copy === 'recipient' || copy === 'signature') {
    settings.copy[settings.locale][copy] = input.value;
    if (copy === 'title' || copy === 'subtitle' || copy === 'edition') {
      settings.copy[settings.locale].preset = 'custom';
      document.querySelectorAll('[data-copy-preset]').forEach(button => {
        button.classList.remove('selected'); button.setAttribute('aria-pressed', 'false');
      });
    }
    persist();
  }
  if (input.id === 'timeline') {
    time = Number(input.value); playing = false; dirty = true; updateTransport();
  }
});
app.addEventListener('change', event => {
  const input = event.target as HTMLInputElement | HTMLSelectElement;
  if (input.id === 'view-aspect') { view = input.value as View; sizeCanvas(); dirty = true; }
  if (input.id === 'file-input') {
    const file = input as HTMLInputElement;
    if (file.files?.length) void addFiles(file.files);
    file.value = '';
  }
});
let dragDepth = 0;
app.addEventListener('dragenter', event => {
  if (!event.dataTransfer?.types.includes('Files')) return;
  event.preventDefault(); dragDepth++;
  app.classList.add('file-dragging');
});
app.addEventListener('dragover', event => {
  if (event.dataTransfer?.types.includes('Files')) { event.preventDefault(); event.dataTransfer.dropEffect = 'copy'; }
});
app.addEventListener('dragleave', event => {
  if (!app.classList.contains('file-dragging')) return;
  event.preventDefault(); dragDepth = Math.max(0, dragDepth - 1);
  if (!dragDepth) app.classList.remove('file-dragging');
});
app.addEventListener('drop', event => {
  if (!event.dataTransfer?.files.length) return;
  event.preventDefault(); dragDepth = 0; app.classList.remove('file-dragging');
  tab = 'photos'; renderPanel(); void addFiles(event.dataTransfer.files);
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && clean) toggleClean();
  const target = event.target as HTMLElement;
  if (!target.matches('[data-tab]') || !['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
  const buttons = [...document.querySelectorAll<HTMLButtonElement>('[data-tab]')];
  const index = buttons.indexOf(target as HTMLButtonElement);
  const next = event.key === 'Home' ? 0 : event.key === 'End' ? buttons.length - 1
    : (index + (event.key === 'ArrowRight' ? 1 : -1) + buttons.length) % buttons.length;
  event.preventDefault(); buttons[next].focus(); buttons[next].click();
});

shell();
void (async () => {
  try {
    const stored = await readPhotos();
    for (const photo of stored) {
      const url = URL.createObjectURL(photo.blob);
      objectUrls.set(photo.id, url); photos.push({ id: photo.id, name: photo.name, url, sample: false });
    }
    const valid = new Set(photos.map(p => p.id));
    settings.photoIds = settings.photoIds.filter(id => valid.has(id));
    if (document.querySelector('[data-tab="photos"][aria-selected="true"]')) renderPanel();
  } catch { /* The sample library remains available without IndexedDB. */ }
  await syncPhotos();
})();

let previous = performance.now(), lastPaint = 0;
function frame(now: number): void {
  requestAnimationFrame(frame);
  const dt = Math.max(0, Math.min(.08, (now - previous) / 1000)); previous = now;
  if (document.hidden || exporting || modal || now - lastPaint < 1000 / 40) return;
  if (!playing && !dirty) return;
  lastPaint = now;
  if (playing) { time += dt; if (time >= 12) time = 3.5; }
  const canvas = document.querySelector<HTMLCanvasElement>('#scene-canvas');
  if (canvas) scene.render(canvas, time, settings, true, tab === 'decor' ? editFace : null);
  updateTransport(); dirty = false;
}
requestAnimationFrame(frame);
