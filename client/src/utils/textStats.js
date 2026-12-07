export function getTextStats(text, wordsPerMinute = 150) {
  const safeText = typeof text === 'string' ? text : '';
  const trimmed = safeText.trim();
  const characterCount = safeText.length;

  if (!trimmed) {
    return {
      characterCount: 0,
      wordCount: 0,
      paragraphCount: 0,
      estimatedSeconds: 0,
      estimatedFormatted: '0:00',
    };
  }

  // Strip inline vocal tags like <short pause> from spoken word count estimate
  const spokenOnly = trimmed.replace(/<[^>]+>/g, ' ').trim();
  const words = spokenOnly ? spokenOnly.split(/\s+/).filter(Boolean) : [];
  const wordCount = words.length;
  const paragraphCount = trimmed.split(/\n\s*\n/).filter((p) => p.trim().length > 0).length;

  const rate = Math.max(80, Math.min(260, Number(wordsPerMinute) || 150));
  const pauseTags = (trimmed.match(/<(short pause|long pause|breath|sigh)>/gi) || []).length;
  const estimatedSeconds = Math.round((wordCount / rate) * 60 + pauseTags * 0.8);

  return {
    characterCount,
    wordCount,
    paragraphCount,
    estimatedSeconds,
    estimatedFormatted: formatDuration(estimatedSeconds),
  };
}

export function formatDuration(totalSeconds) {
  if (!Number.isFinite(totalSeconds) || totalSeconds <= 0) {
    return '0:00';
  }
  const rounded = Math.floor(totalSeconds);
  const hours = Math.floor(rounded / 3600);
  const minutes = Math.floor((rounded % 3600) / 60);
  const seconds = rounded % 60;

  if (hours > 0) {
    return `${hours}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
  }
  return `${minutes}:${String(seconds).padStart(2, '0')}`;
}

export function formatBytes(bytes) {
  if (!Number.isFinite(bytes) || bytes <= 0) {
    return '0 B';
  }
  const units = ['B', 'KB', 'MB', 'GB'];
  const idx = Math.min(units.length - 1, Math.floor(Math.log(bytes) / Math.log(1024)));
  const value = bytes / 1024 ** idx;
  return `${value.toFixed(idx === 0 ? 0 : 1)} ${units[idx]}`;
}

export function formatRelativeDate(isoDate) {
  if (!isoDate) return '';
  try {
    return new Intl.DateTimeFormat(undefined, {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(isoDate));
  } catch {
    return isoDate;
  }
}
