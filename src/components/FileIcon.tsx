import {
  File,
  FileArchive,
  FileAudio,
  FileCode2,
  FileImage,
  FileSpreadsheet,
  FileText,
  FileVideo,
  Folder,
  Package,
} from 'lucide-react';
import type { StorageItem } from '../types/storage';

interface FileIconProps {
  item: Pick<StorageItem, 'kind' | 'category' | 'extension'>;
  size?: 'sm' | 'md' | 'lg';
}

export function FileIcon({ item, size = 'md' }: FileIconProps) {
  const iconSize = size === 'sm' ? 'w-4 h-4' : size === 'lg' ? 'w-7 h-7' : 'w-[18px] h-[18px]';

  if (item.kind === 'folder') {
    return (
      <Folder
        className={`${iconSize} text-[#2563EB] dark:text-[#60A5FA] fill-[#2563EB]/12 dark:fill-[#60A5FA]/15 shrink-0`}
        strokeWidth={1.75}
      />
    );
  }

  const ext = item.extension.toLowerCase();

  if (ext === 'csv' || ext === 'xls' || ext === 'xlsx') {
    return <FileSpreadsheet className={`${iconSize} text-[#15803D] dark:text-[#4ADE80] shrink-0`} strokeWidth={1.75} />;
  }

  switch (item.category) {
    case 'image':
      return <FileImage className={`${iconSize} text-[#0284C7] dark:text-[#38BDF8] shrink-0`} strokeWidth={1.75} />;
    case 'video':
      return <FileVideo className={`${iconSize} text-[#B45309] dark:text-[#FBBF24] shrink-0`} strokeWidth={1.75} />;
    case 'audio':
      return <FileAudio className={`${iconSize} text-[#4338CA] dark:text-[#818CF8] shrink-0`} strokeWidth={1.75} />;
    case 'code':
      return <FileCode2 className={`${iconSize} text-[#334155] dark:text-[#CBD5E1] shrink-0`} strokeWidth={1.75} />;
    case 'archive':
      return <FileArchive className={`${iconSize} text-[#9A3412] dark:text-[#FB923C] shrink-0`} strokeWidth={1.75} />;
    case 'app':
      return <Package className={`${iconSize} text-[#7C3AED] dark:text-[#A78BFA] shrink-0`} strokeWidth={1.75} />;
    case 'document':
      return <FileText className={`${iconSize} text-[#475569] dark:text-[#94A3B8] shrink-0`} strokeWidth={1.75} />;
    default:
      return <File className={`${iconSize} text-[#64748B] dark:text-[#94A3B8] shrink-0`} strokeWidth={1.75} />;
  }
}

export function extensionDisplay(item: StorageItem): string {
  if (item.kind === 'folder') return 'Folder';
  if (item.extension) return item.extension.toUpperCase();
  return 'File';
}
