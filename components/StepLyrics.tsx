import React, { useState } from 'react';

interface StepLyricsProps {
  mediaFile: File;
  onConfirm: (lyrics: string) => void;
  onBack: () => void;
}

export const StepLyrics: React.FC<StepLyricsProps> = ({ mediaFile, onConfirm, onBack }) => {
  const [lyrics, setLyrics] = useState('');
  const isVideo = mediaFile.type.startsWith('video/');

  const handleSubmit = () => {
    if (!lyrics.trim()) {
      alert("Please enter some lyrics first.");
      return;
    }
    onConfirm(lyrics);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if(!file) return;

      const reader = new FileReader();
      reader.onload = (event) => {
          setLyrics(event.target?.result as string || '');
      };
      reader.readAsText(file);
  }

  return (
    <div className="w-full max-w-4xl mx-auto">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-bold text-white">Add Lyrics</h2>
        <button onClick={onBack} className="text-slate-400 hover:text-white transition-colors">
          Change File
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {/* Preview Column */}
        <div className="flex flex-col gap-4">
          <div className="bg-slate-800 rounded-xl overflow-hidden aspect-video shadow-lg relative flex items-center justify-center group">
            <video 
              src={URL.createObjectURL(mediaFile)} 
              controls 
              className={`w-full h-full ${isVideo ? 'object-contain' : 'h-16 w-full px-4'}`}
            />
            {!isVideo && (
               <div className="absolute inset-0 pointer-events-none flex flex-col items-center justify-center opacity-30 pb-12">
                   <svg className="w-20 h-20 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                     <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 19V6l12-3v13M9 19c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zm12-3c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zM9 10l12-3" />
                   </svg>
                   <span className="text-slate-400 text-sm mt-2">Audio Only Preview</span>
               </div>
            )}
          </div>
          <div className="bg-slate-900/50 p-4 rounded-lg border border-slate-700">
            <p className="text-sm text-slate-400 mb-1">Selected File:</p>
            <p className="font-mono text-blue-300 truncate">{mediaFile.name}</p>
          </div>
        </div>

        {/* Input Column */}
        <div className="flex flex-col h-full">
          <div className="flex justify-between items-center mb-2">
            <label className="text-slate-300 font-medium">Paste Lyrics</label>
             <label className="text-xs text-blue-400 cursor-pointer hover:text-blue-300">
                Upload .txt
                <input type="file" accept=".txt" onChange={handleFileUpload} className="hidden" />
             </label>
          </div>
          <textarea 
            className="flex-1 w-full bg-slate-800 border-2 border-slate-700 rounded-xl p-4 text-slate-200 focus:border-blue-500 focus:outline-none resize-none min-h-[300px] font-sans leading-relaxed"
            placeholder="Paste your lyrics here...&#10;&#10;Line 1&#10;Line 2..."
            value={lyrics}
            onChange={(e) => setLyrics(e.target.value)}
          />
          <button 
            onClick={handleSubmit}
            className="mt-4 w-full bg-blue-600 hover:bg-blue-500 text-white font-bold py-3 px-6 rounded-xl transition-colors shadow-lg shadow-blue-900/20"
          >
            Generate Subtitles
          </button>
        </div>
      </div>
    </div>
  );
};