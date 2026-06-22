import { useState } from "react";
import { useLocation } from "wouter";

const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");

function getBookmarkletHref() {
  const origin = window.location.origin;
  const scriptUrl = `${origin}/api/bookmarklet/script.js`;
  const loaderCode = `(function(){var e=document.getElementById('fbahp-root');if(e){e.style.display=e.style.display==='none'?'':'none';return;}var s=document.createElement('script');s.src='${scriptUrl}?t='+Date.now();document.body.appendChild(s);})()`;
  return `javascript:${loaderCode}`;
}

export default function BookmarkletPage() {
  const [, navigate] = useLocation();
  const [copied, setCopied] = useState(false);

  async function copyCode() {
    try {
      await navigator.clipboard.writeText(getBookmarkletHref());
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {}
  }

  return (
    <div className="min-h-screen bg-[#050a15] text-white">
      <div className="scan-line" />
      <header className="border-b border-white/5 bg-black/20 backdrop-blur-sm sticky top-0 z-30">
        <div className="max-w-3xl mx-auto px-4 h-14 flex items-center gap-4">
          <button
            onClick={() => navigate("/login")}
            className="text-gray-400 hover:text-white text-sm flex items-center gap-2 transition-colors"
          >
            ← Kembali
          </button>
          <span className="font-bold text-sm">Pasang Bookmarklet</span>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 py-10 space-y-8">
        <div className="text-center">
          <div className="w-14 h-14 rounded-2xl bg-blue-600 flex items-center justify-center mx-auto mb-4">
            <svg className="w-8 h-8 text-white" fill="currentColor" viewBox="0 0 24 24">
              <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
            </svg>
          </div>
          <h1 className="text-2xl font-bold mb-2">FB Auto Helper Pro</h1>
          <p className="text-gray-500 text-sm">Pasang bookmarklet untuk mulai otomasi di Facebook</p>
        </div>

        <div className="bg-white/5 border border-white/10 rounded-2xl p-6 space-y-4">
          <h2 className="text-sm font-semibold text-gray-300 uppercase tracking-wider">
            Cara Pasang (Drag & Drop)
          </h2>
          <ol className="text-sm text-gray-400 space-y-2 list-decimal list-inside">
            <li>Aktifkan Bookmarks Bar di browser kamu (<kbd className="bg-white/10 px-1.5 py-0.5 rounded text-xs">Ctrl+Shift+B</kbd>)</li>
            <li>Seret tombol di bawah ini ke Bookmarks Bar</li>
            <li>Pergi ke halaman Facebook, klik bookmarklet untuk mulai</li>
          </ol>

          <div className="flex justify-center pt-2">
            <a
              href={getBookmarkletHref()}
              draggable
              onClick={(e) => e.preventDefault()}
              className="inline-flex items-center gap-2 bg-blue-600 hover:bg-blue-500 text-white px-6 py-3 rounded-xl font-semibold text-sm transition-colors select-none cursor-grab active:cursor-grabbing"
            >
              <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
                <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
              </svg>
              🤖 FB Auto Helper Pro
            </a>
          </div>
          <p className="text-xs text-center text-gray-600">Seret tombol ini ke bookmarks bar browser kamu</p>
        </div>

        <div className="bg-white/5 border border-white/10 rounded-2xl p-6 space-y-4">
          <h2 className="text-sm font-semibold text-gray-300 uppercase tracking-wider">
            Cara Pasang Manual (Firefox/Mobile)
          </h2>
          <ol className="text-sm text-gray-400 space-y-2 list-decimal list-inside">
            <li>Klik tombol <strong className="text-white">Salin Kode</strong> di bawah</li>
            <li>Buka browser, buat bookmark baru</li>
            <li>Di kolom URL/Address, paste kode yang disalin</li>
            <li>Simpan dengan nama "FB Auto Helper Pro"</li>
          </ol>
          <button
            onClick={copyCode}
            className={`w-full py-2.5 rounded-xl font-semibold text-sm transition-colors ${copied ? "bg-green-600 text-white" : "bg-white/10 hover:bg-white/15 text-gray-300"}`}
          >
            {copied ? "✅ Kode disalin!" : "📋 Salin Kode Bookmarklet"}
          </button>
        </div>

        <div className="bg-amber-500/10 border border-amber-500/20 rounded-2xl p-4">
          <h3 className="text-amber-400 font-semibold text-sm mb-2">⚠️ Penting</h3>
          <ul className="text-amber-200/70 text-xs space-y-1">
            <li>• Bookmarklet hanya bekerja saat kamu berada di halaman facebook.com</li>
            <li>• Aktifkan izin popup untuk facebook.com agar fitur Auto Add Friend bisa bekerja</li>
            <li>• Jangan gunakan delay terlalu cepat — risiko pembatasan akun oleh Facebook</li>
            <li>• Penggunaan tool ini adalah tanggung jawab pengguna sepenuhnya</li>
          </ul>
        </div>
      </main>
    </div>
  );
}
