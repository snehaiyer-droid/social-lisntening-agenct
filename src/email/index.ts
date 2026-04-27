import { Resend } from 'resend';
import { BrandConfig, ClassifiedItem, BrandDigest } from '../types';

const FROM_EMAIL = process.env.FROM_EMAIL || 'alerts@example.com';

// Lazy instantiation to handle mock-timing issues in tests
function getResendClient(): Resend {
  return new Resend(process.env.RESEND_API_KEY);
}

function formatTimestamp(): string {
  return new Date().toLocaleString('en-IN', {
    timeZone: 'Asia/Kolkata',
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
}

function truncate(text: string, maxLength: number): string {
  return text.length > maxLength ? `${text.slice(0, maxLength)}...` : text;
}

function formatNegativeSection(items: ClassifiedItem[]): string {
  if (items.length === 0) return '';

  const lines = items
    .map((ci, i) => {
      const item = ci.item;
      const text = (item as any).text;
      const username = item.username;
      const postCaption = (item as any).postCaption || '';
      const link = item.permalink;

      return [
        `${i + 1}. @${username}${postCaption ? ` on post "${truncate(postCaption, 50)}"` : ''}`,
        `   "${text}"`,
        `   👉 View: ${link}`,
      ].join('\n');
    })
    .join('\n\n');

  return [
    '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━',
    `🚨 NEGATIVE COMMENTS (${items.length}) — Flag for deletion`,
    '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━',
    lines,
  ].join('\n');
}

function formatMentionSection(items: ClassifiedItem[]): string {
  if (items.length === 0) return '';

  const lines = items
    .map((ci, i) => {
      const item = ci.item;
      const text = (item as any).text;
      const username = item.username;
      const postCaption = (item as any).postCaption || '';
      const link = item.permalink;
      const draft = ci.classification.draftReply;

      const parts = [
        `${i + 1}. @${username}${postCaption ? ` on post "${truncate(postCaption, 50)}"` : ''}`,
        `   "${text}"`,
        `   👉 View: ${link}`,
      ];

      if (draft) {
        parts.push('', `   ✏️ Suggested reply:`, `   "${draft}"`);
      }

      return parts.join('\n');
    })
    .join('\n\n');

  return [
    '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━',
    `💬 BRAND MENTIONS (${items.length}) — Needs a reply`,
    '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━',
    lines,
  ].join('\n');
}

function formatExternalSection(items: ClassifiedItem[]): string {
  if (items.length === 0) return '';

  const lines = items
    .map((ci, i) => {
      const item = ci.item;
      const caption = (item as any).caption;
      const username = item.username;
      const link = item.permalink;
      const draft = ci.classification.draftReply;

      const parts = [
        `${i + 1}. @${username} tagged the brand in their post`,
        `   "${caption}"`,
        `   👉 View: ${link}`,
      ];

      if (draft) {
        parts.push('', `   ✏️ Suggested reply:`, `   "${draft}"`);
      }

      return parts.join('\n');
    })
    .join('\n\n');

  return [
    '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━',
    `📣 EXTERNAL MENTIONS (${items.length}) — Brand tagged on another page`,
    '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━',
    lines,
  ].join('\n');
}

export function buildEmailBody(digest: BrandDigest): string {
  const sections = [
    formatNegativeSection(digest.negativeComments),
    formatMentionSection(digest.brandMentions),
    formatExternalSection(digest.externalMentions),
  ].filter(Boolean);

  return sections.join('\n\n');
}

export function buildEmailSubject(
  brand: BrandConfig,
  totalItems: number
): string {
  const timestamp = formatTimestamp();
  return `[${brand.name}] Social Listening Alert — ${totalItems} item${totalItems !== 1 ? 's' : ''} need attention (${timestamp})`;
}

export async function sendDigestEmail(digest: BrandDigest): Promise<void> {
  const totalItems =
    digest.negativeComments.length +
    digest.brandMentions.length +
    digest.externalMentions.length;

  if (totalItems === 0) return;

  const subject = buildEmailSubject(digest.brand, totalItems);
  const body = buildEmailBody(digest);

  const sendPayload = {
    from: FROM_EMAIL,
    to: digest.brand.recipients,
    subject,
    text: body,
  };

  const resend = getResendClient();

  try {
    await resend.emails.send(sendPayload);
    console.log(
      `[email] Sent digest for ${digest.brand.name} to ${digest.brand.recipients.join(', ')}`
    );
  } catch (error) {
    console.error(`[email] Send failed for ${digest.brand.name}, retrying:`, error);
    try {
      await resend.emails.send(sendPayload);
      console.log(`[email] Retry succeeded for ${digest.brand.name}`);
    } catch (retryError) {
      console.error(`[email] Retry also failed for ${digest.brand.name}:`, retryError);
    }
  }
}
