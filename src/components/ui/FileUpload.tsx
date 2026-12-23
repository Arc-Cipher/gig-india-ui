import { useState, useRef, type ChangeEvent, type DragEvent } from 'react';
import { cn } from '@/lib/utils';
import { Upload, X, File, Image as ImageIcon, Loader2 } from 'lucide-react';

interface FileUploadProps {
  label?: string;
  hint?: string;
  error?: string;
  accept?: string;
  maxSizeBytes?: number; // default 5MB
  value?: string | null; // URL of existing file
  previewType?: 'image' | 'file';
  onFileSelect: (file: File) => Promise<string | void> | void;
  onClear?: () => void;
  className?: string;
}

export function FileUpload({
  label,
  hint = 'Max file size: 5 MB (PNG, JPG, PDF, ZIP)',
  error,
  accept = 'image/*',
  maxSizeBytes = 5 * 1024 * 1024,
  value,
  previewType = 'image',
  onFileSelect,
  onClear,
  className,
}: FileUploadProps) {
  const [isDragging, setIsDragging] = useState(false);
  const [loading, setLoading] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const [localPreview, setLocalPreview] = useState<string | null>(value || null);
  const inputRef = useRef<HTMLInputElement>(null);

  const displayError = error || localError;

  const handleFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const file = files[0];

    setLocalError(null);

    if (file.size > maxSizeBytes) {
      setLocalError(`File exceeds maximum size of ${(maxSizeBytes / (1024 * 1024)).toFixed(0)} MB`);
      return;
    }

    if (file.type.startsWith('image/')) {
      const reader = new FileReader();
      reader.onload = () => setLocalPreview(reader.result as string);
      reader.readAsDataURL(file);
    } else {
      setLocalPreview(null);
    }

    try {
      setLoading(true);
      const res = await onFileSelect(file);
      if (typeof res === 'string') {
        setLocalPreview(res);
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'File upload failed';
      setLocalError(msg);
      setLocalPreview(value || null);
    } finally {
      setLoading(false);
    }
  };

  const handleDragOver = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    handleFiles(e.dataTransfer.files);
  };

  const handleInputChange = (e: ChangeEvent<HTMLInputElement>) => {
    handleFiles(e.target.files);
  };

  const handleRemove = (e: React.MouseEvent) => {
    e.stopPropagation();
    setLocalPreview(null);
    setLocalError(null);
    if (inputRef.current) inputRef.current.value = '';
    onClear?.();
  };

  const currentSrc = localPreview || value;

  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      {label && <label className="text-xs font-medium text-neutral-700">{label}</label>}

      <div
        onClick={() => !loading && inputRef.current?.click()}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={cn(
          'upload-dropzone group relative flex flex-col items-center justify-center rounded-md border border-dashed transition-all cursor-pointer overflow-hidden p-4',
          isDragging
            ? 'is-dragging border-neutral-900 bg-neutral-100/70 ring-2 ring-neutral-900/10'
            : 'border-neutral-300 hover:border-neutral-400 bg-neutral-50/50 hover:bg-neutral-50',
          loading && 'opacity-60 cursor-wait',
          displayError && 'border-red-400 bg-red-50/20'
        )}
      >
        <input
          ref={inputRef}
          type="file"
          accept={accept}
          onChange={handleInputChange}
          className="hidden"
          disabled={loading}
        />

        {loading ? (
          <div className="flex flex-col items-center gap-2 py-4">
            <Loader2 size={20} className="animate-spin text-neutral-600" />
            <span className="text-xs font-medium text-neutral-600">Uploading file…</span>
          </div>
        ) : currentSrc && previewType === 'image' ? (
          <div className="relative w-full aspect-video max-h-48 rounded bg-neutral-100 overflow-hidden flex items-center justify-center">
            <img src={currentSrc} alt="Preview" className="w-full h-full object-cover" />
            <div className="absolute inset-0 bg-neutral-900/30 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
              <span className="rounded bg-white/90 px-2 py-1 text-[11px] font-medium text-neutral-800 backdrop-blur-xs">
                Click to change
              </span>
              {onClear && (
                <button
                  type="button"
                  onClick={handleRemove}
                  className="rounded bg-white/90 p-1 text-neutral-700 hover:text-red-600 backdrop-blur-xs"
                  title="Remove image"
                >
                  <X size={14} />
                </button>
              )}
            </div>
          </div>
        ) : currentSrc ? (
          <div className="flex items-center justify-between w-full rounded border border-neutral-200 bg-white p-2.5">
            <div className="flex items-center gap-2 truncate">
              <File size={16} className="text-neutral-500 shrink-0" />
              <span className="text-xs font-medium text-neutral-800 truncate">
                File uploaded successfully
              </span>
            </div>
            {onClear && (
              <button
                type="button"
                onClick={handleRemove}
                className="text-neutral-400 hover:text-red-600 p-1 transition-colors"
              >
                <X size={14} />
              </button>
            )}
          </div>
        ) : (
          <div className="flex flex-col items-center gap-2 text-center py-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-neutral-100 text-neutral-600 border border-neutral-200">
              <Upload size={14} />
            </div>
            <div>
              <p className="text-xs font-medium text-neutral-800">
                Click to upload <span className="font-normal text-neutral-500">or drag and drop</span>
              </p>
              <p className="text-[11px] text-neutral-400 mt-0.5">{hint}</p>
            </div>
          </div>
        )}
      </div>

      {displayError && <p className="text-xs text-red-600 mt-0.5">{displayError}</p>}
    </div>
  );
}
