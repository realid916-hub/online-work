import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, RotateCcw, X, ZoomIn, ZoomOut } from 'lucide-react';

interface ZoomableImageLightboxProps {
  title: string;
  images: string[];
  index: number;
  onIndexChange: (nextIndex: number) => void;
  onClose: () => void;
}

const MIN_ZOOM = 1;
const MAX_ZOOM = 4;
const ZOOM_STEP = 0.5;

export function ZoomableImageLightbox({
  title,
  images,
  index,
  onIndexChange,
  onClose,
}: ZoomableImageLightboxProps) {
  const [zoom, setZoom] = useState(1);

  const safeIdx = Math.min(Math.max(0, index), Math.max(0, images.length - 1));
  const activeSrc = images[safeIdx];

  useEffect(() => {
    setZoom(1);
  }, [safeIdx]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === '+' || e.key === '=') {
        setZoom((z) => Math.min(MAX_ZOOM, +(z + ZOOM_STEP).toFixed(2)));
      }
      if (e.key === '-') {
        setZoom((z) => Math.max(MIN_ZOOM, +(z - ZOOM_STEP).toFixed(2)));
      }
      if (e.key === '0') setZoom(1);
      if (images.length > 1 && e.key === 'ArrowLeft') {
        onIndexChange((safeIdx - 1 + images.length) % images.length);
      }
      if (images.length > 1 && e.key === 'ArrowRight') {
        onIndexChange((safeIdx + 1) % images.length);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [images.length, onClose, onIndexChange, safeIdx]);

  if (!activeSrc) return null;

  const isZoomed = zoom > 1;

  return (
    <div
      className="fixed inset-0 z-[70] bg-slate-950/95 flex flex-col"
      role="dialog"
      aria-modal="true"
      aria-label="Zoomable job photo viewer"
    >
      {/* Top Toolbar */}
      <div className="shrink-0 px-3 sm:px-5 py-3 border-b border-slate-800 bg-slate-950/95 flex flex-wrap items-center justify-between gap-2 text-white">
        <div className="min-w-0 flex-1 pr-2">
          <p className="text-xs sm:text-sm font-semibold truncate">
            {title} ({safeIdx + 1} / {images.length})
          </p>
          <p className="text-[11px] text-slate-400">
            {isZoomed
              ? 'Scroll or drag to pan around the circular · জুম করা হয়েছে, স্লাইড করে পড়ুন'
              : 'Use Zoom + or double-tap photo to read small text'}
          </p>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            disabled={zoom <= MIN_ZOOM}
            onClick={() => setZoom((z) => Math.max(MIN_ZOOM, +(z - ZOOM_STEP).toFixed(2)))}
            aria-label="Zoom out"
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-white text-xs font-semibold cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <ZoomOut className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Zoom -</span>
          </button>

          <span className="px-2 py-1 text-xs font-mono-tabular font-semibold text-emerald-300 min-w-[3.2rem] text-center">
            {Math.round(zoom * 100)}%
          </span>

          <button
            type="button"
            disabled={zoom >= MAX_ZOOM}
            onClick={() => setZoom((z) => Math.min(MAX_ZOOM, +(z + ZOOM_STEP).toFixed(2)))}
            aria-label="Zoom in"
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-semibold cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <ZoomIn className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Zoom +</span>
          </button>

          <button
            type="button"
            disabled={zoom === 1}
            onClick={() => setZoom(1)}
            aria-label="Reset zoom"
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-white text-xs font-semibold cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Reset</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close fullscreen photo"
            className="w-8 h-8 sm:w-9 sm:h-9 ml-1 rounded-lg bg-slate-800 hover:bg-red-600 text-white flex items-center justify-center cursor-pointer transition-colors"
          >
            <X className="w-4 h-4 sm:w-5 sm:h-5" />
          </button>
        </div>
      </div>

      {/* Scrollable Pan Canvas */}
      <div className="relative flex-1 min-h-0">
        <div
          className={`w-full h-full overflow-auto overscroll-contain p-3 sm:p-6 ${
            isZoomed ? 'flex items-start justify-start' : 'flex items-center justify-center'
          }`}
        >
          <img
            src={activeSrc}
            alt={`${title} enlarged view ${safeIdx + 1}`}
            onDoubleClick={() => setZoom((z) => (z > 1 ? 1 : 2))}
            style={
              isZoomed
                ? {
                    width: `${zoom * 100}%`,
                    maxWidth: 'none',
                    height: 'auto',
                  }
                : undefined
            }
            className={
              isZoomed
                ? 'rounded-lg bg-white select-none cursor-zoom-out shrink-0'
                : 'max-h-full max-w-full object-contain rounded-lg bg-white select-none cursor-zoom-in'
            }
          />
        </div>

        {/* Slide Arrows */}
        {images.length > 1 && (
          <>
            <button
              type="button"
              onClick={() => onIndexChange((safeIdx - 1 + images.length) % images.length)}
              aria-label="Previous photo"
              className="fixed left-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-slate-900/85 border border-slate-700 text-white flex items-center justify-center hover:bg-slate-800 cursor-pointer shadow-lg"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={() => onIndexChange((safeIdx + 1) % images.length)}
              aria-label="Next photo"
              className="fixed right-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-slate-900/85 border border-slate-700 text-white flex items-center justify-center hover:bg-slate-800 cursor-pointer shadow-lg"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </>
        )}
      </div>
    </div>
  );
}
