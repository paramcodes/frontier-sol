"use client";

import { useEffect, useMemo, useState } from "react";
import { useWallet } from "@solana/wallet-adapter-react";
import WalletButton from "@/components/WalletButton";
import MessageBubble, { Action, ChatMessage } from "@/components/MessageBubble";
import TypingIndicator from "@/components/TypingIndicator";
import WalletGuard from "@/components/WalletGuard";
import { parseIntent } from "@/lib/parseIntent";
import { executeAction } from "@/lib/executeAction";

const welcomeMessage: ChatMessage = {
  id: "welcome",
  role: "assistant",
  content:
    "Connected. I can swap tokens, send SOL, and check your balance. What would you like to do?",
  type: "text",
};

const commandExamples = [
  "swap 1 SOL to USDC",
  "check my balance",
  "send 0.01 SOL to 4Nd1mYfYq2SEsEXAMPLeB8k6KxQkYx2h3b1Yp",
];

const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8000"
).replace(/\/+$/, "");

function shortenAddress(address: string) {
  return `${address.slice(0, 4)}...${address.slice(-4)}`;
}

export default function Home() {
  const { connected, publicKey, signTransaction } = useWallet();
  const [messages, setMessages] = useState<ChatMessage[]>([welcomeMessage]);
  const [inputValue, setInputValue] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isExecuting, setIsExecuting] = useState(false);
  const [pendingAction, setPendingAction] = useState<Action | null>(null);
  const [showHelp, setShowHelp] = useState(false);
  const [wasConnected, setWasConnected] = useState(false);
  const [backendStatus, setBackendStatus] = useState<
    "checking" | "online" | "offline"
  >("checking");

  const walletAddress = publicKey?.toString() ?? "";
  const statusText = useMemo(
    () => (connected && walletAddress ? shortenAddress(walletAddress) : "No wallet"),
    [connected, walletAddress],
  );

  useEffect(() => {
    if (connected) {
      setWasConnected(true);
      return;
    }
    if (wasConnected) {
      setMessages((prev) => [
        ...prev,
        {
          id: crypto.randomUUID(),
          role: "assistant",
          content: "Wallet disconnected. Please reconnect to continue.",
          type: "text",
        },
      ]);
      setPendingAction(null);
      setWasConnected(false);
    }
  }, [connected, wasConnected]);

  useEffect(() => {
    let cancelled = false;

    async function checkBackend() {
      try {
        const response = await fetch(`${API_BASE_URL}/health`, {
          method: "GET",
          cache: "no-store",
        });
        if (cancelled) return;
        setBackendStatus(response.ok ? "online" : "offline");
      } catch {
        if (cancelled) return;
        setBackendStatus("offline");
      }
    }

    void checkBackend();
    const interval = setInterval(() => {
      void checkBackend();
    }, 30000);

    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, []);

  async function handleSendMessage() {
    const text = inputValue.trim();
    if (!text || isLoading) return;

    if (!connected || !walletAddress) {
      setMessages((prev) => [
        ...prev,
        {
          id: crypto.randomUUID(),
          role: "assistant",
          content:
            "Please connect your wallet first using the button in the top right.",
          type: "text",
        },
      ]);
      return;
    }

    setMessages((prev) => [
      ...prev,
      { id: crypto.randomUUID(), role: "user", content: text, type: "text" },
    ]);
    setInputValue("");
    setIsLoading(true);

    try {
      const action: Action = await parseIntent(text, walletAddress);
      setPendingAction(action);
      setMessages((prev) => [
        ...prev,
        {
          id: crypto.randomUUID(),
          role: "assistant",
          content: "I parsed your command. Please confirm the action below.",
          type: "preview",
          action,
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: crypto.randomUUID(),
          role: "assistant",
          content:
            "Sorry, I couldn't connect to the AI. Make sure the backend is running.",
          type: "text",
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  }

  function handleCancel() {
    setPendingAction(null);
    setMessages((prev) => [
      ...prev,
      {
        id: crypto.randomUUID(),
        role: "assistant",
        content: "Action cancelled.",
        type: "text",
      },
    ]);
  }

  async function handleConfirm(action: Action) {
    if (!connected || !publicKey || !signTransaction) {
      setMessages((prev) => [
        ...prev,
        {
          id: crypto.randomUUID(),
          role: "assistant",
          content: "Please connect your wallet first.",
          type: "text",
        },
      ]);
      return;
    }

    setIsExecuting(true);
    setMessages((prev) => [
      ...prev,
      {
        id: crypto.randomUUID(),
        role: "assistant",
        content: "Executing transaction...",
        type: "text",
      },
    ]);

    try {
      const result = await executeAction(
        action,
        publicKey.toString(),
        signTransaction,
      );

      setMessages((prev) => [
        ...prev,
        {
          id: crypto.randomUUID(),
          role: "assistant",
          content: result.message,
          type: result.success && result.txId ? "success" : "text",
          txId: result.txId,
        },
      ]);
    } catch (error) {
      const raw = error instanceof Error ? error.message : "Unknown error";
      const lowered = raw.toLowerCase();
      let message = raw;
      if (lowered.includes("user rejected")) {
        message = "Transaction cancelled by user.";
      } else if (lowered.includes("insufficient")) {
        message =
          "Insufficient balance. Get devnet SOL from https://faucet.solana.com";
      }

      setMessages((prev) => [
        ...prev,
        {
          id: crypto.randomUUID(),
          role: "assistant",
          content: message,
          type: "text",
        },
      ]);
    } finally {
      setPendingAction(null);
      setIsExecuting(false);
    }
  }

  return (
    <div className="circuit-board-bg relative flex min-h-screen flex-col bg-[#0a0a0a] text-[#e0e0e0]">
      <header className="flex items-center justify-between border-b border-[#00ff88]/20 px-5 py-4">
        <div className="flex items-center gap-3">
          <h1 className="text-lg font-semibold tracking-wide text-[#00ff88]">
            SolIntent
          </h1>
          <span className="rounded-full bg-yellow-400 px-2 py-0.5 text-[10px] font-semibold text-black">
            Devnet Mode
          </span>
        </div>

        <div className="flex items-center gap-3">
          <span
            className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
              backendStatus === "online"
                ? "bg-[#00ff88]/20 text-[#00ff88]"
                : backendStatus === "offline"
                  ? "bg-red-500/20 text-red-300"
                  : "bg-zinc-700/50 text-zinc-300"
            }`}
          >
            Backend:{" "}
            {backendStatus === "online"
              ? "Online"
              : backendStatus === "offline"
                ? "Offline"
                : "Checking"}
          </span>
          <span className="text-xs text-[#8e8e8e]">{statusText}</span>
          <button
            onClick={() => setShowHelp(true)}
            className="h-7 w-7 rounded-full border border-[#00ff88]/30 text-sm text-[#00ff88] hover:bg-[#00ff88]/10"
          >
            ?
          </button>
          <WalletButton />
        </div>
      </header>

      <main className="relative flex flex-1 flex-col">
        <WalletGuard connected={connected} />
        <div className="mx-auto flex h-[calc(100vh-74px)] w-full max-w-5xl flex-col px-4">
          <div className="flex justify-end py-2">
            <button
              onClick={() => {
                setMessages([welcomeMessage]);
                setPendingAction(null);
              }}
              className="rounded-md border border-zinc-700 px-2 py-1 text-xs text-zinc-400 hover:border-[#00ff88]/50 hover:text-[#00ff88]"
            >
              Clear chat
            </button>
          </div>

          <section className="custom-scrollbar flex-1 space-y-3 overflow-y-auto rounded-md border border-zinc-800 bg-black/40 p-3">
            {messages.map((message) => (
              <MessageBubble
                key={message.id}
                message={message}
                onConfirm={handleConfirm}
                onCancel={handleCancel}
                disableActions={isExecuting}
              />
            ))}
            {isLoading && <TypingIndicator />}
          </section>

          <section className="border-t border-zinc-800 py-3">
            <div className="mb-2 flex flex-wrap gap-2">
              {commandExamples.map((example) => (
                <button
                  key={example}
                  onClick={() => setInputValue(example)}
                  className="rounded-full border border-[#00ff88]/30 bg-[#0f0f0f] px-3 py-1 text-xs text-[#9ae8bf] hover:bg-[#00ff88]/10"
                >
                  {example}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-2">
              <input
                value={inputValue}
                onChange={(event) => setInputValue(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter") {
                    event.preventDefault();
                    void handleSendMessage();
                  }
                }}
                placeholder="e.g. swap 5 USDC to SOL"
                className="h-11 flex-1 rounded-md border border-zinc-700 bg-[#121212] px-3 text-sm outline-none placeholder:text-zinc-500 focus:border-[#00ff88]/70"
              />
              <button
                onClick={() => void handleSendMessage()}
                disabled={isLoading || !inputValue.trim()}
                className="h-11 rounded-md bg-[#00ff88] px-4 text-lg font-bold text-black disabled:cursor-not-allowed disabled:opacity-60"
              >
                {"->"}
              </button>
            </div>
          </section>
        </div>
      </main>

      {showHelp && (
        <div className="absolute inset-0 z-30 grid place-items-center bg-black/70 px-4">
          <div className="w-full max-w-lg rounded-lg border border-[#00ff88]/30 bg-[#121212] p-5">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-[#00ff88]">
                Supported Commands
              </h2>
              <button
                onClick={() => setShowHelp(false)}
                className="rounded border border-zinc-600 px-2 py-1 text-xs text-zinc-300"
              >
                Close
              </button>
            </div>
            <ul className="mt-3 space-y-2 text-sm text-zinc-300">
              <li>swap 1 SOL to USDC</li>
              <li>send 0.01 SOL to &lt;wallet&gt;</li>
              <li>check my balance</li>
            </ul>
          </div>
        </div>
      )}
    </div>
  );
}
