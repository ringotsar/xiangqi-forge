/**
 * Window, sidebar and mobile-sheet states of the application shell.
 *
 * @remarks
 * Extracted from `App.tsx` (lot 10). The shell opens and closes these windows
 * from many surfaces (home, sidebar, mobile header, sheets); one hook owns the
 * flags and the two database/import openers so `App.tsx` only wires them to the
 * components. The sidebar collapse is persisted through the preferences
 * module.
 *
 * @packageDocumentation
 */
import { useCallback, useState } from 'react';
import { loadSidebarCollapsed, saveSidebarCollapsed } from '../preferences/desktop-layout-storage';
import type { AppWindows } from './app-shell-types';

/** Owns every transient window state of the shell. */
export function useAppWindows(): AppWindows {
  const [isImportModalOpen, setIsImportModalOpen] = useState<boolean>(false);
  const [modalInitialTab, setModalInitialTab] = useState<'database' | 'import'>('database');
  const [isGeneralSettingsOpen, setIsGeneralSettingsOpen] = useState(false);
  const [isSettingsModalOpen, setIsSettingsModalOpen] = useState<boolean>(false);
  const [isLicenseModalOpen, setIsLicenseModalOpen] = useState<boolean>(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState<boolean>(false);
  const [mobileSheetOpen, setMobileSheetOpen] = useState<boolean>(false);
  const [mobileSheetTab, setMobileSheetTab] = useState<AppWindows['mobileSheetTab']>('moves');
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(loadSidebarCollapsed);

  const toggleSidebar = useCallback(() => {
    setIsSidebarCollapsed((prev) => {
      const next = !prev;
      saveSidebarCollapsed(next);
      return next;
    });
  }, []);

  const openDatabaseModal = useCallback(() => {
    setModalInitialTab('database');
    setIsImportModalOpen(true);
  }, []);

  const openImportModal = useCallback(() => {
    setModalInitialTab('import');
    setIsImportModalOpen(true);
  }, []);

  return {
    isImportModalOpen,
    setIsImportModalOpen,
    modalInitialTab,
    setModalInitialTab,
    isGeneralSettingsOpen,
    setIsGeneralSettingsOpen,
    isSettingsModalOpen,
    setIsSettingsModalOpen,
    isLicenseModalOpen,
    setIsLicenseModalOpen,
    mobileMenuOpen,
    setMobileMenuOpen,
    mobileSheetOpen,
    setMobileSheetOpen,
    mobileSheetTab,
    setMobileSheetTab,
    isSidebarCollapsed,
    toggleSidebar,
    openDatabaseModal,
    openImportModal,
  };
}
