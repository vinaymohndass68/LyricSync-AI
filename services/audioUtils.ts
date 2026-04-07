/**
 * Extracts audio from a video or audio file and converts it to a 16kHz Mono WAV base64 string.
 * This reduces the payload size significantly for the Gemini API.
 */
export const extractAudioFromMedia = async (mediaFile: File): Promise<string> => {
  // 1. Read file as ArrayBuffer
  const arrayBuffer = await mediaFile.arrayBuffer();

  // 2. Decode Audio Data
  const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)({
    sampleRate: 16000, // Downsample to 16kHz to save size, sufficient for voice/lyrics
  });

  const audioBuffer = await audioContext.decodeAudioData(arrayBuffer);

  // 3. Convert to WAV (Mono)
  const wavBlob = audioBufferToWav(audioBuffer);

  // 4. Convert Blob to Base64
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = reader.result as string;
      // Remove data URL prefix (e.g., "data:audio/wav;base64,")
      const base64 = result.split(',')[1];
      resolve(base64);
    };
    reader.onerror = reject;
    reader.readAsDataURL(wavBlob);
  });
};

/**
 * Encodes AudioBuffer to a WAV Blob (16-bit PCM)
 */
function audioBufferToWav(buffer: AudioBuffer): Blob {
  const numChannels = 1; // Force Mono
  const sampleRate = buffer.sampleRate;
  const format = 1; // PCM
  const bitDepth = 16;
  
  // Interleave channels (just take channel 0 for mono or mixdown)
  let data;
  if (buffer.numberOfChannels > 1) {
    // Simple mixdown
    const ch0 = buffer.getChannelData(0);
    const ch1 = buffer.getChannelData(1);
    data = new Float32Array(ch0.length);
    for (let i = 0; i < ch0.length; i++) {
      data[i] = (ch0[i] + ch1[i]) / 2;
    }
  } else {
    data = buffer.getChannelData(0);
  }

  const bytesPerSample = bitDepth / 8;
  const blockAlign = numChannels * bytesPerSample;
  const byteRate = sampleRate * blockAlign;
  const dataSize = data.length * blockAlign;
  const bufferSize = 44 + dataSize;
  
  const arrayBuffer = new ArrayBuffer(bufferSize);
  const view = new DataView(arrayBuffer);

  // RIFF identifier
  writeString(view, 0, 'RIFF');
  // RIFF chunk length
  view.setUint32(4, 36 + dataSize, true);
  // RIFF type
  writeString(view, 8, 'WAVE');
  // format chunk identifier
  writeString(view, 12, 'fmt ');
  // format chunk length
  view.setUint32(16, 16, true);
  // sample format (raw)
  view.setUint16(20, format, true);
  // channel count
  view.setUint16(22, numChannels, true);
  // sample rate
  view.setUint32(24, sampleRate, true);
  // byte rate (sample rate * block align)
  view.setUint32(28, byteRate, true);
  // block align (channel count * bytes per sample)
  view.setUint16(32, blockAlign, true);
  // bits per sample
  view.setUint16(34, bitDepth, true);
  // data chunk identifier
  writeString(view, 36, 'data');
  // data chunk length
  view.setUint32(40, dataSize, true);

  // Write PCM samples
  floatTo16BitPCM(view, 44, data);

  return new Blob([view], { type: 'audio/wav' });
}

function writeString(view: DataView, offset: number, string: string) {
  for (let i = 0; i < string.length; i++) {
    view.setUint8(offset + i, string.charCodeAt(i));
  }
}

function floatTo16BitPCM(output: DataView, offset: number, input: Float32Array) {
  for (let i = 0; i < input.length; i++, offset += 2) {
    const s = Math.max(-1, Math.min(1, input[i]));
    output.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7FFF, true);
  }
}

/**
 * Normalizes SRT timestamps to ensure strict HH:MM:SS,mmm format.
 * Robustly parses line-by-line to fix incomplete timestamps (e.g. MM:SS) or missing hours.
 */
export function normalizeSrt(srt: string): string {
  // 1. Fix AI mistake of using colon for milliseconds (e.g., 00:00:45:000 or 01:00:000)
  // Logic: If we see a colon followed by exactly 3 digits, it's milliseconds. 
  // Standard Seconds (SS) are 2 digits.
  const cleanedColonMs = srt.replace(/:(\d{3})\b/g, ',$1');

  return cleanedColonMs.split('\n').map(line => {
    // Heuristic: Check if line looks like a timestamp (contains -->)
    if (line.includes('-->') && /\d/.test(line)) {
      const parts = line.split('-->');
      if (parts.length === 2) {
        const start = fixTimestamp(parts[0].trim());
        const end = fixTimestamp(parts[1].trim());
        return `${start} --> ${end}`;
      }
    }
    return line;
  }).join('\n');
}

/**
 * Helper to parse a flexible timestamp string and enforce HH:MM:SS,mmm.
 * Uses total seconds calculation to handle overflows (e.g. 60s -> 1m).
 */
function fixTimestamp(timestamp: string): string {
  // Replace dot with comma to standardize separator
  const clean = timestamp.replace('.', ',');
  
  // Split into time and milliseconds
  let [timeStr, msStr] = clean.split(',');
  
  // Default MS to 000 if missing
  if (!msStr) msStr = '000';
  
  // Normalize milliseconds to 3 digits. 
  // Using padEnd to treat short strings as decimals (e.g. ,5 -> 500ms)
  msStr = msStr.padEnd(3, '0').slice(0, 3);
  
  // Split time into components
  const parts = timeStr.split(':').map(p => parseInt(p, 10));
  
  // Convert everything to total seconds to handle overflows (e.g. 60 seconds -> 1 min)
  let totalSeconds = 0;
  
  if (parts.length === 3) {
    // H:M:S
    totalSeconds = parts[0] * 3600 + parts[1] * 60 + parts[2];
  } else if (parts.length === 2) {
    // M:S
    totalSeconds = parts[0] * 60 + parts[1];
  } else if (parts.length === 1) {
    // S
    totalSeconds = parts[0];
  }
  
  // Recalculate H, M, S from total seconds
  const h = Math.floor(totalSeconds / 3600);
  const m = Math.floor((totalSeconds % 3600) / 60);
  const s = totalSeconds % 60;
  
  // Format to HH:MM:SS with zero padding
  const hh = h.toString().padStart(2, '0');
  const mm = m.toString().padStart(2, '0');
  const ss = s.toString().padStart(2, '0');
  
  return `${hh}:${mm}:${ss},${msStr}`;
}

/**
 * Converts SRT subtitle format to WebVTT format for browser playback
 */
export function srtToVtt(srt: string): string {
  // Ensure the SRT is normalized first (HH:MM:SS,mmm)
  const normalized = normalizeSrt(srt);
  
  // Replace commas with dots for VTT compliance (HH:MM:SS.mmm)
  const vttBody = normalized.replace(/(\d{2}:\d{2}:\d{2}),(\d{3})/g, '$1.$2');
  
  return 'WEBVTT\n\n' + vttBody;
}