import { useCallback, useEffect, useSyncExternalStore } from 'react';
import { Contract, JsonRpcSigner } from 'ethers';
import { GROUP_TASK_ABI, GROUP_TASK_ADDRESS } from '../config/contractConfig';
import {
  connectWallet,
  silentConnect,
  subscribeWalletEvents,
  WalletConnection,
} from '../services/walletService';
import { getErrorMessage } from '../utils/errors';

export type ConnectionStatus = 'idle' | 'connecting' | 'connected' | 'error';

export interface ContractSnapshot {
  contract: Contract | null;
  signer: JsonRpcSigner | null;
  address: string | null;
  chainId: number | null;
  status: ConnectionStatus;
  error: string | null;
}

export interface UseContractResult extends ContractSnapshot {
  isConnected: boolean;
  isConnecting: boolean;
  connect: () => Promise<void>;
}

const INITIAL: ContractSnapshot = {
  contract: null,
  signer: null,
  address: null,
  chainId: null,
  status: 'idle',
  error: null,
};

let snapshot: ContractSnapshot = INITIAL;
const subscribers = new Set<() => void>();
let walletEventsWired = false;
let bootstrapped = false;

function setSnapshot(patch: Partial<ContractSnapshot>): void {
  snapshot = { ...snapshot, ...patch };
  subscribers.forEach((notify) => notify());
}

function subscribe(listener: () => void): () => void {
  subscribers.add(listener);
  return () => {
    subscribers.delete(listener);
  };
}

function getSnapshot(): ContractSnapshot {
  return snapshot;
}

function applyConnection(connection: WalletConnection): void {
  setSnapshot({
    contract: new Contract(GROUP_TASK_ADDRESS, GROUP_TASK_ABI, connection.signer),
    signer: connection.signer,
    address: connection.address,
    chainId: connection.chainId,
    status: 'connected',
    error: null,
  });
}

function resetConnection(): void {
  setSnapshot({ ...INITIAL });
}

async function restoreSession(): Promise<void> {
  try {
    const connection = await silentConnect();
    if (connection) applyConnection(connection);
    else resetConnection();
  } catch (error) {
    setSnapshot({ status: 'error', error: getErrorMessage(error) });
  }
}

function wireWalletEvents(): void {
  if (walletEventsWired) return;
  walletEventsWired = true;

  subscribeWalletEvents({
    onAccountsChanged: (accounts) => {
      if (accounts.length === 0) resetConnection();
      else void restoreSession();
    },
    onChainChanged: () => {
      void restoreSession();
    },
    onDisconnect: () => resetConnection(),
  });
}

export function bootstrapWallet(): void {
  if (bootstrapped) return;
  bootstrapped = true;
  wireWalletEvents();
  void restoreSession();
}

export async function connectContract(): Promise<void> {
  if (snapshot.status === 'connecting') return;

  setSnapshot({ status: 'connecting', error: null });
  try {
    const connection = await connectWallet();
    wireWalletEvents();
    applyConnection(connection);
  } catch (error) {
    setSnapshot({ status: 'error', error: getErrorMessage(error) });
  }
}

export function useContract(): UseContractResult {
  const state = useSyncExternalStore(subscribe, getSnapshot, getSnapshot);

  useEffect(() => {
    bootstrapWallet();
  }, []);

  const connect = useCallback(() => connectContract(), []);

  return {
    ...state,
    isConnected: Boolean(state.address && state.contract),
    isConnecting: state.status === 'connecting',
    connect,
  };
}