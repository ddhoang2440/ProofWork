
import { Contract } from 'ethers';

export type ContractEvent =
  | { type: 'GroupCreated'; groupId: bigint; name: string; creator: string; members: string[] }
  | { type: 'MemberAdded'; groupId: bigint; member: string }
  | { type: 'TaskCreated'; taskId: bigint; groupId: bigint; title: string; assignee: string }
  | { type: 'TaskSubmitted'; taskId: bigint; assignee: string; evidence: string; proofHash: string }
  | { type: 'TaskConfirmSigned'; taskId: bigint; signer: string; confirmCount: bigint }
  | { type: 'TaskRejectSigned'; taskId: bigint; signer: string; reason: string; rejectCount: bigint }
  | { type: 'TaskConfirmed'; taskId: bigint }
  | { type: 'TaskRejected'; taskId: bigint; reason: string };

export type ContractEventListener = (event: ContractEvent) => void;

const EVENT_NAMES = [
  'GroupCreated',
  'MemberAdded',
  'TaskCreated',
  'TaskSubmitted',
  'TaskConfirmSigned',
  'TaskRejectSigned',
  'TaskConfirmed',
  'TaskRejected',
] as const;

const listeners = new Set<ContractEventListener>();

interface ActiveSubscription {
  contract: Contract;
  handlers: Array<{ name: string; fn: (...a: unknown[]) => void }>;
}

let active: ActiveSubscription | null = null;

type EventArgs = Record<string, unknown> | readonly unknown[] | null | undefined;

function f(args: EventArgs, key: string, idx: number): unknown {
  if (args == null) return undefined;
  const named = (args as Record<string, unknown>)[key];
  if (named !== undefined) return named;
  return (args as readonly unknown[])[idx];
}

const s = (v: unknown): string => (v == null ? '' : String(v));

function strArr(v: unknown): string[] {
  return Array.isArray(v) ? v.map((item) => String(item)) : [];
}

function big(v: unknown, fb = 0n): bigint {
  if (typeof v === 'bigint') return v;
  try {
    return BigInt(v as string | number);
  } catch {
    return fb;
  }
}

function shortAddr(addr: string): string {
  return addr.length > 10 ? `${addr.slice(0, 6)}...${addr.slice(-4)}` : addr;
}

function toEvent(name: string, args: EventArgs): ContractEvent | null {
  switch (name) {
    case 'GroupCreated':
      return {
        type: 'GroupCreated',
        groupId: big(f(args, 'groupId', 0)),
        name: s(f(args, 'name', 1)),
        creator: s(f(args, 'creator', 2)),
        members: strArr(f(args, 'members', 3)),
      };
    case 'MemberAdded':
      return {
        type: 'MemberAdded',
        groupId: big(f(args, 'groupId', 0)),
        member: s(f(args, 'member', 1)),
      };
    case 'TaskCreated':
      return {
        type: 'TaskCreated',
        taskId: big(f(args, 'taskId', 0)),
        groupId: big(f(args, 'groupId', 1)),
        title: s(f(args, 'title', 2)),
        assignee: s(f(args, 'assignee', 3)),
      };
    case 'TaskSubmitted':
      return {
        type: 'TaskSubmitted',
        taskId: big(f(args, 'taskId', 0)),
        assignee: s(f(args, 'assignee', 1)),
        evidence: s(f(args, 'evidence', 2)),
        proofHash: s(f(args, 'proofHash', 3)),
      };
    case 'TaskConfirmSigned':
      return {
        type: 'TaskConfirmSigned',
        taskId: big(f(args, 'taskId', 0)),
        signer: s(f(args, 'signer', 1)),
        confirmCount: big(f(args, 'confirmCount', 2)),
      };
    case 'TaskRejectSigned':
      return {
        type: 'TaskRejectSigned',
        taskId: big(f(args, 'taskId', 0)),
        signer: s(f(args, 'signer', 1)),
        reason: s(f(args, 'reason', 2)),
        rejectCount: big(f(args, 'rejectCount', 3)),
      };
    case 'TaskConfirmed':
      return { type: 'TaskConfirmed', taskId: big(f(args, 'taskId', 0)) };
    case 'TaskRejected':
      return {
        type: 'TaskRejected',
        taskId: big(f(args, 'taskId', 0)),
        reason: s(f(args, 'reason', 1)),
      };
    default:
      return null;
  }
}

function emit(event: ContractEvent): void {
  listeners.forEach((l) => {
    try {
      l(event);
    } catch (e) {
      console.error('[events] listener lỗi:', e);
    }
  });
}

export function onEvent(listener: ContractEventListener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function subscribeEvents(
  contract: Contract,
  listener?: ContractEventListener
): () => void {
  unsubscribeAll();
  if (listener) listeners.add(listener);

  const handlers: ActiveSubscription['handlers'] = [];

  for (const name of EVENT_NAMES) {
    if (!contract.interface.hasEvent(name)) continue;

    const fn = (...args: unknown[]): void => {
      const last = args[args.length - 1];
      const decoded =
        last && typeof last === 'object' && 'args' in (last as object)
          ? ((last as { args: EventArgs }).args ?? args)
          : args;
      const ev = toEvent(name, decoded as EventArgs);
      if (ev) emit(ev);
    };

    try {
      Promise.resolve(contract.on(name, fn)).catch((e: unknown) =>
        console.warn(`[events] ${name}:`, e)
      );
      handlers.push({ name, fn });
    } catch (e) {
      console.warn(`[events] đăng ký ${name} lỗi:`, e);
    }
  }

  active = { contract, handlers };

  return () => {
    if (listener) listeners.delete(listener);
    unsubscribeAll();
  };
}

export function unsubscribeAll(): void {
  if (!active) return;
  const { contract, handlers } = active;
  active = null;
  handlers.forEach(({ name, fn }) => {
    try {
      void contract.off(name, fn);
    } catch (e) {
      console.warn(`[events] không gỡ được ${name}:`, e);
    }
  });
}

export function describeEvent(e: ContractEvent): string {
  switch (e.type) {
    case 'GroupCreated':
      return `Nhóm #${e.groupId} "${e.name}" (${e.members.length} thành viên) vừa được tạo.`;
    case 'MemberAdded':
      return `Thành viên ${shortAddr(e.member)} vừa được thêm vào nhóm #${e.groupId}.`;
    case 'TaskCreated':
      return `Task #${e.taskId} "${e.title}" đã giao cho ${shortAddr(e.assignee)}.`;
    case 'TaskSubmitted':
      return `📤 Task #${e.taskId} vừa được ${shortAddr(e.assignee)} nộp bằng chứng.`;
    case 'TaskConfirmSigned':
      return `✍️ ${shortAddr(e.signer)} đã ký xác nhận Task #${e.taskId} (${e.confirmCount}/2).`;
    case 'TaskRejectSigned':
      return `⚠️ ${shortAddr(e.signer)} đã từ chối Task #${e.taskId} (${e.rejectCount}/2)${e.reason ? `: ${e.reason}` : '.'}`;
    case 'TaskConfirmed':
      return `✅ Task #${e.taskId} đã hoàn thành và cấp chứng chỉ!`;
    case 'TaskRejected':
      return `❌ Task #${e.taskId} bị từ chối${e.reason ? `: ${e.reason}` : '.'}`;
  }
}