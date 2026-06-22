import crypto from "crypto";

export interface Session {
  token: string;
  userId: string;
  fbToken: string;
  name: string;
  avatar: string;
  createdAt: number;
}

const TTL_MS = 8 * 60 * 60 * 1000; // 8 hours

const sessions = new Map<string, Session>();

export function createSession(userId: string, fbToken: string, name: string, avatar: string): Session {
  const token = crypto.randomBytes(32).toString("hex");
  const session: Session = {
    token,
    userId,
    fbToken,
    name,
    avatar,
    createdAt: Date.now(),
  };
  sessions.set(token, session);
  return session;
}

export function getSession(token: string): Session | null {
  const session = sessions.get(token);
  if (!session) return null;
  if (Date.now() - session.createdAt > TTL_MS) {
    sessions.delete(token);
    return null;
  }
  return session;
}

export function deleteSession(token: string): void {
  sessions.delete(token);
}

export function touchSession(token: string): void {
  const session = sessions.get(token);
  if (session) {
    session.createdAt = Date.now();
  }
}
