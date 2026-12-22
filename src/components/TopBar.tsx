import { useEffect, useRef } from 'react';
import {
  ChevronRight,
  LayoutGrid,
  List,
  Menu,
  PanelRight,
  Search,
  X,
} from 'lucide-react';
import type { SidebarSection, StorageItem, ViewMode } from '../types/storage';

interface TopBarProps {
  activeSection: SidebarSection;
  breadcrumbs: StorageItem[];
  onNavigateRoot: () => void;
  onNavigateFolder: (folderId: string) => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  viewMode: ViewMode;
  onViewModeChange: (mode: ViewMode) => void;
  detailsOpen: boolean;
  onToggleDetails: () => void;
  onOpenMobileMenu: () => void;
}

const SECTION_LABELS: Record<SidebarSection, string> = {
  files: 'My files',
  recent: 'Recent',
  starred: 'Starred',
  shared: 'Shared',
  trash: 'Trash',
  storage: 'Storage',
};

export function TopBar({
  activeSection,
  breadcrumbs,
  onNavigateRoot,
  onNavigateFolder,
  searchQuery,
  onSearchChange,
  viewMode,
  onViewModeChange,
  detailsOpen,
  onToggleDetails,
  onOpenMobileMenu,
}: TopBarProps) {
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const inEditable =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable);

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        inputRef.current?.focus();
        inputRef.current?.select();
      } else if (e.key === '/' && !inEditable) {
        e.preventDefault();
        inputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, []);

  return (
    <header className="h-14 sticky top-0 z-30 bg-[#FFFFFF]/95 dark:bg-[#111827]/95 backdrop-blur-sm border-b border-[#E5E7EB] dark:border-[#1F2937] px-4 lg:px-6 flex items-center justify-between gap-4 shrink-0">
      {/* Left: Mobile trigger + Breadcrumbs */}
      <div className="flex items-center gap-2 min-w-0 flex-1">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation"
          className="lg:hidden p-2 -ml-1.5 rounded-lg text-[#4B5563] dark:text-[#D1D5DB] hover:bg-[#F3F4F6] dark:hover:bg-[#1F2937]"
        >
          <Menu className="w-5 h-5" />
        </button>

        <nav
          aria-label="Breadcrumb"
          className="flex items-center gap-1 min-w-0 overflow-x-auto text-sm"
        >
          <button
            type="button"
            onClick={onNavigateRoot}
            className={`px-1.5 py-1 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeSection === 'files' && breadcrumbs.length > 0
                ? 'text-[#6B7280] dark:text-[#9CA3AF] hover:text-[#111827] dark:hover:text-[#F9FAFB] hover:bg-[#F3F4F6] dark:hover:bg-[#1F2937]'
                : 'font-display font-semibold text-[#111827] dark:text-[#F9FAFB]'
            }`}
          >
            {SECTION_LABELS[activeSection]}
          </button>

          {activeSection === 'files' &&
            breadcrumbs.map((crumb, index) => {
              const isLast = index === breadcrumbs.length - 1;
              return (
                <div key={crumb.id} className="flex items-center gap-1 min-w-0 shrink-0">
                  <ChevronRight className="w-3.5 h-3.5 text-[#9CA3AF] dark:text-[#6B7280] shrink-0" />
                  <button
                    type="button"
                    onClick={() => onNavigateFolder(crumb.id)}
                    className={`px-1.5 py-1 rounded-md transition-colors max-w-[180px] truncate cursor-pointer ${
                      isLast
                        ? 'font-display font-semibold text-[#111827] dark:text-[#F9FAFB]'
                        : 'text-[#6B7280] dark:text-[#9CA3AF] hover:text-[#111827] dark:hover:text-[#F9FAFB] hover:bg-[#F3F4F6] dark:hover:bg-[#1F2937]'
                    }`}
                    title={crumb.name}
                  >
                    {crumb.name}
                  </button>
                </div>
              );
            })}
        </nav>
      </div>

      {/* Right: Search + View Mode + Inspector */}
      <div className="flex items-center gap-2.5 shrink-0">
        {activeSection !== 'storage' && (
          <div className="relative w-44 sm:w-64 md:w-72">
            <Search
              className="w-4 h-4 text-[#9CA3AF] dark:text-[#6B7280] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              ref={inputRef}
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search files and folders"
              aria-label="Search files and folders"
              className="w-full h-9 pl-9 pr-8 text-[13px] rounded-lg bg-[#F3F4F6] dark:bg-[#1F2937] text-[#111827] dark:text-[#F9FAFB] placeholder:text-[#6B7280] dark:placeholder:text-[#9CA3AF] border border-transparent focus:border-[#2563EB] dark:focus:border-[#3B82F6] focus:bg-[#FFFFFF] dark:focus:bg-[#111827] focus:outline-none transition-colors"
            />
            {searchQuery ? (
              <button
                type="button"
                onClick={() => onSearchChange('')}
                aria-label="Clear search"
                className="absolute right-2 top-1/2 -translate-y-1/2 p-1 rounded text-[#6B7280] hover:text-[#111827] dark:hover:text-[#F9FAFB] cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            ) : (
              <span className="hidden sm:inline font-mono text-[11px] text-[#9CA3AF] dark:text-[#6B7280] absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none">
                /
              </span>
            )}
          </div>
        )}

        {activeSection !== 'storage' && (
          <div
            className="hidden sm:flex items-center p-0.5 rounded-lg bg-[#F3F4F6] dark:bg-[#1F2937] shrink-0"
            role="group"
            aria-label="View mode"
          >
            <button
              type="button"
              onClick={() => onViewModeChange('list')}
              aria-label="List view"
              aria-pressed={viewMode === 'list'}
              className={`h-8 w-8 flex items-center justify-center rounded-md transition-colors cursor-pointer ${
                viewMode === 'list'
                  ? 'bg-[#FFFFFF] dark:bg-[#111827] text-[#111827] dark:text-[#F9FAFB] shadow-xs'
                  : 'text-[#6B7280] dark:text-[#9CA3AF] hover:text-[#111827] dark:hover:text-[#F9FAFB]'
              }`}
            >
              <List className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => onViewModeChange('grid')}
              aria-label="Grid view"
              aria-pressed={viewMode === 'grid'}
              className={`h-8 w-8 flex items-center justify-center rounded-md transition-colors cursor-pointer ${
                viewMode === 'grid'
                  ? 'bg-[#FFFFFF] dark:bg-[#111827] text-[#111827] dark:text-[#F9FAFB] shadow-xs'
                  : 'text-[#6B7280] dark:text-[#9CA3AF] hover:text-[#111827] dark:hover:text-[#F9FAFB]'
              }`}
            >
              <LayoutGrid className="w-4 h-4" />
            </button>
          </div>
        )}

        {activeSection !== 'storage' && (
          <button
            type="button"
            onClick={onToggleDetails}
            aria-label="Toggle details panel"
            aria-pressed={detailsOpen}
            className={`h-9 w-9 flex items-center justify-center rounded-lg border transition-colors cursor-pointer shrink-0 ${
              detailsOpen
                ? 'border-[#2563EB]/40 bg-[#EFF6FF] dark:bg-[#1E3A8A]/30 text-[#1D4ED8] dark:text-[#93C5FD]'
                : 'border-[#E5E7EB] dark:border-[#1F2937] text-[#4B5563] dark:text-[#D1D5DB] hover:bg-[#F3F4F6] dark:hover:bg-[#1F2937]'
            }`}
          >
            <PanelRight className="w-4 h-4" />
          </button>
        )}
      </div>
    </header>
  );
}
