import React, { useEffect, useState, useRef } from 'react';
import { SubtitleFile } from '../types';

interface StepResultProps {
  mediaFile: File;
  subtitles: SubtitleFile;
  onReset: () => void;
}

export const StepResult: React.FC<StepResultProps> = ({ mediaFile, subtitles, onReset }) => {
  const [mediaUrl, setMediaUrl] = useState<string>('');
  const [trackUrl, setTrackUrl] = useState<string>('');
  const videoRef = useRef<HTMLVideoElement>(null);
  const isVideo = mediaFile.type.startsWith('video/');

  // Manage Blob URLs with proper cleanup
  useEffect(() => {
    const mUrl = URL.createObjectURL(mediaFile);
    const tUrl = URL.createObjectURL(new Blob([subtitles.vtt], { type: 'text/vtt' }));
    
    setMediaUrl(mUrl);
    setTrackUrl(tUrl);

    // Force media reload if needed when track changes
    if (videoRef.current) {
        videoRef.current.load();
    }

    return () => {
      URL.revokeObjectURL(mUrl);
      URL.revokeObjectURL(tUrl);
    };
  }, [mediaFile, subtitles]);

  const downloadSRT = () => {
    const blob = new Blob([subtitles.srt], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${mediaFile.name.split('.')[0]}.srt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const downloadMedia = () => {
    if (!mediaUrl) return;
    const a = document.createElement('a');
    a.href = mediaUrl;
    a.download = mediaFile.name;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  return (
    <div className="w-full max-w-5xl mx-auto">
      <div className="text-center mb-8">
        <h2 className="text-3xl font-bold text-white mb-2">Sync Complete!</h2>
        <p className="text-slate-400">Preview your subtitles below.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Media Preview (Using video tag for both audio and video to support VTT overlay) */}
        <div className="lg:col-span-2 bg-black rounded-xl overflow-hidden shadow-2xl relative group flex items-center justify-center">
          {mediaUrl && (
            <>
               {!isVideo && (
                  <div className="absolute inset-0 flex items-center justify-center opacity-20 pointer-events-none">
                     <svg className="w-32 h-32 text-slate-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M9 19V6l12-3v13M9 19c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zm12-3c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zM9 10l12-3" />
                     </svg>
                  </div>
               )}
              <video 
                ref={videoRef}
                src={mediaUrl} 
                className="w-full h-full object-contain max-h-[60vh] z-10"
                controls
                crossOrigin="anonymous"
              >
                {trackUrl && (
                    <track 
                      label="English" 
                      kind="subtitles" 
                      srcLang="en" 
                      src={trackUrl} 
                      default 
                    />
                )}
                Your browser does not support the video tag.
              </video>
            </>
          )}
        </div>

        {/* Sidebar Controls */}
        <div className="flex flex-col gap-6">
          <div className="bg-slate-800 p-6 rounded-xl border border-slate-700">
            <h3 className="text-lg font-semibold text-white mb-4">Downloads</h3>
            
            <button 
              onClick={downloadSRT}
              className="w-full flex items-center justify-center gap-3 bg-slate-700 hover:bg-slate-600 text-white p-3 rounded-lg mb-3 transition-colors"
            >
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
              Download Subtitles (.srt)
            </button>

            <button 
              onClick={downloadMedia}
              className="w-full flex items-center justify-center gap-3 bg-slate-700 hover:bg-slate-600 text-white p-3 rounded-lg transition-colors"
            >
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
              </svg>
              Download Original {isVideo ? 'Video' : 'Audio'}
            </button>

            <p className="text-xs text-slate-500 mt-4 text-center">
              Tip: Download both files to the same folder to play the {isVideo ? 'video' : 'song'} with subtitles locally.
            </p>
          </div>

          <div className="bg-slate-800 p-6 rounded-xl border border-slate-700 flex-1 flex flex-col min-h-[200px]">
            <h3 className="text-lg font-semibold text-white mb-4">Subtitle Preview</h3>
            <div className="flex-1 overflow-y-auto font-mono text-sm text-slate-400 bg-slate-900 p-4 rounded-lg whitespace-pre-wrap max-h-[300px]">
              {subtitles.srt}
            </div>
          </div>

          <button 
            onClick={onReset}
            className="w-full bg-transparent border border-slate-600 text-slate-400 hover:text-white hover:border-white p-3 rounded-lg transition-colors"
          >
            Start Over
          </button>
        </div>
      </div>
    </div>
  );
};