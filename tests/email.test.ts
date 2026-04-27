import { describe, it, expect, vi, beforeEach } from 'vitest';
import { Resend } from 'resend';
import {
  buildEmailBody,
  buildEmailSubject,
  sendDigestEmail,
} from '../src/email/index';
import {
  BrandDigest,
  BrandConfig,
  ClassifiedItem,
  CommentItem,
  TagItem,
} from '../src/types';

vi.mock('resend');

const mockSend = vi.fn();
vi.mocked(Resend).mockImplementation(
  () => ({ emails: { send: mockSend } } as any)
);

const mockBrand: BrandConfig = {
  id: 'poco',
  name: 'Poco India',
  description: 'Budget smartphone brand',
  instagramAccountId: '123',
  accessToken: 'token',
  keywords: ['poco'],
  recipients: ['social@poco.in', 'manager@poco.in'],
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

const mockTag: TagItem = {
  id: 't1',
  caption: 'Love this @pocoindia phone!',
  username: 'reviewer1',
  permalink: 'https://www.instagram.com/p/xyz',
  timestamp: '2026-04-01T09:00:00Z',
  source: 'cross_page_tag',
};

describe('email', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('buildEmailSubject', () => {
    it('includes brand name and item count', () => {
      const subject = buildEmailSubject(mockBrand, 3);
      expect(subject).toContain('Poco India');
      expect(subject).toContain('3 items');
    });

    it('uses singular "item" for count of 1', () => {
      const subject = buildEmailSubject(mockBrand, 1);
      expect(subject).toContain('1 item need');
      expect(subject).not.toContain('1 items');
    });
  });

  describe('buildEmailBody', () => {
    it('renders NEGATIVE COMMENTS section when negatives exist', () => {
      const digest: BrandDigest = {
        brand: mockBrand,
        negativeComments: [
          { item: mockComment, classification: { label: 'negative' } },
        ],
        brandMentions: [],
        externalMentions: [],
      };

      const body = buildEmailBody(digest);
      expect(body).toContain('NEGATIVE COMMENTS');
      expect(body).toContain('@user1');
      expect(body).toContain('This is terrible!');
    });

    it('renders BRAND MENTIONS section with suggested reply', () => {
      const digest: BrandDigest = {
        brand: mockBrand,
        negativeComments: [],
        brandMentions: [
          {
            item: mockComment,
            classification: {
              label: 'mention',
              draftReply: 'Thanks for reaching out!',
            },
          },
        ],
        externalMentions: [],
      };

      const body = buildEmailBody(digest);
      expect(body).toContain('BRAND MENTIONS');
      expect(body).toContain('Suggested reply');
      expect(body).toContain('Thanks for reaching out!');
    });

    it('renders EXTERNAL MENTIONS section for cross-page tags', () => {
      const digest: BrandDigest = {
        brand: mockBrand,
        negativeComments: [],
        brandMentions: [],
        externalMentions: [
          {
            item: mockTag,
            classification: {
              label: 'mention',
              draftReply: 'Thanks for the love!',
            },
          },
        ],
      };

      const body = buildEmailBody(digest);
      expect(body).toContain('EXTERNAL MENTIONS');
      expect(body).toContain('@reviewer1');
      expect(body).toContain('Thanks for the love!');
    });

    it('omits empty sections entirely', () => {
      const digest: BrandDigest = {
        brand: mockBrand,
        negativeComments: [
          { item: mockComment, classification: { label: 'negative' } },
        ],
        brandMentions: [],
        externalMentions: [],
      };

      const body = buildEmailBody(digest);
      expect(body).not.toContain('BRAND MENTIONS');
      expect(body).not.toContain('EXTERNAL MENTIONS');
    });

    it('includes direct Instagram link for each item', () => {
      const digest: BrandDigest = {
        brand: mockBrand,
        negativeComments: [
          { item: mockComment, classification: { label: 'negative' } },
        ],
        brandMentions: [],
        externalMentions: [],
      };

      const body = buildEmailBody(digest);
      expect(body).toContain('https://www.instagram.com/p/abc');
    });
  });

  describe('sendDigestEmail', () => {
    it('sends email to all brand recipients when there are flagged items', async () => {
      mockSend.mockResolvedValue({ id: 'email1' });

      const digest: BrandDigest = {
        brand: mockBrand,
        negativeComments: [
          { item: mockComment, classification: { label: 'negative' } },
        ],
        brandMentions: [],
        externalMentions: [],
      };

      await sendDigestEmail(digest);

      expect(mockSend).toHaveBeenCalledOnce();
      expect(mockSend).toHaveBeenCalledWith(
        expect.objectContaining({
          to: ['social@poco.in', 'manager@poco.in'],
        })
      );
    });

    it('does not send email when digest has zero flagged items', async () => {
      const digest: BrandDigest = {
        brand: mockBrand,
        negativeComments: [],
        brandMentions: [],
        externalMentions: [],
      };

      await sendDigestEmail(digest);
      expect(mockSend).not.toHaveBeenCalled();
    });

    it('retries once on send failure then succeeds', async () => {
      mockSend
        .mockRejectedValueOnce(new Error('Network error'))
        .mockResolvedValueOnce({ id: 'email1' });

      const digest: BrandDigest = {
        brand: mockBrand,
        negativeComments: [
          { item: mockComment, classification: { label: 'negative' } },
        ],
        brandMentions: [],
        externalMentions: [],
      };

      await sendDigestEmail(digest);
      expect(mockSend).toHaveBeenCalledTimes(2);
    });
  });
});
