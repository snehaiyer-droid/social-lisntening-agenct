export interface BrandConfig {
  id: string;
  name: string;
  description: string;
  instagramAccountId: string;
  accessToken: string | undefined;
  keywords: string[];
  recipients: string[];
}

export interface CommentItem {
  id: string;
  text: string;
  username: string;
  postId: string;
  postCaption: string;
  permalink: string;
  timestamp: string;
  source: 'post_comment' | 'mentioned_comment';
}

export interface TagItem {
  id: string;
  caption: string;
  username: string;
  permalink: string;
  timestamp: string;
  source: 'cross_page_tag';
}

export type FeedItem = CommentItem | TagItem;

export type ClassificationLabel = 'negative' | 'mention' | 'neutral';

export interface ClassificationResult {
  label: ClassificationLabel;
  draftReply?: string;
}

export interface ClassifiedItem {
  item: FeedItem;
  classification: ClassificationResult;
}

export interface BrandDigest {
  brand: BrandConfig;
  negativeComments: ClassifiedItem[];
  brandMentions: ClassifiedItem[];
  externalMentions: ClassifiedItem[];
}
