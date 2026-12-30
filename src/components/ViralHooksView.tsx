import { useMemo, useState } from 'react';
import { Check, Copy, Plus, Trash2, X } from 'lucide-react';
import { ALL_PLATFORMS, type HookCategory, type SocialPlatform, type ViralHook } from '../types';

interface ViralHooksViewProps {
  hooks: ViralHook[];
  onCreateHook: (data: {
    title: string;
    platform: SocialPlatform | 'All';
    category: HookCategory;
    hookText: string;
    bodyTemplate: string;
    ctaText: string;
  }) => Promise<void>;
  onCopyHook: (hook: ViralHook) => Promise<void>;
  onDeleteHook: (hook: ViralHook) => Promise<void>;
}

const HOOK_CATEGORIES: HookCategory[] = [
  'Curiosity',
  'Contrarian',
  'Tutorial',
  'Storytelling',
  'Proof',
  'Listicle',
];

export function ViralHooksView({
  hooks,
  onCreateHook,
  onCopyHook,
  onDeleteHook,
}: ViralHooksViewProps) {
  const [categoryFilter, setCategoryFilter] = useState<'All' | HookCategory>('All');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);

  const [title, setTitle] = useState('');
  const [platform, setPlatform] = useState<SocialPlatform | 'All'>('All');
  const [category, setCategory] = useState<HookCategory>('Curiosity');
  const [hookText, setHookText] = useState('');
  const [bodyTemplate, setBodyTemplate] = useState('');
  const [ctaText, setCtaText] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const filtered = useMemo(() => {
    if (categoryFilter === 'All') return hooks;
    return hooks.filter((h) => h.category === categoryFilter);
  }, [hooks, categoryFilter]);

  const handleCopy = async (hook: ViralHook) => {
    try {
      await navigator.clipboard.writeText(
        `${hook.hookText}\n\n${hook.bodyTemplate}\n\n${hook.ctaText}`.trim(),
      );
      setCopiedId(hook.id);
      window.setTimeout(() => setCopiedId(null), 1600);
      await onCopyHook(hook);
    } catch {
      setCopiedId(null);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (title.trim().length < 2 || hookText.trim().length < 4) {
      setError('Enter a template title and opening hook line.');
      return;
    }
    setSaving(true);
    try {
      await onCreateHook({
        title: title.trim(),
        platform,
        category,
        hookText: hookText.trim(),
        bodyTemplate: bodyTemplate.trim(),
        ctaText: ctaText.trim(),
      });
      setTitle('');
      setHookText('');
      setBodyTemplate('');
      setCtaText('');
      setModalOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save viral hook.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-1 p-1 bg-slate-200/70 dark:bg-slate-800 rounded-lg overflow-x-auto max-w-full">
          {(['All', ...HOOK_CATEGORIES] as const).map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                categoryFilter === cat
                  ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-lg transition-colors whitespace-nowrap self-start sm:self-auto cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          New hook template
        </button>
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-12 text-center">
          <p className="text-sm text-slate-600 dark:text-slate-300">
            No hook templates saved in this category yet.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {filtered.map((hook) => (
            <article
              key={hook.id}
              className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-6 flex flex-col justify-between gap-4"
            >
              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400 mb-1.5 tabular-nums">
                  {hook.platform} · {hook.category} · Used {hook.usageCount}×
                </p>
                <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white mb-2">
                  {hook.title}
                </h3>
                <p className="text-sm font-medium text-slate-900 dark:text-slate-100 leading-relaxed">
                  &ldquo;{hook.hookText}&rdquo;
                </p>
                {hook.bodyTemplate && (
                  <p className="text-xs text-slate-600 dark:text-slate-300 mt-3 whitespace-pre-line leading-relaxed">
                    {hook.bodyTemplate}
                  </p>
                )}
                {hook.ctaText && (
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-2">
                    CTA: {hook.ctaText}
                  </p>
                )}
              </div>

              <div className="flex items-center justify-between pt-4 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => void handleCopy(hook)}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-[#1D4ED8] dark:text-blue-400 hover:underline cursor-pointer"
                >
                  {copiedId === hook.id ? (
                    <>
                      <Check className="w-3.5 h-3.5" />
                      Copied script
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      Copy template
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => void onDeleteHook(hook)}
                  aria-label={`Delete ${hook.title}`}
                  className="p-1.5 text-slate-400 hover:text-red-600 dark:hover:text-red-400 rounded-md hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-[2px] p-4"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={(e) => void handleSubmit(e)}
            className="w-full max-w-lg bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden"
          >
            <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
                New viral hook template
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
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                  Title
                </label>
                <input
                  type="text"
                  required
                  maxLength={100}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Retention drop reveal"
                  className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                    Platform
                  </label>
                  <select
                    value={platform}
                    onChange={(e) => setPlatform(e.target.value as SocialPlatform | 'All')}
                    className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                  >
                    <option value="All">All platforms</option>
                    {ALL_PLATFORMS.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                    Category
                  </label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as HookCategory)}
                    className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                  >
                    {HOOK_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                  Opening hook line
                </label>
                <input
                  type="text"
                  required
                  maxLength={320}
                  value={hookText}
                  onChange={(e) => setHookText(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                  Body outline (optional)
                </label>
                <textarea
                  rows={3}
                  maxLength={1000}
                  value={bodyTemplate}
                  onChange={(e) => setBodyTemplate(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                  Call to action (optional)
                </label>
                <input
                  type="text"
                  maxLength={240}
                  value={ctaText}
                  onChange={(e) => setCtaText(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                />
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
                {saving ? 'Saving...' : 'Save hook'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
