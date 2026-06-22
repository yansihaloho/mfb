import { useState, useEffect, useRef } from "react";
import { useLocation } from "wouter";
import { useAuth } from "@/hooks/useAuth";

const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");

interface Account {
  id: string;
  name: string;
  avatar: string;
  addedAt: string;
}

interface MultiLog {
  ts: string;
  msg: string;
}

export default function MultiAccount() {
  const { user } = useAuth();
  const [, navigate] = useLocation();
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [newToken, setNewToken] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [runningTaskId, setRunningTaskId] = useState<string | null>(null);
  const [selectedTool, setSelectedTool] = useState("post_like");
  const [targetUrl, setTargetUrl] = useState("");
  const [multiLogs, setMultiLogs] = useState<MultiLog[]>([]);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);

  async function fetchAccounts() {
    try {
      const res = await fetch(`${BASE}/api/multi/accounts`, {
        headers: { Authorization: `Bearer ${user!.token}` },
      });
      if (res.ok) {
        const data = await res.json();
        setAccounts(data.accounts ?? []);
      }
    } catch {}
  }

  useEffect(() => {
    fetchAccounts();
  }, []);

  useEffect(() => {
    if (!runningTaskId) return;
    const interval = setInterval(async () => {
      try {
        const res = await fetch(`${BASE}/api/fb/tasks`, {
          headers: { Authorization: `Bearer ${user!.token}` },
        });
        if (res.ok) {
          const data = await res.json();
          const allTasks: any[] = data.tasks ?? [];
          const tracked = allTasks.filter((t: any) => runningTaskId.split(",").includes(t.id));
          const anyRunning = tracked.some((t: any) => t.status === "running");
          if (!anyRunning && tracked.length > 0) {
            setRunningTaskId(null);
            clearInterval(interval);
            const doneCount = tracked.filter((t: any) => t.status === "done").length;
            addMultiLog(`✅ Semua task selesai: ${doneCount}/${tracked.length} berhasil`);
          }
          for (const task of tracked) {
            for (const log of task.logs ?? []) {
              addMultiLog(task.id, log);
            }
          }
        }
      } catch {}
    }, 2000);
    pollRef.current = interval;
    return () => clearInterval(interval);
  }, [runningTaskId]);

  const loggedRef = useRef<Set<string>>(new Set());
  function addMultiLog(taskIdOrMsg: string, msg?: string) {
    const actualMsg = msg ?? taskIdOrMsg;
    const key = msg ? `${taskIdOrMsg}:${msg}` : taskIdOrMsg;
    if (loggedRef.current.has(key)) return;
    loggedRef.current.add(key);
    const ts = new Date().toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit", second: "2-digit" });
    setMultiLogs((prev) => [...prev.slice(-99), { ts, msg: actualMsg }]);
  }

  async function addAccount() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`${BASE}/api/multi/accounts`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${user!.token}` },
        body: JSON.stringify({ token: newToken.trim() }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
      setNewToken("");
      fetchAccounts();
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }

  async function removeAccount(accountId: string) {
    await fetch(`${BASE}/api/multi/accounts/${accountId}`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${user!.token}` },
    });
    fetchAccounts();
  }

  async function runMultiTask() {
    setError(null);
    loggedRef.current.clear();
    setMultiLogs([]);
    try {
      const res = await fetch(`${BASE}/api/multi/run`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${user!.token}` },
        body: JSON.stringify({ tool: selectedTool, params: { url: targetUrl } }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
      const taskIds: string[] = data.taskIds ?? (data.taskId ? [data.taskId] : []);
      setRunningTaskId(taskIds.join(",") || null);
      addMultiLog(`▶ Task dimulai untuk ${accounts.length} akun (${taskIds.length} task)`);
    } catch (e: any) {
      setError(e.message);
    }
  }

  return (
    <div className="min-h-screen bg-[#050a15] text-white">
      <div className="scan-line" />
      <header className="border-b border-white/5 bg-black/20 backdrop-blur-sm sticky top-0 z-30">
        <div className="max-w-4xl mx-auto px-4 h-14 flex items-center gap-4">
          <button
            onClick={() => navigate("/dashboard")}
            className="text-gray-400 hover:text-white text-sm flex items-center gap-2 transition-colors"
          >
            ← Kembali
          </button>
          <span className="font-bold text-sm">Multi Akun</span>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 py-8 space-y-8">
        <div className="bg-white/5 border border-white/10 rounded-2xl p-6">
          <h2 className="text-sm font-semibold text-gray-400 uppercase tracking-wider mb-4">Tambah Akun</h2>
          <div className="flex gap-3">
            <input
              type="text"
              value={newToken}
              onChange={(e) => setNewToken(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && newToken.trim() && addAccount()}
              placeholder="EAABxxx... (Facebook Access Token)"
              className="flex-1 bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-white placeholder-gray-600 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition-all"
            />
            <button
              onClick={addAccount}
              disabled={loading || !newToken.trim()}
              className="bg-blue-600 hover:bg-blue-500 disabled:opacity-40 text-white px-5 py-2.5 rounded-xl font-semibold text-sm transition-colors whitespace-nowrap"
            >
              {loading ? "…" : "+ Tambah"}
            </button>
          </div>
          {error && <p className="text-red-400 text-sm mt-3">{error}</p>}
        </div>

        <div>
          <h2 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-3">
            Akun Terdaftar ({accounts.length})
          </h2>
          {accounts.length === 0 ? (
            <div className="text-gray-600 text-sm text-center py-10 border border-white/5 rounded-2xl">
              Belum ada akun tambahan
            </div>
          ) : (
            <div className="space-y-2">
              {accounts.map((acc) => (
                <div key={acc.id} className="bg-white/5 border border-white/8 rounded-xl px-4 py-3 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <img src={acc.avatar || "https://i.pravatar.cc/36"} className="w-8 h-8 rounded-full" alt="" />
                    <div>
                      <div className="text-sm font-semibold">{acc.name}</div>
                      <div className="text-xs text-gray-600">ID: {acc.id}</div>
                    </div>
                  </div>
                  <button
                    onClick={() => removeAccount(acc.id)}
                    className="text-xs text-red-400 hover:text-red-300 bg-red-500/10 hover:bg-red-500/20 px-3 py-1.5 rounded-lg transition-colors"
                  >
                    Hapus
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {accounts.length > 0 && (
          <div className="bg-white/5 border border-white/10 rounded-2xl p-6">
            <h2 className="text-sm font-semibold text-gray-400 uppercase tracking-wider mb-4">
              Jalankan untuk Semua Akun
            </h2>
            <div className="grid grid-cols-2 gap-3 mb-4">
              <select
                value={selectedTool}
                onChange={(e) => setSelectedTool(e.target.value)}
                className="bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-white text-sm focus:outline-none"
              >
                <option value="post_like">Auto Like</option>
                <option value="post_comment">Auto Comment</option>
                <option value="post_share">Auto Share</option>
                <option value="friend_add">Add Friend</option>
                <option value="group_post">Post ke Grup</option>
                <option value="page_like">Like Page</option>
              </select>
              <input
                type="text"
                value={targetUrl}
                onChange={(e) => setTargetUrl(e.target.value)}
                placeholder="URL target (opsional)"
                className="bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-white placeholder-gray-600 text-sm focus:outline-none"
              />
            </div>
            <button
              onClick={runMultiTask}
              disabled={!!runningTaskId}
              className="w-full bg-blue-600 hover:bg-blue-500 disabled:opacity-40 text-white py-3 rounded-xl font-semibold text-sm transition-colors"
            >
              {runningTaskId ? "Menjalankan…" : `▶ Jalankan untuk ${accounts.length} Akun`}
            </button>

            {multiLogs.length > 0 && (
              <div className="mt-4 bg-black/30 rounded-xl p-3 font-mono text-xs max-h-40 overflow-y-auto space-y-0.5">
                {multiLogs.map((l, i) => (
                  <div key={i} className={`${l.msg.includes("✅") || l.msg.includes("berhasil") ? "text-green-400" : l.msg.includes("❌") || l.msg.includes("Gagal") ? "text-red-400" : "text-gray-400"}`}>
                    <span className="text-gray-600">[{l.ts}]</span> {l.msg}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
