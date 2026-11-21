import { Contract, ContractTransactionResponse, ZeroHash } from 'ethers';
import { getReadOnlyContract } from '../config/contractConfig';

export enum TaskStatus {
  Pending = 0,
  Submitted = 1,
  Confirmed = 2,
  Rejected = 3,
}

export const TASK_STATUS_LABEL: Record<TaskStatus, string> = {
  [TaskStatus.Pending]: 'Chờ nộp',
  [TaskStatus.Submitted]: 'Chờ duyệt',
  [TaskStatus.Confirmed]: 'Đã xác nhận',
  [TaskStatus.Rejected]: 'Bị từ chối',
};

export const REQUIRED_SIGNATURES = 2;

export interface GroupData {
  id: bigint;
  name: string;
  creator: string;
  members: string[];
  completedCount: bigint;
}

export interface TaskData {
  id: bigint;
  groupId: bigint;
  title: string;
  description: string;
  status: TaskStatus;
  creator: string;
  assignee: string;
  evidence: string;
  proofHash: string;
  confirmCount: bigint;
  rejectCount: bigint;
  rejectReason: string;
}

export interface CertificateData {
  taskId: bigint;
  groupId: bigint;
  title: string;
  assignee: string;
  verifiers: string[];
  completedAt: bigint;
}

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

function status(v: unknown): TaskStatus {
  const n = Number(v);
  return Number.isFinite(n) ? (n as TaskStatus) : TaskStatus.Pending;
}

function mapGroup(args: EventArgs, fallbackId = 0n): GroupData {
  return {
    id: big(f(args, 'id', 0), fallbackId),
    name: s(f(args, 'name', 1)),
    creator: s(f(args, 'creator', 2)),
    members: strArr(f(args, 'members', 3)),
    completedCount: big(f(args, 'completedCount', 4)),
  };
}

function mapTask(args: EventArgs, fallbackId = 0n): TaskData {
  return {
    id: big(f(args, 'id', 0), fallbackId),
    groupId: big(f(args, 'groupId', 1)),
    title: s(f(args, 'title', 2)),
    description: s(f(args, 'description', 3)),
    status: status(f(args, 'status', 4)),
    creator: s(f(args, 'creator', 5)),
    assignee: s(f(args, 'assignee', 6)),
    evidence: s(f(args, 'evidence', 7)),
    proofHash: s(f(args, 'proofHash', 8)),
    confirmCount: big(f(args, 'confirmCount', 9)),
    rejectCount: big(f(args, 'rejectCount', 10)),
    rejectReason: s(f(args, 'rejectReason', 11)),
  };
}

function mapCertificate(args: EventArgs): CertificateData {
  return {
    taskId: big(f(args, 'taskId', 0)),
    groupId: big(f(args, 'groupId', 1)),
    title: s(f(args, 'title', 2)),
    assignee: s(f(args, 'assignee', 3)),
    verifiers: strArr(f(args, 'verifiers', 4)),
    completedAt: big(f(args, 'completedAt', 5)),
  };
}

export async function createGroup(
  contract: Contract,
  name: string,
  members: string[] = []
): Promise<ContractTransactionResponse> {
  const cleanMembers = members.map((m) => m.trim()).filter(Boolean);
  const tx: ContractTransactionResponse = await contract.createGroup(name, cleanMembers);
  await tx.wait();
  return tx;
}

export async function addMember(
  contract: Contract,
  groupId: bigint | number,
  member: string
): Promise<ContractTransactionResponse> {
  const tx: ContractTransactionResponse = await contract.addMember(groupId, member.trim());
  await tx.wait();
  return tx;
}

export async function createTask(
  contract: Contract,
  groupId: bigint | number,
  title: string,
  description: string,
  assignee: string
): Promise<ContractTransactionResponse> {
  const tx: ContractTransactionResponse = await contract.createTask(
    groupId,
    title,
    description,
    assignee.trim()
  );
  await tx.wait();
  return tx;
}

export async function submitEvidence(
  contract: Contract,
  taskId: bigint | number,
  evidence: string,
  proofHash: string = ZeroHash
): Promise<ContractTransactionResponse> {
  const tx: ContractTransactionResponse = await contract.submitEvidence(
    taskId,
    evidence,
    proofHash
  );
  await tx.wait();
  return tx;
}

export async function confirmCompletion(
  contract: Contract,
  taskId: bigint | number
): Promise<ContractTransactionResponse> {
  const tx: ContractTransactionResponse = await contract.confirmCompletion(taskId);
  await tx.wait();
  return tx;
}

export async function rejectCompletion(
  contract: Contract,
  taskId: bigint | number,
  reason: string
): Promise<ContractTransactionResponse> {
  const tx: ContractTransactionResponse = await contract.rejectCompletion(taskId, reason);
  await tx.wait();
  return tx;
}


export async function getGroup(
  contract: Contract | null,
  groupId: bigint | number
): Promise<GroupData> {
  const reader = contract ?? getReadOnlyContract();
  const raw = await reader.getGroup(groupId);
  return mapGroup(raw as EventArgs, big(groupId));
}

export async function listGroups(contract: Contract | null = null): Promise<GroupData[]> {
  const reader = contract ?? getReadOnlyContract();
  const next = Number(await reader.nextGroupId());
  if (!Number.isFinite(next) || next <= 1) return [];

  const ids: bigint[] = [];
  for (let i = 1; i < next; i += 1) ids.push(BigInt(i));

  const groups = await Promise.all(
    ids.map((id) => getGroup(reader, id).catch(() => null))
  );
  return groups.filter((g): g is GroupData => g !== null);
}

export async function getTask(
  contract: Contract | null,
  taskId: bigint | number
): Promise<TaskData> {
  const reader = contract ?? getReadOnlyContract();
  const raw = await reader.getTask(taskId);
  return mapTask(raw as EventArgs, big(taskId));
}

export async function getCertificate(
  contract: Contract | null,
  taskId: bigint | number
): Promise<CertificateData> {
  const reader = contract ?? getReadOnlyContract();
  const raw = await reader.getCertificate(taskId);
  return mapCertificate(raw as EventArgs);
}

export async function getTasksByGroup(
  contract: Contract | null,
  groupId: bigint | number
): Promise<TaskData[]> {
  const reader = contract ?? getReadOnlyContract();
  const ids = (await reader.getTasksByGroup(groupId)) as bigint[];
  const tasks = await Promise.all(
    ids.map((id) => getTask(reader, id).catch(() => null))
  );
  return tasks.filter((t): t is TaskData => t !== null);
}

export async function listTasks(contract: Contract | null = null): Promise<TaskData[]> {
  const reader = contract ?? getReadOnlyContract();
  const next = Number(await reader.nextTaskId());
  if (!Number.isFinite(next) || next <= 1) return [];

  const ids: bigint[] = [];
  for (let i = 1; i < next; i += 1) ids.push(BigInt(i));

  const tasks = await Promise.all(
    ids.map((id) => getTask(reader, id).catch(() => null))
  );
  return tasks.filter((t): t is TaskData => t !== null);
}

export async function hasVoted(
  contract: Contract,
  taskId: bigint | number,
  voter: string
): Promise<boolean> {
  try {
    const [confirmed, rejected] = await Promise.all([
      contract.hasConfirmed(taskId, voter),
      contract.hasRejected(taskId, voter),
    ]);
    return Boolean(confirmed || rejected);
  } catch {
    return false;
  }
}

export async function getCertificatesByAssignee(
  contract: Contract | null,
  address: string
): Promise<CertificateData[]> {
  const reader = contract ?? getReadOnlyContract();
  const taskIds = (await reader.getCertificatesByUser(address.trim())) as bigint[];

  const certs = await Promise.all(
    taskIds.map((id) => getCertificate(reader, id).catch(() => null))
  );

  return certs.filter((c): c is CertificateData => c !== null);
}