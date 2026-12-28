import React, { useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  Building2,
  CheckCircle2,
  Clock,
  Info,
  Sparkles,
  X,
  XCircle,
} from 'lucide-react';

export interface ToastItem {
  id: string;
  type: 'success' | 'error' | 'info' | 'warning';
  message: string;
}

export function BrandLogo({
  dark = false,
  compact = false,
}: {
  dark?: boolean;
  compact?: boolean;
}) {
  return (
    <span className="inline-flex items-center gap-2.5 select-none whitespace-nowrap shrink-0">
      <span className="w-8 h-8 rounded-lg bg-gradient-to-br from-[#4169E1] via-[#6366F1] to-[#22D3EE] flex items-center justify-center shadow-sm shadow-[#4169E1]/30">
        <Sparkles className="w-4 h-4 text-white" />
      </span>
      {!compact && (
        <span
          className={`text-lg font-bold tracking-tight font-display ${
            dark ? 'text-white' : 'text-[#101B3D] dark:text-white'
          }`}
        >
          Hire<span className="text-[#4169E1] dark:text-[#22D3EE]">Smart AI</span>
        </span>
      )}
    </span>
  );
}

export function ToastContainer({
  toasts,
  onDismiss,
}: {
  toasts: ToastItem[];
  onDismiss: (id: string) => void;
}) {
  if (!toasts.length) return null;
  return (
    <div className="no-print fixed bottom-5 right-5 z-[100] flex flex-col gap-2.5 max-w-sm w-full pointer-events-none px-4 sm:px-0">
      {toasts.map((t) => {
        const icon =
          t.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 text-[#10B981] shrink-0 mt-0.5" />
          ) : t.type === 'error' ? (
            <XCircle className="w-4 h-4 text-[#EF4444] shrink-0 mt-0.5" />
          ) : t.type === 'warning' ? (
            <AlertTriangle className="w-4 h-4 text-[#F59E0B] shrink-0 mt-0.5" />
          ) : (
            <Info className="w-4 h-4 text-[#4169E1] dark:text-[#22D3EE] shrink-0 mt-0.5" />
          );
        return (
          <div
            key={t.id}
            role="status"
            className="animate-fade-up pointer-events-auto flex items-start gap-3 bg-white dark:bg-[#111C38] border border-slate-200 dark:border-[#203159] rounded-xl px-4 py-3 shadow-lg shadow-[#101B3D]/10 text-sm text-[#172033] dark:text-slate-100"
          >
            {icon}
            <span className="flex-1 leading-snug text-xs font-medium">{t.message}</span>
            <button
              onClick={() => onDismiss(t.id)}
              aria-label="Dismiss notification"
              className="text-slate-400 hover:text-slate-700 dark:hover:text-white transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}

export function Modal({
  open,
  onClose,
  title,
  subtitle,
  children,
  size = 'md',
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  size?: 'sm' | 'md' | 'lg' | 'xl';
}) {
  if (!open) return null;
  const maxW =
    size === 'sm'
      ? 'max-w-md'
      : size === 'lg'
      ? 'max-w-2xl'
      : size === 'xl'
      ? 'max-w-4xl'
      : 'max-w-lg';
  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-center justify-center bg-[#0B1224]/60 backdrop-blur-[2px] p-4 overflow-y-auto"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className={`animate-modal-in w-full ${maxW} bg-white dark:bg-[#111C38] border border-slate-200 dark:border-[#203159] rounded-2xl shadow-2xl shadow-[#101B3D]/20 overflow-hidden my-auto`}
      >
        <div className="flex items-start justify-between gap-4 px-6 py-4.5 border-b border-slate-200 dark:border-[#203159]">
          <div>
            <h2 className="text-lg font-semibold text-[#101B3D] dark:text-white font-display">{title}</h2>
            {subtitle && <p className="text-xs text-[#64748B] dark:text-slate-400 mt-0.5">{subtitle}</p>}
          </div>
          <button
            onClick={onClose}
            aria-label="Close modal"
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-[#1B2B52] transition-colors shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-6 max-h-[82vh] overflow-y-auto jc-scroll">{children}</div>
      </div>
    </div>
  );
}

export function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel = 'Confirm',
  destructive = false,
  onConfirm,
  onCancel,
}: {
  open: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  destructive?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  return (
    <Modal open={open} onClose={onCancel} title={title} size="sm">
      <p className="text-sm text-[#64748B] dark:text-slate-300 leading-relaxed">{message}</p>
      <div className="mt-6 flex items-center justify-end gap-3">
        <button
          onClick={onCancel}
          className="px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-[#203159] rounded-lg hover:bg-slate-50 dark:hover:bg-[#1B2B52] transition-colors whitespace-nowrap"
        >
          Cancel
        </button>
        <button
          onClick={onConfirm}
          className={`px-4 py-2 text-sm font-medium text-white rounded-lg transition-colors whitespace-nowrap ${
            destructive
              ? 'bg-[#EF4444] hover:bg-red-600'
              : 'bg-[#101B3D] hover:bg-[#4169E1]'
          }`}
        >
          {confirmLabel}
        </button>
      </div>
    </Modal>
  );
}

export function EmptyState({
  title,
  description,
  actionLabel,
  onAction,
  icon,
}: {
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
  icon?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center text-center py-14 px-6 border border-dashed border-slate-300 dark:border-[#263A66] rounded-2xl bg-slate-50/60 dark:bg-[#111C38]/60">
      <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#4169E1]/12 to-[#6366F1]/12 flex items-center justify-center text-[#4169E1] dark:text-[#22D3EE] mb-4">
        {icon || <Sparkles className="w-5 h-5" />}
      </div>
      <p className="text-base font-semibold text-[#101B3D] dark:text-white font-display">{title}</p>
      <p className="text-sm text-[#64748B] dark:text-slate-400 mt-1.5 max-w-md">{description}</p>
      {actionLabel && onAction && (
        <button
          onClick={onAction}
          className="mt-5 px-4 py-2 text-sm font-medium text-white bg-[#101B3D] hover:bg-[#4169E1] rounded-lg transition-colors whitespace-nowrap"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}

export function SkeletonCard({ rows = 3 }: { rows?: number }) {
  return (
    <div className="bg-white dark:bg-[#111C38] border border-slate-200 dark:border-[#203159] rounded-2xl p-5 space-y-3">
      <div className="flex items-center gap-3">
        <div className="w-11 h-11 rounded-xl sh-skeleton shrink-0" />
        <div className="flex-1 space-y-2">
          <div className="h-4 w-2/3 rounded sh-skeleton" />
          <div className="h-3 w-1/3 rounded sh-skeleton" />
        </div>
      </div>
      {Array.from({ length: Math.max(0, rows - 1) }).map((_, i) => (
        <div key={i} className={`h-3 rounded sh-skeleton ${i % 2 === 0 ? 'w-full' : 'w-4/5'}`} />
      ))}
    </div>
  );
}

export function StatusIndicator({
  tone,
  label,
}: {
  tone: 'success' | 'warning' | 'danger' | 'info' | 'neutral';
  label: string;
}) {
  if (tone === 'success') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#059669] dark:text-[#34D399] whitespace-nowrap">
        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
        {label}
      </span>
    );
  }
  if (tone === 'warning') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#D97706] dark:text-[#FBBF24] whitespace-nowrap">
        <Clock className="w-3.5 h-3.5 shrink-0" />
        {label}
      </span>
    );
  }
  if (tone === 'danger') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#DC2626] dark:text-[#F87171] whitespace-nowrap">
        <AlertCircle className="w-3.5 h-3.5 shrink-0" />
        {label}
      </span>
    );
  }
  if (tone === 'info') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#4169E1] dark:text-[#60A5FA] whitespace-nowrap">
        <Info className="w-3.5 h-3.5 shrink-0" />
        {label}
      </span>
    );
  }
  return <span className="text-xs font-medium text-[#64748B] dark:text-slate-400 whitespace-nowrap">{label}</span>;
}

export function ImageWithFallback({
  src,
  alt,
  className = '',
  fallbackLabel,
}: {
  src?: string;
  alt: string;
  className?: string;
  fallbackLabel?: string;
}) {
  const [failed, setFailed] = useState(false);
  if (!src || failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-slate-100 to-slate-200 dark:from-[#162447] dark:to-[#101B3D] text-slate-500 dark:text-slate-400 ${className}`}
      >
        <Building2 className="w-7 h-7 opacity-60 mb-1" />
        {fallbackLabel && <span className="text-xs font-medium">{fallbackLabel}</span>}
      </div>
    );
  }
  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}

export function formatSalary(min: number, max: number, currency = 'USD'): string {
  const fmt = new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
    maximumFractionDigits: 0,
  });
  return `${fmt.format(min)} – ${fmt.format(max)}`;
}

export function formatShortDate(iso: string): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export function formatDateTime(iso: string): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function applicationStatusTone(status: string): 'success' | 'warning' | 'danger' | 'info' | 'neutral' {
  switch (status) {
    case 'SELECTED':
      return 'success';
    case 'INTERVIEW_SCHEDULED':
    case 'SHORTLISTED':
    case 'ASSESSMENT':
      return 'info';
    case 'UNDER_REVIEW':
    case 'APPLIED':
      return 'warning';
    case 'REJECTED':
      return 'danger';
    default:
      return 'neutral';
  }
}

export function SectionHeader({
  title,
  description,
  action,
}: {
  title: string;
  description?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-slate-200 dark:border-[#203159]">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#101B3D] dark:text-white font-display">{title}</h1>
        {description && <p className="text-sm text-[#64748B] dark:text-slate-400 mt-1">{description}</p>}
      </div>
      {action && <div className="flex items-center gap-2 shrink-0">{action}</div>}
    </div>
  );
}

export function StatTile({
  label,
  value,
  sublabel,
  icon,
  accent,
}: {
  label: string;
  value: string | number;
  sublabel?: string;
  icon?: React.ReactNode;
  accent?: 'blue' | 'indigo' | 'cyan' | 'emerald' | 'amber';
}) {
  const iconTone =
    accent === 'indigo'
      ? 'bg-[#6366F1]/12 text-[#6366F1]'
      : accent === 'cyan'
      ? 'bg-[#22D3EE]/15 text-[#0891B2] dark:text-[#22D3EE]'
      : accent === 'emerald'
      ? 'bg-[#10B981]/12 text-[#10B981]'
      : accent === 'amber'
      ? 'bg-[#F59E0B]/12 text-[#F59E0B]'
      : 'bg-[#4169E1]/12 text-[#4169E1] dark:text-[#60A5FA]';

  return (
    <div className="sh-card-hover bg-white dark:bg-[#111C38] border border-slate-200 dark:border-[#203159] rounded-2xl p-5 flex items-start justify-between gap-3">
      <div className="min-w-0">
        <p className="text-xs font-medium text-[#64748B] dark:text-slate-400 truncate">{label}</p>
        <p className="text-2xl sm:text-[26px] font-bold text-[#101B3D] dark:text-white mt-2 tabular-nums font-display tracking-tight">
          {value}
        </p>
        {sublabel && <p className="text-xs text-[#64748B] dark:text-slate-400 mt-1">{sublabel}</p>}
      </div>
      {icon && (
        <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${iconTone}`}>
          {icon}
        </div>
      )}
    </div>
  );
}
