export const GEMINI_TTS_MODELS = [
  {
    id: 'gemini-3.8-flash-tts',
    name: 'Gemini 3.8 Flash TTS',
    badge: 'Studio Fidelity',
    description:
      'Highest acoustic fidelity, nuanced expressive acting, and rock-solid voice stability for long-form narrations (130+ languages).',
  },
  {
    id: 'gemini-3.8-flash-lite-tts',
    name: 'Gemini 3.8 Flash-Lite TTS',
    badge: 'Fast & Efficient',
    description:
      'Fast, cost-efficient model suited for high-volume narration, drafts, and everyday speech synthesis (100+ languages).',
  },
];

export const VOICE_CATEGORIES = [
  'All',
  'Warm & Narrative',
  'Clear & Informative',
  'Authoritative & Direct',
  'Energetic & Bright',
  'Conversational & Relaxed',
];

export const GEMINI_VOICES = [
  { id: 'Sulafat', name: 'Sulafat', characteristic: 'Warm', category: 'Warm & Narrative', description: 'Warm, inviting cadence well suited to storytelling and documentary openings.' },
  { id: 'Vindemiatrix', name: 'Vindemiatrix', characteristic: 'Gentle', category: 'Warm & Narrative', description: 'Gentle, calm delivery ideal for reflective essays and bedtime audiobooks.' },
  { id: 'Achernar', name: 'Achernar', characteristic: 'Soft', category: 'Warm & Narrative', description: 'Soft, understated tone that feels intimate and unhurried.' },
  { id: 'Algieba', name: 'Algieba', characteristic: 'Smooth', category: 'Warm & Narrative', description: 'Smooth, polished vocal flow great for long-form YouTube narration.' },
  { id: 'Despina', name: 'Despina', characteristic: 'Smooth', category: 'Warm & Narrative', description: 'Smooth and composed timbre suited to lifestyle explainers and audio guides.' },
  { id: 'Gacrux', name: 'Gacrux', characteristic: 'Mature', category: 'Warm & Narrative', description: 'Mature, grounded voice suited for serious documentaries and biographies.' },

  { id: 'Charon', name: 'Charon', characteristic: 'Informative', category: 'Clear & Informative', description: 'Informative, steady articulation ideal for documentaries and deep dives.' },
  { id: 'Rasalgethi', name: 'Rasalgethi', characteristic: 'Informative', category: 'Clear & Informative', description: 'Informative and crisp delivery suited to tutorials and technical breakdowns.' },
  { id: 'Iapetus', name: 'Iapetus', characteristic: 'Clear', category: 'Clear & Informative', description: 'Clear, balanced pronunciation tailored to educational lessons and courses.' },
  { id: 'Erinome', name: 'Erinome', characteristic: 'Clear', category: 'Clear & Informative', description: 'Clear, clean diction for structured explainers and voiceovers.' },
  { id: 'Sadaltager', name: 'Sadaltager', characteristic: 'Knowledgeable', category: 'Clear & Informative', description: 'Knowledgeable, assured tone built for lectures, science, and commentary.' },
  { id: 'Schedar', name: 'Schedar', characteristic: 'Even', category: 'Clear & Informative', description: 'Even, measured pacing that keeps dense material easy to follow.' },

  { id: 'Kore', name: 'Kore', characteristic: 'Firm', category: 'Authoritative & Direct', description: 'Firm, confident voice well suited to news reporting and crisp summaries.' },
  { id: 'Orus', name: 'Orus', characteristic: 'Firm', category: 'Authoritative & Direct', description: 'Firm, commanding delivery suited to headlines, trailers, and keynotes.' },
  { id: 'Alnilam', name: 'Alnilam', characteristic: 'Firm', category: 'Authoritative & Direct', description: 'Firm, authoritative voice built for investigative reporting and briefings.' },
  { id: 'Pulcherrima', name: 'Pulcherrima', characteristic: 'Forward', category: 'Authoritative & Direct', description: 'Forward, assertive projection that cuts through background sound.' },
  { id: 'Algenib', name: 'Algenib', characteristic: 'Gravelly', category: 'Authoritative & Direct', description: 'Gravelly, textured voice great for dramatic narration and character reads.' },

  { id: 'Zephyr', name: 'Zephyr', characteristic: 'Bright', category: 'Energetic & Bright', description: 'Bright, crisp delivery great for engaging YouTube intros and promos.' },
  { id: 'Autonoe', name: 'Autonoe', characteristic: 'Bright', category: 'Energetic & Bright', description: 'Bright, articulate tone suited to product demos and modern explainers.' },
  { id: 'Puck', name: 'Puck', characteristic: 'Upbeat', category: 'Energetic & Bright', description: 'Upbeat, animated energy tailored to lively storytelling and commentary.' },
  { id: 'Laomedeia', name: 'Laomedeia', characteristic: 'Upbeat', category: 'Energetic & Bright', description: 'Upbeat, positive voice ideal for tutorials and channel updates.' },
  { id: 'Fenrir', name: 'Fenrir', characteristic: 'Excitable', category: 'Energetic & Bright', description: 'Excitable, high-energy expression for dynamic hooks and dramatic moments.' },
  { id: 'Sadachbia', name: 'Sadachbia', characteristic: 'Lively', category: 'Energetic & Bright', description: 'Lively, expressive delivery suited to fast-paced video essays.' },

  { id: 'Aoede', name: 'Aoede', characteristic: 'Breezy', category: 'Conversational & Relaxed', description: 'Breezy, natural flow that sounds effortless and approachable.' },
  { id: 'Callirrhoe', name: 'Callirrhoe', characteristic: 'Easy-going', category: 'Conversational & Relaxed', description: 'Easy-going, relaxed tone ideal for vlogs and casual commentary.' },
  { id: 'Umbriel', name: 'Umbriel', characteristic: 'Easy-going', category: 'Conversational & Relaxed', description: 'Easy-going, calm conversational voice for commentary and podcasts.' },
  { id: 'Achird', name: 'Achird', characteristic: 'Friendly', category: 'Conversational & Relaxed', description: 'Friendly, welcoming presence great for onboarding and community updates.' },
  { id: 'Zubenelgenubi', name: 'Zubenelgenubi', characteristic: 'Casual', category: 'Conversational & Relaxed', description: 'Casual, natural tone for informal reads and conversational scripts.' },
  { id: 'Leda', name: 'Leda', characteristic: 'Youthful', category: 'Conversational & Relaxed', description: 'Youthful, fresh voice suited to modern storytelling and creator scripts.' },
  { id: 'Enceladus', name: 'Enceladus', characteristic: 'Breathy', category: 'Conversational & Relaxed', description: 'Breathy, atmospheric tone effective for suspense or quiet narration.' },
];

export const INLINE_VOCAL_TAGS = [
  { tag: '<short pause>', label: 'Short Pause' },
  { tag: '<long pause>', label: 'Long Pause' },
  { tag: '<breath>', label: 'Breath' },
  { tag: '<sigh>', label: 'Sigh' },
  { tag: '<laugh>', label: 'Laugh' },
  { tag: '<cough>', label: 'Cough' },
];

export function getVoiceById(voiceId) {
  return GEMINI_VOICES.find((v) => v.id === voiceId) || GEMINI_VOICES[0];
}
