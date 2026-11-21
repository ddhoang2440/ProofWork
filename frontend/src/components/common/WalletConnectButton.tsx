import React from 'react';
import { shortenAddress } from '../../utils/format';

export interface WalletConnectButtonProps {
  address: string | null;
  onConnect: () => Promise<void>;
  isConnecting?: boolean;
}

export const WalletConnectButton: React.FC<WalletConnectButtonProps> = ({
  address, onConnect, isConnecting = false,
}) => {
  if (address) {
    return (
      <div className="flex cursor-default items-center gap-2 rounded-full border border-emerald-500/30 bg-slate-900/80 py-1.5 pl-2 pr-4 shadow-lg backdrop-blur-md transition-all hover:bg-slate-800">
        {/* Avatar giả lập từ gradient */}
        <div className="flex h-7 w-7 items-center justify-center rounded-full bg-gradient-to-tr from-cyan-400 to-blue-500 text-[0.6rem] font-bold text-white">
          {address.slice(2, 4).toUpperCase()}
        </div>
        <span className="text-sm font-semibold text-slate-200">
          {shortenAddress(address)}
        </span>
        <span className="h-2 w-2 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.8)]" />
      </div>
    );
  }

  return (
    <button
      type="button"
      className="btn btn-primary animate-pulse hover:animate-none" // Nút nhấp nháy nhẹ thu hút sự chú ý
      onClick={() => void onConnect()}
      disabled={isConnecting}
    >
      {isConnecting ? 'Đang kết nối…' : 'Connect Wallet'}
    </button>
  );
};