import { useCallback, useRef } from 'react';
import { useStore } from '../store/useStore';
import { LabelledSlider } from './ui/controls';

export default function QualitySlider() {
  const quality = useStore(s => s.quality);
  const setQuality = useStore(s => s.setQuality);
  const reprocessSelected = useStore(s => s.reprocessSelected);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const scheduleReprocess = useCallback(() => {
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => reprocessSelected(), 250);
  }, [reprocessSelected]);

  return (
    <div className="quality-slider">
      <LabelledSlider
        label="Quality"
        value={quality}
        min={1}
        max={100}
        step={1}
        unit="%"
        onChange={setQuality}
        onCommit={scheduleReprocess}
      />
    </div>
  );
}
