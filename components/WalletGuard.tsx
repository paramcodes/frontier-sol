"use client";

import { useEffect, useState } from "react";
import { WalletMultiButton } from "@solana/wallet-adapter-react-ui";

type Props = {
  connected: boolean;
};

export default function WalletGuard({ connected }: Props) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (connected) return null;

  return (
    <div className="pointer-events-none absolute inset-0 z-20 grid place-items-center bg-black/50 backdrop-blur-[1px]">
      <div className="pointer-events-auto max-w-md rounded-lg border border-[#00ff88]/40 bg-[#111] p-6 text-center">
        <p className="text-sm text-[#d3d3d3]">
          Connect your Phantom wallet to start executing AI-powered Solana
          transactions
        </p>
        <div className="mt-4 flex justify-center">
          {mounted ? (
            <WalletMultiButton />
          ) : (
            <button className="h-9 rounded-md border border-[#00ff88]/35 bg-[#111] px-3 text-sm text-[#00ff88]">
              Connect Wallet
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
