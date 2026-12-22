import type { FileCategory, StorageItem } from '../types/storage';

export const DEFAULT_QUOTA_BYTES = 1 * 1024 * 1024 * 1024 * 1024; // 1 TB

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB', 'TB'];
  const exp = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  const value = bytes / Math.pow(1024, exp);
  const decimals = exp === 0 || Number.isInteger(value) || value >= 100 ? 0 : 1;
  return `${value.toFixed(decimals)} ${units[exp]}`;
}

export function formatRelativeDate(timestamp: number): string {
  const now = Date.now();
  const diffMs = now - timestamp;
  const diffSec = Math.floor(diffMs / 1000);
  if (diffSec < 60) return 'Just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHours = Math.floor(diffMin / 60);
  if (diffHours < 24) return `${diffHours}h ago`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays === 1) return 'Yesterday';
  if (diffDays < 7) return `${diffDays}d ago`;
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: new Date(timestamp).getFullYear() !== new Date(now).getFullYear() ? 'numeric' : undefined,
  }).format(new Date(timestamp));
}

export function formatFullDate(timestamp: number): string {
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(new Date(timestamp));
}

export function getExtension(filename: string): string {
  const idx = filename.lastIndexOf('.');
  if (idx <= 0 || idx === filename.length - 1) return '';
  return filename.slice(idx + 1).toLowerCase();
}

export function classifyFile(name: string, mimeType: string): FileCategory {
  const ext = getExtension(name);
  const mime = (mimeType || '').toLowerCase();

  if (mime.startsWith('image/') || ['jpg', 'jpeg', 'png', 'gif', 'webp', 'svg', 'bmp', 'avif', 'heic'].includes(ext)) {
    return 'image';
  }
  if (mime.startsWith('video/') || ['mp4', 'webm', 'mov', 'mkv', 'avi', 'm4v'].includes(ext)) {
    return 'video';
  }
  if (mime.startsWith('audio/') || ['mp3', 'wav', 'ogg', 'm4a', 'flac', 'aac'].includes(ext)) {
    return 'audio';
  }
  if (
    ['apk', 'xapk', 'aab', 'apkm', 'ipa', 'exe', 'msi', 'dmg', 'pkg', 'deb', 'rpm', 'appimage'].includes(ext) ||
    mime === 'application/vnd.android.package-archive'
  ) {
    return 'app';
  }
  if (['zip', 'tar', 'gz', 'rar', '7z', 'bz2'].includes(ext) || mime.includes('zip') || mime.includes('archive')) {
    return 'archive';
  }
  if (
    ['js', 'jsx', 'ts', 'tsx', 'json', 'html', 'css', 'scss', 'py', 'go', 'rs', 'java', 'c', 'cpp', 'sh', 'yaml', 'yml', 'xml', 'sql', 'toml'].includes(ext) ||
    mime === 'application/json' ||
    mime === 'text/javascript'
  ) {
    return 'code';
  }
  if (
    ['pdf', 'doc', 'docx', 'txt', 'md', 'rtf', 'csv', 'xls', 'xlsx', 'ppt', 'pptx', 'odt', 'pages'].includes(ext) ||
    mime === 'application/pdf' ||
    mime.startsWith('text/')
  ) {
    return 'document';
  }
  return 'other';
}

export function isEditableTextFile(item: Pick<StorageItem, 'extension' | 'mimeType'>): boolean {
  const textExts = new Set([
    'txt', 'md', 'markdown', 'json', 'csv', 'tsv', 'js', 'jsx', 'ts', 'tsx',
    'css', 'scss', 'html', 'xml', 'yaml', 'yml', 'toml', 'sql', 'sh', 'py',
    'log', 'ini', 'env', 'svg',
  ]);
  if (textExts.has(item.extension.toLowerCase())) return true;
  return item.mimeType.startsWith('text/') || item.mimeType === 'application/json';
}

export function categoryLabel(category: FileCategory): string {
  switch (category) {
    case 'image':
      return 'Images';
    case 'document':
      return 'Documents';
    case 'video':
      return 'Videos';
    case 'audio':
      return 'Audio';
    case 'code':
      return 'Code & data';
    case 'archive':
      return 'Archives';
    case 'app':
      return 'Apps';
    default:
      return 'Other';
  }
}

export function generateId(prefix = 'item'): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID().slice(0, 12)}`;
  }
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

export function makeShareUrl(id: string): string {
  const base = typeof window !== 'undefined' ? window.location.origin : 'https://vaultline.app';
  return `${base}/#share/${id}`;
}

export function deduplicateName(name: string, existingNames: Set<string>): string {
  if (!existingNames.has(name.toLowerCase())) return name;
  const ext = getExtension(name);
  const stem = ext ? name.slice(0, -(ext.length + 1)) : name;
  let counter = 2;
  while (counter < 999) {
    const candidate = ext ? `${stem} (${counter}).${ext}` : `${stem} (${counter})`;
    if (!existingNames.has(candidate.toLowerCase())) return candidate;
    counter += 1;
  }
  return `${stem}-${Date.now()}${ext ? `.${ext}` : ''}`;
}

export function getFolderPath(
  folderId: string | null,
  itemMap: Map<string, StorageItem>,
): StorageItem[] {
  const path: StorageItem[] = [];
  const seen = new Set<string>();
  let curr = folderId;
  while (curr && !seen.has(curr)) {
    seen.add(curr);
    const node = itemMap.get(curr);
    if (!node) break;
    path.unshift(node);
    curr = node.parentId;
  }
  return path;
}

export function getFolderStats(
  folderId: string,
  allItems: StorageItem[],
): { fileCount: number; folderCount: number; totalSize: number } {
  const childMap = new Map<string, StorageItem[]>();
  for (const item of allItems) {
    if (item.trashed || !item.parentId) continue;
    const list = childMap.get(item.parentId) ?? [];
    list.push(item);
    childMap.set(item.parentId, list);
  }
  let fileCount = 0;
  let folderCount = 0;
  let totalSize = 0;
  const queue = [folderId];
  const visited = new Set<string>();

  while (queue.length > 0) {
    const curr = queue.shift()!;
    if (visited.has(curr)) continue;
    visited.add(curr);
    const children = childMap.get(curr) ?? [];
    for (const child of children) {
      if (child.kind === 'folder') {
        folderCount += 1;
        queue.push(child.id);
      } else {
        fileCount += 1;
        totalSize += child.size;
      }
    }
  }
  return { fileCount, folderCount, totalSize };
}

export function isDescendantOf(
  candidateId: string,
  ancestorId: string,
  itemMap: Map<string, StorageItem>,
): boolean {
  let curr: string | null = candidateId;
  const seen = new Set<string>();
  while (curr && !seen.has(curr)) {
    if (curr === ancestorId) return true;
    seen.add(curr);
    curr = itemMap.get(curr)?.parentId ?? null;
  }
  return false;
}
