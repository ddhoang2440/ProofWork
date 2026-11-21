import React from 'react';
import { CertificateData } from '../../services/contractService';
import { formatTimestamp, shortenAddress } from '../../utils/format';
import { ExplorerLink } from './ExplorerLink';

export interface CertificateCardProps {
  certificate: CertificateData;
}

export const CertificateCard: React.FC<CertificateCardProps> = ({ certificate }) => (
  <article className="card">
    <header className="mb-3 flex items-start justify-between gap-3">
      <h3 className="m-0 text-base font-semibold">
        Certificate · Task #{certificate.taskId.toString()}
      </h3>
      <span className="rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-[0.72rem] font-bold text-emerald-400">
        Đã xác nhận
      </span>
    </header>

    <dl className="dl mb-4">
      <div className="col-span-full">
        <dt className="dt">Tiêu đề</dt>
        <dd className="dd font-medium">{certificate.title || '—'}</dd>
      </div>
      <div>
        <dt className="dt">Người nhận</dt>
        <dd className="dd" title={certificate.assignee}>
          {shortenAddress(certificate.assignee)}
        </dd>
      </div>
      <div>
        <dt className="dt">Cấp lúc</dt>
        <dd className="dd">{formatTimestamp(certificate.completedAt)}</dd>
      </div>
    </dl>

    <footer>
      <ExplorerLink
        txHashOrAddress={certificate.assignee}
        type="address"
        label="Xem ví trên Snowtrace"
      />
    </footer>
  </article>
);