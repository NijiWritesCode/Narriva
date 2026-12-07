import { GoogleGenAI } from '@google/genai';
import { env } from '../config/env.js';
import { postProcessWavBuffer } from './audioPostProcessService.js';
import { AppError } from '../utils/AppError.js';
import { isValidModel, isValidVoice } from '../utils/ttsCatalog.js';
import { parseWavMetadata } from '../utils/wavMetadata.js';

let cachedClient = null;
let cachedKey = null;

function getGeminiClient() {
  if (!env.geminiApiKey) {
    throw new AppError(
      'Gemini API key is not configured on the server. Set GEMINI_API_KEY in server/.env.',
      503,
      'GEMINI_NOT_CONFIGURED'
    );
  }

  if (!cachedClient || cachedKey !== env.geminiApiKey) {
    cachedClient = new GoogleGenAI({
      apiKey: env.geminiApiKey,
      httpOptions: { apiVersion: 'v1beta' },
    });
    cachedKey = env.geminiApiKey;
  }

  return cachedClient;
}

function extractAudioOutput(interaction) {
  if (interaction?.output_audio?.data) {
    return {
      data: interaction.output_audio.data,
      mimeType: interaction.output_audio.mime_type || 'audio/wav',
    };
  }

  if (Array.isArray(interaction?.steps)) {
    for (let i = interaction.steps.length - 1; i >= 0; i -= 1) {
      const step = interaction.steps[i];
      if (step?.type === 'model_output' && Array.isArray(step.content)) {
        for (let j = step.content.length - 1; j >= 0; j -= 1) {
          const item = step.content[j];
          if (item?.type === 'audio' && item.data) {
            return {
              data: item.data,
              mimeType: item.mime_type || 'audio/wav',
            };
          }
        }
      }
    }
  }

  return null;
}

function mapGeminiError(error) {
  if (error instanceof AppError) {
    return error;
  }

  const status = error?.status || error?.statusCode || error?.response?.status;
  const rawMessage = String(error?.message || '');
  const lower = rawMessage.toLowerCase();

  if (
    status === 429 ||
    lower.includes('resource_exhausted') ||
    lower.includes('quota') ||
    lower.includes('rate limit')
  ) {
    return new AppError(
      'Gemini API rate limit or free-tier quota exceeded. Please wait briefly or check your Google AI Studio quota.',
      429,
      'QUOTA_EXHAUSTED'
    );
  }

  if (
    status === 401 ||
    status === 403 ||
    lower.includes('api_key_invalid') ||
    lower.includes('api key not valid') ||
    lower.includes('unauthorized') ||
    lower.includes('permission_denied')
  ) {
    return new AppError(
      'Gemini API credentials were rejected. Verify that GEMINI_API_KEY is valid and enabled for Gemini TTS.',
      401,
      'INVALID_API_KEY'
    );
  }

  if (status === 400 || lower.includes('invalid_argument')) {
    return new AppError(
      'The Gemini TTS request parameters were rejected. Check your text, voice, or narration style.',
      400,
      'GEMINI_BAD_REQUEST'
    );
  }

  if (
    error?.name === 'AbortError' ||
    lower.includes('request_timeout') ||
    lower.includes('timed out')
  ) {
    return new AppError(
      'Speech generation timed out while waiting for Gemini. Try a shorter script or retry.',
      504,
      'REQUEST_TIMEOUT'
    );
  }

  if (
    lower.includes('fetch failed') ||
    lower.includes('enotfound') ||
    lower.includes('econnrefused') ||
    lower.includes('econnreset') ||
    lower.includes('network')
  ) {
    return new AppError(
      'Network error while communicating with the Gemini API. Check server internet connectivity.',
      502,
      'UPSTREAM_NETWORK_ERROR'
    );
  }

  return new AppError(
    'Failed to synthesize speech via Gemini TTS API.',
    502,
    'GEMINI_UPSTREAM_ERROR'
  );
}

export async function generateSpeechWithGemini(
  { text, voice, model, style, speed = 1, pitchSemitones = 0 },
  { signal, clientOverride } = {}
) {
  const cleanText = typeof text === 'string' ? text.trim() : '';
  if (!cleanText) {
    throw new AppError('Script text is required.', 400, 'EMPTY_SCRIPT');
  }

  if (cleanText.length > env.maxTtsInputChars) {
    throw new AppError(
      `Script length (${cleanText.length} characters) exceeds the single-request limit of ${env.maxTtsInputChars} characters.`,
      400,
      'INPUT_TOO_LONG'
    );
  }

  if (!isValidVoice(voice)) {
    throw new AppError(`Unsupported Gemini voice: "${voice}".`, 400, 'UNSUPPORTED_VOICE');
  }

  const selectedModel = model || env.geminiTtsModel;
  if (!isValidModel(selectedModel)) {
    throw new AppError(`Unsupported Gemini TTS model: "${selectedModel}".`, 400, 'UNSUPPORTED_MODEL');
  }

  if (signal?.aborted) {
    throw new AppError('Speech generation was cancelled.', 499, 'REQUEST_CANCELLED');
  }

  const client = clientOverride || getGeminiClient();
  const cleanStyle = typeof style === 'string' ? style.trim() : '';

  const textBlock = {
    type: 'text',
    text: cleanText,
  };

  if (cleanStyle) {
    textBlock.annotations = [
      {
        type: 'speech_metadata',
        style: cleanStyle,
      },
    ];
  }

  const requestPayload = {
    model: selectedModel,
    input: [
      {
        type: 'user_input',
        content: [textBlock],
      },
    ],
    response_format: {
      type: 'audio',
      mime_type: 'audio/wav',
      sample_rate: 24000,
    },
    generation_config: {
      speech_config: [{ voice }],
    },
    store: false,
  };

  const timeoutMs = env.requestTimeoutMs;
  let timeoutId;

  const timeoutPromise = new Promise((_, reject) => {
    timeoutId = setTimeout(() => {
      reject(new AppError('Speech generation timed out while waiting for Gemini.', 504, 'REQUEST_TIMEOUT'));
    }, timeoutMs);
  });

  const abortPromise = signal
    ? new Promise((_, reject) => {
        if (signal.aborted) {
          reject(new AppError('Speech generation was cancelled.', 499, 'REQUEST_CANCELLED'));
          return;
        }
        signal.addEventListener(
          'abort',
          () => reject(new AppError('Speech generation was cancelled.', 499, 'REQUEST_CANCELLED')),
          { once: true }
        );
      })
    : null;

  try {
    const racers = [client.interactions.create(requestPayload), timeoutPromise];
    if (abortPromise) racers.push(abortPromise);

    const interaction = await Promise.race(racers);

    if (signal?.aborted) {
      throw new AppError('Speech generation was cancelled.', 499, 'REQUEST_CANCELLED');
    }

    if (interaction?.status === 'failed') {
      throw new AppError(
        'Gemini speech generation failed to complete.',
        502,
        'GEMINI_INTERACTION_FAILED'
      );
    }

    const audioOutput = extractAudioOutput(interaction);
    if (!audioOutput?.data) {
      throw new AppError(
        'Gemini returned an unexpected response without audio data.',
        502,
        'MALFORMED_RESPONSE'
      );
    }

    const rawAudioBuffer = Buffer.from(audioOutput.data, 'base64');
    const rawWavMeta = parseWavMetadata(rawAudioBuffer);
    if (!rawWavMeta) {
      throw new AppError(
        'Gemini returned audio data that is not a valid WAV stream.',
        502,
        'AUDIO_DECODE_ERROR'
      );
    }

    const audioBuffer = await postProcessWavBuffer(
      rawAudioBuffer,
      {
        speed,
        pitchSemitones,
        sampleRate: rawWavMeta.sampleRate,
      },
      { signal }
    );
    const wavMeta = parseWavMetadata(audioBuffer) || rawWavMeta;

    return {
      audioBase64: audioBuffer.toString('base64'),
      mimeType: 'audio/wav',
      format: 'wav',
      sampleRate: wavMeta.sampleRate,
      channels: wavMeta.channels,
      bitsPerSample: wavMeta.bitsPerSample,
      durationSeconds: wavMeta.durationSeconds,
      byteLength: audioBuffer.length,
      voice,
      model: selectedModel,
      speed: Number(speed) || 1,
      pitchSemitones: Number(pitchSemitones) || 0,
      usage: interaction?.usage || null,
    };
  } catch (error) {
    throw mapGeminiError(error);
  } finally {
    clearTimeout(timeoutId);
  }
}
