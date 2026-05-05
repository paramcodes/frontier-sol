import { NextResponse } from "next/server";

type SwapBody = {
  inputMint: string;
  outputMint: string;
  amountInSmallestUnit: number;
  walletPublicKey: string;
};

async function fetchJsonWithTimeout(
  url: string,
  init?: RequestInit,
  timeoutMs = 12000,
): Promise<{ ok: boolean; status: number; data: unknown; error?: string }> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(url, {
      ...init,
      cache: "no-store",
      signal: controller.signal,
    });
    const data = await response.json().catch(() => ({}));
    return { ok: response.ok, status: response.status, data };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Network failure";
    return { ok: false, status: 0, data: {}, error: message };
  } finally {
    clearTimeout(timeout);
  }
}

async function getUltraSwapTransaction(body: SwapBody): Promise<string | null> {
  const { inputMint, outputMint, amountInSmallestUnit, walletPublicKey } = body;
  const orderUrls = [
    `https://lite-api.jup.ag/ultra/v1/order?inputMint=${inputMint}&outputMint=${outputMint}&amount=${amountInSmallestUnit}&taker=${walletPublicKey}`,
    `https://api.jup.ag/ultra/v1/order?inputMint=${inputMint}&outputMint=${outputMint}&amount=${amountInSmallestUnit}&taker=${walletPublicKey}`,
  ];

  for (const orderUrl of orderUrls) {
    const response = await fetchJsonWithTimeout(orderUrl);
    if (!response.ok) continue;
    const data = response.data as Record<string, unknown>;

    const txCandidate =
      data?.transaction ??
      data?.swapTransaction ??
      data?.tx ??
      (data?.data as Record<string, unknown> | undefined)?.transaction ??
      null;

    if (typeof txCandidate === "string") {
      return txCandidate;
    }
  }

  return null;
}

async function getLegacySwapTransaction(
  body: SwapBody,
): Promise<string | null> {
  const { inputMint, outputMint, amountInSmallestUnit, walletPublicKey } = body;
  const quoteHosts = ["https://quote-api.jup.ag", "https://api.jup.ag"];

  for (const host of quoteHosts) {
    const quoteUrl = `${host}/v6/quote?inputMint=${inputMint}&outputMint=${outputMint}&amount=${amountInSmallestUnit}&slippageBps=50`;
    const quoteResponse = await fetchJsonWithTimeout(quoteUrl);
    if (!quoteResponse.ok) continue;
    const quoteData = quoteResponse.data as Record<string, unknown>;
    const routePlan = quoteData?.routePlan;
    if (!Array.isArray(routePlan) || routePlan.length === 0) continue;

    const swapResponse = await fetchJsonWithTimeout(`${host}/v6/swap`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        quoteResponse: quoteData,
        userPublicKey: walletPublicKey,
        wrapAndUnwrapSol: true,
        dynamicComputeUnitLimit: true,
      }),
    });
    if (!swapResponse.ok) continue;
    const swapData = swapResponse.data as Record<string, unknown>;
    const swapTransaction = swapData?.swapTransaction;
    if (typeof swapTransaction === "string") {
      return swapTransaction;
    }
  }

  return null;
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as SwapBody;
    if (
      !body.inputMint ||
      !body.outputMint ||
      !body.amountInSmallestUnit ||
      !body.walletPublicKey
    ) {
      return NextResponse.json(
        { error: "Missing swap parameters." },
        { status: 400 },
      );
    }

    const transaction =
      (await getUltraSwapTransaction(body)) ??
      (await getLegacySwapTransaction(body));
    if (!transaction) {
      return NextResponse.json(
        {
          error:
            "Jupiter route unavailable or upstream network fetch failed. Try a smaller amount (0.01 SOL), retry in 30s, or test with balance flow.",
        },
        { status: 502 },
      );
    }

    return NextResponse.json({ transaction });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to prepare swap.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
