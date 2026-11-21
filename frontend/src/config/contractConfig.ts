
import { Contract, JsonRpcProvider, type InterfaceAbi } from 'ethers';
import groupTaskAbi from '../../../shared/abi/GroupTask.json';
import addresses from '../../../shared/addresses.json';
import { FUJI_CONFIG } from './fujiConfig';

export const GROUP_TASK_ABI: InterfaceAbi = groupTaskAbi as unknown as InterfaceAbi;

const book = addresses as Record<string, unknown>;
const fromChain = book['43113'];
const fromFuji = (book.fuji as { GroupTask?: string } | undefined)?.GroupTask;

export const GROUP_TASK_ADDRESS: string =
  import.meta.env.VITE_CONTRACT_ADDRESS ||
  (typeof fromChain === 'string' ? fromChain : '') ||
  fromFuji ||
  '0x0000000000000000000000000000000000000000';

let readOnlyContract: Contract | null = null;

/** Contract chỉ đọc qua Fuji RPC — dùng cho màn Certificate khi chưa kết nối ví */
export function getReadOnlyContract(): Contract {
  if (!readOnlyContract) {
    const provider = new JsonRpcProvider(FUJI_CONFIG.rpcUrl);
    readOnlyContract = new Contract(GROUP_TASK_ADDRESS, GROUP_TASK_ABI, provider);
  }
  return readOnlyContract;
}