export type ImageFormat = 'webp' | 'avif' | 'jpeg' | 'png' | 'original';

export type QualityPreset = 'max' | 'balanced' | 'compression';

export interface AssetFile {
  id: string;
  file: File;
  name: string;
  size: number;
  type: string;
  dataUrl: string;
  compressedBlob: Blob | null;
  compressedSize: number | null;
  originalDimensions: { width: number; height: number } | null;
  relativePath?: string;
  status: 'pending' | 'processing' | 'done' | 'error';
  error?: string;
}

export interface ProcessingOptions {
  quality: number;
  format: ImageFormat;
  maxWidth: number;
  maxHeight: number;
  stripMetadata: boolean;
}

export interface WorkerRequest {
  id: string;
  action: 'PROCESS';
  buffer?: ArrayBuffer;
  options: ProcessingOptions;
}

export interface WorkerResponse {
  id: string;
  blob: ArrayBuffer;
  size: number;
  mimeType?: string;
  error?: string;
}
