import React, { useEffect, useState } from 'react';

export interface RejectModalProps {
  open: boolean;
  taskTitle?: string;
  submitting?: boolean;
  error?: string | null;
  onClose: () => void;
  onSubmit: (reason: string) => void;
}

export const RejectModal: React.FC<RejectModalProps> = ({
  open,
  taskTitle,
  submitting = false,
  error,
  onClose,
  onSubmit,
}) => {
  const [reason, setReason] = useState('');
  const [localError, setLocalError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setReason('');
      setLocalError(null);
    }
  }, [open]);

  if (!open) return null;

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const trimmed = reason.trim();
    if (!trimmed) {
      setLocalError('Lý do từ chối không được để trống (contract cần reason).');
      return;
    }
    onSubmit(trimmed);
  };

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/70 p-5 backdrop-blur-sm"
      role="presentation"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-xl border border-slate-800 bg-slate-900 p-5 shadow-2xl"
        role="dialog"
        aria-modal="true"
        aria-labelledby="reject-title"
        onClick={(e) => e.stopPropagation()}
      >
        <h3 id="reject-title" className="mb-1 text-lg font-semibold">
          Từ chối task
        </h3>
        {taskTitle && <p className="mb-4 text-sm text-slate-400">{taskTitle}</p>}

        <form className="flex flex-col gap-3" onSubmit={handleSubmit}>
          <label className="form-label" htmlFor="reject-reason">
            Lý do (bắt buộc)
          </label>
          <textarea
            id="reject-reason"
            rows={3}
            className="form-input resize-y"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="VD: Bằng chứng không khớp yêu cầu"
            disabled={submitting}
          />
          {(localError || error) && (
            <p className="text-sm text-red-400">{localError ?? error}</p>
          )}
          <div className="mt-1 flex justify-end gap-2">
            <button
              type="button"
              className="btn btn-ghost"
              onClick={onClose}
              disabled={submitting}
            >
              Huỷ
            </button>
            <button type="submit" className="btn btn-danger" disabled={submitting}>
              {submitting ? 'Đang gửi…' : 'Từ chối'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};