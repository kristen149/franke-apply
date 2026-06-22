import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

export type User = { email: string; fullName: string; plan: "free" | "premium" };

const Ctx = createContext<{
  user: User | null;
  ready: boolean;
  login: (email: string, name?: string) => void;
  logout: () => void;
  upgrade: () => void;
}>({ user: null, ready: false, login: () => {}, logout: () => {}, upgrade: () => {} });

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
        login: (email, name) => persist({ email, fullName: name || email.split("@")[0], plan: "free" }),
        logout: () => persist(null),
        upgrade: () => { if (user) persist({ ...user, plan: "premium" }); },
      }}
    >
      {children}
    </Ctx.Provider>
  );
}

export const useAuth = () => useContext(Ctx);
