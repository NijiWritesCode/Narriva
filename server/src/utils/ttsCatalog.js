export const SUPPORTED_TTS_MODELS = [
  'gemini-3.8-flash-tts',
  'gemini-3.8-flash-lite-tts',
];

export const SUPPORTED_VOICES = [
  { id: 'Zephyr', characteristic: 'Bright' },
  { id: 'Puck', characteristic: 'Upbeat' },
  { id: 'Charon', characteristic: 'Informative' },
  { id: 'Kore', characteristic: 'Firm' },
  { id: 'Fenrir', characteristic: 'Excitable' },
  { id: 'Leda', characteristic: 'Youthful' },
  { id: 'Orus', characteristic: 'Firm' },
  { id: 'Aoede', characteristic: 'Breezy' },
  { id: 'Callirrhoe', characteristic: 'Easy-going' },
  { id: 'Autonoe', characteristic: 'Bright' },
  { id: 'Enceladus', characteristic: 'Breathy' },
  { id: 'Iapetus', characteristic: 'Clear' },
  { id: 'Umbriel', characteristic: 'Easy-going' },
  { id: 'Algieba', characteristic: 'Smooth' },
  { id: 'Despina', characteristic: 'Smooth' },
  { id: 'Erinome', characteristic: 'Clear' },
  { id: 'Algenib', characteristic: 'Gravelly' },
  { id: 'Rasalgethi', characteristic: 'Informative' },
  { id: 'Laomedeia', characteristic: 'Upbeat' },
  { id: 'Achernar', characteristic: 'Soft' },
  { id: 'Alnilam', characteristic: 'Firm' },
  { id: 'Schedar', characteristic: 'Even' },
  { id: 'Gacrux', characteristic: 'Mature' },
  { id: 'Pulcherrima', characteristic: 'Forward' },
  { id: 'Achird', characteristic: 'Friendly' },
  { id: 'Zubenelgenubi', characteristic: 'Casual' },
  { id: 'Vindemiatrix', characteristic: 'Gentle' },
  { id: 'Sadachbia', characteristic: 'Lively' },
  { id: 'Sadaltager', characteristic: 'Knowledgeable' },
  { id: 'Sulafat', characteristic: 'Warm' },
];

const VOICE_IDS = new Set(SUPPORTED_VOICES.map((v) => v.id));
const MODEL_IDS = new Set(SUPPORTED_TTS_MODELS);

export const isValidVoice = (voice) => VOICE_IDS.has(voice);
export const isValidModel = (model) => MODEL_IDS.has(model);
