import { useState } from 'react';
import { Pencil, Plus, Trash2, X } from 'lucide-react';
import { formatCompactNumber } from '../lib/format';
import { ALL_PLATFORMS, type AccountStatus, type SocialAccount, type SocialPlatform } from '../types';

interface AccountsViewProps {
  accounts: SocialAccount[];
  onSaveAccount: (
    data: {
      platform: SocialPlatform;
      handle: string;
      displayName: string;
      followersCount: number;
      engagementRate: number;
      monthlyReach: number;
      status: AccountStatus;
    },
    editingId?: string,
  ) => Promise<void>;
  onToggleStatus: (account: SocialAccount) => Promise<void>;
  onDeleteAccount: (account: SocialAccount) => Promise<void>;
}

const STATUS_META: Record<AccountStatus, { label: string; cls: string }> = {
  active: { label: 'Active', cls: 'text-green-700 dark:text-green-400' },
  paused: { label: 'Paused', cls: 'text-amber-700 dark:text-amber-400' },
  review: { label: 'In review', cls: 'text-slate-600 dark:text-slate-400' },
};

export function AccountsView({
  accounts,
  onSaveAccount,
  onToggleStatus,
  onDeleteAccount,
}: AccountsViewProps) {
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | undefined>(undefined);
  const [platform, setPlatform] = useState<SocialPlatform>('Instagram');
  const [handle, setHandle] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [followersCount, setFollowersCount] = useState('0');
  const [engagementRate, setEngagementRate] = useState('4.2');
  const [monthlyReach, setMonthlyReach] = useState('0');
  const [status, setStatus] = useState<AccountStatus>('active');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const openNew = () => {
    setEditingId(undefined);
    setPlatform('Instagram');
    setHandle('');
    setDisplayName('');
    setFollowersCount('1000');
    setEngagementRate('4.2');
    setMonthlyReach('15000');
    setStatus('active');
    setError(null);
    setModalOpen(true);
  };

  const openEdit = (acc: SocialAccount) => {
    setEditingId(acc.id);
    setPlatform(acc.platform);
    setHandle(acc.handle);
    setDisplayName(acc.displayName);
    setFollowersCount(String(acc.followersCount));
    setEngagementRate(String(acc.engagementRate));
    setMonthlyReach(String(acc.monthlyReach));
    setStatus(acc.status);
    setError(null);
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (handle.trim().length < 2 || displayName.trim().length < 1) {
      setError('Enter both a handle and display name.');
      return;
    }
    setSaving(true);
    try {
      await onSaveAccount(
        {
          platform,
          handle: handle.trim(),
          displayName: displayName.trim(),
          followersCount: Math.max(0, Math.floor(Number(followersCount) || 0)),
          engagementRate: Math.min(100, Math.max(0, Number(engagementRate) || 0)),
          monthlyReach: Math.max(0, Math.floor(Number(monthlyReach) || 0)),
          status,
        },
        editingId,
      );
      setModalOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save social account.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <p className="text-sm text-slate-600 dark:text-slate-300">
          Track handles across Instagram, TikTok, YouTube, X, LinkedIn, Threads, Facebook,
          Pinterest, Telegram, and Spotify.
        </p>
        <button
          type="button"
          onClick={openNew}
          className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-lg transition-colors whitespace-nowrap self-start sm:self-auto cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Add account
        </button>
      </div>

      <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl overflow-x-auto">
        <table className="w-full text-left border-collapse min-w-[700px]">
          <thead>
            <tr className="border-b border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-500 dark:text-slate-400">
              <th className="py-3 px-5">Account</th>
              <th className="py-3 px-4">Platform</th>
              <th className="py-3 px-4 text-right">Followers</th>
              <th className="py-3 px-4 text-right">Engagement</th>
              <th className="py-3 px-4 text-right">Monthly reach</th>
              <th className="py-3 px-4">Status</th>
              <th className="py-3 px-5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70 text-sm">
            {accounts.length === 0 ? (
              <tr>
                <td colSpan={7} className="py-12 text-center text-slate-500 dark:text-slate-400">
                  No social accounts tracked yet. Add your first handle to monitor audience totals.
                </td>
              </tr>
            ) : (
              accounts.map((acc) => {
                const meta = STATUS_META[acc.status];
                return (
                  <tr key={acc.id} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40">
                    <td className="py-3.5 px-5">
                      <p className="font-medium text-slate-900 dark:text-white">{acc.displayName}</p>
                      <p className="text-xs font-mono text-slate-500 dark:text-slate-400">{acc.handle}</p>
                    </td>
                    <td className="py-3.5 px-4 text-slate-600 dark:text-slate-300">{acc.platform}</td>
                    <td className="py-3.5 px-4 text-right font-mono font-medium text-slate-900 dark:text-white tabular-nums">
                      {formatCompactNumber(acc.followersCount)}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono text-slate-700 dark:text-slate-200 tabular-nums">
                      {acc.engagementRate.toFixed(1)}%
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono text-slate-700 dark:text-slate-200 tabular-nums">
                      {formatCompactNumber(acc.monthlyReach)}
                    </td>
                    <td className="py-3.5 px-4">
                      <button
                        type="button"
                        onClick={() => void onToggleStatus(acc)}
                        className={`text-xs font-medium hover:underline cursor-pointer ${meta.cls}`}
                      >
                        {meta.label}
                      </button>
                    </td>
                    <td className="py-3.5 px-5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => openEdit(acc)}
                          aria-label={`Edit ${acc.handle}`}
                          className="p-1.5 text-slate-500 hover:text-slate-900 dark:hover:text-white rounded-md hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => void onDeleteAccount(acc)}
                          aria-label={`Delete ${acc.handle}`}
                          className="p-1.5 text-slate-500 hover:text-red-600 dark:hover:text-red-400 rounded-md hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-[2px] p-4"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={(e) => void handleSubmit(e)}
            className="w-full max-w-md bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden"
          >
            <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
                {editingId ? 'Edit social account' : 'Add social account'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-md cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              {!editingId && (
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                    Platform
                  </label>
                  <select
                    value={platform}
                    onChange={(e) => setPlatform(e.target.value as SocialPlatform)}
                    className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                  >
                    {ALL_PLATFORMS.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                  Display name
                </label>
                <input
                  type="text"
                  required
                  maxLength={80}
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="Atelier Kora Studio"
                  className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                  Handle
                </label>
                <input
                  type="text"
                  required
                  maxLength={64}
                  value={handle}
                  onChange={(e) => setHandle(e.target.value)}
                  placeholder="@yourbrand"
                  className="w-full px-3 py-2 text-sm font-mono bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                    Followers
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={followersCount}
                    onChange={(e) => setFollowersCount(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                    ER %
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    step="0.1"
                    value={engagementRate}
                    onChange={(e) => setEngagementRate(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                    Mo. reach
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={monthlyReach}
                    onChange={(e) => setMonthlyReach(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              {error && <p className="text-sm text-red-600 dark:text-red-400">{error}</p>}
            </div>

            <div className="px-6 py-4 border-t border-slate-200 dark:border-slate-800 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-5 py-2 text-sm font-medium text-white bg-[#1D4ED8] hover:bg-[#1E40AF] disabled:opacity-60 rounded-lg cursor-pointer"
              >
                {saving ? 'Saving...' : 'Save account'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
