import { useMemo, useState, useCallback, useRef, useEffect } from 'react';
import { ReactCompareSlider } from 'react-compare-slider';
import { useStore } from '../store/useStore';

interface ViewTransform {
  zoom: number;
  panX: number;
  panY: number;
}

export default function CompareView() {
  const assets = useStore(s => s.assets);
  const selectedAssetId = useStore(s => s.selectedAssetId);
  const format = useStore(s => s.format);
  const isProcessing = useStore(s => s.isProcessing);

  const asset = assets.find(a => a.id === selectedAssetId);

  const cachedUrlRef = useRef<string | null>(null);
  const lastAssetIdRef = useRef<string | null>(null);
  const prevUrlsRef = useRef<Set<string>>(new Set());

  const compressedUrl = useMemo(() => {
    if (asset?.compressedBlob && asset.status === 'done') {
      const url = URL.createObjectURL(asset.compressedBlob);
      cachedUrlRef.current = url;
      lastAssetIdRef.current = asset.id;
      return url;
    }
    if (asset && cachedUrlRef.current && lastAssetIdRef.current === asset.id) {
      return cachedUrlRef.current;
    }
    return null;
  }, [asset?.compressedBlob, asset?.status, asset?.id]);

  useEffect(() => {
    if (compressedUrl && !prevUrlsRef.current.has(compressedUrl)) {
      for (const u of prevUrlsRef.current) {
        URL.revokeObjectURL(u);
      }
      prevUrlsRef.current = new Set([compressedUrl]);
    }
  }, [compressedUrl]);

  useEffect(() => {
    return () => {
      if (cachedUrlRef.current) URL.revokeObjectURL(cachedUrlRef.current);
      for (const u of prevUrlsRef.current) {
        if (u !== cachedUrlRef.current) URL.revokeObjectURL(u);
      }
    };
  }, []);

  const [viewTransform, setViewTransform] = useState<ViewTransform>({ zoom: 1, panX: 0, panY: 0 });
  const containerRef = useRef<HTMLDivElement>(null);
  const isDragging = useRef(false);
  const lastPos = useRef({ x: 0, y: 0 });
  const pinchRef = useRef({ dist: 0, cx: 0, cy: 0 });

  const clampZoom = (z: number) => Math.max(0.5, Math.min(5, z));

  const zoomAtPoint = useCallback((clientX: number, clientY: number, newZoom: number) => {
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return;
    const px = clientX - rect.left;
    const py = clientY - rect.top;
    setViewTransform(prev => {
      const scale = newZoom / prev.zoom;
      return {
        zoom: newZoom,
        panX: px - scale * (px - prev.panX),
        panY: py - scale * (py - prev.panY),
      };
    });
  }, []);

  const zoomStep = useCallback((dir: number) => {
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return;
    const cx = rect.width / 2;
    const cy = rect.height / 2;
    setViewTransform(prev => {
      const nz = clampZoom(prev.zoom + dir * 0.25);
      const scale = nz / prev.zoom;
      return {
        zoom: nz,
        panX: cx - scale * (cx - prev.panX),
        panY: cy - scale * (cy - prev.panY),
      };
    });
  }, []);

  const zoomIn = useCallback(() => zoomStep(1), [zoomStep]);
  const zoomOut = useCallback(() => zoomStep(-1), [zoomStep]);

  const resetZoom = useCallback(() => {
    setViewTransform({ zoom: 1, panX: 0, panY: 0 });
  }, []);

  const handleWheel = useCallback((e: React.WheelEvent) => {
    if (!(e.ctrlKey || e.metaKey)) return;
    e.preventDefault();
    const delta = -e.deltaY * 0.002;
    setViewTransform(prev => {
      const nz = clampZoom(prev.zoom + delta);
      const scale = nz / prev.zoom;
      const rect = containerRef.current?.getBoundingClientRect();
      if (!rect) return { ...prev, zoom: nz };
      const px = e.clientX - rect.left;
      const py = e.clientY - rect.top;
      return {
        zoom: nz,
        panX: px - scale * (px - prev.panX),
        panY: py - scale * (py - prev.panY),
      };
    });
  }, []);

  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    if (viewTransform.zoom <= 1) return;
    isDragging.current = true;
    lastPos.current = { x: e.clientX, y: e.clientY };
  }, [viewTransform.zoom]);

  const handleMouseMove = useCallback((e: React.MouseEvent) => {
    if (!isDragging.current) return;
    const dx = e.clientX - lastPos.current.x;
    const dy = e.clientY - lastPos.current.y;
    setViewTransform(prev => ({
      ...prev,
      panX: prev.panX + dx,
      panY: prev.panY + dy,
    }));
    lastPos.current = { x: e.clientX, y: e.clientY };
  }, []);

  const handleMouseUp = useCallback(() => {
    isDragging.current = false;
  }, []);

  const handleTouchStart = useCallback((e: React.TouchEvent) => {
    if (e.touches.length === 1) {
      isDragging.current = true;
      lastPos.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
    } else if (e.touches.length === 2) {
      isDragging.current = false;
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      pinchRef.current = {
        dist: Math.sqrt(dx * dx + dy * dy),
        cx: (e.touches[0].clientX + e.touches[1].clientX) / 2,
        cy: (e.touches[0].clientY + e.touches[1].clientY) / 2,
      };
    }
  }, []);

  const handleTouchMove = useCallback((e: React.TouchEvent) => {
    if (e.touches.length === 1 && isDragging.current) {
      e.preventDefault();
      const dx = e.touches[0].clientX - lastPos.current.x;
      const dy = e.touches[0].clientY - lastPos.current.y;
      setViewTransform(prev => ({
        ...prev,
        panX: prev.panX + dx,
        panY: prev.panY + dy,
      }));
      lastPos.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
    } else if (e.touches.length === 2) {
      e.preventDefault();
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      const dist = Math.sqrt(dx * dx + dy * dy);
      const newZoom = clampZoom(viewTransform.zoom * (dist / pinchRef.current.dist));
      const cx = (e.touches[0].clientX + e.touches[1].clientX) / 2;
      const cy = (e.touches[0].clientY + e.touches[1].clientY) / 2;
      zoomAtPoint(cx, cy, newZoom);
      pinchRef.current = { dist, cx, cy };
    }
  }, [viewTransform.zoom, zoomAtPoint]);

  const handleTouchEnd = useCallback(() => {
    isDragging.current = false;
  }, []);

  const transformStyle = viewTransform.zoom !== 1 || viewTransform.panX !== 0 || viewTransform.panY !== 0
    ? { transform: `translate(${viewTransform.panX}px, ${viewTransform.panY}px) scale(${viewTransform.zoom})`, transformOrigin: '0 0' }
    : undefined;

  const wrapperStyle = viewTransform.zoom > 1
    ? { cursor: isDragging.current ? 'grabbing' : 'grab' as const, touchAction: 'none' as const }
    : undefined;

  if (!asset) {
    return (
      <div className="compare-empty">
        <p>Upload an image to get started</p>
      </div>
    );
  }

  return (
    <div className="compare-container">
      <div
        className="compare-slider-wrapper"
        ref={containerRef}
        onWheel={handleWheel}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        style={wrapperStyle}
      >
        {compressedUrl ? (
          <ReactCompareSlider
            itemOne={
              <div style={{ width: '100%', height: '100%', ...transformStyle }}>
                <img
                  src={asset.dataUrl}
                  alt="Original"
                  draggable={false}
                  style={{ width: '100%', height: '100%', objectFit: 'contain', display: 'block', pointerEvents: 'none' }}
                />
              </div>
            }
            itemTwo={
              <div style={{ width: '100%', height: '100%', ...transformStyle }}>
                <img
                  src={compressedUrl}
                  alt="Compressed"
                  draggable={false}
                  style={{ width: '100%', height: '100%', objectFit: 'contain', display: 'block', pointerEvents: 'none' }}
                />
              </div>
            }
            defaultPosition={50}
            className="compare-slider"
            style={{ width: '100%', height: '100%' }}
          />
        ) : (
          <div className="compare-single" style={transformStyle}>
            <img
              src={asset.dataUrl}
              alt={asset.name}
              style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain' }}
            />
          </div>
        )}
        <div className={`compare-overlay${isProcessing ? ' visible' : ''}`}>
          <div className="compare-spinner" />
          <span>Optimizing...</span>
        </div>
      </div>
      <div className="compare-labels">
        <span className="compare-label left">Original</span>
        <span className="compare-label right">
          Compressed ({format.toUpperCase()})
        </span>
      </div>
      <div className="zoom-toolbar">
        <button className="zoom-btn" onClick={zoomOut} title="Zoom out" disabled={viewTransform.zoom <= 0.5}>−</button>
        <span className="zoom-pct">{Math.round(viewTransform.zoom * 100)}%</span>
        <button className="zoom-btn" onClick={zoomIn} title="Zoom in" disabled={viewTransform.zoom >= 5}>+</button>
        {viewTransform.zoom !== 1 && (
          <button className="zoom-btn zoom-reset" onClick={resetZoom} title="Reset zoom">Reset</button>
        )}
      </div>
    </div>
  );
}
