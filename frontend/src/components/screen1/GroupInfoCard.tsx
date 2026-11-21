import React, { useCallback, useEffect, useState } from 'react';
import { Contract } from 'ethers';
import { getGroup, GroupData, listGroups } from '../../services/contractService';
import { onEvent } from '../../services/eventService';
import { formatAddress } from '../../utils/format';
import { getErrorMessage } from '../../utils/errors';

export interface GroupInfoCardProps {
  contract: Contract | null;
}

export const GroupInfoCard: React.FC<GroupInfoCardProps> = ({ contract }) => {
  const [groups, setGroups] = useState<GroupData[]>([]);
  const [selectedGroupId, setSelectedGroupId] = useState<string>('1');
  const [group, setGroup] = useState<GroupData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(
    async (targetIdStr?: string) => {
      setLoading(true);
      setError(null);
      try {
        const allGroups = await listGroups(contract);
        setGroups(allGroups);

        const idToFetch = targetIdStr ?? selectedGroupId;
        const parsed = Number(idToFetch);
        if (!Number.isInteger(parsed) || parsed <= 0) {
          setGroup(allGroups[0] ?? null);
          return;
        }

        const detail = await getGroup(contract, BigInt(parsed));
        setGroup(detail);
      } catch (err) {
        setError(getErrorMessage(err));
        setGroup(null);
      } finally {
        setLoading(false);
      }
    },
    [contract, selectedGroupId]
  );

  useEffect(() => {
    void loadData();
  }, [loadData]);

  useEffect(
    () =>
      onEvent((ev) => {
        if (
          ev.type === 'GroupCreated' ||
          ev.type === 'MemberAdded' ||
          ev.type === 'TaskConfirmed'
        ) {
          void loadData();
        }
      }),
    [loadData]
  );

  return (
    <section className="card group relative overflow-hidden">
      <div className="absolute left-0 top-0 h-1 w-full bg-gradient-to-r from-amber-500 to-orange-500" />

      <div className="mb-4 flex items-center justify-between gap-2">
        <div>
          <h2 className="text-lg font-bold text-white">Thông Tin Nhóm</h2>
          <p className="text-xs text-slate-400">Tên nhóm, thành viên & số task hoàn thành</p>
        </div>

        <div className="flex items-center gap-2">
          {groups.length > 0 ? (
            <select
              aria-label="Chọn nhóm"
              className="form-input py-1.5 text-xs"
              value={selectedGroupId}
              onChange={(e) => {
                setSelectedGroupId(e.target.value);
                void loadData(e.target.value);
              }}
            >
              {groups.map((g) => (
                <option key={g.id.toString()} value={g.id.toString()}>
                  #{g.id.toString()} · {g.name}
                </option>
              ))}
            </select>
          ) : (
            <input
              type="number"
              min={1}
              aria-label="Group ID"
              className="form-input w-20 py-1.5 text-xs"
              value={selectedGroupId}
              onChange={(e) => setSelectedGroupId(e.target.value)}
            />
          )}

          <button
            type="button"
            className="btn btn-ghost py-1.5 text-xs"
            onClick={() => void loadData()}
            disabled={loading}
          >
            {loading ? '…' : 'Tải'}
          </button>
        </div>
      </div>

      {error && <p className="text-sm text-red-400">{error}</p>}

      {!group && !error && (
        <p className="text-sm text-slate-400">
          {loading ? 'Đang tải thông tin nhóm…' : 'Chưa có dữ liệu nhóm.'}
        </p>
      )}

      {group && (
        <div className="space-y-3 text-sm">
          <div className="flex items-center justify-between rounded-xl border border-white/10 bg-white/5 px-3.5 py-2.5">
            <div>
              <p className="text-[0.65rem] uppercase tracking-wider text-slate-400">Tên nhóm</p>
              <p className="font-semibold text-white">{group.name}</p>
            </div>
            <div className="text-right">
              <p className="text-[0.65rem] uppercase tracking-wider text-slate-400">
                Task đã hoàn thành
              </p>
              <p className="font-bold text-emerald-400">{group.completedCount.toString()}</p>
            </div>
          </div>

          <div className="rounded-xl border border-white/10 bg-white/5 px-3.5 py-2.5">
            <p className="mb-2 text-[0.65rem] uppercase tracking-wider text-slate-400">
              Danh sách thành viên ({group.members.length})
            </p>
            <ul className="space-y-1 font-mono text-xs text-slate-200">
              {group.members.map((member) => (
                <li
                  key={member}
                  className="flex items-center justify-between rounded bg-black/20 px-2.5 py-1"
                >
                  <span>{formatAddress(member)}</span>
                  {member.toLowerCase() === group.creator.toLowerCase() && (
                    <span className="rounded bg-indigo-500/20 px-1.5 py-0.5 text-[10px] text-indigo-300">
                      Trưởng nhóm
                    </span>
                  )}
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </section>
  );
};