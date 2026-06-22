import { useState, useEffect, useRef } from "react";
import { useLocation } from "wouter";
import { useAuth } from "@/hooks/useAuth";

const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");

const TOOLS = [
  { id: "post_like", label: "Auto Like Post" },
  { id: "post_comment", label: "Auto Comment" },
  { id: "post_share", label: "Auto Share" },
  { id: "friend_add", label: "Add Friend" },
  { id: "group_post", label: "Post ke Grup" },
  { id: "page_like", label: "Like Page" },
];

interface Account { id: string; name: string; avatar: string; userId: string; }
interface MultiLog { ts: string; msg: string; }

export default function MultiAccount() {
  const { user } = useAuth();
  const [, navigate] = useLocation();
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [newToken, setNewToken] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [runningTaskId, setRunningTaskId] = useState<string | null>(null);
  const [selectedTool, setSelectedTool] = useState("post_like");
  const [paramValues, setParamValues] = useState<Record<string, string>>({});
  const [multiLogs, setMultiLogs] = useState<MultiLog[]>([]);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const loggedRef = useRef<Set<string>>(new Set());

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

  useEffect(() => { fetchAccounts(); }, []);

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
          const ids = runningTaskId.split(",");
          const tracked = allTasks.filter((t) => ids.includes(t.id));
          const anyRunning = tracked.some((t) => t.status === "running");
          if (!anyRunning && tracked.length > 0) {
            setRunningTaskId(null);
            clearInterval(interval);
            const doneCount = tracked.filter((t) => t.status === "done").length;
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

  function buildParams(): Record<string, any> {
    const p: Record<string, any> = {};
    const v = paramValues;
    if (["post_like", "post_comment", "post_share"].includes(selectedTool)) {
      if (v.url?.trim()) p.url = v.url.trim();
      if (v.count?.trim()) p.count = Number(v.count);
      if (selectedTool === "post_comment" && v.text?.trim()) p.text = v.text.trim();
    } else if (selectedTool === "friend_add") {
      if (v.profileIds?.trim()) p.profileIds = v.profileIds.trim();
      if (v.count?.trim()) p.count = Number(v.count);
    } else if (selectedTool === "group_post") {
      if (v.groupIds?.trim()) p.groupIds = v.groupIds.trim();
      if (v.text?.trim()) p.text = v.text.trim();
    } else if (selectedTool === "page_like") {
      if (v.pageIds?.trim()) p.pageIds = v.pageIds.trim();
    }
    return p;
  }

  async function runMultiTask() {
    setError(null);
    loggedRef.current.clear();
    setMultiLogs([]);
    try {
      const res = await fetch(`${BASE}/api/multi/run`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${user!.token}` },
        body: JSON.stringify({ tool: selectedTool, params: buildParams() }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
      const taskIds: string[] = data.taskIds ?? [];
      setRunningTaskId(taskIds.join(","));
      addMultiLog(`▶ ${taskIds.length} task dimulai untuk ${accounts.length} akun`);
    } catch (e: any) {
      setError(e.message);
    }
  }

  const PARAM_FIELDS: Record<string, { field: string; label: string; placeholder: string; type?: string }[]> = {
    post_like: [
      { field: "url", label: "URL Post (opsional)", placeholder: "https://www.facebook.com/..." },
      { field: "count", label: "Jumlah Like", placeholder: "10", type: "number" },
    ],
    post_comment: [
      { field: "url", label: "URL Post", placeholder: "https://www.facebook.com/..." },
      { field: "text", label: "Teks Komentar", placeholder: "Bagus sekali! 👍" },
      { field: "count", label: "Jumlah", placeholder: "5", type: "number" },
    ],
    post_share: [
      { field: "url", label: "URL Post", placeholder: "https://www.facebook.com/..." },
      { field: "count", label: "Jumlah Share", placeholder: "3", type: "number" },
    ],
    friend_add: [
      { field: "profileIds", label: "ID Profil (pisahkan enter)", placeholder: "100012345678\n987654321" },
      { field: "count", label: "Batas Maks", placeholder: "10", type: "number" },
    ],
    group_post: [
      { field: "groupIds", label: "ID Grup (pisahkan enter)", placeholder: "123456789\n987654321" },
      { field: "text", label: "Isi Post", placeholder: "Halo semua! 👋" },
    ],
    page_like: [
      { field: "pageIds", label: "ID Page (pisahkan enter)", placeholder: "123456789\n987654321" },
    ],
  };
  const currentFields = PARAM_FIELDS[selectedTool] ?? [];

  return (
    <div className="min-h-screen bg-[#050a15] text-white">
      <header className="border-b border-white/5 bg-black/20 backdrop-blur-sm sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 h-14 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button onClick={() => navigate("/dashboard")} className="text-gray-400 hover:text-white text-sm flex items-center gap-1.5 transition-colors">
              ← Dashboard
            </button>
            <span className="text-gray-700">/</span>
            <span className="text-sm font-semibold">Multi Akun</span>
          </div>
          <div className="flex items-center gap-2">
            <img src={user?.avatar || "https://i.pravatar.cc/32"} className="w-7 h-7 rounded-full" alt="" />
            <span className="text-sm text-gray-400 hidden sm:block">{user?.name}</span>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-8 grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Akun */}
        <div className="space-y-5">
          <h2 className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Daftar Akun ({accounts.length})</h2>
          <div className="space-y-2">
            {accounts.length === 0 ? (
              <div className="bg-white/3 border border-white/5 rounded-xl p-6 text-center text-gray-600 text-sm">Belum ada akun tambahan</div>
            ) : accounts.map((acc) => (
              <div key={acc.id} className="bg-white/5 border border-white/8 rounded-xl p-3 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <img src={acc.avatar || "https://i.pravatar.cc/32"} className="w-8 h-8 rounded-full" alt="" />
                  <div>
                    <div className="text-sm font-semibold">{acc.name}</div>
                    <div className="text-xs text-gray-600">{acc.userId}</div>
                  </div>
                </div>
                <button onClick={() => removeAccount(acc.id)} className="text-xs text-red-400 hover:text-red-300 bg-red-500/10 hover:bg-red-500/20 px-3 py-1.5 rounded-lg transition-colors">Hapus</button>
              </div>
            ))}
          </div>

          <div className="bg-white/3 border border-white/8 rounded-xl p-4">
            <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Tambah Akun (Access Token)</label>
            <textarea value={newToken} onChange={(e) => setNewToken(e.target.value)} placeholder="EAABxxx..." rows={2}
              className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2.5 text-white placeholder-gray-600 text-xs font-mono resize-none focus:outline-none focus:ring-2 focus:ring-blue-500/50 mb-3" />
            {error && <p className="text-red-400 text-xs mb-3">{error}</p>}
            <button onClick={addAccount} disabled={loading || !newToken.trim()}
              className="w-full bg-blue-600 hover:bg-blue-500 disabled:opacity-40 text-white py-2 rounded-xl text-sm font-semibold transition-colors">
              {loading ? "Memproses…" : "+ Tambah Akun"}
            </button>
          </div>
        </div>

        {/* Run Tool */}
        <div className="space-y-5">
          <h2 className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Jalankan Tool</h2>
          <div className="bg-white/3 border border-white/8 rounded-xl p-4 space-y-4">
            <div>
              <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Pilih Tool</label>
              <select value={selectedTool} onChange={(e) => { setSelectedTool(e.target.value); setParamValues({}); }}
                className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/50 appearance-none">
                {TOOLS.map((t) => <option key={t.id} value={t.id} className="bg-gray-900">{t.label}</option>)}
              </select>
            </div>
            {currentFields.map((f) => (
              <div key={f.field}>
                <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-1.5">{f.label}</label>
                <input type={f.type ?? "text"} value={paramValues[f.field] ?? ""} onChange={(e) => setParamValues((prev) => ({ ...prev, [f.field]: e.target.value }))}
                  placeholder={f.placeholder} className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-white placeholder-gray-600 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/50" />
              </div>
            ))}
            <button onClick={runMultiTask} disabled={!!runningTaskId || accounts.length === 0}
              className="w-full bg-blue-600 hover:bg-blue-500 disabled:opacity-40 disabled:cursor-not-allowed text-white py-3 rounded-xl font-semibold text-sm transition-colors">
              {runningTaskId ? "⏳ Sedang Berjalan…" : `▶ Jalankan ke ${accounts.length} Akun`}
            </button>
            {accounts.length === 0 && <p className="text-xs text-gray-600 text-center">Tambah akun dulu</p>}
          </div>

          {multiLogs.length > 0 && (
            <div>
              <h2 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-3">Log</h2>
              <div className="bg-white/3 border border-white/8 rounded-xl p-3 font-mono text-xs space-y-1 max-h-48 overflow-y-auto">
                {multiLogs.map((l, i) => (
                  <div key={i} className="text-gray-400"><span className="text-gray-600">[{l.ts}]</span> {l.msg}</div>
                ))}
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
