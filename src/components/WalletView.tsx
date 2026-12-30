import { useState } from 'react';
import { QrCode, Smartphone } from 'lucide-react';
import { formatInr, formatTimestampDate, formatUsd, usdCentsToInr } from '../lib/format';
import { USD_TO_INR_RATE, type UpiPayment, type WalletTransaction } from '../types';

interface WalletViewProps {
  walletBalanceCents: number;
  merchantUpiId: string;
  onMerchantUpiIdChange: (vpa: string) => void;
  upiPayments: UpiPayment[];
  transactions: WalletTransaction[];
  onOpenUpi: () => void;
}

const UPI_STATUS_META: Record<UpiPayment['status'], { label: string; cls: string }> = {
  initiated: { label: 'Initiated', cls: 'text-slate-600 dark:text-slate-400' },
  verifying: { label: 'Verifying', cls: 'text-amber-700 dark:text-amber-400' },
  completed: { label: 'Completed', cls: 'text-green-700 dark:text-green-400' },
  failed: { label: 'Failed', cls: 'text-red-700 dark:text-red-400' },
};

export function WalletView({
  walletBalanceCents,
  merchantUpiId,
  onMerchantUpiIdChange,
  upiPayments,
  transactions,
  onOpenUpi,
}: WalletViewProps) {
  const [editingVpa, setEditingVpa] = useState(false);
  const [vpaDraft, setVpaDraft] = useState(merchantUpiId);
  const [vpaError, setVpaError] = useState<string | null>(null);

  const totalDepositedInr = upiPayments
    .filter((p) => p.status === 'completed')
    .reduce((sum, p) => sum + p.amountInr, 0);

  const handleSaveVpa = () => {
    const clean = vpaDraft.trim();
    if (clean.length < 5 || !clean.includes('@')) {
      setVpaError('Enter a valid UPI ID containing @ (e.g. brand@okicici).');
      return;
    }
    setVpaError(null);
    onMerchantUpiIdChange(clean);
    setEditingVpa(false);
  };

  return (
    <div className="space-y-8">
      {/* Top Wallet Summary */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-7 bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-6 sm:p-8 flex flex-col justify-between">
          <div>
            <p className="text-sm font-medium text-slate-500 dark:text-slate-400">
              Available wallet balance
            </p>
            <p className="font-mono text-3xl sm:text-4xl font-bold text-slate-900 dark:text-white mt-2 tabular-nums">
              {formatUsd(walletBalanceCents)}
            </p>
            <p className="text-sm text-slate-600 dark:text-slate-300 mt-1 tabular-nums">
              ≈ {formatInr(usdCentsToInr(walletBalanceCents))} INR at 1 USD = ₹{USD_TO_INR_RATE} ·
              Total UPI deposits {formatInr(totalDepositedInr)}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 mt-6 pt-6 border-t border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={onOpenUpi}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-lg transition-colors whitespace-nowrap cursor-pointer"
            >
              <QrCode className="w-4 h-4" />
              Add funds via UPI
            </button>
            <button
              type="button"
              onClick={onOpenUpi}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-slate-700 dark:text-slate-200 border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
            >
              <Smartphone className="w-4 h-4" />
              GPay / PhonePe / Paytm
            </button>
          </div>
        </div>

        <div className="lg:col-span-5 bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-6 sm:p-8 flex flex-col justify-between">
          <div>
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              Merchant UPI configuration
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
              This receiving VPA is encoded into every generated QR code and upi://pay deep link in
              the gateway modal.
            </p>

            <div className="mt-5">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
                Active receiving UPI ID
              </p>
              {!editingVpa ? (
                <div className="flex items-center justify-between gap-3 py-2.5 px-3.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg">
                  <span className="font-mono text-sm text-slate-900 dark:text-white truncate">
                    {merchantUpiId}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setVpaDraft(merchantUpiId);
                      setEditingVpa(true);
                    }}
                    className="text-xs font-medium text-[#1D4ED8] dark:text-blue-400 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Edit
                  </button>
                </div>
              ) : (
                <div className="space-y-2">
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={vpaDraft}
                      onChange={(e) => setVpaDraft(e.target.value)}
                      placeholder="yourbrand@okaxis"
                      className="flex-1 px-3 py-2 text-sm font-mono bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
                    />
                    <button
                      type="button"
                      onClick={handleSaveVpa}
                      className="px-4 py-2 text-xs font-medium text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-lg cursor-pointer"
                    >
                      Save
                    </button>
                  </div>
                  {vpaError && <p className="text-xs text-red-600 dark:text-red-400">{vpaError}</p>}
                </div>
              )}
            </div>
          </div>

          <p className="text-xs text-slate-500 dark:text-slate-400 mt-5 leading-relaxed">
            Supported apps: Google Pay, PhonePe, Paytm, BHIM, Amazon Pay, and any NPCI UPI scanner.
          </p>
        </div>
      </section>

      {/* UPI Deposits History */}
      <section className="space-y-3">
        <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
          UPI gateway deposits
        </h2>
        <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[680px]">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-500 dark:text-slate-400">
                <th className="py-3 px-5">UTR Reference</th>
                <th className="py-3 px-4">Method · VPA</th>
                <th className="py-3 px-4">Date</th>
                <th className="py-3 px-4 text-right">Paid (INR)</th>
                <th className="py-3 px-4 text-right">Credited (USD)</th>
                <th className="py-3 px-5 text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70 text-sm">
              {upiPayments.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-slate-500 dark:text-slate-400">
                    No UPI deposits yet. Click &ldquo;Add funds via UPI&rdquo; to generate a QR code
                    and top up your wallet.
                  </td>
                </tr>
              ) : (
                upiPayments.map((payment) => {
                  const meta = UPI_STATUS_META[payment.status];
                  return (
                    <tr key={payment.id} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40">
                      <td className="py-3 px-5 font-mono text-xs text-slate-900 dark:text-white tabular-nums">
                        {payment.utrNumber}
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-600 dark:text-slate-300">
                        {payment.upiApp} ·{' '}
                        <span className="font-mono">{payment.payerUpiId || payment.merchantUpiId}</span>
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap">
                        {formatTimestampDate(payment.createdAt)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-medium text-slate-900 dark:text-white tabular-nums">
                        {formatInr(payment.amountInr)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-green-700 dark:text-green-400 tabular-nums">
                        +{formatUsd(payment.creditedUsdCents)}
                      </td>
                      <td className={`py-3 px-5 text-right text-xs font-medium ${meta.cls}`}>
                        {meta.label}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Immutable Wallet Ledger */}
      <section className="space-y-3">
        <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
          Wallet ledger
        </h2>
        <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[600px]">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-500 dark:text-slate-400">
                <th className="py-3 px-5">Description</th>
                <th className="py-3 px-4">Type</th>
                <th className="py-3 px-4">Date</th>
                <th className="py-3 px-5 text-right">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70 text-sm">
              {transactions.length === 0 ? (
                <tr>
                  <td colSpan={4} className="py-10 text-center text-slate-500 dark:text-slate-400">
                    No ledger entries recorded yet.
                  </td>
                </tr>
              ) : (
                transactions.map((tx) => (
                  <tr key={tx.id} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40">
                    <td className="py-3 px-5 text-slate-900 dark:text-white">{tx.description}</td>
                    <td className="py-3 px-4 text-xs capitalize text-slate-600 dark:text-slate-300">
                      {tx.type}
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap">
                      {formatTimestampDate(tx.createdAt)}
                    </td>
                    <td
                      className={`py-3 px-5 text-right font-mono font-medium tabular-nums whitespace-nowrap ${
                        tx.amountCents > 0
                          ? 'text-green-700 dark:text-green-400'
                          : 'text-slate-900 dark:text-white'
                      }`}
                    >
                      {tx.amountCents > 0 ? '+' : ''}
                      {formatUsd(tx.amountCents)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
