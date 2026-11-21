import { BrowserProvider, Eip1193Provider, JsonRpcSigner } from 'ethers';
import { FUJI_CONFIG } from '../config/fujiConfig';

declare global {
  interface Window {
    ethereum?: Eip1193Provider & {
      request: (args: { method: string; params?: unknown[] }) => Promise<unknown>;
      on?: (event: string, handler: (...args: unknown[]) => void) => void;
      removeListener?: (event: string, handler: (...args: unknown[]) => void) => void;
      isMetaMask?: boolean;
    };
  }
}

export interface WalletConnection {
  provider: BrowserProvider;
  signer: JsonRpcSigner;
  address: string;
  chainId: number;
}

export interface WalletEventHandlers {
  onAccountsChanged?: (accounts: string[]) => void;
  onChainChanged?: (chainId: number) => void;
  onDisconnect?: () => void;
}

export function hasWallet(): boolean {
  return typeof window !== 'undefined' && Boolean(window.ethereum);
}

function requireEthereum(): NonNullable<Window['ethereum']> {
  if (!hasWallet()) {
    throw new Error('Chưa tìm thấy ví. Hãy cài Core Wallet hoặc MetaMask.');
  }
  return window.ethereum!;
}

function toChainId(value: unknown): number {
  if (typeof value === 'string') {
    const parsed = value.startsWith('0x')
      ? Number.parseInt(value, 16)
      : Number.parseInt(value, 10);
    return Number.isFinite(parsed) ? parsed : 0;
  }
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

export async function connectWallet(): Promise<WalletConnection> {
  const ethereum = requireEthereum();
  const provider = new BrowserProvider(ethereum);
  await provider.send('eth_requestAccounts', []);
  return buildConnection(provider);
}

export async function silentConnect(): Promise<WalletConnection | null> {
  if (!hasWallet()) return null;
  const ethereum = window.ethereum!;
  const accounts = (await ethereum.request({ method: 'eth_accounts' })) as string[];
  if (!Array.isArray(accounts) || accounts.length === 0) return null;
  return buildConnection(new BrowserProvider(ethereum));
}

async function buildConnection(provider: BrowserProvider): Promise<WalletConnection> {
  const signer = await provider.getSigner();
  const address = await signer.getAddress();
  const network = await provider.getNetwork();
  return { provider, signer, address, chainId: Number(network.chainId) };
}

export async function switchToFuji(): Promise<void> {
  const ethereum = requireEthereum();
  try {
    await ethereum.request({
      method: 'wallet_switchEthereumChain',
      params: [{ chainId: FUJI_CONFIG.chainIdHex }],
    });
  } catch (error) {
    const code = (error as { code?: number }).code;
    if (code === 4902) {
      await addFujiChain();
      await ethereum.request({
        method: 'wallet_switchEthereumChain',
        params: [{ chainId: FUJI_CONFIG.chainIdHex }],
      });
      return;
    }
    if (code === 4001) {
      throw new Error('Bạn đã từ chối yêu cầu đổi mạng.');
    }
    throw error;
  }
}

export async function addFujiChain(): Promise<void> {
  const ethereum = requireEthereum();
  await ethereum.request({
    method: 'wallet_addEthereumChain',
    params: [
      {
        chainId: FUJI_CONFIG.chainIdHex,
        chainName: FUJI_CONFIG.chainName,
        nativeCurrency: FUJI_CONFIG.nativeCurrency,
        rpcUrls: [FUJI_CONFIG.rpcUrl],
        blockExplorerUrls: [FUJI_CONFIG.blockExplorerUrl],
      },
    ],
  });
}

export async function getCurrentChainId(): Promise<number> {
  const ethereum = requireEthereum();
  const chainId = await ethereum.request({ method: 'eth_chainId' });
  return toChainId(chainId);
}

export function subscribeWalletEvents(handlers: WalletEventHandlers): () => void {
  if (!hasWallet()) return () => {};
  const ethereum = window.ethereum!;
  if (!ethereum.on) return () => {};

  const handleAccounts = (...args: unknown[]) => {
    const accounts = Array.isArray(args[0]) ? (args[0] as string[]) : [];
    handlers.onAccountsChanged?.(accounts);
  };
  const handleChain = (...args: unknown[]) => {
    handlers.onChainChanged?.(toChainId(args[0]));
  };
  const handleDisconnect = () => handlers.onDisconnect?.();

  ethereum.on('accountsChanged', handleAccounts);
  ethereum.on('chainChanged', handleChain);
  ethereum.on('disconnect', handleDisconnect);

  return () => {
    ethereum.removeListener?.('accountsChanged', handleAccounts);
    ethereum.removeListener?.('chainChanged', handleChain);
    ethereum.removeListener?.('disconnect', handleDisconnect);
  };
}