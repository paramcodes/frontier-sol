const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8000"
).replace(/\/+$/, "");

export async function parseIntent(message: string, walletAddress: string) {
  const response = await fetch(`${API_BASE_URL}/parse-intent`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ message, wallet_address: walletAddress }),
  });

  if (!response.ok) {
    const errorBody = await response.json().catch(() => ({}));
    const message =
      typeof errorBody?.error === "string"
        ? errorBody.error
        : "Failed to parse intent";
    throw new Error(message);
  }

  const data = await response.json();
  return data.action;
}
