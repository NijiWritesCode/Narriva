import { useId, useMemo, useState } from 'react';
import { Check, Search, Volume2 } from 'lucide-react';
import { GEMINI_VOICES, VOICE_CATEGORIES, getVoiceById } from '../utils/voices.js';

export function VoiceSelector({ selectedVoiceId, onSelectVoice }) {
  const [category, setCategory] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const searchId = useId();

  const selectedVoice = useMemo(() => getVoiceById(selectedVoiceId), [selectedVoiceId]);

  const filteredVoices = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return GEMINI_VOICES.filter((voice) => {
      const matchesCategory = category === 'All' || voice.category === category;
      if (!matchesCategory) return false;
      if (!q) return true;
      return (
        voice.name.toLowerCase().includes(q) ||
        voice.characteristic.toLowerCase().includes(q) ||
        voice.description.toLowerCase().includes(q)
      );
    });
  }, [category, searchQuery]);

  return (
    <div className="space-y-3">
      {/* Active voice summary */}
      <div className="rounded-lg border border-[var(--accent-emerald)]/35 bg-[var(--accent-emerald-surface)] p-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Volume2 className="h-4 w-4 text-[var(--accent-emerald)]" aria-hidden="true" />
            <span className="text-sm font-semibold text-[var(--text-primary)]">
              {selectedVoice.name}
            </span>
          </div>
          <span className="rounded-md border border-[var(--accent-emerald)]/30 bg-[var(--surface-panel)] px-2 py-0.5 text-[11px] font-medium text-[var(--accent-emerald)]">
            {selectedVoice.characteristic}
          </span>
        </div>
        <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">
          {selectedVoice.description}
        </p>
      </div>

      {/* Search */}
      <div className="relative">
        <label htmlFor={searchId} className="visually-hidden">
          Search Gemini voices
        </label>
        <Search
          className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-muted)]"
          aria-hidden="true"
        />
        <input
          id={searchId}
          type="search"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search 30 Gemini voices..."
          className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-canvas)] py-1.5 pl-8 pr-3 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
        />
      </div>

      {/* Category tabs */}
      <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter voices by style category">
        {VOICE_CATEGORIES.map((cat) => {
          const active = category === cat;
          return (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              aria-pressed={active}
              className={`rounded-md border px-2 py-1 text-[11px] font-medium transition-colors ${
                active
                  ? 'border-[var(--accent-emerald)]/50 bg-[var(--accent-emerald-surface)] text-[var(--accent-emerald)]'
                  : 'border-[var(--border-subtle)] bg-[var(--surface-elevated)] text-[var(--text-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)]'
              }`}
            >
              {cat}
            </button>
          );
        })}
      </div>

      {/* Voice list */}
      <div
        role="radiogroup"
        aria-label="Gemini prebuilt studio voices"
        className="max-h-60 space-y-1.5 overflow-y-auto pr-1"
      >
        {filteredVoices.length === 0 ? (
          <p className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-canvas)] px-3 py-4 text-center text-xs text-[var(--text-muted)]">
            No Gemini voices match "{searchQuery}".
          </p>
        ) : (
          filteredVoices.map((voice) => {
            const isSelected = voice.id === selectedVoiceId;
            return (
              <button
                key={voice.id}
                type="button"
                role="radio"
                aria-checked={isSelected}
                onClick={() => onSelectVoice(voice.id)}
                className={`w-full rounded-lg border px-3 py-2 text-left transition-colors ${
                  isSelected
                    ? 'border-[var(--accent-emerald)] bg-[var(--surface-elevated)]'
                    : 'border-[var(--border-subtle)] bg-[var(--surface-canvas)] hover:border-[var(--border-strong)] hover:bg-[var(--surface-elevated)]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold text-[var(--text-primary)]">
                      {voice.name}
                    </span>
                    <span className="text-[11px] text-[var(--text-muted)]">
                      {voice.characteristic}
                    </span>
                  </div>
                  {isSelected && (
                    <Check className="h-3.5 w-3.5 text-[var(--accent-emerald)]" aria-hidden="true" />
                  )}
                </div>
                <p className="mt-1 line-clamp-1 text-[11px] text-[var(--text-secondary)]">
                  {voice.description}
                </p>
              </button>
            );
          })
        )}
      </div>
    </div>
  );
}
