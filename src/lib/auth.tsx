import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

export type UserProfile = {
  phone?: string;
  addressLine?: string;
  postalCode?: string;
  city?: string;
  country?: string;
};

export type User = {
  email: string;
  fullName: string;
  plan: "free" | "premium";
  profile?: UserProfile;
  gdprConsentAt?: string;
};

const STORAGE_KEYS = ["fa.user", "fa.jobs", "fa.lang"];

const Ctx = createContext<{
  user: User | null;
  ready: boolean;
  login: (email: string, name?: string) => void;
  logout: () => void;
  upgrade: () => void;
  updateProfile: (patch: Partial<User> & { profile?: Partial<UserProfile> }) => void;
  deleteAccount: () => void;
}>({
  user: null,
  ready: false,
  login: () => { },
  logout: () => { },
  upgrade: () => { },
  updateProfile: () => { },
  deleteAccount: () => { },
});

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const raw = typeof window !== "undefined" ? localStorage.getItem("fa.user") : null;
    if (raw) setUser(JSON.parse(raw));
    setReady(true);
  }, []);
  const persist = (u: User | null) => {
    setUser(u);
    if (typeof window !== "undefined") {
      if (u) localStorage.setItem("fa.user", JSON.stringify(u));
      else localStorage.removeItem("fa.user");
    }
  };
  return (
    <Ctx.Provider
      value={{
        user,
        ready,
        login: (email, name) =>
          persist({
            email,
            fullName: name || email.split("@")[0],
            plan: email === "admin@frankeapply.test" ? "premium" : "free",
            gdprConsentAt: new Date().toISOString(),
          }),
        logout: () => persist(null),
        upgrade: () => {
          if (user) persist({ ...user, plan: "premium" });
        },
        updateProfile: (patch) => {
          if (!user) return;
          persist({
            ...user,
            ...patch,
            profile: { ...(user.profile || {}), ...(patch.profile || {}) },
          });
        },
        deleteAccount: () => {
          if (typeof window !== "undefined") {
            for (const k of STORAGE_KEYS) localStorage.removeItem(k);
          }
          setUser(null);
        },
      }}
    >
      {children}
    </Ctx.Provider>
  );
}

export const useAuth = () => useContext(Ctx);
