/**
 * Provides the UI for loading and parsing PGN text or sample games.
 *
 * @remarks
 * File and text input are passed to parser callbacks; game-state replacement
 * remains outside the modal.
 *
 * @packageDocumentation
 */
import React, { useState, useMemo, useEffect } from 'react';
import {
  Upload,
  FileText,
  AlertTriangle,
  Check,
  BookOpen,
  X,
  Search,
  Trophy,
  Calendar,
  Tag,
  Info,
  Sparkles,
  Eye,
  EyeOff,
} from 'lucide-react';
import { gameDatabase, GameEntry, GameCategory } from '../game-database';
import { SAMPLE_GAMES } from './sample-games';
import { useI18n } from '../i18n';

interface PgnImportModalProps {
  isOpen: boolean;
  onClose: () => void;
  onLoadPgn: (pgnContent: string) => { success: boolean; errors: string[] };
  initialTab?: 'database' | 'import';
}

type CategoryFilter = 'all' | 'memorable' | GameCategory;

/** Imports PGN text and reports parsing issues to the user. */
export const PgnImportModal: React.FC<PgnImportModalProps> = ({
  isOpen,
  onClose,
  onLoadPgn,
  initialTab = 'database',
}) => {
  const { t } = useI18n();
  const [activeTab, setActiveTab] = useState<'database' | 'import'>(initialTab);
  const [pgnText, setPgnText] = useState('');
  const [isDragging, setIsDragging] = useState(false);
  const [errorMessages, setErrorMessages] = useState<string[]>([]);
  const [selectedSampleIndex, setSelectedSampleIndex] = useState<number | ''>('');

  // Database browser state
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<CategoryFilter>('memorable');
  const [selectedGameId, setSelectedGameId] = useState<string>('qi-xing-ju-hui-1808');
  const [showPgnPreview, setShowPgnPreview] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setActiveTab(initialTab);
      setErrorMessages([]);
    }
  }, [isOpen, initialTab]);

  // Handle escape key
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  // Filtered games in the database
  const filteredGames = useMemo(() => {
    let list: GameEntry[];
    if (searchQuery.trim()) {
      list = gameDatabase.search(searchQuery.trim());
    } else if (selectedCategory === 'all') {
      list = gameDatabase.getAll();
    } else if (selectedCategory === 'memorable') {
      list = gameDatabase.getMemorableGames();
    } else {
      list = gameDatabase.getByCategory(selectedCategory as GameCategory);
    }
    return list;
  }, [searchQuery, selectedCategory]);

  // Currently selected game for the detail view
  const selectedGame = useMemo(() => {
    const found = gameDatabase.getById(selectedGameId);
    if (found) return found;
    return filteredGames[0] ?? gameDatabase.getMemorableGames()[0]!;
  }, [selectedGameId, filteredGames]);

  if (!isOpen) return null;

  const handleTextSubmit = () => {
    if (!pgnText.trim()) return;
    const res = onLoadPgn(pgnText);
    if (res.success) {
      setErrorMessages([]);
      onClose();
    } else {
      setErrorMessages(res.errors);
    }
  };

  const handleLoadGame = (game: GameEntry) => {
    const res = onLoadPgn(game.pgn);
    if (res.success) {
      setErrorMessages([]);
      onClose();
    } else {
      setErrorMessages(res.errors);
    }
  };

  const handleFileDrop = (e: React.DragEvent<HTMLElement>) => {
    e.preventDefault();
    setIsDragging(false);

    const file = e.dataTransfer.files[0];
    if (file) {
      readFile(file);
    }
  };

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      readFile(file);
    }
  };

  const readFile = (file: File) => {
    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      if (content) {
        setPgnText(content);
        const res = onLoadPgn(content);
        if (res.success) {
          setErrorMessages([]);
          onClose();
        } else {
          setErrorMessages(res.errors);
        }
      }
    };
    reader.readAsText(file);
  };

  const handleSelectSample = (idx: number) => {
    setSelectedSampleIndex(idx);
    const sample = SAMPLE_GAMES[idx];
    if (sample) {
      setPgnText(sample.pgn);
      const res = onLoadPgn(sample.pgn);
      if (res.success) {
        setErrorMessages([]);
        onClose();
      } else {
        setErrorMessages(res.errors);
      }
    }
  };

  return (
    <div
      role="dialog"
      data-testid="pgn-modal"
      aria-modal="true"
      aria-label={t('pgnModal.title', 'Parties de Xiangqi')}
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 dark:bg-black/80 backdrop-blur-sm animate-fade-in"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative w-full max-w-5xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl flex flex-col text-slate-800 dark:text-slate-100 max-h-[92vh] overflow-hidden transition-colors">
        {/* Header with Navigation Tabs */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-900/60">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-red-600/10 text-red-600 dark:text-red-400">
              <BookOpen className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <span>{t('pgnModal.title', 'Parties de Xiangqi')}</span>
                <span className="text-xs px-2 py-0.5 rounded-full bg-red-100 dark:bg-red-950/70 text-red-700 dark:text-red-300 font-semibold border border-red-200 dark:border-red-800">
                  Base de données
                </span>
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 hidden sm:block">
                Explorez les 10 parties historiques mémorables ou importez un fichier PGN personnalisé
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Tab switchers */}
            <div className="flex items-center bg-slate-200/80 dark:bg-slate-800 p-1 rounded-xl text-xs font-semibold">
              <button
                type="button"
                data-testid="tab-database"
                onClick={() => setActiveTab('database')}
                className={`px-3 py-1.5 rounded-lg flex items-center gap-1.5 transition-all ${
                  activeTab === 'database'
                    ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                <span>{t('ui.database.library')}</span>
                <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-300">
                  10
                </span>
              </button>

              <button
                type="button"
                data-testid="tab-import"
                onClick={() => setActiveTab('import')}
                className={`px-3 py-1.5 rounded-lg flex items-center gap-1.5 transition-all ${
                  activeTab === 'import'
                    ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <Upload className="w-3.5 h-3.5" />
                <span>{t('ui.database.importPgn')}</span>
              </button>
            </div>

            <button
              data-testid="pgn-modal-close"
              onClick={onClose}
              className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 transition-colors ml-2"
              title={t('ui.database.close')}
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Error message banner */}
        {errorMessages.length > 0 && (
          <div data-testid="pgn-error-banner" className="mx-6 mt-4 p-3 bg-red-50 dark:bg-red-950/80 border border-red-200 dark:border-red-800 rounded-xl flex items-start gap-3 text-red-800 dark:text-red-200 text-xs">
            <AlertTriangle className="w-5 h-5 text-red-500 dark:text-red-400 flex-shrink-0 mt-0.5" />
            <div className="flex flex-col gap-1">
              <strong className="font-semibold text-red-900 dark:text-red-300">
                {t('pgnModal.errorTitle', "Erreur lors de l'analyse du PGN:")}
              </strong>
              <ul className="list-disc list-inside space-y-0.5">
                {errorMessages.map((msg, i) => (
                  <li key={i}>{msg}</li>
                ))}
              </ul>
            </div>
          </div>
        )}

        {/* TAB 1: Games Database Explorer */}
        {activeTab === 'database' && (
          <div className="flex-1 overflow-hidden flex flex-col md:grid md:grid-cols-12 min-h-[460px]">
            {/* Left Column: Search & Games List (Cols 1..5) */}
            <div className="md:col-span-5 border-r border-slate-200 dark:border-slate-800 flex flex-col h-full bg-slate-50/40 dark:bg-slate-950/30 overflow-hidden">
              {/* Search & Category Pills */}
              <div className="p-3 border-b border-slate-200 dark:border-slate-800 flex flex-col gap-2">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    data-testid="search-game-input"
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder={t('ui.database.searchPlaceholder')}
                    className="w-full pl-8 pr-7 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-red-500"
                  />
                  {searchQuery && (
                    <button
                      onClick={() => setSearchQuery('')}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  )}
                </div>

                {/* Category Pills */}
                <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-[11px] font-medium no-scrollbar">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedCategory('memorable');
                      setSearchQuery('');
                    }}
                    className={`px-2.5 py-1 rounded-lg whitespace-nowrap transition-colors ${
                      selectedCategory === 'memorable'
                        ? 'bg-amber-500 text-white font-semibold shadow-sm'
                        : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    {t('ui.database.memorable')}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedCategory('all');
                      setSearchQuery('');
                    }}
                    className={`px-2.5 py-1 rounded-lg whitespace-nowrap transition-colors ${
                      selectedCategory === 'all'
                        ? 'bg-red-600 text-white font-semibold shadow-sm'
                        : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    {t('ui.database.all')} ({gameDatabase.getAll().length})
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedCategory('ancient-study');
                      setSearchQuery('');
                    }}
                    className={`px-2.5 py-1 rounded-lg whitespace-nowrap transition-colors ${
                      selectedCategory === 'ancient-study'
                        ? 'bg-red-600 text-white font-semibold shadow-sm'
                        : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    {t('ui.database.studies')}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedCategory('national-championship');
                      setSearchQuery('');
                    }}
                    className={`px-2.5 py-1 rounded-lg whitespace-nowrap transition-colors ${
                      selectedCategory === 'national-championship'
                        ? 'bg-red-600 text-white font-semibold shadow-sm'
                        : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    {t('ui.database.championships')}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedCategory('modern-masters');
                      setSearchQuery('');
                    }}
                    className={`px-2.5 py-1 rounded-lg whitespace-nowrap transition-colors ${
                      selectedCategory === 'modern-masters'
                        ? 'bg-red-600 text-white font-semibold shadow-sm'
                        : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    Élite moderne
                  </button>
                </div>
              </div>

              {/* Scrollable Games List */}
              <div className="flex-1 overflow-y-auto p-2 space-y-1.5 max-h-[500px]">
                {filteredGames.length === 0 ? (
                  <div className="p-8 text-center text-slate-400 text-xs">
                    Aucune partie trouvée pour cette recherche
                  </div>
                ) : (
                  filteredGames.map((game) => {
                    const isSelected = selectedGame?.id === game.id;
                    return (
                      <button
                        key={game.id}
                        type="button"
                        data-testid={`game-item-${game.id}`}
                        onClick={() => setSelectedGameId(game.id)}
                        className={`w-full text-left p-2.5 rounded-xl border transition-all flex flex-col gap-1.5 ${
                          isSelected
                            ? 'bg-red-50 dark:bg-red-950/40 border-red-500 dark:border-red-600 shadow-sm'
                            : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:bg-slate-100/70 dark:hover:bg-slate-800/60'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <span className="font-semibold text-xs text-slate-900 dark:text-white line-clamp-1">
                            {game.title}
                          </span>
                          <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-mono flex-shrink-0">
                            {game.year}
                          </span>
                        </div>

                        <div className="flex items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                          {game.chineseTitle && (
                            <span className="font-chinese font-semibold text-amber-600 dark:text-amber-400">
                              {game.chineseTitle}
                            </span>
                          )}
                          <span>•</span>
                          <span className="truncate">{game.categoryLabel}</span>
                          <span className="ml-auto font-mono text-[10px] font-bold text-slate-700 dark:text-slate-300">
                            {game.result}
                          </span>
                        </div>

                        <p className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-1">
                          {game.shortDescription}
                        </p>
                      </button>
                    );
                  })
                )}
              </div>
            </div>

            {/* Right Column: Selected Game Detail Inspector (Cols 6..12) */}
            <div className="md:col-span-7 flex flex-col h-full overflow-hidden bg-white dark:bg-slate-900">
              {selectedGame ? (
                <div className="flex-1 overflow-y-auto p-5 flex flex-col gap-4 max-h-[500px]">
                  {/* Hero Header */}
                  <div className="flex flex-col gap-1.5 pb-3 border-b border-slate-200 dark:border-slate-800">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-xs px-2 py-0.5 rounded-full bg-red-100 dark:bg-red-950 text-red-700 dark:text-red-300 font-bold border border-red-200 dark:border-red-900">
                        {selectedGame.categoryLabel}
                      </span>
                      <span className="text-xs px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-semibold flex items-center gap-1">
                        <Calendar className="w-3 h-3 text-slate-400" />
                        {selectedGame.period}
                      </span>
                      <span
                        className={`text-xs px-2 py-0.5 rounded-full font-bold ml-auto ${
                          selectedGame.result === '1-0'
                            ? 'bg-red-100 dark:bg-red-950 text-red-700 dark:text-red-300'
                            : selectedGame.result === '0-1'
                            ? 'bg-slate-200 dark:bg-slate-800 text-slate-900 dark:text-slate-100'
                            : 'bg-blue-100 dark:bg-blue-950 text-blue-700 dark:text-blue-300'
                        }`}
                      >
                        {selectedGame.resultLabel}
                      </span>
                    </div>

                    <h3 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white leading-tight mt-1">
                      {selectedGame.title}
                    </h3>

                    {selectedGame.chineseTitle && (
                      <div className="text-sm font-chinese font-semibold text-amber-600 dark:text-amber-400">
                        {selectedGame.chineseTitle}
                      </div>
                    )}

                    {/* Players Match Banner */}
                    <div className="grid grid-cols-2 gap-3 mt-2 p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800">
                      <div className="flex items-center gap-2">
                        <div className="w-3 h-3 rounded-full bg-red-600 flex-shrink-0" />
                        <div className="text-xs">
                          <div className="text-[10px] uppercase font-bold text-red-600 dark:text-red-400">
                            {t('ui.database.red')}
                          </div>
                          <div className="font-semibold text-slate-900 dark:text-white truncate">
                            {selectedGame.redPlayer}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <div className="w-3 h-3 rounded-full bg-slate-800 dark:bg-slate-200 flex-shrink-0" />
                        <div className="text-xs">
                          <div className="text-[10px] uppercase font-bold text-slate-500 dark:text-slate-400">
                            {t('ui.database.black')}
                          </div>
                          <div className="font-semibold text-slate-900 dark:text-white truncate">
                            {selectedGame.blackPlayer}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Section 1: Contexte */}
                  <div className="flex flex-col gap-1 p-3 rounded-xl bg-slate-50 dark:bg-slate-950/40 border border-slate-200 dark:border-slate-800/80">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900 dark:text-white">
                      <Info className="w-3.5 h-3.5 text-blue-500" />
                      <span>{t('ui.database.context')}</span>
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                      {selectedGame.context}
                    </p>
                  </div>

                  {/* Section 2: Configuration */}
                  <div className="flex flex-col gap-1 p-3 rounded-xl bg-slate-50 dark:bg-slate-950/40 border border-slate-200 dark:border-slate-800/80">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900 dark:text-white">
                      <Trophy className="w-3.5 h-3.5 text-amber-500" />
                      <span>{t('ui.database.configuration')}</span>
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                      {selectedGame.configuration}
                    </p>
                  </div>

                  {/* Section 3: Portée historique */}
                  <div className="flex flex-col gap-1 p-3 rounded-xl bg-amber-50/60 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-900/40">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-amber-900 dark:text-amber-200">
                      <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                      <span>{t('ui.database.significance')}</span>
                    </div>
                    <p className="text-xs text-slate-700 dark:text-slate-200 leading-relaxed">
                      {selectedGame.historicalSignificance}
                    </p>
                  </div>

                  {/* Tags */}
                  {selectedGame.tags && selectedGame.tags.length > 0 && (
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <Tag className="w-3 h-3 text-slate-400" />
                      {selectedGame.tags.map((tag) => (
                        <span
                          key={tag}
                          className="text-[10px] px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-medium"
                        >
                          #{tag}
                        </span>
                      ))}
                    </div>
                  )}

                  {/* PGN Toggle View */}
                  <div className="border-t border-slate-200 dark:border-slate-800 pt-2">
                    <button
                      type="button"
                      onClick={() => setShowPgnPreview(!showPgnPreview)}
                      className="text-xs text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 flex items-center gap-1 font-medium transition-colors"
                    >
                      {showPgnPreview ? (
                        <>
                          <EyeOff className="w-3.5 h-3.5" />
                          <span>{t('ui.database.hidePgn')}</span>
                        </>
                      ) : (
                        <>
                          <Eye className="w-3.5 h-3.5" />
                          <span>{t('ui.database.showPgn')}</span>
                        </>
                      )}
                    </button>

                    {showPgnPreview && (
                      <pre className="mt-2 p-3 rounded-xl bg-slate-100 dark:bg-slate-950 text-[11px] font-mono text-slate-700 dark:text-slate-300 overflow-x-auto border border-slate-200 dark:border-slate-800 whitespace-pre-wrap max-h-40">
                        {selectedGame.pgn}
                      </pre>
                    )}
                  </div>
                </div>
              ) : (
                <div className="flex-1 flex items-center justify-center p-8 text-slate-400 text-sm">
                  {t('ui.database.selectGame')}
                </div>
              )}

              {/* Action Bar Footer for Database */}
              {selectedGame && (
                <div className="p-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-900/80 flex items-center justify-between gap-3">
                  <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                    {selectedGame.event} • {selectedGame.site}
                  </div>
                  <button
                    type="button"
                    data-testid="btn-load-database-game"
                    onClick={() => handleLoadGame(selectedGame)}
                    className="px-5 py-2.5 rounded-xl bg-red-600 hover:bg-red-500 text-white text-xs font-bold flex items-center gap-2 shadow-lg shadow-red-900/40 transition-all hover:scale-[1.02] active:scale-[0.98]"
                  >
                    <Check className="w-4 h-4" />
                    <span>{t('ui.database.loadGame')}</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 2: Custom PGN Import / Upload */}
        {activeTab === 'import' && (
          <div className="p-6 flex flex-col gap-4 overflow-y-auto max-h-[500px]">
            {/* Sample games preset selector */}
            <div className="flex flex-col gap-1.5">
              <span className="text-xs font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                <BookOpen className="w-4 h-4 text-amber-500 dark:text-amber-400" />
                {t('pgnModal.sampleGames', "Parties types d'ouverture et problèmes tactiques :")}
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {SAMPLE_GAMES.slice(0, 3).map((sample, idx) => {
                  const meta =
                    idx === 0
                      ? {
                          title: t('pgnModal.samples.danTiPaoTitle', sample.title),
                          description: t('pgnModal.samples.danTiPaoDesc', sample.description),
                        }
                      : idx === 1
                      ? {
                          title: t('pgnModal.samples.wangVsZhengTitle', sample.title),
                          description: t('pgnModal.samples.wangVsZhengDesc', sample.description),
                        }
                      : idx === 2
                      ? {
                          title: t('pgnModal.samples.tsumeTitle', sample.title),
                          description: t('pgnModal.samples.tsumeDesc', sample.description),
                        }
                      : sample;

                  return (
                    <button
                      key={sample.title}
                      type="button"
                      onClick={() => handleSelectSample(idx)}
                      className={`p-2.5 rounded-xl border text-left transition-all ${
                        selectedSampleIndex === idx
                          ? 'bg-amber-50 dark:bg-amber-950/50 border-amber-500 dark:border-amber-600 text-amber-900 dark:text-amber-200 shadow-md shadow-amber-200 dark:shadow-amber-950'
                          : 'bg-slate-50 dark:bg-slate-800/80 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 hover:border-slate-300 dark:hover:border-slate-600 text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      <div className="font-semibold text-xs text-slate-900 dark:text-white truncate">
                        {meta.title}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-1">
                        {meta.description}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Drag and Drop Zone */}
            <label
              htmlFor="pgnFileInput"
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleFileDrop}
              className={`border-2 border-dashed rounded-xl p-5 flex flex-col items-center justify-center text-center transition-colors cursor-pointer focus-within:ring-2 focus-within:ring-blue-500 focus-within:border-blue-500 ${
                isDragging
                  ? 'border-blue-500 bg-blue-50 dark:bg-blue-950/30'
                  : 'border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950/50 hover:bg-slate-100 dark:hover:bg-slate-950/80'
              }`}
            >
              <input
                id="pgnFileInput"
                type="file"
                accept=".pgn,.txt"
                onChange={handleFileInput}
                className="sr-only"
              />
              <FileText className="w-8 h-8 text-slate-400 mb-1.5" />
              <div className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                {isDragging
                  ? t('pgnModal.dropzoneActive', 'Déposez votre fichier ici...')
                  : t('pgnModal.dropzone', 'Glissez-déposez un fichier PGN ou cliquez pour parcourir')}
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {t('pgnModal.acceptedFormats', 'Formats acceptés : .pgn, .txt')}
              </div>
            </label>

            {/* Raw Text Area */}
            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="pgn-textarea"
                className="text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                {t('pgnModal.orPaste', 'Ou collez directement la notation PGN / WXF / UCI :')}
              </label>
              <textarea
                id="pgn-textarea"
                data-testid="pgn-textarea"
                value={pgnText}
                onChange={(e) => setPgnText(e.target.value)}
                placeholder={t('pgnModal.placeholder')}
                rows={4}
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-800 rounded-xl p-3 text-xs font-mono text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-red-600 resize-none"
              />
            </div>

            {/* Actions */}
            <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-200 dark:border-slate-800">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 text-xs font-semibold transition-colors border border-slate-200 dark:border-slate-700"
              >
                {t('pgnModal.cancelButton', 'Annuler')}
              </button>
              <button
                type="button"
                data-testid="btn-submit-pgn"
                onClick={handleTextSubmit}
                disabled={!pgnText.trim()}
                className="px-5 py-2 rounded-xl bg-red-600 hover:bg-red-500 disabled:opacity-40 disabled:pointer-events-none text-white text-xs font-bold transition-colors flex items-center gap-1.5 shadow-lg shadow-red-900/50"
              >
                <Check className="w-4 h-4" />
                {t('pgnModal.loadAndAnalyze', 'Charger et analyser')}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
