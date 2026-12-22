import { AlertCircle, CheckCircle2, Loader2, X } from 'lucide-react';
import type { ToastMessage, UploadTask } from '../types/storage';
import { formatBytes } from '../utils/format';

interface UploadQueueProps {
  tasks: UploadTask[];
  onClearDone: () => void;
  onDismissTask: (id: string) => void;
  onCancelTask: (id: string) => void;
  toasts: ToastMessage[];
  onDismissToast: (id: string) => void;
}

export function UploadQueue({
  tasks,
  onClearDone,
  onDismissTask,
  onCancelTask,
  toasts,
  onDismissToast,
}: UploadQueueProps) {
  const hasVisibleTasks = tasks.length > 0;
  const activeCount = tasks.filter((t) => t.status === 'uploading').length;

  return (
    <div className="fixed bottom-4 right-4 z-50 flex flex-col gap-2.5 w-[340px] max-w-[calc(100vw-2rem)] pointer-events-none">
      {/* Toasts */}
      {toasts.map((toast) => (
        <div
          key={toast.id}
          role="status"
          className="pointer-events-auto flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-lg bg-[#111827] dark:bg-[#F9FAFB] text-white dark:text-[#111827] text-[13px] shadow-lg"
        >
          <span className="break-words min-w-0">{toast.text}</span>
          <button
            type="button"
            onClick={() => onDismissToast(toast.id)}
            aria-label="Dismiss notification"
            className="p-0.5 opacity-70 hover:opacity-100 cursor-pointer shrink-0"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      ))}

      {/* Upload Queue */}
      {hasVisibleTasks && (
        <div className="pointer-events-auto rounded-lg bg-[#FFFFFF] dark:bg-[#111827] border border-[#E5E7EB] dark:border-[#1F2937] shadow-lg overflow-hidden">
          <div className="px-3.5 py-2.5 border-b border-[#F3F4F6] dark:border-[#1F2937] flex items-center justify-between">
            <span className="text-[13px] font-medium text-[#111827] dark:text-[#F9FAFB] tabular-nums">
              {activeCount > 0
                ? `Saving ${activeCount} ${activeCount === 1 ? 'file' : 'files'}`
                : `${tasks.length} ${tasks.length === 1 ? 'transfer' : 'transfers'} finished`}
            </span>
            {activeCount === 0 && (
              <button
                type="button"
                onClick={onClearDone}
                className="text-xs text-[#6B7280] hover:text-[#111827] dark:hover:text-[#F9FAFB] cursor-pointer"
              >
                Clear
              </button>
            )}
          </div>
          <ul className="max-h-60 overflow-y-auto divide-y divide-[#F3F4F6] dark:divide-[#1F2937]">
            {tasks.map((task) => (
              <li key={task.id} className="px-3.5 py-2.5 flex items-start gap-2.5">
                <div className="pt-0.5 shrink-0">
                  {task.status === 'uploading' && (
                    <Loader2 className="w-4 h-4 text-[#2563EB] animate-spin" />
                  )}
                  {task.status === 'done' && (
                    <CheckCircle2 className="w-4 h-4 text-[#16A34A]" />
                  )}
                  {(task.status === 'error' || task.status === 'canceled') && (
                    <AlertCircle
                      className={`w-4 h-4 ${
                        task.status === 'canceled' ? 'text-[#6B7280]' : 'text-[#DC2626]'
                      }`}
                    />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-[13px] text-[#111827] dark:text-[#F9FAFB] truncate">
                    {task.name}
                  </p>
                  <div className="flex items-center justify-between gap-2 text-[11px] text-[#6B7280] dark:text-[#9CA3AF] tabular-nums">
                    <span>
                      {task.status === 'uploading' && task.bytesLoaded !== undefined && task.size > 0
                        ? `${formatBytes(task.bytesLoaded)} / ${formatBytes(task.size)}`
                        : task.size > 0
                          ? formatBytes(task.size)
                          : 'Streaming'}
                    </span>
                    <span className="shrink-0">
                      {task.status === 'uploading'
                        ? `${Math.round(task.progress)}%`
                        : task.status === 'done'
                          ? 'Saved'
                          : task.status === 'canceled'
                            ? 'Canceled'
                            : 'Failed'}
                    </span>
                  </div>
                  {task.status === 'error' && task.error && (
                    <p className="mt-1 text-[11px] text-[#DC2626] dark:text-[#F87171] leading-snug">
                      {task.error}
                    </p>
                  )}
                  {task.status === 'uploading' && (
                    <div className="mt-1.5 h-1 rounded-full bg-[#E5E7EB] dark:bg-[#1F2937] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[#2563EB] transition-all duration-150"
                        style={{ width: `${Math.max(2, task.progress)}%` }}
                      />
                    </div>
                  )}
                </div>
                {task.status === 'uploading' ? (
                  <button
                    type="button"
                    onClick={() => onCancelTask(task.id)}
                    aria-label={`Cancel ${task.name}`}
                    className="p-1 rounded text-[#6B7280] hover:text-[#DC2626] cursor-pointer shrink-0"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => onDismissTask(task.id)}
                    aria-label={`Dismiss ${task.name}`}
                    className="p-1 rounded text-[#9CA3AF] hover:text-[#111827] dark:hover:text-[#F9FAFB] cursor-pointer shrink-0"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
