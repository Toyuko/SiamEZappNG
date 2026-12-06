import { create } from 'zustand';

export type UserRole = 'client' | 'freelancer' | 'corporate';

type AuthUser = {
  id: string;
  email: string;
  name?: string;
  /** Present when /api/auth/me (or login) returns it — optional for Chatwoot identity. */
  phone?: string;
  /** From SiamEZ web API: `customer` | `freelancer` | `corporate` | `CORPORATE` | `company` */
  role?: string;
};

type GuestProfile = {
  name: string;
  email: string;
  phone: string;
};

type AuthState = {
  accessToken: string | null;
  user: AuthUser | null;
  userRole: UserRole | null;
  isGuest: boolean;
  guestProfile: GuestProfile | null;
  isBootstrapping: boolean;
  setSession: (params: { accessToken: string; user: AuthUser; userRole?: UserRole | null }) => void;
  /** Restore JWT (+ optional cached role) without waiting on /me — unblocks cold start. */
  restoreToken: (params: { accessToken: string; userRole?: UserRole | null }) => void;
  setUserRole: (role: UserRole) => void;
  enterGuestMode: (profile?: GuestProfile) => void;
  updateGuestProfile: (profile: GuestProfile) => void;
  clearSession: () => void;
  setBootstrapping: (value: boolean) => void;
};

export const useAuthStore = create<AuthState>((set) => ({
  accessToken: null,
  user: null,
  userRole: null,
  isGuest: false,
  guestProfile: null,
  isBootstrapping: true,
  setSession: ({ accessToken, user, userRole }) =>
    set({
      accessToken,
      user,
      userRole: userRole ?? null,
      isGuest: false,
      guestProfile: null,
    }),
  restoreToken: ({ accessToken, userRole }) =>
    set({
      accessToken,
      userRole: userRole ?? null,
      isGuest: false,
      isBootstrapping: false,
    }),
  setUserRole: (role) => set({ userRole: role }),
  enterGuestMode: (profile) => set({ accessToken: null, user: null, userRole: null, isGuest: true, guestProfile: profile ?? null }),
  updateGuestProfile: (profile) => set({ guestProfile: profile, isGuest: true }),
  clearSession: () => set({ accessToken: null, user: null, userRole: null, isGuest: false, guestProfile: null }),
  setBootstrapping: (value) => set({ isBootstrapping: value }),
}));

export type { AuthUser, GuestProfile };
