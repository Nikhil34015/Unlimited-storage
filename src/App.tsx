/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowUpDown,
  Download,
  FolderInput,
  FolderOpen,
  FolderPlus,
  RotateCcw,
  Star,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { DetailsDrawer } from './components/DetailsDrawer';
import { ItemBrowser } from './components/ItemBrowser';
import { LockScreen } from './components/LockScreen';
import {
  ChangePasswordModal,
  ConfirmModal,
  DownloadUrlModal,
  MoveModal,
  NameModal,
  NewDocumentModal,
  ShareModal,
} from './components/Modals';
import { PreviewModal } from './components/PreviewModal';
import { Sidebar } from './components/Sidebar';
import { StorageView } from './components/StorageView';
import { TopBar } from './components/TopBar';
import { UploadQueue } from './components/UploadQueue';
import {
  hasVaultPassword,
  loadVaultSettings,
  saveVaultSettings,
} from './services/vaultAuth';
import {
  buildManifestJson,
  deleteItemsPermanently,
  friendlyStorageError,
  getBlob,
  initializeWorkspace,
  readImageDimensions,
  resetWorkspace,
  saveItem,
  saveItems,
  saveItemWithBlob,
  saveItemWithBlobChunked,
} from './services/storageDb';
import type {
  ShareSettings,
  SidebarSection,
  SortDirection,
  SortField,
  StorageItem,
  ToastMessage,
  TypeFilter,
  UploadTask,
  ViewMode,
} from './types/storage';
import {
  classifyFile,
  deduplicateName,
  generateId,
  getExtension,
  getFolderPath,
  isDescendantOf,
  makeShareUrl,
} from './utils/format';

type ModalState =
  | { type: 'none' }
  | { type: 'new-folder' }
  | { type: 'new-doc' }
  | { type: 'download-url' }
  | { type: 'rename'; item: StorageItem }
  | { type: 'move'; ids: string[] }
  | { type: 'share'; item: StorageItem }
  | { type: 'change-password' }
  | { type: 'confirm-delete'; ids: string[] }
  | { type: 'confirm-empty-trash' }
  | { type: 'confirm-reset' };

function getInitialTheme(): 'light' | 'dark' {
  if (typeof window === 'undefined') return 'light';
  try {
    return localStorage.getItem('vaultline_theme') === 'dark' ? 'dark' : 'light';
  } catch {
    return 'light';
  }
}

function getInitialViewMode(): ViewMode {
  if (typeof window === 'undefined') return 'list';
  try {
    return localStorage.getItem('vaultline_view') === 'grid' ? 'grid' : 'list';
  } catch {
    return 'list';
  }
}

const FILTER_TABS: Array<{ id: TypeFilter; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'document', label: 'Documents' },
  { id: 'image', label: 'Images' },
  { id: 'media', label: 'Media' },
  { id: 'code', label: 'Code' },
  { id: 'app', label: 'Apps' },
];

export default function App() {
  const [authState, setAuthState] = useState<'setup' | 'locked' | 'unlocked'>(() =>
    hasVaultPassword() ? 'locked' : 'setup',
  );
  const [keepDownloadsInsideVault, setKeepDownloadsInsideVault] = useState<boolean>(
    () => loadVaultSettings().keepDownloadsInsideVault,
  );
  const [items, setItems] = useState<StorageItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [section, setSection] = useState<SidebarSection>('files');
  const [currentFolderId, setCurrentFolderId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<TypeFilter>('all');
  const [sortField, setSortField] = useState<SortField>('name');
  const [sortDirection, setSortDirection] = useState<SortDirection>('asc');
  const [viewMode, setViewMode] = useState<ViewMode>(getInitialViewMode);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [activeItemId, setActiveItemId] = useState<string | null>(null);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [previewItemId, setPreviewItemId] = useState<string | null>(null);
  const [modal, setModal] = useState<ModalState>({ type: 'none' });
  const [uploadTasks, setUploadTasks] = useState<UploadTask[]>([]);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [theme, setTheme] = useState<'light' | 'dark'>(getInitialTheme);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [dragOverlay, setDragOverlay] = useState(false);
  const [blobUrls, setBlobUrls] = useState<Record<string, string>>({});

  const fileInputRef = useRef<HTMLInputElement>(null);
  const folderInputRef = useRef<HTMLInputElement>(null);
  const dragDepthRef = useRef(0);
  const blobUrlsRef = useRef<Record<string, string>>({});
  const requestingThumbsRef = useRef<Set<string>>(new Set());
  const abortControllersRef = useRef<Map<string, AbortController>>(new Map());

  const pushToast = useCallback((text: string, kind: ToastMessage['kind'] = 'info') => {
    const id = generateId('toast');
    setToasts((prev) => [...prev.slice(-3), { id, text, kind }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3200);
  }, []);

  // Load workspace from IndexedDB
  useEffect(() => {
    let mounted = true;
    initializeWorkspace()
      .then((loaded) => {
        if (!mounted) return;
        setItems(loaded);
        // Handle direct share hash link if present
        const hash = window.location.hash;
        if (hash.startsWith('#share/')) {
          const shareId = hash.slice('#share/'.length);
          const sharedTarget = loaded.find((it) => it.id === shareId && !it.trashed);
          if (sharedTarget) {
            if (sharedTarget.kind === 'folder') {
              setSection('files');
              setCurrentFolderId(sharedTarget.id);
            } else {
              setPreviewItemId(sharedTarget.id);
            }
          }
        }
      })
      .catch(() => {
        pushToast('Could not load browser storage.', 'error');
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });

    return () => {
      mounted = false;
    };
  }, [pushToast]);

  // Cleanup generated object URLs on unmount
  useEffect(() => {
    return () => {
      Object.values(blobUrlsRef.current).forEach((url) => URL.revokeObjectURL(url));
    };
  }, []);

  // Apply theme class
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem('vaultline_theme', theme);
    } catch {
      // Ignore storage error
    }
  }, [theme]);

  const handleViewModeChange = useCallback((mode: ViewMode) => {
    setViewMode(mode);
    try {
      localStorage.setItem('vaultline_view', mode);
    } catch {
      // Ignore storage error
    }
  }, []);

  // Configure webkitdirectory attribute for folder picker
  useEffect(() => {
    if (folderInputRef.current) {
      folderInputRef.current.setAttribute('webkitdirectory', '');
      folderInputRef.current.setAttribute('directory', '');
    }
  }, []);

  const itemMap = useMemo(() => {
    const map = new Map<string, StorageItem>();
    for (const item of items) {
      map.set(item.id, item);
    }
    return map;
  }, [items]);

  const requestThumbnail = useCallback(async (item: StorageItem) => {
    if (!item.hasBlob || blobUrlsRef.current[item.id] || requestingThumbsRef.current.has(item.id)) {
      return;
    }
    requestingThumbsRef.current.add(item.id);
    try {
      const blob = await getBlob(item.id);
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      blobUrlsRef.current[item.id] = url;
      setBlobUrls((prev) => ({ ...prev, [item.id]: url }));
    } finally {
      requestingThumbsRef.current.delete(item.id);
    }
  }, []);

  const breadcrumbs = useMemo(
    () => (section === 'files' ? getFolderPath(currentFolderId, itemMap) : []),
    [section, currentFolderId, itemMap],
  );

  const totalUsedBytes = useMemo(
    () => items.reduce((acc, item) => acc + (item.kind === 'file' ? item.size : 0), 0),
    [items],
  );

  const trashCount = useMemo(
    () => items.filter((item) => item.trashed).length,
    [items],
  );

  const starredCount = useMemo(
    () => items.filter((item) => item.starred && !item.trashed).length,
    [items],
  );

  const sharedCount = useMemo(
    () =>
      items.filter(
        (item) =>
          !item.trashed && (item.share.linkEnabled || item.share.collaborators.length > 0),
      ).length,
    [items],
  );

  const visibleItems = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    let filtered = items.filter((item) => {
      if (section === 'trash') {
        if (!item.trashed) return false;
      } else {
        if (item.trashed) return false;
      }

      if (query) {
        const matchesName = item.name.toLowerCase().includes(query);
        const matchesDesc = item.description.toLowerCase().includes(query);
        const matchesTag = item.tags.some((t) => t.toLowerCase().includes(query));
        const matchesExt = item.extension.toLowerCase().includes(query);
        if (!matchesName && !matchesDesc && !matchesTag && !matchesExt) return false;
      } else {
        if (section === 'files') {
          if (item.parentId !== currentFolderId) return false;
        } else if (section === 'starred') {
          if (!item.starred) return false;
        } else if (section === 'shared') {
          if (!item.share.linkEnabled && item.share.collaborators.length === 0) return false;
        } else if (section === 'recent') {
          if (item.kind !== 'file') return false;
        }
      }

      if (typeFilter !== 'all' && item.kind === 'file') {
        if (typeFilter === 'media') {
          if (item.category !== 'video' && item.category !== 'audio') return false;
        } else if (item.category !== typeFilter) {
          return false;
        }
      } else if (typeFilter !== 'all' && item.kind === 'folder') {
        return false;
      }

      return true;
    });

    // In recent section, default newest first when user hasn't picked a custom sort
    const activeField: SortField = section === 'recent' && sortField === 'name' && !query
      ? 'updatedAt'
      : sortField;
    const activeDir: SortDirection = section === 'recent' && sortField === 'name' && !query
      ? 'desc'
      : sortDirection;

    filtered = [...filtered].sort((a, b) => {
      // Always keep folders before files in standard listing
      if (a.kind !== b.kind) {
        return a.kind === 'folder' ? -1 : 1;
      }
      let cmp = 0;
      switch (activeField) {
        case 'name':
          cmp = a.name.localeCompare(b.name, undefined, { numeric: true });
          break;
        case 'updatedAt':
          cmp = a.updatedAt - b.updatedAt;
          break;
        case 'size':
          cmp = a.size - b.size;
          break;
        case 'category':
          cmp = (a.extension || a.category).localeCompare(b.extension || b.category);
          break;
      }
      return activeDir === 'asc' ? cmp : -cmp;
    });

    return section === 'recent' && !query ? filtered.slice(0, 24) : filtered;
  }, [items, section, currentFolderId, searchQuery, typeFilter, sortField, sortDirection]);

  const siblingPreviewFiles = useMemo(
    () => visibleItems.filter((item) => item.kind === 'file' && !item.trashed),
    [visibleItems],
  );

  const activeItem = activeItemId ? itemMap.get(activeItemId) ?? null : null;
  const previewItem = previewItemId ? itemMap.get(previewItemId) ?? null : null;

  const handleSelectSection = useCallback((next: SidebarSection) => {
    setSection(next);
    setSelectedIds(new Set());
    setTypeFilter('all');
    if (next === 'files') {
      setCurrentFolderId(null);
    }
    if (next === 'storage') {
      setDetailsOpen(false);
    }
  }, []);

  const handleSortChange = useCallback(
    (field: SortField) => {
      if (sortField === field) {
        setSortDirection((prev) => (prev === 'asc' ? 'desc' : 'asc'));
      } else {
        setSortField(field);
        setSortDirection(field === 'updatedAt' || field === 'size' ? 'desc' : 'asc');
      }
    },
    [sortField],
  );

  const updateItemFields = useCallback(async (id: string, patch: Partial<StorageItem>) => {
    let updated: StorageItem | null = null;
    setItems((prev) =>
      prev.map((item) => {
        if (item.id !== id) return item;
        updated = { ...item, ...patch };
        return updated;
      }),
    );
    if (updated) {
      await saveItem(updated);
    }
  }, []);

  const handleUploadFiles = useCallback(
    async (fileList: File[], preserveRelativePaths = false) => {
      if (fileList.length === 0) return;

      const baseParentId = section === 'files' ? currentFolderId : null;
      const workingItems = [...items];
      const newFolders: StorageItem[] = [];
      const createdFolderMap = new Map<string, string>(); // pathKey -> folderId

      const ensureFolderPath = (segments: string[]): string | null => {
        let parentId = baseParentId;
        let pathKey = parentId ?? 'root';
        for (const segment of segments) {
          const nextKey = `${pathKey}/${segment.toLowerCase()}`;
          const existingMapped = createdFolderMap.get(nextKey);
          if (existingMapped) {
            parentId = existingMapped;
            pathKey = nextKey;
            continue;
          }
          const existingFolder = workingItems.find(
            (it) =>
              it.kind === 'folder' &&
              !it.trashed &&
              it.parentId === parentId &&
              it.name.toLowerCase() === segment.toLowerCase(),
          );
          if (existingFolder) {
            createdFolderMap.set(nextKey, existingFolder.id);
            parentId = existingFolder.id;
            pathKey = nextKey;
            continue;
          }
          const now = Date.now();
          const id = generateId('fld');
          const folder: StorageItem = {
            id,
            name: segment,
            kind: 'folder',
            parentId,
            mimeType: 'inode/directory',
            extension: '',
            category: 'other',
            size: 0,
            createdAt: now,
            updatedAt: now,
            lastOpenedAt: null,
            starred: false,
            trashed: false,
            trashedAt: null,
            description: '',
            tags: [],
            owner: 'You',
            hasBlob: false,
            share: {
              linkEnabled: false,
              linkAccess: 'view',
              shareUrl: makeShareUrl(id),
              collaborators: [],
            },
            activity: [{ id: generateId('act'), action: 'Created folder on upload', timestamp: now }],
          };
          workingItems.push(folder);
          newFolders.push(folder);
          createdFolderMap.set(nextKey, id);
          parentId = id;
          pathKey = nextKey;
        }
        return parentId;
      };

      if (preserveRelativePaths) {
        // Pre-create folders from webkitRelativePath
        for (const file of fileList) {
          const rel = (file as File & { webkitRelativePath?: string }).webkitRelativePath;
          if (rel && rel.includes('/')) {
            const parts = rel.split('/').slice(0, -1).filter(Boolean);
            ensureFolderPath(parts);
          }
        }
      }

      if (newFolders.length > 0) {
        await saveItems(newFolders);
        setItems((prev) => [...prev, ...newFolders]);
      }

      const taskEntries = fileList.map((file) => {
        const taskId = generateId('upl');
        const controller = new AbortController();
        abortControllersRef.current.set(taskId, controller);
        return { taskId, file, controller };
      });

      setUploadTasks((prev) => [
        ...taskEntries.map(({ taskId, file }) => ({
          id: taskId,
          name: file.name,
          size: file.size,
          bytesLoaded: 0,
          progress: 0,
          status: 'uploading' as const,
        })),
        ...prev,
      ]);

      let uploadedCount = 0;

      for (const { taskId, file, controller } of taskEntries) {
        try {
          if (controller.signal.aborted) {
            throw new DOMException('Upload canceled', 'AbortError');
          }
          let targetParentId = baseParentId;
          if (preserveRelativePaths) {
            const rel = (file as File & { webkitRelativePath?: string }).webkitRelativePath;
            if (rel && rel.includes('/')) {
              const parts = rel.split('/').slice(0, -1).filter(Boolean);
              targetParentId = ensureFolderPath(parts);
            }
          }

          const siblingNames = new Set(
            workingItems
              .filter((it) => !it.trashed && it.parentId === targetParentId)
              .map((it) => it.name.toLowerCase()),
          );

          const finalName = deduplicateName(file.name, siblingNames);
          const category = classifyFile(finalName, file.type);
          const extension = getExtension(finalName);
          const dims = category === 'image' ? await readImageDimensions(file) : {};
          const now = Date.now();
          const id = generateId('file');

          const newItem: StorageItem = {
            id,
            name: finalName,
            kind: 'file',
            parentId: targetParentId,
            mimeType: file.type || 'application/octet-stream',
            extension,
            category,
            size: file.size,
            createdAt: now,
            updatedAt: file.lastModified || now,
            lastOpenedAt: null,
            starred: false,
            trashed: false,
            trashedAt: null,
            description: '',
            tags: [],
            owner: 'You',
            hasBlob: true,
            width: dims.width,
            height: dims.height,
            share: {
              linkEnabled: false,
              linkAccess: 'view',
              shareUrl: makeShareUrl(id),
              collaborators: [],
            },
            activity: [{ id: generateId('act'), action: 'Uploaded file', timestamp: now }],
          };

          const storedItem = await saveItemWithBlobChunked(newItem, file, {
            signal: controller.signal,
            onProgress: (progress, bytesLoaded) => {
              setUploadTasks((prev) =>
                prev.map((t) =>
                  t.id === taskId ? { ...t, progress, bytesLoaded } : t,
                ),
              );
            },
          });

          workingItems.push(storedItem);
          setItems((prev) => [...prev, storedItem]);
          uploadedCount += 1;

          setUploadTasks((prev) =>
            prev.map((t) =>
              t.id === taskId
                ? { ...t, progress: 100, bytesLoaded: file.size, status: 'done' }
                : t,
            ),
          );
        } catch (err) {
          const canceled =
            controller.signal.aborted ||
            (err instanceof Error && err.name === 'AbortError');
          const message = friendlyStorageError(err, file.size);
          setUploadTasks((prev) =>
            prev.map((t) =>
              t.id === taskId
                ? {
                    ...t,
                    status: canceled ? 'canceled' : 'error',
                    error: canceled ? undefined : message,
                  }
                : t,
            ),
          );
          if (!canceled) {
            pushToast(message, 'error');
          }
        } finally {
          abortControllersRef.current.delete(taskId);
        }
      }

      if (uploadedCount > 0 && section !== 'files') {
        setSection('files');
        setCurrentFolderId(null);
      }
    },
    [items, section, currentFolderId, pushToast],
  );

  const handleCancelTask = useCallback((taskId: string) => {
    const controller = abortControllersRef.current.get(taskId);
    if (controller) {
      controller.abort();
    }
  }, []);

  const handleDownloadFromUrl = useCallback(
    async (rawUrl: string, requestedName: string) => {
      setModal({ type: 'none' });
      const taskId = generateId('url');
      const controller = new AbortController();
      abortControllersRef.current.set(taskId, controller);

      setUploadTasks((prev) => [
        {
          id: taskId,
          name: requestedName,
          size: 0,
          bytesLoaded: 0,
          progress: 0,
          status: 'uploading',
        },
        ...prev,
      ]);

      try {
        const res = await fetch(rawUrl, { signal: controller.signal });
        if (!res.ok) {
          throw new Error(`Server responded with HTTP ${res.status}`);
        }
        const totalHeader = res.headers.get('content-length');
        const totalSize = totalHeader ? parseInt(totalHeader, 10) : 0;
        const contentType = res.headers.get('content-type') || 'application/octet-stream';

        setUploadTasks((prev) =>
          prev.map((t) =>
            t.id === taskId ? { ...t, size: Number.isFinite(totalSize) ? totalSize : 0 } : t,
          ),
        );

        let downloadedBlob: Blob;
        if (res.body) {
          const reader = res.body.getReader();
          const chunks: BlobPart[] = [];
          let loaded = 0;
          while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            if (value) {
              chunks.push(value);
              loaded += value.byteLength;
              const pct =
                totalSize > 0 ? Math.min(85, Math.round((loaded / totalSize) * 85)) : 35;
              setUploadTasks((prev) =>
                prev.map((t) =>
                  t.id === taskId ? { ...t, bytesLoaded: loaded, progress: pct } : t,
                ),
              );
            }
          }
          downloadedBlob = new Blob(chunks, { type: contentType });
        } else {
          downloadedBlob = await res.blob();
        }

        const targetParentId = section === 'files' ? currentFolderId : null;
        const siblingNames = new Set(
          items
            .filter((it) => !it.trashed && it.parentId === targetParentId)
            .map((it) => it.name.toLowerCase()),
        );
        const finalName = deduplicateName(requestedName, siblingNames);
        const now = Date.now();
        const id = generateId('file');

        const newItem: StorageItem = {
          id,
          name: finalName,
          kind: 'file',
          parentId: targetParentId,
          mimeType: contentType,
          extension: getExtension(finalName),
          category: classifyFile(finalName, contentType),
          size: downloadedBlob.size,
          createdAt: now,
          updatedAt: now,
          lastOpenedAt: null,
          starred: false,
          trashed: false,
          trashedAt: null,
          description: `Downloaded from ${rawUrl}`,
          tags: ['downloads'],
          owner: 'You',
          hasBlob: true,
          share: {
            linkEnabled: false,
            linkAccess: 'view',
            shareUrl: makeShareUrl(id),
            collaborators: [],
          },
          activity: [{ id: generateId('act'), action: 'Downloaded from link', timestamp: now }],
        };

        const storedItem = await saveItemWithBlobChunked(newItem, downloadedBlob, {
          signal: controller.signal,
          onProgress: (pct, bytesLoaded) => {
            const combined = Math.min(100, Math.round(85 + pct * 0.15));
            setUploadTasks((prev) =>
              prev.map((t) =>
                t.id === taskId
                  ? { ...t, progress: combined, bytesLoaded, size: downloadedBlob.size }
                  : t,
              ),
            );
          },
        });

        setItems((prev) => [...prev, storedItem]);
        setUploadTasks((prev) =>
          prev.map((t) =>
            t.id === taskId
              ? { ...t, status: 'done', progress: 100, bytesLoaded: downloadedBlob.size, size: downloadedBlob.size }
              : t,
          ),
        );
        pushToast(`Saved “${finalName}” to vault`, 'success');
      } catch (err) {
        const canceled =
          controller.signal.aborted ||
          (err instanceof Error && err.name === 'AbortError');
        let message = friendlyStorageError(err);
        if (err instanceof TypeError && message.toLowerCase().includes('fetch')) {
          message = 'Site blocked direct download (CORS). Download it in browser, then import into Vaultline.';
        }
        setUploadTasks((prev) =>
          prev.map((t) =>
            t.id === taskId
              ? { ...t, status: canceled ? 'canceled' : 'error', error: canceled ? undefined : message }
              : t,
          ),
        );
        if (!canceled) {
          pushToast(message, 'error');
        }
      } finally {
        abortControllersRef.current.delete(taskId);
      }
    },
    [items, section, currentFolderId, pushToast],
  );

  // Global drag-and-drop file upload
  useEffect(() => {
    const isExternalFileDrag = (e: DragEvent) =>
      Boolean(e.dataTransfer?.types.includes('Files')) &&
      !e.dataTransfer?.types.includes('application/x-vaultline-ids');

    const onDragEnter = (e: DragEvent) => {
      if (!isExternalFileDrag(e)) return;
      e.preventDefault();
      dragDepthRef.current += 1;
      setDragOverlay(true);
    };

    const onDragOver = (e: DragEvent) => {
      if (!isExternalFileDrag(e)) return;
      e.preventDefault();
    };

    const onDragLeave = (e: DragEvent) => {
      if (!isExternalFileDrag(e)) return;
      dragDepthRef.current = Math.max(0, dragDepthRef.current - 1);
      if (dragDepthRef.current === 0) setDragOverlay(false);
    };

    const onDrop = (e: DragEvent) => {
      if (!isExternalFileDrag(e)) return;
      e.preventDefault();
      dragDepthRef.current = 0;
      setDragOverlay(false);
      const droppedFiles = Array.from(e.dataTransfer?.files ?? []);
      if (droppedFiles.length > 0) {
        void handleUploadFiles(droppedFiles, false);
      }
    };

    window.addEventListener('dragenter', onDragEnter);
    window.addEventListener('dragover', onDragOver);
    window.addEventListener('dragleave', onDragLeave);
    window.addEventListener('drop', onDrop);
    return () => {
      window.removeEventListener('dragenter', onDragEnter);
      window.removeEventListener('dragover', onDragOver);
      window.removeEventListener('dragleave', onDragLeave);
      window.removeEventListener('drop', onDrop);
    };
  }, [handleUploadFiles]);

  const handleCreateFolder = async (name: string) => {
    const targetParent = section === 'files' ? currentFolderId : null;
    const siblingNames = new Set(
      items
        .filter((it) => !it.trashed && it.parentId === targetParent)
        .map((it) => it.name.toLowerCase()),
    );
    const finalName = deduplicateName(name, siblingNames);
    const now = Date.now();
    const id = generateId('fld');

    const newFolder: StorageItem = {
      id,
      name: finalName,
      kind: 'folder',
      parentId: targetParent,
      mimeType: 'inode/directory',
      extension: '',
      category: 'other',
      size: 0,
      createdAt: now,
      updatedAt: now,
      lastOpenedAt: null,
      starred: false,
      trashed: false,
      trashedAt: null,
      description: '',
      tags: [],
      owner: 'You',
      hasBlob: false,
      share: {
        linkEnabled: false,
        linkAccess: 'view',
        shareUrl: makeShareUrl(id),
        collaborators: [],
      },
      activity: [{ id: generateId('act'), action: 'Created folder', timestamp: now }],
    };

    await saveItem(newFolder);
    setItems((prev) => [...prev, newFolder]);
    setModal({ type: 'none' });
    setActiveItemId(id);
    if (section !== 'files') {
      setSection('files');
      setCurrentFolderId(null);
    }
    pushToast(`Created folder “${finalName}”`, 'success');
  };

  const handleCreateDocument = async (
    name: string,
    ext: 'md' | 'txt' | 'json' | 'csv',
    content: string,
  ) => {
    const mimeByExt: Record<string, string> = {
      md: 'text/markdown',
      txt: 'text/plain',
      json: 'application/json',
      csv: 'text/csv',
    };
    const targetParent = section === 'files' ? currentFolderId : null;
    const siblingNames = new Set(
      items
        .filter((it) => !it.trashed && it.parentId === targetParent)
        .map((it) => it.name.toLowerCase()),
    );
    const finalName = deduplicateName(name, siblingNames);
    const mimeType = mimeByExt[ext] || 'text/plain';
    const blob = new Blob([content], { type: mimeType });
    const now = Date.now();
    const id = generateId('file');

    const newFile: StorageItem = {
      id,
      name: finalName,
      kind: 'file',
      parentId: targetParent,
      mimeType,
      extension: getExtension(finalName) || ext,
      category: ext === 'json' ? 'code' : 'document',
      size: blob.size,
      createdAt: now,
      updatedAt: now,
      lastOpenedAt: now,
      starred: false,
      trashed: false,
      trashedAt: null,
      description: '',
      tags: [],
      owner: 'You',
      hasBlob: true,
      share: {
        linkEnabled: false,
        linkAccess: 'view',
        shareUrl: makeShareUrl(id),
        collaborators: [],
      },
      activity: [{ id: generateId('act'), action: 'Created document', timestamp: now }],
    };

    await saveItemWithBlob(newFile, blob);
    setItems((prev) => [...prev, newFile]);
    setModal({ type: 'none' });
    setActiveItemId(id);
    setPreviewItemId(id);
    pushToast(`Created “${finalName}”`, 'success');
  };

  const handleRename = async (item: StorageItem, nextName: string) => {
    if (nextName === item.name) {
      setModal({ type: 'none' });
      return;
    }
    const ext = item.kind === 'file' ? getExtension(nextName) : '';
    const category = item.kind === 'file' ? classifyFile(nextName, item.mimeType) : 'other';
    const now = Date.now();
    await updateItemFields(item.id, {
      name: nextName,
      extension: ext,
      category,
      updatedAt: now,
      activity: [
        { id: generateId('act'), action: `Renamed from ${item.name}`, timestamp: now },
        ...item.activity.slice(0, 19),
      ],
    });
    setModal({ type: 'none' });
    pushToast(`Renamed to “${nextName}”`, 'success');
  };

  const handleMoveItems = async (ids: string[], targetFolderId: string | null) => {
    const validIds = ids.filter((id) => {
      const node = itemMap.get(id);
      if (!node || node.trashed) return false;
      if (node.parentId === targetFolderId) return false;
      if (targetFolderId && (id === targetFolderId || isDescendantOf(targetFolderId, id, itemMap))) {
        return false;
      }
      return true;
    });

    if (validIds.length === 0) {
      setModal({ type: 'none' });
      return;
    }

    const now = Date.now();
    const targetName = targetFolderId ? itemMap.get(targetFolderId)?.name ?? 'folder' : 'My files';
    const updatedList: StorageItem[] = [];

    setItems((prev) =>
      prev.map((item) => {
        if (!validIds.includes(item.id)) return item;
        const next: StorageItem = {
          ...item,
          parentId: targetFolderId,
          updatedAt: now,
          activity: [
            { id: generateId('act'), action: `Moved to ${targetName}`, timestamp: now },
            ...item.activity.slice(0, 19),
          ],
        };
        updatedList.push(next);
        return next;
      }),
    );

    await saveItems(updatedList);
    setSelectedIds(new Set());
    setModal({ type: 'none' });
    pushToast(
      `Moved ${updatedList.length} ${updatedList.length === 1 ? 'item' : 'items'} to ${targetName}`,
      'success',
    );
  };

  const handleToggleStar = async (item: StorageItem) => {
    const nextStar = !item.starred;
    const now = Date.now();
    await updateItemFields(item.id, {
      starred: nextStar,
      activity: [
        { id: generateId('act'), action: nextStar ? 'Starred item' : 'Removed star', timestamp: now },
        ...item.activity.slice(0, 19),
      ],
    });
  };

  const handleBatchStar = async () => {
    const ids = Array.from(selectedIds);
    const updatedList: StorageItem[] = [];
    const now = Date.now();
    setItems((prev) =>
      prev.map((item) => {
        if (!ids.includes(item.id) || item.trashed) return item;
        const next: StorageItem = {
          ...item,
          starred: true,
          activity: [{ id: generateId('act'), action: 'Starred item', timestamp: now }, ...item.activity.slice(0, 19)],
        };
        updatedList.push(next);
        return next;
      }),
    );
    await saveItems(updatedList);
    pushToast(`Starred ${updatedList.length} ${updatedList.length === 1 ? 'item' : 'items'}`, 'success');
  };

  const handleDuplicate = async (item: StorageItem) => {
    if (item.kind !== 'file') return;
    const siblingNames = new Set(
      items
        .filter((it) => !it.trashed && it.parentId === item.parentId)
        .map((it) => it.name.toLowerCase()),
    );
    const ext = item.extension;
    const stem = ext ? item.name.slice(0, -(ext.length + 1)) : item.name;
    const copyName = deduplicateName(ext ? `${stem} copy.${ext}` : `${stem} copy`, siblingNames);
    const now = Date.now();
    const id = generateId('file');

    const copy: StorageItem = {
      ...item,
      id,
      name: copyName,
      createdAt: now,
      updatedAt: now,
      starred: false,
      share: {
        linkEnabled: false,
        linkAccess: 'view',
        shareUrl: makeShareUrl(id),
        collaborators: [],
      },
      activity: [{ id: generateId('act'), action: `Duplicated from ${item.name}`, timestamp: now }],
    };

    if (item.hasBlob) {
      const blob = await getBlob(item.id);
      if (blob) {
        await saveItemWithBlob(copy, blob);
      } else {
        await saveItem(copy);
      }
    } else {
      await saveItem(copy);
    }

    setItems((prev) => [...prev, copy]);
    pushToast(`Created copy “${copyName}”`, 'success');
  };

  const handleDownload = async (item: StorageItem) => {
    if (item.kind !== 'file') return;

    if (keepDownloadsInsideVault) {
      try {
        let blob: Blob | undefined;
        if (item.hasBlob) {
          blob = await getBlob(item.id);
        } else if (item.assetUrl) {
          const res = await fetch(item.assetUrl);
          blob = await res.blob();
        }
        if (!blob) {
          pushToast('File contents are unavailable.', 'error');
          return;
        }

        // Find or create the isolated "Vault Downloads" folder inside the vault
        let downloadsFolder = items.find(
          (it) =>
            it.kind === 'folder' &&
            !it.trashed &&
            it.parentId === null &&
            it.name.toLowerCase() === 'vault downloads',
        );
        const now = Date.now();
        if (!downloadsFolder) {
          const fldId = generateId('fld');
          downloadsFolder = {
            id: fldId,
            name: 'Vault Downloads',
            kind: 'folder',
            parentId: null,
            mimeType: 'inode/directory',
            extension: '',
            category: 'other',
            size: 0,
            createdAt: now,
            updatedAt: now,
            lastOpenedAt: null,
            starred: false,
            trashed: false,
            trashedAt: null,
            description: 'Downloaded files saved privately inside your vault.',
            tags: ['downloads'],
            owner: 'You',
            hasBlob: false,
            share: {
              linkEnabled: false,
              linkAccess: 'view',
              shareUrl: makeShareUrl(fldId),
              collaborators: [],
            },
            activity: [{ id: generateId('act'), action: 'Created Vault Downloads folder', timestamp: now }],
          };
          await saveItem(downloadsFolder);
          setItems((prev) => [...prev, downloadsFolder!]);
        }

        const siblingNames = new Set(
          items
            .filter((it) => !it.trashed && it.parentId === downloadsFolder!.id)
            .map((it) => it.name.toLowerCase()),
        );
        const savedName = deduplicateName(item.name, siblingNames);
        const newId = generateId('file');
        const savedFile: StorageItem = {
          ...item,
          id: newId,
          name: savedName,
          parentId: downloadsFolder.id,
          size: blob.size,
          hasBlob: true,
          assetUrl: undefined,
          createdAt: now,
          updatedAt: now,
          lastOpenedAt: null,
          starred: false,
          trashed: false,
          trashedAt: null,
          share: {
            linkEnabled: false,
            linkAccess: 'view',
            shareUrl: makeShareUrl(newId),
            collaborators: [],
          },
          activity: [
            { id: generateId('act'), action: 'Downloaded inside Vault Downloads', timestamp: now },
          ],
        };
        const storedSaved = await saveItemWithBlobChunked(savedFile, blob);
        setItems((prev) => [...prev, storedSaved]);
        pushToast(`Saved “${savedName}” inside Vault Downloads`, 'success');
      } catch (err) {
        pushToast(friendlyStorageError(err, item.size), 'error');
      }
      return;
    }

    let href = '';
    let revoke = false;

    try {
      if (item.hasBlob) {
        const blob = await getBlob(item.id);
        if (!blob) {
          pushToast('File contents are unavailable.', 'error');
          return;
        }
        href = URL.createObjectURL(blob);
        revoke = true;
      } else if (item.assetUrl) {
        const res = await fetch(item.assetUrl);
        const blob = await res.blob();
        href = URL.createObjectURL(blob);
        revoke = true;
      } else {
        pushToast('No file content found to download.', 'error');
        return;
      }

      const link = document.createElement('a');
      link.href = href;
      link.download = item.name;
      document.body.appendChild(link);
      link.click();
      link.remove();
      pushToast(`Downloading “${item.name}”`, 'info');
    } catch {
      pushToast('Download failed.', 'error');
    } finally {
      if (revoke && href) {
        window.setTimeout(() => URL.revokeObjectURL(href), 2000);
      }
    }
  };

  const handleTrash = async (ids: string[]) => {
    const idSet = new Set<string>(ids);
    // Include descendants for trashed folders
    let added = true;
    while (added) {
      added = false;
      for (const item of items) {
        if (item.parentId && idSet.has(item.parentId) && !idSet.has(item.id)) {
          idSet.add(item.id);
          added = true;
        }
      }
    }

    const now = Date.now();
    const updatedList: StorageItem[] = [];
    setItems((prev) =>
      prev.map((item) => {
        if (!idSet.has(item.id)) return item;
        const next: StorageItem = {
          ...item,
          trashed: true,
          trashedAt: now,
          activity: [
            { id: generateId('act'), action: 'Moved to trash', timestamp: now },
            ...item.activity.slice(0, 19),
          ],
        };
        updatedList.push(next);
        return next;
      }),
    );

    await saveItems(updatedList);
    setSelectedIds(new Set());
    if (activeItemId && idSet.has(activeItemId)) setActiveItemId(null);
    if (previewItemId && idSet.has(previewItemId)) setPreviewItemId(null);
    pushToast(`Moved ${ids.length} ${ids.length === 1 ? 'item' : 'items'} to trash`, 'info');
  };

  const handleRestore = async (ids: string[]) => {
    const now = Date.now();
    const updatedList: StorageItem[] = [];
    setItems((prev) =>
      prev.map((item) => {
        if (!ids.includes(item.id)) return item;
        // Restore to My files if original parent is missing or trashed
        const parent = item.parentId ? itemMap.get(item.parentId) : null;
        const nextParent = parent && !parent.trashed ? item.parentId : null;
        const next: StorageItem = {
          ...item,
          trashed: false,
          trashedAt: null,
          parentId: nextParent,
          updatedAt: now,
          activity: [
            { id: generateId('act'), action: 'Restored from trash', timestamp: now },
            ...item.activity.slice(0, 19),
          ],
        };
        updatedList.push(next);
        return next;
      }),
    );
    await saveItems(updatedList);
    setSelectedIds(new Set());
    pushToast(`Restored ${updatedList.length} ${updatedList.length === 1 ? 'item' : 'items'}`, 'success');
  };

  const handlePermanentDelete = async (ids: string[]) => {
    const idSet = new Set(ids);
    let added = true;
    while (added) {
      added = false;
      for (const item of items) {
        if (item.parentId && idSet.has(item.parentId) && !idSet.has(item.id)) {
          idSet.add(item.id);
          added = true;
        }
      }
    }
    const allIds = Array.from(idSet);
    await deleteItemsPermanently(allIds);

    for (const id of allIds) {
      if (blobUrlsRef.current[id]) {
        URL.revokeObjectURL(blobUrlsRef.current[id]);
        delete blobUrlsRef.current[id];
      }
    }
    setItems((prev) => prev.filter((item) => !idSet.has(item.id)));
    setSelectedIds(new Set());
    if (activeItemId && idSet.has(activeItemId)) setActiveItemId(null);
    if (previewItemId && idSet.has(previewItemId)) setPreviewItemId(null);
    setModal({ type: 'none' });
    pushToast('Deleted permanently', 'info');
  };

  const handleEmptyTrash = async () => {
    const trashedIds = items.filter((item) => item.trashed).map((item) => item.id);
    if (trashedIds.length === 0) {
      setModal({ type: 'none' });
      return;
    }
    await handlePermanentDelete(trashedIds);
  };

  const handleResetWorkspace = async () => {
    Object.values(blobUrlsRef.current).forEach((url) => URL.revokeObjectURL(url));
    blobUrlsRef.current = {};
    setBlobUrls({});
    const fresh = await resetWorkspace();
    setItems(fresh);
    setSection('files');
    setCurrentFolderId(null);
    setSelectedIds(new Set());
    setActiveItemId(null);
    setPreviewItemId(null);
    setModal({ type: 'none' });
    pushToast('Workspace restored to default sample files', 'success');
  };

  const handleSaveShare = async (item: StorageItem, share: ShareSettings) => {
    const now = Date.now();
    await updateItemFields(item.id, {
      share,
      updatedAt: now,
      activity: [
        {
          id: generateId('act'),
          action: share.linkEnabled
            ? `Updated sharing (${share.linkAccess} link)`
            : 'Updated sharing settings',
          timestamp: now,
        },
        ...item.activity.slice(0, 19),
      ],
    });
    setModal({ type: 'none' });
    pushToast('Sharing settings saved', 'success');
  };

  const handleSaveTextContent = async (item: StorageItem, content: string) => {
    const blob = new Blob([content], { type: item.mimeType || 'text/plain' });
    const now = Date.now();
    const updated: StorageItem = {
      ...item,
      size: blob.size,
      hasBlob: true,
      updatedAt: now,
      activity: [
        { id: generateId('act'), action: 'Edited content', timestamp: now },
        ...item.activity.slice(0, 19),
      ],
    };
    await saveItemWithBlob(updated, blob);
    setItems((prev) => prev.map((it) => (it.id === item.id ? updated : it)));
    // Refresh cached preview URL if SVG
    if (blobUrlsRef.current[item.id]) {
      URL.revokeObjectURL(blobUrlsRef.current[item.id]);
      const nextUrl = URL.createObjectURL(blob);
      blobUrlsRef.current[item.id] = nextUrl;
      setBlobUrls((prev) => ({ ...prev, [item.id]: nextUrl }));
    }
    pushToast(`Saved “${item.name}”`, 'success');
  };

  const handleOpenItem = (item: StorageItem) => {
    if (item.kind === 'folder') {
      setSection('files');
      setCurrentFolderId(item.id);
      setSearchQuery('');
      setSelectedIds(new Set());
      setActiveItemId(null);
      return;
    }
    setActiveItemId(item.id);
    setPreviewItemId(item.id);
    void updateItemFields(item.id, { lastOpenedAt: Date.now() });
  };

  const handleExportManifest = () => {
    const json = buildManifestJson(items);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'vaultline-index.json';
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1500);
    pushToast('Exported workspace index JSON', 'success');
  };

  const handleToggleSelect = (id: string, additive: boolean) => {
    setSelectedIds((prev) => {
      const next = additive ? new Set(prev) : new Set<string>();
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
    setActiveItemId(id);
  };

  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      setSelectedIds(new Set(visibleItems.map((it) => it.id)));
    } else {
      setSelectedIds(new Set());
    }
  };

  const emptyStateCopy = () => {
    if (searchQuery.trim()) {
      return {
        title: 'No matching files or folders',
        subtitle: `Nothing matched “${searchQuery.trim()}”. Try a different name, extension, or tag.`,
      };
    }
    switch (section) {
      case 'starred':
        return {
          title: 'No starred items yet',
          subtitle: 'Star important files and folders to keep them close at hand.',
        };
      case 'shared':
        return {
          title: 'Nothing shared yet',
          subtitle: 'Turn on link sharing or add collaborators to any file or folder.',
        };
      case 'trash':
        return {
          title: 'Trash is empty',
          subtitle: 'Items moved to trash stay here until you restore or delete them permanently.',
        };
      case 'recent':
        return {
          title: 'No recent files',
          subtitle: 'Uploaded or opened files will appear here.',
        };
      default:
        return {
          title: 'This folder is empty',
          subtitle: 'Drop files anywhere here, upload from your device, or create a new folder.',
        };
    }
  };

  const handleToggleKeepDownloadsInside = () => {
    setKeepDownloadsInsideVault((prev) => {
      const next = !prev;
      saveVaultSettings({ keepDownloadsInsideVault: next });
      pushToast(
        next
          ? 'Downloads now stay inside Vault Downloads'
          : 'Downloads can now export to your device',
        'info',
      );
      return next;
    });
  };

  const handleLockVault = () => {
    setPreviewItemId(null);
    setModal({ type: 'none' });
    setSelectedIds(new Set());
    setAuthState(hasVaultPassword() ? 'locked' : 'setup');
  };

  const selectedArray = Array.from(selectedIds);
  const currentLocationName =
    section === 'files' && currentFolderId
      ? itemMap.get(currentFolderId)?.name ?? 'My files'
      : 'My files';

  if (authState !== 'unlocked') {
    return (
      <LockScreen
        mode={authState === 'setup' ? 'setup' : 'unlock'}
        onAuthenticated={() => setAuthState('unlocked')}
      />
    );
  }

  return (
    <div className="min-h-screen flex bg-[#FAFAFA] dark:bg-[#0B0F17] text-[#111827] dark:text-[#F3F4F6]">
      {/* Hidden File & Folder Pickers */}
      <input
        ref={fileInputRef}
        type="file"
        multiple
        className="hidden"
        onChange={(e) => {
          const picked = Array.from(e.target.files ?? []);
          if (picked.length > 0) void handleUploadFiles(picked, false);
          e.target.value = '';
        }}
      />
      <input
        ref={folderInputRef}
        type="file"
        multiple
        className="hidden"
        onChange={(e) => {
          const picked = Array.from(e.target.files ?? []);
          if (picked.length > 0) void handleUploadFiles(picked, true);
          e.target.value = '';
        }}
      />

      {/* Sidebar */}
      <Sidebar
        activeSection={section}
        onSelectSection={handleSelectSection}
        totalUsedBytes={totalUsedBytes}
        trashCount={trashCount}
        starredCount={starredCount}
        sharedCount={sharedCount}
        onTriggerFileUpload={() => fileInputRef.current?.click()}
        onTriggerFolderUpload={() => folderInputRef.current?.click()}
        onOpenNewFolder={() => setModal({ type: 'new-folder' })}
        onOpenNewDocument={() => setModal({ type: 'new-doc' })}
        onOpenDownloadUrl={() => setModal({ type: 'download-url' })}
        theme={theme}
        onToggleTheme={() => setTheme((prev) => (prev === 'light' ? 'dark' : 'light'))}
        onLockVault={handleLockVault}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0">
        <TopBar
          activeSection={section}
          breadcrumbs={breadcrumbs}
          onNavigateRoot={() => {
            if (section === 'files') setCurrentFolderId(null);
            setSearchQuery('');
            setSelectedIds(new Set());
          }}
          onNavigateFolder={(id) => {
            setSection('files');
            setCurrentFolderId(id);
            setSearchQuery('');
            setSelectedIds(new Set());
          }}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          viewMode={viewMode}
          onViewModeChange={handleViewModeChange}
          detailsOpen={detailsOpen}
          onToggleDetails={() => setDetailsOpen((prev) => !prev)}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
        />

        <div className="flex-1 flex min-w-0">
          <main className="flex-1 min-w-0 px-4 sm:px-6 py-5 lg:py-6 overflow-x-hidden">
            {section === 'storage' ? (
              <StorageView
                items={items}
                keepDownloadsInsideVault={keepDownloadsInsideVault}
                onToggleKeepDownloadsInside={handleToggleKeepDownloadsInside}
                onOpenChangePassword={() => setModal({ type: 'change-password' })}
                onLockVault={handleLockVault}
                onPreview={(it) => setPreviewItemId(it.id)}
                onTrash={(ids) => void handleTrash(ids)}
                onEmptyTrash={() => setModal({ type: 'confirm-empty-trash' })}
                onExportManifest={handleExportManifest}
                onRequestResetWorkspace={() => setModal({ type: 'confirm-reset' })}
              />
            ) : (
              <div className="space-y-4 max-w-[1400px]">
                {/* Trash Banner */}
                {section === 'trash' && trashCount > 0 && (
                  <div className="px-4 py-3 rounded-lg bg-[#FEF2F2] dark:bg-[#7F1D1D]/20 border border-[#FECACA] dark:border-[#7F1D1D]/60 flex flex-wrap items-center justify-between gap-3">
                    <p className="text-[13px] text-[#991B1B] dark:text-[#FCA5A5]">
                      Items in trash remain until you restore or delete them permanently.
                    </p>
                    <button
                      type="button"
                      onClick={() => setModal({ type: 'confirm-empty-trash' })}
                      className="h-8 px-3 rounded-md bg-[#DC2626] hover:bg-[#B91C1C] text-white text-xs font-medium cursor-pointer whitespace-nowrap"
                    >
                      Empty trash
                    </button>
                  </div>
                )}

                {/* Contextual Toolbar or Selection Action Bar */}
                {selectedArray.length > 0 ? (
                  <div className="h-11 px-3 rounded-lg bg-[#EFF6FF] dark:bg-[#1E3A8A]/25 border border-[#BFDBFE] dark:border-[#1E40AF] flex items-center justify-between gap-3 overflow-x-auto">
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => setSelectedIds(new Set())}
                        aria-label="Clear selection"
                        className="p-1 rounded text-[#1D4ED8] dark:text-[#93C5FD] hover:bg-[#DBEAFE] dark:hover:bg-[#1E3A8A]/50 cursor-pointer"
                      >
                        <X className="w-4 h-4" />
                      </button>
                      <span className="text-[13px] font-medium text-[#1E3A8A] dark:text-[#DBEAFE] tabular-nums whitespace-nowrap">
                        {selectedArray.length} selected
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      {section === 'trash' ? (
                        <>
                          <button
                            type="button"
                            onClick={() => void handleRestore(selectedArray)}
                            className="h-8 px-2.5 rounded-md text-xs font-medium text-[#1E3A8A] dark:text-[#DBEAFE] hover:bg-[#DBEAFE] dark:hover:bg-[#1E3A8A]/50 flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                          >
                            <RotateCcw className="w-3.5 h-3.5" />
                            <span>Restore</span>
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setModal({ type: 'confirm-delete', ids: selectedArray })
                            }
                            className="h-8 px-2.5 rounded-md text-xs font-medium text-[#DC2626] dark:text-[#FCA5A5] hover:bg-[#FEE2E2] dark:hover:bg-[#7F1D1D]/40 flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Delete permanently</span>
                          </button>
                        </>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={() => setModal({ type: 'move', ids: selectedArray })}
                            className="h-8 px-2.5 rounded-md text-xs font-medium text-[#1E3A8A] dark:text-[#DBEAFE] hover:bg-[#DBEAFE] dark:hover:bg-[#1E3A8A]/50 flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                          >
                            <FolderInput className="w-3.5 h-3.5" />
                            <span>Move</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleBatchStar()}
                            className="h-8 px-2.5 rounded-md text-xs font-medium text-[#1E3A8A] dark:text-[#DBEAFE] hover:bg-[#DBEAFE] dark:hover:bg-[#1E3A8A]/50 flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                          >
                            <Star className="w-3.5 h-3.5" />
                            <span>Star</span>
                          </button>
                          {selectedArray.length === 1 &&
                            itemMap.get(selectedArray[0])?.kind === 'file' && (
                              <button
                                type="button"
                                onClick={() => {
                                  const target = itemMap.get(selectedArray[0]);
                                  if (target) void handleDownload(target);
                                }}
                                className="h-8 px-2.5 rounded-md text-xs font-medium text-[#1E3A8A] dark:text-[#DBEAFE] hover:bg-[#DBEAFE] dark:hover:bg-[#1E3A8A]/50 flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                              >
                                <Download className="w-3.5 h-3.5" />
                                <span>Download</span>
                              </button>
                            )}
                          <button
                            type="button"
                            onClick={() => void handleTrash(selectedArray)}
                            className="h-8 px-2.5 rounded-md text-xs font-medium text-[#DC2626] dark:text-[#FCA5A5] hover:bg-[#FEE2E2] dark:hover:bg-[#7F1D1D]/40 flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Trash</span>
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    {/* Segmented Type Filter */}
                    <div
                      className="flex items-center gap-1 p-1 rounded-lg bg-[#F3F4F6] dark:bg-[#1F2937] overflow-x-auto max-w-full"
                      role="tablist"
                      aria-label="Filter by file type"
                    >
                      {FILTER_TABS.map((tab) => {
                        const active = typeFilter === tab.id;
                        return (
                          <button
                            key={tab.id}
                            type="button"
                            role="tab"
                            aria-selected={active}
                            onClick={() => setTypeFilter(tab.id)}
                            className={`h-7 px-3 rounded-md text-[12.5px] font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                              active
                                ? 'bg-[#FFFFFF] dark:bg-[#111827] text-[#111827] dark:text-[#F9FAFB] shadow-xs'
                                : 'text-[#6B7280] dark:text-[#9CA3AF] hover:text-[#111827] dark:hover:text-[#F9FAFB]'
                            }`}
                          >
                            {tab.label}
                          </button>
                        );
                      })}
                    </div>

                    {/* Right actions: Sort + New folder */}
                    <div className="flex items-center gap-2 shrink-0">
                      <div className="flex items-center gap-1.5 text-[12.5px] text-[#4B5563] dark:text-[#D1D5DB]">
                        <ArrowUpDown className="w-3.5 h-3.5 text-[#9CA3AF]" />
                        <select
                          value={sortField}
                          onChange={(e) => setSortField(e.target.value as SortField)}
                          aria-label="Sort items by"
                          className="h-8 pr-2 bg-transparent text-[13px] font-medium text-[#374151] dark:text-[#E5E7EB] focus:outline-none cursor-pointer"
                        >
                          <option value="name">Name</option>
                          <option value="updatedAt">Modified</option>
                          <option value="size">Size</option>
                          <option value="category">Type</option>
                        </select>
                        <button
                          type="button"
                          onClick={() =>
                            setSortDirection((prev) => (prev === 'asc' ? 'desc' : 'asc'))
                          }
                          aria-label="Toggle sort order"
                          className="h-8 px-2 rounded-md text-[12px] font-mono text-[#6B7280] dark:text-[#9CA3AF] hover:bg-[#F3F4F6] dark:hover:bg-[#1F2937] cursor-pointer whitespace-nowrap"
                        >
                          {sortDirection === 'asc' ? 'A–Z' : 'Z–A'}
                        </button>
                      </div>

                      {section === 'files' && (
                        <button
                          type="button"
                          onClick={() => setModal({ type: 'new-folder' })}
                          className="h-8 px-3 rounded-lg border border-[#E5E7EB] dark:border-[#1F2937] bg-[#FFFFFF] dark:bg-[#111827] text-[13px] font-medium text-[#111827] dark:text-[#F9FAFB] hover:bg-[#F3F4F6] dark:hover:bg-[#1F2937] flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                        >
                          <FolderPlus className="w-3.5 h-3.5 text-[#6B7280]" />
                          <span>New folder</span>
                        </button>
                      )}
                    </div>
                  </div>
                )}

                {/* Search result indicator */}
                {searchQuery.trim() && (
                  <p className="text-[13px] text-[#6B7280] dark:text-[#9CA3AF] tabular-nums">
                    Showing {visibleItems.length}{' '}
                    {visibleItems.length === 1 ? 'result' : 'results'} for “{searchQuery.trim()}”
                  </p>
                )}

                {/* Loading Skeleton */}
                {loading ? (
                  <div className="border border-[#E5E7EB] dark:border-[#1F2937] rounded-lg bg-[#FFFFFF] dark:bg-[#111827] divide-y divide-[#F3F4F6] dark:divide-[#1F2937]">
                    {Array.from({ length: 6 }).map((_, idx) => (
                      <div key={idx} className="h-11 px-4 flex items-center gap-4 animate-pulse">
                        <div className="w-4 h-4 rounded bg-[#E5E7EB] dark:bg-[#1F2937]" />
                        <div className="h-3.5 w-48 rounded bg-[#E5E7EB] dark:bg-[#1F2937]" />
                        <div className="ml-auto h-3.5 w-16 rounded bg-[#E5E7EB] dark:bg-[#1F2937]" />
                      </div>
                    ))}
                  </div>
                ) : visibleItems.length === 0 ? (
                  <div className="py-20 px-6 text-center rounded-xl border border-dashed border-[#D1D5DB] dark:border-[#374151] bg-[#FFFFFF]/60 dark:bg-[#111827]/40">
                    <div className="w-12 h-12 rounded-xl bg-[#F3F4F6] dark:bg-[#1F2937] mx-auto flex items-center justify-center mb-4">
                      <FolderOpen className="w-6 h-6 text-[#6B7280] dark:text-[#9CA3AF]" strokeWidth={1.5} />
                    </div>
                    <h2 className="font-display text-[17px] font-semibold text-[#111827] dark:text-[#F9FAFB]">
                      {emptyStateCopy().title}
                    </h2>
                    <p className="mt-1.5 text-sm text-[#6B7280] dark:text-[#9CA3AF] max-w-sm mx-auto">
                      {emptyStateCopy().subtitle}
                    </p>
                    {section === 'files' && !searchQuery.trim() && (
                      <div className="mt-5 flex items-center justify-center gap-2.5">
                        <button
                          type="button"
                          onClick={() => fileInputRef.current?.click()}
                          className="h-9 px-4 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-sm font-medium inline-flex items-center gap-2 cursor-pointer"
                        >
                          <Upload className="w-4 h-4" />
                          <span>Upload files</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setModal({ type: 'new-folder' })}
                          className="h-9 px-4 rounded-lg border border-[#E5E7EB] dark:border-[#374151] bg-[#FFFFFF] dark:bg-[#111827] text-sm font-medium text-[#111827] dark:text-[#F9FAFB] hover:bg-[#F3F4F6] dark:hover:bg-[#1F2937] cursor-pointer"
                        >
                          New folder
                        </button>
                      </div>
                    )}
                  </div>
                ) : (
                  <ItemBrowser
                    items={visibleItems}
                    allItems={items}
                    section={section}
                    viewMode={viewMode}
                    selectedIds={selectedIds}
                    activeItemId={activeItemId}
                    sortField={sortField}
                    sortDirection={sortDirection}
                    onSortChange={handleSortChange}
                    onToggleSelect={handleToggleSelect}
                    onSelectAll={handleSelectAll}
                    onOpenItem={handleOpenItem}
                    onFocusItem={(item) => {
                      setActiveItemId(item.id);
                    }}
                    onToggleStar={(item) => void handleToggleStar(item)}
                    onDownload={(item) => void handleDownload(item)}
                    onOpenDetails={(item) => {
                      setActiveItemId(item.id);
                      setDetailsOpen(true);
                    }}
                    onOpenShare={(item) => setModal({ type: 'share', item })}
                    onOpenRename={(item) => setModal({ type: 'rename', item })}
                    onOpenMove={(ids) => setModal({ type: 'move', ids })}
                    onDuplicate={(item) => void handleDuplicate(item)}
                    onTrash={(ids) => void handleTrash(ids)}
                    onRestore={(ids) => void handleRestore(ids)}
                    onDeletePermanent={(ids) => setModal({ type: 'confirm-delete', ids })}
                    onDropMoveItems={(draggedIds, targetFolderId) =>
                      void handleMoveItems(draggedIds, targetFolderId)
                    }
                    blobUrls={blobUrls}
                    onRequestThumbnail={(item) => void requestThumbnail(item)}
                  />
                )}
              </div>
            )}
          </main>

          {/* Right Inspector Panel (desktop persistent toggle; overlay on smaller viewports) */}
          {detailsOpen && section !== 'storage' && (
            <>
              <div className="hidden xl:block shrink-0">
                <DetailsDrawer
                  item={activeItem}
                  allItems={items}
                  itemMap={itemMap}
                  previewUrl={activeItem ? blobUrls[activeItem.id] : undefined}
                  onRequestPreviewUrl={(item) => void requestThumbnail(item)}
                  onClose={() => setDetailsOpen(false)}
                  onUpdateItem={(id, patch) => void updateItemFields(id, patch)}
                  onOpenItem={handleOpenItem}
                  onDownload={(item) => void handleDownload(item)}
                  onOpenShare={(item) => setModal({ type: 'share', item })}
                  onToggleStar={(item) => void handleToggleStar(item)}
                  onTrash={(ids) => void handleTrash(ids)}
                  onRestore={(ids) => void handleRestore(ids)}
                  onDeletePermanent={(ids) => setModal({ type: 'confirm-delete', ids })}
                />
              </div>

              <div className="xl:hidden fixed inset-0 z-40 flex justify-end">
                <div
                  className="fixed inset-0 bg-black/35"
                  onClick={() => setDetailsOpen(false)}
                  aria-hidden="true"
                />
                <div className="relative z-10 h-full shadow-2xl">
                  <DetailsDrawer
                    item={activeItem}
                    allItems={items}
                    itemMap={itemMap}
                    previewUrl={activeItem ? blobUrls[activeItem.id] : undefined}
                    onRequestPreviewUrl={(item) => void requestThumbnail(item)}
                    onClose={() => setDetailsOpen(false)}
                    onUpdateItem={(id, patch) => void updateItemFields(id, patch)}
                    onOpenItem={handleOpenItem}
                    onDownload={(item) => void handleDownload(item)}
                    onOpenShare={(item) => setModal({ type: 'share', item })}
                    onToggleStar={(item) => void handleToggleStar(item)}
                    onTrash={(ids) => void handleTrash(ids)}
                    onRestore={(ids) => void handleRestore(ids)}
                    onDeletePermanent={(ids) => setModal({ type: 'confirm-delete', ids })}
                  />
                </div>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Full-window Drag & Drop Overlay */}
      {dragOverlay && (
        <div className="fixed inset-0 z-50 pointer-events-none p-5 flex items-center justify-center bg-[#2563EB]/10 backdrop-blur-[2px]">
          <div className="w-full h-full rounded-2xl border-2 border-dashed border-[#2563EB] flex flex-col items-center justify-center gap-3 bg-[#FFFFFF]/80 dark:bg-[#0B0F17]/80">
            <div className="w-12 h-12 rounded-xl bg-[#2563EB] text-white flex items-center justify-center">
              <Upload className="w-6 h-6" />
            </div>
            <p className="font-display text-xl font-semibold text-[#111827] dark:text-[#F9FAFB]">
              Drop files to upload
            </p>
            <p className="text-sm text-[#4B5563] dark:text-[#D1D5DB]">
              Uploading to {currentLocationName}
            </p>
          </div>
        </div>
      )}

      {/* Preview Lightbox */}
      <PreviewModal
        item={previewItem}
        siblingFiles={siblingPreviewFiles}
        onNavigate={(next) => {
          setPreviewItemId(next.id);
          setActiveItemId(next.id);
          void updateItemFields(next.id, { lastOpenedAt: Date.now() });
        }}
        onClose={() => setPreviewItemId(null)}
        onDownload={(item) => void handleDownload(item)}
        onToggleStar={(item) => void handleToggleStar(item)}
        onOpenShare={(item) => setModal({ type: 'share', item })}
        onSaveTextContent={handleSaveTextContent}
      />

      {/* Modals */}
      {modal.type === 'new-folder' && (
        <NameModal
          title="New folder"
          initialValue="Untitled folder"
          placeholder="Folder name"
          confirmLabel="Create"
          onConfirm={(name) => void handleCreateFolder(name)}
          onClose={() => setModal({ type: 'none' })}
        />
      )}

      {modal.type === 'new-doc' && (
        <NewDocumentModal
          onCreate={(name, ext, content) => void handleCreateDocument(name, ext, content)}
          onClose={() => setModal({ type: 'none' })}
        />
      )}

      {modal.type === 'rename' && (
        <NameModal
          title={`Rename ${modal.item.kind}`}
          initialValue={modal.item.name}
          placeholder="Enter new name"
          confirmLabel="Rename"
          onConfirm={(name) => void handleRename(modal.item, name)}
          onClose={() => setModal({ type: 'none' })}
        />
      )}

      {modal.type === 'move' && (
        <MoveModal
          movingIds={modal.ids}
          allItems={items}
          itemMap={itemMap}
          onMove={(targetId) => void handleMoveItems(modal.ids, targetId)}
          onClose={() => setModal({ type: 'none' })}
        />
      )}

      {modal.type === 'share' && (
        <ShareModal
          item={modal.item}
          onSaveShare={(share) => void handleSaveShare(modal.item, share)}
          onClose={() => setModal({ type: 'none' })}
        />
      )}

      {modal.type === 'change-password' && (
        <ChangePasswordModal
          onSaved={() => {
            setModal({ type: 'none' });
            pushToast('Vault password updated', 'success');
          }}
          onClose={() => setModal({ type: 'none' })}
        />
      )}

      {modal.type === 'download-url' && (
        <DownloadUrlModal
          onStartDownload={(url, filename) => void handleDownloadFromUrl(url, filename)}
          onClose={() => setModal({ type: 'none' })}
        />
      )}

      {modal.type === 'confirm-delete' && (
        <ConfirmModal
          title="Delete permanently?"
          description={`This will permanently remove ${modal.ids.length} ${
            modal.ids.length === 1 ? 'item' : 'items'
          } from your browser storage. This cannot be undone.`}
          confirmLabel="Delete permanently"
          destructive
          onConfirm={() => void handlePermanentDelete(modal.ids)}
          onClose={() => setModal({ type: 'none' })}
        />
      )}

      {modal.type === 'confirm-empty-trash' && (
        <ConfirmModal
          title="Empty trash?"
          description={`All ${trashCount} ${
            trashCount === 1 ? 'item' : 'items'
          } in trash will be deleted permanently. This cannot be undone.`}
          confirmLabel="Empty trash"
          destructive
          onConfirm={() => void handleEmptyTrash()}
          onClose={() => setModal({ type: 'none' })}
        />
      )}

      {modal.type === 'confirm-reset' && (
        <ConfirmModal
          title="Reset workspace?"
          description="This clears all uploaded files and folders in this browser and restores the initial sample workspace."
          confirmLabel="Reset"
          destructive
          onConfirm={() => void handleResetWorkspace()}
          onClose={() => setModal({ type: 'none' })}
        />
      )}

      {/* Upload Queue & Toasts */}
      <UploadQueue
        tasks={uploadTasks}
        onClearDone={() =>
          setUploadTasks((prev) => prev.filter((t) => t.status === 'uploading'))
        }
        onDismissTask={(id) =>
          setUploadTasks((prev) => prev.filter((t) => t.id !== id))
        }
        onCancelTask={handleCancelTask}
        toasts={toasts}
        onDismissToast={(id) =>
          setToasts((prev) => prev.filter((t) => t.id !== id))
        }
      />
    </div>
  );
}
