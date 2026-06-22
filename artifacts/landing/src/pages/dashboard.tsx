import { useState, useEffect, useRef } from "react";
import { useLocation } from "wouter";
import { useAuth } from "@/hooks/useAuth";
import LogViewer from "@/components/LogViewer";
import ToolModal from "@/components/ToolModal";

const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");

const TOOLS = [
  { id: "post_like", label: "Auto Like Post", icon: "👍", desc: "Like post-post di feed atau URL tertentu" },
  { id: "post_comment", label: "Auto Comment", icon: "💬", desc: "Komentar otomatis dengan teks kustom" },
  { id: "post_share", label: "Auto Share", icon: "🔗", desc: "Share post ke timeline" },
  { id: "friend_add", label: "Add Friend", icon: "👥", desc: "Kirim permintaan pertemanan massal" },
  { id: "group_post", label: "Post ke Grup", icon: "📢", desc: "Kirim post ke beberapa grup sekaligus" },
  { id: "page_like", label: "Like Page", icon: "⭐", desc: "Like halaman Facebook massal" },
];

export default function Dashboard() {
  const { user, logout } = useAuth();
  const [, navigate] = useLocation();
  const [tasks, setTasks] = useState<any[]>([]);
  const [logs, setLogs] = useState<string[]>([]);
  const [activeTool, setActiveTool] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const shownLogsRef = useRef<Set<string>>(new Set());

  async function fetchTasks() {
    try {
      const res = await fetch(`${BASE}/api/fb/tasks`, {
        headers: { Authorization: `Bearer ${user!.token}` },
      });
      if (res.ok) {
        const data = await res.json();
        const newTasks: any[] = data.tasks ?? [];
        setTasks(newTasks);

        const newEntries: string[] = [];
        for (const task of newTasks) {
          for (const log of task.logs ?? []) {
            const key = `${task.id}:${log}`;
            if (!shownLogsRef.current.has(key)) {
              shownLogsRef.current.add(key);
              const ts = new Date().toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit", second: "2-digit" });
              newEntries.push(`[${ts}][${task.tool}] ${log}`);
            }
          }
        }
        if (newEntries.length > 0) {
          setLogs((prev) => [...prev, ...newEntries]);
        }
      }
    } catch {}
  }

  useEffect(() => {
    fetchTasks();
    pollRef.current = setInterval(fetchTasks, 3000);
    return () => { if (pollRef.current) clearInterval(pollRef.current); };
  }, []);

  async function handleRunTool(toolId: string, params: Record<string, any>) {
    setLoading(true);
    try {
      const res = await fetch(`${BASE}/api/fb/run`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${user!.token}`,
        },
        body: JSON.stringify({ tool: toolId, params }),
      });
      const data = await res.json();
      if (res.ok) {
        const ts = new Date().toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit", second: "2-digit" });
        setLogs((prev) => [...prev, `[${ts}] ▶ Task ${data.taskId} dimulai — ${toolId}`]);
        setActiveTool(null);
        fetchTasks();
      } else {
        setLogs((prev) => [...prev, `[ERR] ${data.error}`]);
      }
    } catch (e: any) {
      setLogs((prev) => [...prev, `[ERR] ${e.message}`]);
    } finally {
      setLoading(false);
    }
  }

  async function stopTask(taskId: string) {
    await fetch(`${BASE}/api/fb/tasks/${taskId}/stop`, {
      method: "POST",
      headers: { Authorization: `Bearer ${user!.token}` },
    });
    fetchTasks();
  }

  function handleLogout() {
    logout();
    navigate("/login");
  }

  const running = tasks.filter((t) => t.status === "running");
  const done = tasks.filter((t) => t.status !== "running").slice(-10);

  return (
    <div className="min-h-screen bg-[#050a15] text-white">
      <div className="scan-line" />

      <header className="border-b border-white/5 bg-black/20 backdrop-blur-sm sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 h-14 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-blue-600 flex items-center justify-center">
              <svg className="w-4 h-4 text-white" fill="currentColor" viewBox="0 0 24 24">
                <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/>
              </svg>
            </div>
            <span className="font-bold tracking-tight text-sm">FBAHP</span>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => navigate("/multi")}
              className="text-xs text-gray-400 hover:text-white px-3 py-1.5 rounded-lg hover:bg-white/5 transition-colors"
            >
              Multi Akun
            </button>
            <div className="flex items-center gap-2">
              <img src={user?.avatar || "https://i.pravatar.cc/32"} className="w-7 h-7 rounded-full" alt="avatar" />
              <span className="text-sm text-gray-300 hidden sm:block">{user?.name ?? "User"}</span>
            </div>
            <button
              onClick={handleLogout}
              className="text-xs text-gray-500 hover:text-red-400 px-2 py-1.5 rounded-lg hover:bg-red-500/5 transition-colors"
            >
              Keluar
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-8 grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <div>
            <h2 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-3">Alat Otomasi</h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {TOOLS.map((t) => (
                <button
                  key={t.id}
                  onClick={() => setActiveTool(t.id)}
                  className="bg-white/5 hover:bg-white/10 border border-white/8 hover:border-blue-500/30 rounded-2xl p-4 text-left transition-all group"
                >
                  <div className="text-2xl mb-2">{t.icon}</div>
                  <div className="text-sm font-semibold text-white group-hover:text-blue-300 transition-colors">{t.label}</div>
                  <div className="text-xs text-gray-500 mt-1 leading-snug">{t.desc}</div>
                </button>
              ))}
            </div>
          </div>

          {running.length > 0 && (
            <div>
              <h2 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-3">Tugas Berjalan ({running.length})</h2>
              <div className="space-y-2">
                {running.map((task) => (
                  <div key={task.id} className="bg-white/5 border border-white/8 rounded-xl p-4">
                    <div className="flex items-center justify-between mb-2">
                      <div className="text-sm font-semibold">{task.tool}</div>
                      <button
                        onClick={() => stopTask(task.id)}
                        className="text-xs text-red-400 hover:text-red-300 bg-red-500/10 hover:bg-red-500/20 px-3 py-1.5 rounded-lg transition-colors"
                      >
                        Stop
                      </button>
                    </div>
                    <div className="w-full bg-white/5 rounded-full h-1.5 mb-2">
                      <div
                        className="bg-blue-500 h-1.5 rounded-full transition-all"
                        style={{ width: `${task.progress ?? 0}%` }}
                      />
                    </div>
                    <div className="text-xs text-gray-500">{task.progress ?? 0}% selesai</div>
                    {task.logs?.length > 0 && (
                      <div className="mt-2 text-xs text-gray-600 font-mono truncate">
                        {task.logs[task.logs.length - 1]}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {done.length > 0 && (
            <div>
              <h2 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-3">Riwayat Tugas</h2>
              <div className="space-y-1.5">
                {done.map((task) => (
                  <div key={task.id} className="bg-white/3 border border-white/5 rounded-xl px-4 py-3 flex items-center justify-between">
                    <div className="text-sm text-gray-400">{task.tool}</div>
                    <span className={`text-xs px-2 py-0.5 rounded-full ${task.status === "done" ? "bg-green-500/15 text-green-400" : "bg-red-500/15 text-red-400"}`}>
                      {task.status}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="lg:col-span-1">
          <LogViewer logs={logs} onClear={() => setLogs([])} />
        </div>
      </main>

      {activeTool && (
        <ToolModal
          toolId={activeTool}
          toolLabel={TOOLS.find((t) => t.id === activeTool)?.label ?? activeTool}
          onClose={() => setActiveTool(null)}
          onRun={(params) => handleRunTool(activeTool, params)}
          loading={loading}
        />
      )}
    </div>
  );
}
