import { useEffect, useState } from 'react';
import { Download, Eye, KeyRound, Lock, RotateCcw, Trash2 } from 'lucide-react';
import { estimateAvailableStorage } from '../services/storageDb';
import type { FileCategory, StorageItem } from '../types/storage';
import {
  categoryLabel,
  DEFAULT_QUOTA_BYTES,
  formatBytes,
  formatRelativeDate,
} from '../utils/format';
import { FileIcon } from './FileIcon';

interface StorageViewProps {
  items: StorageItem[];
  keepDownloadsInsideVault: boolean;
  onToggleKeepDownloadsInside: () => void;
  onOpenChangePassword: () => void;
  onLockVault: () => void;
  onPreview: (item: StorageItem) => void;
  onTrash: (ids: string[]) => void;
  onEmptyTrash: () => void;
  onExportManifest: () => void;
  onRequestResetWorkspace: () => void;
}

const CATEGORY_COLORS: Record<FileCategory, string> = {
  image: '#2563EB',
  document: '#0F766E',
  video: '#D97706',
  audio: '#4F46E5',
  code: '#475569',
  archive: '#B45309',
  app: '#7C3AED',
  other: '#94A3B8',
};

export function StorageView({
  items,
  keepDownloadsInsideVault,
  onToggleKeepDownloadsInside,
  onOpenChangePassword,
  onLockVault,
  onPreview,
  onTrash,
  onEmptyTrash,
  onExportManifest,
  onRequestResetWorkspace,
}: StorageViewProps) {
  const [deviceFreeBytes, setDeviceFreeBytes] = useState<number | null>(null);

  useEffect(() => {
    let active = true;
    void estimateAvailableStorage().then((est) => {
      if (active) setDeviceFreeBytes(est.available);
    });
    return () => {
      active = false;
    };
  }, [items.length]);

  const activeFiles = items.filter((item) => item.kind === 'file' && !item.trashed);
  const trashedFiles = items.filter((item) => item.kind === 'file' && item.trashed);
  const trashedTotal = trashedFiles.reduce((acc, item) => acc + item.size, 0);
  const activeTotal = activeFiles.reduce((acc, item) => acc + item.size, 0);
  const totalUsed = activeTotal + trashedTotal;
  const usagePercent = Math.min(100, (totalUsed / DEFAULT_QUOTA_BYTES) * 100);

  const byCategory = new Map<FileCategory, { bytes: number; count: number }>();
  for (const file of activeFiles) {
    const entry = byCategory.get(file.category) ?? { bytes: 0, count: 0 };
    entry.bytes += file.size;
    entry.count += 1;
    byCategory.set(file.category, entry);
  }

  const breakdown = Array.from(byCategory.entries())
    .map(([category, data]) => ({
      category,
      label: categoryLabel(category),
      bytes: data.bytes,
      count: data.count,
      color: CATEGORY_COLORS[category],
      percent: totalUsed > 0 ? (data.bytes / totalUsed) * 100 : 0,
    }))
    .sort((a, b) => b.bytes - a.bytes);

  const largestFiles = [...activeFiles]
    .sort((a, b) => b.size - a.size)
    .slice(0, 8);

  return (
    <div className="max-w-5xl space-y-8">
      {/* Header summary */}
      <div className="pb-6 border-b border-[#E5E7EB] dark:border-[#1F2937]">
        <h1 className="font-display text-2xl font-semibold tracking-[-0.02em] text-[#111827] dark:text-[#F9FAFB]">
          Storage overview
        </h1>
        <p className="mt-1 text-sm text-[#6B7280] dark:text-[#9CA3AF]">
          Your private 1 TB vault quota is isolated inside this app.
          {deviceFreeBytes !== null
            ? ` Available on this device right now: ${formatBytes(deviceFreeBytes)}.`
            : ' Actual file capacity depends on your device or browser storage limit.'}
        </p>

        <div className="mt-6 flex flex-wrap items-baseline justify-between gap-4">
          <div className="flex items-baseline gap-2.5">
            <span className="font-display text-3xl font-semibold tabular-nums text-[#111827] dark:text-[#F9FAFB]">
              {formatBytes(totalUsed)}
            </span>
            <span className="text-sm text-[#6B7280] dark:text-[#9CA3AF] tabular-nums">
              of {formatBytes(DEFAULT_QUOTA_BYTES)} allocated ({usagePercent.toFixed(1)}%)
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onExportManifest}
              className="h-9 px-3.5 rounded-lg border border-[#E5E7EB] dark:border-[#1F2937] bg-[#FFFFFF] dark:bg-[#111827] text-[13px] font-medium text-[#111827] dark:text-[#F9FAFB] hover:bg-[#F3F4F6] dark:hover:bg-[#1F2937] flex items-center gap-2 cursor-pointer whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export index</span>
            </button>
            <button
              type="button"
              onClick={onRequestResetWorkspace}
              className="h-9 px-3.5 rounded-lg border border-[#E5E7EB] dark:border-[#1F2937] bg-[#FFFFFF] dark:bg-[#111827] text-[13px] font-medium text-[#4B5563] dark:text-[#D1D5DB] hover:bg-[#F3F4F6] dark:hover:bg-[#1F2937] flex items-center gap-2 cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset workspace</span>
            </button>
          </div>
        </div>

        {/* Stacked usage bar */}
        <div className="mt-4 h-3 w-full rounded-full bg-[#E5E7EB] dark:bg-[#1F2937] overflow-hidden flex">
          {breakdown.map((seg) => (
            <div
              key={seg.category}
              title={`${seg.label}: ${formatBytes(seg.bytes)}`}
              style={{
                width: `${Math.max((seg.bytes / DEFAULT_QUOTA_BYTES) * 100, 0.8)}%`,
                backgroundColor: seg.color,
              }}
              className="h-full first:rounded-l-full transition-all duration-300"
            />
          ))}
          {trashedTotal > 0 && (
            <div
              title={`Trash: ${formatBytes(trashedTotal)}`}
              style={{
                width: `${Math.max((trashedTotal / DEFAULT_QUOTA_BYTES) * 100, 0.5)}%`,
              }}
              className="h-full bg-[#DC2626]/65"
            />
          )}
        </div>

        {/* Category breakdown row */}
        <div className="mt-5 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-x-6 gap-y-4">
          {breakdown.map((seg) => (
            <div key={seg.category} className="space-y-0.5">
              <div className="flex items-center gap-2 text-[13px] text-[#374151] dark:text-[#D1D5DB]">
                <span
                  className="w-2.5 h-2.5 rounded-sm shrink-0"
                  style={{ backgroundColor: seg.color }}
                  aria-hidden="true"
                />
                <span>{seg.label}</span>
              </div>
              <p className="text-[13px] font-mono tabular-nums text-[#111827] dark:text-[#F9FAFB] pl-4.5">
                {formatBytes(seg.bytes)}
                <span className="text-[#6B7280] dark:text-[#9CA3AF] font-sans ml-1.5">
                  · {seg.count} {seg.count === 1 ? 'file' : 'files'}
                </span>
              </p>
            </div>
          ))}
          {trashedTotal > 0 && (
            <div className="space-y-0.5">
              <div className="flex items-center gap-2 text-[13px] text-[#374151] dark:text-[#D1D5DB]">
                <span
                  className="w-2.5 h-2.5 rounded-sm bg-[#DC2626]/65 shrink-0"
                  aria-hidden="true"
                />
                <span>Trash</span>
              </div>
              <p className="text-[13px] font-mono tabular-nums text-[#111827] dark:text-[#F9FAFB] pl-4.5">
                {formatBytes(trashedTotal)}
                <button
                  type="button"
                  onClick={onEmptyTrash}
                  className="ml-2 font-sans text-[12px] text-[#DC2626] dark:text-[#F87171] hover:underline cursor-pointer"
                >
                  Empty
                </button>
              </p>
            </div>
          )}
        </div>
        {/* Vault isolation & security */}
        <div className="mt-6 pt-5 border-t border-[#F3F4F6] dark:border-[#1F2937] space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-[14px] font-medium text-[#111827] dark:text-[#F9FAFB]">
                Keep downloads inside vault
              </p>
              <p className="text-[12.5px] text-[#6B7280] dark:text-[#9CA3AF]">
                When enabled, downloading any file saves a copy into your private “Vault Downloads” folder instead of device storage.
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={keepDownloadsInsideVault}
              onClick={onToggleKeepDownloadsInside}
              className={`relative w-10 h-5.5 rounded-full transition-colors cursor-pointer shrink-0 ${
                keepDownloadsInsideVault ? 'bg-[#2563EB]' : 'bg-[#D1D5DB] dark:bg-[#374151]'
              }`}
            >
              <span
                className={`block w-4 h-4 rounded-full bg-white shadow-sm transform transition-transform mt-[3px] ${
                  keepDownloadsInsideVault ? 'translate-x-[21px]' : 'translate-x-[3px]'
                }`}
              />
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onOpenChangePassword}
              className="h-9 px-3.5 rounded-lg border border-[#E5E7EB] dark:border-[#1F2937] bg-[#FFFFFF] dark:bg-[#111827] text-[13px] font-medium text-[#111827] dark:text-[#F9FAFB] hover:bg-[#F3F4F6] dark:hover:bg-[#1F2937] flex items-center gap-2 cursor-pointer whitespace-nowrap"
            >
              <KeyRound className="w-3.5 h-3.5 text-[#6B7280]" />
              <span>Change password</span>
            </button>
            <button
              type="button"
              onClick={onLockVault}
              className="h-9 px-3.5 rounded-lg border border-[#E5E7EB] dark:border-[#1F2937] bg-[#FFFFFF] dark:bg-[#111827] text-[13px] font-medium text-[#111827] dark:text-[#F9FAFB] hover:bg-[#F3F4F6] dark:hover:bg-[#1F2937] flex items-center gap-2 cursor-pointer whitespace-nowrap"
            >
              <Lock className="w-3.5 h-3.5 text-[#6B7280]" />
              <span>Lock vault now</span>
            </button>
          </div>
        </div>
      </div>

      {/* Largest files */}
      <section>
        <h2 className="text-[15px] font-display font-semibold text-[#111827] dark:text-[#F9FAFB] mb-3">
          Largest files
        </h2>

        {largestFiles.length === 0 ? (
          <div className="py-12 text-center border border-[#E5E7EB] dark:border-[#1F2937] rounded-lg bg-[#FFFFFF] dark:bg-[#111827]">
            <p className="text-sm text-[#6B7280] dark:text-[#9CA3AF]">
              No active files are using storage right now.
            </p>
          </div>
        ) : (
          <div className="border border-[#E5E7EB] dark:border-[#1F2937] rounded-lg bg-[#FFFFFF] dark:bg-[#111827] overflow-x-auto">
            <table className="w-full border-collapse text-left min-w-[560px]">
              <thead>
                <tr className="h-10 border-b border-[#E5E7EB] dark:border-[#1F2937] text-[12px] font-medium text-[#6B7280] dark:text-[#9CA3AF]">
                  <th className="py-2 pl-4 pr-3">File</th>
                  <th className="py-2 pr-3 w-36">Modified</th>
                  <th className="py-2 pr-4 w-28 text-right">Size</th>
                  <th className="py-2 pr-4 w-24 text-right">
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F3F4F6] dark:divide-[#1F2937]">
                {largestFiles.map((file) => (
                  <tr
                    key={file.id}
                    className="h-11 hover:bg-[#F9FAFB] dark:hover:bg-[#161E2E] transition-colors"
                  >
                    <td className="py-2 pl-4 pr-3">
                      <button
                        type="button"
                        onClick={() => onPreview(file)}
                        className="flex items-center gap-3 min-w-0 text-left cursor-pointer group"
                      >
                        <FileIcon item={file} size="md" />
                        <span className="text-[14px] font-medium text-[#111827] dark:text-[#F9FAFB] group-hover:text-[#2563EB] dark:group-hover:text-[#60A5FA] truncate">
                          {file.name}
                        </span>
                      </button>
                    </td>
                    <td className="py-2 pr-3 text-[13px] text-[#6B7280] dark:text-[#9CA3AF] tabular-nums">
                      {formatRelativeDate(file.updatedAt)}
                    </td>
                    <td className="py-2 pr-4 text-[13px] font-mono tabular-nums text-right text-[#111827] dark:text-[#F9FAFB]">
                      {formatBytes(file.size)}
                    </td>
                    <td className="py-2 pr-4 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => onPreview(file)}
                          aria-label={`Preview ${file.name}`}
                          className="p-1.5 rounded-md text-[#6B7280] hover:text-[#111827] dark:hover:text-[#F9FAFB] hover:bg-[#E5E7EB]/60 dark:hover:bg-[#1F2937] cursor-pointer"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onTrash([file.id])}
                          aria-label={`Move ${file.name} to trash`}
                          className="p-1.5 rounded-md text-[#6B7280] hover:text-[#DC2626] dark:hover:text-[#F87171] hover:bg-[#FEF2F2] dark:hover:bg-[#7F1D1D]/20 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
