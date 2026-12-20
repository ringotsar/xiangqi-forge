/**
 * Tests URL and FEN allowlists that protect engine network requests from unsafe targets.
 *
 * @packageDocumentation
 */
import { describe, it, expect } from 'bun:test';
import {
  SAFE_FEN_REGEX,
  SAFE_URL_STRING_REGEX,
  SAFE_CHESSDB_URL_REGEX,
  SAFE_REMOTE_EVALUATE_URL_REGEX,
  ALLOWED_CHESSDB_HOSTS,
  buildSafeChessDbUrl,
  buildSafeRemoteEvaluateUrl,
} from '@xiangqi-forge/core/engine';
import { INITIAL_XIANGQI_FEN } from '@xiangqi-forge/core/xiangqi-core';
import { EngineSettingsSchema } from '@xiangqi-forge/core/engine';

describe('Safe URL & Request Sanitization (SonarQube tssecurity:S8476 mitigation)', () => {
  describe('SAFE_FEN_REGEX', () => {
    it('should validate standard Xiangqi FEN string structures', () => {
      expect(SAFE_FEN_REGEX.test(INITIAL_XIANGQI_FEN)).toBe(true);
      expect(
        SAFE_FEN_REGEX.test(
          'r1bakab1r/9/1c4c1/p1p1p1p1p/9/9/P1P1P1P1P/1C5C1/9/RNBAKABNR w - - 0 1',
        ),
      ).toBe(true);
      expect(SAFE_FEN_REGEX.test('4k4/9/9/9/9/9/9/9/9/4K4 b - - 10 25')).toBe(true);
    });

    it('should reject parameter injections and special characters in FEN', () => {
      expect(SAFE_FEN_REGEX.test('rnbakabnr/9?action=delete&board=x')).toBe(false);
      expect(SAFE_FEN_REGEX.test('rnbakabnr/9; drop table users;')).toBe(false);
      expect(SAFE_FEN_REGEX.test('<script>alert(1)</script>')).toBe(false);
      expect(SAFE_FEN_REGEX.test("rnbakabnr/9' OR '1'='1")).toBe(false);
      expect(SAFE_FEN_REGEX.test('rnbakabnr/9`whoami`')).toBe(false);
      expect(SAFE_FEN_REGEX.test('rnbakabnr/9\nEVIL_HEADER: value')).toBe(false);
    });
  });

  describe('SAFE_URL_STRING_REGEX', () => {
    it('should accept valid HTTP and HTTPS URLs', () => {
      expect(SAFE_URL_STRING_REGEX.test('https://www.chessdb.cn/chessdb.php')).toBe(true);
      expect(SAFE_URL_STRING_REGEX.test('https://api.xiangqi-forge.app/engine/v1/evaluate')).toBe(
        true,
      );
      expect(SAFE_URL_STRING_REGEX.test('http://localhost:8080/evaluate')).toBe(true);
      expect(SAFE_URL_STRING_REGEX.test('http://127.0.0.1:3000')).toBe(true);
      expect(
        SAFE_URL_STRING_REGEX.test('https://chessdb.cn/chessdb.php?action=queryall&board=test'),
      ).toBe(true);
    });

    it('should strictly reject dangerous protocols and malformed URLs', () => {
      expect(SAFE_URL_STRING_REGEX.test('javascript:alert(1)')).toBe(false);
      expect(SAFE_URL_STRING_REGEX.test('data:text/html,<script>alert(1)</script>')).toBe(false);
      expect(SAFE_URL_STRING_REGEX.test('file:///etc/passwd')).toBe(false);
      expect(SAFE_URL_STRING_REGEX.test('ftp://ftp.example.com/file')).toBe(false);
      expect(SAFE_URL_STRING_REGEX.test('blob:http://localhost/uuid')).toBe(false);
      expect(SAFE_URL_STRING_REGEX.test('//evil.com/payload')).toBe(false);
    });
  });

  describe('buildSafeChessDbUrl', () => {
    it('should build a sanitized ChessDB URL for official endpoints and valid FEN', () => {
      const url = buildSafeChessDbUrl('https://www.chessdb.cn/chessdb.php', INITIAL_XIANGQI_FEN);
      expect(url).not.toBeNull();
      expect(url).toContain('https://www.chessdb.cn/chessdb.php?action=queryall&board=');
      expect(url).toContain('rnbakabnr');
    });

    it('should accept local test origins in allowlist', () => {
      expect(ALLOWED_CHESSDB_HOSTS.has('localhost')).toBe(true);
      const url = buildSafeChessDbUrl('http://localhost:3000/chessdb.php', INITIAL_XIANGQI_FEN);
      expect(url).not.toBeNull();
      expect(url).toContain('http://localhost:3000/chessdb.php?action=queryall&board=');
    });

    it('should reject endpoints not in the ChessDB domain allowlist', () => {
      const url = buildSafeChessDbUrl(
        'https://malicious-server.com/chessdb.php',
        INITIAL_XIANGQI_FEN,
      );
      expect(url).toBeNull();
    });

    it('should reject requests with invalid or injected FEN', () => {
      const url = buildSafeChessDbUrl(
        'https://www.chessdb.cn/chessdb.php',
        'fen?action=fake&param=injected',
      );
      expect(url).toBeNull();
    });

    it('should reject URLs with user credentials or path traversals', () => {
      expect(
        buildSafeChessDbUrl('https://user:pass@www.chessdb.cn/chessdb.php', INITIAL_XIANGQI_FEN),
      ).toBeNull();
      expect(
        buildSafeChessDbUrl('https://www.chessdb.cn/../../etc/chessdb.php', INITIAL_XIANGQI_FEN),
      ).toBeNull();
    });
  });

  describe('buildSafeRemoteEvaluateUrl', () => {
    it('should safely append /evaluate to base URLs without trailing slash', () => {
      const url = buildSafeRemoteEvaluateUrl('https://custom-engine.example.com');
      expect(url).toBe('https://custom-engine.example.com/evaluate');
    });

    it('should safely append /evaluate to base URLs with trailing slash', () => {
      const url = buildSafeRemoteEvaluateUrl('https://custom-engine.example.com/');
      expect(url).toBe('https://custom-engine.example.com/evaluate');
    });

    it('should preserve subpaths and append /evaluate', () => {
      const url = buildSafeRemoteEvaluateUrl('https://api.xiangqi-forge.app/engine/v1');
      expect(url).toBe('https://api.xiangqi-forge.app/engine/v1/evaluate');
    });

    it('should support local development URLs', () => {
      const url = buildSafeRemoteEvaluateUrl('http://localhost:8080/api');
      expect(url).toBe('http://localhost:8080/api/evaluate');
    });

    it('should reject non-HTTP protocols, credentials, and directory traversals', () => {
      expect(buildSafeRemoteEvaluateUrl('javascript:alert(1)')).toBeNull();
      expect(buildSafeRemoteEvaluateUrl('file:///etc/passwd')).toBeNull();
      expect(buildSafeRemoteEvaluateUrl('https://admin:secret@api.custom.com')).toBeNull();
      expect(buildSafeRemoteEvaluateUrl('https://api.custom.com/../evil')).toBeNull();
      expect(buildSafeRemoteEvaluateUrl('https://169.254.169.254/latest/meta-data')).toBeNull();
      expect(buildSafeRemoteEvaluateUrl('')).toBeNull();
    });
  });

  describe('SAFE_CHESSDB_URL_REGEX and SAFE_REMOTE_EVALUATE_URL_REGEX', () => {
    it('should validate compliant ChessDB query URLs', () => {
      expect(
        SAFE_CHESSDB_URL_REGEX.test(
          'https://www.chessdb.cn/chessdb.php?action=queryall&board=rnbakabnr%2F9',
        ),
      ).toBe(true);
      expect(
        SAFE_CHESSDB_URL_REGEX.test('http://localhost:3000/chessdb.php?action=queryall&board=test'),
      ).toBe(true);
      expect(
        SAFE_CHESSDB_URL_REGEX.test('https://evil.com/chessdb.php?action=queryall&board=test'),
      ).toBe(false);
    });

    it('should validate compliant Remote evaluate URLs', () => {
      expect(
        SAFE_REMOTE_EVALUATE_URL_REGEX.test('https://api.xiangqi-forge.app/engine/v1/evaluate'),
      ).toBe(true);
      expect(SAFE_REMOTE_EVALUATE_URL_REGEX.test('http://localhost:8080/evaluate')).toBe(true);
      expect(
        SAFE_REMOTE_EVALUATE_URL_REGEX.test('https://api.xiangqi-forge.app/engine/v1/other'),
      ).toBe(false);
    });
  });

  describe('EngineSettingsSchema URL Validation', () => {
    const baseSettings = {
      engineMode: 'custom-api' as const,
      multiPv: 1,
      depth: 18,
      searchTimeSeconds: 5,
      threads: 4,
      hashSizeMb: 64,
    };

    it('should accept valid HTTP and HTTPS remote endpoints', () => {
      const parsed = EngineSettingsSchema.safeParse({
        ...baseSettings,
        remoteEndpointUrl: 'https://engine.company.com/v1',
      });
      expect(parsed.success).toBe(true);
    });

    it('should accept empty string as cleared endpoint', () => {
      const parsed = EngineSettingsSchema.safeParse({
        ...baseSettings,
        remoteEndpointUrl: '',
      });
      expect(parsed.success).toBe(true);
    });

    it('should reject dangerous URI schemes in settings', () => {
      const dangerousSchemes = [
        'javascript:alert(1)',
        'data:text/html,test',
        'file:///etc/passwd',
        'ftp://anonymous@ftp.example.com',
      ];

      for (const scheme of dangerousSchemes) {
        const result = EngineSettingsSchema.safeParse({
          ...baseSettings,
          remoteEndpointUrl: scheme,
        });
        expect(result.success).toBe(false);
      }
    });

    it('should reject URLs with embedded credentials or path traversals', () => {
      expect(
        EngineSettingsSchema.safeParse({
          ...baseSettings,
          remoteEndpointUrl: 'https://user:password@engine.company.com',
        }).success,
      ).toBe(false);

      expect(
        EngineSettingsSchema.safeParse({
          ...baseSettings,
          remoteEndpointUrl: 'https://engine.company.com/../../etc',
        }).success,
      ).toBe(false);

      expect(
        EngineSettingsSchema.safeParse({
          ...baseSettings,
          remoteEndpointUrl: 'http://169.254.169.254/latest/meta-data',
        }).success,
      ).toBe(false);
    });
  });
});
