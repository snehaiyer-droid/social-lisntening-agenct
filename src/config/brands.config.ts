import 'dotenv/config';
import { BrandConfig } from '../types';

export const brands: BrandConfig[] = [
  {
    id: 'poco',
    name: 'Poco India',
    description: 'Budget smartphone brand in India by Xiaomi',
    instagramAccountId: process.env.POCO_IG_ACCOUNT_ID || '',
    accessToken: process.env.POCO_IG_TOKEN,
    keywords: ['poco', 'pocophone', '@pocoindia'],
    recipients: ['social@poco.in', 'manager@poco.in'],
  },
  {
    id: 'sunsilk',
    name: 'Sunsilk',
    description: 'Hair care brand by Unilever',
    instagramAccountId: process.env.SUNSILK_IG_ACCOUNT_ID || '',
    accessToken: process.env.SUNSILK_IG_TOKEN,
    keywords: ['sunsilk', '@sunsilkindia'],
    recipients: ['digital@sunsilk.com'],
  },
  {
    id: 'metropolis',
    name: 'Metropolis Healthcare',
    description: 'Diagnostics and healthcare labs in India',
    instagramAccountId: process.env.METROPOLIS_IG_ACCOUNT_ID || '',
    accessToken: process.env.METROPOLIS_IG_TOKEN,
    keywords: ['metropolis', '@metropolislabs'],
    recipients: ['social@metropolis.in'],
  },
];
