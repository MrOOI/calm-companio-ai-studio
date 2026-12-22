import { useEffect, useMemo, useState } from 'react';
import { Download } from 'lucide-react';
import {
  ChannelConfig,
  DEFAULT_CHANNEL_CONFIG,
  formatYouTubeSettingsDocument,
  validateChannelConfig,
} from './utils/channelKit';
import { exportTextFile } from './utils/canvasBrandRenderer';
import { BrandMark } from './components/BrandMark';
import { ChannelViewPreview } from './components/ChannelViewPreview';
import { BrandFilesStudio } from './components/BrandFilesStudio';
import { GeneratedVideosStudio } from './components/GeneratedVideosStudio';
import { StudioSettingsPanel } from './components/StudioSettingsPanel';
import { GrowthHooksPanel } from './components/GrowthHooksPanel';
import {
  CutVoiceState,
  VideoCutId,
  createInitialVoiceStateMap,
} from './utils/voiceSync';

type StudioTab = 'preview' | 'growth' | 'videos' | 'files' | 'settings';

const CONFIG_STORAGE_KEY = 'dota_mythos_channel_config_v2';
const CHECKLIST_STORAGE_KEY = 'dota_mythos_checklist_v2';

function loadSavedConfig(): ChannelConfig {
  try {
    const raw = localStorage.getItem(CONFIG_STORAGE_KEY);
    if (!raw) return DEFAULT_CHANNEL_CONFIG;
    const parsed = JSON.parse(raw) as Partial<ChannelConfig>;
    return { ...DEFAULT_CHANNEL_CONFIG, ...parsed };
  } catch {
    return DEFAULT_CHANNEL_CONFIG;
  }
}

function loadSavedChecklist(): string[] {
  try {
    const raw = localStorage.getItem(CHECKLIST_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export default function App() {
  const [activeTab, setActiveTab] = useState<StudioTab>('preview');
  const [config, setConfig] = useState<ChannelConfig>(loadSavedConfig);
  const [checkedIds, setCheckedIds] = useState<string[]>(loadSavedChecklist);
  const [toastMessage, setToastMessage] = useState<string>('');
  const [voiceByCut, setVoiceByCut] = useState<Record<VideoCutId, CutVoiceState>>(
    createInitialVoiceStateMap
  );

  useEffect(() => {
    try {
      localStorage.setItem(CONFIG_STORAGE_KEY, JSON.stringify(config));
    } catch {
      // Ignore storage quota errors
    }
  }, [config]);

  useEffect(() => {
    try {
      localStorage.setItem(CHECKLIST_STORAGE_KEY, JSON.stringify(checkedIds));
    } catch {
      // Ignore storage quota errors
    }
  }, [checkedIds]);

  const validationIssues = useMemo(() => validateChannelConfig(config), [config]);

  const handleUpdateConfig = (partial: Partial<ChannelConfig>) => {
    setConfig((prev) => ({ ...prev, ...partial }));
  };

  const handleResetDefaults = () => {
    setConfig(DEFAULT_CHANNEL_CONFIG);
    setToastMessage('Restored recommended Dota Mythos single-POV settings.');
    setTimeout(() => setToastMessage(''), 2500);
  };

  const handleToggleCheck = (id: string) => {
    setCheckedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleSelectTab = (tab: StudioTab) => {
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const handleExportGuide = () => {
    const doc = formatYouTubeSettingsDocument(config);
    exportTextFile(doc, 'dota-mythos-youtube-settings.txt');
    setToastMessage('Downloaded dota-mythos-youtube-settings.txt');
    setTimeout(() => setToastMessage(''), 2600);
  };

  const navItems: Array<{ id: StudioTab; label: string }> = [
    { id: 'preview', label: 'Channel View' },
    { id: 'growth', label: 'Growth & Hooks' },
    { id: 'videos', label: 'Generated Videos' },
    { id: 'files', label: 'Brand Files' },
    { id: 'settings', label: 'Studio Settings' },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[#0A0B0E] text-[#F3EDE2]">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-30 bg-[#0A0B0E]/95 backdrop-blur-sm border-b border-[#E2B76E]/12">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line Brand Wordmark */}
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              setActiveTab('preview');
            }}
            className="inline-flex items-center gap-2.5 text-base sm:text-lg font-display font-semibold tracking-wide text-[#F3EDE2] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#E2B76E]"
          >
            <BrandMark className="w-5 h-5 text-[#E2B76E]" color="#E2B76E" />
            <span>Dota Mythos</span>
          </a>

          {/* Zone 2: 5 Single-line Navigation Tabs */}
          <nav
            aria-label="Studio sections"
            className="hidden md:flex items-center gap-6"
          >
            {navItems.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelectTab(item.id)}
                  aria-current={active ? 'page' : undefined}
                  className={`py-1.5 text-sm font-medium border-b-2 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#E2B76E] ${
                    active
                      ? 'border-[#E2B76E] text-[#F3EDE2]'
                      : 'border-transparent text-[#A4AAB5] hover:text-[#F3EDE2]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: 1 Primary CTA */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={handleExportGuide}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold bg-[#E2B76E] text-[#0A0B0E] hover:bg-[#F3EDE2] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E2B76E]"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Export Kit</span>
            </button>
          </div>
        </div>

        {/* Mobile Secondary Navigation Row */}
        <nav
          aria-label="Mobile studio sections"
          className="md:hidden border-t border-[#E2B76E]/10 px-4 py-2 flex items-center gap-4 overflow-x-auto"
        >
          {navItems.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelectTab(item.id)}
                aria-current={active ? 'page' : undefined}
                className={`py-1 text-xs font-medium border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'border-[#E2B76E] text-[#F3EDE2]'
                    : 'border-transparent text-[#A4AAB5]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>
      </header>

      {/* Main Content */}
      <main id="top" className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-8 py-8 sm:py-12">
        {toastMessage && (
          <div
            role="status"
            aria-live="polite"
            className="mb-6 px-4 py-3 rounded-lg bg-[#12141A] border border-[#E2B76E]/30 text-xs font-medium text-[#E2B76E]"
          >
            {toastMessage}
          </div>
        )}

        {activeTab === 'preview' && (
          <ChannelViewPreview
            config={config}
            onNavigateTab={(tab) => handleSelectTab(tab)}
          />
        )}

        {activeTab === 'growth' && (
          <GrowthHooksPanel
            config={config}
            checkedIds={checkedIds}
            onUpdateConfig={handleUpdateConfig}
            onToggleCheck={handleToggleCheck}
          />
        )}

        {activeTab === 'videos' && (
          <GeneratedVideosStudio
            voiceByCut={voiceByCut}
            onUpdateVoiceByCut={setVoiceByCut}
          />
        )}

        {activeTab === 'files' && (
          <BrandFilesStudio
            config={config}
            onUpdateConfig={handleUpdateConfig}
            onNavigateVideos={() => {
              setActiveTab('videos');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        )}

        {activeTab === 'settings' && (
          <StudioSettingsPanel
            config={config}
            issues={validationIssues}
            onUpdateConfig={handleUpdateConfig}
            onResetDefaults={handleResetDefaults}
            onExportGuide={handleExportGuide}
          />
        )}
      </main>

      {/* Quiet Editorial Footer */}
      <footer className="border-t border-[#E2B76E]/12 py-6 px-4 sm:px-8">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[#A4AAB5]">
          <p>Dota Mythos · The Dark History Behind Every Hero · Daily 32s Lore Shorts</p>
          <div className="flex items-center gap-5">
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveTab(item.id);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="hover:text-[#F3EDE2] transition-colors whitespace-nowrap"
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>
      </footer>
    </div>
  );
}
