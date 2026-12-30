import { useMemo, useState } from 'react';
import { Pencil, Plus, Trash2, X } from 'lucide-react';
import { formatCompactNumber, getTodayIso } from '../lib/format';
import {
  ALL_PLATFORMS,
  type ContentFormat,
  type ContentItem,
  type ContentStatus,
  type SocialPlatform,
  type ViralHook,
} from '../types';

interface ContentCalendarViewProps {
  items: ContentItem[];
  hooks: ViralHook[];
  onSaveItem: (
    data: {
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
    },
    editingId?: string,
  ) => Promise<void>;
  onUpdateStatus: (item: ContentItem, status: ContentStatus) => Promise<void>;
  onDeleteItem: (item: ContentItem) => Promise<void>;
}

const FORMATS: ContentFormat[] = [
  'Reel',
  'Short',
  'Carousel',
  'Thread',
  'Video',
  'Post',
  'Story',
  'Audio',
];

const STATUS_META: Record<ContentStatus, { label: string; cls: string }> = {
  idea: { label: 'Idea', cls: 'text-slate-600 dark:text-slate-400' },
  draft: { label: 'Draft', cls: 'text-amber-700 dark:text-amber-400' },
  scheduled: { label: 'Scheduled', cls: 'text-blue-700 dark:text-blue-400' },
  published: { label: 'Published', cls: 'text-green-700 dark:text-green-400' },
};

export function ContentCalendarView({
  items,
  hooks,
  onSaveItem,
  onUpdateStatus,
  onDeleteItem,
}: ContentCalendarViewProps) {
  const [statusFilter, setStatusFilter] = useState<'all' | ContentStatus>('all');
  const [platformFilter, setPlatformFilter] = useState<'All' | SocialPlatform>('All');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | undefined>(undefined);

  const [title, setTitle] = useState('');
  const [platform, setPlatform] = useState<SocialPlatform>('Instagram');
  const [format, setFormat] = useState<ContentFormat>('Reel');
  const [hook, setHook] = useState('');
  const [caption, setCaption] = useState('');
  const [hashtags, setHashtags] = useState('');
  const [scheduledDate, setScheduledDate] = useState(getTodayIso());
  const [scheduledTime, setScheduledTime] = useState('18:00');
  const [targetViews, setTargetViews] = useState('50000');
  const [status, setStatus] = useState<ContentStatus>('scheduled');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const filtered = useMemo(() => {
    return items
      .filter((item) => {
        if (statusFilter !== 'all' && item.status !== statusFilter) return false;
        if (platformFilter !== 'All' && item.platform !== platformFilter) return false;
        return true;
      })
      .sort((a, b) => `${a.scheduledDate} ${a.scheduledTime}`.localeCompare(`${b.scheduledDate} ${b.scheduledTime}`));
  }, [items, statusFilter, platformFilter]);

  const openNewModal = () => {
    setEditingId(undefined);
    setTitle('');
    setPlatform('Instagram');
    setFormat('Reel');
    setHook('');
    setCaption('');
    setHashtags('');
    setScheduledDate(getTodayIso());
    setScheduledTime('18:00');
    setTargetViews('50000');
    setStatus('scheduled');
    setError(null);
    setModalOpen(true);
  };

  const openEditModal = (item: ContentItem) => {
    setEditingId(item.id);
    setTitle(item.title);
    setPlatform(item.platform);
    setFormat(item.format);
    setHook(item.hook);
    setCaption(item.caption);
    setHashtags(item.hashtags);
    setScheduledDate(item.scheduledDate);
    setScheduledTime(item.scheduledTime);
    setTargetViews(String(item.targetViews));
    setStatus(item.status);
    setError(null);
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (title.trim().length < 2) {
      setError('Enter a post title.');
      return;
    }
    setSaving(true);
    try {
      await onSaveItem(
        {
          title: title.trim(),
          platform,
          format,
          hook: hook.trim(),
          caption: caption.trim(),
          hashtags: hashtags.trim(),
          scheduledDate,
          scheduledTime,
          targetViews: Math.max(0, Math.floor(Number(targetViews) || 0)),
          status,
        },
        editingId,
      );
      setModalOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save content item.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1 p-1 bg-slate-200/70 dark:bg-slate-800 rounded-lg overflow-x-auto">
            {(['all', 'idea', 'draft', 'scheduled', 'published'] as const).map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setStatusFilter(s)}
                className={`px-3 py-1.5 text-xs font-medium capitalize rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  statusFilter === s
                    ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {s}
              </button>
            ))}
          </div>

          <select
            value={platformFilter}
            onChange={(e) => setPlatformFilter(e.target.value as 'All' | SocialPlatform)}
            aria-label="Filter content by platform"
            className="px-3 py-2 text-xs font-medium bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-lg text-slate-700 dark:text-slate-200"
          >
            <option value="All">All platforms</option>
            {ALL_PLATFORMS.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>
        </div>

        <button
          type="button"
          onClick={openNewModal}
          className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-lg transition-colors whitespace-nowrap self-start sm:self-auto cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Schedule post
        </button>
      </div>

      <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl overflow-x-auto">
        <table className="w-full text-left border-collapse min-w-[760px]">
          <thead>
            <tr className="border-b border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-500 dark:text-slate-400">
              <th className="py-3 px-5">Post & Hook</th>
              <th className="py-3 px-4">Platform · Format</th>
              <th className="py-3 px-4">Schedule</th>
              <th className="py-3 px-4 text-right">Target views</th>
              <th className="py-3 px-4">Status</th>
              <th className="py-3 px-5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70 text-sm">
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={6} className="py-12 text-center text-slate-500 dark:text-slate-400">
                  No posts match this view. Click &ldquo;Schedule post&rdquo; to plan your next drop.
                </td>
              </tr>
            ) : (
              filtered.map((item) => {
                const meta = STATUS_META[item.status];
                return (
                  <tr key={item.id} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40">
                    <td className="py-3.5 px-5 max-w-[300px]">
                      <p className="font-medium text-slate-900 dark:text-white truncate">{item.title}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                        {item.hook || item.caption || 'No hook added yet'}
                      </p>
                    </td>
                    <td className="py-3.5 px-4 text-xs text-slate-600 dark:text-slate-300 whitespace-nowrap">
                      {item.platform} · {item.format}
                    </td>
                    <td className="py-3.5 px-4 font-mono text-xs text-slate-700 dark:text-slate-200 tabular-nums whitespace-nowrap">
                      {item.scheduledDate} · {item.scheduledTime}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono text-slate-900 dark:text-white tabular-nums whitespace-nowrap">
                      {formatCompactNumber(item.targetViews)}
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <select
                        value={item.status}
                        onChange={(e) => void onUpdateStatus(item, e.target.value as ContentStatus)}
                        aria-label={`Change status for ${item.title}`}
                        className={`text-xs font-medium bg-transparent focus:outline-none cursor-pointer ${meta.cls}`}
                      >
                        <option value="idea">Idea</option>
                        <option value="draft">Draft</option>
                        <option value="scheduled">Scheduled</option>
                        <option value="published">Published</option>
                      </select>
                    </td>
                    <td className="py-3.5 px-5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => openEditModal(item)}
                          aria-label={`Edit ${item.title}`}
                          className="p-1.5 text-slate-500 hover:text-slate-900 dark:hover:text-white rounded-md hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => void onDeleteItem(item)}
                          aria-label={`Delete ${item.title}`}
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
            className="w-full max-w-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden max-h-[90vh] flex flex-col"
          >
            <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
                {editingId ? 'Edit scheduled post' : 'Schedule new post'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-md cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1">
                  Title
                </label>
                <input
                  type="text"
                  required
                  maxLength={120}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Product reveal Reel"
                  className="w-full px-3.5 py-2 text-sm bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                />
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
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
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                    Format
                  </label>
                  <select
                    value={format}
                    onChange={(e) => setFormat(e.target.value as ContentFormat)}
                    className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                  >
                    {FORMATS.map((f) => (
                      <option key={f} value={f}>
                        {f}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                    Status
                  </label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value as ContentStatus)}
                    className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                  >
                    <option value="idea">Idea</option>
                    <option value="draft">Draft</option>
                    <option value="scheduled">Scheduled</option>
                    <option value="published">Published</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                    Date
                  </label>
                  <input
                    type="date"
                    required
                    value={scheduledDate}
                    onChange={(e) => setScheduledDate(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                    Time
                  </label>
                  <input
                    type="time"
                    required
                    value={scheduledTime}
                    onChange={(e) => setScheduledTime(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                    Target views
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={targetViews}
                    onChange={(e) => setTargetViews(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-sm font-medium text-slate-700 dark:text-slate-200">
                    Opening hook
                  </label>
                  {hooks.length > 0 && (
                    <select
                      defaultValue=""
                      onChange={(e) => {
                        const found = hooks.find((h) => h.id === e.target.value);
                        if (found) setHook(found.hookText);
                      }}
                      className="text-xs text-[#1D4ED8] dark:text-blue-400 bg-transparent focus:outline-none cursor-pointer"
                    >
                      <option value="">Insert saved hook...</option>
                      {hooks.map((h) => (
                        <option key={h.id} value={h.id}>
                          {h.title}
                        </option>
                      ))}
                    </select>
                  )}
                </div>
                <input
                  type="text"
                  maxLength={240}
                  value={hook}
                  onChange={(e) => setHook(e.target.value)}
                  placeholder="First 3-second opening line"
                  className="w-full px-3.5 py-2 text-sm bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1">
                  Caption
                </label>
                <textarea
                  rows={3}
                  maxLength={1500}
                  value={caption}
                  onChange={(e) => setCaption(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1">
                  Hashtags
                </label>
                <input
                  type="text"
                  maxLength={400}
                  value={hashtags}
                  onChange={(e) => setHashtags(e.target.value)}
                  placeholder="#growth #reels #marketing"
                  className="w-full px-3.5 py-2 text-sm bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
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
                {saving ? 'Saving...' : editingId ? 'Save changes' : 'Save post'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
