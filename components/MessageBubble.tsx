import TransactionPreviewCard from "./TransactionPreviewCard";
import TransactionSuccess from "./TransactionSuccess";

export type Action =
  | { type: "swap"; fromToken: string; toToken: string; amount: number | null }
  | { type: "send"; toAddress: string; amount: number | null; token: string }
  | { type: "balance" }
  | { type: "unknown"; message: string };

export type ChatMessage = {
  id: string;
  role: "user" | "assistant";
  content: string;
  type: "text" | "preview" | "success";
  action?: Action;
  txId?: string;
};

type Props = {
  message: ChatMessage;
  onConfirm: (action: Action) => Promise<void> | void;
  onCancel: () => void;
  disableActions?: boolean;
};

export default function MessageBubble({
  message,
  onConfirm,
  onCancel,
  disableActions = false,
}: Props) {
  const isUser = message.role === "user";

  return (
    <div className={`flex ${isUser ? "justify-end" : "justify-start"}`}>
      <div
        className={`max-w-[85%] rounded-lg border px-3 py-2 text-sm ${
          isUser
            ? "border-[#00ff88]/50 bg-[#08341f] text-[#deffee]"
            : "border-zinc-700 bg-[#1a1a1a] text-[#d5d5d5]"
        }`}
      >
        <p className="whitespace-pre-wrap">{message.content}</p>

        {message.type === "preview" && message.action && (
          <TransactionPreviewCard
            action={message.action}
            onConfirm={onConfirm}
            onCancel={onCancel}
            disabled={disableActions}
          />
        )}

        {message.type === "success" && message.txId && (
          <TransactionSuccess txId={message.txId} />
        )}
      </div>
    </div>
  );
}
