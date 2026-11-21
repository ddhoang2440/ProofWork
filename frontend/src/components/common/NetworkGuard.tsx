import React, { useState } from 'react';
import { FUJI_CONFIG } from '../../config/fujiConfig';
import { switchToFuji } from '../../services/walletService';
import { getErrorMessage } from '../../utils/errors';

export interface NetworkGuardProps {
  chainId: number | null;
  children: React.ReactNode;
}

export const NetworkGuard: React.FC<NetworkGuardProps> = ({ chainId, children }) => {
  const [switching, setSwitching] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isWrongNetwork = chainId !== null && chainId !== FUJI_CONFIG.chainId;

  const handleSwitch = async () => {
    setSwitching(true);
    setError(null);
    try {
      await switchToFuji();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSwitching(false);
    }
  };

  if (isWrongNetwork) {
    return (
      <div
        className="flex flex-wrap items-center gap-4 rounded-xl border border-amber-500/40 bg-amber-500/10 p-4"
        role="alert"
      >
        <p className="text-sm text-amber-200">
          Sai mạng. Vui lòng chuyển sang{' '}
          <strong className="font-semibold">{FUJI_CONFIG.chainName}</strong>.
        </p>
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => void handleSwitch()}
          disabled={switching}
        >
          {switching ? 'Đang chuyển…' : 'Switch to Fuji'}
        </button>
        {error && <p className="w-full text-sm text-red-400">{error}</p>}
      </div>
    );
  }

  return <>{children}</>;
};