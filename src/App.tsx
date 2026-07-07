import { useState, useCallback } from 'react';
import { Analytics } from '@vercel/analytics/react';
import FileUploader from './components/FileUploader';
import AssetList from './components/AssetList';
import CompareView from './components/CompareSlider';
import QualitySlider from './components/QualitySlider';
import MetricsBadge from './components/MetricsBadge';
import ExportButton from './components/ExportButton';
import AdvancedSettings from './components/AdvancedSettings';
import { ResizeHandle } from './components/ui/controls';
import { useStore } from './store/useStore';
import './App.css';

const MIN_SIDEBAR = 180;
const MAX_SIDEBAR = 400;
const MIN_CONTROLS = 160;
const MAX_CONTROLS = 400;
const MIN_ASSETS_HEIGHT = 80;
const MAX_ASSETS_HEIGHT = 500;

const SAMPLE_URL = 'https://picsum.photos/1920/1080';

const FEATURES = [
  { title: 'Private', desc: 'Everything runs in your browser. No files are ever uploaded to a server — your images never leave your machine.' },
  { title: 'Fast', desc: 'Powered by WebAssembly-based image codecs for near-instant compression. Batch process hundreds of images in seconds.' },
  { title: 'Modern Formats', desc: 'Convert to WebP, AVIF, and JPEG with full control over quality, dimensions, and metadata stripping.' },
];

export default function App() {
  const assets = useStore(s => s.assets);
  const resetAll = useStore(s => s.resetAll);
  const addAssets = useStore(s => s.addAssets);
  const hasAssets = assets.length > 0;

  const [loadingSample, setLoadingSample] = useState(false);

  const [sidebarWidth, setSidebarWidth] = useState(260);
  const [controlsWidth, setControlsWidth] = useState(240);
  const [assetListHeight, setAssetListHeight] = useState(200);

  const onResizeSidebar = useCallback((delta: number) => {
    setSidebarWidth(w => Math.min(MAX_SIDEBAR, Math.max(MIN_SIDEBAR, w + delta)));
  }, []);

  const onResizeControls = useCallback((delta: number) => {
    setControlsWidth(w => Math.min(MAX_CONTROLS, Math.max(MIN_CONTROLS, w - delta)));
  }, []);

  const onResizeAssetList = useCallback((delta: number) => {
    setAssetListHeight(h => Math.min(MAX_ASSETS_HEIGHT, Math.max(MIN_ASSETS_HEIGHT, h + delta)));
  }, []);

  const loadSample = useCallback(async () => {
    setLoadingSample(true);
    try {
      const res = await fetch(SAMPLE_URL);
      const blob = await res.blob();
      const file = new File([blob], 'sample.jpg', { type: 'image/jpeg' });
      await addAssets([{ file }]);
    } finally {
      setLoadingSample(false);
    }
  }, [addAssets]);

  return (
    <>
      <Analytics />
      <div className="app">
        <header className="app-header">
        <div className="app-header-inner">
          <img src="/favicon.svg" alt="" width="22" height="22" className="app-logo" />
          <h1 className="app-title">Squash</h1>
        </div>
        <p className="app-subtitle">Image optimizer — no uploads, all in-browser</p>
      </header>

      {!hasAssets ? (
        <main className="app-main landing">
          <div className="landing-container">
            <FileUploader />
            <button className="btn-sample" onClick={loadSample} disabled={loadingSample}>
              {loadingSample ? 'Loading…' : 'Try with a sample image'}
            </button>
            <div className="features">
              {FEATURES.map(f => (
                <div key={f.title} className="feature-card">
                  <h3 className="feature-title">{f.title}</h3>
                  <p className="feature-desc">{f.desc}</p>
                </div>
              ))}
            </div>
          </div>
          <div className="landing-footer">
            <span>v0.1.0</span>
            <a href="https://github.com/faisalansari0367/squash" target="_blank" rel="noopener noreferrer">GitHub</a>
          </div>
        </main>
      ) : (
        <main className="app-main workspace">
          <aside className="app-sidebar" style={{ width: sidebarWidth, minWidth: MIN_SIDEBAR }}>
            <FileUploader />
            <AssetList maxHeight={assetListHeight} />
            <ResizeHandle direction="horizontal" onResize={onResizeAssetList} />
            <div className="sidebar-bottom">
              <AdvancedSettings />
              <div className="sidebar-footer">
              <button className="btn btn-ghost" onClick={resetAll}>
                Reset All
              </button>
            </div>
            </div>
          </aside>

          <ResizeHandle direction="vertical" onResize={onResizeSidebar} />

          <section className="app-content">
            <CompareView />
          </section>

          <ResizeHandle direction="vertical" onResize={onResizeControls} />

          <aside className="app-controls" style={{ width: controlsWidth, minWidth: MIN_CONTROLS }}>
            <QualitySlider />
            <MetricsBadge />
            <ExportButton />
          </aside>
        </main>
      )}
      </div>
    </>
  );
}
