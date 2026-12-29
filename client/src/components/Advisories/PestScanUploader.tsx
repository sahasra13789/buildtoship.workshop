import React, { useRef, useState } from 'react';
import { ImagePlus, Trash2 } from 'lucide-react';

const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_BYTES = 8 * 1024 * 1024;

interface PestScanUploaderProps {
  file: File | null;
  onChange: (file: File | null) => void;
}

export function PestScanUploader({ file, onChange }: PestScanUploaderProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [dragActive, setDragActive] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  const handleFile = (candidate: File | null) => {
    setError(null);
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
      setPreviewUrl(null);
    }

    if (!candidate) {
      onChange(null);
      return;
    }

    if (!ALLOWED_TYPES.includes(candidate.type)) {
      setError('Only JPEG, PNG, and WEBP images are allowed.');
      onChange(null);
      return;
    }

    if (candidate.size > MAX_BYTES) {
      setError('Image size must be 8 MB or smaller.');
      onChange(null);
      return;
    }

    setPreviewUrl(URL.createObjectURL(candidate));
    onChange(candidate);
  };

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragActive(false);
    const dropped = e.dataTransfer.files?.[0] ?? null;
    handleFile(dropped);
  };

  return (
    <div className="space-y-2">
      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        capture="environment"
        className="hidden"
        onChange={(e) => handleFile(e.target.files?.[0] ?? null)}
      />

      {file && previewUrl ? (
        <div className="relative overflow-hidden rounded-xl border border-slate-200 bg-slate-100">
          <img
            src={previewUrl}
            alt="Plant scan preview"
            className="max-h-72 w-full object-contain"
          />
          <div className="flex items-center justify-between border-t border-slate-200 bg-white px-3 py-2 text-xs">
            <span className="truncate font-medium text-slate-700">
              {file.name} ({(file.size / 1024 / 1024).toFixed(2)} MB)
            </span>
            <button
              type="button"
              onClick={() => handleFile(null)}
              className="inline-flex items-center gap-1 font-medium text-red-600 hover:text-red-700"
            >
              <Trash2 className="h-3.5 w-3.5" /> Remove
            </button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          onDragOver={(e) => {
            e.preventDefault();
            setDragActive(true);
          }}
          onDragLeave={() => setDragActive(false)}
          onDrop={onDrop}
          className={`flex w-full flex-col items-center justify-center rounded-xl border-2 border-dashed px-6 py-10 text-center transition ${
            dragActive
              ? 'border-brand-600 bg-brand-50'
              : 'border-slate-300 bg-slate-50 hover:border-brand-500 hover:bg-brand-50/40'
          }`}
        >
          <ImagePlus className="mb-2 h-8 w-8 text-brand-700" />
          <p className="text-sm font-semibold text-slate-800">
            Drop plant/leaf photo here or click to upload
          </p>
          <p className="mt-1 text-xs text-slate-500">
            JPEG, PNG, or WEBP up to 8 MB (supports mobile camera capture)
          </p>
        </button>
      )}

      {error ? <p className="text-xs font-medium text-red-600">{error}</p> : null}
    </div>
  );
}

