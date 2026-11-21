import React from 'react';

export interface EventToastProps {
  message?: string | null;
  onDismiss?: () => void;
}

export const EventToast: React.FC<EventToastProps> = ({ message, onDismiss }) => {
  if (!message) return null;

  return (
    <div
      className="fixed bottom-8 right-8 z-50 flex max-w-sm items-start gap-3
                 rounded-2xl border border-white/10 bg-slate-900/90 p-5 shadow-[0_10px_40px_rgba(0,0,0,0.5)]
                 backdrop-blur-xl animate-toast-in group"
      role="status" aria-live="polite"
    >
      <div className="mt-0.5 h-2 w-2 shrink-0 rounded-full bg-emerald-500 shadow-[0_0_10px_rgba(16,185,129,1)] animate-pulse" />
      <span className="text-sm font-medium text-slate-200">{message}</span>
      {onDismiss && (
        <button
          type="button"
          className="ml-auto text-slate-500 transition hover:text-white"
          onClick={onDismiss} aria-label="Đóng"
        >×</button>
      )}
    </div>
  );
};