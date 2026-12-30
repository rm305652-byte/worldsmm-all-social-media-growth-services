import { useState } from 'react';
import { ArrowRight, Check, QrCode, ShieldCheck, Smartphone } from 'lucide-react';
import {
  CAMPAIGN_CAROUSEL_IMAGE_PATH,
  CAMPAIGN_REEL_IMAGE_PATH,
  DEFAULT_MERCHANT_UPI_ID,
  HERO_IMAGE_PATH,
  SMM_SERVICES,
} from '../lib/catalog';
import { formatInr, formatUsd, usdCentsToInr } from '../lib/format';
import { ALL_PLATFORMS, type SocialPlatform } from '../types';

interface LandingViewProps {
  onSignIn: () => Promise<void>;
  signingIn: boolean;
  authError: string | null;
}

export function LandingView({ onSignIn, signingIn, authError }: LandingViewProps) {
  const [selectedPlatform, setSelectedPlatform] = useState<'All' | SocialPlatform>('All');

  const previewServices =
    selectedPlatform === 'All'
      ? SMM_SERVICES.slice(0, 8)
      : SMM_SERVICES.filter((s) => s.platform === selectedPlatform);

  return (
    <div className="min-h-screen bg-[#F8F9FB] text-[#111827] dark:bg-[#0B0F17] dark:text-slate-100">
      {/* Zone-locked 3-part Top Bar Contract */}
      <header className="sticky top-0 z-30 bg-[#F8F9FB]/95 dark:bg-[#0B0F17]/95 backdrop-blur border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between gap-8">
          <a
            href="#top"
            className="font-display text-lg font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0"
          >
            GrowthHub
          </a>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600 dark:text-slate-300">
            <a
              href="#platforms"
              className="hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Platforms
            </a>
            <a
              href="#services"
              className="hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Services
            </a>
            <a
              href="#campaigns"
              className="hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Campaigns
            </a>
            <a
              href="#payments"
              className="hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Payments
            </a>
          </nav>

          <button
            type="button"
            onClick={() => void onSignIn()}
            disabled={signingIn}
            className="px-4 py-2 text-sm font-medium text-white bg-[#1D4ED8] hover:bg-[#1E40AF] disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {signingIn ? 'Signing in...' : 'Sign in'}
          </button>
        </div>
      </header>

      <main id="top">
        {/* Hero Split — items-stretch for balanced 2-column height */}
        <section className="max-w-7xl mx-auto px-6 pt-12 pb-16 lg:pt-16 lg:pb-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center">
              <p className="text-sm font-medium text-[#1D4ED8] dark:text-blue-400 mb-4">
                Multi-platform social media growth workspace
              </p>
              <h1 className="font-display text-4xl sm:text-5xl font-bold tracking-tight text-slate-900 dark:text-white leading-[1.08] mb-5">
                Run every social channel from one growth desk.
              </h1>
              <p className="text-base text-slate-600 dark:text-slate-300 leading-relaxed max-w-xl mb-8">
                Plan viral posts, manage tracked accounts across ten platforms, place paced SMM
                campaigns, and fund your wallet instantly through the built-in UPI payment gateway
                using GPay, PhonePe, Paytm, BHIM, or QR.
              </p>

              <div className="flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={() => void onSignIn()}
                  disabled={signingIn}
                  className="inline-flex items-center gap-2 px-6 py-3 text-sm font-medium text-white bg-[#1D4ED8] hover:bg-[#1E40AF] disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span>{signingIn ? 'Connecting Google...' : 'Continue with Google'}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <a
                  href="#services"
                  className="px-5 py-3 text-sm font-medium text-slate-700 dark:text-slate-200 border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap shrink-0"
                >
                  Browse services
                </a>
              </div>

              {authError && (
                <p className="mt-4 text-sm text-red-600 dark:text-red-400" role="alert">
                  {authError}
                </p>
              )}
            </div>

            <div className="lg:col-span-6">
              <div className="relative h-full min-h-[340px] lg:min-h-[440px] rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-200 dark:bg-slate-800">
                <img
                  src={HERO_IMAGE_PATH}
                  alt="Modern sunlit creative studio desk for social media production"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent" />
                <div className="absolute bottom-0 left-0 right-0 p-6 text-white">
                  <p className="text-xs text-white/80 mb-1">
                    Instagram · TikTok · YouTube · X · LinkedIn · Telegram
                  </p>
                  <p className="font-display text-lg font-semibold leading-snug">
                    Campaign pacing, content calendar, and UPI wallet ledger synced to your account.
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Full-width 4-column summary strip below hero */}
          <div className="mt-14 pt-8 border-t border-slate-200 dark:border-slate-800 grid grid-cols-2 lg:grid-cols-4 gap-8">
            <div>
              <p className="font-mono text-2xl sm:text-3xl font-semibold text-slate-900 dark:text-white tabular-nums">
                10
              </p>
              <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
                Major social & audio platforms
              </p>
            </div>
            <div>
              <p className="font-mono text-2xl sm:text-3xl font-semibold text-slate-900 dark:text-white tabular-nums">
                {SMM_SERVICES.length}
              </p>
              <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
                Catalog services with INR & USD rates
              </p>
            </div>
            <div>
              <p className="font-mono text-2xl sm:text-3xl font-semibold text-slate-900 dark:text-white tabular-nums">
                UPI QR
              </p>
              <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
                GPay, PhonePe, Paytm & BHIM ready
              </p>
            </div>
            <div>
              <p className="font-mono text-2xl sm:text-3xl font-semibold text-slate-900 dark:text-white tabular-nums">
                0–15 min
              </p>
              <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
                Typical campaign start window
              </p>
            </div>
          </div>
        </section>

        {/* Platforms Directory */}
        <section
          id="platforms"
          className="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F1522] py-16"
        >
          <div className="max-w-7xl mx-auto px-6">
            <div className="max-w-2xl mb-10">
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white mb-3">
                All social media channels under one roof
              </h2>
              <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300">
                Track follower milestones, engagement rate, monthly reach, and scheduled launches
                across short-form video, editorial networks, broadcast channels, and audio.
              </p>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-5 gap-x-6 gap-y-5 border-t border-slate-200 dark:border-slate-800 pt-8">
              {ALL_PLATFORMS.map((platform, idx) => (
                <button
                  key={platform}
                  type="button"
                  onClick={() => {
                    setSelectedPlatform(platform);
                    document.getElementById('services')?.scrollIntoView({ behavior: 'smooth' });
                  }}
                  className="text-left group py-2 cursor-pointer"
                >
                  <p className="font-mono text-xs text-slate-400 dark:text-slate-500 tabular-nums mb-1">
                    {String(idx + 1).padStart(2, '0')}
                  </p>
                  <p className="font-display text-base font-semibold text-slate-900 dark:text-white group-hover:text-[#1D4ED8] dark:group-hover:text-blue-400 transition-colors">
                    {platform}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                    {SMM_SERVICES.filter((s) => s.platform === platform).length} catalog services
                  </p>
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* Services Preview Table */}
        <section id="services" className="max-w-7xl mx-auto px-6 py-20">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-8">
            <div className="max-w-xl">
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white mb-2">
                Transparent SMM services catalog
              </h2>
              <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300">
                Every rate is displayed side-by-side in USD and INR per 1,000 units with clear
                minimums, daily pacing, and refill terms.
              </p>
            </div>

            <div className="flex items-center gap-1 p-1 bg-slate-200/70 dark:bg-slate-800 rounded-lg overflow-x-auto max-w-full">
              {(['All', 'Instagram', 'TikTok', 'YouTube', 'X', 'LinkedIn', 'Telegram'] as const).map(
                (tab) => (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setSelectedPlatform(tab)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      selectedPlatform === tab
                        ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-white shadow-sm'
                        : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    {tab}
                  </button>
                ),
              )}
            </div>
          </div>

          <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[680px]">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-500 dark:text-slate-400">
                  <th className="py-3.5 px-5">Service</th>
                  <th className="py-3.5 px-4">Platform · Type</th>
                  <th className="py-3.5 px-4">Start · Speed</th>
                  <th className="py-3.5 px-4 text-right">Rate / 1K (USD)</th>
                  <th className="py-3.5 px-5 text-right">Rate / 1K (INR)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70 text-sm">
                {previewServices.map((svc) => (
                  <tr
                    key={svc.id}
                    className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors"
                  >
                    <td className="py-3.5 px-5">
                      <p className="font-medium text-slate-900 dark:text-white">{svc.name}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        Min {svc.minQty.toLocaleString()} · Max {svc.maxQty.toLocaleString()} ·{' '}
                        {svc.refill}
                      </p>
                    </td>
                    <td className="py-3.5 px-4 text-slate-600 dark:text-slate-300 whitespace-nowrap">
                      {svc.platform} · {svc.category}
                    </td>
                    <td className="py-3.5 px-4 text-slate-600 dark:text-slate-300 whitespace-nowrap">
                      {svc.startTime} · {svc.speed}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono font-medium text-slate-900 dark:text-white tabular-nums whitespace-nowrap">
                      {formatUsd(svc.ratePer1kCents)}
                    </td>
                    <td className="py-3.5 px-5 text-right font-mono text-slate-600 dark:text-slate-300 tabular-nums whitespace-nowrap">
                      {formatInr(usdCentsToInr(svc.ratePer1kCents))}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Campaign Showcase */}
        <section
          id="campaigns"
          className="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F1522] py-20"
        >
          <div className="max-w-7xl mx-auto px-6">
            <div className="max-w-2xl mb-12">
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white mb-2">
                Pair paid velocity with disciplined creative planning
              </h2>
              <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300">
                Keep your short-form shoots, carousel scripts, hook library, and drip-feed delivery
                aligned in one calendar so every drop hits its peak retention window.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <article className="bg-[#F8F9FB] dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden flex flex-col">
                <div className="h-64 overflow-hidden bg-slate-200 dark:bg-slate-800">
                  <img
                    src={CAMPAIGN_REEL_IMAGE_PATH}
                    alt="Minimalist product showcase frame for short-form viral video launch"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="p-6">
                  <p className="text-xs text-slate-500 dark:text-slate-400 mb-2">
                    TikTok & Reels · Product Drop Workflow
                  </p>
                  <h3 className="font-display text-xl font-semibold text-slate-900 dark:text-white mb-2">
                    Short-form velocity launches
                  </h3>
                  <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                    Schedule a 3-second curiosity hook, attach hashtags, and pace discovery views
                    over the first 6 hours after publish.
                  </p>
                </div>
              </article>

              <article className="bg-[#F8F9FB] dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden flex flex-col">
                <div className="h-64 overflow-hidden bg-slate-200 dark:bg-slate-800">
                  <img
                    src={CAMPAIGN_CAROUSEL_IMAGE_PATH}
                    alt="Overhead flat-lay studio setup for editorial Instagram carousel production"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="p-6">
                  <p className="text-xs text-slate-500 dark:text-slate-400 mb-2">
                    Instagram & LinkedIn · Editorial Carousels
                  </p>
                  <h3 className="font-display text-xl font-semibold text-slate-900 dark:text-white mb-2">
                    Save-driven authority posts
                  </h3>
                  <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                    Store reusable carousel frameworks in your Viral Hooks library and track saves,
                    reach, and follower lift across every handle.
                  </p>
                </div>
              </article>
            </div>
          </div>
        </section>

        {/* UPI Payment Gateway Spotlight */}
        <section id="payments" className="max-w-7xl mx-auto px-6 py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-8 lg:p-12">
            <div className="lg:col-span-7">
              <p className="text-sm font-medium text-[#1D4ED8] dark:text-blue-400 mb-2">
                Built-in UPI payment gateway
              </p>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white mb-4">
                Add funds in INR via QR code or any UPI app
              </h2>
              <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed mb-6 max-w-2xl">
                Top up your GrowthHub wallet with a real scannable UPI QR code or one-tap deep link
                for Google Pay, PhonePe, Paytm, and BHIM. Every INR deposit converts immediately at
                the workspace rate and logs your UTR reference inside an immutable ledger.
              </p>
              <ul className="space-y-2.5 text-sm text-slate-700 dark:text-slate-200 mb-8">
                <li className="flex items-center gap-2.5">
                  <Check className="w-4 h-4 text-[#16A34A] shrink-0" />
                  <span>Instant preset packs from ₹500 to ₹10,000 or any custom INR amount</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <Check className="w-4 h-4 text-[#16A34A] shrink-0" />
                  <span>Editable merchant VPA — defaults to {DEFAULT_MERCHANT_UPI_ID}</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <Check className="w-4 h-4 text-[#16A34A] shrink-0" />
                  <span>Full UTR reference tracking paired with every wallet credit entry</span>
                </li>
              </ul>
              <button
                type="button"
                onClick={() => void onSignIn()}
                disabled={signingIn}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Open wallet & UPI gateway
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>

            <div className="lg:col-span-5 grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-1 gap-4">
              <div className="p-4 rounded-lg border border-slate-200 dark:border-slate-800 bg-[#F8F9FB] dark:bg-slate-900/60 flex items-start gap-3">
                <QrCode className="w-5 h-5 text-[#1D4ED8] dark:text-blue-400 shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-semibold text-slate-900 dark:text-white">
                    Dynamic scannable QR
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Encodes exact INR amount, payee VPA, and transaction reference automatically.
                  </p>
                </div>
              </div>
              <div className="p-4 rounded-lg border border-slate-200 dark:border-slate-800 bg-[#F8F9FB] dark:bg-slate-900/60 flex items-start gap-3">
                <Smartphone className="w-5 h-5 text-[#1D4ED8] dark:text-blue-400 shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-semibold text-slate-900 dark:text-white">
                    Mobile app deep links
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Launches GPay, PhonePe, Paytm, or BHIM directly via standard upi://pay URIs.
                  </p>
                </div>
              </div>
              <div className="p-4 rounded-lg border border-slate-200 dark:border-slate-800 bg-[#F8F9FB] dark:bg-slate-900/60 flex items-start gap-3">
                <ShieldCheck className="w-5 h-5 text-[#1D4ED8] dark:text-blue-400 shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-semibold text-slate-900 dark:text-white">
                    Immutable deposit ledger
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Every UPI deposit and SMM order debit is recorded atomically in Firestore.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200 dark:border-slate-800 py-8">
        <div className="max-w-7xl mx-auto px-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500 dark:text-slate-400">
          <p className="font-display font-semibold text-slate-800 dark:text-slate-200">
            GrowthHub
          </p>
          <p>Multi-platform social media growth workspace · UPI & USD wallet support</p>
        </div>
      </footer>
    </div>
  );
}
