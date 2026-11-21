import React, { useEffect, useMemo, useState } from 'react';
import { TaskData } from '../../services/contractService';
import { getErrorMessage } from '../../utils/errors';
import { formatHash, hashString } from '../../utils/format';

export interface SubmitEvidenceFormProps {
  tasks?: TaskData[];
  onSubmit: (taskId: bigint, evidence: string, proofHash: string) => Promise<unknown>;
  disabled?: boolean;
}

export const SubmitEvidenceForm: React.FC<SubmitEvidenceFormProps> = ({
  tasks = [],
  onSubmit,
  disabled,
}) => {
  const [taskId, setTaskId] = useState('1');
  const [proof, setProof] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  useEffect(() => {
    if (tasks.length > 0 && !tasks.some((t) => t.id.toString() === taskId)) {
      setTaskId(tasks[0].id.toString());
    }
  }, [tasks, taskId]);

  const trimmedProof = proof.trim();
  const proofHash = useMemo(() => (trimmedProof ? hashString(trimmedProof) : ''), [trimmedProof]);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    const parsed = Number(taskId);
    if (!Number.isInteger(parsed) || parsed <= 0) {
      setError('Vui lòng chọn hoặc nhập Task ID hợp lệ.');
      return;
    }
    if (!trimmedProof || !proofHash) {
      setError('Vui lòng nhập link file/commit hoặc hash bằng chứng.');
      return;
    }

    setBusy(true);
    setError(null);
    setSuccess(null);
    try {
      await onSubmit(BigInt(parsed), trimmedProof, proofHash);
      setSuccess(`Đã nộp bằng chứng cho task #${parsed}.`);
      setProof('');
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="card group relative flex h-full flex-col overflow-hidden">
      <div className="absolute left-0 top-0 h-1 w-full bg-gradient-to-r from-emerald-500 to-teal-500" />

      <div className="mb-6 flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/20 text-emerald-400">
          <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12"
            />
          </svg>
        </div>
        <div>
          <h2 className="text-lg font-bold text-white">Nộp Bằng Chứng</h2>
          <p className="text-xs text-slate-400">Bước 3: Gửi link commit/file hoặc hash hoàn thành</p>
        </div>
      </div>

      <form className="flex flex-1 flex-col gap-4" onSubmit={(e) => void handleSubmit(e)}>
        <div>
          <label className="form-label" htmlFor="evidence-task">
            Task
          </label>
          {tasks.length > 0 ? (
            <select
              id="evidence-task"
              className="form-input"
              value={taskId}
              onChange={(e) => setTaskId(e.target.value)}
              disabled={busy || disabled}
            >
              {tasks.map((t) => (
                <option key={t.id.toString()} value={t.id.toString()}>
                  {t.title} · #{t.id.toString()}
                </option>
              ))}
            </select>
          ) : (
            <input
              id="evidence-task"
              type="number"
              min={1}
              className="form-input"
              value={taskId}
              onChange={(e) => setTaskId(e.target.value)}
              disabled={busy || disabled}
            />
          )}
        </div>

        <div className="flex flex-1 flex-col">
          <label className="form-label" htmlFor="evidence-proof">
            Link commit / file hoặc hash bằng chứng
          </label>
          <textarea
            id="evidence-proof"
            className="form-input flex-1 resize-none py-3"
            value={proof}
            onChange={(e) => setProof(e.target.value)}
            placeholder="VD: https://github.com/org/repo/commit/abc123 hoặc commit hash..."
            disabled={busy || disabled}
          />
        </div>

        <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-3">
          <p className="text-[0.65rem] font-bold uppercase tracking-wider text-emerald-500/70">
            Proof Hash (Bytes32)
          </p>
          <code className="mt-1 block break-all font-mono text-sm text-emerald-400">
            {proofHash ? formatHash(proofHash, 20) : 'Chưa có dữ liệu...'}
          </code>
        </div>

        <button type="submit" className="btn btn-success mt-auto w-full" disabled={busy || disabled}>
          {busy ? 'Đang nộp…' : 'Xác Nhận Nộp Bài'}
        </button>
        {error && <p className="text-sm text-red-400">{error}</p>}
        {success && <p className="text-sm text-emerald-400">{success}</p>}
      </form>
    </section>
  );
};