import { useState, useEffect } from "react";

interface ToolModalProps {
  toolId: string;
  toolLabel: string;
  onClose: () => void;
  onRun: (params: Record<string, any>) => void;
  loading: boolean;
}

const TOOL_PARAMS: Record<string, { field: string; label: string; placeholder: string; type?: string }[]> = {
  post_like: [
    { field: "url", label: "URL Post (opsional)", placeholder: "https://www.facebook.com/..." },
    { field: "count", label: "Jumlah Like", placeholder: "10", type: "number" },
  ],
  post_comment: [
    { field: "url", label: "URL Post", placeholder: "https://www.facebook.com/..." },
    { field: "text", label: "Teks Komentar", placeholder: "Bagus sekali!" },
    { field: "count", label: "Jumlah Komentar", placeholder: "5", type: "number" },
  ],
  post_share: [
    { field: "url", label: "URL Post", placeholder: "https://www.facebook.com/..." },
    { field: "count", label: "Jumlah Share", placeholder: "3", type: "number" },
  ],
  friend_add: [
    { field: "profileUrl", label: "URL Profil Target", placeholder: "https://www.facebook.com/profile/..." },
    { field: "count", label: "Jumlah", placeholder: "10", type: "number" },
  ],
  group_post: [
    { field: "groupIds", label: "ID Grup (pisahkan koma)", placeholder: "123456789,987654321" },
    { field: "text", label: "Isi Post", placeholder: "Halo semua!" },
  ],
  page_like: [
    { field: "pageIds", label: "ID Page (pisahkan koma)", placeholder: "123456789,987654321" },
    { field: "count", label: "Jumlah", placeholder: "5", type: "number" },
  ],
};

export default function ToolModal({ toolId, toolLabel, onClose, onRun, loading }: ToolModalProps) {
  const fields = TOOL_PARAMS[toolId] ?? [];
  const [values, setValues] = useState<Record<string, string>>({});

  useEffect(() => {
    const initial: Record<string, string> = {};
    fields.forEach((f) => { initial[f.field] = ""; });
    setValues(initial);
  }, [toolId]);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const params: Record<string, any> = {};
    fields.forEach((f) => {
      params[f.field] = f.type === "number" ? Number(values[f.field] || 0) : values[f.field];
    });
    onRun(params);
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-[#0a0f1e] border border-white/10 rounded-2xl w-full max-w-md p-6 shadow-2xl">
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-base font-bold text-white">{toolLabel}</h2>
          <button
            onClick={onClose}
            className="text-gray-500 hover:text-white transition-colors"
          >
            ✕
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {fields.map((f) => (
            <div key={f.field}>
              <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-1.5">
                {f.label}
              </label>
              <input
                type={f.type ?? "text"}
                value={values[f.field] ?? ""}
                onChange={(e) => setValues((prev) => ({ ...prev, [f.field]: e.target.value }))}
                placeholder={f.placeholder}
                className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-white placeholder-gray-600 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition-all"
              />
            </div>
          ))}

          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 bg-white/5 hover:bg-white/10 text-gray-400 py-2.5 rounded-xl text-sm font-semibold transition-colors"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={loading}
              className="flex-1 bg-blue-600 hover:bg-blue-500 disabled:opacity-40 text-white py-2.5 rounded-xl text-sm font-semibold transition-colors"
            >
              {loading ? "Memulai…" : "Jalankan"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
