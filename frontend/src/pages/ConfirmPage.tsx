import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useContract } from '../hooks/useContract';
import {
  confirmCompletion,
  GroupData,
  hasVoted,
  listGroups,
  listTasks,
  rejectCompletion,
  TaskData,
} from '../services/contractService';
import { onEvent } from '../services/eventService';
import { getErrorMessage } from '../utils/errors';
import { TaskList } from '../components/screen2/TaskList';
import { RejectModal } from '../components/screen2/RejectModal';

export const ConfirmPage: React.FC = () => {
  const { contract, address, isConnected, connect, isConnecting } = useContract();

  const [groups, setGroups] = useState<GroupData[]>([]);
  const [tasks, setTasks] = useState<TaskData[]>([]);
  const [votedMap, setVotedMap] = useState<Map<string, boolean>>(new Map());
  const [showAllGroups, setShowAllGroups] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [busyTaskId, setBusyTaskId] = useState<string | null>(null);
  const [rejectTarget, setRejectTarget] = useState<TaskData | null>(null);
  const [rejectError, setRejectError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    if (!contract) {
      setGroups([]);
      setTasks([]);
      setVotedMap(new Map());
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const [groupList, taskList] = await Promise.all([
        listGroups(contract),
        listTasks(contract),
      ]);
      setGroups(groupList);
      setTasks(taskList);

      if (address) {
        const entries = await Promise.all(
          taskList.map(
            async (t) =>
              [t.id.toString(), await hasVoted(contract, t.id, address)] as const
          )
        );
        setVotedMap(new Map(entries));
      } else {
        setVotedMap(new Map());
      }
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [contract, address]);

  useEffect(() => {
    void reload();
  }, [reload]);

  useEffect(() => onEvent(() => void reload()), [reload]);

  const groupNameMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const g of groups) {
      map.set(g.id.toString(), g.name);
    }
    return map;
  }, [groups]);

  const myGroupIds = useMemo(() => {
    if (!address) return new Set<string>();
    const me = address.toLowerCase();
    return new Set(
      groups
        .filter((g) => g.members.some((m) => m.toLowerCase() === me))
        .map((g) => g.id.toString())
    );
  }, [groups, address]);

  const visibleTasks = useMemo(() => {
    if (!address) return [];
    if (showAllGroups) return tasks;
    return tasks.filter((t) => myGroupIds.has(t.groupId.toString()));
  }, [tasks, myGroupIds, address, showAllGroups]);

  const handleConfirm = async (task: TaskData) => {
    if (!contract) return;
    setBusyTaskId(task.id.toString());
    setError(null);
    try {
      await confirmCompletion(contract, task.id);
      await reload();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setBusyTaskId(null);
    }
  };

  const handleReject = async (reason: string) => {
    if (!contract || !rejectTarget) return;
    setBusyTaskId(rejectTarget.id.toString());
    setRejectError(null);
    try {
      await rejectCompletion(contract, rejectTarget.id, reason);
      setRejectTarget(null);
      await reload();
    } catch (err) {
      setRejectError(getErrorMessage(err));
    } finally {
      setBusyTaskId(null);
    }
  };

  return (
    <main className="mx-auto max-w-4xl px-1 pb-16">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-white">Confirm Task</h1>
          <p className="text-xs text-slate-400">
            Mặc định chỉ hiển thị task thuộc các nhóm mà ví của bạn là thành viên.
          </p>
        </div>

        {isConnected && (
          <div className="flex items-center gap-2">
            <button
              type="button"
              className={`btn text-xs ${showAllGroups ? 'btn-primary' : 'btn-ghost'}`}
              onClick={() => setShowAllGroups((prev) => !prev)}
            >
              {showAllGroups ? 'Đang xem: Tất cả nhóm' : 'Chỉ nhóm của tôi'}
            </button>
            <button
              type="button"
              className="btn btn-ghost text-xs"
              onClick={() => void reload()}
              disabled={loading}
            >
              {loading ? 'Đang tải…' : 'Làm mới'}
            </button>
          </div>
        )}
      </div>

      {!isConnected ? (
        <div className="mb-5 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-sky-500/30 bg-sky-500/10 p-4">
          <p className="text-sm text-sky-200">
            Kết nối ví để xem task của nhóm bạn và ký xác nhận / từ chối (cần 2 phiếu).
          </p>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => void connect()}
            disabled={isConnecting}
          >
            {isConnecting ? 'Đang kết nối…' : 'Connect Wallet'}
          </button>
        </div>
      ) : (
        <TaskList
          tasks={visibleTasks}
          groupNameMap={groupNameMap}
          loading={loading}
          error={error}
          busyTaskId={busyTaskId}
          myAddress={address}
          votedMap={votedMap}
          emptyMessage={
            showAllGroups
              ? 'Chưa có task nào trên hệ thống.'
              : 'Ví của bạn chưa thuộc nhóm nào có task (hoặc hãy bấm "Chỉ nhóm của tôi" để xem tất cả).'
          }
          onConfirm={(t) => void handleConfirm(t)}
          onReject={(t) => {
            setRejectError(null);
            setRejectTarget(t);
          }}
        />
      )}

      <RejectModal
        open={Boolean(rejectTarget)}
        taskTitle={
          rejectTarget
            ? `#${rejectTarget.id.toString()} · ${rejectTarget.title}`
            : undefined
        }
        submitting={Boolean(busyTaskId)}
        error={rejectError}
        onClose={() => setRejectTarget(null)}
        onSubmit={(reason) => void handleReject(reason)}
      />
    </main>
  );
};