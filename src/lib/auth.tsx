import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import type { User as SupabaseUser } from "@supabase/supabase-js";
import { supabase } from "./supabase";

export type UserProfile = {
  phone?: string;
  addressLine?: string;
  postalCode?: string;
  city?: string;
  country?: string;
};

export type User = {
  id: string;
  email: string;
  fullName: string;
  plan: "free" | "premium";
  profile?: UserProfile;
  gdprConsentAt?: string;
};

const ADMIN_EMAIL = "minhawa2000@gmail.com";
const STORAGE_KEYS = ["fa.jobs", "fa.lang"];

function mapUser(su: SupabaseUser): User {
  const meta = su.user_metadata ?? {};
  const email = su.email ?? "";
  const fullName =
    (meta.full_name as string | undefined) ||
    (meta.name as string | undefined) ||
    email.split("@")[0];
  const plan: "free" | "premium" =
    email === ADMIN_EMAIL || meta.plan === "premium" ? "premium" : "free";
  return {
    id: su.id,
    email,
    fullName,
    plan,
    profile: (meta.profile as UserProfile | undefined) ?? undefined,
    gdprConsentAt: (meta.gdprConsentAt as string | undefined) ?? undefined,
  };
}

const Ctx = createContext<{
  user: User | null;
  ready: boolean;
  login: (email: string, password: string) => Promise<void>;
  signup: (email: string, password: string, name: string) => Promise<void>;
  loginWithGoogle: () => Promise<void>;
  logout: () => Promise<void>;
  upgrade: () => Promise<void>;
  updateProfile: (patch: Partial<User> & { profile?: Partial<UserProfile> }) => Promise<void>;
  deleteAccount: () => Promise<void>;
}>({
  user: null,
  ready: false,
  login: async () => { },
  signup: async () => { },
  loginWithGoogle: async () => { },
  logout: async () => { },
  upgrade: async () => { },
  updateProfile: async () => { },
  deleteAccount: async () => { },
});

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      if (data.session?.user) setUser(mapUser(data.session.user));
      setReady(true);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ? mapUser(session.user) : null);
      setReady(true);
    });

    return () => subscription.unsubscribe();
  }, []);

  return (
    <Ctx.Provider
      value={{
        user,
        ready,

        login: async (email, password) => {
          const { error } = await supabase.auth.signInWithPassword({ email, password });
          if (error) throw error;
        },

        signup: async (email, password, name) => {
          const { error } = await supabase.auth.signUp({
            email,
            password,
            options: {
              data: {
                full_name: name,
                gdprConsentAt: new Date().toISOString(),
              },
            },
          });
          if (error) throw error;
        },

        loginWithGoogle: async () => {
          const { error } = await supabase.auth.signInWithOAuth({
            provider: "google",
            options: {
              redirectTo: `${window.location.origin}/callback`,
            },
          });
          if (error) throw error;
        },

        logout: async () => {
          await supabase.auth.signOut();
          setUser(null);
        },

        upgrade: async () => {
          const { data, error } = await supabase.auth.updateUser({ data: { plan: "premium" } });
          if (!error && data.user) setUser(mapUser(data.user));
        },

        updateProfile: async (patch) => {
          const { data: current } = await supabase.auth.getUser();
          const prevMeta = current.user?.user_metadata ?? {};
          const newProfile = { ...(prevMeta.profile ?? {}), ...(patch.profile ?? {}) };
          const { data, error } = await supabase.auth.updateUser({
            data: {
              full_name: patch.fullName ?? prevMeta.full_name,
              profile: newProfile,
            },
          });
          if (!error && data.user) setUser(mapUser(data.user));
        },

        deleteAccount: async () => {
          if (typeof window !== "undefined") {
            for (const k of STORAGE_KEYS) localStorage.removeItem(k);
          }
          await supabase.auth.signOut();
          setUser(null);
        },
      }}
    >
      {children}
    </Ctx.Provider>
  );
}

export const useAuth = () => useContext(Ctx);
