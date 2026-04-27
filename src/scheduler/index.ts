import cron from 'node-cron';
import { brands } from '../config/brands.config';
import {
  getPostComments,
  getMentionedComments,
  getCrossPageTags,
} from '../instagram/client';
import { loadSeenIds, saveSeenIds, filterNew } from '../state/index';
import { classifyItem } from '../classifier/index';
import { sendDigestEmail } from '../email/index';
import {
  BrandConfig,
  FeedItem,
  ClassifiedItem,
  BrandDigest,
  CommentItem,
  TagItem,
} from '../types';

export async function runBrandPipeline(brand: BrandConfig): Promise<void> {
  if (!brand.accessToken) {
    console.error(`[scheduler] No access token for ${brand.name}, skipping`);
    return;
  }

  console.log(`[scheduler] Running pipeline for ${brand.name}`);

  let postComments: CommentItem[] = [];
  let mentionedComments: CommentItem[] = [];
  let crossPageTags: TagItem[] = [];

  try {
    postComments = await getPostComments(brand.instagramAccountId, brand.accessToken);
  } catch (error: any) {
    if (error.response?.status === 429) {
      console.warn(`[scheduler] Rate limited for ${brand.name}, skipping this run`);
      return;
    }
    console.error(`[scheduler] Failed to fetch post comments for ${brand.name}:`, error.message);
  }

  try {
    mentionedComments = await getMentionedComments(brand.instagramAccountId, brand.accessToken);
  } catch (error: any) {
    console.error(`[scheduler] Failed to fetch mentioned comments for ${brand.name}:`, error.message);
  }

  try {
    crossPageTags = await getCrossPageTags(brand.instagramAccountId, brand.accessToken);
  } catch (error: any) {
    console.error(`[scheduler] Failed to fetch cross-page tags for ${brand.name}:`, error.message);
  }

  const seenIds = loadSeenIds(brand.id);
  const newComments = filterNew([...postComments, ...mentionedComments], seenIds);
  const newTags = filterNew(crossPageTags, seenIds);
  const allNewItems: FeedItem[] = [...newComments, ...newTags];

  if (allNewItems.length === 0) {
    console.log(`[scheduler] No new items for ${brand.name}`);
    return;
  }

  console.log(`[scheduler] Classifying ${allNewItems.length} new items for ${brand.name}`);

  const classified: ClassifiedItem[] = [];
  for (const item of allNewItems) {
    const classification = await classifyItem(
      { name: brand.name, description: brand.description },
      item
    );
    if (classification.label !== 'neutral') {
      classified.push({ item, classification });
    }
  }

  // Save all seen IDs (including neutral ones — don't reprocess them)
  const updatedSeenIds = new Set([...seenIds, ...allNewItems.map((i) => i.id)]);
  saveSeenIds(brand.id, updatedSeenIds);

  const digest: BrandDigest = {
    brand,
    negativeComments: classified.filter(
      (ci) => ci.classification.label === 'negative' && ci.item.source !== 'cross_page_tag'
    ),
    brandMentions: classified.filter(
      (ci) => ci.classification.label === 'mention' && ci.item.source !== 'cross_page_tag'
    ),
    externalMentions: classified.filter(
      (ci) => ci.item.source === 'cross_page_tag'
    ),
  };

  await sendDigestEmail(digest);
}

export async function runAllBrands(): Promise<void> {
  console.log(`[scheduler] Starting run at ${new Date().toISOString()}`);
  for (const brand of brands) {
    await runBrandPipeline(brand);
  }
  console.log(`[scheduler] Run complete`);
}

export function startScheduler(): void {
  // Runs at 12am, 4am, 8am, 12pm, 4pm, 8pm
  cron.schedule('0 */4 * * *', runAllBrands);
  console.log('[scheduler] Scheduled to run every 4 hours');
}
