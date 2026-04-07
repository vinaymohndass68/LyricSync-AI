import React, { useState } from 'react';
import { AppStep, SubtitleFile, ProcessingState } from './types';
import { StepUpload } from './components/StepUpload';
import { StepLyrics } from './components/StepLyrics';
import { StepResult } from './components/StepResult';
import { Spinner } from './components/Spinner';
import { extractAudioFromMedia, srtToVtt, normalizeSrt } from './services/audioUtils';
import { generateSubtitlesFromAudio } from './services/gemini';

export default function App() {
  const [step, setStep] = useState<AppStep>(AppStep.UPLOAD);
  const [mediaFile, setMediaFile] = useState<File | null>(null);
  const [processingState, setProcessingState] = useState<ProcessingState>({ status: 'idle' });
  const [subtitles, setSubtitles] = useState<SubtitleFile | null>(null);

  const handleFileSelected = (file: File) => {
    setMediaFile(file);
    setStep(AppStep.LYRICS);
  };

  const processLyrics = async (lyrics: string) => {
    if (!mediaFile) return;

    setStep(AppStep.PROCESSING);
    
    try {
      // 1. Extract Audio
      setProcessingState({ status: 'extracting_audio', message: 'Extracting audio from file...' });
      const audioBase64 = await extractAudioFromMedia(mediaFile);
      
      // 2. Call Gemini
      setProcessingState({ status: 'analyzing_gemini', message: 'AI is listening and syncing lyrics...' });
      const rawSrt = await generateSubtitlesFromAudio(audioBase64, lyrics);
      
      // 3. Process Result
      // Ensure timestamps are HH:MM:SS,mmm
      const srt = normalizeSrt(rawSrt);
      const vtt = srtToVtt(srt);
      
      setSubtitles({ srt, vtt });
      setStep(AppStep.RESULT);

    } catch (error) {
      console.error(error);
      setProcessingState({ 
        status: 'error', 
        message: error instanceof Error ? error.message : "An unexpected error occurred." 
      });
    }
  };

  const handleReset = () => {
    setMediaFile(null);
    setSubtitles(null);
    setStep(AppStep.UPLOAD);
    setProcessingState({ status: 'idle' });
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-900 text-slate-50">
      {/* Header */}
      <header className="p-6 border-b border-slate-800 flex items-center gap-3">
        <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
          <svg className="w-5 h-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19V6l12-3v13M9 19c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zm12-3c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zM9 10l12-3" />
          </svg>
        </div>
        <h1 className="text-xl font-bold tracking-tight">LyricSync AI</h1>
      </header>

      {/* Main Content */}
      <main className="flex-1 flex flex-col items-center justify-center p-6 w-full">
        {step === AppStep.UPLOAD && (
          <StepUpload onFileSelected={handleFileSelected} />
        )}

        {step === AppStep.LYRICS && mediaFile && (
          <StepLyrics 
            mediaFile={mediaFile} 
            onConfirm={processLyrics} 
            onBack={() => setStep(AppStep.UPLOAD)}
          />
        )}

        {step === AppStep.PROCESSING && (
          <div className="flex flex-col items-center animate-pulse">
            <div className="relative">
              <div className="absolute inset-0 bg-blue-500 blur-xl opacity-20 rounded-full"></div>
              <Spinner className="w-16 h-16 text-blue-500 relative z-10" />
            </div>
            <h3 className="mt-8 text-2xl font-semibold text-white">Processing</h3>
            <p className="text-slate-400 mt-2">{processingState.message}</p>
            {processingState.status === 'error' && (
               <button onClick={handleReset} className="mt-6 text-red-400 hover:text-red-300 underline">
                 Try Again
               </button>
            )}
          </div>
        )}

        {step === AppStep.RESULT && mediaFile && subtitles && (
          <StepResult 
            mediaFile={mediaFile} 
            subtitles={subtitles} 
            onReset={handleReset}
          />
        )}
      </main>

      {/* Footer */}
      <footer className="p-6 text-center text-slate-600 text-sm">
        Powered by Gemini 2.5 Flash • Web Audio API
      </footer>
    </div>
  );
}