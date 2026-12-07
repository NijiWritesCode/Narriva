import { spawn } from 'node:child_process';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { AppError } from '../utils/AppError.js';
import { parseWavMetadata } from '../utils/wavMetadata.js';

function buildAtempoChain(targetTempo) {
  const filters = [];
  let remaining = targetTempo;

  while (remaining > 2.0) {
    filters.push('atempo=2.0');
    remaining /= 2.0;
  }
  while (remaining < 0.5) {
    filters.push('atempo=0.5');
    remaining /= 0.5;
  }

  filters.push(`atempo=${remaining.toFixed(4)}`);
  return filters;
}

export function buildAudioFilterGraph({ speed = 1, pitchSemitones = 0, sampleRate = 24000 }) {
  const filters = [];
  const pitchFactor = pitchSemitones !== 0 ? 2 ** (pitchSemitones / 12) : 1;

  if (pitchSemitones !== 0) {
    const shiftedRate = Math.round(sampleRate * pitchFactor);
    filters.push(`asetrate=${shiftedRate}`);
    filters.push(`aresample=${sampleRate}`);
  }

  const effectiveTempo = speed / pitchFactor;
  if (Math.abs(effectiveTempo - 1) > 0.005) {
    filters.push(...buildAtempoChain(effectiveTempo));
  }

  return filters.join(',');
}

export async function postProcessWavBuffer(
  wavBuffer,
  { speed = 1, pitchSemitones = 0, sampleRate = 24000 } = {},
  { signal } = {}
) {
  const normalizedSpeed = Number(speed) || 1;
  const normalizedPitch = Number(pitchSemitones) || 0;

  if (Math.abs(normalizedSpeed - 1) < 0.005 && Math.abs(normalizedPitch) < 0.05) {
    return wavBuffer;
  }

  if (signal?.aborted) {
    throw new AppError('Speech generation was cancelled.', 499, 'REQUEST_CANCELLED');
  }

  const filterGraph = buildAudioFilterGraph({
    speed: normalizedSpeed,
    pitchSemitones: normalizedPitch,
    sampleRate,
  });

  if (!filterGraph) {
    return wavBuffer;
  }

  const id = crypto.randomUUID();
  const tmpDir = os.tmpdir();
  const inputPath = path.join(tmpDir, `narriva-in-${id}.wav`);
  const outputPath = path.join(tmpDir, `narriva-out-${id}.wav`);

  try {
    await fs.writeFile(inputPath, wavBuffer);

    await new Promise((resolve, reject) => {
      const proc = spawn(
        'ffmpeg',
        [
          '-y',
          '-hide_banner',
          '-loglevel',
          'error',
          '-i',
          inputPath,
          '-filter:a',
          filterGraph,
          '-c:a',
          'pcm_s16le',
          '-ar',
          String(sampleRate),
          '-ac',
          '1',
          outputPath,
        ],
        { windowsHide: true }
      );

      let stderr = '';
      proc.stderr.on('data', (chunk) => {
        stderr += chunk.toString();
      });

      const onAbort = () => {
        proc.kill();
        reject(new AppError('Speech generation was cancelled.', 499, 'REQUEST_CANCELLED'));
      };

      if (signal) {
        signal.addEventListener('abort', onAbort, { once: true });
      }

      proc.on('error', (err) => {
        if (signal) signal.removeEventListener('abort', onAbort);
        if (err?.code === 'ENOENT') {
          reject(
            new AppError(
              'FFmpeg is not installed or not available in PATH for audio speed/pitch processing.',
              500,
              'FFMPEG_UNAVAILABLE'
            )
          );
          return;
        }
        reject(new AppError('FFmpeg audio processing failed.', 500, 'AUDIO_PROCESSING_ERROR'));
      });

      proc.on('close', (code) => {
        if (signal) signal.removeEventListener('abort', onAbort);
        if (code === 0) {
          resolve();
        } else {
          reject(
            new AppError(
              stderr.trim() || 'FFmpeg audio adjustment exited with an error.',
              500,
              'AUDIO_PROCESSING_ERROR'
            )
          );
        }
      });
    });

    const processedBuffer = await fs.readFile(outputPath);
    const meta = parseWavMetadata(processedBuffer);
    if (!meta) {
      throw new AppError('Processed audio output was not a valid WAV file.', 500, 'AUDIO_PROCESSING_ERROR');
    }

    return processedBuffer;
  } finally {
    await Promise.allSettled([fs.unlink(inputPath), fs.unlink(outputPath)]);
  }
}
