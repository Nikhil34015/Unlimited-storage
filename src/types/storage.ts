export type ItemKind = 'folder' | 'file';

export type FileCategory =
  | 'image'
  | 'document'
  | 'video'
  | 'audio'
  | 'code'
  | 'archive'
  | 'app'
  | 'other';

export type ShareAccess = 'view' | 'edit';

export interface Collaborator {
  id: string;
  name: string;
  email: string;
  access: ShareAccess;
}

export interface ShareSettings {
  linkEnabled: boolean;
  linkAccess: ShareAccess;
  shareUrl: string;
  collaborators: Collaborator[];
}

export interface ActivityEntry {
  id: string;
  action: string;
  timestamp: number;
  detail?: string;
}

export interface StorageItem {
  id: string;
  name: string;
  kind: ItemKind;
  parentId: string | null;
  mimeType: string;
  extension: string;
  category: FileCategory;
  size: number;
  createdAt: number;
  updatedAt: number;
  lastOpenedAt: number | null;
  starred: boolean;
  trashed: boolean;
  trashedAt: number | null;
  description: string;
  tags: string[];
  owner: string;
  /** Optional static URL for pre-bundled generated images when no IndexedDB blob is stored. */
  assetUrl?: string;
  /** True when the file content is stored as a real Blob in IndexedDB. */
  hasBlob: boolean;
  /** True when large files are split into 4 MB IndexedDB chunks to prevent RAM stalls. */
  isChunked?: boolean;
  chunkCount?: number;
  chunkSize?: number;
  width?: number;
  height?: number;
  share: ShareSettings;
  activity: ActivityEntry[];
}

export type SidebarSection =
  | 'files'
  | 'recent'
  | 'starred'
  | 'shared'
  | 'trash'
  | 'storage';

export type SortField = 'name' | 'updatedAt' | 'size' | 'category';
export type SortDirection = 'asc' | 'desc';
export type ViewMode = 'list' | 'grid';
export type TypeFilter = 'all' | 'document' | 'image' | 'media' | 'code' | 'app' | 'archive';

export interface UploadTask {
  id: string;
  name: string;
  size: number;
  bytesLoaded?: number;
  progress: number;
  status: 'uploading' | 'done' | 'error' | 'canceled';
  error?: string;
}

export interface ToastMessage {
  id: string;
  text: string;
  kind: 'info' | 'success' | 'error';
}
