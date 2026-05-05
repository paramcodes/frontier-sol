type Props = {
  txId: string;
};

export default function TransactionSuccess({ txId }: Props) {
  const explorerUrl = `https://explorer.solana.com/tx/${txId}?cluster=devnet`;

  return (
    <div className="mt-2 rounded-md border border-[#00ff88]/50 bg-[#0f1712] p-3">
      <div className="flex items-center gap-2 text-[#00ff88]">
        <span className="inline-block h-3 w-3 animate-pulse rounded-full bg-[#00ff88]" />
        <span className="text-sm font-semibold">Transaction Confirmed</span>
      </div>
      <p className="mt-2 break-all text-xs text-[#b7d1c2]">{txId}</p>
      <a
        href={explorerUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="mt-3 inline-block rounded-md border border-[#00ff88]/50 px-3 py-1.5 text-xs text-[#00ff88] transition hover:bg-[#00ff88]/10"
      >
        View on Solana Explorer
      </a>
    </div>
  );
}
