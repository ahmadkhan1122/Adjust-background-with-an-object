import React, { useState, useCallback, useRef, useLayoutEffect } from 'react';
import ImageUploader, { ImageUploaderHandle } from './components/ImageUploader';
import { generateBlendedImage } from './services/geminiService';
import Spinner from './components/Spinner';
import DownloadIcon from './components/icons/DownloadIcon';
import ResetIcon from './components/icons/ResetIcon';
import ErrorDisplay from './components/ErrorDisplay';
import useLocalStorage from './hooks/useLocalStorage';
import HistoryPanel from './components/HistoryPanel';
import HistoryIcon from './components/icons/HistoryIcon';
import SaveIcon from './components/icons/SaveIcon';

type Quality = 'Standard' | 'High' | 'Ultra';

interface HistoryItem {
  id: number;
  src: string;
}

const App: React.FC = () => {
  const [objectImage, setObjectImage] = useState<File | null>(null);
  const [backgroundImage, setBackgroundImage] = useState<File | null>(null);
  const [generatedImages, setGeneratedImages] = useState<string[]>([]);
  const [selectedImageIndex, setSelectedImageIndex] = useState<number>(0);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [quality, setQuality] = useState<Quality>('Standard');
  const [numVariants, setNumVariants] = useState<number>(1);
  const [isRetrying, setIsRetrying] = useState<boolean>(false);
  const [history, setHistory] = useLocalStorage<HistoryItem[]>('photoblender-history', []);
  const [showHistory, setShowHistory] = useState<boolean>(false);

  const objectUploaderRef = useRef<ImageUploaderHandle>(null);
  const backgroundUploaderRef = useRef<ImageUploaderHandle>(null);

  const handleReset = () => {
    setObjectImage(null);
    setBackgroundImage(null);
    setGeneratedImages([]);
    setSelectedImageIndex(0);
    setIsLoading(false);
    setError(null);
    setQuality('Standard');
    setNumVariants(1);
  };

  const handleGenerate = useCallback(async () => {
    setError(null);

    if (!objectImage || !backgroundImage) {
      setError('Please upload both an object and a background image.');
      return;
    }
    
    const objectUploader = objectUploaderRef.current;
    const backgroundUploader = backgroundUploaderRef.current;

    if (!objectUploader || !backgroundUploader) {
      setError('Image uploader components are not ready. Please try again.');
      return;
    }
    
    const objectImageData = await objectUploader.getCroppedImage();
    const backgroundImageData = await backgroundUploader.getCroppedImage();

    if (!objectImageData || !backgroundImageData) {
      setError('Could not process images. Please try re-uploading them.');
      return;
    }
    
    setIsLoading(true);

    try {
      const isInitialGeneration = generatedImages.length === 0;
      const variantsToRequest = isInitialGeneration ? numVariants : 1;
      const availableSlots = 4 - generatedImages.length;
      const generationCount = Math.min(variantsToRequest, availableSlots);

      if (generationCount <= 0) {
        setError("You have reached the maximum of 4 image versions.");
        setIsLoading(false);
        return;
      }

      const generationPromises = Array(generationCount).fill(0).map(() => 
        generateBlendedImage(
          objectImageData,
          backgroundImageData,
          quality
        )
      );

      const results = await Promise.all(generationPromises);
      const newImages = results.filter((img): img is string => img !== null);
      
      if (newImages.length > 0) {
        setGeneratedImages(prevImages => {
          const updatedImages = [...prevImages, ...newImages];
          setSelectedImageIndex(prevImages.length);
          return updatedImages;
        });
      } else {
        setError('The AI could not generate an image from your request. Please try with different images or adjust the quality setting.');
      }

    } catch (err) {
      console.error(err);
      if (err instanceof Error) {
        if (err.message.includes('Failed to read file')) {
             setError('Could not process one of the uploaded images. Please check the file and try again.');
        } else {
            setError(err.message);
        }
      } else {
        setError('An unknown error occurred. Please try again.');
      }
    } finally {
      setIsLoading(false);
    }
  }, [objectImage, backgroundImage, quality, numVariants, generatedImages]);

  const handleRetry = () => {
    setError(null);
    setIsRetrying(true);
  };

  useLayoutEffect(() => {
    if (isRetrying) {
      handleGenerate();
      setIsRetrying(false);
    }
  }, [isRetrying, handleGenerate]);

  const isCurrentImageSaved = (): boolean => {
    if (generatedImages.length === 0) return false;
    const currentImage = generatedImages[selectedImageIndex];
    return history.some(item => item.src === currentImage);
  };

  const handleSaveToHistory = () => {
    if (isCurrentImageSaved()) return;
    const currentImage = generatedImages[selectedImageIndex];
    const newItem: HistoryItem = { id: Date.now(), src: currentImage };
    setHistory(prevHistory => [newItem, ...prevHistory]);
  };

  const handleDeleteFromHistory = (id: number) => {
    setHistory(prevHistory => prevHistory.filter(item => item.id !== id));
  };


  const renderActionButtons = () => {
    if (error && generatedImages.length === 0 && !isLoading) {
      return null;
    }

    return (
      <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-4 flex-wrap">
        {generatedImages.length < 4 && (
            <button
            onClick={handleGenerate}
            disabled={!objectImage || !backgroundImage || isLoading}
            className="w-full sm:w-auto px-8 py-3 text-lg font-semibold text-white bg-purple-600 rounded-full shadow-lg hover:bg-purple-700 disabled:bg-gray-600 disabled:cursor-not-allowed transition-all duration-300 transform hover:scale-105 disabled:scale-100 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:ring-offset-2 focus:ring-offset-gray-900"
            >
            {isLoading 
                ? 'Generating...' 
                : generatedImages.length === 0 
                    ? `✨ Blend ${numVariants} Image${numVariants > 1 ? 's' : ''}`
                    : `✨ New Version (${generatedImages.length + 1}/4)`}
            </button>
        )}
        {(generatedImages.length > 0 || objectImage || backgroundImage) && (
             <button
             onClick={handleReset}
             className="w-full sm:w-auto flex items-center justify-center gap-2 px-6 py-3 font-semibold text-gray-300 bg-gray-700 rounded-full hover:bg-gray-600 transition-colors duration-300 focus:outline-none focus:ring-2 focus:ring-gray-500 focus:ring-offset-2 focus:ring-offset-gray-900"
           >
             <ResetIcon />
             Start Over
           </button>
        )}
         {generatedImages.length > 0 && !isLoading && (
           <>
            <a
              href={generatedImages[selectedImageIndex]}
              download={`blended-image-v${selectedImageIndex + 1}.png`}
              className="w-full sm:w-auto flex items-center justify-center gap-2 px-6 py-3 font-semibold text-white bg-green-600 rounded-full hover:bg-green-700 transition-colors duration-300 focus:outline-none focus:ring-2 focus:ring-green-500 focus:ring-offset-2 focus:ring-offset-gray-900"
            >
              <DownloadIcon />
              Download
            </a>
            <button
              onClick={handleSaveToHistory}
              disabled={isCurrentImageSaved()}
              className="w-full sm:w-auto flex items-center justify-center gap-2 px-6 py-3 font-semibold text-white bg-teal-600 rounded-full hover:bg-teal-700 disabled:bg-gray-600 disabled:cursor-not-allowed transition-colors duration-300 focus:outline-none focus:ring-2 focus:ring-teal-500 focus:ring-offset-2 focus:ring-offset-gray-900"
            >
              <SaveIcon className="h-6 w-6" />
              {isCurrentImageSaved() ? 'Saved' : 'Save to History'}
            </button>
           </>
          )}
      </div>
    )
  }
  
  const showErrorScreen = !!error && generatedImages.length === 0 && !isLoading;
  const showResultsScreen = generatedImages.length > 0 && !isLoading;
  const showLoadingScreen = isLoading;
  const showUploaderScreen = !showLoadingScreen && !showResultsScreen && !showErrorScreen;

  return (
    <div className="min-h-screen bg-gray-900 text-gray-100 flex flex-col items-center p-4 sm:p-6 lg:p-8">
      <div className="w-full max-w-5xl">
        <header className="text-center mb-8">
          <div className="relative w-full max-w-3xl mx-auto">
            <h1 className="text-4xl sm:text-5xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-pink-600">
              Adjust background with Ai
            </h1>
            <button
              onClick={() => setShowHistory(true)}
              className="absolute top-1/2 -translate-y-1/2 right-0 flex items-center gap-2 px-3 sm:px-4 py-2 text-sm font-semibold text-gray-300 bg-gray-700/50 rounded-full hover:bg-gray-600/80 transition-colors duration-300 focus:outline-none focus:ring-2 focus:ring-gray-500 focus:ring-offset-2 focus:ring-offset-gray-900"
              aria-label="Open image history"
            >
              <HistoryIcon className="w-5 h-5" />
              <span className="hidden sm:inline">History</span>
              {history.length > 0 && (
                <span className="bg-purple-600 text-white text-xs font-bold min-w-[20px] h-5 flex items-center justify-center rounded-full px-1">{history.length}</span>
              )}
            </button>
          </div>
          <p className="mt-4 text-lg text-gray-400 max-w-2xl mx-auto">
            Created with ❤️ by Ahmad
          </p>
        </header>

        <main className="bg-gray-800/50 rounded-2xl shadow-2xl p-6 sm:p-8 backdrop-blur-sm border border-gray-700">
          {error && generatedImages.length > 0 && !isLoading && (
            <div className="mb-6 p-4 bg-red-900/50 border border-red-700 text-red-300 rounded-lg text-center">
              {error}
            </div>
          )}

          <div hidden={!showUploaderScreen}>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <ImageUploader
                ref={objectUploaderRef}
                label="Object Image"
                onImageUpload={setObjectImage}
                currentFile={objectImage}
              />
              <ImageUploader
                ref={backgroundUploaderRef}
                label="Background Image"
                onImageUpload={setBackgroundImage}
                currentFile={backgroundImage}
              />
            </div>
            <div className="mt-8 grid grid-cols-1 md:grid-cols-2 gap-8 items-start">
                <div>
                  <h3 className="text-lg font-semibold text-center mb-3 text-gray-300">
                    Select Output Quality
                  </h3>
                  <div className="max-w-md mx-auto grid grid-cols-3 gap-1 rounded-full bg-gray-700/50 p-1">
                    {(['Standard', 'High', 'Ultra'] as const).map((q) => (
                      <button
                        key={q}
                        onClick={() => setQuality(q)}
                        className={`w-full px-4 py-2 text-sm font-medium rounded-full transition-all duration-300 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:ring-offset-2 focus:ring-offset-gray-800 ${
                          quality === q
                            ? 'bg-purple-600 text-white shadow-md'
                            : 'text-gray-300 hover:bg-gray-600/50'
                        }`}
                        aria-pressed={quality === q}
                      >
                        {q}
                      </button>
                    ))}
                  </div>
                </div>
                 <div>
                  <h3 className="text-lg font-semibold text-center mb-3 text-gray-300">
                      Number of Variants
                  </h3>
                  <div className="max-w-md mx-auto grid grid-cols-4 gap-1 rounded-full bg-gray-700/50 p-1">
                    {([1, 2, 3, 4] as const).map((n) => (
                      <button
                        key={n}
                        onClick={() => setNumVariants(n)}
                        className={`w-full px-4 py-2 text-sm font-medium rounded-full transition-all duration-300 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:ring-offset-2 focus:ring-offset-gray-800 ${
                          numVariants === n
                            ? 'bg-purple-600 text-white shadow-md'
                            : 'text-gray-300 hover:bg-gray-600/50'
                        }`}
                        aria-pressed={numVariants === n}
                      >
                        {n}
                      </button>
                    ))}
                  </div>
              </div>
            </div>
          </div>

          {showErrorScreen && <ErrorDisplay message={error!} onRetry={handleRetry} onReset={handleReset} />}
          
          {showLoadingScreen && (
            <div className="flex flex-col items-center justify-center min-h-[300px]">
              <Spinner />
            </div>
          )}

          {showResultsScreen && (
            <div className="flex flex-col items-center justify-center min-h-[300px]">
              <div className="w-full max-w-xl animate-fade-in">
                  <h2 className="text-2xl font-bold text-center mb-4">Generated Image</h2>
                  <img src={generatedImages[selectedImageIndex]} alt={`Generated result ${selectedImageIndex + 1}`} className="rounded-lg shadow-lg w-full" />
              
                  <div className="mt-6">
                    <h3 className="text-lg font-semibold text-center mb-3 text-gray-300">Versions</h3>
                    <div className="flex justify-center gap-3 flex-wrap bg-gray-900/30 p-3 rounded-xl">
                        {generatedImages.map((imgSrc, index) => (
                            <button
                                key={index}
                                onClick={() => setSelectedImageIndex(index)}
                                className={`w-20 h-20 rounded-full overflow-hidden border-2 transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-gray-800 ${
                                    selectedImageIndex === index 
                                    ? 'border-purple-500 scale-105 shadow-lg' 
                                    : 'border-gray-600 hover:border-purple-400'
                                }`}
                                aria-label={`View version ${index + 1}`}
                                aria-pressed={selectedImageIndex === index}
                            >
                                <img src={imgSrc} alt={`Version thumbnail ${index + 1}`} className="w-full h-full object-cover" />
                            </button>
                        ))}
                    </div>
                </div>
              </div>
            </div>
          )}

          {renderActionButtons()}
        </main>
      </div>
      {showHistory && (
        <HistoryPanel
          history={history}
          onClose={() => setShowHistory(false)}
          onDelete={handleDeleteFromHistory}
        />
      )}
    </div>
  );
};

export default App;