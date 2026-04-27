import { describe, it, expect, vi, beforeEach } from 'vitest';
import * as fs from 'fs';
import { loadSeenIds, saveSeenIds, filterNew } from '../src/state/index';

vi.mock('fs');

const mockFs = vi.mocked(fs);

describe('state', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockFs.existsSync.mockReturnValue(false);
    mockFs.mkdirSync.mockImplementation(() => undefined as any);
    mockFs.writeFileSync.mockImplementation(() => undefined);
  });

  describe('loadSeenIds', () => {
    it('returns empty set when state file does not exist', () => {
      mockFs.existsSync.mockReturnValue(false);
      const result = loadSeenIds('poco');
      expect(result).toEqual(new Set());
    });

    it('returns set of IDs from existing state file', () => {
      mockFs.existsSync.mockReturnValue(true);
      mockFs.readFileSync.mockReturnValue(
        JSON.stringify({ processedIds: ['id1', 'id2'] }) as any
      );
      const result = loadSeenIds('poco');
      expect(result).toEqual(new Set(['id1', 'id2']));
    });

    it('returns empty set when state file is corrupt JSON', () => {
      mockFs.existsSync.mockReturnValue(true);
      mockFs.readFileSync.mockReturnValue('not-valid-json' as any);
      const result = loadSeenIds('poco');
      expect(result).toEqual(new Set());
    });
  });

  describe('saveSeenIds', () => {
    it('writes IDs to the correct state file path', () => {
      const ids = new Set(['id1', 'id2']);
      saveSeenIds('poco', ids);
      expect(mockFs.writeFileSync).toHaveBeenCalledWith(
        expect.stringContaining('poco.json'),
        expect.stringContaining('id1')
      );
    });

    it('uses different file paths for different brands', () => {
      saveSeenIds('poco', new Set(['a']));
      saveSeenIds('sunsilk', new Set(['b']));
      const calls = mockFs.writeFileSync.mock.calls;
      expect(calls[0][0]).toContain('poco.json');
      expect(calls[1][0]).toContain('sunsilk.json');
    });
  });

  describe('filterNew', () => {
    it('filters out items whose IDs are already in seenIds', () => {
      const items = [
        { id: 'id1', text: 'old' },
        { id: 'id2', text: 'new' },
        { id: 'id3', text: 'also new' },
      ];
      const seenIds = new Set(['id1']);
      const result = filterNew(items, seenIds);
      expect(result).toHaveLength(2);
      expect(result.map((i) => i.id)).toEqual(['id2', 'id3']);
    });

    it('returns all items when nothing has been seen', () => {
      const items = [{ id: 'id1' }, { id: 'id2' }];
      const result = filterNew(items, new Set());
      expect(result).toHaveLength(2);
    });

    it('returns empty array when all items are already seen', () => {
      const items = [{ id: 'id1' }, { id: 'id2' }];
      const result = filterNew(items, new Set(['id1', 'id2']));
      expect(result).toHaveLength(0);
    });
  });
});
