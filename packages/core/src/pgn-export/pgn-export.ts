/**
 * Serializes Xiangqi game data, headers, and optional annotations into PGN text.
 *
 * @remarks
 * Pure TypeScript formatting with no DOM, `Blob`, or platform download APIs;
 * file saving belongs to platform adapters outside `@xiangqi-forge/core`.
 *
 * @packageDocumentation
 */
import type { Move } from '../xiangqi-core';

/** Options and game data used to serialize a Xiangqi game as PGN. */
export interface ExportPgnOptions {
  event?: string | undefined;
  site?: string | undefined;
  date?: string | undefined;
  round?: string | undefined;
  redPlayer: string;
  blackPlayer: string;
  redElo?: string | number | undefined;
  whiteElo?: string | number | undefined;
  blackElo?: string | number | undefined;
  redType?: string | undefined;
  whiteType?: string | undefined;
  blackType?: string | undefined;
  redEngine?: string | undefined;
  whiteEngine?: string | undefined;
  blackEngine?: string | undefined;
  redTitle?: string | undefined;
  whiteTitle?: string | undefined;
  blackTitle?: string | undefined;
  result: '1-0' | '0-1' | '1/2-1/2' | '*';
  termination?: string | undefined;
  initialFen?: string | undefined;
  timeControl?: string | undefined;
  moves: Move[];
  annotatedNodes?: { nags?: string[] | undefined; comment?: string | undefined }[] | undefined;
  notationType?: 'wxf' | 'chinese' | 'uci' | undefined;
}

/**
 * Escapes a tag value so it stays on one line inside its quotes.
 *
 * @remarks
 * Backslashes and double quotes are escaped as PGN requires. Line breaks become
 * spaces: a raw line starting with `[` would be read as a new tag section.
 */
function escapeTagValue(value: string): string {
  return value
    .replace(/\\/g, '\\\\')
    .replace(/"/g, '\\"')
    .replace(/\r\n|\r|\n/g, ' ');
}

/**
 * Serializes a Xiangqi game, its metadata, and optional annotations as PGN.
 *
 * @param options Metadata, move list, result, and output notation settings.
 * @returns PGN text with header tags followed by the formatted move text.
 * @remarks
 * When omitted, the date and optional event/site/round values receive defaults;
 * the move notation defaults to WXF.
 */
export function exportXiangqiPgn(options: ExportPgnOptions): string {
  const today = options.date || new Date().toISOString().slice(0, 10).replace(/-/g, '.');
  const headers: [string, string][] = [
    ['Event', options.event || 'Xiangqi Game'],
    ['Site', options.site || 'Xiangqi Forge'],
    ['Date', today],
    ['Round', options.round || '1'],
    ['Red', options.redPlayer],
    ['Black', options.blackPlayer],
    ['Result', options.result],
  ];

  const resolvedRedType = options.redType ?? options.whiteType;
  if (resolvedRedType !== undefined) {
    headers.push(['RedType', resolvedRedType]);
  }
  if (options.blackType !== undefined) {
    headers.push(['BlackType', options.blackType]);
  }
  const resolvedRedEngine = options.redEngine ?? options.whiteEngine;
  if (resolvedRedEngine !== undefined) {
    headers.push(['RedEngine', resolvedRedEngine]);
  }
  if (options.blackEngine !== undefined) {
    headers.push(['BlackEngine', options.blackEngine]);
  }
  const resolvedRedTitle = options.redTitle ?? options.whiteTitle;
  if (resolvedRedTitle !== undefined) {
    headers.push(['RedTitle', resolvedRedTitle]);
  }
  if (options.blackTitle !== undefined) {
    headers.push(['BlackTitle', options.blackTitle]);
  }

  const resolvedRedElo = options.redElo !== undefined ? options.redElo : options.whiteElo;
  if (resolvedRedElo !== undefined) {
    headers.push(['RedElo', String(resolvedRedElo)]);
  }
  if (options.blackElo !== undefined) {
    headers.push(['BlackElo', String(options.blackElo)]);
  }
  if (options.termination !== undefined) {
    headers.push(['Termination', options.termination]);
  }
  if (options.initialFen !== undefined) {
    headers.push(['FEN', options.initialFen]);
  }

  if (options.timeControl !== undefined) {
    headers.push(['TimeControl', options.timeControl]);
  }

  // Tag pairs section
  const tagLines = headers.map(([tag, val]) => `[${tag} "${escapeTagValue(val)}"]`).join('\n');

  // Moves text section
  const notationType = options.notationType || 'wxf';
  const moveTokens: string[] = [];

  for (let i = 0; i < options.moves.length; i++) {
    const m = options.moves[i];
    if (!m) continue;
    const isRed = i % 2 === 0;
    const moveNum = Math.floor(i / 2) + 1;

    let moveStr = m.wxf;
    if (notationType === 'chinese' && m.chinese) {
      moveStr = m.chinese;
    } else if (notationType === 'uci' && m.uci) {
      moveStr = m.uci;
    } else if (moveStr) {
      // In standard Xiangqi WXF PGN export, horizontal translations use '=' instead of '.' (e.g. C2=5 instead of C2.5)
      moveStr = moveStr.replace(/\./g, '=');
    } else {
      moveStr = m.uci || m.chinese || '??';
    }

    const node = options.annotatedNodes?.[i];
    const nagSuffix = node?.nags?.length ? node.nags.join('') : '';
    const fullMoveStr = `${moveStr}${nagSuffix}`;

    if (isRed) {
      moveTokens.push(`${moveNum}. ${fullMoveStr}`);
    } else {
      moveTokens.push(`${fullMoveStr}`);
    }

    if (node?.comment) {
      const cleanComment = node.comment.replace(/[{}]/g, '').replace(/[\r\n]+/g, ' ');
      moveTokens.push(`{${cleanComment}}`);
    }
  }

  // Append game result
  moveTokens.push(options.result);

  // Format move text into lines with max length of ~80 characters
  let formattedMoves = '';
  let currentLine = '';

  for (const token of moveTokens) {
    if (currentLine.length + token.length + 1 > 80) {
      formattedMoves += (formattedMoves ? '\n' : '') + currentLine.trim();
      currentLine = token + ' ';
    } else {
      currentLine += token + ' ';
    }
  }
  if (currentLine.trim()) {
    formattedMoves += (formattedMoves ? '\n' : '') + currentLine.trim();
  }

  return `${tagLines}\n\n${formattedMoves}\n`;
}
