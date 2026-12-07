import { z } from 'zod';
import { env } from '../config/env.js';
import { generateSpeechWithGemini } from '../services/geminiTtsService.js';
import { SUPPORTED_TTS_MODELS, SUPPORTED_VOICES } from '../utils/ttsCatalog.js';

export const generateTtsSchema = z.object({
  text: z
    .string({ required_error: 'Script text is required' })
    .trim()
    .min(1, 'Script text cannot be empty')
    .max(
      env.maxTtsInputChars,
      `Script exceeds the single-request limit of ${env.maxTtsInputChars} characters`
    ),
  voice: z
    .string({ required_error: 'Voice selection is required' })
    .trim()
    .refine(
      (val) => SUPPORTED_VOICES.some((v) => v.id === val),
      'Selected voice is not in the supported Gemini prebuilt voice catalog'
    ),
  model: z
    .string()
    .trim()
    .optional()
    .refine(
      (val) => !val || SUPPORTED_TTS_MODELS.includes(val),
      'Selected Gemini TTS model is not supported'
    ),
  style: z
    .string()
    .trim()
    .max(500, 'Narration style instructions must be 500 characters or fewer')
    .optional()
    .default(''),
  speed: z.number().min(0.75).max(1.5).optional().default(1),
  pitchSemitones: z.number().min(-6).max(6).optional().default(0),
});

export const getTtsMetadata = (_req, res) => {
  res.status(200).json({
    success: true,
    data: {
      models: SUPPORTED_TTS_MODELS,
      defaultModel: env.geminiTtsModel,
      voices: SUPPORTED_VOICES,
      maxInputChars: env.maxTtsInputChars,
      geminiConfigured: env.isGeminiConfigured,
    },
  });
};

export const generateTts = async (req, res, next) => {
  const controller = new AbortController();
  res.on('close', () => {
    if (!res.writableEnded) {
      controller.abort();
    }
  });

  try {
    const result = await generateSpeechWithGemini(req.body, {
      signal: controller.signal,
    });

    if (res.writableEnded || controller.signal.aborted) {
      return;
    }

    res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    if (error?.code === 'REQUEST_CANCELLED' && res.writableEnded) {
      return;
    }
    next(error);
  }
};
