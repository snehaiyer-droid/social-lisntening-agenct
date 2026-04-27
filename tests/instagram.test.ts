import { describe, it, expect, vi, beforeEach } from 'vitest';
import axios from 'axios';
import {
  getPostComments,
  getMentionedComments,
  getCrossPageTags,
} from '../src/instagram/client';

vi.mock('axios');
const mockAxios = vi.mocked(axios);

describe('instagram client', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('getPostComments', () => {
    it('returns comments from recent posts', async () => {
      mockAxios.get
        .mockResolvedValueOnce({
          data: {
            data: [
              {
                id: 'post1',
                caption: 'Check out our new product!',
                permalink: 'https://www.instagram.com/p/abc',
                timestamp: '2026-04-01T10:00:00Z',
              },
            ],
          },
        })
        .mockResolvedValueOnce({
          data: {
            data: [
              {
                id: 'comment1',
                text: 'Love this!',
                username: 'user1',
                timestamp: '2026-04-01T11:00:00Z',
              },
            ],
          },
        });

      const result = await getPostComments('account123', 'token123');

      expect(result).toHaveLength(1);
      expect(result[0]).toEqual({
        id: 'comment1',
        text: 'Love this!',
        username: 'user1',
        postId: 'post1',
        postCaption: 'Check out our new product!',
        permalink: 'https://www.instagram.com/p/abc',
        timestamp: '2026-04-01T11:00:00Z',
        source: 'post_comment',
      });
    });

    it('returns empty array when account has no recent posts', async () => {
      mockAxios.get.mockResolvedValueOnce({ data: { data: [] } });
      const result = await getPostComments('account123', 'token123');
      expect(result).toEqual([]);
    });

    it('handles posts with no caption gracefully', async () => {
      mockAxios.get
        .mockResolvedValueOnce({
          data: {
            data: [{ id: 'post1', permalink: 'https://www.instagram.com/p/abc', timestamp: '2026-04-01T10:00:00Z' }],
          },
        })
        .mockResolvedValueOnce({
          data: {
            data: [{ id: 'c1', text: 'Nice!', username: 'u1', timestamp: '2026-04-01T11:00:00Z' }],
          },
        });

      const result = await getPostComments('account123', 'token123');
      expect(result[0].postCaption).toBe('');
    });
  });

  describe('getMentionedComments', () => {
    it('returns comments where the brand is @mentioned', async () => {
      mockAxios.get.mockResolvedValueOnce({
        data: {
          data: [
            {
              id: 'mention1',
              text: 'Hey @pocoindia is this waterproof?',
              username: 'curious_buyer',
              timestamp: '2026-04-01T12:00:00Z',
              media: {
                id: 'post999',
                caption: 'Summer sale!',
                permalink: 'https://www.instagram.com/p/xyz',
              },
            },
          ],
        },
      });

      const result = await getMentionedComments('account123', 'token123');

      expect(result).toHaveLength(1);
      expect(result[0].source).toBe('mentioned_comment');
      expect(result[0].text).toBe('Hey @pocoindia is this waterproof?');
      expect(result[0].postCaption).toBe('Summer sale!');
    });

    it('returns empty array when no mentions exist', async () => {
      mockAxios.get.mockResolvedValueOnce({ data: { data: [] } });
      const result = await getMentionedComments('account123', 'token123');
      expect(result).toEqual([]);
    });
  });

  describe('getCrossPageTags', () => {
    it('returns media where the brand was @tagged by another account', async () => {
      mockAxios.get.mockResolvedValueOnce({
        data: {
          data: [
            {
              id: 'media1',
              caption: 'Just tried @pocoindia new phone!',
              username: 'techreviewer',
              permalink: 'https://www.instagram.com/p/tag123',
              timestamp: '2026-04-01T09:00:00Z',
            },
          ],
        },
      });

      const result = await getCrossPageTags('account123', 'token123');

      expect(result).toHaveLength(1);
      expect(result[0].source).toBe('cross_page_tag');
      expect(result[0].username).toBe('techreviewer');
      expect(result[0].caption).toBe('Just tried @pocoindia new phone!');
    });

    it('returns empty array when brand has no cross-page tags', async () => {
      mockAxios.get.mockResolvedValueOnce({ data: { data: [] } });
      const result = await getCrossPageTags('account123', 'token123');
      expect(result).toEqual([]);
    });
  });
});
