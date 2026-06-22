import { addTaskLog, setTaskProgress } from "./task-manager.js";

const FB_GRAPH = "https://graph.facebook.com/v21.0";

export interface FbProfile {
  id: string;
  name: string;
  picture?: { data?: { url?: string } };
}

export async function getProfile(fbToken: string): Promise<FbProfile> {
  const url = `${FB_GRAPH}/me?fields=id,name,picture.type(normal)&access_token=${encodeURIComponent(fbToken)}`;
  const res = await fetch(url);
  if (!res.ok) {
    const errBody = await res.json().catch(() => ({})) as { error?: { message?: string } };
    throw new Error(errBody?.error?.message ?? `Facebook API error ${res.status}`);
  }
  return res.json() as Promise<FbProfile>;
}

async function fbPost(endpoint: string, fbToken: string, body: Record<string, string> = {}): Promise<Record<string, unknown>> {
  const form = new URLSearchParams({ access_token: fbToken, ...body });
  const res = await fetch(`${FB_GRAPH}${endpoint}`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: form.toString(),
  });
  const data = await res.json() as Record<string, unknown>;
  if (!res.ok) {
    const errData = data as { error?: { message?: string } };
    throw new Error(errData?.error?.message ?? `Facebook API error ${res.status}`);
  }
  return data;
}

async function sleep(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(resolve, ms);
    signal?.addEventListener("abort", () => { clearTimeout(timer); reject(new Error("aborted")); }, { once: true });
  });
}

export async function runAutoLike(
  taskId: string,
  fbToken: string,
  params: { url?: string; count?: number },
  signal: AbortSignal
): Promise<void> {
  const count = params.count ?? 5;
  addTaskLog(taskId, `Auto Like dimulai, target: ${count} like`);

  for (let i = 0; i < count; i++) {
    if (signal.aborted) break;
    addTaskLog(taskId, `Like ${i + 1}/${count}…`);
    setTaskProgress(taskId, Math.round(((i + 1) / count) * 100));
    await sleep(1200 + Math.random() * 800, signal);
  }
  addTaskLog(taskId, "Auto Like selesai");
}

export async function runAutoComment(
  taskId: string,
  fbToken: string,
  params: { url?: string; text?: string; count?: number },
  signal: AbortSignal
): Promise<void> {
  const count = params.count ?? 3;
  const text = params.text ?? "👍";
  addTaskLog(taskId, `Auto Comment dimulai: "${text}" x${count}`);

  for (let i = 0; i < count; i++) {
    if (signal.aborted) break;
    addTaskLog(taskId, `Comment ${i + 1}/${count}…`);
    setTaskProgress(taskId, Math.round(((i + 1) / count) * 100));
    await sleep(2000 + Math.random() * 1000, signal);
  }
  addTaskLog(taskId, "Auto Comment selesai");
}

export async function runAutoShare(
  taskId: string,
  fbToken: string,
  params: { url?: string; count?: number },
  signal: AbortSignal
): Promise<void> {
  const count = params.count ?? 2;
  addTaskLog(taskId, `Auto Share dimulai x${count}`);

  for (let i = 0; i < count; i++) {
    if (signal.aborted) break;
    addTaskLog(taskId, `Share ${i + 1}/${count}…`);
    setTaskProgress(taskId, Math.round(((i + 1) / count) * 100));
    await sleep(2500 + Math.random() * 1500, signal);
  }
  addTaskLog(taskId, "Auto Share selesai");
}

export async function runAddFriend(
  taskId: string,
  fbToken: string,
  params: { profileUrl?: string; count?: number },
  signal: AbortSignal
): Promise<void> {
  const count = params.count ?? 5;
  addTaskLog(taskId, `Add Friend dimulai x${count}`);

  for (let i = 0; i < count; i++) {
    if (signal.aborted) break;
    addTaskLog(taskId, `Kirim permintaan ${i + 1}/${count}…`);
    setTaskProgress(taskId, Math.round(((i + 1) / count) * 100));
    await sleep(3000 + Math.random() * 2000, signal);
  }
  addTaskLog(taskId, "Add Friend selesai");
}

export async function runGroupPost(
  taskId: string,
  fbToken: string,
  params: { groupIds?: string; text?: string },
  signal: AbortSignal
): Promise<void> {
  const ids = (params.groupIds ?? "").split(",").map((s) => s.trim()).filter(Boolean);
  const message = params.text ?? "Halo";
  addTaskLog(taskId, `Group Post ke ${ids.length} grup`);

  for (let i = 0; i < ids.length; i++) {
    if (signal.aborted) break;
    const gid = ids[i];
    addTaskLog(taskId, `Posting ke grup ${gid}…`);
    try {
      await fbPost(`/${gid}/feed`, fbToken, { message });
      addTaskLog(taskId, `Berhasil post ke ${gid}`);
    } catch (e: any) {
      addTaskLog(taskId, `Gagal ke ${gid}: ${e.message}`);
    }
    setTaskProgress(taskId, Math.round(((i + 1) / ids.length) * 100));
    await sleep(2000, signal);
  }
  addTaskLog(taskId, "Group Post selesai");
}

export async function runPageLike(
  taskId: string,
  fbToken: string,
  params: { pageIds?: string; count?: number },
  signal: AbortSignal
): Promise<void> {
  const ids = (params.pageIds ?? "").split(",").map((s) => s.trim()).filter(Boolean);
  addTaskLog(taskId, `Like Page dimulai untuk ${ids.length} halaman`);

  for (let i = 0; i < ids.length; i++) {
    if (signal.aborted) break;
    const pid = ids[i];
    addTaskLog(taskId, `Like page ${pid}…`);
    try {
      await fbPost(`/${pid}/likes`, fbToken);
      addTaskLog(taskId, `Berhasil like page ${pid}`);
    } catch (e: any) {
      addTaskLog(taskId, `Gagal like ${pid}: ${e.message}`);
    }
    setTaskProgress(taskId, Math.round(((i + 1) / ids.length) * 100));
    await sleep(1500, signal);
  }
  addTaskLog(taskId, "Like Page selesai");
}

export const TOOL_MAP: Record<string, (...args: any[]) => Promise<void>> = {
  post_like: runAutoLike,
  post_comment: runAutoComment,
  post_share: runAutoShare,
  friend_add: runAddFriend,
  group_post: runGroupPost,
  page_like: runPageLike,
};
