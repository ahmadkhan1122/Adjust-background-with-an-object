import React, { useState, useEffect } from 'react';

const PROGRESS_STEPS = [
  'Analyzing image composition...',
  'Isolating object and refining mask...',
  'Mapping scene perspective & lighting...',
  'Casting realistic shadows & reflections...',
  'Harmonizing color & texture...',
  'Finalizing photorealistic details...'
];

const STEP_DURATION_MS = 2800;
const TOTAL_DURATION_MS = PROGRESS_STEPS.length * STEP_DURATION_MS;

const Spinner: React.FC = () => {
  const [currentStepIndex, setCurrentStepIndex] = useState(0);
  const [progress, setProgress] = useState(0);

  // Effect for updating the text steps
  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentStepIndex((prevIndex) => Math.min(prevIndex + 1, PROGRESS_STEPS.length - 1));
    }, STEP_DURATION_MS);

    return () => clearInterval(interval);
  }, []);

  // Effect for animating the progress bar percentage
  useEffect(() => {
    let animationFrameId: number;
    let startTime: number;

    const animate = (timestamp: number) => {
      if (startTime === undefined) {
        startTime = timestamp;
      }
      const elapsed = timestamp - startTime;
      
      // Calculate progress, capping at 99 to feel more authentic
      const progressFraction = Math.min(elapsed / TOTAL_DURATION_MS, 1);
      const currentProgress = Math.min(progressFraction * 100, 99.9);
      
      setProgress(currentProgress);

      if (elapsed < TOTAL_DURATION_MS) {
        animationFrameId = requestAnimationFrame(animate);
      }
    };

    animationFrameId = requestAnimationFrame(animate);

    return () => cancelAnimationFrame(animationFrameId);
  }, []);
  
  const displayProgress = Math.floor(progress);

  return (
    <div className="flex flex-col items-center justify-center gap-6 animate-fade-in w-full max-w-md mx-auto">
      <div className="w-full text-center">
        <p 
          className="text-lg text-gray-300 font-medium transition-opacity duration-500 mb-4 h-6" 
          aria-live="polite"
        >
          {PROGRESS_STEPS[currentStepIndex]}
        </p>
        <div
          className="w-full bg-gray-800 rounded-full h-6 border-2 border-gray-700 shadow-inner relative overflow-hidden"
          role="progressbar"
          aria-label="Image generation progress"
          aria-valuenow={displayProgress}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <div
            className="bg-gradient-to-r from-purple-600 to-pink-600 h-full rounded-full transition-all duration-300 ease-linear"
            style={{ width: `${progress}%` }}
          ></div>
           <span className="absolute inset-0 flex items-center justify-center text-sm font-bold text-white drop-shadow">
              {displayProgress}%
            </span>
        </div>
      </div>
    </div>
  );
};

export default Spinner;
