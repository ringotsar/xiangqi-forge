/**
 * Database tab of the PGN import window: search, filters and game detail.
 *
 * @remarks
 * Sub-view of `PgnImportModal`. Browsing state is local to this tab; the
 * selected game is submitted through the callback the modal provides, so
 * submission feedback and dialog behavior stay in the modal.
 *
 * @packageDocumentation
 */
import { useMemo, useState } from 'react';
import { Calendar, Check, Eye, EyeOff, Info, Search, Sparkles, Tag, Trophy, X } from 'lucide-react';
import { gameDatabase, type GameEntry, type GameCategory } from '../game-database';
import { useI18n } from '../i18n';
import { FOCUS_OUTLINE_CLASS } from '@xiangqi-forge/ui';

type CategoryFilter = 'all' | 'memorable' | GameCategory;

/** Games database explorer shown in the database tab. */
export function PgnDatabaseBrowser({ onSubmitPgn }: { onSubmitPgn: (pgnContent: string) => void }) {
  const { t } = useI18n();
  // Database browser state
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<CategoryFilter>('memorable');
  const [selectedGameId, setSelectedGameId] = useState<string>('qi-xing-ju-hui-1808');
  const [showPgnPreview, setShowPgnPreview] = useState(false);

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

  const handleLoadGame = (game: GameEntry) => {
    onSubmitPgn(game.pgn);
  };

  return (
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
              className={`w-full pl-8 pr-7 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white placeholder:text-slate-400 ${FOCUS_OUTLINE_CLASS}`}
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
          <div
            data-testid="database-category-filters"
            className="flex items-center gap-1.5 overflow-x-auto pb-1 text-[11px] font-semibold no-scrollbar"
          >
            <button
              type="button"
              onClick={() => {
                setSelectedCategory('memorable');
                setSearchQuery('');
              }}
              className={`px-2.5 py-1 rounded-lg whitespace-nowrap border transition-colors ${
                selectedCategory === 'memorable'
                  ? 'bg-amber-500 text-white border-transparent shadow-sm'
                  : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700 border-slate-200 dark:border-slate-700'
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
              className={`px-2.5 py-1 rounded-lg whitespace-nowrap border transition-colors ${
                selectedCategory === 'all'
                  ? 'bg-red-600 text-white border-transparent shadow-sm'
                  : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700 border-slate-200 dark:border-slate-700'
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
              className={`px-2.5 py-1 rounded-lg whitespace-nowrap border transition-colors ${
                selectedCategory === 'ancient-study'
                  ? 'bg-red-600 text-white border-transparent shadow-sm'
                  : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700 border-slate-200 dark:border-slate-700'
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
              className={`px-2.5 py-1 rounded-lg whitespace-nowrap border transition-colors ${
                selectedCategory === 'national-championship'
                  ? 'bg-red-600 text-white border-transparent shadow-sm'
                  : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700 border-slate-200 dark:border-slate-700'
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
              className={`px-2.5 py-1 rounded-lg whitespace-nowrap border transition-colors ${
                selectedCategory === 'modern-masters'
                  ? 'bg-red-600 text-white border-transparent shadow-sm'
                  : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700 border-slate-200 dark:border-slate-700'
              }`}
            >
              {t('ui.database.modernMasters')}
            </button>
          </div>
        </div>

        {/* Scrollable Games List */}
        <div className="flex-1 overflow-y-auto modal-scroll p-2 space-y-1.5 max-h-[45dvh]">
          {filteredGames.length === 0 ? (
            <div className="p-8 text-center text-slate-400 text-xs">
              {t('ui.database.noResults')}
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
          <div className="flex-1 overflow-y-auto modal-scroll p-5 flex flex-col gap-4 max-h-[45dvh]">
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
  );
}
