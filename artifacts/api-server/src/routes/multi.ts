import { Router } from "express";
import { z } from "zod";
import { getSession, createSession } from "../lib/sessions.js";
import { createTask, finishTask } from "../lib/task-manager.js";
import { getProfile, TOOL_MAP } from "../lib/facebook.js";

const router = Router();

interface SubAccount {
  id: string;
  name: string;
  avatar: string;
  fbToken: string;
  addedAt: number;
}

const subAccounts = new Map<string, SubAccount[]>();

function requireAuth(req: any, res: any): ReturnType<typeof getSession> | null {
  const auth = req.headers.authorization as string | undefined;
  if (!auth?.startsWith("Bearer ")) {
    res.status(401).json({ error: "Missing token" });
    return null;
  }
  const session = getSession(auth.slice(7));
  if (!session) {
    res.status(401).json({ error: "Invalid or expired session" });
    return null;
  }
  return session;
}

const addAccountSchema = z.object({
  token: z.string().min(10),
});

router.get("/multi/accounts", (req, res) => {
  const session = requireAuth(req, res);
  if (!session) return;

  const accounts = (subAccounts.get(session.userId) ?? []).map(({ id, name, avatar, addedAt }) => ({
    id,
    name,
    avatar,
    addedAt,
  }));
  res.json({ accounts });
});

router.post("/multi/accounts", async (req, res) => {
  const session = requireAuth(req, res);
  if (!session) return;

  const parsed = addAccountSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "token diperlukan" });
    return;
  }

  try {
    const profile = await getProfile(parsed.data.token);
    const existing = subAccounts.get(session.userId) ?? [];

    if (existing.some((a) => a.id === profile.id)) {
      res.status(409).json({ error: "Akun ini sudah ditambahkan" });
      return;
    }

    const sub: SubAccount = {
      id: profile.id,
      name: profile.name,
      avatar: profile.picture?.data?.url ?? "",
      fbToken: parsed.data.token,
      addedAt: Date.now(),
    };
    subAccounts.set(session.userId, [...existing, sub]);
    res.status(201).json({ id: sub.id, name: sub.name, avatar: sub.avatar, addedAt: sub.addedAt });
  } catch (e: any) {
    res.status(401).json({ error: e.message ?? "Token tidak valid" });
  }
});

router.delete("/multi/accounts/:accountId", (req, res) => {
  const session = requireAuth(req, res);
  if (!session) return;

  const existing = subAccounts.get(session.userId) ?? [];
  const updated = existing.filter((a) => a.id !== req.params.accountId);
  subAccounts.set(session.userId, updated);
  res.json({ removed: existing.length - updated.length });
});

const multiRunSchema = z.object({
  tool: z.string().min(1),
  params: z.record(z.string(), z.unknown()).optional().default({}),
});

router.post("/multi/run", async (req, res) => {
  const session = requireAuth(req, res);
  if (!session) return;

  const parsed = multiRunSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "body tidak valid" });
    return;
  }

  const { tool, params } = parsed.data;
  if (!Object.hasOwn(TOOL_MAP, tool)) {
    res.status(400).json({ error: `Tool tidak dikenal: ${tool}` });
    return;
  }
  const toolFn = TOOL_MAP[tool];

  const accounts = subAccounts.get(session.userId) ?? [];
  if (accounts.length === 0) {
    res.status(400).json({ error: "Tidak ada sub-akun terdaftar" });
    return;
  }

  const taskIds: string[] = [];
  for (const acc of accounts) {
    const task = createTask(session.userId, `${tool}:${acc.id}`, params as Record<string, unknown>);
    taskIds.push(task.id);
    toolFn(task.id, acc.fbToken, params, task.abortController.signal)
      .then(() => finishTask(task.id, "done"))
      .catch((e: Error) => {
        if (e.message !== "aborted") finishTask(task.id, "error", e.message);
      });
  }

  res.json({ taskIds, count: taskIds.length });
});

export default router;
