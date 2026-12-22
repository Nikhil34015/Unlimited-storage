import { useEffect, useState } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  Pencil,
  Save,
  Share2,
  Star,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import type { StorageItem } from '../types/storage';
import { getBlob } from '../services/storageDb';
import { formatBytes, formatFullDate, isEditableTextFile } from '../utils/format';
import { extensionDisplay, FileIcon } from './FileIcon';

interface PreviewModalProps {
  item: StorageItem | null;
  siblingFiles: StorageItem[];
  onNavigate: (item: StorageItem) => void;
  onClose: () => void;
  onDownload: (item: StorageItem) => void;
  onToggleStar: (item: StorageItem) => void;
  onOpenShare: (item: StorageItem) => void;
  onSaveTextContent: (item: StorageItem, content: string) => Promise<void>;
}

export function PreviewModal({
  item,
  siblingFiles,
  onNavigate,
  onClose,
  onDownload,
  onToggleStar,
  onOpenShare,
  onSaveTextContent,
}: PreviewModalProps) {
  const [objectUrl, setObjectUrl] = useState<string | null>(null);
  const [textContent, setTextContent] = useState<string | null>(null);
  const [draftText, setDraftText] = useState('');
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [loading, setLoading] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [copied, setCopied] = useState(false);
  const [svgMode, setSvgMode] = useState<'preview' | 'code'>('preview');

  const currentIndex = item ? siblingFiles.findIndex((f) => f.id === item.id) : -1;
  const prevFile = currentIndex > 0 ? siblingFiles[currentIndex - 1] : null;
  const nextFile =
    currentIndex >= 0 && currentIndex < siblingFiles.length - 1
      ? siblingFiles[currentIndex + 1]
      : null;

  const itemId = item?.id ?? null;
  const itemHasBlob = item?.hasBlob ?? false;
  const itemAssetUrl = item?.assetUrl ?? '';
  const itemExtension = item?.extension ?? '';
  const itemMimeType = item?.mimeType ?? '';

  useEffect(() => {
    let active = true;
    let createdUrl: string | null = null;

    setObjectUrl(null);
    setTextContent(null);
    setDraftText('');
    setIsEditing(false);
    setZoom(1);
    setSvgMode('preview');

    if (!itemId) return;

    const load = async () => {
      setLoading(true);
      try {
        if (itemHasBlob) {
          const blob = await getBlob(itemId);
          if (!active) return;
          if (blob) {
            if (isEditableTextFile({ extension: itemExtension, mimeType: itemMimeType })) {
              const text = await blob.text();
              if (!active) return;
              setTextContent(text);
              setDraftText(text);
            }
            createdUrl = URL.createObjectURL(blob);
            setObjectUrl(createdUrl);
          }
        } else if (itemAssetUrl) {
          setObjectUrl(itemAssetUrl);
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    void load();

    return () => {
      active = false;
      if (createdUrl) URL.revokeObjectURL(createdUrl);
    };
  }, [itemId, itemHasBlob, itemAssetUrl, itemExtension, itemMimeType]);

  useEffect(() => {
    if (!item) return;
    const handleKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const typing =
        target && (target.tagName === 'TEXTAREA' || target.tagName === 'INPUT');

      if (e.key === 'Escape') {
        if (isEditing) {
          setIsEditing(false);
          setDraftText(textContent ?? '');
        } else {
          onClose();
        }
      } else if (!typing && e.key === 'ArrowLeft' && prevFile) {
        onNavigate(prevFile);
      } else if (!typing && e.key === 'ArrowRight' && nextFile) {
        onNavigate(nextFile);
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [item, isEditing, textContent, prevFile, nextFile, onNavigate, onClose]);

  if (!item) return null;

  const isSvg = item.extension.toLowerCase() === 'svg' || item.mimeType === 'image/svg+xml';
  const isImage = item.category === 'image';
  const isVideo = item.category === 'video';
  const isAudio = item.category === 'audio';
  const isPdf = item.extension.toLowerCase() === 'pdf' || item.mimeType === 'application/pdf';
  const isText = isEditableTextFile(item) && textContent !== null;

  const handleCopyText = async () => {
    const content = isEditing ? draftText : textContent;
    if (!content) return;
    try {
      await navigator.clipboard.writeText(content);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failure
    }
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      await onSaveTextContent(item, draftText);
      setTextContent(draftText);
      setIsEditing(false);
    } finally {
      setIsSaving(false);
    }
  };

  const renderCsvTable = (csv: string) => {
    const rows = csv
      .trim()
      .split(/\r?\n/)
      .filter((line) => line.length > 0)
      .slice(0, 100)
      .map((line) => line.split(',').map((cell) => cell.trim()));

    if (rows.length === 0) return null;
    const header = rows[0];
    const body = rows.slice(1);

    return (
      <div className="w-full overflow-auto rounded-lg border border-[#E5E7EB] dark:border-[#1F2937] bg-[#FFFFFF] dark:bg-[#111827]">
        <table className="w-full border-collapse text-left text-[13px]">
          <thead>
            <tr className="border-b border-[#E5E7EB] dark:border-[#1F2937] bg-[#F9FAFB] dark:bg-[#161E2E]">
              {header.map((col, i) => (
                <th
                  key={i}
                  className="px-4 py-2.5 font-medium text-[#374151] dark:text-[#D1D5DB] whitespace-nowrap"
                >
                  {col}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-[#F3F4F6] dark:divide-[#1F2937]">
            {body.map((row, ri) => (
              <tr key={ri}>
                {row.map((cell, ci) => (
                  <td
                    key={ci}
                    className={`px-4 py-2 text-[#111827] dark:text-[#F9FAFB] whitespace-nowrap ${
                      ci > 0 && /^[\d.,%+-]+$/.test(cell) ? 'font-mono tabular-nums' : ''
                    }`}
                  >
                    {cell}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col bg-[#0B0F17]/90 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label={`Preview ${item.name}`}
    >
      {/* Top Toolbar */}
      <div className="h-14 px-4 lg:px-6 flex items-center justify-between gap-4 border-b border-white/10 text-white shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <FileIcon item={item} size="md" />
          <div className="min-w-0">
            <h2 className="text-[14px] font-medium truncate">{item.name}</h2>
            <p className="text-[12px] text-white/60 tabular-nums truncate">
              {extensionDisplay(item)} · {formatBytes(item.size)} · Modified{' '}
              {formatFullDate(item.updatedAt)}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {isSvg && (
            <div className="flex items-center p-0.5 rounded-md bg-white/10 mr-1">
              <button
                type="button"
                onClick={() => setSvgMode('preview')}
                className={`px-2.5 py-1 text-xs rounded cursor-pointer ${
                  svgMode === 'preview' ? 'bg-white text-[#111827] font-medium' : 'text-white/80'
                }`}
              >
                Render
              </button>
              <button
                type="button"
                onClick={() => setSvgMode('code')}
                className={`px-2.5 py-1 text-xs rounded cursor-pointer ${
                  svgMode === 'code' ? 'bg-white text-[#111827] font-medium' : 'text-white/80'
                }`}
              >
                Source
              </button>
            </div>
          )}

          {isImage && (!isSvg || svgMode === 'preview') && (
            <div className="hidden sm:flex items-center gap-1 mr-1">
              <button
                type="button"
                onClick={() => setZoom((z) => Math.max(0.5, z - 0.25))}
                aria-label="Zoom out"
                className="p-2 rounded-lg text-white/80 hover:text-white hover:bg-white/10 cursor-pointer"
              >
                <ZoomOut className="w-4 h-4" />
              </button>
              <span className="text-xs font-mono tabular-nums w-11 text-center text-white/80">
                {Math.round(zoom * 100)}%
              </span>
              <button
                type="button"
                onClick={() => setZoom((z) => Math.min(3, z + 0.25))}
                aria-label="Zoom in"
                className="p-2 rounded-lg text-white/80 hover:text-white hover:bg-white/10 cursor-pointer"
              >
                <ZoomIn className="w-4 h-4" />
              </button>
            </div>
          )}

          {isText && (!isSvg || svgMode === 'code') && (
            <>
              <button
                type="button"
                onClick={handleCopyText}
                className="h-8 px-2.5 rounded-lg text-xs text-white/85 hover:text-white hover:bg-white/10 flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? 'Copied' : 'Copy'}</span>
              </button>
              {isEditing ? (
                <button
                  type="button"
                  disabled={isSaving}
                  onClick={handleSave}
                  className="h-8 px-3 rounded-lg bg-[#2563EB] hover:bg-[#3B82F6] text-xs font-medium text-white flex items-center gap-1.5 cursor-pointer whitespace-nowrap disabled:opacity-60"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>{isSaving ? 'Saving' : 'Save'}</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setIsEditing(true)}
                  className="h-8 px-2.5 rounded-lg text-xs text-white/85 hover:text-white hover:bg-white/10 flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                >
                  <Pencil className="w-3.5 h-3.5" />
                  <span>Edit</span>
                </button>
              )}
            </>
          )}

          <button
            type="button"
            onClick={() => onToggleStar(item)}
            aria-label={item.starred ? 'Remove star' : 'Star file'}
            className="p-2 rounded-lg text-white/80 hover:text-white hover:bg-white/10 cursor-pointer"
          >
            <Star
              className={`w-4 h-4 ${item.starred ? 'text-[#FBBF24] fill-[#FBBF24]' : ''}`}
            />
          </button>
          <button
            type="button"
            onClick={() => onOpenShare(item)}
            aria-label="Share file"
            className="p-2 rounded-lg text-white/80 hover:text-white hover:bg-white/10 cursor-pointer"
          >
            <Share2 className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => onDownload(item)}
            aria-label="Download file"
            className="p-2 rounded-lg text-white/80 hover:text-white hover:bg-white/10 cursor-pointer"
          >
            <Download className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close preview"
            className="p-2 rounded-lg text-white/80 hover:text-white hover:bg-white/10 cursor-pointer ml-1"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Content Viewport */}
      <div
        className="flex-1 relative overflow-auto flex items-center justify-center p-4 sm:p-8"
        onClick={(e) => {
          if (e.target === e.currentTarget) onClose();
        }}
      >
        {/* Previous / Next Navigation */}
        {prevFile && (
          <button
            type="button"
            onClick={() => onNavigate(prevFile)}
            aria-label={`Previous file: ${prevFile.name}`}
            className="fixed left-4 top-1/2 -translate-y-1/2 z-20 w-10 h-10 rounded-full bg-black/50 hover:bg-black/75 text-white flex items-center justify-center cursor-pointer transition-colors"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
        )}
        {nextFile && (
          <button
            type="button"
            onClick={() => onNavigate(nextFile)}
            aria-label={`Next file: ${nextFile.name}`}
            className="fixed right-4 top-1/2 -translate-y-1/2 z-20 w-10 h-10 rounded-full bg-black/50 hover:bg-black/75 text-white flex items-center justify-center cursor-pointer transition-colors"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        )}

        {loading && (
          <p className="text-sm text-white/70">Loading preview…</p>
        )}

        {!loading && isImage && (!isSvg || svgMode === 'preview') && objectUrl && (
          <div className="max-w-full max-h-full overflow-auto flex items-center justify-center">
            <img
              src={objectUrl}
              alt={item.name}
              referrerPolicy="no-referrer"
              style={{ transform: `scale(${zoom})`, transformOrigin: 'center' }}
              className="max-w-[85vw] max-h-[78vh] object-contain rounded-md bg-white/5 transition-transform duration-150"
            />
          </div>
        )}

        {!loading && isVideo && objectUrl && (
          <video
            src={objectUrl}
            controls
            className="max-w-[85vw] max-h-[78vh] rounded-lg bg-black"
          />
        )}

        {!loading && isAudio && objectUrl && (
          <div className="w-full max-w-md p-6 rounded-xl bg-[#111827] border border-white/10 text-center space-y-4">
            <div className="flex justify-center">
              <FileIcon item={item} size="lg" />
            </div>
            <p className="text-sm font-medium text-white truncate">{item.name}</p>
            <audio src={objectUrl} controls className="w-full" />
          </div>
        )}

        {!loading && isPdf && objectUrl && (
          <iframe
            src={objectUrl}
            title={item.name}
            className="w-full max-w-4xl h-[80vh] rounded-lg bg-white border border-white/10"
          />
        )}

        {!loading && isText && (!isSvg || svgMode === 'code') && (
          <div className="w-full max-w-4xl h-[78vh] flex flex-col">
            {isEditing ? (
              <textarea
                value={draftText}
                onChange={(e) => setDraftText(e.target.value)}
                autoFocus
                className="flex-1 w-full p-5 rounded-lg bg-[#FFFFFF] dark:bg-[#111827] text-[#111827] dark:text-[#F3F4F6] font-mono text-[13px] leading-relaxed border border-[#E5E7EB] dark:border-[#374151] focus:outline-none focus:ring-2 focus:ring-[#2563EB] resize-none"
                spellCheck={false}
              />
            ) : item.extension.toLowerCase() === 'csv' ? (
              <div className="flex-1 overflow-auto">{renderCsvTable(textContent ?? '')}</div>
            ) : (
              <pre className="flex-1 w-full p-5 rounded-lg bg-[#FFFFFF] dark:bg-[#111827] text-[#111827] dark:text-[#E5E7EB] font-mono text-[13px] leading-relaxed overflow-auto whitespace-pre-wrap break-words border border-[#E5E7EB] dark:border-[#1F2937]">
                {textContent}
              </pre>
            )}
          </div>
        )}

        {!loading && !isImage && !isVideo && !isAudio && !isPdf && !isText && (
          <div className="w-full max-w-sm p-8 rounded-xl bg-[#111827] border border-white/10 text-center space-y-4">
            <div className="flex justify-center">
              <FileIcon item={item} size="lg" />
            </div>
            <div>
              <p className="text-base font-medium text-white truncate">{item.name}</p>
              <p className="mt-1 text-sm text-white/60 tabular-nums">
                {extensionDisplay(item)} · {formatBytes(item.size)}
              </p>
            </div>
            <p className="text-xs text-white/50">
              Preview isn&apos;t available for this file format. Download it to open locally.
            </p>
            <button
              type="button"
              onClick={() => onDownload(item)}
              className="h-9 px-4 rounded-lg bg-[#2563EB] hover:bg-[#3B82F6] text-white text-sm font-medium inline-flex items-center gap-2 cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>Download</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
