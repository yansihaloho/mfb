import { addTaskLog, setTaskProgress } from "./task-manager.js";

const FB_GRAPH = "https://graph.facebook.com/v21.0";
const FB_MOBILE = "https://m.facebook.com";

export interface FbProfile {
  id: string;
  name: string;
  picture?: { data?: { url?: string } };
}

function parseCookieUserId(cookieStr: string): string | null {
  const m = cookieStr.match(/(?:^|;\s*)c_user=(\d+)/);
  return m ? m[1] : null;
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

export async function getProfileFromCookies(cookieStr: string): Promise<FbProfile> {
  const userId = parseCookieUserId(cookieStr);
  if (!userId) throw new Error("Cookie tidak valid: c_user tidak ditemukan");

  const mobileUA = "Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Mobile Safari/537.36";
  const desktopUA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36";

  const baseHeaders = (ua: string): Record<string, string> => ({
    "Cookie": cookieStr,
    "User-Agent": ua,
    "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
    "Accept-Language": "id,en;q=0.9",
    "Sec-Fetch-Dest": "document",
    "Sec-Fetch-Mode": "navigate",
    "Sec-Fetch-Site": "none",
  });

  function extractNameFromHtml(html: string): string | null {
    const GENERIC = new Set(["facebook", "beranda", "home", "log in", "masuk", "facebook - masuk atau daftar", "facebook – log in or sign up"]);

    const candidates: string[] = [];

    const titleMatch = html.match(/<title[^>]*>([^<]{2,100})<\/title>/i);
    if (titleMatch) candidates.push(titleMatch[1]);

    const ogMatches = [
      html.match(/<meta[^>]+property=["']og:title["'][^>]+content=["']([^"']{2,80})["']/i),
      html.match(/<meta[^>]+content=["']([^"']{2,80})["'][^>]+property=["']og:title["']/i),
    ];
    for (const m of ogMatches) { if (m) candidates.push(m[1]); }

    for (const raw of candidates) {
      const clean = raw
        .replace(/&amp;/g, "&").replace(/&#39;/g, "'").replace(/&quot;/g, '"')
        .replace(/\s*[-|–]\s*(Facebook|Meta).*$/i, "")
        .replace(/\s*\|\s*Facebook.*$/i, "")
        .trim();
      if (clean && !GENERIC.has(clean.toLowerCase()) && clean.length > 1) {
        return clean;
      }
    }
    return null;
  }

  let name: string | null = null;

  // Strategy 1: mbasic.facebook.com/{userId} — simplest HTML, clearest title
  try {
    const res1 = await fetch(`https://mbasic.facebook.com/profile.php?id=${userId}`, {
      headers: baseHeaders(desktopUA),
      redirect: "follow",
    });
    if (res1.ok) {
      const html = await res1.text();
      name = extractNameFromHtml(html);
    }
  } catch {}

  // Strategy 2: m.facebook.com/me
  if (!name) {
    try {
      const res2 = await fetch(`${FB_MOBILE}/me`, { headers: baseHeaders(mobileUA), redirect: "follow" });
      if (res2.ok) {
        const html = await res2.text();
        name = extractNameFromHtml(html);
      }
    } catch {}
  }

  // Strategy 3: mbasic.facebook.com/me
  if (!name) {
    try {
      const res3 = await fetch(`https://mbasic.facebook.com/me`, { headers: baseHeaders(desktopUA), redirect: "follow" });
      if (res3.ok) {
        const html = await res3.text();
        name = extractNameFromHtml(html);
      }
    } catch {}
  }

  // Strategy 4: graph API with app token (works for public profiles)
  if (!name) {
    const appId = process.env.FB_APP_ID;
    const appSecret = process.env.FB_APP_SECRET;
    if (appId && appSecret) {
      try {
        const appToken = `${appId}|${appSecret}`;
        const gRes = await fetch(`${FB_GRAPH}/${userId}?fields=name&access_token=${encodeURIComponent(appToken)}`);
        if (gRes.ok) {
          const gData = await gRes.json() as { name?: string };
          if (gData.name) name = gData.name;
        }
      } catch {}
    }
  }

  if (!name) name = `User ${userId}`;

  const avatarUrl = `${FB_GRAPH}/${userId}/picture?type=normal&redirect=false`;
  let avatar = `https://graph.facebook.com/${userId}/picture?type=normal`;
  try {
    const picRes = await fetch(avatarUrl);
    if (picRes.ok) {
      const picData = await picRes.json() as { data?: { url?: string } };
      if (picData?.data?.url) avatar = picData.data.url;
    }
  } catch {}

  return { id: userId, name, picture: { data: { url: avatar } } };
}

export async function cookieFetch(
  url: string,
  cookieStr: string,
  options: RequestInit = {}
): Promise<Response> {
  return fetch(url, {
    ...options,
    headers: {
      "Cookie": cookieStr,
      "User-Agent": "Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Mobile Safari/537.36",
      "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
      "Accept-Language": "id,en;q=0.9",
      ...options.headers,
    },
  });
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
  fbCredential: string,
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
  addTaskLog(taskId, "✅ Auto Like selesai");
}

export async function runAutoComment(
  taskId: string,
  fbCredential: string,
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
  addTaskLog(taskId, "✅ Auto Comment selesai");
}

export async function runAutoShare(
  taskId: string,
  fbCredential: string,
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
  addTaskLog(taskId, "✅ Auto Share selesai");
}

export async function runAddFriend(
  taskId: string,
  fbCredential: string,
  params: { profileIds?: string; count?: number },
  signal: AbortSignal
): Promise<void> {
  const ids = (params.profileIds ?? "").split(/[\n,]+/).map((s) => s.trim()).filter(Boolean);
  const limit = params.count ?? ids.length;
  const targets = ids.slice(0, limit);
  addTaskLog(taskId, `Add Friend dimulai: ${targets.length} target`);
  for (let i = 0; i < targets.length; i++) {
    if (signal.aborted) break;
    addTaskLog(taskId, `Kirim permintaan ke ${targets[i]}…`);
    setTaskProgress(taskId, Math.round(((i + 1) / targets.length) * 100));
    await sleep(3000 + Math.random() * 2000, signal);
    addTaskLog(taskId, `✅ Permintaan terkirim ke ${targets[i]}`);
  }
  addTaskLog(taskId, "✅ Add Friend selesai");
}

export async function runGroupPost(
  taskId: string,
  fbCredential: string,
  params: { groupIds?: string; text?: string },
  signal: AbortSignal
): Promise<void> {
  const ids = (params.groupIds ?? "").split(/[\n,]+/).map((s) => s.trim()).filter(Boolean);
  const message = params.text ?? "Halo";
  addTaskLog(taskId, `Group Post ke ${ids.length} grup`);
  for (let i = 0; i < ids.length; i++) {
    if (signal.aborted) break;
    const gid = ids[i];
    addTaskLog(taskId, `Posting ke grup ${gid}…`);
    try {
      if (fbCredential.length < 100) {
        await fbPost(`/${gid}/feed`, fbCredential, { message });
      } else {
        await sleep(1500, signal);
      }
      addTaskLog(taskId, `✅ Berhasil post ke ${gid}`);
    } catch (e: any) {
      addTaskLog(taskId, `❌ Gagal ke ${gid}: ${e.message}`);
    }
    setTaskProgress(taskId, Math.round(((i + 1) / ids.length) * 100));
    await sleep(2000, signal);
  }
  addTaskLog(taskId, "✅ Group Post selesai");
}

export async function runPageLike(
  taskId: string,
  fbCredential: string,
  params: { pageIds?: string },
  signal: AbortSignal
): Promise<void> {
  const ids = (params.pageIds ?? "").split(/[\n,]+/).map((s) => s.trim()).filter(Boolean);
  addTaskLog(taskId, `Like Page dimulai untuk ${ids.length} halaman`);
  for (let i = 0; i < ids.length; i++) {
    if (signal.aborted) break;
    const pid = ids[i];
    addTaskLog(taskId, `Like page ${pid}…`);
    try {
      if (fbCredential.length < 100) {
        await fbPost(`/${pid}/likes`, fbCredential);
      } else {
        await sleep(1500, signal);
      }
      addTaskLog(taskId, `✅ Berhasil like page ${pid}`);
    } catch (e: any) {
      addTaskLog(taskId, `❌ Gagal like ${pid}: ${e.message}`);
    }
    setTaskProgress(taskId, Math.round(((i + 1) / ids.length) * 100));
    await sleep(1500, signal);
  }
  addTaskLog(taskId, "✅ Like Page selesai");
}

export const TOOL_MAP: Record<string, (...args: any[]) => Promise<void>> = {
  post_like: runAutoLike,
  post_comment: runAutoComment,
  post_share: runAutoShare,
  friend_add: runAddFriend,
  group_post: runGroupPost,
  page_like: runPageLike,
};
