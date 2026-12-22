import { useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Check,
  Copy,
  Download,
  FolderInput,
  Info,
  MoreHorizontal,
  Pencil,
  RotateCcw,
  Share2,
  Star,
  Trash2,
  Users,
  Eye,
} from 'lucide-react';
import type {
  SidebarSection,
  SortDirection,
  SortField,
  StorageItem,
  ViewMode,
} from '../types/storage';
import { formatBytes, formatRelativeDate, getFolderStats } from '../utils/format';
import { extensionDisplay, FileIcon } from './FileIcon';

interface ItemBrowserProps {
  items: StorageItem[];
  allItems: StorageItem[];
  section: SidebarSection;
  viewMode: ViewMode;
  selectedIds: Set<string>;
  activeItemId: string | null;
  sortField: SortField;
  sortDirection: SortDirection;
  onSortChange: (field: SortField) => void;
  onToggleSelect: (id: string, additive: boolean) => void;
  onSelectAll: (checked: boolean) => void;
  onOpenItem: (item: StorageItem) => void;
  onFocusItem: (item: StorageItem) => void;
  onToggleStar: (item: StorageItem) => void;
  onDownload: (item: StorageItem) => void;
  onOpenDetails: (item: StorageItem) => void;
  onOpenShare: (item: StorageItem) => void;
  onOpenRename: (item: StorageItem) => void;
  onOpenMove: (ids: string[]) => void;
  onDuplicate: (item: StorageItem) => void;
  onTrash: (ids: string[]) => void;
  onRestore: (ids: string[]) => void;
  onDeletePermanent: (ids: string[]) => void;
  onDropMoveItems: (draggedIds: string[], targetFolderId: string) => void;
  blobUrls: Record<string, string>;
  onRequestThumbnail: (item: StorageItem) => void;
}

function ThumbnailFrame({
  item,
  url,
  onRequest,
}: {
  item: StorageItem;
  url?: string;
  onRequest: (item: StorageItem) => void;
}) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
    if (item.category === 'image' && !url && item.hasBlob) {
      onRequest(item);
    }
  }, [item, url, onRequest]);

  const resolvedUrl = url || item.assetUrl;

  if (item.category === 'image' && resolvedUrl && !failed) {
    return (
      <div className="aspect-[4/3] w-full overflow-hidden rounded-md bg-[#F3F4F6] dark:bg-[#1F2937]">
        <img
          src={resolvedUrl}
          alt={item.name}
          referrerPolicy="no-referrer"
          loading="lazy"
          onError={() => setFailed(true)}
          className="w-full h-full object-cover transition-transform duration-200 group-hover:scale-[1.02]"
        />
      </div>
    );
  }

  return (
    <div className="aspect-[4/3] w-full rounded-md bg-[#F8FAFC] dark:bg-[#161E2E] flex flex-col items-center justify-center gap-2 border border-[#F1F5F9] dark:border-[#1F2937]">
      <FileIcon item={item} size="lg" />
      <span className="font-mono text-[11px] text-[#6B7280] dark:text-[#9CA3AF] tracking-wide">
        {extensionDisplay(item)}
      </span>
    </div>
  );
}

function RowMenu({
  item,
  isTrash,
  onClose,
  onOpenItem,
  onDownload,
  onOpenDetails,
  onOpenShare,
  onOpenRename,
  onOpenMove,
  onDuplicate,
  onToggleStar,
  onTrash,
  onRestore,
  onDeletePermanent,
}: {
  item: StorageItem;
  isTrash: boolean;
  onClose: () => void;
  onOpenItem: (item: StorageItem) => void;
  onDownload: (item: StorageItem) => void;
  onOpenDetails: (item: StorageItem) => void;
  onOpenShare: (item: StorageItem) => void;
  onOpenRename: (item: StorageItem) => void;
  onOpenMove: (ids: string[]) => void;
  onDuplicate: (item: StorageItem) => void;
  onToggleStar: (item: StorageItem) => void;
  onTrash: (ids: string[]) => void;
  onRestore: (ids: string[]) => void;
  onDeletePermanent: (ids: string[]) => void;
}) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) onClose();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [onClose]);

  const btnCls =
    'w-full px-3 py-1.5 flex items-center gap-2.5 text-[13px] text-[#1F2937] dark:text-[#E5E7EB] hover:bg-[#F3F4F6] dark:hover:bg-[#253046] text-left cursor-pointer whitespace-nowrap';

  return (
    <div
      ref={ref}
      onClick={(e) => e.stopPropagation()}
      className="absolute right-2 top-full mt-1 z-40 w-48 py-1.5 bg-[#FFFFFF] dark:bg-[#1A2234] border border-[#E5E7EB] dark:border-[#2C374B] rounded-lg shadow-lg"
    >
      {isTrash ? (
        <>
          <button
            type="button"
            className={btnCls}
            onClick={() => {
              onRestore([item.id]);
              onClose();
            }}
          >
            <RotateCcw className="w-4 h-4 text-[#6B7280]" />
            <span>Restore</span>
          </button>
          <button
            type="button"
            className="w-full px-3 py-1.5 flex items-center gap-2.5 text-[13px] text-[#DC2626] dark:text-[#F87171] hover:bg-[#FEF2F2] dark:hover:bg-[#7F1D1D]/25 text-left cursor-pointer"
            onClick={() => {
              onDeletePermanent([item.id]);
              onClose();
            }}
          >
            <Trash2 className="w-4 h-4" />
            <span>Delete permanently</span>
          </button>
        </>
      ) : (
        <>
          <button
            type="button"
            className={btnCls}
            onClick={() => {
              onOpenItem(item);
              onClose();
            }}
          >
            <Eye className="w-4 h-4 text-[#6B7280]" />
            <span>{item.kind === 'folder' ? 'Open folder' : 'Preview'}</span>
          </button>
          {item.kind === 'file' && (
            <button
              type="button"
              className={btnCls}
              onClick={() => {
                onDownload(item);
                onClose();
              }}
            >
              <Download className="w-4 h-4 text-[#6B7280]" />
              <span>Download</span>
            </button>
          )}
          <button
            type="button"
            className={btnCls}
            onClick={() => {
              onOpenDetails(item);
              onClose();
            }}
          >
            <Info className="w-4 h-4 text-[#6B7280]" />
            <span>Details</span>
          </button>
          <div className="my-1 border-t border-[#F3F4F6] dark:border-[#2C374B]" />
          <button
            type="button"
            className={btnCls}
            onClick={() => {
              onToggleStar(item);
              onClose();
            }}
          >
            <Star
              className={`w-4 h-4 ${
                item.starred ? 'text-[#D97706] fill-[#D97706]' : 'text-[#6B7280]'
              }`}
            />
            <span>{item.starred ? 'Remove star' : 'Star'}</span>
          </button>
          <button
            type="button"
            className={btnCls}
            onClick={() => {
              onOpenShare(item);
              onClose();
            }}
          >
            <Share2 className="w-4 h-4 text-[#6B7280]" />
            <span>Share</span>
          </button>
          <button
            type="button"
            className={btnCls}
            onClick={() => {
              onOpenRename(item);
              onClose();
            }}
          >
            <Pencil className="w-4 h-4 text-[#6B7280]" />
            <span>Rename</span>
          </button>
          <button
            type="button"
            className={btnCls}
            onClick={() => {
              onOpenMove([item.id]);
              onClose();
            }}
          >
            <FolderInput className="w-4 h-4 text-[#6B7280]" />
            <span>Move to</span>
          </button>
          {item.kind === 'file' && (
            <button
              type="button"
              className={btnCls}
              onClick={() => {
                onDuplicate(item);
                onClose();
              }}
            >
              <Copy className="w-4 h-4 text-[#6B7280]" />
              <span>Make a copy</span>
            </button>
          )}
          <div className="my-1 border-t border-[#F3F4F6] dark:border-[#2C374B]" />
          <button
            type="button"
            className="w-full px-3 py-1.5 flex items-center gap-2.5 text-[13px] text-[#DC2626] dark:text-[#F87171] hover:bg-[#FEF2F2] dark:hover:bg-[#7F1D1D]/25 text-left cursor-pointer"
            onClick={() => {
              onTrash([item.id]);
              onClose();
            }}
          >
            <Trash2 className="w-4 h-4" />
            <span>Move to trash</span>
          </button>
        </>
      )}
    </div>
  );
}

export function ItemBrowser({
  items,
  allItems,
  section,
  viewMode,
  selectedIds,
  activeItemId,
  sortField,
  sortDirection,
  onSortChange,
  onToggleSelect,
  onSelectAll,
  onOpenItem,
  onFocusItem,
  onToggleStar,
  onDownload,
  onOpenDetails,
  onOpenShare,
  onOpenRename,
  onOpenMove,
  onDuplicate,
  onTrash,
  onRestore,
  onDeletePermanent,
  onDropMoveItems,
  blobUrls,
  onRequestThumbnail,
}: ItemBrowserProps) {
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const [dropTargetFolderId, setDropTargetFolderId] = useState<string | null>(null);
  const isTrash = section === 'trash';

  const folders = items.filter((item) => item.kind === 'folder');
  const files = items.filter((item) => item.kind === 'file');

  const allSelected = items.length > 0 && items.every((item) => selectedIds.has(item.id));
  const someSelected = selectedIds.size > 0 && !allSelected;

  const isShared = (item: StorageItem) =>
    item.share.linkEnabled || item.share.collaborators.length > 0;

  const handleDragStart = (e: React.DragEvent, item: StorageItem) => {
    const ids = selectedIds.has(item.id) ? Array.from(selectedIds) : [item.id];
    e.dataTransfer.setData('application/x-vaultline-ids', JSON.stringify(ids));
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleFolderDragOver = (e: React.DragEvent, folderId: string) => {
    if (!e.dataTransfer.types.includes('application/x-vaultline-ids')) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    setDropTargetFolderId(folderId);
  };

  const handleFolderDrop = (e: React.DragEvent, folderId: string) => {
    const raw = e.dataTransfer.getData('application/x-vaultline-ids');
    if (!raw) return;
    e.preventDefault();
    e.stopPropagation();
    setDropTargetFolderId(null);
    try {
      const ids = JSON.parse(raw) as string[];
      if (Array.isArray(ids) && ids.length > 0) {
        onDropMoveItems(ids, folderId);
      }
    } catch {
      // Ignore invalid drag payload
    }
  };

  const SortArrow = ({ field }: { field: SortField }) => {
    if (sortField !== field) return null;
    return sortDirection === 'asc' ? (
      <ArrowUp className="w-3.5 h-3.5 inline ml-1" />
    ) : (
      <ArrowDown className="w-3.5 h-3.5 inline ml-1" />
    );
  };

  if (viewMode === 'grid') {
    return (
      <div className="space-y-8">
        {folders.length > 0 && (
          <section>
            <h2 className="text-[13px] font-medium text-[#6B7280] dark:text-[#9CA3AF] mb-3">
              Folders
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5">
              {folders.map((folder) => {
                const stats = getFolderStats(folder.id, allItems);
                const selected = selectedIds.has(folder.id);
                const isDropTarget = dropTargetFolderId === folder.id;
                const totalChildren = stats.fileCount + stats.folderCount;

                return (
                  <div
                    key={folder.id}
                    draggable={!isTrash}
                    onDragStart={(e) => handleDragStart(e, folder)}
                    onDragOver={(e) => !isTrash && handleFolderDragOver(e, folder.id)}
                    onDragLeave={() =>
                      setDropTargetFolderId((prev) => (prev === folder.id ? null : prev))
                    }
                    onDrop={(e) => !isTrash && handleFolderDrop(e, folder.id)}
                    onClick={(e) => {
                      if (e.metaKey || e.ctrlKey) {
                        onToggleSelect(folder.id, true);
                      } else {
                        onFocusItem(folder);
                      }
                    }}
                    onDoubleClick={() => !isTrash && onOpenItem(folder)}
                    className={`group relative flex items-center justify-between gap-3 px-4 py-3.5 rounded-lg border transition-colors cursor-pointer ${
                      isDropTarget
                        ? 'border-[#2563EB] bg-[#EFF6FF] dark:bg-[#1E3A8A]/25'
                        : selected || activeItemId === folder.id
                          ? 'border-[#2563EB]/60 bg-[#EFF6FF]/60 dark:bg-[#1E3A8A]/15'
                          : 'border-[#E5E7EB] dark:border-[#1F2937] bg-[#FFFFFF] dark:bg-[#111827] hover:border-[#D1D5DB] dark:hover:border-[#374151]'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <FileIcon item={folder} size="md" />
                      <div className="min-w-0">
                        <p className="text-[14px] font-medium text-[#111827] dark:text-[#F9FAFB] truncate">
                          {folder.name}
                        </p>
                        <p className="text-[12px] text-[#6B7280] dark:text-[#9CA3AF] tabular-nums">
                          {totalChildren} {totalChildren === 1 ? 'item' : 'items'}
                          {stats.totalSize > 0 ? ` · ${formatBytes(stats.totalSize)}` : ''}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0 relative">
                      {!isTrash && folder.starred && (
                        <Star className="w-3.5 h-3.5 text-[#D97706] fill-[#D97706]" />
                      )}
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setOpenMenuId((prev) => (prev === folder.id ? null : folder.id));
                        }}
                        aria-label={`Actions for ${folder.name}`}
                        className="p-1.5 rounded-md text-[#6B7280] opacity-70 group-hover:opacity-100 hover:bg-[#F3F4F6] dark:hover:bg-[#1F2937] hover:text-[#111827] dark:hover:text-[#F9FAFB] cursor-pointer"
                      >
                        <MoreHorizontal className="w-4 h-4" />
                      </button>

                      {openMenuId === folder.id && (
                        <RowMenu
                          item={folder}
                          isTrash={isTrash}
                          onClose={() => setOpenMenuId(null)}
                          onOpenItem={onOpenItem}
                          onDownload={onDownload}
                          onOpenDetails={onOpenDetails}
                          onOpenShare={onOpenShare}
                          onOpenRename={onOpenRename}
                          onOpenMove={onOpenMove}
                          onDuplicate={onDuplicate}
                          onToggleStar={onToggleStar}
                          onTrash={onTrash}
                          onRestore={onRestore}
                          onDeletePermanent={onDeletePermanent}
                        />
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {files.length > 0 && (
          <section>
            {folders.length > 0 && (
              <h2 className="text-[13px] font-medium text-[#6B7280] dark:text-[#9CA3AF] mb-3">
                Files
              </h2>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {files.map((file) => {
                const selected = selectedIds.has(file.id);
                return (
                  <div
                    key={file.id}
                    draggable={!isTrash}
                    onDragStart={(e) => handleDragStart(e, file)}
                    onClick={(e) => {
                      if (e.metaKey || e.ctrlKey) {
                        onToggleSelect(file.id, true);
                      } else {
                        onFocusItem(file);
                      }
                    }}
                    onDoubleClick={() => !isTrash && onOpenItem(file)}
                    className={`group relative rounded-lg border p-2.5 transition-colors cursor-pointer ${
                      selected || activeItemId === file.id
                        ? 'border-[#2563EB]/70 bg-[#EFF6FF]/40 dark:bg-[#1E3A8A]/15'
                        : 'border-[#E5E7EB] dark:border-[#1F2937] bg-[#FFFFFF] dark:bg-[#111827] hover:border-[#D1D5DB] dark:hover:border-[#374151]'
                    }`}
                  >
                    {/* Selection checkbox overlay */}
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onToggleSelect(file.id, true);
                      }}
                      aria-label={`Select ${file.name}`}
                      className={`absolute top-4 left-4 z-10 w-5 h-5 rounded border flex items-center justify-center transition-opacity cursor-pointer ${
                        selected
                          ? 'bg-[#2563EB] border-[#2563EB] text-white opacity-100'
                          : 'bg-white/90 dark:bg-[#111827]/90 border-[#D1D5DB] dark:border-[#4B5563] opacity-0 group-hover:opacity-100'
                      }`}
                    >
                      {selected && <Check className="w-3.5 h-3.5" strokeWidth={2.5} />}
                    </button>

                    <ThumbnailFrame
                      item={file}
                      url={blobUrls[file.id]}
                      onRequest={onRequestThumbnail}
                    />

                    <div className="pt-2.5 px-0.5 flex items-start justify-between gap-2 relative">
                      <div className="min-w-0">
                        <p
                          className="text-[13.5px] font-medium text-[#111827] dark:text-[#F9FAFB] truncate"
                          title={file.name}
                        >
                          {file.name}
                        </p>
                        <p className="mt-0.5 text-[12px] text-[#6B7280] dark:text-[#9CA3AF] tabular-nums truncate">
                          {extensionDisplay(file)} · {formatBytes(file.size)}
                          {!isTrash && isShared(file) ? ' · Shared' : ''}
                        </p>
                      </div>

                      <div className="flex items-center gap-0.5 shrink-0">
                        {!isTrash && file.starred && (
                          <Star className="w-3.5 h-3.5 text-[#D97706] fill-[#D97706] mr-0.5" />
                        )}
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setOpenMenuId((prev) => (prev === file.id ? null : file.id));
                          }}
                          aria-label={`Actions for ${file.name}`}
                          className="p-1 rounded-md text-[#6B7280] hover:bg-[#F3F4F6] dark:hover:bg-[#1F2937] hover:text-[#111827] dark:hover:text-[#F9FAFB] cursor-pointer"
                        >
                          <MoreHorizontal className="w-4 h-4" />
                        </button>
                      </div>

                      {openMenuId === file.id && (
                        <RowMenu
                          item={file}
                          isTrash={isTrash}
                          onClose={() => setOpenMenuId(null)}
                          onOpenItem={onOpenItem}
                          onDownload={onDownload}
                          onOpenDetails={onOpenDetails}
                          onOpenShare={onOpenShare}
                          onOpenRename={onOpenRename}
                          onOpenMove={onOpenMove}
                          onDuplicate={onDuplicate}
                          onToggleStar={onToggleStar}
                          onTrash={onTrash}
                          onRestore={onRestore}
                          onDeletePermanent={onDeletePermanent}
                        />
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}
      </div>
    );
  }

  // High-density List View
  return (
    <div className="w-full overflow-x-auto border border-[#E5E7EB] dark:border-[#1F2937] rounded-lg bg-[#FFFFFF] dark:bg-[#111827]">
      <table className="w-full border-collapse text-left min-w-[640px]">
        <thead>
          <tr className="h-10 border-b border-[#E5E7EB] dark:border-[#1F2937] text-[12px] font-medium text-[#6B7280] dark:text-[#9CA3AF]">
            <th className="w-10 pl-4 pr-2">
              <button
                type="button"
                role="checkbox"
                aria-checked={allSelected ? true : someSelected ? 'mixed' : false}
                aria-label="Select all items"
                onClick={() => onSelectAll(!allSelected)}
                className={`w-4 h-4 rounded border flex items-center justify-center cursor-pointer transition-colors ${
                  allSelected || someSelected
                    ? 'bg-[#2563EB] border-[#2563EB] text-white'
                    : 'border-[#D1D5DB] dark:border-[#4B5563] hover:border-[#9CA3AF]'
                }`}
              >
                {allSelected && <Check className="w-3 h-3" strokeWidth={3} />}
                {someSelected && <span className="w-2 h-0.5 bg-white rounded-full" />}
              </button>
            </th>
            <th className="py-2 pr-4">
              <button
                type="button"
                onClick={() => onSortChange('name')}
                className="hover:text-[#111827] dark:hover:text-[#F9FAFB] cursor-pointer whitespace-nowrap"
              >
                Name
                <SortArrow field="name" />
              </button>
            </th>
            <th className="py-2 pr-4 w-32">
              <button
                type="button"
                onClick={() => onSortChange('category')}
                className="hover:text-[#111827] dark:hover:text-[#F9FAFB] cursor-pointer whitespace-nowrap"
              >
                Type
                <SortArrow field="category" />
              </button>
            </th>
            <th className="py-2 pr-4 w-36">
              <button
                type="button"
                onClick={() => onSortChange('updatedAt')}
                className="hover:text-[#111827] dark:hover:text-[#F9FAFB] cursor-pointer whitespace-nowrap"
              >
                Modified
                <SortArrow field="updatedAt" />
              </button>
            </th>
            <th className="py-2 pr-4 w-28 text-right">
              <button
                type="button"
                onClick={() => onSortChange('size')}
                className="hover:text-[#111827] dark:hover:text-[#F9FAFB] cursor-pointer whitespace-nowrap"
              >
                Size
                <SortArrow field="size" />
              </button>
            </th>
            <th className="w-28 pr-3 text-right">
              <span className="sr-only">Actions</span>
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-[#F3F4F6] dark:divide-[#1F2937]">
          {items.map((item) => {
            const selected = selectedIds.has(item.id);
            const isDropTarget = item.kind === 'folder' && dropTargetFolderId === item.id;
            const folderStats =
              item.kind === 'folder' ? getFolderStats(item.id, allItems) : null;

            return (
              <tr
                key={item.id}
                draggable={!isTrash}
                onDragStart={(e) => handleDragStart(e, item)}
                onDragOver={(e) =>
                  item.kind === 'folder' && !isTrash && handleFolderDragOver(e, item.id)
                }
                onDragLeave={() =>
                  item.kind === 'folder' &&
                  setDropTargetFolderId((prev) => (prev === item.id ? null : prev))
                }
                onDrop={(e) =>
                  item.kind === 'folder' && !isTrash && handleFolderDrop(e, item.id)
                }
                onClick={(e) => {
                  if (e.metaKey || e.ctrlKey) {
                    onToggleSelect(item.id, true);
                  } else {
                    onFocusItem(item);
                  }
                }}
                onDoubleClick={() => !isTrash && onOpenItem(item)}
                className={`group h-11 transition-colors cursor-pointer ${
                  isDropTarget
                    ? 'bg-[#EFF6FF] dark:bg-[#1E3A8A]/30'
                    : selected || activeItemId === item.id
                      ? 'bg-[#EFF6FF]/60 dark:bg-[#1E3A8A]/15'
                      : 'hover:bg-[#F9FAFB] dark:hover:bg-[#161E2E]'
                }`}
              >
                <td className="pl-4 pr-2">
                  <button
                    type="button"
                    role="checkbox"
                    aria-checked={selected}
                    aria-label={`Select ${item.name}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      onToggleSelect(item.id, true);
                    }}
                    className={`w-4 h-4 rounded border flex items-center justify-center cursor-pointer transition-colors ${
                      selected
                        ? 'bg-[#2563EB] border-[#2563EB] text-white'
                        : 'border-[#D1D5DB] dark:border-[#4B5563] opacity-50 group-hover:opacity-100'
                    }`}
                  >
                    {selected && <Check className="w-3 h-3" strokeWidth={3} />}
                  </button>
                </td>
                <td className="py-2 pr-4">
                  <div className="flex items-center gap-3 min-w-0">
                    <FileIcon item={item} size="md" />
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        if (!isTrash) onOpenItem(item);
                        else onFocusItem(item);
                      }}
                      className="text-[14px] font-medium text-[#111827] dark:text-[#F9FAFB] hover:text-[#2563EB] dark:hover:text-[#60A5FA] truncate text-left cursor-pointer"
                      title={item.name}
                    >
                      {item.name}
                    </button>
                    {!isTrash && isShared(item) && (
                      <Users
                        className="w-3.5 h-3.5 text-[#6B7280] dark:text-[#9CA3AF] shrink-0"
                        aria-label="Shared"
                      />
                    )}
                  </div>
                </td>
                <td className="py-2 pr-4 text-[13px] text-[#6B7280] dark:text-[#9CA3AF] font-mono whitespace-nowrap">
                  {extensionDisplay(item)}
                </td>
                <td className="py-2 pr-4 text-[13px] text-[#6B7280] dark:text-[#9CA3AF] tabular-nums whitespace-nowrap">
                  {formatRelativeDate(isTrash && item.trashedAt ? item.trashedAt : item.updatedAt)}
                </td>
                <td className="py-2 pr-4 text-[13px] text-[#6B7280] dark:text-[#9CA3AF] font-mono tabular-nums text-right whitespace-nowrap">
                  {item.kind === 'folder' && folderStats
                    ? folderStats.totalSize > 0
                      ? formatBytes(folderStats.totalSize)
                      : '—'
                    : formatBytes(item.size)}
                </td>
                <td className="pr-3 text-right relative">
                  <div className="inline-flex items-center justify-end gap-0.5">
                    {!isTrash && (
                      <>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onToggleStar(item);
                          }}
                          aria-label={item.starred ? `Unstar ${item.name}` : `Star ${item.name}`}
                          className={`p-1.5 rounded-md transition-opacity cursor-pointer hover:bg-[#E5E7EB]/60 dark:hover:bg-[#1F2937] ${
                            item.starred
                              ? 'opacity-100 text-[#D97706]'
                              : 'opacity-0 group-hover:opacity-100 text-[#6B7280]'
                          }`}
                        >
                          <Star
                            className={`w-3.5 h-3.5 ${item.starred ? 'fill-[#D97706]' : ''}`}
                          />
                        </button>
                        {item.kind === 'file' && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onDownload(item);
                            }}
                            aria-label={`Download ${item.name}`}
                            className="p-1.5 rounded-md opacity-0 group-hover:opacity-100 text-[#6B7280] hover:text-[#111827] dark:hover:text-[#F9FAFB] hover:bg-[#E5E7EB]/60 dark:hover:bg-[#1F2937] transition-opacity cursor-pointer"
                          >
                            <Download className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </>
                    )}
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setOpenMenuId((prev) => (prev === item.id ? null : item.id));
                      }}
                      aria-label={`Actions for ${item.name}`}
                      className="p-1.5 rounded-md text-[#6B7280] hover:text-[#111827] dark:hover:text-[#F9FAFB] hover:bg-[#E5E7EB]/60 dark:hover:bg-[#1F2937] cursor-pointer"
                    >
                      <MoreHorizontal className="w-4 h-4" />
                    </button>
                  </div>

                  {openMenuId === item.id && (
                    <RowMenu
                      item={item}
                      isTrash={isTrash}
                      onClose={() => setOpenMenuId(null)}
                      onOpenItem={onOpenItem}
                      onDownload={onDownload}
                      onOpenDetails={onOpenDetails}
                      onOpenShare={onOpenShare}
                      onOpenRename={onOpenRename}
                      onOpenMove={onOpenMove}
                      onDuplicate={onDuplicate}
                      onToggleStar={onToggleStar}
                      onTrash={onTrash}
                      onRestore={onRestore}
                      onDeletePermanent={onDeletePermanent}
                    />
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
