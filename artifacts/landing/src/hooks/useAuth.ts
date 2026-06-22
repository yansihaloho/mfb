import { create } from "zustand";
import { persist } from "zustand/middleware";

export interface AuthUser {
  token: string;
  userId: string;
  name: string;
  avatar: string;
}

interface AuthStore {
  user: AuthUser | null;
  login: (user: AuthUser) => void;
  logout: () => void;
}

export const useAuth = create<AuthStore>()(
  persist(
    (set) => ({
      user: null,
      login: (user) => set({ user }),
      logout: () => set({ user: null }),
    }),
    { name: "fbahp_auth" }
  )
);
