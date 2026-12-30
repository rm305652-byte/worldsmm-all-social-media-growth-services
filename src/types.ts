import type { Timestamp } from 'firebase/firestore';

export type SocialPlatform =
  | 'Instagram'
  | 'TikTok'
  | 'YouTube'
  | 'X'
  | 'LinkedIn'
  | 'Threads'
  | 'Facebook'
  | 'Pinterest'
  | 'Telegram'
  | 'Spotify';

export type SmmCategory =
  | 'Followers'
  | 'Views'
  | 'Likes'
  | 'Engagement'
  | 'Shares'
  | 'Watch Time'
  | 'Members'
  | 'Streams';

export type OrderStatus = 'pending' | 'processing' | 'completed' | 'cancelled';
export type AccountStatus = 'active' | 'paused' | 'review';
export type ContentFormat =
  | 'Reel'
  | 'Short'
  | 'Carousel'
  | 'Thread'
  | 'Video'
  | 'Post'
  | 'Story'
  | 'Audio';
export type ContentStatus = 'idea' | 'draft' | 'scheduled' | 'published';
export type HookCategory =
  | 'Curiosity'
  | 'Contrarian'
  | 'Tutorial'
  | 'Storytelling'
  | 'Proof'
  | 'Listicle';
export type TransactionType = 'deposit' | 'order' | 'refund';
export type UpiApp = 'GPay' | 'PhonePe' | 'Paytm' | 'BHIM' | 'QR';
export type UpiPaymentStatus = 'initiated' | 'verifying' | 'completed' | 'failed';

export type WorkspaceTab =
  | 'overview'
  | 'orders'
  | 'calendar'
  | 'accounts'
  | 'hooks'
  | 'wallet';

export interface UserProfile {
  ownerId: string;
  displayName: string;
  email: string;
  workspaceName: string;
  walletBalanceCents: number;
  currency: 'USD';
  starterSeeded: boolean;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface SocialAccount {
  id: string;
  ownerId: string;
  platform: SocialPlatform;
  handle: string;
  displayName: string;
  followersCount: number;
  engagementRate: number;
  monthlyReach: number;
  status: AccountStatus;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface SmmOrder {
  id: string;
  ownerId: string;
  serviceId: string;
  serviceName: string;
  platform: SocialPlatform;
  category: SmmCategory;
  targetUrl: string;
  quantity: number;
  unitRatePer1kCents: number;
  totalCostCents: number;
  deliveredCount: number;
  dripFeed: boolean;
  notes: string;
  status: OrderStatus;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface ContentItem {
  id: string;
  ownerId: string;
  title: string;
  platform: SocialPlatform;
  format: ContentFormat;
  hook: string;
  caption: string;
  hashtags: string;
  scheduledDate: string;
  scheduledTime: string;
  targetViews: number;
  status: ContentStatus;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface ViralHook {
  id: string;
  ownerId: string;
  title: string;
  platform: SocialPlatform | 'All';
  category: HookCategory;
  hookText: string;
  bodyTemplate: string;
  ctaText: string;
  usageCount: number;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface WalletTransaction {
  id: string;
  ownerId: string;
  type: TransactionType;
  amountCents: number;
  description: string;
  referenceOrderId: string;
  createdAt: Timestamp;
}

export interface UpiPayment {
  id: string;
  ownerId: string;
  amountInr: number;
  creditedUsdCents: number;
  exchangeRate: number;
  merchantUpiId: string;
  payerUpiId: string;
  upiApp: UpiApp;
  utrNumber: string;
  status: UpiPaymentStatus;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface SmmService {
  id: string;
  platform: SocialPlatform;
  category: SmmCategory;
  name: string;
  ratePer1kCents: number;
  minQty: number;
  maxQty: number;
  startTime: string;
  speed: string;
  refill: string;
  dripFeedSupported: boolean;
  description: string;
}

export const ALL_PLATFORMS: SocialPlatform[] = [
  'Instagram',
  'TikTok',
  'YouTube',
  'X',
  'LinkedIn',
  'Threads',
  'Facebook',
  'Pinterest',
  'Telegram',
  'Spotify',
];

export const SMM_CATEGORIES: SmmCategory[] = [
  'Followers',
  'Views',
  'Likes',
  'Engagement',
  'Shares',
  'Watch Time',
  'Members',
  'Streams',
];

export const USD_TO_INR_RATE = 84;
