type Action =
  | { type: "swap"; fromToken: string; toToken: string; amount: number | null }
  | { type: "send"; toAddress: string; amount: number | null; token: string }
  | { type: "balance" }
  | { type: "unknown"; message: string };

type Props = {
  action: Action;
  onConfirm: (action: Action) => Promise<void> | void;
  onCancel: () => void;
  disabled?: boolean;
};

function shortenAddress(address: string) {
  return `${address.slice(0, 4)}...${address.slice(-4)}`;
}

function renderActionSummary(action: Action) {
  if (action.type === "swap") {
    return `Swap ${action.amount ?? "?"} ${action.fromToken} -> ${action.toToken}`;
  }
  if (action.type === "send") {
    return `Send ${action.amount ?? "?"} ${action.token} to ${shortenAddress(action.toAddress)}`;
  }
  if (action.type === "balance") {
    return "Check wallet balance";
  }
  return action.message;
}

export default function TransactionPreviewCard({
  action,
  onConfirm,
  onCancel,
  disabled = false,
}: Props) {
  return (
    <div className="mt-2 w-full rounded-md border border-[#00ff88]/40 bg-[#101010] p-3">
      <p className="text-xs uppercase tracking-widest text-[#00ff88]">
        Transaction Preview
      </p>
      <p className="mt-2 text-sm text-[#d4d4d4]">{renderActionSummary(action)}</p>
      <div className="mt-3 flex gap-2">
        <button
          onClick={() => onConfirm(action)}
          disabled={disabled}
          className="rounded-md bg-[#00ff88] px-3 py-1.5 text-xs font-semibold text-black transition hover:bg-[#5dffb2] disabled:cursor-not-allowed disabled:opacity-60"
        >
          Confirm & Execute
        </button>
        <button
          onClick={onCancel}
          disabled={disabled}
          className="rounded-md border border-red-500/60 px-3 py-1.5 text-xs font-semibold text-red-300 transition hover:bg-red-500/10 disabled:cursor-not-allowed disabled:opacity-60"
        >
          Cancel
        </button>
      </div>
    </div>
  );
}
