import React, { useEffect, useState } from 'react';
import { isAddress } from 'ethers';
import { GroupData } from '../../services/contractService';
import { getErrorMessage } from '../../utils/errors';

export interface CreateTaskFormProps {
  groups?: GroupData[];
  onSubmit: (
    groupId: bigint,
    title: string,
    description: string,
    assignee: string
  ) => Promise<unknown>;
  disabled?: boolean;
}

export const CreateTaskForm: React.FC<CreateTaskFormProps> = ({
  groups = [],
  onSubmit,
  disabled,
}) => {
  const [groupId, setGroupId] = useState('1');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [assignee, setAssignee] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  useEffect(() => {
    if (groups.length > 0 && !groups.some((g) => g.id.toString() === groupId)) {
      setGroupId(groups[0].id.toString());
    }
  }, [groups, groupId]);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    const parsed = Number(groupId);
    const trimmedTitle = title.trim();
    const trimmedDesc = description.trim();
    const trimmedAssignee = assignee.trim();

    if (!Number.isInteger(parsed) || parsed <= 0) {
      setError('Vui lòng chọn hoặc nhập Group ID hợp lệ.');
      return;
    }
    if (!trimmedTitle) {
      setError('Tiêu đề task không được để trống.');
      return;
    }
    if (!isAddress(trimmedAssignee)) {
      setError('Địa chỉ ví người nhận task (assignee) không hợp lệ.');
      return;
    }

    setBusy(true);
    setError(null);
    setSuccess(null);
    try {
      await onSubmit(BigInt(parsed), trimmedTitle, trimmedDesc, trimmedAssignee);
      setSuccess(`Đã giao task "${trimmedTitle}".`);
      setTitle('');
      setDescription('');
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="card group relative overflow-hidden">
      <div className="absolute left-0 top-0 h-1 w-full bg-gradient-to-r from-cyan-500 to-blue-500" />

      <div className="mb-6 flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-cyan-500/20 text-cyan-400">
          <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4"
            />
          </svg>
        </div>
        <div>
          <h2 className="text-lg font-bold text-white">Giao Task</h2>
          <p className="text-xs text-slate-400">Bước 2: Tạo công việc & giao cho thành viên</p>
        </div>
      </div>

      <form className="flex flex-col gap-4" onSubmit={(e) => void handleSubmit(e)}>
        <div>
          <label className="form-label" htmlFor="task-group">
            Nhóm
          </label>
          {groups.length > 0 ? (
            <select
              id="task-group"
              className="form-input"
              value={groupId}
              onChange={(e) => setGroupId(e.target.value)}
              disabled={busy || disabled}
            >
              {groups.map((g) => (
                <option key={g.id.toString()} value={g.id.toString()}>
                  {g.name} · #{g.id.toString()}
                </option>
              ))}
            </select>
          ) : (
            <input
              id="task-group"
              type="number"
              min={1}
              className="form-input"
              value={groupId}
              onChange={(e) => setGroupId(e.target.value)}
              disabled={busy || disabled}
            />
          )}
        </div>

        <div>
          <label className="form-label" htmlFor="task-title">
            Tiêu đề task
          </label>
          <input
            id="task-title"
            className="form-input"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="VD: Viết smart contract GroupTask"
            disabled={busy || disabled}
          />
        </div>

        <div>
          <label className="form-label" htmlFor="task-desc">
            Mô tả yêu cầu (để AI Agent đối chiếu bằng chứng)
          </label>
          <textarea
            id="task-desc"
            rows={2}
            className="form-input resize-none py-2"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="VD: Hoàn thiện hàm createGroup, submitEvidence và unit test"
            disabled={busy || disabled}
          />
        </div>

        <div>
          <label className="form-label" htmlFor="task-assignee">
            Ví thành viên được giao (Assignee)
          </label>
          <input
            id="task-assignee"
            className="form-input font-mono text-xs"
            value={assignee}
            onChange={(e) => setAssignee(e.target.value)}
            placeholder="0x..."
            disabled={busy || disabled}
          />
        </div>

        <button
          type="submit"
          className="btn btn-primary w-full bg-cyan-500 shadow-[0_0_15px_rgba(6,182,212,0.4)] hover:bg-cyan-400"
          disabled={busy || disabled}
        >
          {busy ? 'Đang tạo…' : 'Tạo Task'}
        </button>
        {error && <p className="text-sm text-red-400">{error}</p>}
        {success && <p className="text-sm text-emerald-400">{success}</p>}
      </form>
    </section>
  );
};