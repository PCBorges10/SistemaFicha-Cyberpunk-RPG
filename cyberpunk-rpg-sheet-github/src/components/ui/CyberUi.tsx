"use client";

import React, { useEffect } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Info,
  X,
  XCircle,
} from "lucide-react";
import { DynamicIcon, ICON_OPTIONS } from "@/lib/icons";
import { useSheet } from "@/context/SheetContext";

export function CyberModal({
  open,
  onClose,
  title,
  subtitle,
  children,
  maxWidth = "max-w-2xl",
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  maxWidth?: string;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 overflow-y-auto"
      onClick={onClose}
    >
      <div
        className={`relative w-full ${maxWidth} cyber-panel border-[#363d4f] rounded-sm my-auto max-h-[90vh] flex flex-col overflow-hidden`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 px-5 py-4 border-b border-[#252a36] bg-[#11141c]">
          <div>
            <div className="flex items-center gap-2">
              <span className="inline-block w-1.5 h-4 bg-[#fcee0a]" />
              <h3 className="text-base sm:text-lg font-bold tracking-wide uppercase text-slate-100">
                {title}
              </h3>
            </div>
            {subtitle && (
              <p className="text-xs text-slate-400 mt-1 font-mono-tech">
                {subtitle}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-[#fcee0a] hover:bg-white/5 rounded transition-colors cursor-pointer"
            aria-label="Fechar"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="p-5 overflow-y-auto">{children}</div>
      </div>
    </div>
  );
}

export function ConfirmModal({
  open,
  onClose,
  onConfirm,
  title,
  description,
  confirmLabel = "Confirmar Exclusão",
  danger = true,
}: {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  description: string;
  confirmLabel?: string;
  danger?: boolean;
}) {
  return (
    <CyberModal open={open} onClose={onClose} title={title} maxWidth="max-w-md">
      <div className="space-y-5">
        <div className="flex items-start gap-3 p-3.5 rounded bg-[#ff003c]/10 border border-[#ff003c]/30">
          <AlertTriangle className="w-5 h-5 text-[#ff003c] shrink-0 mt-0.5" />
          <p className="text-sm text-slate-200 leading-relaxed">{description}</p>
        </div>
        <div className="flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-mono-tech uppercase tracking-wider border border-[#363d4f] text-slate-300 hover:border-slate-400 hover:text-white rounded-sm transition-colors cursor-pointer"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={() => {
              onConfirm();
              onClose();
            }}
            className={`px-4 py-2 text-xs font-mono-tech font-bold uppercase tracking-wider rounded-sm transition-all cursor-pointer ${
              danger
                ? "bg-[#ff003c] text-white hover:bg-[#e10035] neon-red-glow"
                : "bg-[#fcee0a] text-black hover:bg-[#e8db05] neon-yellow-glow"
            }`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </CyberModal>
  );
}

export function ToastStack() {
  const { toasts, dismissToast } = useSheet();

  if (toasts.length === 0) return null;

  return (
    <div className="fixed bottom-4 right-4 z-[60] flex flex-col gap-2 max-w-sm w-[calc(100vw-2rem)] pointer-events-none">
      {toasts.map((toast) => {
        const styles = {
          success: "border-[#22c55e]/60 bg-[#0d1812]/95 text-[#86efac]",
          error: "border-[#ff003c]/70 bg-[#1a0a10]/95 text-[#ff8aa3]",
          warning: "border-[#fcee0a]/70 bg-[#1a1808]/95 text-[#fcee0a]",
          info: "border-[#00f0ff]/60 bg-[#08171c]/95 text-[#67e8f9]",
        }[toast.type];

        const Icon = {
          success: CheckCircle2,
          error: XCircle,
          warning: AlertTriangle,
          info: Info,
        }[toast.type];

        return (
          <div
            key={toast.id}
            className={`pointer-events-auto flex items-start gap-3 p-3.5 border rounded-sm shadow-2xl backdrop-blur-md animate-tab-in ${styles}`}
          >
            <Icon className="w-4 h-4 shrink-0 mt-0.5" />
            <div className="flex-1 min-w-0">
              <div className="text-xs font-mono-tech font-bold uppercase tracking-wider text-slate-100">
                {toast.title}
              </div>
              {toast.message && (
                <div className="text-xs text-slate-300 mt-0.5 leading-snug">
                  {toast.message}
                </div>
              )}
            </div>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              className="text-slate-400 hover:text-white cursor-pointer"
              aria-label="Fechar aviso"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
}

export function IconPicker({
  value,
  onChange,
}: {
  value: string;
  onChange: (key: string) => void;
}) {
  return (
    <div className="grid grid-cols-6 sm:grid-cols-9 gap-1.5 p-2 rounded bg-[#090b10] border border-[#252a36]">
      {ICON_OPTIONS.map((opt) => {
        const selected = value === opt.key;
        return (
          <button
            key={opt.key}
            type="button"
            title={opt.label}
            onClick={() => onChange(opt.key)}
            className={`flex items-center justify-center p-2 rounded-sm border transition-all cursor-pointer ${
              selected
                ? "border-[#fcee0a] bg-[#fcee0a]/15 text-[#fcee0a]"
                : "border-transparent text-slate-400 hover:text-slate-100 hover:bg-white/5"
            }`}
          >
            <DynamicIcon name={opt.key} className="w-4 h-4" />
          </button>
        );
      })}
    </div>
  );
}

export function SectionHeader({
  title,
  subtitle,
  tag,
  actions,
}: {
  title: string;
  subtitle?: string;
  tag?: string;
  actions?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 pb-4 border-b border-[#252a36]">
      <div>
        {tag && (
          <div className="text-[10px] font-mono-tech uppercase tracking-[0.22em] text-[#fcee0a] mb-1">
            // {tag}
          </div>
        )}
        <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-white uppercase">
          {title}
        </h2>
        {subtitle && (
          <p className="text-xs sm:text-sm text-slate-400 mt-1">{subtitle}</p>
        )}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function ProgressBar({
  value,
  max,
  color = "#fcee0a",
  height = "h-2",
}: {
  value: number;
  max: number;
  color?: string;
  height?: string;
}) {
  const pct = max > 0 ? Math.max(0, Math.min(100, (value / max) * 100)) : 0;
  return (
    <div
      className={`w-full ${height} bg-[#090b10] border border-[#252a36] rounded-xs overflow-hidden`}
    >
      <div
        className="h-full transition-all duration-300"
        style={{
          width: `${pct}%`,
          backgroundColor: color,
          boxShadow: `0 0 10px ${color}66`,
        }}
      />
    </div>
  );
}

export const INPUT_CLASS =
  "w-full bg-[#090b10] border border-[#2a303f] focus:border-[#fcee0a] focus:outline-none rounded-sm px-3 py-2 text-sm text-slate-100 placeholder:text-slate-600 transition-colors";

export const LABEL_CLASS =
  "block text-[11px] font-mono-tech uppercase tracking-wider text-slate-400 mb-1.5";
