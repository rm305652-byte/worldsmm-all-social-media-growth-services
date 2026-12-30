import { useEffect, useMemo, useState } from 'react';
import QRCode from 'qrcode';
import {
  CheckCircle2,
  Copy,
  ExternalLink,
  IndianRupee,
  QrCode,
  Smartphone,
  X,
} from 'lucide-react';
import { UPI_PRESET_AMOUNTS_INR } from '../lib/catalog';
import {
  buildUpiUri,
  formatInr,
  formatUsd,
  generateDocId,
  inrToUsdCents,
} from '../lib/format';
import { USD_TO_INR_RATE, type UpiApp } from '../types';

interface UpiPaymentModalProps {
  open: boolean;
  onClose: () => void;
  merchantUpiId: string;
  onMerchantUpiIdChange: (vpa: string) => void;
  currentBalanceCents: number;
  onConfirmPayment: (payload: {
    amountInr: number;
    creditedUsdCents: number;
    merchantUpiId: string;
    payerUpiId: string;
    upiApp: UpiApp;
    utrNumber: string;
    paymentRefId: string;
  }) => Promise<void>;
}

const UPI_APPS: { id: UpiApp; label: string; hint: string }[] = [
  { id: 'QR', label: 'Scan QR', hint: 'Any UPI app' },
  { id: 'GPay', label: 'GPay', hint: 'Google Pay' },
  { id: 'PhonePe', label: 'PhonePe', hint: 'PhonePe app' },
  { id: 'Paytm', label: 'Paytm', hint: 'Paytm UPI' },
  { id: 'BHIM', label: 'BHIM', hint: 'BHIM NPCI' },
];

export function UpiPaymentModal({
  open,
  onClose,
  merchantUpiId,
  onMerchantUpiIdChange,
  currentBalanceCents,
  onConfirmPayment,
}: UpiPaymentModalProps) {
  const [step, setStep] = useState<'amount' | 'pay' | 'done'>('amount');
  const [amountInput, setAmountInput] = useState<string>('1000');
  const [selectedApp, setSelectedApp] = useState<UpiApp>('QR');
  const [payerUpiId, setPayerUpiId] = useState('');
  const [utrNumber, setUtrNumber] = useState('');
  const [editingMerchant, setEditingMerchant] = useState(false);
  const [merchantDraft, setMerchantDraft] = useState(merchantUpiId);
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [paymentRefId, setPaymentRefId] = useState<string>('');
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setStep('amount');
      setError(null);
      setUtrNumber('');
      setMerchantDraft(merchantUpiId);
      setEditingMerchant(false);
      setPaymentRefId(generateDocId('upi'));
    }
  }, [open, merchantUpiId]);

  const parsedAmountInr = useMemo(() => {
    const n = Number(amountInput);
    if (!Number.isFinite(n)) return 0;
    return Math.round(n * 100) / 100;
  }, [amountInput]);

  const creditedUsdCents = useMemo(
    () => (parsedAmountInr >= 10 ? inrToUsdCents(parsedAmountInr) : 0),
    [parsedAmountInr],
  );

  const upiUri = useMemo(() => {
    if (parsedAmountInr < 10 || !merchantUpiId.includes('@')) return '';
    return buildUpiUri({
      payeeVpa: merchantUpiId,
      payeeName: 'GrowthHub SMM',
      amountInr: parsedAmountInr,
      transactionNote: `GrowthHub Wallet Top-up`,
      transactionRef: paymentRefId || 'GHTOPUP',
    });
  }, [merchantUpiId, parsedAmountInr, paymentRefId]);

  useEffect(() => {
    let active = true;
    if (!open || step !== 'pay' || !upiUri) {
      return;
    }
    QRCode.toDataURL(upiUri, {
      width: 240,
      margin: 2,
      color: { dark: '#0F172A', light: '#FFFFFF' },
    })
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch(() => {
        if (active) setQrDataUrl('');
      });
    return () => {
      active = false;
    };
  }, [open, step, upiUri]);

  if (!open) return null;

  const handleCopy = async (label: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedField(label);
      window.setTimeout(() => setCopiedField(null), 1600);
    } catch {
      setCopiedField(null);
    }
  };

  const handleProceedToPay = () => {
    setError(null);
    if (parsedAmountInr < 10 || parsedAmountInr > 500000) {
      setError('Enter an amount between ₹10 and ₹5,00,000.');
      return;
    }
    if (!merchantUpiId.trim() || !merchantUpiId.includes('@')) {
      setError('Set a valid merchant UPI ID (for example: name@okicici).');
      setEditingMerchant(true);
      return;
    }
    setStep('pay');
  };

  const handleSaveMerchant = () => {
    const clean = merchantDraft.trim();
    if (!clean || clean.length < 5 || !clean.includes('@')) {
      setError('Merchant UPI ID must include @ (for example: business@okaxis).');
      return;
    }
    setError(null);
    onMerchantUpiIdChange(clean);
    setEditingMerchant(false);
  };

  const handleConfirm = async () => {
    setError(null);
    const cleanedUtr = utrNumber.replace(/\s+/g, '');
    if (cleanedUtr.length < 6 || cleanedUtr.length > 32) {
      setError('Enter the 12-digit UTR / transaction reference ID from your UPI app.');
      return;
    }
    if (payerUpiId.trim() && !payerUpiId.includes('@')) {
      setError('Payer UPI ID should contain @ (or leave blank when paying by QR).');
      return;
    }

    setSubmitting(true);
    try {
      await onConfirmPayment({
        amountInr: parsedAmountInr,
        creditedUsdCents,
        merchantUpiId: merchantUpiId.trim(),
        payerUpiId: payerUpiId.trim(),
        upiApp: selectedApp,
        utrNumber: cleanedUtr,
        paymentRefId,
      });
      setStep('done');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to record UPI deposit.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-[2px] p-4"
      role="dialog"
      aria-modal="true"
      aria-label="UPI Payment Gateway"
    >
      <div className="w-full max-w-lg bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden max-h-[92vh] flex flex-col">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
              UPI Payment Gateway
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
              Current balance {formatUsd(currentBalanceCents)} · Rate 1 USD = ₹{USD_TO_INR_RATE}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close UPI gateway"
            className="p-2 rounded-lg text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto flex-1 space-y-5">
          {step === 'amount' && (
            <>
              <div>
                <label
                  htmlFor="upi-amount-input"
                  className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-2"
                >
                  Deposit amount (INR)
                </label>
                <div className="relative">
                  <IndianRupee className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    id="upi-amount-input"
                    type="number"
                    min={10}
                    max={500000}
                    step={10}
                    value={amountInput}
                    onChange={(e) => setAmountInput(e.target.value)}
                    className="w-full pl-9 pr-4 py-2.5 text-base font-mono font-medium tabular-nums bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
                  />
                </div>
                <div className="flex flex-wrap gap-2 mt-3">
                  {UPI_PRESET_AMOUNTS_INR.map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setAmountInput(String(preset))}
                      className={`px-3 py-1.5 text-xs font-mono font-medium rounded-md border transition-colors tabular-nums cursor-pointer ${
                        parsedAmountInr === preset
                          ? 'bg-[#1D4ED8] text-white border-[#1D4ED8]'
                          : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-slate-400'
                      }`}
                    >
                      {formatInr(preset)}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-between py-3 px-4 rounded-lg bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800">
                <span className="text-sm text-slate-600 dark:text-slate-300">
                  Wallet credit equivalent
                </span>
                <span className="font-mono text-base font-semibold text-slate-900 dark:text-white tabular-nums">
                  {formatUsd(creditedUsdCents)}
                </span>
              </div>

              <div>
                <p className="text-sm font-medium text-slate-700 dark:text-slate-200 mb-2">
                  Choose UPI method
                </p>
                <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
                  {UPI_APPS.map((app) => (
                    <button
                      key={app.id}
                      type="button"
                      onClick={() => setSelectedApp(app.id)}
                      className={`px-2 py-2.5 text-center rounded-lg border transition-colors cursor-pointer ${
                        selectedApp === app.id
                          ? 'border-[#1D4ED8] bg-[#1D4ED8]/8 text-[#1D4ED8] dark:text-blue-400'
                          : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                      }`}
                    >
                      <p className="text-xs font-semibold whitespace-nowrap">{app.label}</p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                        {app.hint}
                      </p>
                    </button>
                  ))}
                </div>
              </div>

              <div className="pt-2 border-t border-slate-200 dark:border-slate-800">
                <div className="flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Receiving merchant UPI ID
                    </p>
                    {!editingMerchant ? (
                      <p className="text-sm font-mono text-slate-900 dark:text-white truncate">
                        {merchantUpiId}
                      </p>
                    ) : (
                      <div className="flex items-center gap-2 mt-1">
                        <input
                          type="text"
                          value={merchantDraft}
                          onChange={(e) => setMerchantDraft(e.target.value)}
                          placeholder="yourbusiness@okicici"
                          className="px-2.5 py-1.5 text-sm font-mono bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-md text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
                        />
                        <button
                          type="button"
                          onClick={handleSaveMerchant}
                          className="px-3 py-1.5 text-xs font-medium bg-slate-900 dark:bg-white text-white dark:text-slate-900 rounded-md whitespace-nowrap cursor-pointer"
                        >
                          Save
                        </button>
                      </div>
                    )}
                  </div>
                  {!editingMerchant && (
                    <button
                      type="button"
                      onClick={() => {
                        setMerchantDraft(merchantUpiId);
                        setEditingMerchant(true);
                      }}
                      className="text-xs font-medium text-[#1D4ED8] dark:text-blue-400 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      Change VPA
                    </button>
                  )}
                </div>
              </div>

              {error && (
                <p className="text-sm text-red-600 dark:text-red-400" role="alert">
                  {error}
                </p>
              )}

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleProceedToPay}
                  className="inline-flex items-center gap-2 px-5 py-2 text-sm font-medium text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-lg transition-colors cursor-pointer"
                >
                  <QrCode className="w-4 h-4" />
                  Generate UPI QR
                </button>
              </div>
            </>
          )}

          {step === 'pay' && (
            <>
              <div className="flex flex-col sm:flex-row gap-5 items-center bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
                <div className="w-44 h-44 bg-white rounded-lg border border-slate-200 flex items-center justify-center shrink-0 overflow-hidden">
                  {qrDataUrl ? (
                    <img
                      src={qrDataUrl}
                      alt={`UPI QR code for ${formatInr(parsedAmountInr)}`}
                      className="w-40 h-40"
                    />
                  ) : (
                    <QrCode className="w-10 h-10 text-slate-400" />
                  )}
                </div>

                <div className="flex-1 min-w-0 space-y-2.5 text-center sm:text-left">
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Scan with {selectedApp === 'QR' ? 'any UPI app' : selectedApp} to pay
                  </p>
                  <p className="font-mono text-2xl font-bold text-slate-900 dark:text-white tabular-nums">
                    {formatInr(parsedAmountInr)}
                  </p>
                  <p className="text-xs text-slate-600 dark:text-slate-300 tabular-nums">
                    Credits {formatUsd(creditedUsdCents)} to your GrowthHub wallet
                  </p>

                  <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => void handleCopy('vpa', merchantUpiId)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors cursor-pointer"
                    >
                      <Copy className="w-3.5 h-3.5" />
                      {copiedField === 'vpa' ? 'Copied VPA' : 'Copy UPI ID'}
                    </button>
                    <a
                      href={upiUri}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-slate-900 dark:bg-white dark:text-slate-900 rounded-md hover:opacity-90 transition-opacity"
                    >
                      <Smartphone className="w-3.5 h-3.5" />
                      Open UPI App
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                </div>
              </div>

              <div className="space-y-3">
                <div>
                  <label
                    htmlFor="payer-upi-input"
                    className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5"
                  >
                    Your UPI ID (optional)
                  </label>
                  <input
                    id="payer-upi-input"
                    type="text"
                    value={payerUpiId}
                    onChange={(e) => setPayerUpiId(e.target.value)}
                    placeholder="yourname@okaxis"
                    className="w-full px-3.5 py-2 text-sm font-mono bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label
                      htmlFor="utr-input"
                      className="block text-sm font-medium text-slate-700 dark:text-slate-200"
                    >
                      12-digit UTR / Reference Number
                    </label>
                    <button
                      type="button"
                      onClick={() =>
                        setUtrNumber(String(Math.floor(400000000000 + Math.random() * 599999999999)))
                      }
                      className="text-xs font-medium text-[#1D4ED8] dark:text-blue-400 hover:underline cursor-pointer"
                    >
                      Use test UTR
                    </button>
                  </div>
                  <input
                    id="utr-input"
                    type="text"
                    value={utrNumber}
                    onChange={(e) => setUtrNumber(e.target.value)}
                    placeholder="e.g. 436518902314"
                    maxLength={32}
                    className="w-full px-3.5 py-2 text-sm font-mono tabular-nums bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
                  />
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5 leading-relaxed">
                    Manual UTR settlement mode is active: enter the bank reference ID from your UPI
                    app receipt to record and credit the deposit. Automated bank webhook clearing
                    requires a Razorpay or Cashfree merchant key on the backend.
                  </p>
                </div>
              </div>

              {error && (
                <p className="text-sm text-red-600 dark:text-red-400" role="alert">
                  {error}
                </p>
              )}

              <div className="flex items-center justify-between pt-2">
                <button
                  type="button"
                  onClick={() => setStep('amount')}
                  className="px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
                >
                  Back
                </button>
                <button
                  type="button"
                  onClick={() => void handleConfirm()}
                  disabled={submitting}
                  className="px-5 py-2 text-sm font-medium text-white bg-[#1D4ED8] hover:bg-[#1E40AF] disabled:opacity-60 rounded-lg transition-colors cursor-pointer"
                >
                  {submitting ? 'Confirming deposit...' : 'Confirm UPI deposit'}
                </button>
              </div>
            </>
          )}

          {step === 'done' && (
            <div className="py-4 text-center space-y-4">
              <div className="w-12 h-12 rounded-full bg-green-50 dark:bg-green-950/50 text-[#16A34A] dark:text-green-400 flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-7 h-7" />
              </div>
              <div>
                <h3 className="font-display text-xl font-semibold text-slate-900 dark:text-white">
                  Deposit credited to wallet
                </h3>
                <p className="text-sm text-slate-600 dark:text-slate-300 mt-1 tabular-nums">
                  {formatInr(parsedAmountInr)} received · {formatUsd(creditedUsdCents)} added
                </p>
              </div>

              <div className="text-left bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 rounded-lg p-4 space-y-2 text-sm">
                <div className="flex justify-between gap-4">
                  <span className="text-slate-500 dark:text-slate-400">Reference ID</span>
                  <span className="font-mono text-slate-900 dark:text-white truncate">
                    {paymentRefId}
                  </span>
                </div>
                <div className="flex justify-between gap-4">
                  <span className="text-slate-500 dark:text-slate-400">UTR Number</span>
                  <span className="font-mono text-slate-900 dark:text-white tabular-nums">
                    {utrNumber.replace(/\s+/g, '')}
                  </span>
                </div>
                <div className="flex justify-between gap-4">
                  <span className="text-slate-500 dark:text-slate-400">Method</span>
                  <span className="text-slate-900 dark:text-white">{selectedApp}</span>
                </div>
                <div className="flex justify-between gap-4">
                  <span className="text-slate-500 dark:text-slate-400">Merchant VPA</span>
                  <span className="font-mono text-slate-900 dark:text-white truncate">
                    {merchantUpiId}
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={onClose}
                className="px-6 py-2.5 text-sm font-medium text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-lg transition-colors cursor-pointer"
              >
                Done
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
