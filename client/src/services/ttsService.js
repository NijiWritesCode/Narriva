import { apiRequest, ApiError } from './apiClient.js';

const TTS_TIMEOUT_MS = 95000;

export async function fetchTtsMetadata(signal) {
  const response = await apiRequest('/tts/metadata', { signal });
  return response.data;
}

export async function generateSpeech({
  text,
  voice,
  model,
  style,
  speed = 1,
  pitchSemitones = 0,
  signal,
}) {
  const response = await apiRequest('/tts/generate', {
    method: 'POST',
    body: {
      text,
      voice,
      model,
      style,
      speed,
      pitchSemitones,
    },
    timeoutMs: TTS_TIMEOUT_MS,
    signal,
  });

  return response.data;
}

export function base64ToAudioBlob(base64Data, mimeType = 'audio/wav') {
  if (!base64Data || typeof base64Data !== 'string') {
    throw new ApiError('Audio payload is missing or empty', { code: 'AUDIO_DECODE_ERROR' });
  }

  try {
    const binaryString = window.atob(base64Data);
    const length = binaryString.length;
    const bytes = new Uint8Array(length);
    for (let i = 0; i < length; i += 1) {
      bytes[i] = binaryString.charCodeAt(i);
    }
    return new Blob([bytes], { type: mimeType });
  } catch {
    throw new ApiError('Failed to decode generated audio data', {
      code: 'AUDIO_DECODE_ERROR',
    });
  }
}
