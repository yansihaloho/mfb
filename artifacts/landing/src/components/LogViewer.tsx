import { useEffect, useRef } from "react";

function logClass(msg: string): string {
  if (msg.includes("[ERR]") || msg.includes("❌") || msg.includes("Gagal") || msg.includes("Error"))
    return "text-red-400";
  if (msg.includes("[WARN]") || msg.includes("⚠️"))
    return "text-yellow-400";
  if (msg.includes("✅") || msg.includes("berhasil") || msg.includes("selesai"))
    return "text-green-400";
  if (msg.includes("🔒") || msg.includes("Dibatasi") || msg.includes("Skip") || msg.includes("↩️") || msg.includes("⏳"))
    return "text-gray-500";
  if (msg.includes("▶") || msg.includes("dimulai"))
    return "text-blue-400";
  return "text-gray-400";
}

function formatLog(raw: string): { time: string; tool: string; msg: string } {
  const m = raw.match(/^\[(\d{2}:\d{2}:\d{2})\]\[([^\]]+)\]\s*(.*)/s);
  if (m) return { time: m[1], tool: m[2], msg: m[3].trim() };
  return { time: "", tool: "", msg: raw };
}

interface LogViewerProps {
  logs: string[];
  onClear: () => void;
}

export default function LogViewer({ logs, onClear }: LogViewerProps) {
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [logs]);

  return (
    <div className="bg-white/3 border border-white/8 rounded-2xl flex flex-col h-[480px]">
      <div className="flex items-center justify-between px-4 py-3 border-b border-white/8 shrink-0">
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 rounded-full bg-green-400 animate-pulse" />
          <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Log Aktivitas</span>
          {logs.length > 0 && (
            <span className="text-xs bg-white/10 text-gray-600 px-1.5 py-0.5 rounded-full">{logs.length}</span>
          )}
        </div>
        <button onClick={onClear} className="text-xs text-gray-600 hover:text-gray-400 transition-colors">
          Bersihkan
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-3 font-mono text-xs space-y-0.5">
        {logs.length === 0 ? (
          <div className="h-full flex items-center justify-center text-gray-700 italic">
            Menunggu aktivitas…
          </div>
        ) : (
          logs.map((log, i) => {
            const { time, tool, msg } = formatLog(log);
            return (
              <div
                key={i}
                className={`leading-relaxed py-0.5 px-1 rounded hover:bg-white/3 transition-colors flex gap-1.5 ${logClass(msg || log)}`}
              >
                {time && <span className="text-gray-600 shrink-0">[{time}]</span>}
                {tool && <span className="text-gray-500 shrink-0">[{tool}]</span>}
                <span className="break-all">{msg || log}</span>
              </div>
            );
          })
        )}
        <div ref={bottomRef} />
      </div>
    </div>
  );
}
