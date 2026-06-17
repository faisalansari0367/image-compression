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

## Contribution & Feedback

Squash is open-source and welcomes contributors. If you find a bug, have an idea, or want to improve the codebase:

- Open an [issue](https://github.com/faisalansari0367/squash/issues) for bugs or feature requests.
- Submit a pull request — the codebase is intentionally small and surgical.
- Suggesting a feature? Consider opening a discussion first to align on the approach.

All contributions are governed by the [MIT License](LICENSE).
