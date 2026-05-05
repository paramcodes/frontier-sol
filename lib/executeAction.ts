import {
  Connection,
  PublicKey,
  VersionedTransaction,
  clusterApiUrl,
} from "@solana/web3.js";

const MINTS: Record<string, string> = {
  SOL: "So11111111111111111111111111111111111111112",
  // Devnet USDC mint (keeps app aligned with devnet mode).
  USDC: "4zMMC9srt5Ri5X14GAgXhaHii3GnPAEERYPJgZJDncDU",
};

const DECIMALS: Record<string, number> = {
  SOL: 9,
  USDC: 6,
};

export type Action =
  | { type: "swap"; fromToken: string; toToken: string; amount: number | null }
  | { type: "send"; toAddress: string; amount: number | null; token: string }
  | { type: "balance" }
  | { type: "unknown"; message?: string };

export async function executeSwap(
  fromToken: string,
  toToken: string,
  amount: number,
  walletPublicKey: string,
  signTransaction: (
    tx: VersionedTransaction,
  ) => Promise<VersionedTransaction | Transaction>
): Promise<{ success: boolean; txId?: string; error?: string }> {
  try {
    const inputMint = MINTS[fromToken.toUpperCase()];
    const outputMint = MINTS[toToken.toUpperCase()];
    if (!inputMint || !outputMint) {
      throw new Error("Unsupported token pair.");
    }

    const amountInSmallestUnit = Math.floor(
      amount * Math.pow(10, DECIMALS[fromToken.toUpperCase()] || 9),
    );

    const transactionBase64 = await getSwapTransactionBase64({
      inputMint,
      outputMint,
      amountInSmallestUnit,
      walletPublicKey,
    });
    if (!transactionBase64) {
      throw new Error("Jupiter did not return a usable swap transaction.");
    }

    const transactionBytes = decodeBase64(transactionBase64);
    const transaction = VersionedTransaction.deserialize(transactionBytes);
    const signedTx = await signTransaction(transaction);
    const connection = new Connection(clusterApiUrl("devnet"), "confirmed");
    const serialized =
      signedTx instanceof VersionedTransaction
        ? signedTx.serialize()
        : signedTx.serialize();
    const txId = await connection.sendRawTransaction(serialized);
    await connection.confirmTransaction(txId, "confirmed");
    return { success: true, txId };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    return { success: false, error: message };
  }
}

type Transaction = { serialize: () => Uint8Array };

type SwapRequest = {
  inputMint: string;
  outputMint: string;
  amountInSmallestUnit: number;
  walletPublicKey: string;
};

function decodeBase64(input: string): Uint8Array {
  const binary = atob(input);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

async function getSwapTransactionBase64(
  request: SwapRequest,
): Promise<string | null> {
  const response = await fetch("/api/jupiter/swap", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(request),
  });
  if (!response.ok) {
    const errorBody = await response.json().catch(() => ({}));
    const reason =
      typeof errorBody?.error === "string"
        ? errorBody.error
        : "Swap endpoint returned an error.";
    throw new Error(reason);
  }
  const data = await response.json();
  return typeof data?.transaction === "string" ? data.transaction : null;
}

export async function executeAction(
  action: Action,
  walletPublicKey: string,
  signTransaction: (
    tx: VersionedTransaction,
  ) => Promise<VersionedTransaction | Transaction>,
): Promise<{ success: boolean; message: string; txId?: string }> {
  if (action.type === "swap") {
    if (!action.amount) {
      return { success: false, message: "Please specify an amount to swap." };
    }

    const result = await executeSwap(
      action.fromToken,
      action.toToken,
      action.amount,
      walletPublicKey,
      signTransaction,
    );

    if (result.success) {
      return {
        success: true,
        message: `Swapped ${action.amount} ${action.fromToken} -> ${action.toToken} successfully.`,
        txId: result.txId,
      };
    }
    if (
      result.error &&
      (result.error.includes("No route found") ||
        result.error.includes("usable swap transaction") ||
        result.error.includes("Jupiter"))
    ) {
      return {
        success: false,
        message:
          "Swap route unavailable on devnet for this pair right now. Free options: (1) try smaller amount like 0.01 SOL, (2) try SOL<->USDC only, (3) use 'check my balance' and 'send' flows for devnet demo.",
      };
    }
    return { success: false, message: `Swap failed: ${result.error}` };
  }

  if (action.type === "balance") {
    const connection = new Connection(clusterApiUrl("devnet"), "confirmed");
    const balance = await connection.getBalance(new PublicKey(walletPublicKey));
    return {
      success: true,
      message: `Your SOL balance: ${(balance / 1e9).toFixed(4)} SOL`,
    };
  }

  if (action.type === "send") {
    return {
      success: false,
      message: "Send is planned but not wired yet in this version.",
    };
  }

  return {
    success: false,
    message: action.message ?? "Action type not supported yet.",
  };
}
