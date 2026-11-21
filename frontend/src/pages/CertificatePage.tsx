import React, { useCallback, useEffect, useState } from 'react';
import { isAddress } from 'ethers';
import { useContract } from '../hooks/useContract';
import {
  CertificateData,
  getCertificatesByAssignee,
} from '../services/contractService';
import { onEvent } from '../services/eventService';
import { getErrorMessage } from '../utils/errors';
import { WalletSearchInput } from '../components/screen3/WalletSearchInput';
import { CertificateList } from '../components/screen3/CertificateList';

export const CertificatePage: React.FC = () => {
  const { contract, address } = useContract();

  const [query, setQuery] = useState('');
  const [searchedAddress, setSearchedAddress] = useState<string | null>(null);
  const [certificates, setCertificates] = useState<CertificateData[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (address) setQuery((cur) => cur || address);
  }, [address]);

  const search = useCallback(
    async (target: string) => {
      const trimmed = target.trim();
      if (!isAddress(trimmed)) {
        setError('Địa chỉ ví không hợp lệ.');
        return;
      }

      setLoading(true);
      setError(null);
      setSearchedAddress(trimmed);

      try {
        setCertificates(await getCertificatesByAssignee(contract, trimmed));
      } catch (err) {
        setError(getErrorMessage(err));
        setCertificates([]);
      } finally {
        setLoading(false);
      }
    },
    [contract]
  );

  useEffect(
    () =>
      onEvent((ev) => {
        if (ev.type === 'TaskConfirmed' && searchedAddress) {
          void search(searchedAddress);
        }
      }),
    [search, searchedAddress]
  );

  return (
    <main className="mx-auto max-w-3xl px-1 pb-16">
      <h1 className="mb-5 text-2xl font-bold">Certificates</h1>

      <WalletSearchInput
        value={query}
        onChange={setQuery}
        onSubmit={() => void search(query)}
        disabled={loading}
        loading={loading}
      />

      {error && <p className="mb-4 text-sm text-red-400">{error}</p>}

      <CertificateList
        certificates={certificates}
        loading={loading}
        emptyMessage={
          searchedAddress
            ? 'Địa chỉ này chưa có chứng chỉ nào.'
            : 'Nhập địa chỉ ví để tra cứu chứng chỉ on-chain (không cần kết nối ví).'
        }
      />
    </main>
  );
};