import React, { useEffect, useState } from 'react';
import { BrowserRouter, Routes, Route, Link, Navigate } from 'react-router-dom';
import { useContract } from './hooks/useContract';
import { describeEvent, subscribeEvents } from './services/eventService';
import { WalletConnectButton } from './components/common/WalletConnectButton';
import { NetworkGuard } from './components/common/NetworkGuard';
import { EventToast } from './components/common/EventToast';
import { CreatePage } from './pages/CreatePage';
import { ConfirmPage } from './pages/ConfirmPage';
import { CertificatePage } from './pages/CertificatePage';

const TOAST_DURATION_MS = 6000;

export const App: React.FC = () => {
  const { address, chainId, contract, connect, isConnecting, error } = useContract();
  const [toast, setToast] = useState<string | null>(null);

  // Toast toàn cục: mọi event on-chain đều hiện thông báo
  useEffect(() => {
    if (!contract) return;
    return subscribeEvents(contract, (event) => setToast(describeEvent(event)));
  }, [contract]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), TOAST_DURATION_MS);
    return () => window.clearTimeout(timer);
  }, [toast]);

  return (
    <BrowserRouter>
      {/* Hiệu ứng ánh sáng nền (Glow orbs) */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -top-[20%] -left-[10%] h-[500px] w-[500px] rounded-full bg-red-500/10 blur-[120px]" />
        <div className="absolute top-[40%] -right-[10%] h-[400px] w-[400px] rounded-full bg-blue-500/10 blur-[100px]" />
      </div>

      <div className="relative mx-auto max-w-5xl px-5 pb-16">
        {/* Sticky Navbar với hiệu ứng kính mờ */}
        <header className="sticky top-0 z-40 mb-10 flex flex-wrap items-center justify-between gap-4 border-b border-white/10 bg-[#09090b]/80 py-4 backdrop-blur-md">
  <div className="flex items-center gap-3">
    {/* Logo thiết kế lại với hiệu ứng khối 3D */}
    <div className="relative flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-red-500 to-rose-700 shadow-[0_0_20px_rgba(225,29,72,0.4)]">
      <div className="absolute inset-0 rounded-xl bg-white/20 blur-sm mix-blend-overlay"></div>
      <span className="relative font-black text-white text-lg">P</span>
    </div>
    <div>
      <span className="block text-xl font-bold tracking-tight text-white">ProofWork</span>
      {/* Đèn báo mạng */}
      <div className="flex items-center gap-1.5">
        <span className="relative flex h-2 w-2">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75"></span>
          <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500"></span>
        </span>
        <span className="text-[0.65rem] font-semibold uppercase tracking-wider text-emerald-500">Fuji Testnet</span>
      </div>
    </div>
  </div>
          
          <nav className="flex gap-6">
            <Link to="/create" className="nav-link">Create</Link>
            <Link to="/confirm" className="nav-link">Confirm</Link>
            <Link to="/certificates" className="nav-link">Certificates</Link>
          </nav>
          
          <WalletConnectButton
            address={address}
            onConnect={connect}
            isConnecting={isConnecting}
          />
        </header>

        <EventToast message={toast} onDismiss={() => setToast(null)} />

        {error && (
          <div className="mb-6 animate-toast-in rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-400 backdrop-blur-md">
            {error}
          </div>
        )}

        <NetworkGuard chainId={chainId}>
          <Routes>
            <Route path="/" element={<Navigate to="/create" replace />} />
            <Route path="/create" element={<CreatePage />} />
            <Route path="/confirm" element={<ConfirmPage />} />
            <Route path="/certificates" element={<CertificatePage />} />
          </Routes>
        </NetworkGuard>
      </div>
    </BrowserRouter>
  );
};

export default App;