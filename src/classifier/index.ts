import Anthropic from '@anthropic-ai/sdk';
import { FeedItem, ClassificationResult, ClassificationLabel } from '../types';

function buildPrompt(
  brand: { name: string; description: string },
  item: FeedItem
): string {
  const isTag = item.source === 'cross_page_tag';
  const text = isTag ? (item as any).caption : (item as any).text;
  const context = isTag
    ? `This was posted by @${item.username} on their own Instagram page, tagging the brand.`
    : `This is a comment by @${(item as any).username} on a brand post with caption: "${(item as any).postCaption}"`;

  return `You are a social media moderation assistant for ${brand.name} (${brand.description}).

${context}

Comment/Post text:
"${text}"

Classify this as one of:
- "negative": abusive, harmful, spam, or reputationally damaging content that should be deleted
- "mention": a question, complaint, compliment, or tag that deserves a brand reply
- "neutral": a generic comment, emoji reaction, or irrelevant content (no action needed)

Rules:
- When in doubt between "negative" and "mention", choose "mention" — a human will review
- Only classify as "negative" if the content is clearly harmful or abusive
- "neutral" means truly no action needed (e.g. "❤️", "nice!", unrelated comments)

If the classification is "mention", also write a short, friendly, on-brand reply (max 2-3 sentences).

Respond in this exact JSON format with no other text:
{"label":"negative"|"mention"|"neutral","draftReply":"your reply here (only if label is mention)"}`;
}

export async function classifyItem(
  brand: { name: string; description: string },
  item: FeedItem
): Promise<ClassificationResult> {
  try {
    const client = new Anthropic();
    const message = await client.messages.create({
      model: 'claude-opus-4-5',
      max_tokens: 300,
      messages: [{ role: 'user', content: buildPrompt(brand, item) }],
    });

    const content = message.content[0];
    if (content.type !== 'text') throw new Error('Unexpected response type from Claude');

    const parsed = JSON.parse(content.text);

    if (!['negative', 'mention', 'neutral'].includes(parsed.label)) {
      throw new Error(`Invalid label from Claude: ${parsed.label}`);
    }

    const label = parsed.label as ClassificationLabel;

    return {
      label,
      draftReply: label === 'mention' ? parsed.draftReply : undefined,
    };
  } catch (error) {
    console.error('[classifier] Error classifying item, defaulting to mention:', error);
    return { label: 'mention' };
  }
}
