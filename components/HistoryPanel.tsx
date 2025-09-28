import React from 'react';
import DownloadIcon from './icons/DownloadIcon';
import TrashIcon from './icons/TrashIcon';
import CloseIcon from './icons/CloseIcon';

interface HistoryItem {
  id: number;
  src: string;
}

interface HistoryPanelProps {
  history: HistoryItem[];
  onClose: () => void;
  onDelete: (id: number) => void;
}

const HistoryPanel: React.FC<HistoryPanelProps> = ({ history, onClose, onDelete }) => {
  return (
    <div 
      className="fixed inset-0 bg-gray-900/80 backdrop-blur-lg z-50 flex flex-col p-4 sm:p-6 lg:p-8 animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-labelledby="history-title"
    >
      <div className="flex-shrink-0 flex items-center justify-between mb-6">
        <h2 id="history-title" className="text-3xl font-bold text-gray-100">
          Image History
        </h2>
        <button
          onClick={onClose}
          className="p-2 text-gray-400 bg-white/10 rounded-full hover:bg-white/20 hover:text-white transition-colors focus:outline-none focus:ring-2 focus:ring-purple-500"
          aria-label="Close history panel"
        >
          <CloseIcon className="w-6 h-6" />
        </button>
      </div>

      <div className="flex-grow overflow-y-auto">
        {history.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-center text-gray-500">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-20 w-20 mb-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
            </svg>
            <h3 className="text-xl font-semibold text-gray-400">No Saved Images</h3>
            <p className="mt-2 max-w-sm">
              Your generated and saved images will appear here. Click the "Save" button on a result to add it to your history.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
            {history.map((item) => (
              <div key={item.id} className="group relative aspect-square rounded-lg overflow-hidden shadow-lg border-2 border-transparent hover:border-purple-500 transition-all duration-300">
                <img src={item.src} alt={`History item ${item.id}`} className="w-full h-full object-cover" />
                <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-center justify-center gap-4">
                  <a
                    href={item.src}
                    download={`blended-history-${item.id}.png`}
                    className="p-3 bg-green-600/80 text-white rounded-full hover:bg-green-600 transform hover:scale-110 transition-all"
                    aria-label="Download image"
                  >
                    <DownloadIcon className="w-6 h-6" />
                  </a>
                  <button
                    onClick={() => onDelete(item.id)}
                    className="p-3 bg-red-600/80 text-white rounded-full hover:bg-red-600 transform hover:scale-110 transition-all"
                    aria-label="Delete image from history"
                  >
                    <TrashIcon className="w-6 h-6" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default HistoryPanel;
