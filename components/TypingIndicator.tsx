export default function TypingIndicator() {
  return (
    <div className="inline-flex items-center gap-1 rounded-lg border border-[#00ff88]/20 bg-[#121212] px-3 py-2 text-xs text-[#8fb39f]">
      <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#00ff88] [animation-delay:-0.3s]" />
      <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#00ff88] [animation-delay:-0.15s]" />
      <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#00ff88]" />
      <span className="ml-2">Connecting to AI...</span>
    </div>
  );
}
