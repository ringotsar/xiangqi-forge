/**
 * Triggers a browser file download for serialized Xiangqi PGN text.
 *
 * @remarks
 * Confines `window`, `document`, and `Blob` access to the web app layer; pure
 * PGN formatting lives in `@xiangqi-forge/core/pgn-export`.
 *
 * @packageDocumentation
 */

/**
 * Starts a browser download containing the supplied PGN text.
 *
 * @param filename Desired file name; `.pgn` is appended when absent.
 * @param content PGN text to download.
 * @returns `true` when the download is initiated, or `false` when browser APIs are unavailable
 * or the download fails.
 */
export function downloadPgnFile(filename: string, content: string): boolean {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return false;
  }

  try {
    const blob = new Blob([content], { type: 'application/x-chess-pgn;charset=utf-8' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename.endsWith('.pgn') ? filename : `${filename}.pgn`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(url);
    return true;
  } catch {
    return false;
  }
}
