import { describe, it, expect, vi, beforeEach } from 'vitest';
import Anthropic from '@anthropic-ai/sdk';
import { classifyItem } from '../src/classifier/index';
import { CommentItem, TagItem } from '../src/types';

vi.mock('@anthropic-ai/sdk');

const mockCreate = vi.fn();
vi.mocked(Anthropic).mockImplementation(
  () => ({ messages: { create: mockCreate } } as any)
);

const mockBrand = {
  name: 'Poco India',
  description: 'Budget smartphone brand in India by Xiaomi',
};

const mockComment: CommentItem = {
  id: 'c1',
  text: 'This phone broke in 2 weeks, worst brand ever',
  username: 'user1',
  postId: 'p1',
  postCaption: 'New phone launch',
  permalink: 'https://www.instagram.com/p/abc',
  timestamp: '2026-04-01T10:00:00Z',
  source: 'post_comment',
};

const mockTag: TagItem = {
  id: 't1',
  caption: 'Just tried @pocoindia — honestly impressed!',
  username: 'reviewer1',
  permalink: 'https://www.instagram.com/p/xyz',
  timestamp: '2026-04-01T09:00:00Z',
  source: 'cross_page_tag',
};

describe('classifier', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('classifies a negative comment and returns no draft reply', async () => {
    mockCreate.mockResolvedValue({
      content: [{ type: 'text', text: JSON.stringify({ label: 'negative' }) }],
    });

    const result = await classifyItem(mockBrand, mockComment);

    expect(result.label).toBe('negative');
    expect(result.draftReply).toBeUndefined();
  });

  it('classifies a mention and returns a draft reply', async () => {
    mockCreate.mockResolvedValue({
      content: [
        {
          type: 'text',
          text: JSON.stringify({
            label: 'mention',
            draftReply: 'Hi! Yes the X6 supports 5G. DM us for more help!',
          }),
        },
      ],
    });

    const result = await classifyItem(mockBrand, {
      ...mockComment,
      text: 'Does the X6 support 5G in Delhi?',
    });

    expect(result.label).toBe('mention');
    expect(result.draftReply).toBe(
      'Hi! Yes the X6 supports 5G. DM us for more help!'
    );
  });

  it('classifies a neutral comment and returns no draft reply', async () => {
    mockCreate.mockResolvedValue({
      content: [{ type: 'text', text: JSON.stringify({ label: 'neutral' }) }],
    });

    const result = await classifyItem(mockBrand, {
      ...mockComment,
      text: '❤️',
    });

    expect(result.label).toBe('neutral');
    expect(result.draftReply).toBeUndefined();
  });

  it('defaults to "mention" when Claude API throws', async () => {
    mockCreate.mockRejectedValue(new Error('API timeout'));

    const result = await classifyItem(mockBrand, mockComment);

    expect(result.label).toBe('mention');
  });

  it('classifies a cross-page tag item', async () => {
    mockCreate.mockResolvedValue({
      content: [
        {
          type: 'text',
          text: JSON.stringify({
            label: 'mention',
            draftReply: 'Thanks for the shoutout!',
          }),
        },
      ],
    });

    const result = await classifyItem(mockBrand, mockTag);

    expect(result.label).toBe('mention');
    expect(result.draftReply).toBe('Thanks for the shoutout!');
  });

  it('strips draftReply from non-mention labels even if Claude includes one', async () => {
    mockCreate.mockResolvedValue({
      content: [
        {
          type: 'text',
          text: JSON.stringify({ label: 'negative', draftReply: 'unexpected' }),
        },
      ],
    });

    const result = await classifyItem(mockBrand, mockComment);

    expect(result.label).toBe('negative');
    expect(result.draftReply).toBeUndefined();
  });
});
