import { useEffect, useId, useMemo, useRef, useState } from 'react';
import {
  Download,
  Headphones,
  Pause,
  Play,
  RotateCcw,
  RotateCw,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { formatDuration } from '../utils/textStats.js';

const PLAYBACK_RATES = [0.75, 1, 1.25, 1.5, 2];
const BAR_COUNT = 52;

async function computeWaveformPeaks(blob) {
  if (!blob || typeof AudioContext === 'undefined') {
    return null;
  }

  let audioCtx = null;
  try {
    const arrayBuffer = await blob.arrayBuffer();
    audioCtx = new AudioContext();
    const decoded = await audioCtx.decodeAudioData(arrayBuffer);
    const channelData = decoded.getChannelData(0);
    const step = Math.max(1, Math.floor(channelData.length / BAR_COUNT));
    const peaks = [];

    for (let i = 0; i < BAR_COUNT; i += 1) {
      const start = i * step;
      const end = Math.min(channelData.length, start + step);
      let maxVal = 0;
      for (let j = start; j < end; j += 1) {
        const abs = Math.abs(channelData[j]);
        if (abs > maxVal) maxVal = abs;
      }
      peaks.push(Math.max(0.1, Math.min(1, maxVal)));
    }

    const highest = Math.max(...peaks, 0.01);
    return peaks.map((p) => Math.max(0.12, p / highest));
  } catch {
    return null;
  } finally {
    if (audioCtx) {
      audioCtx.close().catch(() => {});
    }
  }
}

export function AudioPlayer({ track, onLoadCalibrationTone, onDownload }) {
  const audioRef = useRef(null);
  const timelineId = useId();
  const volumeId = useId();
  const speedId = useId();

  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(1);
  const [isMuted, setIsMuted] = useState(false);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [peaks, setPeaks] = useState(null);
  const [audioError, setAudioError] = useState(null);

  const objectUrl = useMemo(() => {
    if (track?.audioUrl) return track.audioUrl;
    if (track?.blob instanceof Blob) {
      return URL.createObjectURL(track.blob);
    }
    return null;
  }, [track]);

  useEffect(() => {
    return () => {
      if (objectUrl && !track?.audioUrl) {
        URL.revokeObjectURL(objectUrl);
      }
    };
  }, [objectUrl, track]);

  useEffect(() => {
    let active = true;
    setIsPlaying(false);
    setCurrentTime(0);
    setDuration(track?.durationSeconds || 0);
    setAudioError(null);
    setPeaks(null);

    if (track?.blob instanceof Blob) {
      computeWaveformPeaks(track.blob).then((computed) => {
        if (active && computed) {
          setPeaks(computed);
        }
      });
    }

    return () => {
      active = false;
    };
  }, [track]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.volume = isMuted ? 0 : volume;
  }, [volume, isMuted]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.playbackRate = playbackRate;
  }, [playbackRate, objectUrl]);

  const togglePlay = async () => {
    const audio = audioRef.current;
    if (!audio || !objectUrl) return;
    setAudioError(null);
    try {
      if (isPlaying) {
        audio.pause();
      } else {
        await audio.play();
      }
    } catch {
      setAudioError('Unable to play this audio track in the browser.');
    }
  };

  const seekBy = (deltaSeconds) => {
    const audio = audioRef.current;
    if (!audio || !objectUrl) return;
    const maxDuration = Number.isFinite(audio.duration) ? audio.duration : duration;
    const next = Math.max(0, Math.min(maxDuration || 0, audio.currentTime + deltaSeconds));
    audio.currentTime = next;
    setCurrentTime(next);
  };

  const handleSeekInput = (e) => {
    const next = Number(e.target.value);
    const audio = audioRef.current;
    if (audio) {
      audio.currentTime = next;
    }
    setCurrentTime(next);
  };

  const handleDownload = () => {
    if (!track) return;
    if (onDownload) {
      onDownload(track);
      return;
    }
    if (!objectUrl) return;
    const link = document.createElement('a');
    link.href = objectUrl;
    const safeName = (track.title || 'narriva-audio')
      .toLowerCase()
      .replace(/[^a-z0-9-_]+/g, '-')
      .replace(/^-|-$/g, '');
    link.download = `${safeName || 'narriva-audio'}.${track.format || 'wav'}`;
    document.body.appendChild(link);
    link.click();
    link.remove();
  };

  const effectiveDuration = duration > 0 ? duration : 0;
  const progressRatio = effectiveDuration > 0 ? currentTime / effectiveDuration : 0;

  return (
    <section
      aria-label="Audio output monitor"
      className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-panel)] p-5 space-y-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-3.5">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-elevated)] text-[var(--accent-emerald)]">
            <Headphones className="h-4 w-4" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <h2 className="truncate text-sm font-semibold text-[var(--text-primary)]">
              {track ? track.title : 'Audio Output Monitor'}
            </h2>
            <p className="truncate text-xs text-[var(--text-secondary)]">
              {track
                ? track.isCalibrationPreview
                  ? 'Local Browser Calibration Tone (UI Preview Only — Not Gemini AI)'
                  : `${track.voice} • ${track.model} • ${(track.format || 'wav').toUpperCase()}`
                : 'Generated speech will appear here for playback and export'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {!track && onLoadCalibrationTone && (
            <button
              type="button"
              onClick={onLoadCalibrationTone}
              className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-elevated)] px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] transition-colors hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)]"
            >
              Load UI Test Tone
            </button>
          )}
          <button
            type="button"
            onClick={handleDownload}
            disabled={!track}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-elevated)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--surface-hover)] disabled:cursor-not-allowed disabled:opacity-45"
          >
            <Download className="h-3.5 w-3.5 text-[var(--accent-emerald)]" aria-hidden="true" />
            Download {(track?.format || 'wav').toUpperCase()}
          </button>
        </div>
      </div>

      {objectUrl && (
        <audio
          ref={audioRef}
          src={objectUrl}
          preload="metadata"
          onLoadedMetadata={(e) => {
            const d = e.currentTarget.duration;
            if (Number.isFinite(d) && d > 0) {
              setDuration(d);
            }
          }}
          onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
          onPlay={() => setIsPlaying(true)}
          onPause={() => setIsPlaying(false)}
          onEnded={() => {
            setIsPlaying(false);
            setCurrentTime(0);
          }}
          onError={() => {
            setIsPlaying(false);
            setAudioError('Failed to decode audio stream.');
          }}
        />
      )}

      {/* Waveform / Playback Visualizer */}
      <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-canvas)] px-3 py-3">
        <div className="mb-2 flex items-center justify-between text-[11px] text-[var(--text-muted)]">
          <span>{peaks ? 'Audio Amplitude Waveform' : 'Playback Timeline Visualizer'}</span>
          <span className="tabular-nums">
            {formatDuration(currentTime)} / {formatDuration(effectiveDuration)}
          </span>
        </div>
        <div
          className="flex h-12 items-center gap-[3px]"
          aria-hidden="true"
        >
          {Array.from({ length: BAR_COUNT }).map((_, index) => {
            const barRatio = index / BAR_COUNT;
            const isElapsed = track && progressRatio > 0 && barRatio <= progressRatio;
            const heightPct = peaks
              ? Math.round(peaks[index] * 100)
              : track
              ? 28 + Math.round(Math.abs(Math.sin(index * 0.45)) * 52)
              : 18;

            return (
              <div
                key={index}
                style={{ height: `${heightPct}%` }}
                className={`flex-1 rounded-full transition-colors duration-150 ${
                  isElapsed
                    ? 'bg-[var(--accent-emerald)]'
                    : track
                    ? 'bg-[var(--border-strong)]'
                    : 'bg-[var(--surface-elevated)]'
                }`}
              />
            );
          })}
        </div>
      </div>

      {/* Timeline Scrubber */}
      <div className="space-y-1">
        <label htmlFor={timelineId} className="visually-hidden">
          Audio timeline position
        </label>
        <input
          id={timelineId}
          type="range"
          min={0}
          max={effectiveDuration || 100}
          step={0.05}
          value={effectiveDuration > 0 ? currentTime : 0}
          disabled={!track || effectiveDuration <= 0}
          onChange={handleSeekInput}
          aria-valuetext={`${formatDuration(currentTime)} of ${formatDuration(effectiveDuration)}`}
          className="studio-range"
          style={{
            '--attr-min': 0,
            '--attr-max': effectiveDuration || 100,
            '--control-value': effectiveDuration > 0 ? currentTime : 0,
          }}
        />
      </div>

      {audioError && (
        <p role="alert" className="text-xs text-[var(--status-error)]">
          {audioError}
        </p>
      )}

      {/* Transport & Output Controls */}
      <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => seekBy(-10)}
            disabled={!track}
            aria-label="Seek backward 10 seconds"
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-elevated)] text-[var(--text-secondary)] transition-colors hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)] disabled:cursor-not-allowed disabled:opacity-45"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={togglePlay}
            disabled={!track}
            aria-label={isPlaying ? 'Pause audio' : 'Play audio'}
            className="flex h-10 w-10 items-center justify-center rounded-lg bg-[var(--accent-emerald)] text-[#0b0d0e] transition-colors hover:bg-[var(--accent-emerald-dim)] disabled:cursor-not-allowed disabled:opacity-45"
          >
            {isPlaying ? (
              <Pause className="h-4 w-4 fill-current" aria-hidden="true" />
            ) : (
              <Play className="h-4 w-4 translate-x-[1px] fill-current" aria-hidden="true" />
            )}
          </button>

          <button
            type="button"
            onClick={() => seekBy(10)}
            disabled={!track}
            aria-label="Seek forward 10 seconds"
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-elevated)] text-[var(--text-secondary)] transition-colors hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)] disabled:cursor-not-allowed disabled:opacity-45"
          >
            <RotateCw className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-4">
          {/* Speed */}
          <div className="flex items-center gap-2">
            <label htmlFor={speedId} className="text-xs text-[var(--text-muted)]">
              Speed
            </label>
            <select
              id={speedId}
              value={playbackRate}
              disabled={!track}
              onChange={(e) => setPlaybackRate(Number(e.target.value))}
              className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-elevated)] px-2.5 py-1.5 text-xs font-medium text-[var(--text-primary)] disabled:opacity-45"
            >
              {PLAYBACK_RATES.map((rate) => (
                <option key={rate} value={rate}>
                  {rate}x
                </option>
              ))}
            </select>
          </div>

          {/* Volume */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setIsMuted((prev) => !prev)}
              aria-label={isMuted || volume === 0 ? 'Unmute audio' : 'Mute audio'}
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-elevated)] text-[var(--text-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)]"
            >
              {isMuted || volume === 0 ? (
                <VolumeX className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Volume2 className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
            <label htmlFor={volumeId} className="visually-hidden">
              Volume
            </label>
            <input
              id={volumeId}
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={isMuted ? 0 : volume}
              onChange={(e) => {
                const next = Number(e.target.value);
                setVolume(next);
                if (next > 0 && isMuted) setIsMuted(false);
              }}
              aria-valuetext={`${Math.round((isMuted ? 0 : volume) * 100)}%`}
              className="studio-range !w-24"
              style={{
                '--attr-min': 0,
                '--attr-max': 1,
                '--control-value': isMuted ? 0 : volume,
              }}
            />
          </div>
        </div>
      </div>
    </section>
  );
}
