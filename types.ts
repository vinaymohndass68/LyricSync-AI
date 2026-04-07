export interface SubtitleFile {
  srt: string;
  vtt: string;
}

export enum AppStep {
  UPLOAD = 'UPLOAD',
  LYRICS = 'LYRICS',
  PROCESSING = 'PROCESSING',
  RESULT = 'RESULT',
}

export interface ProcessingState {
  status: 'idle' | 'extracting_audio' | 'analyzing_gemini' | 'complete' | 'error';
  message?: string;
}
