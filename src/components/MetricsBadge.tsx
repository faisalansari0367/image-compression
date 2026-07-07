import { useRef } from 'react';
import { useStore } from '../store/useStore';
import { trackEvent } from '../utils/analytics';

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

  const cachedValues = useRef<{ size: number; savings: number } | null>(null);

  if (asset?.compressedSize != null && (asset.status === 'done' || cachedValues.current?.size !== asset.compressedSize)) {
    cachedValues.current = {
      size: asset.compressedSize,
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

  const hasData = !!(asset && cachedValues.current);

  const handlePreset = (value: number, label: string) => {
    trackEvent('quality_preset_selected', { preset: label, quality: value });
    setQuality(value);
    reprocessSelected();
  };

  if (!asset) return null;

  return (
    <div className="metrics-badge">
      {isProcessing && <div className="metrics-loading-bar" />}
      <div className={`metrics-list ${isProcessing && hasData ? 'metrics-list-dimmed' : ''}`}>
        <div className="quality-compare">
          <span className="qc-lbl">Original</span>
          <div className="qc-bar">
            <div className="qc-track">
              <div className="qc-fill qc-fill-orig" />
            </div>
            <span className="qc-val">{formatSize(originalSize)}</span>
          </div>
          <span className="qc-lbl">Compressed</span>
          <div className="qc-bar">
            <div className="qc-track">
              <div
                className="qc-fill qc-fill-comp"
                style={{ width: originalSize > 0 ? `${Math.min(100, (compressedSize / originalSize) * 100)}%` : '0%' }}
              />
            </div>
            <span className="qc-val">{hasData ? formatSize(compressedSize) : '—'}</span>
          </div>
        </div>
        <div className="metrics-sep" />
        {hasData && (
          <div className="metrics-row-item">
            <span className="metrics-row-label">Savings</span>
            <span className={`metrics-row-value ${savings >= 0 ? 'positive' : 'negative'}`}>
              {savings >= 0 ? '−' : '+'}{Math.abs(savings)}%
            </span>
          </div>
        )}
        {asset.originalDimensions && (
          <div className="metrics-row-item">
            <span className="metrics-row-label">Dimensions</span>
            <span className="metrics-row-value dims">
              {asset.originalDimensions.width} × {asset.originalDimensions.height}
            </span>
          </div>
        )}
      </div>
      <div className="metrics-presets">
        <span className="metrics-presets-label">Quality</span>
        <div className="metrics-presets-btns">
          {PRESETS.map(p => (
            <button
              key={p.value}
              className={`metrics-preset-btn ${quality === p.value ? 'active' : ''}`}
              onClick={() => handlePreset(p.value, p.label)}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
