import { useEffect, useRef, useState } from 'react';
import {
  ChevronDown,
  Clock,
  FilePlus2,
  FolderOpen,
  FolderPlus,
  HardDrive,
  Link2,
  Lock,
  Moon,
  Plus,
  Star,
  Sun,
  Trash2,
  Upload,
  Users,
  X,
} from 'lucide-react';
import type { SidebarSection } from '../types/storage';
import { DEFAULT_QUOTA_BYTES, formatBytes } from '../utils/format';

interface SidebarProps {
  activeSection: SidebarSection;
  onSelectSection: (section: SidebarSection) => void;
  totalUsedBytes: number;
  trashCount: number;
  starredCount: number;
  sharedCount: number;
  onTriggerFileUpload: () => void;
  onTriggerFolderUpload: () => void;
  onOpenNewFolder: () => void;
  onOpenNewDocument: () => void;
  onOpenDownloadUrl: () => void;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onLockVault: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export function Sidebar({
  activeSection,
  onSelectSection,
  totalUsedBytes,
  trashCount,
  starredCount,
  sharedCount,
  onTriggerFileUpload,
  onTriggerFolderUpload,
  onOpenNewFolder,
  onOpenNewDocument,
  onOpenDownloadUrl,
  theme,
  onToggleTheme,
  onLockVault,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const handleClick = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    document.addEventListener('mousedown', handleClick);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleClick);
      document.removeEventListener('keydown', handleKey);
    };
  }, [menuOpen]);

  const usagePercent = Math.min(100, (totalUsedBytes / DEFAULT_QUOTA_BYTES) * 100);

  const navItems: Array<{
    id: SidebarSection;
    label: string;
    icon: typeof FolderOpen;
    count?: number;
  }> = [
    { id: 'files', label: 'My files', icon: FolderOpen },
    { id: 'recent', label: 'Recent', icon: Clock },
    { id: 'starred', label: 'Starred', icon: Star, count: starredCount || undefined },
    { id: 'shared', label: 'Shared', icon: Users, count: sharedCount || undefined },
    { id: 'trash', label: 'Trash', icon: Trash2, count: trashCount || undefined },
  ];

  const handleNav = (id: SidebarSection) => {
    onSelectSection(id);
    onCloseMobile();
  };

  const sidebarContent = (
    <div className="flex flex-col h-full w-[252px] bg-[#FFFFFF] dark:bg-[#111827] border-r border-[#E5E7EB] dark:border-[#1F2937] select-none">
      {/* Brand Wordmark */}
      <div className="h-14 px-5 flex items-center justify-between shrink-0">
        <button
          type="button"
          onClick={() => handleNav('files')}
          className="flex items-center gap-2.5 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] rounded-md"
        >
          <span className="w-7 h-7 rounded-lg bg-[#2563EB] dark:bg-[#3B82F6] flex items-center justify-center shrink-0">
            <svg
              viewBox="0 0 20 20"
              fill="none"
              className="w-4 h-4 text-white"
              aria-hidden="true"
            >
              <path
                d="M4 13.5L10 4L16 13.5H4Z"
                stroke="currentColor"
                strokeWidth="1.9"
                strokeLinejoin="round"
              />
              <path
                d="M4 16H16"
                stroke="currentColor"
                strokeWidth="1.9"
                strokeLinecap="round"
              />
            </svg>
          </span>
          <span className="font-display font-bold text-[17px] tracking-[-0.02em] text-[#111827] dark:text-[#F9FAFB] whitespace-nowrap">
            Vaultline
          </span>
        </button>

        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Close navigation"
          className="lg:hidden p-1.5 rounded-md text-[#6B7280] hover:text-[#111827] dark:hover:text-[#F3F4F6] hover:bg-[#F3F4F6] dark:hover:bg-[#1F2937]"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Primary Action */}
      <div className="px-4 pt-2 pb-4 relative" ref={menuRef}>
        <div className="flex items-stretch">
          <button
            type="button"
            onClick={onTriggerFileUpload}
            className="flex-1 flex items-center justify-center gap-2 h-10 px-4 bg-[#2563EB] hover:bg-[#1D4ED8] dark:bg-[#2563EB] dark:hover:bg-[#3B82F6] text-white text-sm font-medium rounded-l-lg transition-colors cursor-pointer whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] focus-visible:ring-offset-2 dark:focus-visible:ring-offset-[#111827]"
          >
            <Upload className="w-4 h-4 shrink-0" strokeWidth={2} />
            <span>Upload</span>
          </button>
          <button
            type="button"
            onClick={() => setMenuOpen((prev) => !prev)}
            aria-label="More upload and create options"
            aria-expanded={menuOpen}
            className="w-9 h-10 flex items-center justify-center bg-[#2563EB] hover:bg-[#1D4ED8] dark:bg-[#2563EB] dark:hover:bg-[#3B82F6] text-white border-l border-white/20 rounded-r-lg transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] focus-visible:ring-offset-2 dark:focus-visible:ring-offset-[#111827]"
          >
            <ChevronDown className={`w-4 h-4 transition-transform ${menuOpen ? 'rotate-180' : ''}`} />
          </button>
        </div>

        {menuOpen && (
          <div className="absolute left-4 right-4 top-[54px] z-40 py-1.5 bg-[#FFFFFF] dark:bg-[#1A2234] border border-[#E5E7EB] dark:border-[#2C374B] rounded-lg shadow-lg">
            <button
              type="button"
              onClick={() => {
                setMenuOpen(false);
                onTriggerFileUpload();
              }}
              className="w-full px-3.5 py-2 flex items-center gap-2.5 text-sm text-[#1F2937] dark:text-[#E5E7EB] hover:bg-[#F3F4F6] dark:hover:bg-[#253046] text-left cursor-pointer"
            >
              <Upload className="w-4 h-4 text-[#6B7280] dark:text-[#9CA3AF]" />
              <span>Upload files</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setMenuOpen(false);
                onTriggerFolderUpload();
              }}
              className="w-full px-3.5 py-2 flex items-center gap-2.5 text-sm text-[#1F2937] dark:text-[#E5E7EB] hover:bg-[#F3F4F6] dark:hover:bg-[#253046] text-left cursor-pointer"
            >
              <Plus className="w-4 h-4 text-[#6B7280] dark:text-[#9CA3AF]" />
              <span>Upload folder</span>
            </button>
            <div className="my-1 border-t border-[#F3F4F6] dark:border-[#2C374B]" />
            <button
              type="button"
              onClick={() => {
                setMenuOpen(false);
                onOpenNewFolder();
              }}
              className="w-full px-3.5 py-2 flex items-center gap-2.5 text-sm text-[#1F2937] dark:text-[#E5E7EB] hover:bg-[#F3F4F6] dark:hover:bg-[#253046] text-left cursor-pointer"
            >
              <FolderPlus className="w-4 h-4 text-[#6B7280] dark:text-[#9CA3AF]" />
              <span>New folder</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setMenuOpen(false);
                onOpenNewDocument();
              }}
              className="w-full px-3.5 py-2 flex items-center gap-2.5 text-sm text-[#1F2937] dark:text-[#E5E7EB] hover:bg-[#F3F4F6] dark:hover:bg-[#253046] text-left cursor-pointer"
            >
              <FilePlus2 className="w-4 h-4 text-[#6B7280] dark:text-[#9CA3AF]" />
              <span>New document</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setMenuOpen(false);
                onOpenDownloadUrl();
              }}
              className="w-full px-3.5 py-2 flex items-center gap-2.5 text-sm text-[#1F2937] dark:text-[#E5E7EB] hover:bg-[#F3F4F6] dark:hover:bg-[#253046] text-left cursor-pointer"
            >
              <Link2 className="w-4 h-4 text-[#6B7280] dark:text-[#9CA3AF]" />
              <span>Download from link</span>
            </button>
          </div>
        )}
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-3 space-y-0.5 overflow-y-auto" aria-label="Workspace navigation">
        {navItems.map(({ id, label, icon: Icon, count }) => {
          const isActive = activeSection === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => handleNav(id)}
              className={`w-full flex items-center justify-between h-9 px-3 rounded-lg text-[14px] transition-colors cursor-pointer whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] ${
                isActive
                  ? 'bg-[#EFF6FF] dark:bg-[#1E3A8A]/30 text-[#1D4ED8] dark:text-[#93C5FD] font-medium'
                  : 'text-[#374151] dark:text-[#D1D5DB] hover:bg-[#F3F4F6] dark:hover:bg-[#1F2937]'
              }`}
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <Icon
                  className={`w-[17px] h-[17px] shrink-0 ${
                    isActive
                      ? 'text-[#2563EB] dark:text-[#60A5FA]'
                      : 'text-[#6B7280] dark:text-[#9CA3AF]'
                  }`}
                  strokeWidth={isActive ? 2 : 1.75}
                />
                <span className="truncate">{label}</span>
              </span>
              {typeof count === 'number' && (
                <span
                  className={`text-xs font-mono tabular-nums ${
                    isActive
                      ? 'text-[#2563EB] dark:text-[#93C5FD]'
                      : 'text-[#9CA3AF] dark:text-[#6B7280]'
                  }`}
                >
                  {count}
                </span>
              )}
            </button>
          );
        })}

        <div className="pt-4 mt-4 border-t border-[#F3F4F6] dark:border-[#1F2937]">
          <button
            type="button"
            onClick={() => handleNav('storage')}
            className={`w-full flex items-center gap-2.5 h-9 px-3 rounded-lg text-[14px] transition-colors cursor-pointer whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] ${
              activeSection === 'storage'
                ? 'bg-[#EFF6FF] dark:bg-[#1E3A8A]/30 text-[#1D4ED8] dark:text-[#93C5FD] font-medium'
                : 'text-[#374151] dark:text-[#D1D5DB] hover:bg-[#F3F4F6] dark:hover:bg-[#1F2937]'
            }`}
          >
            <HardDrive
              className={`w-[17px] h-[17px] shrink-0 ${
                activeSection === 'storage'
                  ? 'text-[#2563EB] dark:text-[#60A5FA]'
                  : 'text-[#6B7280] dark:text-[#9CA3AF]'
              }`}
              strokeWidth={activeSection === 'storage' ? 2 : 1.75}
            />
            <span>Storage</span>
          </button>

          <button
            type="button"
            onClick={() => handleNav('storage')}
            className="w-full px-3 pt-2.5 pb-1 text-left cursor-pointer group focus:outline-none"
          >
            <div className="h-1.5 w-full rounded-full bg-[#E5E7EB] dark:bg-[#1F2937] overflow-hidden">
              <div
                className="h-full rounded-full bg-[#2563EB] dark:bg-[#3B82F6] transition-all duration-300"
                style={{ width: `${Math.max(usagePercent, totalUsedBytes > 0 ? 2 : 0)}%` }}
              />
            </div>
            <p className="mt-2 text-xs text-[#6B7280] dark:text-[#9CA3AF] tabular-nums group-hover:text-[#111827] dark:group-hover:text-[#E5E7EB] transition-colors">
              {formatBytes(totalUsedBytes)} of {formatBytes(DEFAULT_QUOTA_BYTES)} used
            </p>
          </button>
        </div>
      </nav>

      {/* Bottom Security & Theme Controls */}
      <div className="px-4 py-2.5 border-t border-[#E5E7EB] dark:border-[#1F2937] shrink-0 space-y-0.5">
        <button
          type="button"
          onClick={() => {
            onCloseMobile();
            onLockVault();
          }}
          className="w-full flex items-center gap-2 h-9 px-2.5 rounded-lg text-[13px] text-[#4B5563] dark:text-[#D1D5DB] hover:bg-[#F3F4F6] dark:hover:bg-[#1F2937] transition-colors cursor-pointer"
        >
          <Lock className="w-4 h-4 text-[#6B7280]" />
          <span>Lock vault</span>
        </button>
        <button
          type="button"
          onClick={onToggleTheme}
          className="w-full flex items-center justify-between h-9 px-2.5 rounded-lg text-[13px] text-[#4B5563] dark:text-[#D1D5DB] hover:bg-[#F3F4F6] dark:hover:bg-[#1F2937] transition-colors cursor-pointer"
        >
          <span className="flex items-center gap-2">
            {theme === 'light' ? (
              <Moon className="w-4 h-4 text-[#6B7280]" />
            ) : (
              <Sun className="w-4 h-4 text-[#FBBF24]" />
            )}
            <span>{theme === 'light' ? 'Dark mode' : 'Light mode'}</span>
          </span>
          <span className="text-[11px] font-mono text-[#9CA3AF] dark:text-[#6B7280]">
            {theme === 'light' ? 'Light' : 'Dark'}
          </span>
        </button>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:block shrink-0 h-screen sticky top-0">{sidebarContent}</aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/40 backdrop-blur-[1px]"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative z-10 h-full shadow-xl">{sidebarContent}</div>
        </div>
      )}
    </>
  );
}
