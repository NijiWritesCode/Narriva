import { useEffect, useState } from 'react';
import { ToastContainer } from './components/ToastContainer.jsx';
import { useAudioLibrary } from './hooks/useAudioLibrary.js';
import { useBackendHealth } from './hooks/useBackendHealth.js';
import { usePreferences } from './hooks/usePreferences.js';
import { usePresets } from './hooks/usePresets.js';
import { useScripts } from './hooks/useScripts.js';
import { useToast } from './hooks/useToast.js';
import { StudioLayout } from './layouts/StudioLayout.jsx';
import { AudioLibraryPage } from './pages/AudioLibraryPage.jsx';
import { ScriptsPage } from './pages/ScriptsPage.jsx';
import { SettingsPage } from './pages/SettingsPage.jsx';
import { StudioPage } from './pages/StudioPage.jsx';
import { VoicePresetsPage } from './pages/VoicePresetsPage.jsx';
import { clearAllStores } from './services/indexedDbService.js';

const PAGE_TITLES = {
  studio: 'Studio | Narriva',
  scripts: 'My Scripts | Narriva',
  library: 'Audio Library | Narriva',
  presets: 'Voice Presets | Narriva',
  settings: 'Settings | Narriva',
};

export default function App() {
  const [activePage, setActivePage] = useState('studio');
  const [activeTrack, setActiveTrack] = useState(null);

  const backendHealth = useBackendHealth();
  const { preferences, updatePreferences, resetAllPreferences } = usePreferences();
  const {
    scripts,
    loading: scriptsLoading,
    error: scriptsError,
    refresh: refreshScripts,
    saveScript,
    duplicateScript,
    removeScript,
  } = useScripts();
  const {
    presets,
    loading: presetsLoading,
    error: presetsError,
    refresh: refreshPresets,
    savePreset,
    removePreset,
    restoreDefaults,
  } = usePresets();
  const {
    audioItems,
    loading: audioLoading,
    error: audioError,
    refresh: refreshAudio,
    addAudioItem,
    renameAudioItem,
    removeAudioItem,
  } = useAudioLibrary();
  const { toasts, showToast, dismissToast } = useToast();

  const [studioDraft, setStudioDraft] = useState(() => ({
    scriptId: null,
    title: '',
    content: '',
    voice: preferences.lastUsedVoice || preferences.defaultVoice || 'Charon',
    model: preferences.lastUsedModel || preferences.defaultModel || 'gemini-3.8-flash-tts',
    style: preferences.lastUsedStyle || '',
    speed: 1,
    pitchSemitones: 0,
    format: preferences.defaultFormat || 'wav',
    presetId: preferences.lastUsedPresetId || '',
  }));

  useEffect(() => {
    document.title = PAGE_TITLES[activePage] || 'Narriva — Personal AI Narration Studio';
  }, [activePage]);

  const handleOpenScriptInStudio = (script) => {
    setStudioDraft((prev) => ({
      ...prev,
      scriptId: script.id,
      title: script.title,
      content: script.content,
    }));
    setActivePage('studio');
    showToast(`Loaded "${script.title}" into Studio`, 'info');
  };

  const handleApplyPresetInStudio = (preset) => {
    setStudioDraft((prev) => ({
      ...prev,
      presetId: preset.id,
      voice: preset.voice,
      model: preset.model,
      style: preset.style,
    }));
    updatePreferences({
      lastUsedPresetId: preset.id,
      lastUsedVoice: preset.voice,
      lastUsedModel: preset.model,
      lastUsedStyle: preset.style,
    });
    setActivePage('studio');
    showToast(`Applied "${preset.name}" in Studio`, 'success');
  };

  const handleRegenerateInStudio = (audioItem) => {
    setStudioDraft((prev) => ({
      ...prev,
      scriptId: null,
      title: audioItem.title,
      content: audioItem.scriptText,
      voice: audioItem.voice,
      model: audioItem.model || prev.model,
      style: audioItem.style || '',
      format: audioItem.format || prev.format,
      presetId: '',
    }));
    setActivePage('studio');
    showToast(`Loaded "${audioItem.title}" into Studio`, 'info');
  };

  const handleClearAllData = async () => {
    await clearAllStores();
    const defaults = resetAllPreferences();
    await Promise.all([refreshScripts(), refreshPresets(), refreshAudio()]);
    setActiveTrack(null);
    setStudioDraft({
      scriptId: null,
      title: '',
      content: '',
      voice: defaults.defaultVoice,
      model: defaults.defaultModel,
      style: '',
      speed: 1,
      pitchSemitones: 0,
      format: defaults.defaultFormat,
      presetId: '',
    });
  };

  return (
    <>
      <StudioLayout
        activePage={activePage}
        onNavigate={setActivePage}
        backendHealth={backendHealth}
      >
        {activePage === 'studio' && (
          <StudioPage
            draft={studioDraft}
            onChangeDraft={setStudioDraft}
            presets={presets}
            preferences={preferences}
            onUpdatePreferences={updatePreferences}
            onSaveScript={saveScript}
            onAddAudioItem={addAudioItem}
            onNavigate={setActivePage}
            showToast={showToast}
            activeTrack={activeTrack}
            onSetActiveTrack={setActiveTrack}
          />
        )}

        {activePage === 'scripts' && (
          <ScriptsPage
            scripts={scripts}
            loading={scriptsLoading}
            error={scriptsError}
            speakingRateWpm={preferences.speakingRateWpm}
            onSaveScript={saveScript}
            onDuplicateScript={duplicateScript}
            onDeleteScript={removeScript}
            onOpenInStudio={handleOpenScriptInStudio}
            showToast={showToast}
          />
        )}

        {activePage === 'library' && (
          <AudioLibraryPage
            audioItems={audioItems}
            loading={audioLoading}
            error={audioError}
            onRenameAudio={renameAudioItem}
            onDeleteAudio={removeAudioItem}
            onRegenerateInStudio={handleRegenerateInStudio}
            onNavigate={setActivePage}
            showToast={showToast}
          />
        )}

        {activePage === 'presets' && (
          <VoicePresetsPage
            presets={presets}
            loading={presetsLoading}
            error={presetsError}
            onSavePreset={savePreset}
            onDeletePreset={removePreset}
            onRestoreDefaults={restoreDefaults}
            onApplyPresetInStudio={handleApplyPresetInStudio}
            showToast={showToast}
          />
        )}

        {activePage === 'settings' && (
          <SettingsPage
            preferences={preferences}
            presets={presets}
            backendHealth={backendHealth}
            onUpdatePreferences={updatePreferences}
            onResetPreferences={resetAllPreferences}
            onClearAllData={handleClearAllData}
            showToast={showToast}
          />
        )}
      </StudioLayout>

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </>
  );
}
