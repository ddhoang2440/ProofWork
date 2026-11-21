import React from 'react';
import { FUJI_CONFIG } from '../../config/fujiConfig';
import { formatHash } from '../../utils/format';

export interface ExplorerLinkProps {
  txHashOrAddress: string;
  type?: 'tx' | 'address';
  label?: string;
}

export const ExplorerLink: React.FC<ExplorerLinkProps> = ({
  txHashOrAddress,
  type = 'tx',
  label,
}) => {
  if (!txHashOrAddress) return null;

  const href = `${FUJI_CONFIG.blockExplorerUrl}/${type}/${txHashOrAddress}`;

  return (
    <a
      className="text-sm text-sky-300 hover:underline"
      href={href}
      target="_blank"
      rel="noreferrer"
    >
      {label ?? `View ${type === 'tx' ? 'tx' : 'address'} on Explorer`}
      <span className="font-mono text-slate-400"> {formatHash(txHashOrAddress)}</span>
    </a>
  );
};