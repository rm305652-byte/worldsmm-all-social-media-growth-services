import { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ArrowRight, Plus, Sparkles } from 'lucide-react';
import {
  CAMPAIGN_CAROUSEL_IMAGE_PATH,
  CAMPAIGN_REEL_IMAGE_PATH,
  GROWTH_SERIES_30D,
  GROWTH_SERIES_7D,
  GROWTH_SERIES_90D,
} from '../lib/catalog';
import { formatCompactNumber, formatInr, formatUsd, usdCentsToInr } from '../lib/format';
import type { ContentItem, SmmOrder, SocialAccount, WorkspaceTab } from '../types';

interface OverviewViewProps {
  accounts: SocialAccount[];
  orders: SmmOrder[];
  contentItems: ContentItem[];
  walletBalanceCents: number;
  starterSeeded: boolean;
  seeding: boolean;
  onLoadStarter: () => Promise<void>;
  onNavigate: (tab: WorkspaceTab) => void;
  onOpenUpi: () => void;
}

type RangeKey = '7D' | '30D' | '90D';

const STATUS_LABEL: Record<SmmOrder['status'], { text: string; color: string }> = {
  pending: { text: 'Pending', color: 'text-amber-700 dark:text-amber-400' },
  processing: { text: 'Processing', color: 'text-blue-700 dark:text-blue-400' },
  completed: { text: 'Completed', color: 'text-green-700 dark:text-green-400' },
  cancelled: { text: 'Cancelled', color: 'text-red-700 dark:text-red-400' },
};

export function OverviewView({
  accounts,
  orders,
  contentItems,
  walletBalanceCents,
  starterSeeded,
  seeding,
  onLoadStarter,
  onNavigate,
  onOpenUpi,
}: OverviewViewProps) {
  const [range, setRange] = useState<RangeKey>('30D');

  const chartSeries = useMemo(() => {
    if (range === '7D') return GROWTH_SERIES_7D;
    if (range === '90D') return GROWTH_SERIES_90D;
    return GROWTH_SERIES_30D;
  }, [range]);

  const totalFollowers = useMemo(
    () => accounts.reduce((sum, acc) => sum + acc.followersCount, 0),
    [accounts],
  );
  const activeOrdersCount = useMemo(
    () => orders.filter((o) => o.status === 'pending' || o.status === 'processing').length,
    [orders],
  );
  const scheduledPostsCount = useMemo(
    () => contentItems.filter((c) => c.status === 'scheduled' || c.status === 'draft').length,
    [contentItems],
  );

  const platformBars = useMemo(() => {
    if (accounts.length > 0) {
      return accounts
        .slice(0, 6)
        .map((acc) => ({ name: acc.platform, followers: acc.followersCount }));
    }
    return [
      { name: 'TikTok', followers: 0 },
      { name: 'Instagram', followers: 0 },
      { name: 'YouTube', followers: 0 },
      { name: 'X', followers: 0 },
    ];
  }, [accounts]);

  const isWorkspaceEmpty = accounts.length === 0 && orders.length === 0 && contentItems.length === 0;

  return (
    <div className="space-y-8">
      {/* Empty workspace prompt */}
      {isWorkspaceEmpty && !starterSeeded && (
        <section className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
              Start your GrowthHub workspace
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
              Load 7 sample records (3 social accounts, 2 viral hooks, and 2 scheduled posts) or add
              your own channels manually.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => void onLoadStarter()}
              disabled={seeding}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-[#1D4ED8] hover:bg-[#1E40AF] disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
            >
              <Sparkles className="w-4 h-4" />
              {seeding ? 'Loading...' : 'Load starter workspace'}
            </button>
            <button
              type="button"
              onClick={() => onNavigate('accounts')}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Add account
            </button>
          </div>
        </section>
      )}

      {/* Single-row 4-column KPI Strip */}
      <section className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-slate-200 dark:divide-slate-800">
        <div className="p-5 sm:p-6">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Total audience</p>
          <p className="font-mono text-2xl sm:text-3xl font-semibold text-slate-900 dark:text-white mt-2 tabular-nums">
            {formatCompactNumber(totalFollowers)}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
            {accounts.length} tracked account{accounts.length === 1 ? '' : 's'}
          </p>
        </div>

        <div className="p-5 sm:p-6">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Active orders</p>
          <p className="font-mono text-2xl sm:text-3xl font-semibold text-slate-900 dark:text-white mt-2 tabular-nums">
            {activeOrdersCount}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
            {orders.length} total campaign order{orders.length === 1 ? '' : 's'}
          </p>
        </div>

        <div className="p-5 sm:p-6">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Wallet balance</p>
            <button
              type="button"
              onClick={onOpenUpi}
              className="text-xs font-medium text-[#1D4ED8] dark:text-blue-400 hover:underline whitespace-nowrap cursor-pointer"
            >
              Add via UPI
            </button>
          </div>
          <p className="font-mono text-2xl sm:text-3xl font-semibold text-slate-900 dark:text-white mt-2 tabular-nums">
            {formatUsd(walletBalanceCents)}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
            ≈ {formatInr(usdCentsToInr(walletBalanceCents))} INR
          </p>
        </div>

        <div className="p-5 sm:p-6">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Content queue</p>
          <p className="font-mono text-2xl sm:text-3xl font-semibold text-slate-900 dark:text-white mt-2 tabular-nums">
            {scheduledPostsCount}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
            Draft & scheduled posts
          </p>
        </div>
      </section>

      {/* Charts Row */}
      <section className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <div className="xl:col-span-8 bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
            <div>
              <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                Reach & video views trajectory
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Projected benchmark pacing across active campaigns ({range} window)
              </p>
            </div>
            <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg self-start sm:self-auto">
              {(['7D', '30D', '90D'] as RangeKey[]).map((key) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setRange(key)}
                  className={`px-3 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                    range === key
                      ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {key}
                </button>
              ))}
            </div>
          </div>

          <div className="h-[270px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartSeries} margin={{ top: 10, right: 8, left: -12, bottom: 0 }}>
                <defs>
                  <linearGradient id="ghViews" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#1D4ED8" stopOpacity={0.22} />
                    <stop offset="95%" stopColor="#1D4ED8" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="ghReach" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#0F766E" stopOpacity={0.18} />
                    <stop offset="95%" stopColor="#0F766E" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" />
                <XAxis
                  dataKey="label"
                  tick={{ fill: '#64748B', fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fill: '#64748B', fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v: number) => formatCompactNumber(v)}
                />
                <Tooltip
                  contentStyle={{
                    borderRadius: '8px',
                    border: '1px solid #E2E8F0',
                    fontSize: '12px',
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="views"
                  name="Video Views"
                  stroke="#1D4ED8"
                  strokeWidth={2}
                  fill="url(#ghViews)"
                />
                <Area
                  type="monotone"
                  dataKey="reach"
                  name="Unique Reach"
                  stroke="#0F766E"
                  strokeWidth={2}
                  fill="url(#ghReach)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="xl:col-span-4 bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-6 flex flex-col">
          <div className="mb-6">
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              Audience by platform
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Live follower counts from tracked accounts
            </p>
          </div>
          <div className="h-[270px] w-full flex-1">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={platformBars}
                layout="vertical"
                margin={{ top: 0, right: 12, left: 8, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" horizontal={false} />
                <XAxis
                  type="number"
                  tick={{ fill: '#64748B', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v: number) => formatCompactNumber(v)}
                />
                <YAxis
                  type="category"
                  dataKey="name"
                  width={76}
                  tick={{ fill: '#475569', fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={{
                    borderRadius: '8px',
                    border: '1px solid #E2E8F0',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="followers" name="Followers" fill="#1D4ED8" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </section>

      {/* Recent Orders + Creative Playbooks */}
      <section className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <div className="xl:col-span-7 bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden flex flex-col">
          <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4">
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              Recent SMM orders
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('orders')}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#1D4ED8] dark:text-blue-400 hover:underline whitespace-nowrap cursor-pointer"
            >
              Manage orders
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {orders.length === 0 ? (
            <div className="p-8 text-center">
              <p className="text-sm text-slate-600 dark:text-slate-300">
                No SMM campaign orders placed yet.
              </p>
              <button
                type="button"
                onClick={() => onNavigate('orders')}
                className="mt-4 inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-lg transition-colors cursor-pointer"
              >
                Browse SMM catalog
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-[520px]">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-500 dark:text-slate-400">
                    <th className="py-3 px-6">Service</th>
                    <th className="py-3 px-4 text-right">Qty</th>
                    <th className="py-3 px-4 text-right">Cost</th>
                    <th className="py-3 px-6 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70 text-sm">
                  {orders.slice(0, 5).map((order) => {
                    const meta = STATUS_LABEL[order.status];
                    return (
                      <tr key={order.id} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40">
                        <td className="py-3 px-6">
                          <p className="font-medium text-slate-900 dark:text-white truncate max-w-[240px]">
                            {order.serviceName}
                          </p>
                          <p className="text-xs text-slate-500 dark:text-slate-400">
                            {order.platform} · {order.category}
                          </p>
                        </td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-700 dark:text-slate-200">
                          {order.quantity.toLocaleString()}
                        </td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-900 dark:text-white">
                          {formatUsd(order.totalCostCents)}
                        </td>
                        <td className={`py-3 px-6 text-right text-xs font-medium ${meta.color}`}>
                          {meta.text}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="xl:col-span-5 grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-1 gap-4">
          <button
            type="button"
            onClick={() => onNavigate('calendar')}
            className="text-left group bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden flex items-stretch hover:border-slate-300 dark:hover:border-slate-700 transition-colors cursor-pointer"
          >
            <div className="w-28 shrink-0 bg-slate-200 dark:bg-slate-800 overflow-hidden">
              <img
                src={CAMPAIGN_REEL_IMAGE_PATH}
                alt="Short-form video launch playbook"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="p-4 flex flex-col justify-center min-w-0">
              <p className="text-xs text-slate-500 dark:text-slate-400">TikTok · Reels</p>
              <p className="font-display text-sm font-semibold text-slate-900 dark:text-white mt-0.5 group-hover:text-[#1D4ED8] dark:group-hover:text-blue-400 transition-colors">
                Launch calendar & scripts
              </p>
              <p className="text-xs text-slate-600 dark:text-slate-300 mt-1 line-clamp-2">
                Plan hook timing, hashtags, and publish dates across all handles.
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('hooks')}
            className="text-left group bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden flex items-stretch hover:border-slate-300 dark:hover:border-slate-700 transition-colors cursor-pointer"
          >
            <div className="w-28 shrink-0 bg-slate-200 dark:bg-slate-800 overflow-hidden">
              <img
                src={CAMPAIGN_CAROUSEL_IMAGE_PATH}
                alt="Editorial carousel and hook template library"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="p-4 flex flex-col justify-center min-w-0">
              <p className="text-xs text-slate-500 dark:text-slate-400">Instagram · LinkedIn</p>
              <p className="font-display text-sm font-semibold text-slate-900 dark:text-white mt-0.5 group-hover:text-[#1D4ED8] dark:group-hover:text-blue-400 transition-colors">
                Viral hooks library
              </p>
              <p className="text-xs text-slate-600 dark:text-slate-300 mt-1 line-clamp-2">
                Reuse proven curiosity, proof, and contrarian opening frames.
              </p>
            </div>
          </button>
        </div>
      </section>
    </div>
  );
}
