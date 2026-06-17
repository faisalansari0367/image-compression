import FileUploader from './components/FileUploader';
import AssetList from './components/AssetList';
import CompareView from './components/CompareSlider';
import QualitySlider from './components/QualitySlider';
import MetricsBadge from './components/MetricsBadge';
import ExportButton from './components/ExportButton';
import AdvancedSettings from './components/AdvancedSettings';
import { useStore } from './store/useStore';
import './App.css';

export default function App() {
  const assets = useStore(s => s.assets);
  const resetAll = useStore(s => s.resetAll);
  const hasAssets = assets.length > 0;

  return (
    <div className="app">
      <header className="app-header">
        <h1 className="app-title">Compressia</h1>
        <p className="app-subtitle">Image optimizer — no uploads, all in-browser</p>
      </header>

      {!hasAssets ? (
        <main className="app-main landing">
          <FileUploader />
        </main>
      ) : (
        <main className="app-main workspace">
          <aside className="app-sidebar">
            <FileUploader />
            <AssetList />
            <AdvancedSettings />
            <div className="sidebar-footer">
              <button className="btn btn-ghost" onClick={resetAll}>
                Reset All
              </button>
            </div>
          </aside>

          <section className="app-content">
            <CompareView />
          </section>

          <aside className="app-controls">
            <QualitySlider />
            <MetricsBadge />
            <ExportButton />
          </aside>
        </main>
      )}
    </div>
  );
}
