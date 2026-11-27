import type { PublicUser } from '@ecommerce/schemas';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

export type Session = {
  user: PublicUser;
  accessToken: string;
  refreshToken: string;
};

type SessionState = {
  session: Session | null;
  setSession: (session: Session | null) => void;
  updateTokens: (tokens: { accessToken: string; refreshToken: string }) => void;
};

/**
 * The signed-in session (user + token pair), persisted in localStorage.
 * Tokens are rotated in place so the cached user survives a refresh.
 */
export const useSessionStore = create<SessionState>()(
  persist(
    (set) => ({
      session: null,
      setSession: (session) => set({ session }),
      updateTokens: (tokens) =>
        set((state) =>
          state.session === null ? state : { session: { ...state.session, ...tokens } },
        ),
    }),
    {
      name: 'ecommerce.session',
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({ session: state.session }),
    },
  ),
);
