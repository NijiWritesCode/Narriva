import dotenv from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const parsePositiveInt = (value, fallback) => {
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
};

const parseCorsOrigins = (value) => {
  if (!value) {
    return ['http://localhost:5173'];
  }

  return value
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);
};

const rawGeminiApiKey = (process.env.GEMINI_API_KEY || '').trim();
const isPlaceholderKey = rawGeminiApiKey === 'your_gemini_api_key_here';

export const env = Object.freeze({
  nodeEnv: process.env.NODE_ENV || 'development',
  port: parsePositiveInt(process.env.PORT, 5000),
  corsOrigins: parseCorsOrigins(process.env.CORS_ORIGIN),
  geminiApiKey: isPlaceholderKey ? '' : rawGeminiApiKey,
  isGeminiConfigured: Boolean(rawGeminiApiKey && !isPlaceholderKey),
  geminiTtsModel: (process.env.GEMINI_TTS_MODEL || 'gemini-3.8-flash-tts').trim(),
  requestTimeoutMs: parsePositiveInt(process.env.REQUEST_TIMEOUT_MS, 90000),
  maxRequestBodySize: process.env.MAX_REQUEST_BODY_SIZE || '2mb',
  maxTtsInputChars: parsePositiveInt(process.env.MAX_TTS_INPUT_CHARS, 6000),
});
