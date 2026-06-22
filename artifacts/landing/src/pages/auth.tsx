import { useState } from "react";
import { useLocation } from "wouter";
import { useAuth } from "@/hooks/useAuth";

const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");

export default function Auth() {
  const [tab, setTab] = useState<"cookie" | "token">("cookie");
  const [fbToken, setFbToken] = useState("");
  const [cookies, setCookies] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showGuide, setShowGuide] = useState(false);
  const { login } = useAuth();
  const [, navigate] = useLocation();

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      let res: Response;
      if (tab === "cookie") {
        res = await fetch(`${BASE}/api/auth/login-cookie`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ cookies: cookies.trim() }),
        });
      } else {
        res = await fetch(`${BASE}/api/auth/login`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ token: fbToken.trim() }),
        });
      }
      if (!res.ok) {
        const data = await res.json().catch(() => ({})) as { error?: string };
        throw new Error(data.error || `HTTP ${res.status}`);
      }
      const data = await res.json() as { token: string; userId: string; name: string; avatar: string };
      login({ token: data.token, userId: data.userId, name: data.name, avatar: data.avatar });
      navigate("/dashboard");
    } catch (err: any) {
      setError(err.message ?? "Login gagal");
    } finally {
      setLoading(false);
    }
  }

  const canSubmit = tab === "cookie" ? cookies.trim().length > 10 : fbToken.trim().length > 10;

  return (
    <div className="min-h-screen bg-[#050a15] flex items-center justify-center px-4">
      <div className="w-full max-w-sm">
        <div className="mb-8 text-center">
          <div className="inline-flex items-center gap-2.5 mb-4">
            <div className="w-10 h-10 rounded-xl bg-blue-600 flex items-center justify-center shadow-lg shadow-blue-600/30">
              <svg className="w-6 h-6 text-white" fill="currentColor" viewBox="0 0 24 24">
                <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/>
              </svg>
            </div>
            <span className="text-white font-bold text-xl tracking-tight">FB Auto Helper Pro</span>
          </div>
          <h1 className="text-2xl font-bold text-white">Selamat Datang</h1>
          <p className="text-gray-500 mt-1 text-sm">Pilih metode login untuk melanjutkan</p>
        </div>

        <div className="bg-white/5 border border-white/10 rounded-2xl p-5">
          {/* Tab switcher */}
          <div className="flex gap-1 bg-white/5 rounded-xl p-1 mb-5">
            <button
              type="button"
              onClick={() => { setTab("cookie"); setError(null); }}
              className={`flex-1 py-2.5 rounded-lg text-sm font-semibold transition-all ${tab === "cookie" ? "bg-blue-600 text-white shadow" : "text-gray-400 hover:text-white"}`}
            >
              🍪 Cookie Browser
            </button>
            <button
              type="button"
              onClick={() => { setTab("token"); setError(null); }}
              className={`flex-1 py-2.5 rounded-lg text-sm font-semibold transition-all ${tab === "token" ? "bg-blue-600 text-white shadow" : "text-gray-400 hover:text-white"}`}
            >
              🔑 Access Token
            </button>
          </div>

          <form onSubmit={handleSubmit}>
            {tab === "cookie" ? (
              <div className="mb-4">
                <div className="flex items-center justify-between mb-2">
                  <label className="text-xs font-semibold text-gray-400 uppercase tracking-wider">
                    Cookie Facebook
                  </label>
                  <button
                    type="button"
                    onClick={() => setShowGuide(!showGuide)}
                    className="text-xs text-blue-400 hover:text-blue-300 transition-colors"
                  >
                    {showGuide ? "Sembunyikan" : "Cara dapat cookie?"}
                  </button>
                </div>

                {showGuide && (
                  <div className="mb-3 bg-blue-500/10 border border-blue-500/20 rounded-xl p-3 text-xs text-gray-400 space-y-1.5">
                    <p className="text-blue-400 font-semibold mb-2">Cara ambil cookie Facebook:</p>
                    <p>1. Buka <span className="text-white font-medium">facebook.com</span> di browser dan login</p>
                    <p>2. Tekan <span className="text-white font-medium">F12</span> → tab <span className="text-white font-medium">Application</span></p>
                    <p>3. Klik <span className="text-white font-medium">Cookies → facebook.com</span></p>
                    <p>4. Copy semua baris cookie, paste di sini</p>
                    <p className="text-yellow-400 mt-2">⚠️ Atau gunakan bookmarklet kami untuk lebih mudah</p>
                  </div>
                )}

                <textarea
                  value={cookies}
                  onChange={(e) => setCookies(e.target.value)}
                  placeholder="datr=xxx; sb=xxx; c_user=xxx; xs=xxx; fr=xxx..."
                  rows={4}
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white placeholder-gray-600 text-xs font-mono resize-none focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500/50 transition-all"
                  required
                />
              </div>
            ) : (
              <div className="mb-4">
                <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">
                  Facebook Access Token
                </label>
                <textarea
                  value={fbToken}
                  onChange={(e) => setFbToken(e.target.value)}
                  placeholder="EAABxxx..."
                  rows={3}
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white placeholder-gray-600 text-sm font-mono resize-none focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500/50 transition-all"
                  required
                />
              </div>
            )}

            {error && (
              <div className="mb-4 p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-sm">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading || !canSubmit}
              className="w-full bg-blue-600 hover:bg-blue-500 disabled:opacity-40 disabled:cursor-not-allowed text-white py-3 rounded-xl font-semibold transition-colors text-sm"
            >
              {loading ? (
                <span className="flex items-center justify-center gap-2">
                  <svg className="animate-spin w-4 h-4" viewBox="0 0 24 24" fill="none">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z"/>
                  </svg>
                  Memverifikasi…
                </span>
              ) : "Masuk"}
            </button>

            <p className="text-center text-gray-600 text-xs mt-4">
              Belum punya cookie?{" "}
              <a
                href={`${BASE}/bookmarklet`}
                className="text-blue-500 hover:text-blue-400 transition-colors"
              >
                Dapatkan Bookmarklet
              </a>
            </p>
          </form>
        </div>
      </div>
    </div>
  );
}
