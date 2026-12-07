export function parseWavMetadata(buffer) {
  if (!Buffer.isBuffer(buffer) || buffer.length < 44) {
    return null;
  }

  const riff = buffer.toString('ascii', 0, 4);
  const wave = buffer.toString('ascii', 8, 12);
  if (riff !== 'RIFF' || wave !== 'WAVE') {
    return null;
  }

  let offset = 12;
  let audioFormat = null;
  let channels = null;
  let sampleRate = null;
  let byteRate = null;
  let bitsPerSample = null;
  let dataByteLength = null;

  while (offset + 8 <= buffer.length) {
    const chunkId = buffer.toString('ascii', offset, offset + 4);
    const chunkSize = buffer.readUInt32LE(offset + 4);
    const dataStart = offset + 8;

    if (chunkId === 'fmt ' && dataStart + 16 <= buffer.length) {
      audioFormat = buffer.readUInt16LE(dataStart);
      channels = buffer.readUInt16LE(dataStart + 2);
      sampleRate = buffer.readUInt32LE(dataStart + 4);
      byteRate = buffer.readUInt32LE(dataStart + 8);
      bitsPerSample = buffer.readUInt16LE(dataStart + 14);
    } else if (chunkId === 'data') {
      dataByteLength = Math.min(chunkSize, Math.max(0, buffer.length - dataStart));
      break;
    }

    const paddedSize = chunkSize + (chunkSize % 2);
    offset = dataStart + paddedSize;
  }

  if (!sampleRate || !channels || !bitsPerSample) {
    return null;
  }

  const effectiveByteRate = byteRate || (sampleRate * channels * bitsPerSample) / 8;
  const durationSeconds =
    dataByteLength !== null && effectiveByteRate > 0
      ? Number((dataByteLength / effectiveByteRate).toFixed(2))
      : 0;

  return {
    audioFormat,
    channels,
    sampleRate,
    bitsPerSample,
    dataByteLength: dataByteLength ?? Math.max(0, buffer.length - 44),
    durationSeconds,
  };
}
