/**
 * Synthesizes a short local WAV calibration chime in memory so the Studio Audio Player
 * controls (play, pause, seek, speed, volume, download) can be tested in Phase 2
 * without faking Gemini AI speech output.
 */
export function createCalibrationToneBlob() {
  const sampleRate = 24000;
  const durationSeconds = 3.2;
  const numSamples = Math.floor(sampleRate * durationSeconds);
  const buffer = new ArrayBuffer(44 + numSamples * 2);
  const view = new DataView(buffer);

  const writeString = (offset, str) => {
    for (let i = 0; i < str.length; i += 1) {
      view.setUint8(offset + i, str.charCodeAt(i));
    }
  };

  writeString(0, 'RIFF');
  view.setUint32(4, 36 + numSamples * 2, true);
  writeString(8, 'WAVE');
  writeString(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeString(36, 'data');
  view.setUint32(40, numSamples * 2, true);

  const notes = [261.63, 329.63, 392.0, 523.25];
  for (let i = 0; i < numSamples; i += 1) {
    const t = i / sampleRate;
    const segment = Math.min(notes.length - 1, Math.floor(t / 0.8));
    const localT = t - segment * 0.8;
    const envelope = Math.min(1, localT / 0.04) * Math.exp(-localT * 2.5);
    const sample = Math.sin(2 * Math.PI * notes[segment] * t) * 0.28 * envelope;
    view.setInt16(44 + i * 2, Math.max(-1, Math.min(1, sample)) * 0x7fff, true);
  }

  return new Blob([buffer], { type: 'audio/wav' });
}
