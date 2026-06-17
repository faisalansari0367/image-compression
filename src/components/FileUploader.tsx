import { useRef, useCallback, useEffect } from 'react';
import { useStore, filesFromDrop } from '../store/useStore';

export default function FileUploader() {
  const inputRef = useRef<HTMLInputElement>(null);
  const folderInputRef = useRef<HTMLInputElement>(null);
  const addAssets = useStore(s => s.addAssets);

  useEffect(() => {
    const el = folderInputRef.current;
    if (el) {
      el.setAttribute('webkitdirectory', '');
      el.setAttribute('directory', '');
    }
  }, []);

  const handleFiles = useCallback(
    (fileList: FileList) => {
      const entries = Array.from(fileList).map(file => ({
        file,
        relativePath: (file as any).webkitRelativePath || undefined,
      }));
      addAssets(entries);
    },
    [addAssets]
  );

  const handleDrop = useCallback(
    async (e: React.DragEvent) => {
      e.preventDefault();
      const files = await filesFromDrop(e.dataTransfer);
      if (files.length > 0) {
        addAssets(files);
      }
    },
    [addAssets]
  );

  const handleDragOver = (e: React.DragEvent) => e.preventDefault();

  const openFiles = useCallback((e: React.MouseEvent) => {
    e.stopPropagation();
    inputRef.current?.click();
  }, []);

  const openFolder = useCallback((e: React.MouseEvent) => {
    e.stopPropagation();
    folderInputRef.current?.click();
  }, []);

  return (
    <div
      className="uploader"
      onDrop={handleDrop}
      onDragOver={handleDragOver}
      onClick={openFiles}
    >
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        multiple
        hidden
        onChange={e => e.target.files && handleFiles(e.target.files)}
      />
      <input
        ref={folderInputRef}
        type="file"
        multiple
        hidden
        onChange={e => e.target.files && handleFiles(e.target.files)}
      />

      <div className="uploader-content">
        <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
          <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4M17 8l-5-5-5 5M12 3v12" />
        </svg>
        <p className="uploader-title">Drop images here</p>
        <p className="uploader-hint">or click to select files</p>
        <div className="uploader-actions">
          <button type="button" className="btn btn-secondary" onClick={openFiles}>
            Select Files
          </button>
          <button type="button" className="btn btn-secondary" onClick={openFolder}>
            Select Folder
          </button>
        </div>
        <p className="uploader-formats">Supports PNG, JPEG, WebP, AVIF, SVG</p>
      </div>
    </div>
  );
}
