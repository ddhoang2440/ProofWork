import React from 'react';
import { CertificateData } from '../../services/contractService';
import { CertificateCard } from './CertificateCard';

export interface CertificateListProps {
  certificates: CertificateData[];
  loading?: boolean;
  error?: string | null;
  emptyMessage?: string;
}

export const CertificateList: React.FC<CertificateListProps> = ({
  certificates,
  loading = false,
  error,
  emptyMessage = 'Chưa có chứng chỉ nào cho địa chỉ này.',
}) => {
  if (loading)
    return <p className="py-6 text-center text-slate-400">Đang tải chứng chỉ…</p>;
  if (error) return <p className="py-6 text-center text-red-400">{error}</p>;
  if (certificates.length === 0)
    return <p className="py-6 text-center text-slate-400">{emptyMessage}</p>;

  return (
    <div className="grid gap-4 [grid-template-columns:repeat(auto-fill,minmax(320px,1fr))]">
      {certificates.map((c) => (
        <CertificateCard key={c.taskId.toString()} certificate={c} />
      ))}
    </div>
  );
};