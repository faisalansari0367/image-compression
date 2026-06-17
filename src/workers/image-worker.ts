import type { ProcessingOptions, WorkerRequest, WorkerResponse } from '../types';

const imageCache = new Map<string, ArrayBuffer>();

const workerPostMessage = postMessage as (msg: WorkerResponse, transfer: Transferable[]) => void;

addEventListener('message', async (e: MessageEvent<WorkerRequest>) => {
  const { id, buffer, options, action } = e.data;

  if (action !== 'PROCESS') return;

  if (buffer) {
    imageCache.set(id, buffer);
  }

  const sourceBuffer = imageCache.get(id);
  if (!sourceBuffer) return;

  try {
    const { data, mimeType } = await encodeImage(sourceBuffer, options);
    if (data.byteLength > 0) {
      workerPostMessage({ id, blob: data, size: data.byteLength, mimeType }, [data]);
    } else {
      const fallbackType = options.format === 'original' ? 'image/png' : getMimeType(options.format);
      const copy = sourceBuffer.slice(0);
      workerPostMessage({ id, blob: copy, size: copy.byteLength, mimeType: fallbackType }, [copy]);
    }
  } catch (err) {
    const copy = sourceBuffer.slice(0);
    workerPostMessage({ id, blob: copy, size: copy.byteLength, mimeType: '', error: String(err) }, [copy]);
  }
});

function getMimeType(format: string): string {
  return format === 'jpeg' ? 'image/jpeg' :
    format === 'webp' ? 'image/webp' :
    format === 'avif' ? 'image/avif' :
    format === 'png' ? 'image/png' :
    'image/webp';
}

async function encodeImage(
  buffer: ArrayBuffer,
  options: ProcessingOptions
): Promise<{ data: ArrayBuffer; mimeType: string }> {
  const { quality, format, maxWidth, maxHeight } = options;

  if (format === 'original') {
    return { data: buffer, mimeType: '' };
  }

  const blob = new Blob([buffer]);
  const imgBitmap = await createImageBitmap(blob);

  let width = imgBitmap.width;
  let height = imgBitmap.height;

  if (maxWidth > 0 && width > maxWidth) {
    height = Math.round(height * (maxWidth / width));
    width = maxWidth;
  }
  if (maxHeight > 0 && height > maxHeight) {
    width = Math.round(width * (maxHeight / height));
    height = maxHeight;
  }

  const canvas = new OffscreenCanvas(width, height);
  const ctx = canvas.getContext('2d')!;
  ctx.drawImage(imgBitmap, 0, 0, width, height);
  imgBitmap.close();

  const mimeType = getMimeType(format);
  const q = format === 'png' ? undefined : quality / 100;

  const outBlob = await canvas.convertToBlob({ type: mimeType, quality: q });

  if (!outBlob || outBlob.size === 0) {
    const fallbackBlob = await canvas.convertToBlob({ type: 'image/png' });
    if (fallbackBlob && fallbackBlob.size > 0) {
      return { data: await fallbackBlob.arrayBuffer(), mimeType: 'image/png' };
    }
    return { data: new ArrayBuffer(0), mimeType: '' };
  }

  return { data: await outBlob.arrayBuffer(), mimeType: outBlob.type || mimeType };
}
