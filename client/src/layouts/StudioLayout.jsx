import { useEffect, useState } from 'react';
import {
  AudioLines,
  FileText,
  Library,
  Menu,
  Mic2,
  RefreshCw,
  Settings,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';

export const NAV_ITEMS = [
  { id: 'studio', label: 'Studio', icon: Mic2 },
  { id: 'scripts', label: 'My Scripts', icon: FileText },
  { id: 'library', label: 'Audio Library', icon: Library },
  { id: 'presets', label: 'Voice Presets', icon: SlidersHorizontal },
  { id: 'settings', label: 'Settings', icon: Settings },
];

function SidebarContent({ activePage, onNavigate, backendHealth, onCloseDrawer }) {
  const { status, refresh } = backendHealth;

  return (
    <div className="flex h-full flex-col justify-between bg-[var(--surface-panel)] p-4">
      <div className="space-y-6">
        <div className="flex items-center justify-between px-2 pt-1">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--accent-emerald-surface)] text-[var(--accent-emerald)]">
              <AudioLines className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <span className="block text-sm font-semibold tracking-tight text-[var(--text-primary)]">
                Narriva
              </span>
              <span className="block text-[11px] text-[var(--text-muted)]">
                Gemini Speech Studio
              </span>
            </div>
          </div>

          {onCloseDrawer && (
            <button
              type="button"
              onClick={onCloseDrawer}
              aria-label="Close navigation menu"
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] lg:hidden"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>

        <nav aria-label="Primary studio navigation">
          <ul className="space-y-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activePage === item.id;
              return (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => {
                      onNavigate(item.id);
                      onCloseDrawer?.();
                    }}
                    aria-current={isActive ? 'page' : undefined}
                    className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                      isActive
                        ? 'border border-[var(--accent-emerald)]/30 bg-[var(--accent-emerald-surface)] text-[var(--accent-emerald)]'
                        : 'border border-transparent text-[var(--text-secondary)] hover:bg-[var(--surface-elevated)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{item.label}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </nav>
      </div>

      {/* Backend connection status */}
      <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-canvas)] p-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <span
              aria-hidden="true"
              className={`h-2 w-2 shrink-0 rounded-full ${
                status === 'connected'
                  ? 'bg-[var(--accent-emerald)]'
                  : status === 'error'
                  ? 'bg-[var(--status-error)]'
                  : 'bg-[var(--status-warning)]'
              }`}
            />
            <span className="truncate text-xs font-medium text-[var(--text-secondary)]">
              {status === 'connected'
                ? 'API Connected'
                : status === 'error'
                ? 'API Offline'
                : 'Checking API...'}
            </span>
          </div>
          <button
            type="button"
            onClick={refresh}
            aria-label="Refresh backend connection status"
            className="flex h-6 w-6 items-center justify-center rounded text-[var(--text-muted)] hover:bg-[var(--surface-elevated)] hover:text-[var(--text-primary)]"
          >
            <RefreshCw
              className={`h-3 w-3 ${status === 'checking' ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
          </button>
        </div>
        <p className="mt-1 text-[11px] text-[var(--text-muted)]">
          {backendHealth.health?.geminiConfigured
            ? 'Gemini TTS: Configured'
            : status === 'connected'
            ? 'Gemini Key: Not set in server/.env'
            : 'Gemini TTS: Waiting on API'}
        </p>
      </div>
    </div>
  );
}

export function StudioLayout({ activePage, onNavigate, backendHealth, children }) {
  const [drawerOpen, setDrawerOpen] = useState(false);

  useEffect(() => {
    if (!drawerOpen) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        setDrawerOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [drawerOpen]);

  return (
    <div className="min-h-dvh bg-[var(--surface-canvas)] text-[var(--text-primary)] flex flex-col lg:flex-row">
      <a
        href="#main-workspace"
        className="visually-hidden fixed left-3 top-3 z-50 rounded-lg bg-[var(--accent-emerald)] px-3 py-2 text-xs font-semibold text-[#0b0d0e]"
      >
        Skip to main workspace
      </a>

      {/* Desktop persistent sidebar */}
      <aside className="hidden lg:block lg:w-64 lg:shrink-0 lg:border-r lg:border-[var(--border-subtle)]">
        <div className="sticky top-0 h-dvh">
          <SidebarContent
            activePage={activePage}
            onNavigate={onNavigate}
            backendHealth={backendHealth}
          />
        </div>
      </aside>

      {/* Mobile / Tablet top bar */}
      <header className="flex items-center justify-between border-b border-[var(--border-subtle)] bg-[var(--surface-panel)] px-4 py-3 lg:hidden">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--accent-emerald-surface)] text-[var(--accent-emerald)]">
            <AudioLines className="h-4 w-4" aria-hidden="true" />
          </div>
          <span className="text-sm font-semibold tracking-tight text-[var(--text-primary)]">
            Narriva
          </span>
        </div>

        <button
          type="button"
          onClick={() => setDrawerOpen(true)}
          aria-label="Open navigation menu"
          aria-expanded={drawerOpen}
          aria-controls="mobile-nav-drawer"
          className="flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-elevated)] text-[var(--text-primary)]"
        >
          <Menu className="h-4 w-4" aria-hidden="true" />
        </button>
      </header>

      {/* Mobile / Tablet drawer */}
      <AnimatePresence>
        {drawerOpen && (
          <div className="fixed inset-0 z-40 lg:hidden">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.16 }}
              onClick={() => setDrawerOpen(false)}
              className="fixed inset-0 bg-black/70"
              aria-hidden="true"
            />
            <motion.aside
              id="mobile-nav-drawer"
              aria-label="Mobile navigation"
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'tween', duration: 0.2 }}
              className="fixed inset-y-0 left-0 w-72 max-w-[82dvw] border-r border-[var(--border-subtle)] shadow-2xl"
            >
              <SidebarContent
                activePage={activePage}
                onNavigate={onNavigate}
                backendHealth={backendHealth}
                onCloseDrawer={() => setDrawerOpen(false)}
              />
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      {/* Main workspace */}
      <main id="main-workspace" tabindex="-1" className="flex-1 min-w-0">
        <div className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          {children}
        </div>
      </main>
    </div>
  );
}
