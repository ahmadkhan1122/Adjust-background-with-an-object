import React, { useState, useEffect, useRef, useImperativeHandle, forwardRef, useCallback } from 'react';
import UploadIcon from './icons/UploadIcon';
import ZoomInIcon from './icons/ZoomInIcon';
import ZoomOutIcon from './icons/ZoomOutIcon';
import CenterFocusIcon from './icons/CenterFocusIcon';
import TuneIcon from './icons/TuneIcon';
import RevertIcon from './icons/RevertIcon';
import FitToScreenIcon from './icons/FitToScreenIcon';

// SVGs for new icons to avoid creating new files
const RotateCwIcon: React.FC<React.SVGProps<SVGSVGElement>> = (props) => (
  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" {...props}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 15.75l-2.489-2.489m0 0a3.375 3.375 0 10-4.773-4.773 3.375 3.375 0 004.774 4.774zM21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
  </svg>
);

const FlipHorizontalIcon: React.FC<React.SVGProps<SVGSVGElement>> = (props) => (
  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" {...props}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M12 17.25v-10.5l4.5 5.25-4.5 5.25zm0 0H7.5m9 0h-1.5" />
    <path strokeLinecap="round" strokeLinejoin="round" d="M3 4.5h18" transform="rotate(90 12 12)" />
  </svg>
);

const RotateRightIcon: React.FC<React.SVGProps<SVGSVGElement>> = (props) => (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" {...props}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M15 15l6-6m0 0l-6-6m6 6H9a6 6 0 000 12h3" />
    </svg>
);

const ReplaceIcon: React.FC<React.SVGProps<SVGSVGElement>> = (props) => (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" {...props}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0l3.181 3.183a8.25 8.25 0 0011.664 0l3.181-3.183m-4.991-2.696L19.015 5.982m0 0l-3.182 3.182m3.182-3.182v4.992" />
    </svg>
);

const ChevronDownIcon: React.FC<React.SVGProps<SVGSVGElement>> = (props) => (
  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" {...props}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 8.25l-7.5 7.5-7.5-7.5" />
  </svg>
);


interface ImageUploaderProps {
  label: string;
  onImageUpload: (file: File | null) => void;
  currentFile: File | null;
}

export interface ImageUploaderHandle {
  getCroppedImage: () => Promise<{ data: string; mimeType: string } | null>;
}

const MAX_FILE_SIZE_MB = 20;
const MAX_FILE_SIZE_BYTES = MAX_FILE_SIZE_MB * 1024 * 1024;
const SUPPORTED_FORMATS = ['image/jpeg', 'image/png', 'image/webp'];

const ZOOM_SENSITIVITY = 0.002;
const MIN_ZOOM = 0.1;
const MAX_ZOOM = 5;

const ImageUploader = forwardRef<ImageUploaderHandle, ImageUploaderProps>(({ label, onImageUpload, currentFile }, ref) => {
  const [preview, setPreview] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [zoom, setZoom] = useState(1);
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });

  const [rotation, setRotation] = useState(0);
  const [scaleX, setScaleX] = useState(1);
  
  const [brightness, setBrightness] = useState(100);
  const [contrast, setContrast] = useState(100);
  const [saturation, setSaturation] = useState(100);
  const [showEditControls, setShowEditControls] = useState(false);

  const [showAdjustments, setShowAdjustments] = useState(true);
  const [showTransforms, setShowTransforms] = useState(true);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const containerRef = useRef<HTMLLabelElement>(null);
  const imageRef = useRef<HTMLImageElement>(null);

  const zoomToFit = useCallback(() => {
    const image = imageRef.current;
    const container = containerRef.current;
    if (!image || !container || !image.naturalWidth) return;

    const containerWidth = container.clientWidth;
    const containerHeight = container.clientHeight;
    const { naturalWidth, naturalHeight } = image;
    
    const scaleX = containerWidth / naturalWidth;
    const scaleY = containerHeight / naturalHeight;
    const newZoom = Math.min(scaleX, scaleY);
    setZoom(newZoom);
    
    // With transform-origin: center, position is the translation offset.
    // To center the image, no translation is needed initially.
    setPosition({ x: 0, y: 0 });
  }, []);

  const resetAll = useCallback((imageElement?: HTMLImageElement) => {
    const image = imageElement || imageRef.current;
    const container = containerRef.current;
    if (!image || !container || image.naturalWidth === 0) return;

    // Reset pan and zoom
    const containerWidth = container.clientWidth;
    const containerHeight = container.clientHeight;
    const { naturalWidth, naturalHeight } = image;
    const scaleXVal = containerWidth / naturalWidth;
    const scaleYVal = containerHeight / naturalHeight;
    const initialZoom = Math.min(scaleXVal, scaleYVal);
    setZoom(initialZoom);
    setPosition({ x: 0, y: 0 });

    // Reset filters
    setBrightness(100);
    setContrast(100);
    setSaturation(100);
    // Reset transforms
    setRotation(0);
    setScaleX(1);
  }, []);


  useEffect(() => {
    if (!currentFile) {
      setPreview(null);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
      return;
    }

    const objectUrl = URL.createObjectURL(currentFile);
    setPreview(objectUrl);
    setShowEditControls(false);

    return () => URL.revokeObjectURL(objectUrl);
  }, [currentFile]);

  useImperativeHandle(ref, () => ({
    async getCroppedImage() {
        const container = containerRef.current;
        const file = currentFile;

        // Capture state at the beginning to avoid race conditions.
        const { x: currentX, y: currentY } = position;
        const currentZoom = zoom;
        const currentRotation = rotation;
        const currentScaleX = scaleX;
        const currentBrightness = brightness;
        const currentContrast = contrast;
        const currentSaturation = saturation;

        if (!file || !container) {
            console.error("Missing file or container ref.");
            return null;
        }

        const containerWidth = container.clientWidth;
        const containerHeight = container.clientHeight;

        if (containerWidth <= 0 || containerHeight <= 0) {
            console.error(`Invalid container dimensions: ${containerWidth}x${containerHeight}. Cannot generate image.`);
            return null;
        }

        const originalImage = new Image();
        const objectUrl = URL.createObjectURL(file);

        try {
            await new Promise<void>((resolve, reject) => {
                originalImage.onload = () => resolve();
                originalImage.onerror = () => reject(new Error('Failed to load image for processing. It might be corrupt.'));
                originalImage.src = objectUrl;
            });

            const canvas = document.createElement('canvas');
            canvas.width = containerWidth;
            canvas.height = containerHeight;
            const ctx = canvas.getContext('2d');

            if (!ctx) {
                console.error("Could not get 2D context from canvas.");
                return null;
            }

            ctx.fillStyle = '#000';
            ctx.fillRect(0, 0, canvas.width, canvas.height);

            ctx.save();

            ctx.filter = `brightness(${currentBrightness}%) contrast(${currentContrast}%) saturate(${currentSaturation}%)`;

            ctx.translate(canvas.width / 2, canvas.height / 2);
            ctx.translate(currentX, currentY);
            ctx.scale(currentZoom, currentZoom);
            ctx.scale(currentScaleX, 1);
            ctx.rotate(currentRotation * Math.PI / 180);

            ctx.drawImage(
                originalImage,
                -originalImage.naturalWidth / 2,
                -originalImage.naturalHeight / 2,
                originalImage.naturalWidth,
                originalImage.naturalHeight
            );

            ctx.restore();

            const outputMimeType = 'image/jpeg';
            const dataUrl = canvas.toDataURL(outputMimeType, 0.95);

            if (!dataUrl || dataUrl === 'data:,') {
                console.error("Canvas generated an empty data URL.");
                return null;
            }

            const base64Data = dataUrl.split(',')[1];

            if (!base64Data) {
                console.error("Could not extract base64 data from data URL.");
                return null;
            }

            return { data: base64Data, mimeType: outputMimeType };

        } catch (error) {
            console.error("Error during getCroppedImage execution:", error);
            return null; // Ensure we return null on any error.
        } finally {
            URL.revokeObjectURL(objectUrl); // Ensure the object URL is always revoked.
        }
    }
  }));

  const validateFile = (file: File | null): boolean => {
    if (!file) return false;
    if (!SUPPORTED_FORMATS.includes(file.type)) {
      setError(`Invalid format. Use JPEG, PNG, or WEBP.`);
      onImageUpload(null);
      return false;
    }
    if (file.size > MAX_FILE_SIZE_BYTES) {
      setError(`File too large. Max size is ${MAX_FILE_SIZE_MB}MB.`);
      onImageUpload(null);
      return false;
    }
    setError(null);
    return true;
  };

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0] || null;
    if (validateFile(file)) {
      onImageUpload(file);
    }
  };
  
  const handleDrop = (event: React.DragEvent<HTMLLabelElement>) => {
    event.preventDefault();
    event.currentTarget.classList.remove('border-purple-500', 'bg-gray-700/50');
    const file = event.dataTransfer.files?.[0] || null;
    if (validateFile(file)) {
        onImageUpload(file);
    }
  };

  const handleDragOver = (event: React.DragEvent<HTMLLabelElement>) => {
    event.preventDefault();
    if (preview) return;
    event.currentTarget.classList.add('border-purple-500', 'bg-gray-700/50');
  };

  const handleDragLeave = (event: React.DragEvent<HTMLLabelElement>) => {
    event.preventDefault();
    event.currentTarget.classList.remove('border-purple-500', 'bg-gray-700/50');
  };

  const handleImageLoad = (e: React.SyntheticEvent<HTMLImageElement>) => {
    resetAll(e.currentTarget);
  };
  
  const handleMouseDown = (e: React.MouseEvent<HTMLLabelElement>) => {
    e.preventDefault();
    setIsDragging(true);
    setDragStart({ x: e.clientX - position.x, y: e.clientY - position.y });
  };
  
  const handleMouseMove = (e: React.MouseEvent<HTMLLabelElement>) => {
    if (!isDragging) return;
    e.preventDefault();
    setPosition({
      x: e.clientX - dragStart.x,
      y: e.clientY - dragStart.y,
    });
  };

  const handleMouseUpOrLeave = (e: React.MouseEvent<HTMLLabelElement>) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleWheel = (e: React.WheelEvent<HTMLLabelElement>) => {
    e.preventDefault();
    const newZoom = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, zoom - e.deltaY * ZOOM_SENSITIVITY * zoom));
    const zoomRatio = newZoom / zoom;
    
    const rect = e.currentTarget.getBoundingClientRect();
    const mouseX = e.clientX - rect.left;
    const mouseY = e.clientY - rect.top;
    
    const newX = mouseX - (mouseX - position.x) * zoomRatio;
    const newY = mouseY - (mouseY - position.y) * zoomRatio;
    
    setZoom(newZoom);
    setPosition({ x: newX, y: newY });
  };

  const handleZoomClick = (factor: number) => {
    const newZoom = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, zoom * factor));
    const zoomRatio = newZoom / zoom;
    const container = containerRef.current;
    if(!container) return;

    const centerX = container.clientWidth / 2;
    const centerY = container.clientHeight / 2;
    
    const newX = centerX - (centerX - position.x) * zoomRatio;
    const newY = centerY - (centerY - position.y) * zoomRatio;
    
    setZoom(newZoom);
    setPosition({ x: newX, y: newY });
  }

  return (
    <div className="flex flex-col items-center w-full">
      <h3 className="text-xl font-semibold mb-4 text-gray-300">{label}</h3>
      <label
        ref={containerRef}
        className={`w-full h-64 border-2 border-dashed rounded-lg flex items-center justify-center cursor-pointer transition-all duration-300 relative overflow-hidden bg-gray-900/50 ${error ? 'border-red-500' : 'border-gray-600'} ${!preview ? 'hover:border-purple-400' : ''}`}
        onDrop={handleDrop}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onMouseDown={preview ? handleMouseDown : undefined}
        onMouseMove={preview ? handleMouseMove : undefined}
        onMouseUp={preview ? handleMouseUpOrLeave : undefined}
        onMouseLeave={preview ? handleMouseUpOrLeave : undefined}
        onWheel={preview ? handleWheel : undefined}
        style={{ cursor: preview ? (isDragging ? 'grabbing' : 'grab') : 'pointer' }}
      >
        {preview && !error ? (
          <>
            <img 
              ref={imageRef}
              src={preview} 
              alt="Preview" 
              className="max-w-none max-h-none"
              style={{ 
                  transform: `translate(${position.x}px, ${position.y}px) scale(${zoom}) rotate(${rotation}deg) scaleX(${scaleX})`, 
                  transformOrigin: 'center center',
                  willChange: 'transform, filter',
                  filter: `brightness(${brightness}%) contrast(${contrast}%) saturate(${saturation}%)`
              }}
              onLoad={handleImageLoad}
            />
            <div className="absolute bottom-2 right-2 flex items-center gap-1 bg-gray-900/60 backdrop-blur-sm rounded-full p-1 border border-gray-700/50">
              <button type="button" onClick={(e) => { e.preventDefault(); e.stopPropagation(); fileInputRef.current?.click(); }} className="p-1.5 text-gray-300 hover:text-white hover:bg-white/10 rounded-full transition-colors" aria-label="Replace image"><ReplaceIcon className="w-5 h-5" /></button>
              <button type="button" onClick={(e) => { e.preventDefault(); e.stopPropagation(); setShowEditControls(!showEditControls); }} className={`p-1.5 rounded-full transition-colors ${showEditControls ? 'bg-purple-600 text-white' : 'text-gray-300 hover:text-white hover:bg-white/10'}`} aria-label="Edit image"><TuneIcon className="w-5 h-5" /></button>
              <button type="button" onClick={(e) => { e.preventDefault(); e.stopPropagation(); handleZoomClick(0.8); }} className="p-1.5 text-gray-300 hover:text-white hover:bg-white/10 rounded-full transition-colors" aria-label="Zoom out"><ZoomOutIcon className="w-5 h-5" /></button>
              <button type="button" onClick={(e) => { e.preventDefault(); e.stopPropagation(); handleZoomClick(1.25); }} className="p-1.5 text-gray-300 hover:text-white hover:bg-white/10 rounded-full transition-colors" aria-label="Zoom in"><ZoomInIcon className="w-5 h-5" /></button>
              <button type="button" onClick={(e) => { e.preventDefault(); e.stopPropagation(); zoomToFit(); }} className="p-1.5 text-gray-300 hover:text-white hover:bg-white/10 rounded-full transition-colors" aria-label="Zoom to fit"><FitToScreenIcon className="w-5 h-5" /></button>
              <button type="button" onClick={(e) => { e.preventDefault(); e.stopPropagation(); resetAll(); }} className="p-1.5 text-gray-300 hover:text-white hover:bg-white/10 rounded-full transition-colors" aria-label="Reset view"><CenterFocusIcon className="w-5 h-5" /></button>
            </div>
          </>
        ) : (
          <div className="text-center text-gray-500 p-4">
            <UploadIcon className="mx-auto h-12 w-12" />
            <p className="mt-2">Drag & drop or click to upload</p>
            <p className="text-xs mt-1">Max {MAX_FILE_SIZE_MB}MB. PNG, JPG, WEBP.</p>
          </div>
        )}
        <input
          type="file"
          accept={SUPPORTED_FORMATS.join(',')}
          ref={fileInputRef}
          onChange={handleFileChange}
          className="hidden"
          aria-hidden="true"
        />
      </label>
      {preview && showEditControls && (
        <div className="w-full mt-4 bg-gray-800/70 rounded-lg p-4 border border-gray-700 space-y-2 text-sm text-gray-300 animate-fade-in">
            {/* Adjustments Section */}
            <div>
              <button
                type="button"
                onClick={() => setShowAdjustments(v => !v)}
                className="flex items-center justify-between w-full text-left font-semibold text-base p-1 rounded-md hover:bg-white/5 transition-colors"
                aria-expanded={showAdjustments}
                aria-controls={`adjustments-panel-${label}`}
              >
                <span>Adjustments</span>
                <ChevronDownIcon className={`w-5 h-5 transition-transform duration-200 ${showAdjustments ? 'rotate-180' : ''}`} />
              </button>
              {showAdjustments && (
                <div id={`adjustments-panel-${label}`} className="mt-3 space-y-3 pl-1 pr-1">
                  <div className="flex items-center gap-2">
                    <label htmlFor={`brightness-${label}`} className="w-20 shrink-0">Brightness</label>
                    <input id={`brightness-${label}`} type="range" min="0" max="200" value={brightness} onChange={(e) => setBrightness(Number(e.target.value))} className="flex-grow h-1 bg-gray-600 rounded-lg appearance-none cursor-pointer range-sm accent-purple-500" />
                    <span className="w-10 text-center text-xs">{brightness}%</span>
                    <button type="button" onClick={() => setBrightness(100)} className="p-1 text-gray-400 hover:text-white rounded-full hover:bg-white/10" aria-label="Reset brightness"><RevertIcon className="w-4 h-4" /></button>
                  </div>
                  <div className="flex items-center gap-2">
                    <label htmlFor={`contrast-${label}`} className="w-20 shrink-0">Contrast</label>
                    <input id={`contrast-${label}`} type="range" min="0" max="200" value={contrast} onChange={(e) => setContrast(Number(e.target.value))} className="flex-grow h-1 bg-gray-600 rounded-lg appearance-none cursor-pointer range-sm accent-purple-500" />
                    <span className="w-10 text-center text-xs">{contrast}%</span>
                    <button type="button" onClick={() => setContrast(100)} className="p-1 text-gray-400 hover:text-white rounded-full hover:bg-white/10" aria-label="Reset contrast"><RevertIcon className="w-4 h-4" /></button>
                  </div>
                  <div className="flex items-center gap-2">
                    <label htmlFor={`saturation-${label}`} className="w-20 shrink-0">Saturation</label>
                    <input id={`saturation-${label}`} type="range" min="0" max="200" value={saturation} onChange={(e) => setSaturation(Number(e.target.value))} className="flex-grow h-1 bg-gray-600 rounded-lg appearance-none cursor-pointer range-sm accent-purple-500" />
                    <span className="w-10 text-center text-xs">{saturation}%</span>
                    <button type="button" onClick={() => setSaturation(100)} className="p-1 text-gray-400 hover:text-white rounded-full hover:bg-white/10" aria-label="Reset saturation"><RevertIcon className="w-4 h-4" /></button>
                  </div>
                </div>
              )}
            </div>

            {/* Transform Section */}
            <div>
              <button
                type="button"
                onClick={() => setShowTransforms(v => !v)}
                className="flex items-center justify-between w-full text-left font-semibold text-base p-1 rounded-md hover:bg-white/5 transition-colors"
                aria-expanded={showTransforms}
                aria-controls={`transforms-panel-${label}`}
              >
                <span>Transform</span>
                <ChevronDownIcon className={`w-5 h-5 transition-transform duration-200 ${showTransforms ? 'rotate-180' : ''}`} />
              </button>
              {showTransforms && (
                <div id={`transforms-panel-${label}`} className="mt-3 space-y-3 pl-1 pr-1">
                  <div className="flex items-center gap-2">
                    <label htmlFor={`rotation-${label}`} className="w-20 shrink-0">Rotation</label>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setRotation(r => r - 90)}
                        className="p-1.5 bg-gray-700/80 hover:bg-gray-600/80 text-gray-300 rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-purple-500 focus:ring-offset-2 focus:ring-offset-gray-800"
                        aria-label="Rotate 90 degrees left"
                      >
                        <RevertIcon className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setRotation(r => r + 90)}
                        className="p-1.5 bg-gray-700/80 hover:bg-gray-600/80 text-gray-300 rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-purple-500 focus:ring-offset-2 focus:ring-offset-gray-800"
                        aria-label="Rotate 90 degrees right"
                      >
                        <RotateRightIcon className="w-4 h-4" />
                      </button>
                    </div>
                    <input id={`rotation-${label}`} type="range" min="-180" max="180" value={rotation} onChange={(e) => setRotation(Number(e.target.value))} className="flex-grow h-1 bg-gray-600 rounded-lg appearance-none cursor-pointer range-sm accent-purple-500" />
                    <span className="w-10 text-center text-xs">{rotation}°</span>
                    <button type="button" onClick={() => setRotation(0)} className="p-1 text-gray-400 hover:text-white rounded-full hover:bg-white/10" aria-label="Reset rotation"><RevertIcon className="w-4 h-4" /></button>
                  </div>
                  <div className="flex items-center gap-2">
                    <label className="w-20 shrink-0">Flip</label>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setScaleX(v => v * -1)}
                        className={`flex items-center gap-1.5 px-4 py-1.5 rounded-full text-sm font-medium transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:ring-offset-2 focus:ring-offset-gray-800 ${
                          scaleX === -1
                            ? 'bg-purple-600 text-white shadow-md'
                            : 'bg-gray-700/80 hover:bg-gray-600/80 text-gray-300'
                        }`}
                        aria-pressed={scaleX === -1}
                      >
                        <FlipHorizontalIcon className="w-5 h-5" />
                        <span>Horizontal</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setScaleX(1)}
                        className="p-1 text-gray-400 hover:text-white rounded-full hover:bg-white/10 transition-colors focus:outline-none focus:ring-2 focus:ring-purple-500 focus:ring-offset-2 focus:ring-offset-gray-800"
                        aria-label="Reset flip"
                      >
                        <RevertIcon className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
        </div>
      )}
      {error && <p className="mt-2 text-sm text-red-400 text-center">{error}</p>}
    </div>
  );
});

export default ImageUploader;