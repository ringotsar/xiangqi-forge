/**
 * Tests PGN tokenization, Xiangqi notation parsing, variations, metadata, and parse diagnostics.
 *
 * @packageDocumentation
 */
import { describe, it, expect } from 'bun:test';
import { parsePgn, tokenizePgn } from '@xiangqi-forge/core/pgn-parser';
import { SAMPLE_GAMES } from '../modules/game-database';

describe('PGN Parser Xiangqi', () => {
  it('should tokenize PGN tags, moves, comments and variations accurately', () => {
    const rawPgn = `[Event "Test"]
[Red "Joueur A"]
1. C2.5 {Premier coup important} ( 1. H2+3 ) H8+7 1-0`;

    const tokens = tokenizePgn(rawPgn);
    expect(tokens.length).toBeGreaterThan(0);

    const tags = tokens.filter((t) => t.type === 'tag');
    expect(tags).toHaveLength(2);
    expect(tags[0]?.tagName).toBe('Event');
    expect(tags[0]?.tagValue).toBe('Test');

    const comments = tokens.filter((t) => t.type === 'comment');
    expect(comments.some((c) => c.value.includes('Premier coup'))).toBe(true);

    const varOpens = tokens.filter((t) => t.type === 'varOpen');
    const varCloses = tokens.filter((t) => t.type === 'varClose');
    expect(varOpens).toHaveLength(1);
    expect(varCloses).toHaveLength(1);
  });

  it('should parse Dan Ti Pao vs Zhong Pao complete game with metadata', () => {
    const danTiPaoPgn = SAMPLE_GAMES[0]!.pgn;
    const result = parsePgn(danTiPaoPgn);

    expect(result.errors).toHaveLength(0);
    expect(result.metadata.event).toBe('Championnat National de Xiangqi');
    expect(result.metadata.red).toBe('Li Laiqun');
    expect(result.metadata.black).toBe('Hu Ronghua');
    expect(result.metadata.redElo).toBe('2610');
    expect(result.metadata.blackElo).toBe('2680');
    expect(result.metadata.result).toBe('1-0');

    // Main line moves count
    expect(result.mainLine.length).toBeGreaterThanOrEqual(16);

    // Verify first move is Central Cannon (C2.5 / 炮二平五)
    const firstMove = result.mainLine[0]!;
    expect(firstMove.rawMove).toBe('C2.5');
    expect(firstMove.move.wxf).toBe('C2.5');
    expect(firstMove.move.chinese).toBe('炮二平五');
    expect(firstMove.comment).toContain('Zhong Pao');
  });

  it('should capture nested alternative variations', () => {
    const pgnWithVariations = `[Event "Var Test"]
[Red "A"]
[Black "B"]

1. C2.5 H8+7 2. H2+3 R9+1 ( 2... H2+3 3. R1+1 ) 3. R1.2 *`;

    const result = parsePgn(pgnWithVariations);
    expect(result.errors).toHaveLength(0);

    // Move 2 Red (H2+3) is at index 2 of mainLine
    const move2Red = result.mainLine[2]!;
    expect(move2Red.rawMove).toBe('H2+3');
    // It has the mainline continuation (R9+1) and the variation continuation (H2+3)
    expect(move2Red.children.length).toBeGreaterThanOrEqual(2);

    expect(move2Red.children[0]?.rawMove).toBe('R9+1');
    expect(move2Red.children[1]?.rawMove).toBe('H2+3');
  });

  it('should report explicit errors on illegal moves or corrupted PGN', () => {
    const illegalPgn = `[Event "Illegal Test"]
1. C2.5 Z9+9 2. H2+3 *`;

    const result = parsePgn(illegalPgn, { strictLegality: true });
    expect(result.errors.length).toBeGreaterThan(0);
    expect(result.errors[0]).toContain('Coup illégal ou non reconnu');
  });

  it('should parse custom FEN position correctly', () => {
    const puzzlePgn = SAMPLE_GAMES[2]!.pgn;
    const result = parsePgn(puzzlePgn);

    expect(result.errors).toHaveLength(0);
    expect(result.metadata.fen).toBeDefined();
    expect(result.mainLine.length).toBeGreaterThan(0);
  });

  it('should parse and normalize annotation glyphs and numeric NAGs ($1, $2, $4, $6, !, ?, ?!, ??)', () => {
    const pgnWithNags = `[Event "NAG Test"]
1. C2.5! H8+7? 2. H2+3?! R9+1?? 3. R1.2$1 H2+3$6 4. P3+1$2 P3+1$4 *`;

    const result = parsePgn(pgnWithNags);
    expect(result.errors).toHaveLength(0);
    expect(result.mainLine).toHaveLength(8);

    // Direct glyphs
    expect(result.mainLine[0]?.nags).toContain('!');
    expect(result.mainLine[1]?.nags).toContain('?');
    expect(result.mainLine[2]?.nags).toContain('?!');
    expect(result.mainLine[3]?.nags).toContain('??');

    // Normalized numeric NAGs
    expect(result.mainLine[4]?.nags).toContain('!'); // $1 -> !
    expect(result.mainLine[5]?.nags).toContain('?!'); // $6 -> ?!
    expect(result.mainLine[6]?.nags).toContain('?'); // $2 -> ?
    expect(result.mainLine[7]?.nags).toContain('??'); // $4 -> ??
  });

  it('should correctly tokenize edge-case trailing punctuation without regex backtracking', () => {
    const tokens = tokenizePgn('1. C2.5! 2. H8+7!? 3. R9+1?! 4. P3+1!! 5. A4+5?? 6. E7+5');
    const moves = tokens.filter((t) => t.type === 'move');
    const nags = tokens.filter((t) => t.type === 'nag');

    expect(moves.map((m) => m.value)).toEqual(['C2.5', 'H8+7', 'R9+1', 'P3+1', 'A4+5', 'E7+5']);
    expect(nags.map((n) => n.value)).toEqual(['!', '!?', '?!', '!!', '??']);
  });

  it('should unescape trailing escaped backslash before closing tag quote', () => {
    const result = parsePgn('[Site "C:\\\\"]\n[Red "Alice"]\n1. C2.5 *');
    expect(result.errors).toHaveLength(0);
    expect(result.headers.Site).toBe('C:\\');
    expect(result.headers.Red).toBe('Alice');
    expect(result.mainLine).toHaveLength(1);
  });

  it('should stop an unclosed quoted tag at end of line without swallowing following tags or moves', () => {
    const result = parsePgn('[Event "oops]\n[Site "Xiangqi Forge"]\n1. C2.5 H8+7 *');
    expect(result.headers.Event).toBeUndefined();
    expect(result.headers.Site).toBe('Xiangqi Forge');
    expect(result.mainLine).toHaveLength(2);
    expect(result.errors).toHaveLength(0);
  });

  it('should preserve unescaped backslashes in imported tags', () => {
    const result = parsePgn('[Site "C:\\games\\xiangqi"]\n1. C2.5 *');
    expect(result.errors).toHaveLength(0);
    expect(result.headers.Site).toBe('C:\\games\\xiangqi');
    expect(result.mainLine).toHaveLength(1);
  });

  it('should ignore a tag missing its closing bracket before a newline', () => {
    const result = parsePgn('[Event "oops"\n[Site "Xiangqi Forge"]\n1. C2.5 *');
    expect(result.headers.Event).toBeUndefined();
    expect(result.headers.Site).toBe('Xiangqi Forge');
    expect(result.mainLine).toHaveLength(1);
    expect(result.errors).toHaveLength(0);
  });

  it('should stop a tag with an unescaped backslash before the closing quote at end of line', () => {
    const result = parsePgn('[Site "C:\\"]\n[Red "Alice"]\n1. C2.5 *');
    expect(result.headers.Site).toBeUndefined();
    expect(result.headers.Red).toBe('Alice');
    expect(result.mainLine).toHaveLength(1);
    expect(result.errors).toHaveLength(0);
  });

  it('should unescape a backslash followed by an escaped quote mid-value', () => {
    const result = parsePgn('[Red "Alice \\\\\\"Bob"]\n1. C2.5 *');
    expect(result.errors).toHaveLength(0);
    expect(result.headers.Red).toBe('Alice \\"Bob');
    expect(result.mainLine).toHaveLength(1);
  });

  it('should stop malformed unclosed tags on CRLF and CR line endings', () => {
    const crlfResult = parsePgn('[Event "oops]\r\n[Site "Xiangqi Forge"]\r\n1. C2.5 *');
    expect(crlfResult.headers.Event).toBeUndefined();
    expect(crlfResult.headers.Site).toBe('Xiangqi Forge');
    expect(crlfResult.mainLine).toHaveLength(1);

    const crResult = parsePgn('[Event "oops]\r[Site "Xiangqi Forge"]\r1. C2.5 *');
    expect(crResult.headers.Event).toBeUndefined();
    expect(crResult.headers.Site).toBe('Xiangqi Forge');
    expect(crResult.mainLine).toHaveLength(1);
  });

  it('should parse a valid tag containing a closing bracket inside quotes', () => {
    const result = parsePgn('[Red "Alice ] Bob"]\n1. C2.5 *');
    expect(result.errors).toHaveLength(0);
    expect(result.headers.Red).toBe('Alice ] Bob');
    expect(result.mainLine).toHaveLength(1);
  });

  it.each(['}', ']'])('produces no tokens for a lone stray closing delimiter: %s', (pgn) => {
    expect(tokenizePgn(pgn)).toEqual([]);
    const result = parsePgn(pgn);
    expect(result.mainLine).toHaveLength(0);
    expect(result.errors).toHaveLength(0);
    expect(result.warnings).toHaveLength(0);
  });

  it.each([
    ['1. C2.5 } H2+3', ['C2.5', 'H2+3']],
    ['1. C2.5 ] H2+3', ['C2.5', 'H2+3']],
    ['1. h2e2 }', ['h2e2']],
    ['1. C2.5}]H8+7', ['C2.5', 'H8+7']],
  ] as const)('skips a stray closing delimiter instead of hanging: %s', (pgn, expectedMoves) => {
    const tokens = tokenizePgn(pgn);
    expect(tokens.every((t) => t.type === 'moveNumber' || t.type === 'move')).toBe(true);
    expect(tokens.every((t) => !t.value.includes('}') && !t.value.includes(']'))).toBe(true);
    expect(tokens.filter((t) => t.type === 'move').map((t) => t.value)).toEqual([...expectedMoves]);

    const result = parsePgn(pgn);
    expect(result.mainLine.map((node) => node.rawMove)).toEqual([...expectedMoves]);
    expect(result.errors).toHaveLength(0);
    expect(result.warnings).toHaveLength(0);
  });

  it('keeps the moves around stray closing delimiters', () => {
    const result = parsePgn('1. C2.5 } H8+7 ] 2. H2+3 *');
    expect(result.mainLine.map((node) => node.rawMove)).toEqual(['C2.5', 'H8+7', 'H2+3']);
    expect(result.errors).toHaveLength(0);
    expect(result.warnings).toHaveLength(0);
  });

  it('skips an extra closing delimiter right after a valid comment or tag', () => {
    const commentTokens = tokenizePgn('{note}} 1. C2.5');
    expect(commentTokens).toEqual([
      { type: 'comment', value: 'note' },
      { type: 'moveNumber', value: '1.' },
      { type: 'move', value: 'C2.5' },
    ]);
    const commentResult = parsePgn('{note}} 1. C2.5');
    expect(commentResult.mainLine.map((node) => node.rawMove)).toEqual(['C2.5']);
    expect(commentResult.errors).toHaveLength(0);
    expect(commentResult.warnings).toHaveLength(0);

    const tagTokens = tokenizePgn('[Red "Alice"]] 1. C2.5');
    expect(tagTokens).toEqual([
      { type: 'tag', value: 'Red "Alice"', tagName: 'Red', tagValue: 'Alice' },
      { type: 'moveNumber', value: '1.' },
      { type: 'move', value: 'C2.5' },
    ]);
    const tagResult = parsePgn('[Red "Alice"]] 1. C2.5');
    expect(tagResult.headers.Red).toBe('Alice');
    expect(tagResult.mainLine.map((node) => node.rawMove)).toEqual(['C2.5']);
    expect(tagResult.errors).toHaveLength(0);
    expect(tagResult.warnings).toHaveLength(0);
  });
});
