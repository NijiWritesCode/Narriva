# Narriva — Personal Gemini AI Text-to-Speech Studio

A private, dark-themed AI narration studio powered exclusively by Google's Gemini Text-to-Speech API.

## Project Status

- **Phase 1: Project Initialization & Architecture** (Completed)
- **Phase 2: Complete Frontend and UI/UX Development** (Completed)
- **Phase 3: Gemini TTS API Integration** (Completed)
  - Official `@google/genai` SDK integration (`interactions.create` with `v1beta`)
  - Supports `gemini-3.8-flash-tts` and `gemini-3.8-flash-lite-tts` with all 30 verified Gemini prebuilt studio voices
  - Structured `speech_metadata.style` narration instructions and inline vocal tags (`<short pause>`, `<breath>`, etc.)
  - Secure server-side API key handling (`store: false` stateless requests)
  - `GET /api/tts/metadata` and `POST /api/tts/generate` endpoints with validation, timeout, cancellation, and quota/key error mapping
  - Studio integration: Generate Speech, Cancel Generation, WAV playback, WAV download, and automatic IndexedDB Audio Library persistence

## Getting Started

### 1. Environment Configuration

Copy the example environment files:

```bash
cp server/.env.example server/.env
cp client/.env.example client/.env
```

Add your Google AI Studio API key in `server/.env`:

```env
GEMINI_API_KEY=your_actual_gemini_api_key
GEMINI_TTS_MODEL=gemini-3.8-flash-tts
```

Never commit `.env` files or expose `GEMINI_API_KEY` in frontend code.

### 2. Install Dependencies

```bash
cd server && npm install
cd ../client && npm install
```

### 3. Run Development Servers

```bash
cd server
npm run dev
```

```bash
cd client
npm run dev
```

## Gemini TTS Notes & Limits

- **Supported Models**: `gemini-3.8-flash-tts` (studio fidelity, 130+ languages) and `gemini-3.8-flash-lite-tts` (fast/cost-efficient, 100+ languages).
- **Model Limits**: `8,192` input tokens and `16,384` output tokens per request. Single-request inputs in Phase 3 are capped at `6,000` characters (automatic long-script chunking & assembly will be added in Phase 4).
- **Audio Output**: Gemini 3.8 TTS unary requests return complete 24 kHz, mono, 16-bit PCM WAV (`audio/wav`).
- **Rate Limits & Quotas**: Requests are subject to your Google AI Studio project's RPM, TPM, and RPD quotas. If quota is exhausted, the API returns HTTP `429` (`QUOTA_EXHAUSTED`).
