# Squash

> Privacy-first, lightning-fast image optimization — all in your browser.

[![MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

**Try it now:** [image-compression-hazel.vercel.app](https://image-compression-hazel.vercel.app)

![Screenshot placeholder — comparison slider showing original vs compressed](screenshot.png)

---

## Key Features

- **Total Privacy** — No files ever leave your device. Every byte is processed locally via WebAssembly and Web Workers.
- **High Performance** — Multi-threaded image encoding powered by OffscreenCanvas and a dedicated worker pool.
- **Professional Tooling** — Side-by-side comparison slider, real-time quality feedback, per-image dimension and format controls, and ZIP export for batch processing.
- **Modern Formats** — Convert to WebP, AVIF, JPEG, or PNG with granular quality sliders and optional metadata stripping.

---

## The Why

Most image optimizers ask you to upload files to a remote server — trading your privacy for convenience. **Squash** flips that model. It runs entirely in the browser using WebAssembly codecs and a background Web Worker, so your images never cross the network. You get desktop-class compression speeds, full format control, and a polished comparison workflow — without trusting a third party with your files.

---

## Quick Start

```sh
git clone https://github.com/faisalansari0367/squash.git
cd squash
npm install
npm run dev
```

Open `http://localhost:5173` in your browser. Drop an image and start compressing.

---

## Technology Stack

| Layer | Library |
|---|---|
| Framework | React 19 |
| Build | Vite 8 |
| State | Zustand |
| Image Encoding | OffscreenCanvas + `createImageBitmap` |
| Worker | Dedicated Web Worker (ES modules) |
| Comparison | `react-compare-slider` |
| ZIP Export | JSZip |
| Languages | TypeScript, CSS |

---

## Embed as a Plugin

Squash exposes a plugin contract so you can embed it as an image optimizer inside your own application — perfect for admin panels, CMS dashboards, or any app that needs client-side image compression.

### React Integration

Wrap the optimizer with `PluginProvider` and define your custom actions:

```tsx
import { PluginProvider, defineConfig } from 'squash/plugin';
import { ImageOptimizer } from 'squash';

function AdminPanel() {
  return (
    <PluginProvider config={defineConfig({
      actions: [
        {
          id: 'save-to-cdn',
          label: 'Save to CDN',
          variant: 'primary',
          async onProcessComplete(blob, fileName, mimeType) {
            const form = new FormData();
            form.append('file', blob, fileName);
            await fetch('/api/upload', { method: 'POST', body: form });
          },
        },
      ],
      allowedOrigin: 'https://admin.example.com',
    })}>
      <ImageOptimizer />
    </PluginProvider>
  );
}
```

### Iframe Integration (No React)

If you render Squash in an `<iframe>`, the app automatically detects the parent context and sends the compressed file via `postMessage`. Listen on the parent side:

```ts
window.addEventListener('message', (e) => {
  if (e.data?.channel !== 'squash:optimizer') return;
  // Always verify origin
  if (e.origin !== 'https://squash.vercel.app') return;

  const { type, payload } = e.data;
  if (type === 'COMPLETE' && payload.blob) {
    // payload.blob, payload.fileName, payload.mimeType
    uploadToCdn(payload.blob, payload.fileName);
  }
});
```

### Plugin Contract

| Field | Type | Description |
|---|---|---|
| `actions` | `CustomAction[]` | Buttons shown instead of "Download" when embedded |
| `allowedOrigin` | `string` | Restrict postMessage to this origin (`'*'` for any) |
| `themeOverride` | `ThemeOverride` | CSS variable overrides to match host branding |
| `hooks` | `Hooks` | Lifecycle hooks: `beforeOptimize`, `afterOptimize` |

## Contribution & Feedback

Squash is open-source and welcomes contributors. If you find a bug, have an idea, or want to improve the codebase:

- Open an [issue](https://github.com/faisalansari0367/squash/issues) for bugs or feature requests.
- Submit a pull request — the codebase is intentionally small and surgical.
- Suggesting a feature? Consider opening a discussion first to align on the approach.

All contributions are governed by the [MIT License](LICENSE).
