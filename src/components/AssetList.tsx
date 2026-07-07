import { useMemo, useState, useCallback } from 'react';
import { useStore } from '../store/useStore';
import { trackEvent } from '../utils/analytics';

type SortKey = 'name' | 'size' | 'savings';
type SortDir = 'asc' | 'desc';

const SORT_OPTIONS: { key: SortKey; label: string }[] = [
  { key: 'name', label: 'Name' },
  { key: 'size', label: 'Size' },
  { key: 'savings', label: 'Savings' },
];

export default function AssetList({ maxHeight = 200 }: { maxHeight?: number }) {
  const assets = useStore(s => s.assets);
  const selectedAssetId = useStore(s => s.selectedAssetId);
  const selectAsset = useStore(s => s.selectAsset);
  const removeAsset = useStore(s => s.removeAsset);

  const [sortKey, setSortKey] = useState<SortKey>('name');
  const [sortDir, setSortDir] = useState<SortDir>('asc');

  const formatSize = (bytes: number) => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
  };

  const sortedAssets = useMemo(() => {
    const list = [...assets];
    list.sort((a, b) => {
      let cmp = 0;
      if (sortKey === 'name') {
        cmp = a.name.localeCompare(b.name);
      } else if (sortKey === 'size') {
        cmp = a.size - b.size;
      } else if (sortKey === 'savings') {
        const sa = a.compressedSize != null && a.size > 0
          ? Math.round((1 - a.compressedSize / a.size) * 100) : -Infinity;
        const sb = b.compressedSize != null && b.size > 0
          ? Math.round((1 - b.compressedSize / b.size) * 100) : -Infinity;
        cmp = sa - sb;
      }
      return sortDir === 'asc' ? cmp : -cmp;
    });
    return list;
  }, [assets, sortKey, sortDir]);

  const toggleSort = useCallback((key: SortKey) => {
    trackEvent('asset_list_sorted', { sortKey: key });
    if (sortKey === key) {
      setSortDir(d => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(key);
      setSortDir(key === 'name' ? 'asc' : 'desc');
    }
  }, [sortKey]);

  if (assets.length === 0) return null;

  const arrow = (key: SortKey) =>
    sortKey === key ? (sortDir === 'asc' ? ' ▲' : ' ▼') : '';

  return (
    <div className="asset-list">
      <div className="asset-list-header">
        <span>Assets ({assets.length})</span>
        <div className="asset-sort-group">
          {SORT_OPTIONS.map(opt => (
            <button
              key={opt.key}
              className={`asset-sort-btn ${sortKey === opt.key ? 'active' : ''}`}
              onClick={() => toggleSort(opt.key)}
            >
              {opt.label}{arrow(opt.key)}
            </button>
          ))}
        </div>
      </div>
      <div className="asset-list-items" style={{ '--asset-list-height': `${maxHeight}px` } as React.CSSProperties}>
        {sortedAssets.map(asset => {
          const isSelected = asset.id === selectedAssetId;
          const save = asset.compressedSize != null && asset.size > 0
            ? Math.round((1 - asset.compressedSize / asset.size) * 100)
            : null;
          return (
            <div
              key={asset.id}
              className={`asset-item ${isSelected ? 'selected' : ''}`}
              onClick={() => {
                trackEvent('asset_selected', { assetName: asset.name });
                selectAsset(asset.id);
              }}
            >
              <div className="asset-thumb">
                <img src={asset.dataUrl} alt={asset.name} />
              </div>
              <div className="asset-info">
                <span className="asset-name">{asset.name}</span>
                <span className="asset-size">
                  {formatSize(asset.size)}
                  {asset.compressedSize != null && ` → ${formatSize(asset.compressedSize)}`}
                </span>
              </div>
              {save != null && (
                <span className={`asset-savings ${save >= 0 ? 'positive' : 'negative'}`}>
                  {save >= 0 ? '-' : '+'}{Math.abs(save)}%
                </span>
              )}
              <button
                className="asset-remove"
                onClick={e => {
                  e.stopPropagation();
                  trackEvent('asset_removed', { assetName: asset.name });
                  removeAsset(asset.id);
                }}
              >
                ×
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
