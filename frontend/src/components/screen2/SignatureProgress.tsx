import React from 'react';

export interface SignatureProgressProps {
  confirmCount: bigint;
  rejectCount: bigint;
  required?: number;
}

export const SignatureProgress: React.FC<SignatureProgressProps> = ({
  confirmCount,
  rejectCount,
  required = 2,
}) => {
  const confirm = Number(confirmCount);
  const reject = Number(rejectCount);
  const pct = (n: number) =>
    `${Math.min(100, Math.round((n / Math.max(required, 1)) * 100))}%`;

  return (
    <div className="mb-3 flex flex-col gap-2 text-xs">
      <div className="flex items-center gap-3">
        <span className="w-20 text-emerald-400">Confirm</span>
        <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-800">
          <div
            className="h-full bg-emerald-500 transition-[width] duration-300"
            style={{ width: pct(confirm) }}
          />
        </div>
        <span className="w-10 text-right text-slate-400">
          {confirm}/{required}
        </span>
      </div>
      <div className="flex items-center gap-3">
        <span className="w-20 text-red-400">Reject</span>
        <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-800">
          <div
            className="h-full bg-red-500 transition-[width] duration-300"
            style={{ width: pct(reject) }}
          />
        </div>
        <span className="w-10 text-right text-slate-400">
          {reject}/{required}
        </span>
      </div>
    </div>
  );
};