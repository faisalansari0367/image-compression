import { useCallback } from 'react';
import { useStore } from '../store/useStore';
import { trackEvent } from '../utils/analytics';
import type { ImageFormat } from '../types';
import { PanelSection, PillGroup } from './ui/controls';

const FORMATS: { value: ImageFormat; label: string }[] = [
  { value: 'webp', label: 'WebP' },
  { value: 'avif', label: 'AVIF' },
  { value: 'jpeg', label: 'JPEG' },
  { value: 'png', label: 'PNG' },
];

export default function AdvancedSettings() {
  const format = useStore(s => s.format);
  const setFormat = useStore(s => s.setFormat);
  const maxWidth = useStore(s => s.maxWidth);
  const setMaxWidth = useStore(s => s.setMaxWidth);
  const maxHeight = useStore(s => s.maxHeight);
  const setMaxHeight = useStore(s => s.setMaxHeight);
  const stripMetadata = useStore(s => s.stripMetadata);
  const setStripMetadata = useStore(s => s.setStripMetadata);
  const reprocessSelected = useStore(s => s.reprocessSelected);

  const commit = useCallback(() => {
    setTimeout(reprocessSelected, 50);
  }, [reprocessSelected]);

  const handleFormatChange = (v: ImageFormat) => {
    trackEvent('advanced_format_changed', { format: v });
    setFormat(v);
    commit();
  };

  const handleWidthChange = (value: number) => {
    if (value > 0) {
      trackEvent('advanced_width_set', { width: value });
    }
    setMaxWidth(value);
    commit();
  };

  const handleHeightChange = (value: number) => {
    if (value > 0) {
      trackEvent('advanced_height_set', { height: value });
    }
    setMaxHeight(value);
    commit();
  };

  const handleMetadataToggle = (checked: boolean) => {
    trackEvent('advanced_metadata_stripped', { stripped: checked });
    setStripMetadata(checked);
    commit();
  };

  return (
    <PanelSection title="Advanced Settings">
      <PillGroup label="Format" options={FORMATS} value={format} onChange={handleFormatChange} />

      <div className="advanced-dim-row">
        <div className="advanced-dim-field">
          <label htmlFor="dim-w">Width</label>
          <input
            id="dim-w"
            className="advanced-dim-input"
            type="number"
            min={0}
            max={10000}
            step={1}
            value={maxWidth}
            placeholder="Auto"
            aria-label="Max width in pixels"
            onChange={e => handleWidthChange(Number(e.target.value))}
          />
        </div>
        <div className="advanced-dim-field">
          <label htmlFor="dim-h">Height</label>
          <input
            id="dim-h"
            className="advanced-dim-input"
            type="number"
            min={0}
            max={10000}
            step={1}
            value={maxHeight}
            placeholder="Auto"
            aria-label="Max height in pixels"
            onChange={e => handleHeightChange(Number(e.target.value))}
          />
        </div>
      </div>

      <div className="advanced-field checkbox">
        <label>
          <input
            type="checkbox"
            checked={stripMetadata}
            onChange={e => handleMetadataToggle(e.target.checked)}
          />
          Strip metadata
        </label>
      </div>
    </PanelSection>
  );
}
