import { useEffect, useRef } from "react";

interface LogViewerProps {
  logs: string[];
  onClear: () => void;
}

function logClass(log: string): string {
  if (log.includes("[ERR]") || log.includes("❌") || log.includes("Gagal") || log.includes("Error"))
    return "text-red-400";
  if (log.includes("[WARN]") || log.includes("⚠️"))
    return "text-yellow-400";
  if (log.includes("✅") || log.includes("berhasil") || log.includes("selesai"))
    return "text-green-400";
  if (log.includes("🔒") || log.includes("Dibatasi") || log.includes("Skip") || log.includes("↩️") || log.includes("⏳"))
    return "text-gray-500";
  if (log.includes("▶") || log.includes("dimulai"))
    return "text-blue-400";
  return "text-gray-400";
}

export default function LogViewer({ logs, onClear }: LogViewerProps) {
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [logs]);

  return (
    <div className="bg-white/5 border border-white/8 rounded-2xl overflow-hidden flex flex-col" style={{ height: "460px" }}>
      <div className="px-4 py-3 border-b border-white/5 flex items-center justify-between flex-shrink-0">
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
          <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Log Aktivitas</span>
          {logs.length > 0 && (
            <span className="text-xs bg-white/10 text-gray-500 px-1.5 py-0.5 rounded-full">{logs.length}</span>
          )}
        </div>
        {logs.length > 0 && (
          <button
            onClick={onClear}
            className="text-xs text-gray-600 hover:text-gray-400 transition-colors"
          >
            Bersihkan
          </button>
        )}
      </div>
      <div className="flex-1 overflow-y-auto p-3 font-mono text-xs space-y-0.5">
        {logs.length === 0 ? (
          <p className="text-gray-700 italic p-1">Belum ada aktivitas…</p>
        ) : (
          logs.map((log, i) => (
            <div
              key={i}
              className={`leading-relaxed py-0.5 px-1 rounded hover:bg-white/3 transition-colors ${logClass(log)}`}
            >
              {log}
            </div>
          ))
        )}
        <div ref={bottomRef} />
      </div>
    </div>
  );
}
