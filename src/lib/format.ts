import { USD_TO_INR_RATE } from '../types';

export function formatUsd(cents: number): string {
  const value = cents / 100;
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);
}

export function formatInr(amountInr: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: amountInr % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(amountInr);
}

export function usdCentsToInr(cents: number, rate = USD_TO_INR_RATE): number {
  return Math.round(((cents / 100) * rate) * 100) / 100;
}

export function inrToUsdCents(amountInr: number, rate = USD_TO_INR_RATE): number {
  return Math.max(1, Math.round((amountInr / rate) * 100));
}

export function formatCompactNumber(num: number): string {
  if (num >= 1_000_000_000) {
    return `${(num / 1_000_000_000).toFixed(1).replace(/\.0$/, '')}B`;
  }
  if (num >= 1_000_000) {
    return `${(num / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`;
  }
  if (num >= 1_000) {
    return `${(num / 1_000).toFixed(1).replace(/\.0$/, '')}K`;
  }
  return num.toLocaleString('en-US');
}

export function formatOrderCostCents(ratePer1kCents: number, quantity: number): number {
  return Math.max(1, Math.round((ratePer1kCents * quantity) / 1000));
}

export function buildUpiUri(params: {
  payeeVpa: string;
  payeeName: string;
  amountInr: number;
  transactionNote: string;
  transactionRef: string;
}): string {
  const search = new URLSearchParams({
    pa: params.payeeVpa.trim(),
    pn: params.payeeName.trim(),
    am: params.amountInr.toFixed(2),
    cu: 'INR',
    tn: params.transactionNote.trim().slice(0, 50),
    tr: params.transactionRef.trim().slice(0, 35),
  });
  return `upi://pay?${search.toString()}`;
}

export function formatTimestampDate(ts?: { toDate?: () => Date } | null): string {
  if (!ts || typeof ts.toDate !== 'function') {
    return 'Just now';
  }
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(ts.toDate());
}

export function getTodayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function generateDocId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 10);
  const ts = Date.now().toString(36);
  return `${prefix}_${ts}_${rand}`.replace(/[^a-zA-Z0-9_-]/g, '');
}
