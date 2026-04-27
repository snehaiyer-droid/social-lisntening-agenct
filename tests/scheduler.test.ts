import { describe, it, expect, vi, beforeEach } from 'vitest';
import { runBrandPipeline } from '../src/scheduler/index';
import * as instagramClient from '../src/instagram/client';
import * as stateModule from '../src/state/index';
import * as classifier from '../src/classifier/index';
import * as email from '../src/email/index';
import { BrandConfig, CommentItem } from '../src/types';

vi.mock('../src/instagram/client');
vi.mock('../src/state/index');
vi.mock('../src/classifier/index');
vi.mock('../src/email/index');

const mockBrand: BrandConfig = {
  id: 'poco',
  name: 'Poco India',
  description: 'Budget smartphone brand',
  instagramAccountId: '123',
  accessToken: 'token123',
  keywords: ['poco'],
  recipients: ['social@poco.in'],
};

const mockComment: CommentItem = {
  id: 'c1',
  text: 'This is terrible!',
  username: 'user1',
  postId: 'p1',
  postCaption: 'New launch',
  permalink: 'https://www.instagram.com/p/abc',
  timestamp: '2026-04-01T10:00:00Z',
  source: 'post_comment',
};

describe('scheduler pipeline', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(stateModule.loadSeenIds).mockReturnValue(new Set());
    vi.mocked(stateModule.filterNew).mockImplementation((items) => items);
    vi.mocked(stateModule.saveSeenIds).mockImplementation(() => {});
    vi.mocked(instagramClient.getPostComments).mockResolvedValue([mockComment]);
    vi.mocked(instagramClient.getMentionedComments).mockResolvedValue([]);
    vi.mocked(instagramClient.getCrossPageTags).mockResolvedValue([]);
    vi.mocked(email.sendDigestEmail).mockResolvedValue(undefined);
  });

  it('skips brand entirely when access token is missing', async () => {
    await runBrandPipeline({ ...mockBrand, accessToken: undefined });
    expect(instagramClient.getPostComments).not.toHaveBeenCalled();
    expect(email.sendDigestEmail).not.toHaveBeenCalled();
  });

  it('does not include neutral items in the digest', async () => {
    vi.mocked(classifier.classifyItem).mockResolvedValue({ label: 'neutral' });

    await runBrandPipeline(mockBrand);

    expect(email.sendDigestEmail).toHaveBeenCalledWith(
      expect.objectContaining({
        negativeComments: [],
        brandMentions: [],
        externalMentions: [],
      })
    );
  });

  it('routes negative comments to negativeComments in the digest', async () => {
    vi.mocked(classifier.classifyItem).mockResolvedValue({ label: 'negative' });

    await runBrandPipeline(mockBrand);

    expect(email.sendDigestEmail).toHaveBeenCalledWith(
      expect.objectContaining({
        negativeComments: expect.arrayContaining([
          expect.objectContaining({
            classification: { label: 'negative' },
          }),
        ]),
        brandMentions: [],
      })
    );
  });

  it('routes mention comments to brandMentions in the digest', async () => {
    vi.mocked(classifier.classifyItem).mockResolvedValue({
      label: 'mention',
      draftReply: 'Hi there!',
    });

    await runBrandPipeline(mockBrand);

    expect(email.sendDigestEmail).toHaveBeenCalledWith(
      expect.objectContaining({
        brandMentions: expect.arrayContaining([
          expect.objectContaining({
            classification: { label: 'mention', draftReply: 'Hi there!' },
          }),
        ]),
        negativeComments: [],
      })
    );
  });

  it('routes cross-page tags to externalMentions in the digest', async () => {
    vi.mocked(instagramClient.getPostComments).mockResolvedValue([]);
    vi.mocked(instagramClient.getCrossPageTags).mockResolvedValue([
      {
        id: 't1',
        caption: 'Great brand!',
        username: 'reviewer1',
        permalink: 'https://www.instagram.com/p/xyz',
        timestamp: '2026-04-01T09:00:00Z',
        source: 'cross_page_tag',
      },
    ]);
    vi.mocked(classifier.classifyItem).mockResolvedValue({
      label: 'mention',
      draftReply: 'Thanks!',
    });

    await runBrandPipeline(mockBrand);

    expect(email.sendDigestEmail).toHaveBeenCalledWith(
      expect.objectContaining({
        externalMentions: expect.arrayContaining([
          expect.objectContaining({ item: expect.objectContaining({ source: 'cross_page_tag' }) }),
        ]),
      })
    );
  });

  it('saves all processed item IDs to state including neutral items', async () => {
    vi.mocked(classifier.classifyItem).mockResolvedValue({ label: 'neutral' });

    await runBrandPipeline(mockBrand);

    expect(stateModule.saveSeenIds).toHaveBeenCalledWith(
      'poco',
      expect.any(Set)
    );
    const savedSet: Set<string> = vi.mocked(stateModule.saveSeenIds).mock.calls[0][1];
    expect(savedSet.has('c1')).toBe(true);
  });

  it('continues processing other brands when Instagram API throws for one', async () => {
    vi.mocked(instagramClient.getPostComments).mockRejectedValue(
      new Error('Token expired')
    );

    // Should not throw — error is caught and logged
    await expect(runBrandPipeline(mockBrand)).resolves.toBeUndefined();
  });
});
