import { Router } from "express";
import { z } from "zod";
import { getSession } from "../lib/sessions.js";
import {
  createTask,
  getUserTasks,
  stopTask,
  finishTask,
  getTask,
} from "../lib/task-manager.js";
import { getProfile, getProfileFromCookies, TOOL_MAP } from "../lib/facebook.js";

const router = Router();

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

const loginSchema = z.object({
  token: z.string().min(10),
});

const loginCookieSchema = z.object({
  cookies: z.string().min(20),
});

router.post("/auth/login", async (req, res) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "token diperlukan" });
    return;
  }
  try {
    const { createSession } = await import("../lib/sessions.js");
    const profile = await getProfile(parsed.data.token);
    const avatar = profile.picture?.data?.url ?? "";
    const session = createSession(profile.id, parsed.data.token, profile.name, avatar);
    res.json({ token: session.token, userId: session.userId, name: session.name, avatar });
  } catch (e: any) {
    req.log.warn({ err: e }, "Login failed");
    res.status(401).json({ error: e.message ?? "Login gagal" });
  }
});

router.post("/auth/login-cookie", async (req, res) => {
  const parsed = loginCookieSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "cookies diperlukan" });
    return;
  }
  try {
    const { createSession } = await import("../lib/sessions.js");
    const profile = await getProfileFromCookies(parsed.data.cookies);
    const avatar = profile.picture?.data?.url ?? "";
    const session = createSession(profile.id, parsed.data.cookies, profile.name, avatar);
    res.json({ token: session.token, userId: session.userId, name: session.name, avatar });
  } catch (e: any) {
    req.log.warn({ err: e }, "Cookie login failed");
    res.status(401).json({ error: e.message ?? "Login cookie gagal" });
  }
});

const runSchema = z.object({
  tool: z.string().min(1),
  params: z.record(z.string(), z.unknown()).optional().default({}),
});

router.post("/fb/run", async (req, res) => {
  const session = requireAuth(req, res);
  if (!session) return;

  const parsed = runSchema.safeParse(req.body);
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

  const task = createTask(session.userId, tool, params as Record<string, unknown>);
  res.json({ taskId: task.id });

  toolFn(task.id, session.fbToken, params, task.abortController.signal)
    .then(() => finishTask(task.id, "done"))
    .catch((e: Error) => {
      if (e.message !== "aborted") {
        finishTask(task.id, "error", e.message);
      }
    });
});

router.get("/fb/tasks", (req, res) => {
  const session = requireAuth(req, res);
  if (!session) return;

  const tasks = getUserTasks(session.userId).map((t) => ({
    id: t.id,
    tool: t.tool,
    status: t.status,
    progress: t.progress,
    startedAt: t.startedAt,
    endedAt: t.endedAt,
    logs: t.logs.slice(-20),
  }));
  res.json({ tasks });
});

router.post("/fb/tasks/:id/stop", (req, res) => {
  const session = requireAuth(req, res);
  if (!session) return;

  const task = getTask(req.params.id);
  if (!task) {
    res.status(404).json({ error: "Task tidak ditemukan" });
    return;
  }
  if (task.userId !== session.userId) {
    res.status(403).json({ error: "Forbidden" });
    return;
  }

  const stopped = stopTask(req.params.id);
  res.json({ stopped });
});

export default router;
