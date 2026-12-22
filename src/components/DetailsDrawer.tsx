import { useEffect, useState } from 'react';
import {
  Download,
  Eye,
  Plus,
  RotateCcw,
  Share2,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import type { StorageItem } from '../types/storage';
import {
  formatBytes,
  formatFullDate,
  formatRelativeDate,
  getFolderPath,
  getFolderStats,
} from '../utils/format';
import { extensionDisplay, FileIcon } from './FileIcon';

interface DetailsDrawerProps {
  item: StorageItem | null;
  allItems: StorageItem[];
  itemMap: Map<string, StorageItem>;
  previewUrl?: string;
  onRequestPreviewUrl: (item: StorageItem) => void;
  onClose: () => void;
  onUpdateItem: (id: string, patch: Partial<StorageItem>) => void;
  onOpenItem: (item: StorageItem) => void;
  onDownload: (item: StorageItem) => void;
  onOpenShare: (item: StorageItem) => void;
  onToggleStar: (item: StorageItem) => void;
  onTrash: (ids: string[]) => void;
  onRestore: (ids: string[]) => void;
  onDeletePermanent: (ids: string[]) => void;
}

export function DetailsDrawer({
  item,
  allItems,
  itemMap,
  previewUrl,
  onRequestPreviewUrl,
  onClose,
  onUpdateItem,
  onOpenItem,
  onDownload,
  onOpenShare,
  onToggleStar,
  onTrash,
  onRestore,
  onDeletePermanent,
}: DetailsDrawerProps) {
  const [description, setDescription] = useState('');
  const [tagInput, setTagInput] = useState('');
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setDescription(item?.description ?? '');
    setTagInput('');
    setImgFailed(false);
    if (item && item.category === 'image' && item.hasBlob && !previewUrl) {
      onRequestPreviewUrl(item);
    }
  }, [item, previewUrl, onRequestPreviewUrl]);

  if (!item) {
    return (
      <aside className="w-[300px] xl:w-[320px] shrink-0 border-l border-[#E5E7EB] dark:border-[#1F2937] bg-[#FFFFFF] dark:bg-[#111827] flex flex-col">
        <div className="h-12 px-4 border-b border-[#F3F4F6] dark:border-[#1F2937] flex items-center justify-between">
          <span className="text-[13px] font-medium text-[#111827] dark:text-[#F9FAFB]">
            Details
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close details panel"
            className="p-1 rounded text-[#6B7280] hover:text-[#111827] dark:hover:text-[#F9FAFB] hover:bg-[#F3F4F6] dark:hover:bg-[#1F2937] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="flex-1 flex flex-col items-center justify-center px-6 text-center">
          <p className="text-[13px] text-[#6B7280] dark:text-[#9CA3AF]">
            Select any file or folder to view its details, tags, and activity.
          </p>
        </div>
      </aside>
    );
  }

  const folderPath = getFolderPath(item.parentId, itemMap);
  const locationLabel =
    folderPath.length > 0
      ? `My files / ${folderPath.map((f) => f.name).join(' / ')}`
      : 'My files';

  const stats = item.kind === 'folder' ? getFolderStats(item.id, allItems) : null;
  const resolvedImage = previewUrl || item.assetUrl;

  const commitDescription = () => {
    const trimmed = description.trim();
    if (trimmed !== item.description) {
      onUpdateItem(item.id, {
        description: trimmed,
        updatedAt: Date.now(),
      });
    }
  };

  const addTag = () => {
    const cleaned = tagInput.trim().toLowerCase().replace(/\s+/g, '-');
    if (!cleaned || item.tags.includes(cleaned)) {
      setTagInput('');
      return;
    }
    onUpdateItem(item.id, {
      tags: [...item.tags, cleaned].slice(0, 8),
      updatedAt: Date.now(),
    });
    setTagInput('');
  };

  const removeTag = (tag: string) => {
    onUpdateItem(item.id, {
      tags: item.tags.filter((t) => t !== tag),
      updatedAt: Date.now(),
    });
  };

  return (
    <aside className="w-[300px] xl:w-[320px] shrink-0 border-l border-[#E5E7EB] dark:border-[#1F2937] bg-[#FFFFFF] dark:bg-[#111827] flex flex-col h-[calc(100vh-3.5rem)] sticky top-14 overflow-hidden">
      {/* Header */}
      <div className="h-12 px-4 border-b border-[#F3F4F6] dark:border-[#1F2937] flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <FileIcon item={item} size="sm" />
          <span className="text-[13px] font-medium text-[#111827] dark:text-[#F9FAFB] truncate">
            {item.name}
          </span>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close details panel"
          className="p-1 rounded text-[#6B7280] hover:text-[#111827] dark:hover:text-[#F9FAFB] hover:bg-[#F3F4F6] dark:hover:bg-[#1F2937] cursor-pointer shrink-0"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Scrollable Body */}
      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-6">
        {/* Preview */}
        {item.category === 'image' && resolvedImage && !imgFailed ? (
          <button
            type="button"
            onClick={() => !item.trashed && onOpenItem(item)}
            className="block w-full aspect-[4/3] rounded-lg overflow-hidden bg-[#F3F4F6] dark:bg-[#1F2937] cursor-pointer group focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]"
          >
            <img
              src={resolvedImage}
              alt={item.name}
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-200"
            />
          </button>
        ) : (
          <div className="w-full aspect-[16/9] rounded-lg bg-[#F8FAFC] dark:bg-[#161E2E] border border-[#F1F5F9] dark:border-[#1F2937] flex flex-col items-center justify-center gap-1.5">
            <FileIcon item={item} size="lg" />
            <span className="font-mono text-[11px] text-[#6B7280] dark:text-[#9CA3AF]">
              {extensionDisplay(item)}
            </span>
          </div>
        )}

        {/* Quick Actions */}
        {item.trashed ? (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onRestore([item.id])}
              className="flex-1 h-9 px-3 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-[13px] font-medium flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Restore
            </button>
            <button
              type="button"
              onClick={() => onDeletePermanent([item.id])}
              className="h-9 px-3 rounded-lg border border-[#FCA5A5] dark:border-[#7F1D1D] text-[#DC2626] dark:text-[#F87171] hover:bg-[#FEF2F2] dark:hover:bg-[#7F1D1D]/20 text-[13px] font-medium flex items-center justify-center cursor-pointer"
              aria-label="Delete permanently"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        ) : (
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => onOpenItem(item)}
              className="flex-1 h-9 px-3 rounded-lg bg-[#111827] dark:bg-[#F9FAFB] text-white dark:text-[#111827] hover:bg-[#1F2937] dark:hover:bg-[#E5E7EB] text-[13px] font-medium flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <Eye className="w-3.5 h-3.5" />
              <span>{item.kind === 'folder' ? 'Open' : 'Preview'}</span>
            </button>
            {item.kind === 'file' && (
              <button
                type="button"
                onClick={() => onDownload(item)}
                aria-label="Download"
                className="h-9 w-9 rounded-lg border border-[#E5E7EB] dark:border-[#1F2937] text-[#374151] dark:text-[#D1D5DB] hover:bg-[#F3F4F6] dark:hover:bg-[#1F2937] flex items-center justify-center cursor-pointer shrink-0"
              >
                <Download className="w-4 h-4" />
              </button>
            )}
            <button
              type="button"
              onClick={() => onOpenShare(item)}
              aria-label="Share"
              className="h-9 w-9 rounded-lg border border-[#E5E7EB] dark:border-[#1F2937] text-[#374151] dark:text-[#D1D5DB] hover:bg-[#F3F4F6] dark:hover:bg-[#1F2937] flex items-center justify-center cursor-pointer shrink-0"
            >
              <Share2 className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => onToggleStar(item)}
              aria-label={item.starred ? 'Remove star' : 'Star item'}
              className="h-9 w-9 rounded-lg border border-[#E5E7EB] dark:border-[#1F2937] text-[#374151] dark:text-[#D1D5DB] hover:bg-[#F3F4F6] dark:hover:bg-[#1F2937] flex items-center justify-center cursor-pointer shrink-0"
            >
              <Star
                className={`w-4 h-4 ${item.starred ? 'text-[#D97706] fill-[#D97706]' : ''}`}
              />
            </button>
          </div>
        )}

        {/* Access Summary */}
        <div className="pt-4 border-t border-[#F3F4F6] dark:border-[#1F2937]">
          <div className="flex items-center justify-between mb-1.5">
            <h3 className="text-[12px] font-medium text-[#6B7280] dark:text-[#9CA3AF]">
              Access
            </h3>
            {!item.trashed && (
              <button
                type="button"
                onClick={() => onOpenShare(item)}
                className="text-[12px] text-[#2563EB] dark:text-[#60A5FA] hover:underline cursor-pointer"
              >
                Manage
              </button>
            )}
          </div>
          <p className="text-[13px] text-[#111827] dark:text-[#F9FAFB]">
            {item.share.linkEnabled
              ? `Anyone with link can ${item.share.linkAccess}`
              : 'Private to you'}
            {item.share.collaborators.length > 0
              ? ` · ${item.share.collaborators.length} ${
                  item.share.collaborators.length === 1 ? 'person' : 'people'
                }`
              : ''}
          </p>
        </div>

        {/* Description */}
        <div className="pt-4 border-t border-[#F3F4F6] dark:border-[#1F2937]">
          <label
            htmlFor="inspector-description"
            className="block text-[12px] font-medium text-[#6B7280] dark:text-[#9CA3AF] mb-1.5"
          >
            Description
          </label>
          <textarea
            id="inspector-description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            onBlur={commitDescription}
            placeholder="Add notes about this item"
            rows={2}
            className="w-full px-2.5 py-2 text-[13px] rounded-md bg-[#F9FAFB] dark:bg-[#161E2E] border border-[#E5E7EB] dark:border-[#1F2937] text-[#111827] dark:text-[#F9FAFB] placeholder:text-[#9CA3AF] focus:outline-none focus:border-[#2563EB] resize-none"
          />
        </div>

        {/* Metadata */}
        <div className="pt-4 border-t border-[#F3F4F6] dark:border-[#1F2937] space-y-2.5">
          <h3 className="text-[12px] font-medium text-[#6B7280] dark:text-[#9CA3AF]">
            Properties
          </h3>
          <dl className="space-y-2 text-[13px]">
            <div className="flex justify-between gap-3">
              <dt className="text-[#6B7280] dark:text-[#9CA3AF]">Type</dt>
              <dd className="text-[#111827] dark:text-[#F9FAFB] font-mono text-[12px]">
                {extensionDisplay(item)}
              </dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-[#6B7280] dark:text-[#9CA3AF]">Size</dt>
              <dd className="text-[#111827] dark:text-[#F9FAFB] font-mono text-[12px] tabular-nums">
                {item.kind === 'folder' && stats
                  ? `${formatBytes(stats.totalSize)} · ${stats.fileCount} files`
                  : formatBytes(item.size)}
              </dd>
            </div>
            {item.width && item.height && (
              <div className="flex justify-between gap-3">
                <dt className="text-[#6B7280] dark:text-[#9CA3AF]">Dimensions</dt>
                <dd className="text-[#111827] dark:text-[#F9FAFB] font-mono text-[12px] tabular-nums">
                  {item.width} × {item.height}
                </dd>
              </div>
            )}
            <div className="flex justify-between gap-3">
              <dt className="text-[#6B7280] dark:text-[#9CA3AF] shrink-0">Location</dt>
              <dd
                className="text-[#111827] dark:text-[#F9FAFB] text-right truncate"
                title={locationLabel}
              >
                {locationLabel}
              </dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-[#6B7280] dark:text-[#9CA3AF]">Modified</dt>
              <dd className="text-[#111827] dark:text-[#F9FAFB] text-right tabular-nums text-[12px]">
                {formatFullDate(item.updatedAt)}
              </dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-[#6B7280] dark:text-[#9CA3AF]">Created</dt>
              <dd className="text-[#111827] dark:text-[#F9FAFB] text-right tabular-nums text-[12px]">
                {formatFullDate(item.createdAt)}
              </dd>
            </div>
          </dl>
        </div>

        {/* Tags */}
        <div className="pt-4 border-t border-[#F3F4F6] dark:border-[#1F2937]">
          <h3 className="text-[12px] font-medium text-[#6B7280] dark:text-[#9CA3AF] mb-2">
            Tags
          </h3>
          {item.tags.length > 0 && (
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 mb-2 text-[12px] text-[#374151] dark:text-[#D1D5DB]">
              {item.tags.map((tag) => (
                <span key={tag} className="inline-flex items-center gap-1">
                  <span>#{tag}</span>
                  <button
                    type="button"
                    onClick={() => removeTag(tag)}
                    aria-label={`Remove tag ${tag}`}
                    className="text-[#9CA3AF] hover:text-[#DC2626] cursor-pointer"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              ))}
            </div>
          )}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              addTag();
            }}
            className="flex items-center gap-1.5"
          >
            <input
              type="text"
              value={tagInput}
              onChange={(e) => setTagInput(e.target.value)}
              placeholder="Add tag"
              className="flex-1 h-8 px-2.5 text-[12px] rounded-md bg-[#F9FAFB] dark:bg-[#161E2E] border border-[#E5E7EB] dark:border-[#1F2937] text-[#111827] dark:text-[#F9FAFB] placeholder:text-[#9CA3AF] focus:outline-none focus:border-[#2563EB]"
            />
            <button
              type="submit"
              aria-label="Add tag"
              className="h-8 w-8 rounded-md border border-[#E5E7EB] dark:border-[#1F2937] flex items-center justify-center text-[#4B5563] dark:text-[#D1D5DB] hover:bg-[#F3F4F6] dark:hover:bg-[#1F2937] cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
          </form>
        </div>

        {/* Activity */}
        {item.activity.length > 0 && (
          <div className="pt-4 border-t border-[#F3F4F6] dark:border-[#1F2937]">
            <h3 className="text-[12px] font-medium text-[#6B7280] dark:text-[#9CA3AF] mb-2.5">
              Recent activity
            </h3>
            <ul className="space-y-2.5">
              {item.activity.slice(0, 6).map((entry) => (
                <li key={entry.id} className="text-[12.5px]">
                  <p className="text-[#1F2937] dark:text-[#E5E7EB]">{entry.action}</p>
                  <p className="text-[11px] text-[#6B7280] dark:text-[#9CA3AF] tabular-nums">
                    {formatRelativeDate(entry.timestamp)}
                  </p>
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Delete shortcut */}
        {!item.trashed && (
          <div className="pt-4 border-t border-[#F3F4F6] dark:border-[#1F2937]">
            <button
              type="button"
              onClick={() => onTrash([item.id])}
              className="w-full h-9 px-3 rounded-lg text-[13px] text-[#DC2626] dark:text-[#F87171] hover:bg-[#FEF2F2] dark:hover:bg-[#7F1D1D]/20 flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Move to trash</span>
            </button>
          </div>
        )}
      </div>
    </aside>
  );
}
