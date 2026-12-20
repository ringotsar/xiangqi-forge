/**
 * Tokenizes and parses Xiangqi PGN into headers and a branching move tree.
 *
 * @remarks
 * This module owns text-to-domain conversion only: file access and user-facing
 * error presentation belong to the importing UI.
 *
 * @packageDocumentation
 */
import { XiangqiGame } from '../xiangqi-core/game';
import { INITIAL_XIANGQI_FEN } from '../xiangqi-core/constants';
import { PgnMetadata, PgnMetadataSchema } from '../xiangqi-core/types';
import { ParsedPgn, ParsePgnOptions, PgnMoveNode } from './types';

interface Token {
  type: 'tag' | 'moveNumber' | 'move' | 'comment' | 'varOpen' | 'varClose' | 'nag' | 'result';
  value: string;
  tagName?: string;
  tagValue?: string;
}

/**
 * Splits PGN text into headers, moves, comments, variations, annotations, and results.
 *
 * @param pgnText PGN content to tokenize.
 * @returns Tokens in source order; malformed or incomplete tokens are skipped where possible.
 */
export function tokenizePgn(pgnText: string): Token[] {
  const tokens: Token[] = [];
  let index = 0;
  const len = pgnText.length;

  while (index < len) {
    const ch = pgnText[index];

    // Whitespace
    if (/\s/.test(ch ?? '')) {
      index++;
      continue;
    }

    // Line comment (starts with ; or %)
    if (ch === ';' || ch === '%') {
      let comment = '';
      index++;
      while (index < len && pgnText[index] !== '\n' && pgnText[index] !== '\r') {
        comment += pgnText[index];
        index++;
      }
      tokens.push({ type: 'comment', value: comment.trim() });
      continue;
    }

    // Tag: [TagName "TagValue"]
    if (ch === '[') {
      let tagContent = '';
      index++;
      let inQuotes = false;
      let escaped = false;
      while (index < len) {
        const tagChar = pgnText[index] ?? '';
        // A PGN tag value must stay on one line; stop on raw line breaks so a
        // malformed unclosed quote cannot swallow subsequent tags or moves.
        if (tagChar === '\n' || tagChar === '\r') break;
        if (escaped) {
          tagContent += tagChar;
          escaped = false;
          index++;
          continue;
        }
        if (tagChar === '\\' && inQuotes) {
          tagContent += tagChar;
          escaped = true;
          index++;
          continue;
        }
        if (tagChar === '"') inQuotes = !inQuotes;
        if (tagChar === ']' && !inQuotes) break;
        tagContent += tagChar;
        index++;
      }
      if (index < len && pgnText[index] === ']') {
        index++; // Skip ']'
      }

      // Disjoint alternatives keep matching linear while still accepting
      // unescaped backslashes from third-party PGNs (e.g. Windows paths).
      const match = tagContent.match(/^\s*([A-Za-z0-9_]+)\s+"((?:\\.|[^"\\])*)"\s*$/);
      if (match) {
        const encodedValue = match[2] ?? '';
        let tagValue = '';
        for (let valueIndex = 0; valueIndex < encodedValue.length; valueIndex++) {
          const valueChar = encodedValue[valueIndex] ?? '';
          if (valueChar === '\\' && valueIndex + 1 < encodedValue.length) {
            const nextChar = encodedValue[valueIndex + 1] ?? '';
            if (nextChar === '\\' || nextChar === '"') {
              tagValue += nextChar;
              valueIndex++;
              continue;
            }
          }
          tagValue += valueChar;
        }
        tokens.push({
          type: 'tag',
          value: tagContent,
          tagName: match[1],
          tagValue,
        });
      }
      continue;
    }

    // Braced comment: { ... }
    if (ch === '{') {
      let comment = '';
      index++;
      let depth = 1;
      while (index < len && depth > 0) {
        if (pgnText[index] === '{') depth++;
        else if (pgnText[index] === '}') depth--;

        if (depth > 0) {
          comment += pgnText[index];
        }
        index++;
      }
      tokens.push({ type: 'comment', value: comment.trim() });
      continue;
    }

    // Variation parenthesis
    if (ch === '(') {
      tokens.push({ type: 'varOpen', value: '(' });
      index++;
      continue;
    }
    if (ch === ')') {
      tokens.push({ type: 'varClose', value: ')' });
      index++;
      continue;
    }

    // NAG (e.g. $1, $2, etc.)
    if (ch === '$') {
      let nag = '$';
      index++;
      while (index < len && /[0-9]/.test(pgnText[index] ?? '')) {
        nag += pgnText[index];
        index++;
      }
      tokens.push({ type: 'nag', value: nag });
      continue;
    }

    // Read generic word/token
    let word = '';
    while (
      index < len &&
      !/\s/.test(pgnText[index] ?? '') &&
      pgnText[index] !== '[' &&
      pgnText[index] !== ']' &&
      pgnText[index] !== '{' &&
      pgnText[index] !== '}' &&
      pgnText[index] !== '(' &&
      pgnText[index] !== ')' &&
      pgnText[index] !== ';' &&
      pgnText[index] !== '%'
    ) {
      word += pgnText[index];
      index++;
    }

    if (!word) continue;

    // Check result
    if (word === '1-0' || word === '0-1' || word === '1/2-1/2' || word === '*') {
      tokens.push({ type: 'result', value: word });
      continue;
    }

    // Check move number (e.g. "1." or "1..." or "1")
    if (/^[0-9]+\.+$/.test(word)) {
      tokens.push({ type: 'moveNumber', value: word });
      continue;
    }

    // Check trailing punctuation like !, ?, !?, ?! (zero-regex backwards scan to avoid ReDoS/backtracking)
    if (word.endsWith('!') || word.endsWith('?')) {
      let nagStart = word.length - 1;
      while (nagStart >= 0 && (word[nagStart] === '!' || word[nagStart] === '?')) {
        nagStart--;
      }
      nagStart++;
      if (nagStart > 0) {
        const moveStr = word.slice(0, nagStart);
        const nagStr = word.slice(nagStart);
        tokens.push({ type: 'move', value: moveStr });
        tokens.push({ type: 'nag', value: nagStr });
        continue;
      }
    }

    // Check trailing numeric NAG like $1, $2, etc. (anchored check without greedy backtrack)
    const dollarIdx = word.lastIndexOf('$');
    if (dollarIdx > 0) {
      const nagCandidate = word.slice(dollarIdx);
      if (/^\$[0-9]+$/.test(nagCandidate)) {
        tokens.push({ type: 'move', value: word.slice(0, dollarIdx) });
        tokens.push({ type: 'nag', value: nagCandidate });
        continue;
      }
    }

    // It is a move token
    tokens.push({ type: 'move', value: word });
  }

  return tokens;
}

/**
 * Converts standard numeric annotation glyphs to their symbolic forms.
 *
 * @param nag Numeric or symbolic annotation glyph.
 * @returns The matching symbol for `$1` through `$6`, or the original value otherwise.
 */
export function normalizeNagSymbol(nag: string): string {
  switch (nag) {
    case '$1':
      return '!';
    case '$2':
      return '?';
    case '$3':
      return '!!';
    case '$4':
      return '??';
    case '$5':
      return '!?';
    case '$6':
      return '?!';
    default:
      return nag;
  }
}

/**
 * Parses a Xiangqi PGN document into headers, a move tree, and its main line.
 *
 * @param pgnText PGN text containing optional headers and move text.
 * @param options Parsing options, including whether illegal moves are errors or warnings.
 * @returns Parsed metadata and move tree, with parse issues reported in `errors` and `warnings`.
 * @remarks
 * An invalid initial FEN is reported in `errors`; parsing continues from the standard
 * starting position. Invalid moves are skipped and reported according to `strictLegality`.
 */
export function parsePgn(pgnText: string, options: ParsePgnOptions = {}): ParsedPgn {
  const strict = options.strictLegality ?? false;
  const errors: string[] = [];
  const warnings: string[] = [];
  const headers: Record<string, string> = {};

  const tokens = tokenizePgn(pgnText);

  // 1. Extract headers
  for (const token of tokens) {
    if (token.type === 'tag' && token.tagName && token.tagValue !== undefined) {
      headers[token.tagName] = token.tagValue;
    }
  }

  const initialFen = headers['FEN'] || INITIAL_XIANGQI_FEN;

  // Build metadata via Zod
  const rawMeta: Record<string, string | undefined> = {
    event: headers['Event'],
    site: headers['Site'],
    date: headers['Date'],
    round: headers['Round'],
    red: headers['Red'] || headers['White'],
    redElo: headers['WhiteElo'] || headers['RedElo'],
    black: headers['Black'],
    blackElo: headers['BlackElo'],
    result: headers['Result'],
    fen: headers['FEN'],
    variant: headers['Variant'] || 'xiangqi',
    redType: headers['RedType'] || headers['WhiteType'],
    whiteType: headers['WhiteType'] || headers['RedType'],
    blackType: headers['BlackType'],
    redEngine: headers['RedEngine'] || headers['WhiteEngine'],
    whiteEngine: headers['WhiteEngine'] || headers['RedEngine'],
    blackEngine: headers['BlackEngine'],
    redTitle: headers['RedTitle'] || headers['WhiteTitle'],
    whiteTitle: headers['WhiteTitle'] || headers['RedTitle'],
    blackTitle: headers['BlackTitle'],
  };

  // Clean undefined
  for (const k of Object.keys(rawMeta)) {
    if (rawMeta[k] === undefined) delete rawMeta[k];
  }

  const metaParse = PgnMetadataSchema.safeParse(rawMeta);
  const metadata: PgnMetadata = metaParse.success
    ? metaParse.data
    : {
        event: 'Xiangqi Game',
        site: 'Xiangqi Forge',
        date: new Date().toISOString().slice(0, 10),
        round: '1',
        red: 'Rouge',
        black: 'Noir',
        result: '*',
        variant: 'xiangqi',
      };

  // 2. Validate initial FEN
  let baseGame: XiangqiGame;
  try {
    baseGame = new XiangqiGame(initialFen);
  } catch (err) {
    const msg = `Position FEN initiale invalide: ${(err as Error).message}`;
    errors.push(msg);
    baseGame = new XiangqiGame(INITIAL_XIANGQI_FEN);
  }

  const rootMoves: PgnMoveNode[] = [];
  const allNodes = new Map<string, PgnMoveNode>();
  let nodeIdCounter = 0;

  // Frame structure for variation stack
  interface ParseFrame {
    game: XiangqiGame;
    currentNode: PgnMoveNode | null;
    parentForNext: PgnMoveNode | null;
  }

  const stack: ParseFrame[] = [
    {
      game: baseGame.clone(),
      currentNode: null,
      parentForNext: null,
    },
  ];

  let pendingComment: string | undefined = undefined;
  let pendingNags: string[] = [];

  for (let i = 0; i < tokens.length; i++) {
    const token = tokens[i]!;

    if (token.type === 'tag' || token.type === 'moveNumber') {
      continue;
    }

    if (token.type === 'comment') {
      const top = stack[stack.length - 1]!;
      if (top.currentNode) {
        top.currentNode.comment = top.currentNode.comment
          ? `${top.currentNode.comment}\n${token.value}`
          : token.value;
      } else {
        pendingComment = pendingComment ? `${pendingComment}\n${token.value}` : token.value;
      }
      continue;
    }

    if (token.type === 'nag') {
      const top = stack[stack.length - 1]!;
      const normalizedNag = normalizeNagSymbol(token.value);
      if (top.currentNode) {
        top.currentNode.nags.push(normalizedNag);
      } else {
        pendingNags.push(normalizedNag);
      }
      continue;
    }

    if (token.type === 'varOpen') {
      const top = stack[stack.length - 1]!;
      // Fork from parent of current node, or from root if at start of line
      const parentNode = top.currentNode?.parentId
        ? (allNodes.get(top.currentNode.parentId) ?? null)
        : null;

      // Reconstruct game at branch point
      const branchGame = baseGame.clone();
      if (parentNode) {
        // Play path up to parentNode
        const path: PgnMoveNode[] = [];
        let curr: PgnMoveNode | null = parentNode;
        while (curr) {
          path.unshift(curr);
          curr = curr.parentId ? (allNodes.get(curr.parentId) ?? null) : null;
        }
        for (const n of path) {
          branchGame.makeMove(n.move.from, n.move.to);
        }
      }

      stack.push({
        game: branchGame,
        currentNode: null,
        parentForNext: parentNode,
      });
      continue;
    }

    if (token.type === 'varClose') {
      if (stack.length > 1) {
        stack.pop();
      }
      continue;
    }

    if (token.type === 'result') {
      // Game result token
      continue;
    }

    if (token.type === 'move') {
      const top = stack[stack.length - 1]!;
      const turn = top.game.getTurn();
      const ply = top.game.getHistory().length + 1;
      const moveNumber = Math.floor((ply - 1) / 2) + 1;

      const appliedMove = top.game.makeMoveByNotation(token.value);

      if (!appliedMove) {
        const errorMsg = `Coup illégal ou non reconnu au demi-coup (ply) ${ply} [${turn}]: "${token.value}"`;
        if (strict) {
          errors.push(errorMsg);
        } else {
          warnings.push(errorMsg);
        }
        continue;
      }

      const newNodeId = `node_${++nodeIdCounter}`;
      const parentId = top.currentNode ? top.currentNode.id : (top.parentForNext?.id ?? null);

      const newNode: PgnMoveNode = {
        id: newNodeId,
        ply,
        moveNumber,
        turn,
        rawMove: token.value,
        move: appliedMove,
        comment: pendingComment,
        nags: pendingNags,
        parentId,
        children: [],
      };

      pendingComment = undefined;
      pendingNags = [];

      allNodes.set(newNodeId, newNode);

      if (parentId) {
        const parentNode = allNodes.get(parentId);
        if (parentNode) {
          parentNode.children.push(newNode);
        }
      } else {
        rootMoves.push(newNode);
      }

      top.currentNode = newNode;
      top.parentForNext = null;
    }
  }

  // Extract mainline (following first child recursively from first rootMove)
  const mainLine: PgnMoveNode[] = [];
  let curr = rootMoves[0];
  while (curr) {
    mainLine.push(curr);
    curr = curr.children[0];
  }

  return {
    headers,
    metadata,
    rootMoves,
    allNodes,
    mainLine,
    initialFen,
    errors,
    warnings,
  };
}
