import { track } from '@vercel/analytics';

type EventProperties = Record<string, string | number | boolean>;

export const trackEvent = (name: string, properties?: EventProperties) => {
  track(name, properties);
};

export const trackImageCompression = (format: string, originalSize: number, compressedSize: number) => {
  trackEvent('image_compressed', {
    format,
    originalSize,
    compressedSize,
    savings: ((1 - compressedSize / originalSize) * 100).toFixed(2),
  });
};

export const trackImageExport = (format: string, count: number) => {
  trackEvent('images_exported', {
    format,
    count,
  });
};

export const trackSampleImageLoad = () => {
  trackEvent('sample_image_loaded');
};

export const trackBatchProcess = (count: number) => {
  trackEvent('batch_process', {
    imageCount: count,
  });
};
