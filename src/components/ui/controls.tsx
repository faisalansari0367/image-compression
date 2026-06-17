import { memo, useCallback, useRef, useState } from 'react';

/* ─── ResizeHandle ──────────────────────────────────── */

interface ResizeHandleProps {
  direction: 'vertical' | 'horizontal';
  onResize: (delta: number) => void;
}

export function ResizeHandle({ direction, onResize }: ResizeHandleProps) {
  const isDragging = useRef(false);
  const startPos = useRef(0);

  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    isDragging.current = true;
    startPos.current = direction === 'vertical' ? e.clientX : e.clientY;
    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleMouseUp);
  }, [direction, onResize]);

  const handleMouseMove = useCallback((e: MouseEvent) => {
    if (!isDragging.current) return;
    const pos = direction === 'vertical' ? e.clientX : e.clientY;
    const delta = pos - startPos.current;
    startPos.current = pos;
    onResize(delta);
  }, [direction, onResize]);

  const handleMouseUp = useCallback(() => {
    isDragging.current = false;
    document.removeEventListener('mousemove', handleMouseMove);
    document.removeEventListener('mouseup', handleMouseUp);
  }, [handleMouseMove]);

  return (
    <div
      className={`resize-handle resize-handle-${direction}`}
      onMouseDown={handleMouseDown}
    />
  );
}

/* ─── PanelSection ─────────────────────────────────── */

export function PanelSection({
  title,
  children,
  defaultOpen = true,
}: {
  title: string;
  children: React.ReactNode;
  defaultOpen?: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <div className="panel-section">
      <button
        className="panel-section-toggle"
        onClick={() => setOpen(o => !o)}
        aria-label={`Toggle ${title}`}
      >
        <svg
          width="14"
          height="14"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          style={{ transform: open ? 'rotate(90deg)' : 'rotate(0deg)', transition: 'transform 0.15s' }}
        >
          <path d="M9 18l6-6-6-6" />
        </svg>
        <span>{title}</span>
      </button>
      <div className={`panel-section-body${open ? ' open' : ''}`}>{children}</div>
    </div>
  );
}

/* ─── LabelledSlider ────────────────────────────────── */

interface LabelledSliderProps {
  label: string;
  value: number;
  min?: number;
  max: number;
  step?: number;
  unit?: string;
  displayValue?: string;
  onChange: (value: number) => void;
  onCommit?: () => void;
}

export const LabelledSlider = memo(function LabelledSlider({
  label,
  value,
  min = 0,
  max,
  step = 1,
  unit = '',
  displayValue,
  onChange,
  onCommit,
}: LabelledSliderProps) {
  const pct = max > min ? ((value - min) / (max - min)) * 100 : 0;
  const commitRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const handleChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      onChange(Number(e.target.value));
      if (commitRef.current) clearTimeout(commitRef.current);
      commitRef.current = setTimeout(() => onCommit?.(), 200);
    },
    [onChange, onCommit]
  );

  const handlePointerUp = useCallback(() => {
    if (commitRef.current) clearTimeout(commitRef.current);
    onCommit?.();
  }, [onCommit]);

  return (
    <div className="ls">
      <div className="ls-header">
        <span className="ls-label">{label}</span>
        <span className="ls-value">
          {displayValue ?? value}
          {unit}
        </span>
      </div>
      <div className="ls-track-wrap">
        <input
          type="range"
          min={min}
          max={max}
          step={step}
          value={value}
          onChange={handleChange}
          onPointerUp={handlePointerUp}
          className="ls-input"
          aria-label={label}
          style={{
            background: `linear-gradient(to right, var(--accent) 0%, var(--accent) ${pct}%, var(--border) ${pct}%, var(--border) 100%)`,
          }}
        />
      </div>
    </div>
  );
});

/* ─── PillGroup ─────────────────────────────────────── */

interface PillGroupProps<T extends string> {
  label: string;
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
}

export function PillGroup<T extends string>({
  label,
  options,
  value,
  onChange,
}: PillGroupProps<T>) {
  return (
    <div className="pill-group">
      <span className="pill-group-label">{label}</span>
      <div className="pill-group-btns" role="radiogroup" aria-label={label}>
        {options.map(o => (
          <button
            key={o.value}
            role="radio"
            aria-checked={value === o.value}
            className={`pill-btn ${value === o.value ? 'active' : ''}`}
            onClick={() => onChange(o.value)}
          >
            {o.label}
          </button>
        ))}
      </div>
    </div>
  );
}
