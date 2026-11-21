import React from 'react';
import {
  REQUIRED_SIGNATURES,
  TASK_STATUS_LABEL,
  TaskData,
  TaskStatus,
} from '../../services/contractService';
import { formatHash, shortenAddress } from '../../utils/format';
import { SignatureProgress } from './SignatureProgress';
import { ConfirmButton } from './ConfirmButton';

export interface TaskCardProps {
  task: TaskData;
  groupName?: string;
  busy?: boolean;
  myAddress?: string | null;
  iVoted?: boolean;
  onConfirm?: (task: TaskData) => void;
  onReject?: (task: TaskData) => void;
}

function statusBadge(status: TaskStatus): string {
  switch (status) {
    case TaskStatus.Submitted:
      return 'bg-amber-500/10 text-amber-400 border border-amber-500/20 shadow-[0_0_10px_rgba(245,158,11,0.2)]';
    case TaskStatus.Confirmed:
      return 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 shadow-[0_0_10px_rgba(16,185,129,0.2)]';
    case TaskStatus.Rejected:
      return 'bg-red-500/10 text-red-400 border border-red-500/20 shadow-[0_0_10px_rgba(239,68,68,0.2)]';
    default:
      return 'bg-slate-500/10 text-slate-400 border border-slate-500/20';
  }
}

const ZERO_HASH = '0x' + '0'.repeat(64);

export const TaskCard: React.FC<TaskCardProps> = ({
  task,
  groupName,
  busy = false,
  myAddress,
  iVoted = false,
  onConfirm,
  onReject,
}) => {
  const me = myAddress?.toLowerCase() ?? '';
  const isCreator = me !== '' && task.creator.toLowerCase() === me;
  const isAssignee = me !== '' && task.assignee.toLowerCase() === me;

  const canVoteConfirm =
    task.status === TaskStatus.Submitted &&
    !iVoted &&
    !isAssignee &&
    task.confirmCount < BigInt(REQUIRED_SIGNATURES);

  const canVoteReject =
    (task.status === TaskStatus.Submitted || task.status === TaskStatus.Confirmed) &&
    !iVoted &&
    !isAssignee &&
    task.rejectCount < BigInt(REQUIRED_SIGNATURES);

  const showProgress = task.status !== TaskStatus.Pending;

  return (
    <article className="card">
      <div
        className={`absolute left-0 top-0 h-1 w-full ${
          task.status === TaskStatus.Submitted
            ? 'bg-amber-500'
            : task.status === TaskStatus.Confirmed
              ? 'bg-emerald-500'
              : task.status === TaskStatus.Rejected
                ? 'bg-red-500'
                : 'bg-slate-700'
        }`}
      />

      <header className="mb-4 flex items-start justify-between gap-3">
        <h3 className="m-0 text-lg font-bold text-white transition-colors group-hover:text-red-400">
          #{task.id.toString()} <span className="px-1 text-slate-500">·</span>{' '}
          {task.title || '(không tiêu đề)'}
        </h3>
        <span
          className={`whitespace-nowrap rounded-full px-3 py-1 text-[0.7rem] font-bold uppercase tracking-wider ${statusBadge(task.status)}`}
        >
          {TASK_STATUS_LABEL[task.status] ?? 'Không rõ'}
        </span>
      </header>

      {task.description && (
        <p className="mb-3 text-xs text-slate-300">{task.description}</p>
      )}

      <dl className="dl mb-4">
        <div>
          <dt className="dt">Group</dt>
          <dd className="dd">
            {groupName ? `${groupName} (#${task.groupId.toString()})` : `#${task.groupId.toString()}`}
          </dd>
        </div>
        <div>
          <dt className="dt">Creator</dt>
          <dd className="dd" title={task.creator}>
            {shortenAddress(task.creator)}
            {isCreator && <span className="ml-1 text-[0.7rem] text-sky-400">(bạn)</span>}
          </dd>
        </div>
        <div>
          <dt className="dt">Assignee</dt>
          <dd className="dd" title={task.assignee}>
            {task.assignee && task.assignee !== '0x0000000000000000000000000000000000000000'
              ? shortenAddress(task.assignee)
              : '—'}
            {isAssignee && <span className="ml-1 text-[0.7rem] text-emerald-400">(bạn)</span>}
          </dd>
        </div>
        <div>
          <dt className="dt">Evidence</dt>
          <dd className="dd truncate" title={task.evidence}>
            {task.evidence || '—'}
          </dd>
        </div>
        <div className="col-span-full">
          <dt className="dt">Proof hash</dt>
          <dd className="dd font-mono text-[0.85em] text-sky-300">
            {task.proofHash && task.proofHash !== ZERO_HASH
              ? formatHash(task.proofHash)
              : '—'}
          </dd>
        </div>
      </dl>

      {showProgress && (
        <SignatureProgress
          confirmCount={task.confirmCount}
          rejectCount={task.rejectCount}
          required={REQUIRED_SIGNATURES}
        />
      )}

      {iVoted && <p className="mb-3 text-xs text-slate-400">Bạn đã bỏ phiếu cho task này.</p>}

      {(canVoteConfirm || canVoteReject) && (
        <footer className="flex flex-wrap items-center gap-2">
          {canVoteConfirm && onConfirm && (
            <ConfirmButton
              onClick={() => onConfirm(task)}
              busy={busy}
              disabled={busy}
              label="Confirm"
            />
          )}
          {canVoteReject && onReject && (
            <button
              type="button"
              className="btn btn-danger"
              onClick={() => onReject(task)}
              disabled={busy}
            >
              Reject
            </button>
          )}
        </footer>
      )}
    </article>
  );
};