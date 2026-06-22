import { useState, useEffect } from "react";

interface FieldDef {
  field: string;
  label: string;
  placeholder: string;
  type?: string;
  required?: boolean;
  hint?: string;
}

const TOOL_PARAMS: Record<string, FieldDef[]> = {
  post_like: [
    {
      field: "url",
      label: "URL Post (kosongkan = like beranda otomatis)",
      placeholder: "https://www.facebook.com/... atau biarkan kosong",
      hint: "Kosongkan untuk auto-like post acak di beranda kamu",
    },
    { field: "count", label: "Jumlah Like", placeholder: "10", type: "number" },
  ],
  post_comment: [
    { field: "url", label: "URL Post", placeholder: "https://www.facebook.com/...", required: true },
    { field: "text", label: "Teks Komentar", placeholder: "Bagus sekali! 👍" },
    { field: "count", label: "Jumlah Komentar", placeholder: "5", type: "number" },
  ],
  post_share: [
    { field: "url", label: "URL Post", placeholder: "https://www.facebook.com/...", required: true },
    { field: "count", label: "Jumlah Share", placeholder: "3", type: "number" },
  ],
  friend_add: [
    {
      field: "profileIds",
      label: "ID Profil Target (numeric ID, pisahkan koma atau enter)",
      placeholder: "100012345678\n987654321012\n123456789000",
      type: "textarea",
      hint: "Cara cari ID: buka profil FB target → klik kanan gambar profil → lihat URL (angka panjang di URL = User ID)",
    },
    {
      field: "count",
      label: "Batas Maksimum (opsional)",
      placeholder: "10",
      type: "number",
      hint: "Kosongkan = proses semua ID di atas",
    },
  ],
  group_post: [
    {
      field: "groupIds",
      label: "ID Grup (pisahkan koma atau enter)",
      placeholder: "123456789\n987654321",
      type: "textarea",
      hint: "ID Grup ada di URL facebook.com/groups/ID_GRUP_DISINI",
    },
    {
      field: "text",
      label: "Isi Post",
      placeholder: "Halo semua! 👋",
      type: "textarea",
    },
  ],
  page_like: [
    {
      field: "pageIds",
      label: "ID Page (pisahkan koma atau enter)",
      placeholder: "123456789\n987654321",
      type: "textarea",
      hint: "ID Page ada di URL facebook.com/PAGE_NAME atau dari about page",
    },
  ],
};

const TOOL_DESCRIPTIONS: Record<string, string> = {
  post_like: "Like post otomatis. Kosongkan URL untuk mode beranda — sistem akan like post acak di feed kamu dengan jeda random.",
  post_comment: "Komentar otomatis pada sebuah post dengan teks yang kamu tentukan.",
  post_share: "Share post ke timeline kamu.",
  friend_add: "Kirim permintaan pertemanan massal. Gunakan login Cookie Browser untuk hasil terbaik.",
  group_post: "Posting ke beberapa grup Facebook sekaligus dengan konten yang sama.",
  page_like: "Like beberapa Facebook Page sekaligus.",
};

interface ToolModalProps {
  toolId: string;
  toolLabel: string;
  onClose: () => void;
  onRun: (params: Record<string, any>) => void;
  loading: boolean;
}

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
      const val = values[f.field] ?? "";
      params[f.field] = f.type === "number"
        ? val.trim() === "" ? undefined : Number(val)
        : val;
    });
    onRun(params);
  }

  const desc = TOOL_DESCRIPTIONS[toolId];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-[#080d1a] border border-white/10 rounded-2xl w-full max-w-md p-6 shadow-2xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-2">
          <h2 className="text-base font-bold text-white">{toolLabel}</h2>
          <button onClick={onClose} className="text-gray-500 hover:text-white transition-colors w-7 h-7 flex items-center justify-center rounded-lg hover:bg-white/10">
            ✕
          </button>
        </div>

        {desc && (
          <p className="text-xs text-gray-500 mb-5 leading-relaxed">{desc}</p>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {fields.map((f) => (
            <div key={f.field}>
              <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-1.5">
                {f.label}{f.required && <span className="text-red-400 ml-1">*</span>}
              </label>
              {f.type === "textarea" ? (
                <textarea
                  value={values[f.field] ?? ""}
                  onChange={(e) => setValues((prev) => ({ ...prev, [f.field]: e.target.value }))}
                  placeholder={f.placeholder}
                  rows={3}
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-white placeholder-gray-600 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition-all font-mono"
                />
              ) : (
                <input
                  type={f.type ?? "text"}
                  value={values[f.field] ?? ""}
                  onChange={(e) => setValues((prev) => ({ ...prev, [f.field]: e.target.value }))}
                  placeholder={f.placeholder}
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-white placeholder-gray-600 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition-all"
                />
              )}
              {f.hint && (
                <p className="text-xs text-gray-600 mt-1.5 leading-relaxed">{f.hint}</p>
              )}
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
              {loading ? "Memulai…" : "▶ Jalankan"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
