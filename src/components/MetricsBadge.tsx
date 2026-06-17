import { useRef } from 'react';
import { useStore } from '../store/useStore';

const PRESETS = [
  { value: 100, label: 'Maximum Quality' },
  { value: 82, label: 'Balanced' },
  { value: 50, label: 'High Compression' },
];

export default function MetricsBadge() {
  const assets = useStore(s => s.assets);
  const selectedAssetId = useStore(s => s.selectedAssetId);
  const isProcessing = useStore(s => s.isProcessing);
  const quality = useStore(s => s.quality);
  const setQuality = useStore(s => s.setQuality);
  const reprocessSelected = useStore(s => s.reprocessSelected);

  const asset = assets.find(a => a.id === selectedAssetId);

  const cachedValues = useRef<{ size: number; ratio: string; savings: number } | null>(null);

  if (asset?.compressedSize != null && (asset.status === 'done' || cachedValues.current?.size !== asset.compressedSize)) {
    cachedValues.current = {
      size: asset.compressedSize,
      ratio: asset.size > 0 && asset.compressedSize > 0
        ? (asset.compressedSize / asset.size).toFixed(2)
        : '—',
      savings: asset.size > 0
        ? Math.round((1 - asset.compressedSize / asset.size) * 100)
        : 0,
    };
  }

  const formatSize = (bytes: number) => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
  };

  const originalSize = asset?.size ?? 0;
  const compressedSize = cachedValues.current?.size ?? 0;
  const savings = cachedValues.current?.savings ?? 0;
  const ratio = cachedValues.current?.ratio ?? '—';

  const hasData = !!(asset && cachedValues.current);

  const handlePreset = (value: number) => {
    setQuality(value);
    reprocessSelected();
  };

  if (!asset) return null;

  return (
    <div className="metrics-badge">
      {isProcessing && <div className="metrics-loading-bar" />}
      {asset.originalDimensions && (
        <div className="metrics-dims">
          {asset.originalDimensions.width} × {asset.originalDimensions.height}
        </div>
      )}
      <div className={`metrics-list ${isProcessing && hasData ? 'metrics-list-dimmed' : ''}`}>
        <div className="metrics-row-item">
          <span className="metrics-row-label">Original</span>
          <span className="metrics-row-value">{formatSize(originalSize)}</span>
        </div>
        <div className="metrics-row-item">
          <span className="metrics-row-label">Compressed</span>
          <span className="metrics-row-value">
            {hasData ? formatSize(compressedSize) : '—'}
          </span>
        </div>
        <div className="metrics-sep" />
        <div className="metrics-row-item metrics-row-savings">
          <span className="metrics-row-label">Savings</span>
          <span className={`metrics-row-value ${hasData ? (savings >= 0 ? 'positive' : 'negative') : ''}`}>
            {hasData ? `${savings >= 0 ? '−' : '+'}${Math.abs(savings)}%` : '—'}
          </span>
        </div>
        <div className="metrics-row-item">
          <span className="metrics-row-label">Ratio</span>
          <span className="metrics-row-value">{hasData ? `${ratio}×` : '—'}</span>
        </div>
      </div>
      <div className="metrics-presets">
        <span className="metrics-presets-label">Quality</span>
        <div className="metrics-presets-btns">
          {PRESETS.map(p => (
            <button
              key={p.value}
              className={`metrics-preset-btn ${quality === p.value ? 'active' : ''}`}
              onClick={() => handlePreset(p.value)}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
