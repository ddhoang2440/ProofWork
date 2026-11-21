import React from 'react';
import { Link } from 'react-router-dom';
import { TaskData } from '../../services/contractService';
import { TaskCard } from './TaskCard';

export interface TaskListProps {
  tasks: TaskData[];
  groupNameMap?: Map<string, string>;
  loading?: boolean;
  error?: string | null;
  emptyMessage?: string;
  busyTaskId?: string | null;
  myAddress?: string | null;
  votedMap?: Map<string, boolean>;
  onConfirm?: (task: TaskData) => void;
  onReject?: (task: TaskData) => void;
}

const TaskSkeleton: React.FC = () => (
  <div className="card animate-pulse border-white/5">
    <div className="mb-4 h-6 w-1/2 rounded-lg bg-slate-800" />
    <div className="mb-6 h-24 rounded-xl bg-slate-800/50" />
    <div className="flex gap-2">
      <div className="h-10 w-24 rounded-lg bg-slate-800" />
      <div className="h-10 w-24 rounded-lg bg-slate-800" />
    </div>
  </div>
);

export const TaskList: React.FC<TaskListProps> = ({
  tasks,
  groupNameMap,
  loading = false,
  error,
  emptyMessage = 'Chưa có task nào.',
  busyTaskId = null,
  myAddress,
  votedMap,
  onConfirm,
  onReject,
}) => {
  if (loading) {
    return (
      <div className="grid gap-4 [grid-template-columns:repeat(auto-fill,minmax(320px,1fr))]">
        <TaskSkeleton />
        <TaskSkeleton />
        <TaskSkeleton />
      </div>
    );
  }

  if (error) {
    return <p className="py-6 text-center text-red-400">{error}</p>;
  }

  if (tasks.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-700 bg-slate-900/30 py-20 text-center">
        <div className="mb-4 flex h-20 w-20 items-center justify-center rounded-full bg-slate-800/80">
          <svg
            className="h-10 w-10 text-slate-500"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={1.5}
              d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4"
            />
          </svg>
        </div>
        <h3 className="mb-1 text-lg font-bold text-white">Chưa có công việc nào</h3>
        <p className="mb-6 max-w-sm text-sm text-slate-400">{emptyMessage}</p>
        <Link to="/create" className="btn btn-primary">
          Tạo Task đầu tiên
        </Link>
      </div>
    );
  }

  return (
    <div className="grid gap-4 [grid-template-columns:repeat(auto-fill,minmax(320px,1fr))]">
      {tasks.map((task) => {
        const idStr = task.id.toString();
        const groupIdStr = task.groupId.toString();

        return (
          <TaskCard
            key={idStr}
            task={task}
            groupName={groupNameMap?.get(groupIdStr)}
            busy={busyTaskId === idStr}
            myAddress={myAddress}
            iVoted={votedMap?.get(idStr) ?? false}
            onConfirm={onConfirm}
            onReject={onReject}
          />
        );
      })}
    </div>
  );
};