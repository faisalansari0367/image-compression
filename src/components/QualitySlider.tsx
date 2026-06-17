import { useCallback, useRef } from 'react';
import { useStore } from '../store/useStore';

const QUALITY_LABELS = [
  { value: 100, label: 'Maximum Quality', sub: 'Largest file size' },
  { value: 82, label: 'Balanced', sub: 'Good quality & size' },
  { value: 50, label: 'High Compression', sub: 'Smallest file size' },
];

export default function QualitySlider() {
  const quality = useStore(s => s.quality);
  const setQuality = useStore(s => s.setQuality);
  const reprocessSelected = useStore(s => s.reprocessSelected);
  const assets = useStore(s => s.assets);
  const selectedAssetId = useStore(s => s.selectedAssetId);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const asset = assets.find(a => a.id === selectedAssetId);

  const currentLabel = QUALITY_LABELS.find(
    l => l.value === quality
  ) || { label: `${quality}%`, sub: '' };

  const scheduleReprocess = useCallback(() => {
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => { reprocessSelected(); }, 300);
  }, [reprocessSelected]);

  const formatSize = (bytes: number) => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
  };

  const originalSize = asset?.size ?? 0;
  const compressedSize = asset?.compressedSize ?? 0;
  const savings = originalSize > 0
    ? Math.round((1 - compressedSize / originalSize) * 100)
    : 0;
  const hasComparison = !!(asset && asset.status === 'done' && asset.compressedBlob && compressedSize > 0);

  return (
    <div className="quality-slider">
      <div className="quality-header">
        <span className="quality-label">{currentLabel.label}</span>
        <span className="quality-sub">{currentLabel.sub}</span>
      </div>
      <input
        type="range"
        min={1}
        max={100}
        value={quality}
        onChange={e => {
          setQuality(Number(e.target.value));
          scheduleReprocess();
        }}
        className="quality-range"
      />
      <div className="quality-ticks">
        <span>Max Compression</span>
        <span>Balanced</span>
        <span>Max Quality</span>
      </div>

      {hasComparison && (
        <div className="quality-compare">
          <div className="qc-row">
            <span className="qc-lbl">Original</span>
            <div className="qc-track">
              <div className="qc-fill qc-fill-orig" />
            </div>
            <span className="qc-val">{formatSize(originalSize)}</span>
          </div>
          <div className="qc-row">
            <span className="qc-lbl">Compressed</span>
            <div className="qc-track">
              <div
                className="qc-fill qc-fill-comp"
                style={{ width: `${Math.min(100, (compressedSize / originalSize) * 100)}%` }}
              />
            </div>
            <span className="qc-val">{formatSize(compressedSize)}</span>
          </div>
          <div className="qc-savings">
            <span className={savings >= 0 ? 'positive' : 'negative'}>
              {savings >= 0 ? '−' : '+'}{Math.abs(savings)}%
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
