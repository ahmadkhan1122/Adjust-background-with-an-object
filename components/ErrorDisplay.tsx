
import React from 'react';
import ErrorIcon from './icons/ErrorIcon';
import ResetIcon from './icons/ResetIcon';
import RetryIcon from './icons/RetryIcon';

interface ErrorDisplayProps {
  message: string;
  onRetry: () => void;
  onReset: () => void;
}

const ErrorDisplay: React.FC<ErrorDisplayProps> = ({ message, onRetry, onReset }) => {
  return (
    <div className="flex flex-col items-center justify-center min-h-[400px] bg-gray-900/30 p-8 rounded-lg border border-red-700/50 animate-fade-in text-center">
      <ErrorIcon />
      <h2 className="mt-6 text-2xl font-bold text-red-300">Generation Failed</h2>
      <p className="mt-2 max-w-md text-gray-400">
        {message}
      </p>
      <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-4">
        <button
          onClick={onRetry}
          className="w-full sm:w-auto flex items-center justify-center gap-2 px-8 py-3 text-lg font-semibold text-white bg-purple-600 rounded-full shadow-lg hover:bg-purple-700 disabled:bg-gray-600 transition-all duration-300 transform hover:scale-105 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:ring-offset-2 focus:ring-offset-gray-800"
        >
          <RetryIcon />
          Retry
        </button>
        <button
          onClick={onReset}
          className="w-full sm:w-auto flex items-center justify-center gap-2 px-6 py-3 font-semibold text-gray-300 bg-gray-700 rounded-full hover:bg-gray-600 transition-colors duration-300 focus:outline-none focus:ring-2 focus:ring-gray-500 focus:ring-offset-2 focus:ring-offset-gray-800"
        >
          <ResetIcon />
          Start Over
        </button>
      </div>
    </div>
  );
};

export default ErrorDisplay;
