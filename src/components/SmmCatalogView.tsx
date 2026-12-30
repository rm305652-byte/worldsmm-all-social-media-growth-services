import { useMemo, useState } from 'react';
import { Check, Search, Wallet } from 'lucide-react';
import { PLATFORM_META, SMM_SERVICES } from '../lib/catalog';
import { formatInr, formatOrderCostCents, formatTimestampDate, formatUsd, usdCentsToInr } from '../lib/format';
import {
  ALL_PLATFORMS,
  SMM_CATEGORIES,
  type OrderStatus,
  type SmmCategory,
  type SmmOrder,
  type SmmService,
  type SocialPlatform,
} from '../types';

interface SmmCatalogViewProps {
  orders: SmmOrder[];
  walletBalanceCents: number;
  onPlaceOrder: (payload: {
    service: SmmService;
    targetUrl: string;
    quantity: number;
    dripFeed: boolean;
    notes: string;
  }) => Promise<void>;
  onUpdateOrderStatus: (order: SmmOrder, nextStatus: OrderStatus, deliveredCount: number) => Promise<void>;
  onOpenUpi: () => void;
}

const ORDER_STATUS_META: Record<OrderStatus, { label: string; cls: string }> = {
  pending: { label: 'Pending', cls: 'text-amber-700 dark:text-amber-400' },
  processing: { label: 'Processing', cls: 'text-blue-700 dark:text-blue-400' },
  completed: { label: 'Completed', cls: 'text-green-700 dark:text-green-400' },
  cancelled: { label: 'Cancelled', cls: 'text-red-700 dark:text-red-400' },
};

export function SmmCatalogView({
  orders,
  walletBalanceCents,
  onPlaceOrder,
  onUpdateOrderStatus,
  onOpenUpi,
}: SmmCatalogViewProps) {
  const [subView, setSubView] = useState<'catalog' | 'orders'>('catalog');
  const [platformFilter, setPlatformFilter] = useState<'All' | SocialPlatform>('All');
  const [categoryFilter, setCategoryFilter] = useState<'All' | SmmCategory>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedServiceId, setSelectedServiceId] = useState<string>(SMM_SERVICES[0].id);

  const [targetUrl, setTargetUrl] = useState('');
  const [quantityInput, setQuantityInput] = useState('1000');
  const [dripFeed, setDripFeed] = useState(false);
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [orderStatusFilter, setOrderStatusFilter] = useState<'all' | OrderStatus>('all');

  const selectedService = useMemo(
    () => SMM_SERVICES.find((s) => s.id === selectedServiceId) ?? SMM_SERVICES[0],
    [selectedServiceId],
  );

  const filteredServices = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return SMM_SERVICES.filter((svc) => {
      if (platformFilter !== 'All' && svc.platform !== platformFilter) return false;
      if (categoryFilter !== 'All' && svc.category !== categoryFilter) return false;
      if (q && !svc.name.toLowerCase().includes(q) && !svc.platform.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [platformFilter, categoryFilter, searchQuery]);

  const filteredOrders = useMemo(() => {
    if (orderStatusFilter === 'all') return orders;
    return orders.filter((o) => o.status === orderStatusFilter);
  }, [orders, orderStatusFilter]);

  const parsedQty = useMemo(() => {
    const n = Math.floor(Number(quantityInput));
    return Number.isFinite(n) && n > 0 ? n : 0;
  }, [quantityInput]);

  const estimatedCostCents = useMemo(
    () => (parsedQty > 0 ? formatOrderCostCents(selectedService.ratePer1kCents, parsedQty) : 0),
    [selectedService, parsedQty],
  );

  const insufficientBalance = estimatedCostCents > walletBalanceCents;

  const handleSelectService = (svc: SmmService) => {
    setSelectedServiceId(svc.id);
    setError(null);
    setSuccessMsg(null);
    if (parsedQty < svc.minQty) {
      setQuantityInput(String(svc.minQty));
    }
    if (!svc.dripFeedSupported) {
      setDripFeed(false);
    }
  };

  const handleSubmitOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);

    const trimmedUrl = targetUrl.trim();
    if (trimmedUrl.length < 5) {
      setError('Enter the profile or post URL for this campaign.');
      return;
    }
    if (parsedQty < selectedService.minQty || parsedQty > selectedService.maxQty) {
      setError(
        `Quantity must be between ${selectedService.minQty.toLocaleString()} and ${selectedService.maxQty.toLocaleString()}.`,
      );
      return;
    }
    if (insufficientBalance) {
      setError('Insufficient wallet balance. Add funds via UPI to launch this order.');
      return;
    }

    setSubmitting(true);
    try {
      await onPlaceOrder({
        service: selectedService,
        targetUrl: trimmedUrl,
        quantity: parsedQty,
        dripFeed,
        notes: notes.trim(),
      });
      setTargetUrl('');
      setNotes('');
      setSuccessMsg(
        `Order queued for ${parsedQty.toLocaleString()} ${selectedService.category.toLowerCase()} on ${selectedService.platform}.`,
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to place SMM order.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top view switcher */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-1 p-1 bg-slate-200/70 dark:bg-slate-800 rounded-lg self-start">
          <button
            type="button"
            onClick={() => setSubView('catalog')}
            className={`px-4 py-1.5 text-sm font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
              subView === 'catalog'
                ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            Services Catalog ({SMM_SERVICES.length})
          </button>
          <button
            type="button"
            onClick={() => setSubView('orders')}
            className={`px-4 py-1.5 text-sm font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
              subView === 'orders'
                ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            Order History ({orders.length})
          </button>
        </div>

        <p className="text-sm text-slate-600 dark:text-slate-300 tabular-nums">
          Wallet available:{' '}
          <span className="font-mono font-semibold text-slate-900 dark:text-white">
            {formatUsd(walletBalanceCents)}
          </span>{' '}
          <span className="text-slate-400">·</span>{' '}
          <button
            type="button"
            onClick={onOpenUpi}
            className="text-[#1D4ED8] dark:text-blue-400 font-medium hover:underline cursor-pointer"
          >
            Top up via UPI
          </button>
        </p>
      </div>

      {subView === 'catalog' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          {/* Left: Filterable services table */}
          <div className="xl:col-span-8 space-y-4">
            <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-4 flex flex-col sm:flex-row gap-3">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search services or platforms..."
                  aria-label="Search SMM services"
                  className="w-full pl-9 pr-3 py-2 text-sm bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
                />
              </div>
              <select
                value={platformFilter}
                onChange={(e) => setPlatformFilter(e.target.value as 'All' | SocialPlatform)}
                aria-label="Filter by platform"
                className="px-3 py-2 text-sm bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
              >
                <option value="All">All platforms</option>
                {ALL_PLATFORMS.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value as 'All' | SmmCategory)}
                aria-label="Filter by service category"
                className="px-3 py-2 text-sm bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
              >
                <option value="All">All categories</option>
                {SMM_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-[620px]">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-500 dark:text-slate-400">
                    <th className="py-3 px-4">Service</th>
                    <th className="py-3 px-3">Platform · Type</th>
                    <th className="py-3 px-3 text-right">USD / 1K</th>
                    <th className="py-3 px-3 text-right">INR / 1K</th>
                    <th className="py-3 px-4 text-right">Select</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70 text-sm">
                  {filteredServices.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-10 text-center text-slate-500 dark:text-slate-400">
                        No services match your current filters.
                      </td>
                    </tr>
                  ) : (
                    filteredServices.map((svc) => {
                      const isSelected = svc.id === selectedService.id;
                      return (
                        <tr
                          key={svc.id}
                          onClick={() => handleSelectService(svc)}
                          className={`cursor-pointer transition-colors ${
                            isSelected
                              ? 'bg-[#1D4ED8]/6 dark:bg-blue-500/10'
                              : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                          }`}
                        >
                          <td className="py-3 px-4">
                            <p className="font-medium text-slate-900 dark:text-white">{svc.name}</p>
                            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                              {svc.startTime} · {svc.speed} · {svc.refill}
                            </p>
                          </td>
                          <td className="py-3 px-3 text-xs text-slate-600 dark:text-slate-300 whitespace-nowrap">
                            {svc.platform} · {svc.category}
                          </td>
                          <td className="py-3 px-3 text-right font-mono font-medium text-slate-900 dark:text-white tabular-nums whitespace-nowrap">
                            {formatUsd(svc.ratePer1kCents)}
                          </td>
                          <td className="py-3 px-3 text-right font-mono text-xs text-slate-600 dark:text-slate-300 tabular-nums whitespace-nowrap">
                            {formatInr(usdCentsToInr(svc.ratePer1kCents))}
                          </td>
                          <td className="py-3 px-4 text-right whitespace-nowrap">
                            {isSelected ? (
                              <span className="inline-flex items-center gap-1 text-xs font-medium text-[#1D4ED8] dark:text-blue-400">
                                <Check className="w-3.5 h-3.5" />
                                Selected
                              </span>
                            ) : (
                              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                                Choose
                              </span>
                            )}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Right: Order composer */}
          <form
            onSubmit={(e) => void handleSubmitOrder(e)}
            className="xl:col-span-4 bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-5 xl:sticky xl:top-24"
          >
            <div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {selectedService.platform} · {selectedService.category}
              </p>
              <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white mt-0.5 leading-snug">
                {selectedService.name}
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-300 mt-1.5 leading-relaxed">
                {selectedService.description}
              </p>
            </div>

            <div>
              <label
                htmlFor="order-target-url"
                className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5"
              >
                Target link or handle URL
              </label>
              <input
                id="order-target-url"
                type="text"
                value={targetUrl}
                onChange={(e) => setTargetUrl(e.target.value)}
                placeholder={PLATFORM_META[selectedService.platform].urlPlaceholder}
                required
                className="w-full px-3.5 py-2 text-sm bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label
                  htmlFor="order-qty"
                  className="text-sm font-medium text-slate-700 dark:text-slate-200"
                >
                  Quantity
                </label>
                <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                  {selectedService.minQty.toLocaleString()} – {selectedService.maxQty.toLocaleString()}
                </span>
              </div>
              <input
                id="order-qty"
                type="number"
                min={selectedService.minQty}
                max={selectedService.maxQty}
                value={quantityInput}
                onChange={(e) => setQuantityInput(e.target.value)}
                required
                className="w-full px-3.5 py-2 text-sm font-mono tabular-nums bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
              />
              <div className="flex gap-2 mt-2">
                {[500, 1000, 5000, 10000].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    disabled={preset < selectedService.minQty}
                    onClick={() => setQuantityInput(String(preset))}
                    className="flex-1 py-1 text-xs font-mono tabular-nums border border-slate-200 dark:border-slate-700 rounded-md text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 cursor-pointer"
                  >
                    {preset.toLocaleString()}
                  </button>
                ))}
              </div>
            </div>

            {selectedService.dripFeedSupported && (
              <label className="flex items-center gap-2.5 text-sm text-slate-700 dark:text-slate-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={dripFeed}
                  onChange={(e) => setDripFeed(e.target.checked)}
                  className="rounded border-slate-300 text-[#1D4ED8] focus:ring-[#1D4ED8]"
                />
                <span>Enable drip-feed gradual delivery</span>
              </label>
            )}

            <div>
              <label
                htmlFor="order-notes"
                className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5"
              >
                Campaign notes (optional)
              </label>
              <input
                id="order-notes"
                type="text"
                maxLength={400}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Launch week batch #1"
                className="w-full px-3.5 py-2 text-sm bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
              />
            </div>

            <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-1.5 text-sm">
              <div className="flex justify-between">
                <span className="text-slate-600 dark:text-slate-400">Total charge (USD)</span>
                <span className="font-mono font-semibold text-slate-900 dark:text-white tabular-nums">
                  {formatUsd(estimatedCostCents)}
                </span>
              </div>
              <div className="flex justify-between text-xs">
                <span className="text-slate-500 dark:text-slate-400">Equivalent in INR</span>
                <span className="font-mono text-slate-600 dark:text-slate-300 tabular-nums">
                  {formatInr(usdCentsToInr(estimatedCostCents))}
                </span>
              </div>
            </div>

            {error && (
              <p className="text-sm text-red-600 dark:text-red-400" role="alert">
                {error}
              </p>
            )}
            {successMsg && (
              <p className="text-sm text-green-700 dark:text-green-400" role="status">
                {successMsg}
              </p>
            )}

            {insufficientBalance ? (
              <button
                type="button"
                onClick={onOpenUpi}
                className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 text-sm font-medium text-white bg-slate-900 dark:bg-white dark:text-slate-900 hover:opacity-90 rounded-lg transition-opacity cursor-pointer"
              >
                <Wallet className="w-4 h-4" />
                Add funds via UPI
              </button>
            ) : (
              <button
                type="submit"
                disabled={submitting}
                className="w-full py-2.5 px-4 text-sm font-medium text-white bg-[#1D4ED8] hover:bg-[#1E40AF] disabled:opacity-60 rounded-lg transition-colors cursor-pointer"
              >
                {submitting ? 'Placing order...' : 'Place order'}
              </button>
            )}
          </form>
        </div>
      )}

      {subView === 'orders' && (
        <div className="space-y-4">
          <div className="flex items-center gap-1 p-1 bg-slate-200/70 dark:bg-slate-800 rounded-lg self-start overflow-x-auto max-w-full">
            {(['all', 'pending', 'processing', 'completed', 'cancelled'] as const).map((status) => (
              <button
                key={status}
                type="button"
                onClick={() => setOrderStatusFilter(status)}
                className={`px-3 py-1.5 text-xs font-medium capitalize rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  orderStatusFilter === status
                    ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {status}
              </button>
            ))}
          </div>

          <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[780px]">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-500 dark:text-slate-400">
                  <th className="py-3 px-5">Order & Service</th>
                  <th className="py-3 px-4">Target</th>
                  <th className="py-3 px-4 text-right">Progress</th>
                  <th className="py-3 px-4 text-right">Total</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70 text-sm">
                {filteredOrders.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-12 text-center text-slate-500 dark:text-slate-400">
                      No orders in this status yet. Place your first campaign from the catalog.
                    </td>
                  </tr>
                ) : (
                  filteredOrders.map((order) => {
                    const meta = ORDER_STATUS_META[order.status];
                    const pct = Math.min(
                      100,
                      Math.round((order.deliveredCount / Math.max(1, order.quantity)) * 100),
                    );
                    const locked = order.status === 'completed' || order.status === 'cancelled';

                    return (
                      <tr key={order.id} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40">
                        <td className="py-3.5 px-5">
                          <p className="font-medium text-slate-900 dark:text-white">{order.serviceName}</p>
                          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                            {order.platform} · {formatTimestampDate(order.createdAt)}
                            {order.dripFeed ? ' · Drip-feed' : ''}
                          </p>
                        </td>
                        <td className="py-3.5 px-4 text-xs text-slate-600 dark:text-slate-300 max-w-[180px] truncate">
                          {order.targetUrl}
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          <p className="font-mono text-xs text-slate-900 dark:text-white tabular-nums">
                            {order.deliveredCount.toLocaleString()} / {order.quantity.toLocaleString()}
                          </p>
                          <div className="w-24 ml-auto h-1.5 bg-slate-200 dark:bg-slate-700 rounded-full mt-1 overflow-hidden">
                            <div
                              className="h-full bg-[#1D4ED8] rounded-full"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono font-medium text-slate-900 dark:text-white tabular-nums whitespace-nowrap">
                          {formatUsd(order.totalCostCents)}
                        </td>
                        <td className={`py-3.5 px-4 text-xs font-medium whitespace-nowrap ${meta.cls}`}>
                          {meta.label}
                        </td>
                        <td className="py-3.5 px-5 text-right whitespace-nowrap">
                          {!locked ? (
                            <div className="inline-flex items-center gap-3 text-xs font-medium">
                              {order.status === 'pending' && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    void onUpdateOrderStatus(
                                      order,
                                      'processing',
                                      Math.round(order.quantity * 0.45),
                                    )
                                  }
                                  className="text-[#1D4ED8] dark:text-blue-400 hover:underline cursor-pointer"
                                >
                                  Start
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() =>
                                  void onUpdateOrderStatus(order, 'completed', order.quantity)
                                }
                                className="text-[#16A34A] dark:text-green-400 hover:underline cursor-pointer"
                              >
                                Complete
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  void onUpdateOrderStatus(order, 'cancelled', order.deliveredCount)
                                }
                                className="text-red-600 dark:text-red-400 hover:underline cursor-pointer"
                              >
                                Cancel
                              </button>
                            </div>
                          ) : (
                            <span className="text-xs text-slate-400">Locked</span>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
