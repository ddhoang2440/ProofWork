import React, { useState } from 'react';
import { isAddress } from 'ethers';
import { getErrorMessage } from '../../utils/errors';

export interface CreateGroupFormProps {
  onSubmit: (name: string, members: string[]) => Promise<unknown>;
  disabled?: boolean;
}

function parseMembers(raw: string): { valid: string[]; invalid: string[] } {
  const tokens = raw
    .split(/[\n,;]+/)
    .map((item) => item.trim())
    .filter(Boolean);

  const valid: string[] = [];
  const invalid: string[] = [];
  const seen = new Set<string>();

  for (const token of tokens) {
    if (!isAddress(token)) {
      invalid.push(token);
      continue;
    }
    const lower = token.toLowerCase();
    if (!seen.has(lower)) {
      seen.add(lower);
      valid.push(token);
    }
  }

  return { valid, invalid };
}

export const CreateGroupForm: React.FC<CreateGroupFormProps> = ({ onSubmit, disabled }) => {
  const [name, setName] = useState('');
  const [membersInput, setMembersInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    const trimmedName = name.trim();
    if (!trimmedName) {
      setError('Tên nhóm không được để trống.');
      return;
    }

    const { valid, invalid } = parseMembers(membersInput);
    if (invalid.length > 0) {
      setError(`Địa chỉ ví không hợp lệ: ${invalid.join(', ')}`);
      return;
    }

    setBusy(true);
    setError(null);
    setSuccess(null);
    try {
      await onSubmit(trimmedName, valid);
      setSuccess(`Đã tạo nhóm "${trimmedName}".`);
      setName('');
      setMembersInput('');
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="card group relative overflow-hidden">
      <div className="absolute left-0 top-0 h-1 w-full bg-gradient-to-r from-indigo-500 to-purple-500" />

      <div className="mb-6 flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-500/20 text-indigo-400">
          <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z"
            />
          </svg>
        </div>
        <div>
          <h2 className="text-lg font-bold text-white">Tạo Nhóm Mới</h2>
          <p className="text-xs text-slate-400">Bước 1: Khởi tạo nhóm & thêm thành viên</p>
        </div>
      </div>

      <form className="flex flex-col gap-4" onSubmit={(e) => void handleSubmit(e)}>
        <div>
          <label className="form-label" htmlFor="group-name">
            Tên nhóm
          </label>
          <input
            id="group-name"
            className="form-input"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="VD: Nhóm Đồ Án Tốt Nghiệp"
            disabled={busy || disabled}
          />
        </div>

        <div>
          <label className="form-label" htmlFor="group-members">
            Địa chỉ ví thành viên (cách nhau bởi dấu phẩy hoặc xuống dòng)
          </label>
          <textarea
            id="group-members"
            rows={2}
            className="form-input resize-none py-2.5 font-mono text-xs"
            value={membersInput}
            onChange={(e) => setMembersInput(e.target.value)}
            placeholder="0x1234..., 0x5678... (Ví của bạn tự động được thêm)"
            disabled={busy || disabled}
          />
        </div>

        <button
          type="submit"
          className="btn btn-primary w-full bg-indigo-500 shadow-[0_0_15px_rgba(99,102,241,0.4)] hover:bg-indigo-400"
          disabled={busy || disabled}
        >
          {busy ? 'Đang tạo…' : 'Tạo nhóm ngay'}
        </button>
        {error && <p className="text-sm text-red-400">{error}</p>}
        {success && <p className="text-sm text-emerald-400">{success}</p>}
      </form>
    </section>
  );
};