import { GoogleGenAI } from "@google/genai";

export async function generateSubtitlesFromAudio(audioBase64: string, lyrics: string): Promise<string> {
  if (!process.env.API_KEY) {
    throw new Error("API Key is missing. Please set it in the environment.");
  }

  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  
  // Prompt engineering for precise subtitle generation
  const systemInstruction = `
    You are an expert subtitle editor. Your task is to synchronize the provided song lyrics with the audio.
    
    Rules:
    1. Output strictly in SRT (SubRip) format.
    2. Do NOT include any conversational text, code blocks (markdown), or headers. Output ONLY the raw SRT content.
    3. Listen carefully to the audio to determine the exact start and end times for each line of the lyrics.
    4. Timestamps MUST be in the FULL format: HH:MM:SS,mmm --> HH:MM:SS,mmm.
       - IMPORTANT: You MUST include the HOUR field, even if it is 00.
       - CORRECT Example: 00:00:45,000 (0 hours, 0 minutes, 45 seconds)
       - INCORRECT Example: 00:45,000 (Missing hour field)
       - Always use a COMMA for the decimal separator between seconds and milliseconds. DO NOT use a colon.
       - Watch for time rollovers: 1 minute is 00:01:00,000.
       - CRITICAL: Do NOT write 01:00:000 for 1 minute. That is 1 hour. Use 00:01:00,000.
    5. If the lyrics provided differ slightly from the audio, prioritize what is heard in the audio but try to match the lyrics text provided.
  `;

  const prompt = `
    Here are the lyrics for the song:
    
    ${lyrics}
    
    Please generate the synchronized SRT subtitles for the attached audio file.
  `;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: 'audio/wav',
              data: audioBase64
            }
          },
          {
            text: prompt
          }
        ]
      },
      config: {
        systemInstruction: systemInstruction,
        temperature: 0.2, // Low temperature for more deterministic/precise timing
      }
    });

    const text = response.text;
    if (!text) throw new Error("No content generated");

    // Clean up potential markdown code blocks if the model disobeys slightly
    const cleanedText = text.replace(/```srt/g, '').replace(/```/g, '').trim();
    
    return cleanedText;

  } catch (error) {
    console.error("Gemini API Error:", error);
    throw error;
  }
}