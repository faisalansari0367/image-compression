import { useState, useCallback } from 'react';
import { useStore } from '../store/useStore';
import { usePluginActions } from '../plugin/usePlugin';
import { trackEvent } from '../utils/analytics';

export default function ExportButton() {
  const assets = useStore(s => s.assets);
  const selectedAssetId = useStore(s => s.selectedAssetId);
  const isProcessing = useStore(s => s.isProcessing);
  const format = useStore(s => s.format);
  const [downloading, setDownloading] = useState(false);

  const selectedAsset = assets.find(a => a.id === selectedAssetId);
  const hasCompressed = assets.some(a => a.status === 'done' && a.compressedBlob) ||
    assets.some(a => a.status === 'processing' && a.compressedBlob);
  const hasMultiple = assets.length > 1;

  const { actions, hasCustomActions, isInIframe, executeAction, sendToParent } = usePluginActions();

  const downloadSingle = useCallback(async () => {
    if (!selectedAsset?.compressedBlob) return;
    setDownloading(true);
    const ext = format === 'jpeg' ? 'jpg' : format;
    const name = selectedAsset.name.replace(/\.[^.]+$/, '') + `.${ext}`;
    const url = URL.createObjectURL(selectedAsset.compressedBlob);
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    a.click();
    URL.revokeObjectURL(url);
    trackEvent('image_downloaded', {
      format,
      fileSize: selectedAsset.compressedBlob.size,
      fileName: name,
    });
    setTimeout(() => setDownloading(false), 1200);
  }, [selectedAsset, format]);

  const downloadAll = useCallback(async () => {
    setDownloading(true);
    const { default: JSZip } = await import('jszip');
    const zip = new JSZip();

    const done = assets.filter(a => a.status === 'done' && a.compressedBlob);
    for (const asset of done) {
      const ext = format === 'jpeg' ? 'jpg' : format;
      const base = asset.name.replace(/\.[^.]+$/, '');
      const zipName = asset.relativePath
        ? asset.relativePath.replace(/\.[^.]+$/, '') + `.${ext}`
        : `${base}.${ext}`;
      zip.file(zipName, asset.compressedBlob!);
    }

    const blob = await zip.generateAsync({ type: 'blob' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'optimized-assets.zip';
    a.click();
    URL.revokeObjectURL(url);
    trackEvent('zip_downloaded', {
      format,
      imageCount: done.length,
      zipSize: blob.size,
    });
    setTimeout(() => setDownloading(false), 1200);
  }, [assets, format]);

  const handleCustomAction = useCallback(async (actionId: string) => {
    if (!selectedAsset?.compressedBlob) return;
    const ext = format === 'jpeg' ? 'jpg' : format;
    const name = selectedAsset.name.replace(/\.[^.]+$/, '') + `.${ext}`;
    const mimeType = selectedAsset.compressedBlob.type || (
      format === 'jpeg' ? 'image/jpeg' :
      format === 'webp' ? 'image/webp' :
      format === 'avif' ? 'image/avif' :
      format === 'png' ? 'image/png' :
      'application/octet-stream'
    );
    trackEvent('plugin_action_executed', {
      actionId,
      format,
      fileSize: selectedAsset.compressedBlob.size,
    });
    await executeAction(actionId, selectedAsset.compressedBlob, name, mimeType);
  }, [selectedAsset, format, executeAction]);

  const handleSaveToParent = useCallback(() => {
    if (!selectedAsset?.compressedBlob) return;
    const ext = format === 'jpeg' ? 'jpg' : format;
    const name = selectedAsset.name.replace(/\.[^.]+$/, '') + `.${ext}`;
    const mimeType = selectedAsset.compressedBlob.type || 'application/octet-stream';
    trackEvent('image_saved_to_cdn', {
      format,
      fileSize: selectedAsset.compressedBlob.size,
      fileName: name,
    });
    sendToParent(selectedAsset.compressedBlob, name, mimeType);
  }, [selectedAsset, format, sendToParent]);

  if (!hasCompressed) return null;

  const isPluginMode = hasCustomActions || isInIframe;

  return (
    <div className="export-actions">
      {isPluginMode ? (
        <>
          {hasCustomActions && actions.map(action => (
            <button
              key={action.id}
              className={`btn ${action.variant === 'secondary' ? 'btn-secondary' : 'btn-primary'}${downloading ? ' btn-done' : ''}`}
              onClick={() => { handleCustomAction(action.id); setDownloading(true); setTimeout(() => setDownloading(false), 1200); }}
              disabled={isProcessing || downloading}
            >
              {action.icon && (
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
                  dangerouslySetInnerHTML={{ __html: action.icon }} />
              )}
              {action.label}
            </button>
          ))}
          {isInIframe && (
            <button
              className="btn btn-primary"
              onClick={handleSaveToParent}
              disabled={isProcessing}
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4M17 8l-5-5-5 5M12 3v12" />
              </svg>
              Save to CDN
            </button>
          )}
        </>
      ) : (
        <>
          {selectedAsset?.compressedBlob && (
            <button
              className={`btn btn-primary${downloading ? ' btn-done' : ''}`}
              onClick={downloadSingle}
              disabled={isProcessing || downloading}
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4M7 10l5 5 5-5M12 15V3" />
              </svg>
              {downloading ? 'Downloaded!' : 'Download Optimized'}
            </button>
          )}
          {hasMultiple && (
            <button
              className="btn btn-secondary"
              onClick={downloadAll}
              disabled={isProcessing || downloading}
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4M7 10l5 5 5-5M12 15V3" />
              </svg>
              Download All as ZIP
            </button>
          )}
        </>
      )}
    </div>
  );
}
