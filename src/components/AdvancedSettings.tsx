import { useState } from 'react';
import { useStore } from '../store/useStore';
import type { ImageFormat } from '../types';

const FORMATS: { value: ImageFormat; label: string }[] = [
  { value: 'webp', label: 'WebP' },
  { value: 'avif', label: 'AVIF' },
  { value: 'jpeg', label: 'MozJPEG' },
  { value: 'png', label: 'PNG' },
];

export default function AdvancedSettings() {
  const [open, setOpen] = useState(false);

  const format = useStore(s => s.format);
  const setFormat = useStore(s => s.setFormat);
  const maxWidth = useStore(s => s.maxWidth);
  const setMaxWidth = useStore(s => s.setMaxWidth);
  const maxHeight = useStore(s => s.maxHeight);
  const setMaxHeight = useStore(s => s.setMaxHeight);
  const stripMetadata = useStore(s => s.stripMetadata);
  const setStripMetadata = useStore(s => s.setStripMetadata);
  const reprocessSelected = useStore(s => s.reprocessSelected);

  const handleChange = (fn: (v: any) => void) => (val: any) => {
    fn(val);
    setTimeout(reprocessSelected, 50);
  };

  return (
    <div className="advanced-settings">
      <button
        className="advanced-toggle"
        onClick={() => setOpen(o => !o)}
      >
        <svg
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          style={{ transform: open ? 'rotate(90deg)' : 'rotate(0deg)', transition: 'transform 0.2s' }}
        >
          <path d="M9 18l6-6-6-6" />
        </svg>
        Advanced Settings
      </button>

      {open && (
        <div className="advanced-panel">
          <div className="advanced-field">
            <label>Output Format</label>
            <div className="format-tabs">
              {FORMATS.map(f => (
                <button
                  key={f.value}
                  className={`format-tab ${format === f.value ? 'active' : ''}`}
                  onClick={() => handleChange(setFormat)(f.value)}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          <div className="advanced-field">
            <label>Max Width {maxWidth > 0 ? `(${maxWidth}px)` : '(original)'}</label>
            <input
              type="range"
              min={0}
              max={4000}
              step={100}
              value={maxWidth}
              onChange={e => handleChange(setMaxWidth)(Number(e.target.value))}
            />
          </div>

          <div className="advanced-field">
            <label>Max Height {maxHeight > 0 ? `(${maxHeight}px)` : '(original)'}</label>
            <input
              type="range"
              min={0}
              max={4000}
              step={100}
              value={maxHeight}
              onChange={e => handleChange(setMaxHeight)(Number(e.target.value))}
            />
          </div>

          <div className="advanced-field checkbox">
            <label>
              <input
                type="checkbox"
                checked={stripMetadata}
                onChange={e => handleChange(setStripMetadata)(e.target.checked)}
              />
              Strip metadata (EXIF, etc.)
            </label>
          </div>
        </div>
      )}
    </div>
  );
}
