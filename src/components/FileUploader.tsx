import { useRef, useCallback, useEffect, useState } from 'react';
import { useStore, filesFromDrop } from '../store/useStore';
import { trackEvent } from '../utils/analytics';

export default function FileUploader() {
  const inputRef = useRef<HTMLInputElement>(null);
  const folderInputRef = useRef<HTMLInputElement>(null);
  const addAssets = useStore(s => s.addAssets);
  const clearState = useStore(s => s.clearState);
  const [dragActive, setDragActive] = useState(false);

  useEffect(() => {
    const el = folderInputRef.current;
    if (el) {
      el.setAttribute('webkitdirectory', '');
      el.setAttribute('directory', '');
    }
  }, []);

  const handleFiles = useCallback(
    (fileList: FileList) => {
      clearState();
      const entries = Array.from(fileList).map(file => ({
        file,
        relativePath: file.webkitRelativePath || undefined,
      }));
      trackEvent('images_uploaded', {
        count: entries.length,
        totalSize: Array.from(fileList).reduce((acc, f) => acc + f.size, 0),
      });
      addAssets(entries);
    },
    [addAssets, clearState]
  );

  const handleDrop = useCallback(
    async (e: React.DragEvent) => {
      e.preventDefault();
      setDragActive(false);
      clearState();
      const files = await filesFromDrop(e.dataTransfer);
      if (files.length > 0) {
        trackEvent('images_dropped', {
          count: files.length,
          totalSize: files.reduce((acc, f) => acc + f.file.size, 0),
        });
        addAssets(files);
      }
    },
    [addAssets, clearState]
  );

  const handleDragOver = (e: React.DragEvent) => { e.preventDefault(); setDragActive(true); };
  const handleDragLeave = (e: React.DragEvent) => {
    if (e.currentTarget === e.target || !e.currentTarget.contains(e.relatedTarget as Node)) {
      setDragActive(false);
    }
  };

  const openFiles = useCallback((e: React.MouseEvent) => {
    trackEvent('file_picker_opened');
    e.stopPropagation();
    inputRef.current?.click();
  }, []);

  const openFolder = useCallback((e: React.MouseEvent) => {
    trackEvent('folder_picker_opened');
    e.stopPropagation();
    folderInputRef.current?.click();
  }, []);

  return (
    <div
      className={`uploader${dragActive ? ' drag-active' : ''}`}
      onDrop={handleDrop}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
    >
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        multiple
        hidden
        onChange={e => e.target.files && handleFiles(e.target.files)}
        onClick={e => e.stopPropagation()}
      />
      <input
        ref={folderInputRef}
        type="file"
        multiple
        hidden
        onChange={e => e.target.files && handleFiles(e.target.files)}
        onClick={e => e.stopPropagation()}
      />

      <div className="uploader-content">
        <svg className="uploader-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
          <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4M17 8l-5-5-5 5M12 3v12" />
        </svg>
        <p className="uploader-title">Drop images here</p>
        <p className="uploader-hint">or choose files to compress</p>
        <div className="uploader-actions">
          <button type="button" className="btn btn-primary" onClick={openFiles}>
            Select Files
          </button>
          <button type="button" className="btn btn-secondary" onClick={openFolder}>
            Select Folder
          </button>
        </div>
        <p className="uploader-formats">PNG · JPEG · WebP · AVIF · SVG</p>
      </div>
    </div>
  );
}
