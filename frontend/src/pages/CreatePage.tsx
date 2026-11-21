import React, { useCallback, useEffect, useState } from 'react';
import { useContract } from '../hooks/useContract';
import {
  createGroup,
  createTask,
  GroupData,
  listGroups,
  listTasks,
  submitEvidence,
  TaskData,
} from '../services/contractService';
import { onEvent } from '../services/eventService';
import { CreateGroupForm } from '../components/screen1/CreateGroupForm';
import { CreateTaskForm } from '../components/screen1/CreateTaskForm';
import { SubmitEvidenceForm } from '../components/screen1/SubmitEvidenceForm';
import { GroupInfoCard } from '../components/screen1/GroupInfoCard';

export const CreatePage: React.FC = () => {
  const { contract, isConnected, connect, isConnecting } = useContract();
  const [groups, setGroups] = useState<GroupData[]>([]);
  const [tasks, setTasks] = useState<TaskData[]>([]);

  const refreshLists = useCallback(async () => {
    try {
      const [gList, tList] = await Promise.all([listGroups(contract), listTasks(contract)]);
      setGroups(gList);
      setTasks(tList);
    } catch {
      // Giữ danh sách hiện tại nếu RPC lỗi tạm thời
    }
  }, [contract]);

  useEffect(() => {
    void refreshLists();
  }, [refreshLists]);

  useEffect(
    () =>
      onEvent((ev) => {
        if (
          ev.type === 'GroupCreated' ||
          ev.type === 'MemberAdded' ||
          ev.type === 'TaskCreated' ||
          ev.type === 'TaskSubmitted' ||
          ev.type === 'TaskConfirmed'
        ) {
          void refreshLists();
        }
      }),
    [refreshLists]
  );

  const requireContract = () => {
    if (!contract) throw new Error('Vui lòng kết nối ví trước.');
    return contract;
  };

  const handleCreateGroup = async (name: string, members: string[]) => {
    await createGroup(requireContract(), name, members);
    await refreshLists();
  };

  const handleCreateTask = async (
    groupId: bigint,
    title: string,
    description: string,
    assignee: string
  ) => {
    await createTask(requireContract(), groupId, title, description, assignee);
    await refreshLists();
  };

  const handleSubmitEvidence = async (taskId: bigint, evidence: string, proofHash: string) => {
    await submitEvidence(requireContract(), taskId, evidence, proofHash);
    await refreshLists();
  };

  return (
    <main className="mx-auto max-w-6xl px-4 pb-20 pt-6">
      <div className="mb-10 text-center">
        <h1 className="text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
          Không Gian{' '}
          <span className="bg-gradient-to-r from-red-500 to-rose-400 bg-clip-text text-transparent">
            Sáng Tạo
          </span>
        </h1>
        <p className="mt-2 text-slate-400">
          Thiết lập nhóm, giao việc và nộp bằng chứng minh bạch lên Blockchain.
        </p>
      </div>

      {!isConnected && (
        <div className="mx-auto mb-8 flex max-w-2xl flex-wrap items-center justify-between gap-4 rounded-2xl border border-sky-500/30 bg-sky-500/10 p-5 backdrop-blur-md">
          <p className="text-sm font-medium text-sky-200">
            Bạn cần kết nối ví để tạo nhóm, giao task và nộp bằng chứng.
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
      )}

      <section className="mb-10">
        <div className="mb-4 flex items-center gap-3">
          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-indigo-500/20 text-xs font-bold text-indigo-400">
            1
          </span>
          <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-300">
            Quản Lý Nhóm & Thành Viên
          </h2>
          <div className="h-px flex-1 bg-white/10" />
        </div>

        <div className="grid grid-cols-1 items-stretch gap-6 lg:grid-cols-2">
          <CreateGroupForm onSubmit={handleCreateGroup} disabled={!isConnected} />
          <GroupInfoCard contract={contract} />
        </div>
      </section>

      <section>
        <div className="mb-4 flex items-center gap-3">
          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-emerald-500/20 text-xs font-bold text-emerald-400">
            2
          </span>
          <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-300">
            Giao Việc & Nộp Bằng Chứng
          </h2>
          <div className="h-px flex-1 bg-white/10" />
        </div>

        <div className="grid grid-cols-1 items-stretch gap-6 lg:grid-cols-2">
          <CreateTaskForm
            groups={groups}
            onSubmit={handleCreateTask}
            disabled={!isConnected}
          />
          <SubmitEvidenceForm
            tasks={tasks}
            onSubmit={handleSubmitEvidence}
            disabled={!isConnected}
          />
        </div>
      </section>
    </main>
  );
};