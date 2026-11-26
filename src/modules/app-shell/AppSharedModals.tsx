/**
 * Windows shared by every shell route: PGN import, general settings, engine
 * settings, licence and appearance.
 *
 * @remarks
 * Extracted from `App.tsx` (lot 10), JSX unchanged: the same windows mount on
 * the home, setup and board routes, once per route.
 *
 * @packageDocumentation
 */
import { PgnImportModal } from '../board-ui/PgnImportModal';
import { GeneralSettingsDialog } from '../board-ui/GeneralSettingsDialog';
import { EngineSettingsModal } from '../board-ui/EngineSettingsModal';
import { LicenseModal } from '../board-ui/LicenseModal';
import { ThemeSelector } from '../board-ui/ThemeSelector';
import { saveAnalysisBanner } from '../preferences/analysis-display-storage';
import type { AppWindows, EngineSession } from './app-shell-types';

/** Props of {@link AppSharedModals}: the window states and what the windows drive. */
export interface AppSharedModalsProps {
  windows: AppWindows;
  engineAnalysis: EngineSession;
  onLoadPgn: (pgnContent: string) => { success: boolean; errors: string[] };
  canShowDetailedBanner: boolean;
  showAnalysisBanner: boolean;
  setShowAnalysisBanner: (enabled: boolean) => void;
  onOpenAppearance: () => void;
}

/** The windows every route renders next to its own content. */
export function AppSharedModals({
  windows,
  engineAnalysis,
  onLoadPgn,
  canShowDetailedBanner,
  showAnalysisBanner,
  setShowAnalysisBanner,
  onOpenAppearance,
}: AppSharedModalsProps) {
  const {
    isImportModalOpen,
    setIsImportModalOpen,
    modalInitialTab,
    isGeneralSettingsOpen,
    setIsGeneralSettingsOpen,
    isSettingsModalOpen,
    setIsSettingsModalOpen,
    isLicenseModalOpen,
    setIsLicenseModalOpen,
  } = windows;
  return (
    <>
      {/* PGN Import Modal */}
      <PgnImportModal
        isOpen={isImportModalOpen}
        onClose={() => setIsImportModalOpen(false)}
        onLoadPgn={onLoadPgn}
        initialTab={modalInitialTab}
      />

      <GeneralSettingsDialog
        isOpen={isGeneralSettingsOpen}
        onClose={() => setIsGeneralSettingsOpen(false)}
        analysisBanner={
          canShowDetailedBanner
            ? {
                enabled: showAnalysisBanner,
                onChange: (enabled) => {
                  setShowAnalysisBanner(enabled);
                  saveAnalysisBanner(enabled);
                },
              }
            : undefined
        }
        onOpenAppearance={() => {
          setIsGeneralSettingsOpen(false);
          onOpenAppearance();
        }}
        onOpenEngine={() => {
          setIsGeneralSettingsOpen(false);
          setIsSettingsModalOpen(true);
        }}
      />

      {/* Engine Settings Modal */}
      <EngineSettingsModal
        isOpen={isSettingsModalOpen}
        onClose={() => setIsSettingsModalOpen(false)}
        currentSettings={engineAnalysis.engineSettings}
        onSave={engineAnalysis.updateEngineSettings}
        onReset={engineAnalysis.resetEngineSettings}
        engineSwitch={engineAnalysis.engineSwitch}
        onCancelSwitch={engineAnalysis.cancelEngineSwitch}
      />

      {/* License & Source Code Modal */}
      <LicenseModal isOpen={isLicenseModalOpen} onClose={() => setIsLicenseModalOpen(false)} />

      {/* Board & Piece Theme Selector Modal (opened from home or board controls) */}
      <ThemeSelector showTrigger={false} />
    </>
  );
}
