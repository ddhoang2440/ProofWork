import { keccak256, toUtf8Bytes } from 'ethers';

export function shortenAddress(address: string, chars = 4): string {
  if (!address) return '';
  if (address.length <= chars * 2 + 2) return address;
  return `${address.slice(0, chars + 2)}...${address.slice(-chars)}`;
}

export const formatAddress = shortenAddress;

export function formatHash(hash: string, chars = 6): string {
  if (!hash) return '—';
  if (hash.length <= chars * 2 + 2) return hash;
  return `${hash.slice(0, chars + 2)}…${hash.slice(-chars)}`;
}

export function formatTimestamp(timestamp: bigint | number): string {
  const value = Number(timestamp);
  if (!Number.isFinite(value) || value <= 0) return '—';
  const ms = value < 1e12 ? value * 1000 : value;
  return new Date(ms).toLocaleString('vi-VN');
}

/** bytes32 hash giả lập từ chuỗi bằng chứng. */
export function hashString(value: string): string {
  return keccak256(toUtf8Bytes(value));
}