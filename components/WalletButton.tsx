"use client";

import { useEffect, useState } from "react";
import { WalletMultiButton } from "@solana/wallet-adapter-react-ui";

export default function WalletButton() {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  return (
    <div className="wallet-button-shell rounded-md border border-[#00ff88]/40 bg-[#0f0f0f] px-2 py-1">
      {mounted ? (
        <WalletMultiButton />
      ) : (
        <button className="h-9 rounded-md border border-[#00ff88]/35 bg-[#111] px-3 text-sm text-[#00ff88]">
          Connect Wallet
        </button>
      )}
    </div>
  );
}
