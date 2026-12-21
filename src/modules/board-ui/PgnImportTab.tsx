/**
 * Import tab of the PGN import window: paste, drag-and-drop, file and samples.
 *
 * @remarks
 * Sub-view of `PgnImportModal`. Form state is local to this tab; content is
 * submitted through the callback the modal provides, so submission feedback
 * and dialog behavior stay in the modal.
 *
 * @packageDocumentation
 */
import React, { useState } from 'react';
import { BookOpen, Check, FileText } from 'lucide-react';
import { SAMPLE_GAMES } from '../game-database';
import { useI18n } from '../i18n';
import { FOCUS_OUTLINE_CLASS } from '@xiangqi-forge/ui';

/** Custom PGN import form shown in the import tab. */
export function PgnImportTab({
  onSubmitPgn,
  onClose,
}: {
  onSubmitPgn: (pgnContent: string) => void;
  onClose: () => void;
}) {
  const { t } = useI18n();
  const [pgnText, setPgnText] = useState('');
  const [isDragging, setIsDragging] = useState(false);
  const [selectedSampleIndex, setSelectedSampleIndex] = useState<number | ''>('');

  const handleTextSubmit = () => {
    if (!pgnText.trim()) return;
    onSubmitPgn(pgnText);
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
        onSubmitPgn(content);
      }
    };
    reader.readAsText(file);
  };

  const handleSelectSample = (idx: number) => {
    setSelectedSampleIndex(idx);
    const sample = SAMPLE_GAMES[idx];
    if (sample) {
      setPgnText(sample.pgn);
      onSubmitPgn(sample.pgn);
    }
  };

  return (
    <div className="p-6 flex flex-col gap-4 overflow-y-auto modal-scroll max-h-[45dvh]">
      {/* Sample games preset selector */}
      <div className="flex flex-col gap-1.5">
        <span className="text-xs font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
          <BookOpen className="w-4 h-4 text-amber-500 dark:text-amber-400" />
          {t('pgnModal.sampleGames')}
        </span>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          {SAMPLE_GAMES.slice(0, 3).map((sample, idx) => {
            const meta =
              idx === 0
                ? {
                    title: t('pgnModal.samples.danTiPaoTitle'),
                    description: t('pgnModal.samples.danTiPaoDesc'),
                  }
                : idx === 1
                  ? {
                      title: t('pgnModal.samples.wangVsZhengTitle'),
                      description: t('pgnModal.samples.wangVsZhengDesc'),
                    }
                  : idx === 2
                    ? {
                        title: t('pgnModal.samples.tsumeTitle'),
                        description: t('pgnModal.samples.tsumeDesc'),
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
          {isDragging ? t('pgnModal.dropzoneActive') : t('pgnModal.dropzone')}
        </div>
        <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
          {t('pgnModal.acceptedFormats')}
        </div>
      </label>

      {/* Raw Text Area */}
      <div className="flex flex-col gap-1.5">
        <label
          htmlFor="pgn-textarea"
          className="text-xs font-semibold text-slate-700 dark:text-slate-300"
        >
          {t('pgnModal.orPaste')}
        </label>
        <textarea
          id="pgn-textarea"
          data-testid="pgn-textarea"
          value={pgnText}
          onChange={(e) => setPgnText(e.target.value)}
          placeholder={t('pgnModal.placeholder')}
          rows={4}
          className={`w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-800 rounded-xl p-3 text-xs font-mono text-slate-800 dark:text-slate-200 ${FOCUS_OUTLINE_CLASS} resize-none`}
        />
      </div>

      {/* Actions */}
      <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-200 dark:border-slate-800">
        <button
          type="button"
          onClick={onClose}
          className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 text-xs font-semibold transition-colors border border-slate-200 dark:border-slate-700"
        >
          {t('pgnModal.cancelButton')}
        </button>
        <button
          type="button"
          data-testid="btn-submit-pgn"
          onClick={handleTextSubmit}
          disabled={!pgnText.trim()}
          className="px-5 py-2 rounded-xl bg-red-600 hover:bg-red-500 disabled:opacity-40 disabled:pointer-events-none text-white text-xs font-bold transition-colors flex items-center gap-1.5 shadow-lg shadow-red-900/50"
        >
          <Check className="w-4 h-4" />
          {t('pgnModal.loadAndAnalyze')}
        </button>
      </div>
    </div>
  );
}
