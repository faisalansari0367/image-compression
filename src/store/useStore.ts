import { create } from 'zustand';
import type { AssetFile, ImageFormat, ProcessingOptions, WorkerRequest, WorkerResponse } from '../types';

interface FileEntry {
  file: File;
  relativePath?: string;
}

interface AppState {
  assets: AssetFile[];
  selectedAssetId: string | null;
  quality: number;
  format: ImageFormat;
  maxWidth: number;
  maxHeight: number;
  stripMetadata: boolean;
  isProcessing: boolean;

  addAssets: (entries: FileEntry[]) => Promise<void>;
  selectAsset: (id: string) => void;
  removeAsset: (id: string) => void;
  setQuality: (q: number) => void;
  setFormat: (f: ImageFormat) => void;
  setMaxWidth: (w: number) => void;
  setMaxHeight: (h: number) => void;
  setStripMetadata: (v: boolean) => void;
  updateAsset: (id: string, partial: Partial<AssetFile>) => void;
  reprocessSelected: () => void;
  clearState: () => void;
  resetAll: () => void;
}

let worker: Worker | null = null;
let pendingHandlerId = 0;
const activeHandlers = new Map<string, number>();
const handlerRefs = new Map<string, (e: MessageEvent) => void>();
const buffersCached = new Set<string>();

function getWorker(): Worker {
  if (!worker) {
    worker = new Worker(
      new URL('../workers/image-worker.ts', import.meta.url),
      { type: 'module' }
    );
  }
  return worker;
}

function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

function getImageDimensions(dataUrl: string): Promise<{ width: number; height: number }> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve({ width: img.naturalWidth, height: img.naturalHeight });
    img.onerror = reject;
    img.src = dataUrl;
  });
}

async function processEntry(
  entry: FileSystemEntry,
  parentPath = ''
): Promise<FileEntry[]> {
  const results: FileEntry[] = [];
  if (entry.isFile) {
    const file = await new Promise<File>((resolve, reject) =>
      (entry as FileSystemFileEntry).file(resolve, reject)
    );
    const relativePath = parentPath ? `${parentPath}/${entry.name}` : entry.name;
    results.push({ file, relativePath });
  } else if (entry.isDirectory) {
    const reader = (entry as FileSystemDirectoryEntry).createReader();
    const entries = await new Promise<FileSystemEntry[]>((resolve) => {
      reader.readEntries(resolve);
    });
    const dirPath = parentPath ? `${parentPath}/${entry.name}` : entry.name;
    for (const child of entries) {
      results.push(...await processEntry(child, dirPath));
    }
  }
  return results;
}

async function filesFromDrop(dataTransfer: DataTransfer): Promise<FileEntry[]> {
  const results: FileEntry[] = [];

  if (dataTransfer.items && dataTransfer.items.length > 0) {
    const promises: Promise<FileEntry[]>[] = [];
    for (const item of dataTransfer.items) {
      const entry = item.webkitGetAsEntry
        ? item.webkitGetAsEntry()
        : null;
      if (entry) {
        promises.push(processEntry(entry));
      }
    }
    const all = await Promise.all(promises);
    for (const result of all) {
      results.push(...result);
    }
  }

  if (results.length === 0 && dataTransfer.files.length > 0) {
    for (const file of Array.from(dataTransfer.files)) {
      results.push({ file });
    }
  }

  return results;
}

export const useStore = create<AppState>((set, get) => ({
  assets: [],
  selectedAssetId: null,
  quality: 82,
  format: 'webp',
  maxWidth: 0,
  maxHeight: 0,
  stripMetadata: true,
  isProcessing: false,

  addAssets: async (entries: FileEntry[]) => {
    const imageEntries = entries.filter(e => e.file.type.startsWith('image/'));
    if (imageEntries.length === 0) return;

    const newAssets: AssetFile[] = [];
    for (const { file, relativePath } of imageEntries) {
      const id = crypto.randomUUID();
      const dataUrl = await fileToDataUrl(file);
      const isSvg = file.type === 'image/svg+xml';
      const dimensions = isSvg ? null : await getImageDimensions(dataUrl);

      if (isSvg) {
        newAssets.push({
          id, file, name: file.name, size: file.size, type: file.type,
          dataUrl, compressedBlob: null, compressedSize: null,
          originalDimensions: null, relativePath,
          status: 'done',
        });
      } else {
        newAssets.push({
          id, file, name: file.name, size: file.size, type: file.type,
          dataUrl, compressedBlob: null, compressedSize: null,
          originalDimensions: dimensions, relativePath, status: 'pending',
        });
      }
    }

    set(s => {
      const assets = [...s.assets, ...newAssets];
      return {
        assets,
        selectedAssetId: s.selectedAssetId || newAssets[0]?.id || null,
      };
    });

    if (newAssets.length > 0) {
      get().selectAsset(newAssets[0].id);
    }
  },

  selectAsset: (id: string) => {
    set({ selectedAssetId: id });
    const asset = get().assets.find(a => a.id === id);
    if (asset && asset.status === 'pending') {
      get().reprocessSelected();
    }
  },

  removeAsset: (id: string) => {
    set(s => {
      const assets = s.assets.filter(a => a.id !== id);
      const selectedAssetId =
        s.selectedAssetId === id ? assets[0]?.id ?? null : s.selectedAssetId;
      return { assets, selectedAssetId };
    });
  },

  setQuality: (q: number) => set({ quality: q }),
  setFormat: (f: ImageFormat) => set({ format: f }),
  setMaxWidth: (w: number) => set({ maxWidth: w }),
  setMaxHeight: (h: number) => set({ maxHeight: h }),
  setStripMetadata: (v: boolean) => set({ stripMetadata: v }),

  updateAsset: (id: string, partial: Partial<AssetFile>) => {
    set(s => ({
      assets: s.assets.map(a => (a.id === id ? { ...a, ...partial } : a)),
    }));
  },

  reprocessSelected: () => {
    const { selectedAssetId, assets, quality, format, maxWidth, maxHeight, stripMetadata } = get();
    if (!selectedAssetId) {
      set({ isProcessing: false });
      return;
    }
    const asset = assets.find(a => a.id === selectedAssetId);
    if (!asset) {
      set({ isProcessing: false });
      return;
    }

    const options: ProcessingOptions = { quality, format, maxWidth, maxHeight, stripMetadata };

    set(s => ({
      isProcessing: true,
      assets: s.assets.map(a =>
        a.id === selectedAssetId ? { ...a, status: 'processing' as const } : a
      ),
    }));

    const w = getWorker();
    const currentId = selectedAssetId;
    const currentFormat = format;
    const seq = ++pendingHandlerId;

    const oldHandler = handlerRefs.get(currentId);
    if (oldHandler) {
      w.removeEventListener('message', oldHandler);
    }
    handlerRefs.delete(currentId);

    activeHandlers.set(currentId, seq);

    const handler = (e: MessageEvent<WorkerResponse>) => {
      const res = e.data;
      if (res.id !== currentId) return;
      if (activeHandlers.get(currentId) !== seq) return;
      activeHandlers.delete(currentId);
      handlerRefs.delete(currentId);
      w.removeEventListener('message', handler);

      const mimeType = res.mimeType || asset.type || (
        currentFormat === 'jpeg' ? 'image/jpeg' :
        currentFormat === 'webp' ? 'image/webp' :
        currentFormat === 'avif' ? 'image/avif' :
        'image/png'
      );

      const blob = new Blob([res.blob], { type: mimeType });
      set(s => ({
        isProcessing: false,
        assets: s.assets.map(a =>
          a.id === currentId
            ? { ...a, compressedBlob: blob, compressedSize: res.size, status: 'done' as const }
            : a
        ),
      }));
    };

    handlerRefs.set(currentId, handler);
    w.addEventListener('message', handler);

    if (buffersCached.has(currentId)) {
      // Worker already has the original buffer — just send new options
      w.postMessage({ id: currentId, action: 'PROCESS', options } satisfies WorkerRequest);
    } else {
      asset.file.arrayBuffer().then(buffer => {
        buffersCached.add(currentId);
        w.postMessage({ id: currentId, action: 'PROCESS', buffer, options } satisfies WorkerRequest, [buffer]);
      });
    }
  },

  clearState: () => {
    set({
      assets: [],
      selectedAssetId: null,
      isProcessing: false,
    });
  },

  resetAll: () => {
    set({
      assets: [],
      selectedAssetId: null,
      quality: 82,
      format: 'webp',
      maxWidth: 0,
      maxHeight: 0,
      stripMetadata: true,
      isProcessing: false,
    });
  },
}));

export { filesFromDrop };
