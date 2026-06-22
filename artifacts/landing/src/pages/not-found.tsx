import { useLocation } from "wouter";

export default function NotFound() {
  const [, navigate] = useLocation();
  return (
    <div className="min-h-screen bg-[#050a15] flex items-center justify-center text-white">
      <div className="text-center">
        <div className="text-6xl font-black text-white/10 mb-4">404</div>
        <h1 className="text-xl font-bold text-white mb-2">Halaman tidak ditemukan</h1>
        <p className="text-gray-500 mb-6">Halaman yang kamu cari tidak ada.</p>
        <button
          onClick={() => navigate("/dashboard")}
          className="bg-blue-600 hover:bg-blue-500 text-white px-6 py-2.5 rounded-xl transition-colors text-sm font-semibold"
        >
          Kembali ke Dashboard
        </button>
      </div>
    </div>
  );
}
