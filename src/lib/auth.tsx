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
  createdAt?: string;
  profile?: UserProfile;
  gdprConsentAt?: string;
};

const ADMIN_EMAIL = "minhawa2000@gmail.com";
const STORAGE_KEYS = ["fa.jobs", "fa.lang"];

function mapUser(su: SupabaseUser, dbProfile?: { full_name?: string } | null): User {
  const meta = su.user_metadata ?? {};
  const email = su.email ?? "";
  const fullName =
    dbProfile?.full_name ||
    (meta.custom_full_name as string | undefined) ||
    (meta.full_name as string | undefined) ||
    (meta.name as string | undefined) ||
    email.split("@")[0];
  const plan: "free" | "premium" =
    email === ADMIN_EMAIL ||
    email === "nguyenmy080863@gmail.com" ||
    email === "lethunhi123@gmail.com" ||
    email === "buihuynhtuapu@gmail.com" ||
    meta.plan === "premium"
      ? "premium"
      : "free";
  return {
    id: su.id,
    email,
    fullName,
    plan,
    createdAt: su.created_at,
    profile: (meta.profile as UserProfile | undefined) ?? undefined,
    gdprConsentAt: (meta.gdprConsentAt as string | undefined) ?? undefined,
  };
}

const Ctx = createContext<{
  user: User | null;
  ready: boolean;
  login: (email: string, password: string) => Promise<void>;
  signup: (email: string, password: string, name: string, refCode?: string) => Promise<void>;
  loginWithGoogle: () => Promise<void>;
  logout: () => Promise<void>;
  upgrade: () => Promise<void>;
  updateProfile: (patch: Partial<User> & { profile?: Partial<UserProfile> }) => Promise<void>;
  deleteAccount: () => Promise<void>;
}>({
  user: null,
  ready: false,
  login: async () => {},
  signup: async () => {},
  loginWithGoogle: async () => {},
  logout: async () => {},
  upgrade: async () => {},
  updateProfile: async () => {},
  deleteAccount: async () => {},
});

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [ready, setReady] = useState(false);

  const loadUser = async (su: SupabaseUser) => {
    try {
      const { data: profile } = await supabase
        .from("profiles")
        .select("full_name")
        .eq("id", su.id)
        .maybeSingle();
      setUser(mapUser(su, profile));
    } catch {
      setUser(mapUser(su));
    }
  };

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      if (data?.user) loadUser(data.user);
      setReady(true);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "SIGNED_OUT") {
        setUser(null);
      } else {
        supabase.auth.getUser().then(({ data }) => {
          if (data?.user) loadUser(data.user);
          else if (session?.user) loadUser(session.user);
        });
      }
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

        signup: async (email, password, name, refCode) => {
          const { data, error } = await supabase.auth.signUp({
            email,
            password,
            options: {
              data: {
                full_name: name,
                custom_full_name: name,
                referred_by_code: refCode || null,
                gdprConsentAt: new Date().toISOString(),
              },
            },
          });
          if (error) throw error;
          if (data.user) {
            await supabase.from("profiles").upsert({ id: data.user.id, full_name: name });
            if (refCode && typeof window !== "undefined") {
              const inviterPrefix = refCode.replace("FA-", "").toLowerCase();
              for (let i = 0; i < localStorage.length; i++) {
                const k = localStorage.key(i);
                if (k && k.startsWith("fa.ats_count.")) {
                  const uid = k.replace("fa.ats_count.", "");
                  if (uid.toLowerCase().startsWith(inviterPrefix)) {
                    const curr = parseInt(localStorage.getItem(`fa.ref_credits.${uid}`) ?? "0", 10);
                    localStorage.setItem(`fa.ref_credits.${uid}`, String(curr + 1));

                    const listRaw = localStorage.getItem(`fa.ref_list.${uid}`);
                    let list = [];
                    try {
                      list = listRaw ? JSON.parse(listRaw) : [];
                    } catch {}
                    list.unshift({
                      id: data.user.id,
                      friendName: name || email.split("@")[0],
                      emailMasked: email.replace(
                        /(.{2})(.*)(?=@)/,
                        (_m, p1, p2) => p1 + "*".repeat(p2.length),
                      ),
                      status: "Joined",
                      date: new Date().toLocaleDateString(),
                    });
                    localStorage.setItem(`fa.ref_list.${uid}`, JSON.stringify(list));
                    break;
                  }
                }
              }
            }
          }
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
          if (!error && data.user) await loadUser(data.user);
        },

        updateProfile: async (patch) => {
          const { data: current, error: getUserErr } = await supabase.auth.getUser();
          if (getUserErr || !current.user) {
            throw new Error(getUserErr?.message || "User not authenticated");
          }
          const prevMeta = current.user.user_metadata ?? {};
          const newProfile = { ...(prevMeta.profile ?? {}), ...(patch.profile ?? {}) };
          const newFullName =
            patch.fullName?.trim() || prevMeta.custom_full_name || prevMeta.full_name;

          const { data, error } = await supabase.auth.updateUser({
            data: {
              full_name: newFullName,
              custom_full_name: newFullName,
              profile: newProfile,
            },
          });
          if (error) throw error;

          await supabase.from("profiles").upsert({
            id: current.user.id,
            full_name: newFullName,
          });

          if (data.user) await loadUser(data.user);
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
