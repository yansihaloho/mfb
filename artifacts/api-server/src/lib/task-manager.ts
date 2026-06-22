import crypto from "crypto";

export type TaskStatus = "running" | "done" | "stopped" | "error";

export interface Task {
  id: string;
  userId: string;
  tool: string;
  params: Record<string, unknown>;
  status: TaskStatus;
  progress: number;
  startedAt: number;
  endedAt?: number;
  error?: string;
  logs: string[];
  abortController: AbortController;
}

const tasks = new Map<string, Task>();

export function createTask(userId: string, tool: string, params: Record<string, unknown>): Task {
  const id = crypto.randomBytes(8).toString("hex");
  const task: Task = {
    id,
    userId,
    tool,
    params,
    status: "running",
    progress: 0,
    startedAt: Date.now(),
    logs: [],
    abortController: new AbortController(),
  };
  tasks.set(id, task);
  return task;
}

export function getTask(id: string): Task | undefined {
  return tasks.get(id);
}

export function getUserTasks(userId: string): Task[] {
  return Array.from(tasks.values())
    .filter((t) => t.userId === userId)
    .sort((a, b) => b.startedAt - a.startedAt);
}

export function stopTask(id: string): boolean {
  const task = tasks.get(id);
  if (!task || task.status !== "running") return false;
  task.abortController.abort();
  task.status = "stopped";
  task.endedAt = Date.now();
  return true;
}

export function finishTask(id: string, status: "done" | "error" = "done", error?: string): void {
  const task = tasks.get(id);
  if (!task) return;
  task.status = status;
  task.endedAt = Date.now();
  if (error) task.error = error;
}

export function addTaskLog(id: string, message: string): void {
  const task = tasks.get(id);
  if (!task) return;
  task.logs.push(`[${new Date().toISOString()}] ${message}`);
}

export function setTaskProgress(id: string, progress: number): void {
  const task = tasks.get(id);
  if (!task) return;
  task.progress = Math.min(100, Math.max(0, progress));
}
