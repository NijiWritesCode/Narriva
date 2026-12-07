import { useId, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Clock,
  Copy,
  FilePlus2,
  FolderOpen,
  Save,
  Trash2,
  Upload,
} from 'lucide-react';
import { AudioPlayer } from '../components/AudioPlayer.jsx';
import { ConfirmDialog } from '../components/ConfirmDialog.jsx';
import { GenerationPanel } from '../components/GenerationPanel.jsx';
import { VoiceSelector } from '../components/VoiceSelector.jsx';
import { base64ToAudioBlob, generateSpeech } from '../services/ttsService.js';
import { createCalibrationToneBlob } from '../utils/previewAudio.js';
import { formatDuration, getTextStats } from '../utils/textStats.js';
import { GEMINI_TTS_MODELS, INLINE_VOCAL_TAGS } from '../utils/voices.js';

const MAX_SINGLE_REQUEST_CHARS = 6000;

export function StudioPage({
  draft,
  onChangeDraft,
  presets,
  preferences,
  onUpdatePreferences,
  onSaveScript,
  onAddAudioItem,
  onNavigate,
  showToast,
  activeTrack,
  onSetActiveTrack,
}) {
  const titleId = useId();
  const scriptInputId = useId();
  const modelId = useId();
  const formatId = useId();
  const presetId = useId();
  const styleId = useId();
  const speedAdjustId = useId();
  const pitchAdjustId = useId();

  const textareaRef = useRef(null);
  const fileInputRef = useRef(null);
  const abortControllerRef = useRef(null);

  const [clearConfirmOpen, setClearConfirmOpen] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [genStatus, setGenStatus] = useState('idle');
  const [genMessage, setGenMessage] = useState('');
  const [genError, setGenError] = useState('');

  const stats = useMemo(
    () => getTextStats(draft.content, preferences.speakingRateWpm),
    [draft.content, preferences.speakingRateWpm]
  );

  const handleInsertTag = (tag) => {
    const el = textareaRef.current;
    if (!el) {
      onChangeDraft({ ...draft, content: `${draft.content}${draft.content ? ' ' : ''}${tag} ` });
      return;
    }

    const start = el.selectionStart ?? draft.content.length;
    const end = el.selectionEnd ?? draft.content.length;
    const before = draft.content.slice(0, start);
    const after = draft.content.slice(end);
    const spacerBefore = before && !/\s$/.test(before) ? ' ' : '';
    const spacerAfter = after && !/^\s/.test(after) ? ' ' : '';
    const inserted = `${spacerBefore}${tag}${spacerAfter}`;
    const nextContent = `${before}${inserted}${after}`;

    onChangeDraft({ ...draft, content: nextContent });
    requestAnimationFrame(() => {
      el.focus();
      const cursor = start + inserted.length;
      el.setSelectionRange(cursor, cursor);
    });
  };

  const handleCopyText = async () => {
    if (!draft.content.trim()) return;
    try {
      await navigator.clipboard.writeText(draft.content);
      showToast('Script copied to clipboard', 'success');
    } catch {
      showToast('Unable to copy text to clipboard', 'error');
    }
  };

  const handleImportFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const baseTitle = file.name.replace(/\.[^/.]+$/, '');
      onChangeDraft({
        ...draft,
        title: draft.title.trim() ? draft.title : baseTitle,
        content: text,
      });
      showToast(`Imported "${file.name}"`, 'success');
    } catch {
      showToast('Failed to read the selected text file', 'error');
    } finally {
      e.target.value = '';
    }
  };

  const handleSaveCurrentScript = async () => {
    if (!draft.content.trim()) {
      showToast('Enter some script text before saving', 'error');
      return;
    }
    try {
      const saved = await onSaveScript({
        id: draft.scriptId,
        title: draft.title || 'Untitled Script',
        content: draft.content,
      });
      onChangeDraft({ ...draft, scriptId: saved.id, title: saved.title });
      showToast(`Saved "${saved.title}" to My Scripts`, 'success');
    } catch {
      showToast('Failed to save script to IndexedDB', 'error');
    }
  };

  const handleNewDraft = () => {
    onChangeDraft({
      scriptId: null,
      title: '',
      content: '',
      voice: preferences.defaultVoice || 'Charon',
      model: preferences.defaultModel || 'gemini-3.8-flash-tts',
      style: '',
      speed: 1,
      pitchSemitones: 0,
      format: preferences.defaultFormat || 'wav',
      presetId: '',
    });
    setGenStatus('idle');
    setGenMessage('');
    setGenError('');
    showToast('Started a fresh draft', 'info');
  };

  const handleApplyPreset = (selectedPresetId) => {
    if (!selectedPresetId) {
      onChangeDraft({ ...draft, presetId: '' });
      return;
    }
    const preset = presets.find((p) => p.id === selectedPresetId);
    if (!preset) return;

    onChangeDraft({
      ...draft,
      presetId: preset.id,
      voice: preset.voice,
      model: preset.model,
      style: preset.style,
    });
    onUpdatePreferences({
      lastUsedPresetId: preset.id,
      lastUsedVoice: preset.voice,
      lastUsedModel: preset.model,
      lastUsedStyle: preset.style,
    });
    showToast(`Applied "${preset.name}" preset`, 'success');
  };

  const handleGenerateClick = async () => {
    setGenError('');
    setGenMessage('');

    const trimmedText = draft.content.trim();
    if (!trimmedText) {
      setGenStatus('error');
      setGenError('Please enter or import a script before generating speech.');
      return;
    }

    if (!draft.voice) {
      setGenStatus('error');
      setGenError('Please select a Gemini voice before generating speech.');
      return;
    }

    if (trimmedText.length > MAX_SINGLE_REQUEST_CHARS) {
      setGenStatus('error');
      setGenError(
        `Script is ${trimmedText.length.toLocaleString()} characters. Single-request synthesis supports up to ${MAX_SINGLE_REQUEST_CHARS.toLocaleString()} characters (long-script automatic chunking arrives in Phase 4).`
      );
      return;
    }

    const controller = new AbortController();
    abortControllerRef.current = controller;
    setIsGenerating(true);
    setGenStatus('generating');

    try {
      const result = await generateSpeech({
        text: trimmedText,
        voice: draft.voice,
        model: draft.model,
        style: draft.style,
        speed: draft.speed ?? 1,
        pitchSemitones: draft.pitchSemitones ?? 0,
        signal: controller.signal,
      });

      const audioBlob = base64ToAudioBlob(result.audioBase64, result.mimeType || 'audio/wav');
      const trackTitle = draft.title.trim() || `Narration (${result.voice})`;

      const savedRecord = await onAddAudioItem({
        title: trackTitle,
        scriptText: trimmedText,
        voice: result.voice,
        model: result.model,
        style: draft.style || '',
        format: result.format || 'wav',
        durationSeconds: result.durationSeconds || 0,
        sampleRate: result.sampleRate || 24000,
        audioBlob,
      });

      onSetActiveTrack({
        id: savedRecord.id,
        title: savedRecord.title,
        voice: savedRecord.voice,
        model: savedRecord.model,
        format: savedRecord.format,
        durationSeconds: savedRecord.durationSeconds,
        blob: audioBlob,
        isCalibrationPreview: false,
      });

      onUpdatePreferences({
        lastUsedVoice: result.voice,
        lastUsedModel: result.model,
        lastUsedStyle: draft.style || '',
      });

      setGenStatus('success');
      setGenMessage(
        `Generated ${formatDuration(result.durationSeconds)} WAV audio (${(result.sampleRate / 1000).toFixed(0)} kHz) with ${result.voice} and saved to Audio Library.`
      );
      showToast('Speech generated and saved to Audio Library', 'success');
    } catch (err) {
      if (err?.code === 'REQUEST_CANCELLED') {
        setGenStatus('info');
        setGenMessage('Speech generation was cancelled.');
        showToast('Speech generation cancelled', 'info');
      } else {
        const message = err?.message || 'Speech generation failed. Please try again.';
        setGenStatus('error');
        setGenError(message);
        showToast(message, 'error');
      }
    } finally {
      abortControllerRef.current = null;
      setIsGenerating(false);
    }
  };

  const handleCancelGeneration = () => {
    abortControllerRef.current?.abort();
  };

  const handleLoadCalibrationTone = () => {
    const blob = createCalibrationToneBlob();
    onSetActiveTrack({
      id: 'calibration-tone',
      title: 'Player UI Calibration Tone',
      voice: draft.voice,
      model: draft.model,
      format: 'wav',
      durationSeconds: 3.2,
      blob,
      isCalibrationPreview: true,
    });
    showToast('Loaded local browser calibration tone into player', 'info');
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.18 }}
      className="space-y-6"
    >
      {/* Page Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-xl font-semibold tracking-tight text-[var(--text-primary)]">
            Narration Studio
          </h1>
          <p className="text-sm text-[var(--text-secondary)]">
            Write or import a script, configure Gemini voice delivery, and monitor audio output.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleNewDraft}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-panel)] px-3 py-2 text-xs font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--surface-hover)]"
          >
            <FilePlus2 className="h-3.5 w-3.5 text-[var(--text-secondary)]" aria-hidden="true" />
            New Draft
          </button>
          <button
            type="button"
            onClick={() => onNavigate('scripts')}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-panel)] px-3 py-2 text-xs font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--surface-hover)]"
          >
            <FolderOpen className="h-3.5 w-3.5 text-[var(--text-secondary)]" aria-hidden="true" />
            Open Script
          </button>
          <button
            type="button"
            onClick={handleSaveCurrentScript}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--accent-emerald)]/40 bg-[var(--accent-emerald-surface)] px-3.5 py-2 text-xs font-semibold text-[var(--accent-emerald)] transition-colors hover:bg-[var(--accent-emerald)]/20"
          >
            <Save className="h-3.5 w-3.5" aria-hidden="true" />
            {draft.scriptId ? 'Update Script' : 'Save Script'}
          </button>
        </div>
      </div>

      {/* Main Studio Grid */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Left Workspace: Script Editor & Player */}
        <div className="space-y-6 xl:col-span-7">
          <section
            aria-label="Script editor"
            className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-panel)] p-5 space-y-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex-1 min-w-[200px]">
                <label htmlFor={titleId} className="visually-hidden">
                  Script title
                </label>
                <input
                  id={titleId}
                  type="text"
                  value={draft.title}
                  onChange={(e) => onChangeDraft({ ...draft, title: e.target.value })}
                  placeholder="Untitled Narration Script..."
                  className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-canvas)] px-3 py-2 text-sm font-medium text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
                />
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".txt,text/plain"
                  onChange={handleImportFile}
                  className="visually-hidden"
                  tabIndex={-1}
                  aria-hidden="true"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-elevated)] px-2.5 py-1.5 text-xs font-medium text-[var(--text-secondary)] transition-colors hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)]"
                >
                  <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                  Import .txt
                </button>
                <button
                  type="button"
                  onClick={handleCopyText}
                  disabled={!draft.content.trim()}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-elevated)] px-2.5 py-1.5 text-xs font-medium text-[var(--text-secondary)] transition-colors hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)] disabled:opacity-45"
                >
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  Copy
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (draft.content.trim()) {
                      setClearConfirmOpen(true);
                    }
                  }}
                  disabled={!draft.content.trim()}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-elevated)] px-2.5 py-1.5 text-xs font-medium text-[var(--text-secondary)] transition-colors hover:bg-[var(--status-error-surface)] hover:text-[var(--status-error)] disabled:opacity-45"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  Clear
                </button>
              </div>
            </div>

            <div>
              <label htmlFor={scriptInputId} className="visually-hidden">
                Narration script transcript
              </label>
              <textarea
                ref={textareaRef}
                id={scriptInputId}
                rows={13}
                value={draft.content}
                onChange={(e) => onChangeDraft({ ...draft, content: e.target.value })}
                placeholder={
                  'Write or paste your narration script here...\n\nTip: Gemini 3.8 TTS reads this field verbatim. Keep tone/pace instructions in the Narration Instructions panel on the right, and insert inline vocal cues like <short pause> or <breath> where needed.'
                }
                className="w-full resize-y rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-canvas)] p-4 text-sm leading-relaxed text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
              />
            </div>

            {/* Inline Gemini Vocal Tag Helpers */}
            <div className="flex flex-wrap items-center gap-1.5 border-t border-[var(--border-subtle)] pt-3">
              <span className="mr-1 text-[11px] font-medium text-[var(--text-muted)]">
                Insert vocal tag:
              </span>
              {INLINE_VOCAL_TAGS.map((item) => (
                <button
                  key={item.tag}
                  type="button"
                  onClick={() => handleInsertTag(item.tag)}
                  className="rounded-md border border-[var(--border-subtle)] bg-[var(--surface-elevated)] px-2 py-1 text-[11px] font-medium text-[var(--text-secondary)] transition-colors hover:border-[var(--accent-emerald)]/50 hover:text-[var(--accent-emerald)]"
                >
                  {item.label}
                </button>
              ))}
            </div>

            {/* Counters & Duration Estimate */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-subtle)] pt-3 text-xs text-[var(--text-secondary)]">
              <div className="flex flex-wrap items-center gap-4 tabular-nums">
                <span>
                  <strong className="font-semibold text-[var(--text-primary)]">
                    {stats.wordCount.toLocaleString()}
                  </strong>{' '}
                  words
                </span>
                <span>
                  <strong className="font-semibold text-[var(--text-primary)]">
                    {stats.characterCount.toLocaleString()}
                  </strong>{' '}
                  characters
                </span>
                <span>
                  <strong className="font-semibold text-[var(--text-primary)]">
                    {stats.paragraphCount}
                  </strong>{' '}
                  paragraphs
                </span>
              </div>

              <div className="flex items-center gap-1.5 text-xs">
                <Clock className="h-3.5 w-3.5 text-[var(--accent-emerald)]" aria-hidden="true" />
                <span className="tabular-nums font-medium text-[var(--text-primary)]">
                  ~{stats.estimatedFormatted} est.
                </span>
                <span className="text-[var(--text-muted)]">
                  (approx. at {preferences.speakingRateWpm} WPM)
                </span>
              </div>
            </div>
          </section>

          <AudioPlayer
            track={activeTrack}
            onLoadCalibrationTone={handleLoadCalibrationTone}
          />
        </div>

        {/* Right Inspector: Voice Configuration & Generation */}
        <div className="space-y-6 xl:col-span-5">
          <section
            aria-label="Voice and narration configuration"
            className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-panel)] p-5 space-y-5"
          >
            <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-3">
              <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                Voice &amp; Delivery
              </h2>
              <button
                type="button"
                onClick={() => onNavigate('presets')}
                className="text-xs font-medium text-[var(--accent-emerald)] hover:underline"
              >
                Manage Presets
              </button>
            </div>

            {/* Quick Preset Selector */}
            <div className="space-y-1.5">
              <label
                htmlFor={presetId}
                className="block text-xs font-medium text-[var(--text-secondary)]"
              >
                Narration Preset
              </label>
              <select
                id={presetId}
                value={draft.presetId || ''}
                onChange={(e) => handleApplyPreset(e.target.value)}
                className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-canvas)] px-3 py-2 text-xs text-[var(--text-primary)]"
              >
                <option value="">Custom configuration</option>
                {presets.map((preset) => (
                  <option key={preset.id} value={preset.id}>
                    {preset.name} ({preset.voice})
                  </option>
                ))}
              </select>
            </div>

            {/* Model & Export Format */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label
                  htmlFor={modelId}
                  className="block text-xs font-medium text-[var(--text-secondary)]"
                >
                  Gemini Model
                </label>
                <select
                  id={modelId}
                  value={draft.model}
                  onChange={(e) => {
                    const model = e.target.value;
                    onChangeDraft({ ...draft, model });
                    onUpdatePreferences({ lastUsedModel: model });
                  }}
                  className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-canvas)] px-3 py-2 text-xs text-[var(--text-primary)]"
                >
                  {GEMINI_TTS_MODELS.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor={formatId}
                  className="block text-xs font-medium text-[var(--text-secondary)]"
                >
                  Export Format
                </label>
                <select
                  id={formatId}
                  value={draft.format}
                  onChange={(e) => onChangeDraft({ ...draft, format: e.target.value })}
                  className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-canvas)] px-3 py-2 text-xs text-[var(--text-primary)]"
                >
                  <option value="wav">WAV (24 kHz PCM)</option>
                  <option value="mp3" disabled>
                    MP3 (FFmpeg export in Phase 5)
                  </option>
                </select>
              </div>
            </div>

            {/* Grouped Voice Selector */}
            <div className="space-y-1.5">
              <span className="block text-xs font-medium text-[var(--text-secondary)]">
                Gemini Voice
              </span>
              <VoiceSelector
                selectedVoiceId={draft.voice}
                onSelectVoice={(voice) => {
                  onChangeDraft({ ...draft, voice });
                  onUpdatePreferences({ lastUsedVoice: voice });
                }}
              />
            </div>

            {/* Narration Instructions */}
            <div className="space-y-1.5">
              <label
                htmlFor={styleId}
                className="block text-xs font-medium text-[var(--text-secondary)]"
              >
                Narration Style Instructions
              </label>
              <p id={`${styleId}-hint`} className="text-[11px] text-[var(--text-muted)]">
                Describe tone, emotion, and pace (sent as <code>speech_metadata.style</code> — not spoken aloud).
              </p>
              <textarea
                id={styleId}
                rows={3}
                aria-describedby={`${styleId}-hint`}
                value={draft.style}
                onChange={(e) => {
                  const style = e.target.value;
                  onChangeDraft({ ...draft, style });
                  onUpdatePreferences({ lastUsedStyle: style });
                }}
                placeholder="e.g., speaking rapidly, high pitch, energetic inflection"
                className="w-full resize-y rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-canvas)] p-3 text-xs leading-relaxed text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
              />
            </div>

            {/* FFmpeg Post-Processing Controls */}
            <div className="space-y-3 border-t border-[var(--border-subtle)] pt-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-[var(--text-secondary)]">
                  Audio Delivery Tuning (FFmpeg)
                </span>
                {((draft.speed ?? 1) !== 1 || (draft.pitchSemitones ?? 0) !== 0) && (
                  <button
                    type="button"
                    onClick={() =>
                      onChangeDraft({ ...draft, speed: 1, pitchSemitones: 0 })
                    }
                    className="text-[11px] font-medium text-[var(--accent-emerald)] hover:underline"
                  >
                    Reset to 1.0x / 0 st
                  </button>
                )}
              </div>

              <div className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <label htmlFor={speedAdjustId} className="text-[var(--text-secondary)]">
                    Speaking Speed
                  </label>
                  <span className="tabular-nums font-semibold text-[var(--accent-emerald)]">
                    {(draft.speed ?? 1).toFixed(2)}x
                  </span>
                </div>
                <input
                  id={speedAdjustId}
                  type="range"
                  min={0.75}
                  max={1.5}
                  step={0.05}
                  value={draft.speed ?? 1}
                  onChange={(e) =>
                    onChangeDraft({ ...draft, speed: Number(e.target.value) })
                  }
                  className="studio-range"
                  style={{
                    '--attr-min': 0.75,
                    '--attr-max': 1.5,
                    '--control-value': draft.speed ?? 1,
                  }}
                />
              </div>

              <div className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <label htmlFor={pitchAdjustId} className="text-[var(--text-secondary)]">
                    Pitch Shift
                  </label>
                  <span className="tabular-nums font-semibold text-[var(--accent-emerald)]">
                    {(draft.pitchSemitones ?? 0) > 0
                      ? `+${(draft.pitchSemitones ?? 0).toFixed(1)}`
                      : (draft.pitchSemitones ?? 0).toFixed(1)}{' '}
                    st
                  </span>
                </div>
                <input
                  id={pitchAdjustId}
                  type="range"
                  min={-4}
                  max={6}
                  step={0.5}
                  value={draft.pitchSemitones ?? 0}
                  onChange={(e) =>
                    onChangeDraft({ ...draft, pitchSemitones: Number(e.target.value) })
                  }
                  className="studio-range"
                  style={{
                    '--attr-min': -4,
                    '--attr-max': 6,
                    '--control-value': draft.pitchSemitones ?? 0,
                  }}
                />
              </div>

              <p className="text-[11px] text-[var(--text-muted)]">
                Applied via FFmpeg after Gemini synthesis so pace and pitch stay predictable and audible.
              </p>
            </div>
          </section>

          <GenerationPanel
            status={genStatus}
            statusMessage={genMessage}
            errorMessage={genError}
            isGenerating={isGenerating}
            canGenerate={Boolean(draft.content.trim() && draft.voice)}
            onGenerate={handleGenerateClick}
            onCancel={handleCancelGeneration}
          />
        </div>
      </div>

      <ConfirmDialog
        open={clearConfirmOpen}
        title="Clear script text?"
        message="This will clear the current text inside the Studio editor. Any saved copy in My Scripts will remain untouched."
        confirmLabel="Clear Editor"
        onConfirm={() => {
          onChangeDraft({ ...draft, content: '' });
          setClearConfirmOpen(false);
          showToast('Editor text cleared', 'info');
        }}
        onCancel={() => setClearConfirmOpen(false)}
      />
    </motion.div>
  );
}
