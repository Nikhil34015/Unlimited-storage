import { useEffect, useState } from 'react';
import {
  Check,
  Copy,
  Folder,
  Globe,
  Link2,
  Lock,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import type { ShareAccess, ShareSettings, StorageItem } from '../types/storage';
import {
  getPasswordHint,
  setVaultPassword,
  verifyVaultPassword,
} from '../services/vaultAuth';
import { generateId, isDescendantOf } from '../utils/format';

function ModalShell({
  title,
  onClose,
  children,
  maxWidth = 'max-w-md',
}: {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
  maxWidth?: string;
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45 backdrop-blur-[1px]"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div
        className={`w-full ${maxWidth} rounded-xl bg-[#FFFFFF] dark:bg-[#111827] border border-[#E5E7EB] dark:border-[#1F2937] shadow-xl overflow-hidden`}
      >
        <div className="px-5 py-4 border-b border-[#F3F4F6] dark:border-[#1F2937] flex items-center justify-between gap-4">
          <h2 className="font-display text-[16px] font-semibold text-[#111827] dark:text-[#F9FAFB] truncate">
            {title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1 rounded-md text-[#6B7280] hover:text-[#111827] dark:hover:text-[#F9FAFB] hover:bg-[#F3F4F6] dark:hover:bg-[#1F2937] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-5">{children}</div>
      </div>
    </div>
  );
}

export function NameModal({
  title,
  initialValue,
  placeholder,
  confirmLabel,
  onConfirm,
  onClose,
}: {
  title: string;
  initialValue: string;
  placeholder: string;
  confirmLabel: string;
  onConfirm: (value: string) => void;
  onClose: () => void;
}) {
  const [value, setValue] = useState(initialValue);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = value.trim();
    if (!trimmed) return;
    onConfirm(trimmed);
  };

  return (
    <ModalShell title={title} onClose={onClose} maxWidth="max-w-sm">
      <form onSubmit={handleSubmit} className="space-y-4">
        <input
          type="text"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder={placeholder}
          autoFocus
          className="w-full h-10 px-3 text-sm rounded-lg bg-[#F9FAFB] dark:bg-[#161E2E] border border-[#D1D5DB] dark:border-[#374151] text-[#111827] dark:text-[#F9FAFB] focus:outline-none focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/20"
        />
        <div className="flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="h-9 px-3.5 rounded-lg text-sm text-[#4B5563] dark:text-[#D1D5DB] hover:bg-[#F3F4F6] dark:hover:bg-[#1F2937] cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={!value.trim()}
            className="h-9 px-4 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-sm font-medium disabled:opacity-50 cursor-pointer"
          >
            {confirmLabel}
          </button>
        </div>
      </form>
    </ModalShell>
  );
}

export function NewDocumentModal({
  onCreate,
  onClose,
}: {
  onCreate: (name: string, ext: 'md' | 'txt' | 'json' | 'csv', content: string) => void;
  onClose: () => void;
}) {
  const [name, setName] = useState('Untitled');
  const [ext, setExt] = useState<'md' | 'txt' | 'json' | 'csv'>('md');
  const [content, setContent] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return;
    const finalName = trimmed.includes('.') ? trimmed : `${trimmed}.${ext}`;
    onCreate(finalName, ext, content);
  };

  return (
    <ModalShell title="New document" onClose={onClose} maxWidth="max-w-lg">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="flex items-center gap-2">
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="File name"
            autoFocus
            className="flex-1 h-10 px-3 text-sm rounded-lg bg-[#F9FAFB] dark:bg-[#161E2E] border border-[#D1D5DB] dark:border-[#374151] text-[#111827] dark:text-[#F9FAFB] focus:outline-none focus:border-[#2563EB]"
          />
          <select
            value={ext}
            onChange={(e) => setExt(e.target.value as 'md' | 'txt' | 'json' | 'csv')}
            aria-label="File format"
            className="h-10 px-3 text-sm font-mono rounded-lg bg-[#F9FAFB] dark:bg-[#161E2E] border border-[#D1D5DB] dark:border-[#374151] text-[#111827] dark:text-[#F9FAFB] focus:outline-none focus:border-[#2563EB]"
          >
            <option value="md">.md</option>
            <option value="txt">.txt</option>
            <option value="json">.json</option>
            <option value="csv">.csv</option>
          </select>
        </div>
        <textarea
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder="Start writing..."
          rows={7}
          className="w-full p-3 text-[13px] font-mono rounded-lg bg-[#F9FAFB] dark:bg-[#161E2E] border border-[#D1D5DB] dark:border-[#374151] text-[#111827] dark:text-[#F9FAFB] focus:outline-none focus:border-[#2563EB] resize-none"
        />
        <div className="flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="h-9 px-3.5 rounded-lg text-sm text-[#4B5563] dark:text-[#D1D5DB] hover:bg-[#F3F4F6] dark:hover:bg-[#1F2937] cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={!name.trim()}
            className="h-9 px-4 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-sm font-medium disabled:opacity-50 cursor-pointer"
          >
            Create file
          </button>
        </div>
      </form>
    </ModalShell>
  );
}

export function MoveModal({
  movingIds,
  allItems,
  itemMap,
  onMove,
  onClose,
}: {
  movingIds: string[];
  allItems: StorageItem[];
  itemMap: Map<string, StorageItem>;
  onMove: (targetFolderId: string | null) => void;
  onClose: () => void;
}) {
  const [selectedTarget, setSelectedTarget] = useState<string | null>(null);

  const folders = allItems
    .filter((item) => item.kind === 'folder' && !item.trashed)
    .sort((a, b) => a.name.localeCompare(b.name));

  const isDisabledTarget = (folderId: string) =>
    movingIds.some((id) => id === folderId || isDescendantOf(folderId, id, itemMap));

  const buildRows = (parentId: string | null, depth: number): Array<{ folder: StorageItem; depth: number }> => {
    const children = folders.filter((f) => f.parentId === parentId);
    const out: Array<{ folder: StorageItem; depth: number }> = [];
    for (const child of children) {
      out.push({ folder: child, depth });
      out.push(...buildRows(child.id, depth + 1));
    }
    return out;
  };

  const rows = buildRows(null, 1);

  return (
    <ModalShell
      title={`Move ${movingIds.length} ${movingIds.length === 1 ? 'item' : 'items'}`}
      onClose={onClose}
      maxWidth="max-w-md"
    >
      <div className="space-y-4">
        <div className="max-h-64 overflow-y-auto border border-[#E5E7EB] dark:border-[#1F2937] rounded-lg divide-y divide-[#F3F4F6] dark:divide-[#1F2937]">
          <button
            type="button"
            onClick={() => setSelectedTarget(null)}
            className={`w-full px-3.5 py-2.5 flex items-center gap-2.5 text-sm text-left cursor-pointer ${
              selectedTarget === null
                ? 'bg-[#EFF6FF] dark:bg-[#1E3A8A]/30 text-[#1D4ED8] dark:text-[#93C5FD] font-medium'
                : 'text-[#111827] dark:text-[#F9FAFB] hover:bg-[#F9FAFB] dark:hover:bg-[#161E2E]'
            }`}
          >
            <Folder className="w-4 h-4 shrink-0 text-[#2563EB]" />
            <span>My files</span>
          </button>

          {rows.map(({ folder, depth }) => {
            const disabled = isDisabledTarget(folder.id);
            const active = selectedTarget === folder.id;
            return (
              <button
                key={folder.id}
                type="button"
                disabled={disabled}
                onClick={() => setSelectedTarget(folder.id)}
                style={{ paddingLeft: `${14 + depth * 20}px` }}
                className={`w-full pr-3.5 py-2.5 flex items-center gap-2.5 text-sm text-left transition-colors ${
                  disabled
                    ? 'opacity-40 cursor-not-allowed'
                    : active
                      ? 'bg-[#EFF6FF] dark:bg-[#1E3A8A]/30 text-[#1D4ED8] dark:text-[#93C5FD] font-medium cursor-pointer'
                      : 'text-[#111827] dark:text-[#F9FAFB] hover:bg-[#F9FAFB] dark:hover:bg-[#161E2E] cursor-pointer'
                }`}
              >
                <Folder className="w-4 h-4 shrink-0 text-[#2563EB]" />
                <span className="truncate">{folder.name}</span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="h-9 px-3.5 rounded-lg text-sm text-[#4B5563] dark:text-[#D1D5DB] hover:bg-[#F3F4F6] dark:hover:bg-[#1F2937] cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => onMove(selectedTarget)}
            className="h-9 px-4 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-sm font-medium cursor-pointer"
          >
            Move here
          </button>
        </div>
      </div>
    </ModalShell>
  );
}

export function ShareModal({
  item,
  onSaveShare,
  onClose,
}: {
  item: StorageItem;
  onSaveShare: (share: ShareSettings) => void;
  onClose: () => void;
}) {
  const [linkEnabled, setLinkEnabled] = useState(item.share.linkEnabled);
  const [linkAccess, setLinkAccess] = useState<ShareAccess>(item.share.linkAccess);
  const [collaborators, setCollaborators] = useState(item.share.collaborators);
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteAccess, setInviteAccess] = useState<ShareAccess>('view');
  const [copied, setCopied] = useState(false);

  const handleAddCollaborator = (e: React.FormEvent) => {
    e.preventDefault();
    const email = inviteEmail.trim().toLowerCase();
    if (!email || !email.includes('@')) return;
    if (collaborators.some((c) => c.email.toLowerCase() === email)) {
      setInviteEmail('');
      return;
    }
    const rawName = email.split('@')[0].replace(/[._-]+/g, ' ');
    const displayName = rawName.replace(/\b\w/g, (ch) => ch.toUpperCase());
    setCollaborators([
      ...collaborators,
      { id: generateId('col'), name: displayName, email, access: inviteAccess },
    ]);
    setInviteEmail('');
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(item.share.shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failure
    }
  };

  const handleSave = () => {
    onSaveShare({
      linkEnabled,
      linkAccess,
      shareUrl: item.share.shareUrl,
      collaborators,
    });
  };

  return (
    <ModalShell title={`Share “${item.name}”`} onClose={onClose} maxWidth="max-w-lg">
      <div className="space-y-5">
        {/* Invite collaborator */}
        <form onSubmit={handleAddCollaborator} className="flex items-center gap-2">
          <input
            type="email"
            value={inviteEmail}
            onChange={(e) => setInviteEmail(e.target.value)}
            placeholder="Add email address"
            className="flex-1 h-9 px-3 text-sm rounded-lg bg-[#F9FAFB] dark:bg-[#161E2E] border border-[#D1D5DB] dark:border-[#374151] text-[#111827] dark:text-[#F9FAFB] focus:outline-none focus:border-[#2563EB]"
          />
          <select
            value={inviteAccess}
            onChange={(e) => setInviteAccess(e.target.value as ShareAccess)}
            aria-label="Permission level"
            className="h-9 px-2.5 text-sm rounded-lg bg-[#F9FAFB] dark:bg-[#161E2E] border border-[#D1D5DB] dark:border-[#374151] text-[#111827] dark:text-[#F9FAFB]"
          >
            <option value="view">Can view</option>
            <option value="edit">Can edit</option>
          </select>
          <button
            type="submit"
            className="h-9 px-3 rounded-lg bg-[#111827] dark:bg-[#F9FAFB] text-white dark:text-[#111827] text-sm font-medium flex items-center gap-1 cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            <span>Add</span>
          </button>
        </form>

        {/* People list */}
        <div className="space-y-2.5">
          <h3 className="text-xs font-medium text-[#6B7280] dark:text-[#9CA3AF]">
            People with access
          </h3>
          <div className="divide-y divide-[#F3F4F6] dark:divide-[#1F2937] max-h-44 overflow-y-auto">
            <div className="py-2 flex items-center justify-between text-sm">
              <div>
                <p className="font-medium text-[#111827] dark:text-[#F9FAFB]">You</p>
                <p className="text-xs text-[#6B7280] dark:text-[#9CA3AF]">Workspace owner</p>
              </div>
              <span className="text-xs text-[#6B7280] dark:text-[#9CA3AF]">Owner</span>
            </div>
            {collaborators.map((person) => (
              <div key={person.id} className="py-2 flex items-center justify-between gap-2 text-sm">
                <div className="min-w-0">
                  <p className="font-medium text-[#111827] dark:text-[#F9FAFB] truncate">
                    {person.name}
                  </p>
                  <p className="text-xs text-[#6B7280] dark:text-[#9CA3AF] truncate">
                    {person.email}
                  </p>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <select
                    value={person.access}
                    onChange={(e) =>
                      setCollaborators((prev) =>
                        prev.map((c) =>
                          c.id === person.id
                            ? { ...c, access: e.target.value as ShareAccess }
                            : c,
                        ),
                      )
                    }
                    aria-label={`Access for ${person.name}`}
                    className="h-7 px-2 text-xs rounded-md bg-[#F9FAFB] dark:bg-[#161E2E] border border-[#E5E7EB] dark:border-[#374151] text-[#111827] dark:text-[#F9FAFB]"
                  >
                    <option value="view">Can view</option>
                    <option value="edit">Can edit</option>
                  </select>
                  <button
                    type="button"
                    onClick={() =>
                      setCollaborators((prev) => prev.filter((c) => c.id !== person.id))
                    }
                    aria-label={`Remove ${person.name}`}
                    className="p-1 text-[#9CA3AF] hover:text-[#DC2626] cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Link access */}
        <div className="pt-4 border-t border-[#F3F4F6] dark:border-[#1F2937] space-y-3">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              {linkEnabled ? (
                <Globe className="w-4 h-4 text-[#2563EB] shrink-0" />
              ) : (
                <Lock className="w-4 h-4 text-[#6B7280] shrink-0" />
              )}
              <div>
                <p className="text-sm font-medium text-[#111827] dark:text-[#F9FAFB]">
                  {linkEnabled ? 'Anyone with the link' : 'Restricted access'}
                </p>
                <p className="text-xs text-[#6B7280] dark:text-[#9CA3AF]">
                  {linkEnabled
                    ? `Link holders can ${linkAccess} this item`
                    : 'Only invited people can open this item'}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              {linkEnabled && (
                <select
                  value={linkAccess}
                  onChange={(e) => setLinkAccess(e.target.value as ShareAccess)}
                  aria-label="Link access level"
                  className="h-8 px-2 text-xs rounded-md bg-[#F9FAFB] dark:bg-[#161E2E] border border-[#E5E7EB] dark:border-[#374151] text-[#111827] dark:text-[#F9FAFB]"
                >
                  <option value="view">Can view</option>
                  <option value="edit">Can edit</option>
                </select>
              )}
              <button
                type="button"
                role="switch"
                aria-checked={linkEnabled}
                onClick={() => setLinkEnabled((prev) => !prev)}
                className={`relative w-10 h-5.5 rounded-full transition-colors cursor-pointer ${
                  linkEnabled ? 'bg-[#2563EB]' : 'bg-[#D1D5DB] dark:bg-[#374151]'
                }`}
              >
                <span
                  className={`block w-4 h-4 rounded-full bg-white shadow-sm transform transition-transform mt-[3px] ${
                    linkEnabled ? 'translate-x-[21px]' : 'translate-x-[3px]'
                  }`}
                />
              </button>
            </div>
          </div>

          {linkEnabled && (
            <div className="flex items-center gap-2">
              <div className="flex-1 h-9 px-3 rounded-lg bg-[#F3F4F6] dark:bg-[#1F2937] flex items-center gap-2 min-w-0">
                <Link2 className="w-3.5 h-3.5 text-[#6B7280] shrink-0" />
                <span className="text-xs font-mono text-[#4B5563] dark:text-[#D1D5DB] truncate">
                  {item.share.shareUrl}
                </span>
              </div>
              <button
                type="button"
                onClick={handleCopy}
                className="h-9 px-3 rounded-lg border border-[#E5E7EB] dark:border-[#374151] text-xs font-medium text-[#111827] dark:text-[#F9FAFB] hover:bg-[#F3F4F6] dark:hover:bg-[#1F2937] flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-[#16A34A]" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? 'Copied' : 'Copy link'}</span>
              </button>
            </div>
          )}
        </div>

        <div className="flex items-center justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="h-9 px-3.5 rounded-lg text-sm text-[#4B5563] dark:text-[#D1D5DB] hover:bg-[#F3F4F6] dark:hover:bg-[#1F2937] cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSave}
            className="h-9 px-4 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-sm font-medium cursor-pointer"
          >
            Save changes
          </button>
        </div>
      </div>
    </ModalShell>
  );
}

export function ConfirmModal({
  title,
  description,
  confirmLabel,
  destructive = false,
  onConfirm,
  onClose,
}: {
  title: string;
  description: string;
  confirmLabel: string;
  destructive?: boolean;
  onConfirm: () => void;
  onClose: () => void;
}) {
  return (
    <ModalShell title={title} onClose={onClose} maxWidth="max-w-sm">
      <div className="space-y-5">
        <p className="text-sm text-[#4B5563] dark:text-[#D1D5DB] leading-relaxed">
          {description}
        </p>
        <div className="flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="h-9 px-3.5 rounded-lg text-sm text-[#4B5563] dark:text-[#D1D5DB] hover:bg-[#F3F4F6] dark:hover:bg-[#1F2937] cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={`h-9 px-4 rounded-lg text-white text-sm font-medium cursor-pointer ${
              destructive
                ? 'bg-[#DC2626] hover:bg-[#B91C1C]'
                : 'bg-[#2563EB] hover:bg-[#1D4ED8]'
            }`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </ModalShell>
  );
}

export function ChangePasswordModal({
  onSaved,
  onClose,
}: {
  onSaved: () => void;
  onClose: () => void;
}) {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [hint, setHint] = useState(getPasswordHint);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!currentPassword) {
      setError('Enter your current password.');
      return;
    }
    if (newPassword.length < 4) {
      setError('New password must be at least 4 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('New passwords do not match.');
      return;
    }
    setSaving(true);
    try {
      const ok = await verifyVaultPassword(currentPassword);
      if (!ok) {
        setError('Current password is incorrect.');
        setSaving(false);
        return;
      }
      await setVaultPassword(newPassword, hint);
      onSaved();
    } catch {
      setError('Could not update password.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <ModalShell title="Change vault password" onClose={onClose} maxWidth="max-w-sm">
      <form onSubmit={(e) => void handleSubmit(e)} className="space-y-3.5">
        <div>
          <label
            htmlFor="cur-pw"
            className="block text-xs font-medium text-[#374151] dark:text-[#D1D5DB] mb-1"
          >
            Current password
          </label>
          <input
            id="cur-pw"
            type="password"
            value={currentPassword}
            onChange={(e) => {
              setCurrentPassword(e.target.value);
              if (error) setError('');
            }}
            autoFocus
            autoComplete="current-password"
            className="w-full h-9 px-3 text-sm rounded-lg bg-[#F9FAFB] dark:bg-[#161E2E] border border-[#D1D5DB] dark:border-[#374151] text-[#111827] dark:text-[#F9FAFB] focus:outline-none focus:border-[#2563EB]"
          />
        </div>
        <div>
          <label
            htmlFor="new-pw"
            className="block text-xs font-medium text-[#374151] dark:text-[#D1D5DB] mb-1"
          >
            New password
          </label>
          <input
            id="new-pw"
            type="password"
            value={newPassword}
            onChange={(e) => {
              setNewPassword(e.target.value);
              if (error) setError('');
            }}
            autoComplete="new-password"
            className="w-full h-9 px-3 text-sm rounded-lg bg-[#F9FAFB] dark:bg-[#161E2E] border border-[#D1D5DB] dark:border-[#374151] text-[#111827] dark:text-[#F9FAFB] focus:outline-none focus:border-[#2563EB]"
          />
        </div>
        <div>
          <label
            htmlFor="confirm-new-pw"
            className="block text-xs font-medium text-[#374151] dark:text-[#D1D5DB] mb-1"
          >
            Confirm new password
          </label>
          <input
            id="confirm-new-pw"
            type="password"
            value={confirmPassword}
            onChange={(e) => {
              setConfirmPassword(e.target.value);
              if (error) setError('');
            }}
            autoComplete="new-password"
            className="w-full h-9 px-3 text-sm rounded-lg bg-[#F9FAFB] dark:bg-[#161E2E] border border-[#D1D5DB] dark:border-[#374151] text-[#111827] dark:text-[#F9FAFB] focus:outline-none focus:border-[#2563EB]"
          />
        </div>
        <div>
          <label
            htmlFor="new-pw-hint"
            className="block text-xs font-medium text-[#374151] dark:text-[#D1D5DB] mb-1"
          >
            Hint (optional)
          </label>
          <input
            id="new-pw-hint"
            type="text"
            value={hint}
            onChange={(e) => setHint(e.target.value)}
            className="w-full h-9 px-3 text-sm rounded-lg bg-[#F9FAFB] dark:bg-[#161E2E] border border-[#D1D5DB] dark:border-[#374151] text-[#111827] dark:text-[#F9FAFB] focus:outline-none focus:border-[#2563EB]"
          />
        </div>

        {error && (
          <p role="alert" className="text-[12.5px] text-[#DC2626] dark:text-[#F87171]">
            {error}
          </p>
        )}

        <div className="flex items-center justify-end gap-2 pt-1">
          <button
            type="button"
            onClick={onClose}
            className="h-9 px-3.5 rounded-lg text-sm text-[#4B5563] dark:text-[#D1D5DB] hover:bg-[#F3F4F6] dark:hover:bg-[#1F2937] cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="h-9 px-4 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-sm font-medium disabled:opacity-50 cursor-pointer"
          >
            {saving ? 'Updating…' : 'Update password'}
          </button>
        </div>
      </form>
    </ModalShell>
  );
}

export function DownloadUrlModal({
  onStartDownload,
  onClose,
}: {
  onStartDownload: (url: string, filename: string) => void;
  onClose: () => void;
}) {
  const [url, setUrl] = useState('');
  const [filename, setFilename] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const trimmed = url.trim();
    if (!trimmed) {
      setError('Paste a direct file URL.');
      return;
    }
    let parsed: URL;
    try {
      parsed = new URL(trimmed);
      if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
        setError('URL must start with https:// or http://');
        return;
      }
    } catch {
      setError('Enter a valid URL starting with https:// or http://');
      return;
    }
    const inferred =
      filename.trim() ||
      decodeURIComponent(parsed.pathname.split('/').filter(Boolean).pop() || 'downloaded-file');
    onStartDownload(trimmed, inferred);
  };

  return (
    <ModalShell title="Download from link" onClose={onClose} maxWidth="max-w-md">
      <form onSubmit={handleSubmit} className="space-y-4">
        <p className="text-[13px] text-[#6B7280] dark:text-[#9CA3AF] leading-relaxed">
          Paste a direct download link from Chrome or any browser to stream and save it inside your vault.
        </p>
        <div>
          <label
            htmlFor="dl-url-input"
            className="block text-xs font-medium text-[#374151] dark:text-[#D1D5DB] mb-1"
          >
            Direct file URL
          </label>
          <input
            id="dl-url-input"
            type="url"
            value={url}
            onChange={(e) => {
              setUrl(e.target.value);
              if (error) setError('');
            }}
            placeholder="https://example.com/file.mp4"
            autoFocus
            className="w-full h-10 px-3 text-sm rounded-lg bg-[#F9FAFB] dark:bg-[#161E2E] border border-[#D1D5DB] dark:border-[#374151] text-[#111827] dark:text-[#F9FAFB] focus:outline-none focus:border-[#2563EB]"
          />
        </div>
        <div>
          <label
            htmlFor="dl-name-input"
            className="block text-xs font-medium text-[#374151] dark:text-[#D1D5DB] mb-1"
          >
            File name (optional)
          </label>
          <input
            id="dl-name-input"
            type="text"
            value={filename}
            onChange={(e) => setFilename(e.target.value)}
            placeholder="Detected from URL if blank"
            className="w-full h-10 px-3 text-sm rounded-lg bg-[#F9FAFB] dark:bg-[#161E2E] border border-[#D1D5DB] dark:border-[#374151] text-[#111827] dark:text-[#F9FAFB] focus:outline-none focus:border-[#2563EB]"
          />
        </div>
        {error && (
          <p role="alert" className="text-[12.5px] text-[#DC2626] dark:text-[#F87171]">
            {error}
          </p>
        )}
        <div className="flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="h-9 px-3.5 rounded-lg text-sm text-[#4B5563] dark:text-[#D1D5DB] hover:bg-[#F3F4F6] dark:hover:bg-[#1F2937] cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="h-9 px-4 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-sm font-medium cursor-pointer"
          >
            Save to vault
          </button>
        </div>
      </form>
    </ModalShell>
  );
}
